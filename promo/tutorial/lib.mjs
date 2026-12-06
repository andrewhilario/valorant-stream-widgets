// Helpers for working in the window host.mjs opened. Everything that takes a picture goes through shot(), which refuses to
// capture while a key or an email is on the page in the clear (see blur.js).

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Page, sleep } from "../lib/cdp.mjs";

const here = fileURLToPath(new URL(".", import.meta.url));
export const BLUR = readFileSync(join(here, "blur.js"), "utf8");

const withTimeout = (promise, ms, what) =>
  Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error(`${what} timed out`)), ms))]);

/**
 * Connects to the window's web page and installs the blur on it (now, and on every page it loads from here on).
 * `literals` are extra words to blur wherever they show (an account name). The page is reloaded once so that no older copy of
 * the blur is still running in it.
 */
export async function attach({ stateFile = process.env.HENRIK_SESSION, literals = (process.env.HENRIK_LITERALS ?? "").split(",").filter(Boolean) } = {}) {
  const { port } = JSON.parse(readFileSync(stateFile, "utf8"));
  const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const target = list.find((t) => t.type === "page" && /^https?:/.test(t.url));
  if (!target) throw new Error("No web page is open in the window.");
  const page = await Page.connect(target.webSocketDebuggerUrl);
  await page.send("Page.enable");
  await page.send("Runtime.enable");
  const source = `window.__tallyLiterals = ${JSON.stringify(literals)};\n${BLUR}`;
  await page.send("Page.addScriptToEvaluateOnNewDocument", { source });
  const loaded = page.once("Page.loadEventFired");
  await page.send("Page.reload");
  await loaded;
  await page.evaluate(source); // a no-op when the copy added above already ran
  await sleep(800);
  return page;
}

/** Waits until nothing secret is showing in the clear. Returns the counts, never the text. */
export async function safe(page, { tries = 25 } = {}) {
  for (let i = 0; i < tries; i++) {
    const state = await page.evaluate(`(() => { if (!window.__tallyBlur) return null; window.__tallyBlur.scan(); return window.__tallyBlur.check(); })()`);
    if (state === null) await page.evaluate(BLUR);
    else if (state.unblurred === 0) return state;
    await sleep(60);
  }
  throw new Error("A key or an email is on the page and couldn't be blurred, so nothing was captured.");
}

/** A picture of the page (or of `clip`, in CSS pixels with a `scale`), taken only while the page is safe. */
export async function shot(page, file, { clip, quality = 92 } = {}) {
  await safe(page);
  const params = { format: "jpeg", quality, ...(clip ? { clip } : {}) };
  let result;
  try {
    result = await withTimeout(page.send("Page.captureScreenshot", params), 8000, "The screenshot");
  } catch {
    // A window that is covered by another one can stop painting; bring it forward and try once more.
    await page.send("Page.bringToFront");
    await sleep(600);
    result = await withTimeout(page.send("Page.captureScreenshot", params), 8000, "The screenshot");
  }
  if ((await page.evaluate("window.__tallyBlur.check()")).unblurred !== 0) throw new Error("Something showed up during the capture; the picture was thrown away.");
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, Buffer.from(result.data, "base64"));
}

/** What can be clicked or typed into, with its place on screen. Text is cut short and anything key-like is replaced. */
export const OUTLINE = String.raw`(() => {
  const SECRET = /HDEV-[0-9a-z•…●·*.-]{3,}|[^\s@<>()"']+@[^\s@<>()"']+\.[a-z]{2,}/gi;
  const clean = (s) => (s || "").replace(/\s+/g, " ").trim().replace(SECRET, "[hidden]").slice(0, 60);
  const shown = (el) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return r.width > 2 && r.height > 2 && cs.visibility !== "hidden" && cs.display !== "none" && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth;
  };
  const out = [];
  for (const el of document.querySelectorAll("a, button, [role=button], [role=tab], [role=menuitem], summary, input, select, textarea, h1, h2, h3, h4")) {
    if (!shown(el)) continue;
    const r = el.getBoundingClientRect();
    const tag = el.tagName.toLowerCase();
    const isField = tag === "input" || tag === "textarea" || tag === "select";
    out.push({
      tag,
      text: isField ? clean(el.getAttribute("placeholder") || el.getAttribute("aria-label") || el.name || el.type) : clean(el.innerText || el.getAttribute("aria-label")),
      href: tag === "a" ? clean((el.getAttribute("href") || "").split("?")[0]) : undefined,
      x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height),
    });
  }
  return { url: location.origin + location.pathname, view: { w: innerWidth, h: innerHeight, dpr: devicePixelRatio, scrollY: Math.round(scrollY), height: document.documentElement.scrollHeight }, items: out.slice(0, 90) };
})()`;

/** The place of the smallest visible element whose text is exactly `label` (any case), or null. */
export const FIND = (label) => String.raw`(() => {
  const want = ${JSON.stringify(label)}.trim().toLowerCase();
  const found = [];
  for (const el of document.querySelectorAll("a, button, [role=button], [role=tab], [role=menuitem], summary, li, label, span, div, p, h1, h2, h3, h4")) {
    const text = (el.innerText || "").replace(/\s+/g, " ").trim().toLowerCase();
    if (text !== want) continue;
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    if (r.width < 2 || r.height < 2 || cs.visibility === "hidden" || cs.display === "none") continue;
    found.push({ tag: el.tagName.toLowerCase(), x: r.x, y: r.y, w: r.width, h: r.height, area: r.width * r.height });
  }
  found.sort((a, b) => a.area - b.area);
  return found[0] ?? null;
})()`;

export async function click(page, x, y) {
  await page.mouse("mouseMoved", x, y);
  await sleep(120);
  await page.mouse("mousePressed", x, y, { button: "left", clickCount: 1 });
  await sleep(70);
  await page.mouse("mouseReleased", x, y, { button: "left", clickCount: 1 });
}

/** The place of the link whose text is exactly `label` (any case), or null. Clicks on a sidebar item have to land on the link itself. */
export const FIND_LINK = (label) => String.raw`(() => {
  const want = ${JSON.stringify(label)}.trim().toLowerCase();
  for (const el of document.querySelectorAll("a[href]")) {
    if ((el.innerText || "").replace(/\s+/g, " ").trim().toLowerCase() !== want) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    return { x: r.x, y: r.y, w: r.width, h: r.height };
  }
  return null;
})()`;
