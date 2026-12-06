// 0:26 – the end card. The address and the call to action come from promo/config.mjs, so re-rendering for a new domain or a
// different CTA is one edit.

import { AD, SITE } from "../config.mjs";
import { GO, HIDE_CLUTTER, MOUNT } from "../lib/brand.mjs";

const CSS = String.raw`
#ad .center { position: absolute; left: 0; right: 0; top: 176px; display: grid; justify-items: center; text-align: center; gap: 0; }
#ad .mark { display: flex; align-items: center; gap: 14px; }
#ad .mark i { width: 22px; height: 22px; border-radius: 50%; background: var(--color-accent); box-shadow: 0 0 34px var(--color-accent); }
#ad .mark b { font-family: var(--font-display); font-weight: 700; font-size: 74px; letter-spacing: -0.04em; line-height: 1; }
#ad .tagline { margin-top: 10px; font-size: 20px; color: var(--color-ink-2); }
#ad .url {
  position: relative; margin-top: 38px; padding: 14px 24px 18px; border-radius: 20px;
  background: oklch(80% 0.15 80 / 0.12); border: 1px solid oklch(80% 0.15 80 / 0.55);
  font-family: var(--font-display); font-weight: 700; font-size: 38px; letter-spacing: -0.025em; color: var(--color-accent);
}
#ad .chips { margin-top: 26px; display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; max-width: 360px; }
#ad .cta { margin-top: 30px; font-family: var(--font-outlier); font-size: 15px; letter-spacing: 0.14em; text-transform: uppercase; color: var(--color-ink); }
#ad .cta::before, #ad .cta::after { content: ""; display: inline-block; width: 26px; height: 1px; background: var(--color-edge); vertical-align: middle; margin: 0 12px; }
#ad .fine { position: absolute; left: 0; right: 0; top: 540px; text-align: center; font-family: var(--font-outlier); font-size: 10px; letter-spacing: 0.06em; color: var(--color-muted); opacity: 0.8; }
`;

const HTML = `
<div class="bg"></div><div class="grid"></div>
<div class="center">
  <div class="mark in-pop" style="--d:80ms"><i></i><b>${AD.name}</b></div>
  <p class="tagline in-rise" style="--d:300ms">${AD.tagline}</p>
  <div class="url in-pop" style="--d:600ms">${AD.address}</div>
  <div class="chips">
    <span class="chip in-pop" style="--d:900ms">Free</span>
    <span class="chip in-pop" style="--d:1020ms">No Tally account</span>
    <span class="chip in-pop" style="--d:1140ms">OBS + TikTok LIVE</span>
  </div>
  ${AD.cta ? `<p class="cta in-fade" style="--d:1500ms">${AD.cta}</p>` : ""}
</div>
<p class="fine in-fade" style="--d:1700ms">Not affiliated with Riot Games.</p>
`;

export const end = {
  name: "06-end",
  duration: 3.7,
  async setup(page) {
    await page.goto(SITE, { settle: 1500 });
    await page.evaluate(HIDE_CLUTTER);
    await page.evaluate(MOUNT(HTML, CSS));
  },
  async play(page) {
    await page.evaluate(GO);
  },
};
