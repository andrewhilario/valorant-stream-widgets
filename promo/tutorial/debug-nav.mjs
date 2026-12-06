// Debug: where does FIND("Overview") point, and does clicking there navigate?
//   HENRIK_SESSION=<state-file> HENRIK_LITERALS=<name> node promo/tutorial/debug-nav.mjs

import { FIND, attach, click, safe } from "./lib.mjs";
import { sleep } from "../lib/cdp.mjs";

const page = await attach();
try {
  console.log("start:", await page.evaluate("location.pathname"), JSON.stringify(await safe(page)));
  const found = await page.evaluate(FIND("Overview"));
  console.log("FIND(Overview):", JSON.stringify(found));
  const all = await page.evaluate(String.raw`(() => [...document.querySelectorAll("a, button, span, div, li")].filter((e) => (e.innerText || "").trim().toLowerCase() === "overview").map((e) => { const r = e.getBoundingClientRect(); return { tag: e.tagName.toLowerCase(), x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), href: e.getAttribute("href") }; }))()`);
  console.log("all exact 'Overview':", JSON.stringify(all));
  const link = all.find((e) => e.tag === "a" && e.href);
  if (link) {
    await click(page, link.x + link.w / 2, link.y + link.h / 2);
    await sleep(2500);
    console.log("after clicking the sidebar link:", await page.evaluate("location.pathname"));
  }
} finally {
  process.exit(0);
}
