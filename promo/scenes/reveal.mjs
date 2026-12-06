// 0:03 – the answer: your rank on screen. Both widgets are the real widget page, loaded live from the site.

import { SITE } from "../config.mjs";
import { FRAMES_READY, GO, HIDE_CLUTTER, MOUNT, WIRE_FRAMES, widgetFrame, widgetUrl } from "../lib/brand.mjs";
import { sleep } from "../lib/cdp.mjs";

const CSS = String.raw`
#ad .h1 { position: absolute; left: 24px; right: 24px; top: 92px; font-size: 46px; display: grid; gap: 0; white-space: nowrap; }
#ad .h2 { position: absolute; left: 24px; right: 24px; top: 96px; font-size: 30px; display: grid; gap: 2px; white-space: nowrap; }
#ad .chips { position: absolute; left: 0; right: 0; top: 478px; display: flex; justify-content: center; gap: 8px; }
#ad .demo { position: absolute; left: 0; right: 0; text-align: center; font-size: 10px; opacity: 0.8; }

#ad .sub { position: absolute; left: 24px; right: 24px; top: 522px; text-align: center; font-size: 16px; color: var(--color-muted); }

/* Beat A leaves upward quickly, then beat B arrives from below, so the two are never on screen together for long. They're
   wrappers, so the entrance animations inside don't fight these. */
#ad .beat-a { transition: opacity 260ms ease, transform 360ms var(--ease); }
#ad.b .beat-a { opacity: 0; transform: translateY(-22px) scale(0.98); }
#ad .beat-b { opacity: 0; transform: translateY(28px) scale(0.98); transition: opacity 420ms ease 230ms, transform 700ms var(--ease) 230ms; }
#ad.b .beat-b { opacity: 1; transform: none; }
`;

const card = widgetFrame(widgetUrl(SITE, { s: "90" }), "card");
const stack = widgetFrame(widgetUrl(SITE, { l: "stack", s: "80" }), "stack");

const HTML = `
<div class="bg"></div><div class="grid"></div>
<div class="tag in-fade" style="--d:0ms"><i></i><span class="label">Tally · rank overlay</span></div>
<p class="label demo-corner in-fade" style="--d:300ms">Demo data</p>

<h1 class="display h1 beat-a">
  <span class="in-rise" style="--d:150ms">Show your rank</span>
  <span class="amber in-rise" style="--d:320ms">on stream.</span>
</h1>
<div class="wslot beat-a" style="top:232px"><div class="in-rise" style="--d:650ms">${card}</div></div>
<div class="chips beat-a">
  <span class="chip in-pop" style="--d:1300ms">OBS</span>
  <span class="chip in-pop" style="--d:1420ms">TikTok LIVE Studio</span>
</div>
<p class="sub beat-a"><span class="in-fade" style="--d:1700ms">Live rank, RR and session stats</span></p>

<h2 class="display h2 beat-b">
  <span>Vertical layout</span>
  <span class="amber">for TikTok LIVE</span>
</h2>
<div class="wslot beat-b" style="top:166px">${stack}</div>
`;

export const reveal = {
  name: "02-reveal",
  duration: 4.8,
  async setup(page) {
    await page.goto(SITE, { settle: 1500 });
    await page.evaluate(HIDE_CLUTTER);
    await page.evaluate(MOUNT(HTML, CSS));
    await page.evaluate(WIRE_FRAMES);
    await page.evaluate(FRAMES_READY);
    await sleep(500);
  },
  async play(page) {
    const start = Date.now();
    await page.evaluate(GO);
    await sleep(2700 - (Date.now() - start));
    await page.evaluate("document.getElementById('ad').classList.add('b')");
  },
};
