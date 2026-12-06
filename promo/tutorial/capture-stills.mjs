// Takes the pictures the tutorial is built from, in the signed-in window: the Overview and the API Keys page, at 3x, plus where
// the things the cursor goes to are. Reads and navigates only: it never clicks Generate, Delete, Regenerate, Upgrade or the
// eye and copy icons. Pictures are taken only while the blur (blur.js) reports nothing in the clear.
//   HENRIK_SESSION=<state-file> HENRIK_LITERALS=<name> node promo/tutorial/capture-stills.mjs <out-dir>

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { FIND, FIND_LINK, OUTLINE, attach, click, safe, shot } from "./lib.mjs";
import { sleep } from "../lib/cdp.mjs";

const out = process.argv[2];
mkdirSync(out, { recursive: true });
const SCALE = 3;

const page = await attach();
const rect = (r) => (r ? { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.w), h: Math.round(r.h) } : null);

async function settle(ms = 1800) {
  await sleep(ms);
  await page.mouse("mouseMoved", 760, 700); // out of the way, so nothing is left in its hover state
  await sleep(300);
  return safe(page);
}

async function still(name) {
  const view = await page.evaluate("({ w: innerWidth, h: innerHeight })");
  await shot(page, join(out, `${name}.jpg`), { clip: { x: 0, y: 0, width: view.w, height: view.h, scale: SCALE }, quality: 90 });
  return view;
}

try {
  const targets = {};

  // 1. the Overview
  const overview = await page.evaluate(FIND_LINK("Overview"));
  await click(page, overview.x + overview.w / 2, overview.y + overview.h / 2);
  console.log("overview:", JSON.stringify(await settle()));
  if ((await page.evaluate("location.pathname")) !== "/dashboard/") throw new Error("The Overview click did not navigate.");
  const view = await still("overview");
  targets.overviewNav = rect(await page.evaluate(FIND("Overview")));
  targets.apiKeysNav = rect(await page.evaluate(FIND("API Keys"))); // the label: where the cursor goes
  const apiKeysLink = await page.evaluate(FIND_LINK("API Keys")); // the link: where the click has to land
  targets.apiKeysLink = rect(apiKeysLink);

  // 2. the API Keys page
  await click(page, apiKeysLink.x + apiKeysLink.w / 2, apiKeysLink.y + apiKeysLink.h / 2);
  console.log("api keys:", JSON.stringify(await settle(2200)));
  if (!(await page.evaluate("location.pathname")).endsWith("/api-keys")) throw new Error("The API Keys click did not navigate.");

  const outline = await page.evaluate(OUTLINE);
  targets.generate = rect(await page.evaluate(FIND("Generate New Key")));
  targets.keyTitle = rect(outline.items.find((i) => i.tag === "h3"));
  const icons = outline.items.filter((i) => i.tag === "button" && i.text === "" && i.w < 60 && i.y > 300 && i.y < 480).sort((a, b) => a.x - b.x);
  targets.eye = rect(icons[0]);
  targets.copy = rect(icons[1]);
  targets.card = await page.evaluate(String.raw`(() => {
    const h = [...document.querySelectorAll("h3")][0];
    let el = h;
    while (el && el.parentElement && (el.getBoundingClientRect().width < 300 || el.getBoundingClientRect().height < 200)) el = el.parentElement;
    const r = el.getBoundingClientRect();
    return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
  })()`);

  // The button is dimmed because this account already has its one key. A new user sees it at full strength, so show it that way
  // (a style only: the button stays disabled, and nothing here clicks it).
  await page.evaluate(String.raw`(() => { const b = [...document.querySelectorAll("button")].find((x) => (x.innerText || "").trim() === "Generate New Key"); if (b) { b.dataset.tallyDim = b.style.opacity; b.style.opacity = "1"; } })()`);
  await sleep(300);
  await still("api-keys");
  await page.evaluate(String.raw`(() => { const b = [...document.querySelectorAll("button")].find((x) => (x.innerText || "").trim() === "Generate New Key"); if (b) { b.style.opacity = b.dataset.tallyDim || ""; delete b.dataset.tallyDim; } })()`);

  writeFileSync(join(out, "dashboard.json"), JSON.stringify({ view, scale: SCALE, targets }, null, 2));
  console.log(JSON.stringify({ view, targets }));
} finally {
  process.exit(0);
}
