// Checks blur.js against a page full of fake keys (fixtures/fake-dashboard.html): every way a key can appear has to come out
// blurred, and the controls have to stay sharp.   node promo/tutorial/test-blur.mjs [screenshot.jpg]

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { launch } from "../lib/cdp.mjs";

const here = fileURLToPath(new URL(".", import.meta.url));
const blur = readFileSync(join(here, "blur.js"), "utf8");
const shot = process.argv[2];

const { page, close } = await launch({ width: 760, height: 1000, scale: 1 });
let failed = false;
try {
  await page.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__tallyLiterals = ["fake_user"];\n${blur}` });
  await page.goto(pathToFileURL(join(here, "fixtures", "fake-dashboard.html")).href, { settle: 2500 });

  const cases = await page.evaluate(`(() => {
    const out = [];
    const all = (root) => {
      for (const el of root.querySelectorAll("*")) {
        if (el.shadowRoot) all(el.shadowRoot);
        if (el.tagName === "IFRAME" && el.contentDocument) all(el.contentDocument);
        if (el.dataset && el.dataset.case) {
          out.push({ name: el.dataset.case, expect: el.dataset.expect, blurred: /blur/.test(el.ownerDocument.defaultView.getComputedStyle(el).filter) });
        }
      }
    };
    all(document);
    return out;
  })()`);
  for (const c of cases) {
    const ok = (c.expect === "blur") === c.blurred;
    if (!ok) failed = true;
    console.log(`${ok ? "ok  " : "FAIL"} ${c.name.padEnd(16)} expected ${c.expect}, ${c.blurred ? "blurred" : "sharp"}`);
  }
  const names = new Set(cases.map((c) => c.name));
  for (const want of ["code", "input", "textarea", "split", "scripted-input", "shadow", "iframe", "email", "toast", "welcome", "chip", "masked", "masked-dots", "control-button", "control-text"]) {
    if (!names.has(want)) {
      failed = true;
      console.log(`FAIL ${want.padEnd(16)} not found in the page`);
    }
  }
  const check = await page.evaluate("window.__tallyBlur.check()");
  console.log(`check(): ${check.secrets} secrets, ${check.unblurred} unblurred`);
  if (check.unblurred !== 0 || check.secrets < 13) failed = true;
  if (shot) await page.screenshot(shot);
} finally {
  await close();
}
console.log(failed ? "BLUR TEST FAILED" : "BLUR TEST PASSED");
process.exit(failed ? 1 : 0);
