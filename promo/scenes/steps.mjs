// 0:22 – how little there is to do. Motion graphics; the three steps are the three things the editor actually asks for.

import { SITE } from "../config.mjs";
import { GO, HIDE_CLUTTER, MOUNT } from "../lib/brand.mjs";

const CSS = String.raw`
#ad .h1 { position: absolute; left: 24px; right: 24px; top: 92px; font-size: 44px; display: grid; gap: 0; white-space: nowrap; }
#ad .steps { position: absolute; left: 20px; right: 36px; top: 232px; display: grid; gap: 14px; }
#ad .step {
  display: grid; grid-template-columns: 56px 1fr; align-items: center; gap: 14px;
  background: oklch(20% 0.016 255 / 0.78); border: 1px solid var(--color-rule); border-radius: 18px; padding: 16px 18px;
}
#ad .step .n {
  display: grid; place-items: center; width: 56px; height: 56px; border-radius: 14px;
  background: oklch(80% 0.15 80 / 0.14); border: 1px solid oklch(80% 0.15 80 / 0.5);
  font-family: var(--font-outlier); font-size: 22px; color: var(--color-accent);
}
#ad .step b { display: block; font-family: var(--font-display); font-weight: 600; font-size: 22px; line-height: 1.12; letter-spacing: -0.015em; }
#ad .step span { display: block; margin-top: 4px; font-size: 14px; color: var(--color-muted); line-height: 1.3; }
`;

const HTML = `
<div class="bg"></div><div class="grid"></div>
<div class="tag in-fade" style="--d:0ms"><i></i><span class="label">Tally · rank overlay</span></div>
<h1 class="display h1">
  <span class="in-rise" style="--d:80ms">Set up in</span>
  <span class="amber in-rise" style="--d:220ms">three steps.</span>
</h1>
<div class="steps">
  <div class="step in-rise" style="--d:600ms"><div class="n">01</div><div><b>Add your Riot ID</b><span>and your free HenrikDev key</span></div></div>
  <div class="step in-rise" style="--d:1150ms"><div class="n">02</div><div><b>Pick a look</b><span>themes, layouts, colours</span></div></div>
  <div class="step in-rise" style="--d:1700ms"><div class="n">03</div><div><b>Paste one link</b><span>into OBS or TikTok LIVE Studio</span></div></div>
</div>
`;

export const steps = {
  name: "05-steps",
  duration: 3.9,
  async setup(page) {
    await page.goto(SITE, { settle: 1500 });
    await page.evaluate(HIDE_CLUTTER);
    await page.evaluate(MOUNT(HTML, CSS));
  },
  async play(page) {
    await page.evaluate(GO);
  },
};
