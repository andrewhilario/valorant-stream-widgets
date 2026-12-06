// 0:15 – the overlay reacts. These are the widget's own reactions, triggered the way the editor's "Try a game" buttons do:
// a message to the real widget page, which plays them (and counts RR up, snaps the bar, raises the rank) itself.

import { SITE } from "../config.mjs";
import { FRAMES_READY, GO, HIDE_CLUTTER, MOUNT, WIRE_FRAMES, widgetFrame, widgetUrl } from "../lib/brand.mjs";
import { sleep } from "../lib/cdp.mjs";
import { clock } from "../lib/motion.mjs";

const CSS = String.raw`
#ad .h1 { position: absolute; left: 24px; right: 24px; top: 92px; font-size: 44px; display: grid; gap: 0; white-space: nowrap; }
#ad .note { position: absolute; left: 24px; right: 24px; text-align: center; font-size: 16px; color: var(--color-muted); }
#ad .note b { color: var(--color-ink); font-weight: 500; }

#ad .beat-a { transition: opacity 260ms ease, transform 360ms var(--ease); }
#ad.b .beat-a { opacity: 0; transform: translateY(-20px); }
#ad .beat-b { opacity: 0; transform: translateY(24px); transition: opacity 420ms ease 220ms, transform 650ms var(--ease) 220ms; }
#ad.b .beat-b { opacity: 1; transform: none; }
`;

const widget = widgetFrame(widgetUrl(SITE, { s: "96" }), "w");

const HTML = `
<div class="bg"></div><div class="grid"></div>
<div class="tag in-fade" style="--d:0ms"><i></i><span class="label">Tally · rank overlay</span></div>
<p class="label demo-corner in-fade" style="--d:300ms">Demo data</p>

<h1 class="display h1 beat-a">
  <span class="in-rise" style="--d:100ms">It reacts</span>
  <span class="amber in-rise" style="--d:260ms">when you win.</span>
</h1>
<h1 class="display h1 beat-b">
  <span>…and when you</span>
  <span class="amber">rank up.</span>
</h1>

<div class="wslot" style="top:232px"><div class="in-rise" style="--d:420ms">${widget}</div></div>

<p class="note beat-a" style="top:486px"><span class="in-fade" style="--d:1400ms">A pop and a pass of light</span></p>
<p class="note beat-b" style="top:486px">The badge swells and the new rank rises in</p>
`;

const REACT = (kind, n) =>
  `document.getElementById('w').contentWindow.postMessage({ t: 'react', kind: '${kind}', n: ${n} }, location.origin)`;

export const react = {
  name: "04-react",
  duration: 6.6,
  async setup(page) {
    await page.goto(SITE, { settle: 1500 });
    await page.evaluate(HIDE_CLUTTER);
    await page.evaluate(MOUNT(HTML, CSS));
    await page.evaluate(WIRE_FRAMES);
    await page.evaluate(FRAMES_READY);
    await sleep(500);
  },
  async play(page) {
    const t = clock();
    await page.evaluate(GO);
    await t.at(1.15);
    await page.evaluate(REACT("win", 1));
    await t.at(3.55);
    await page.evaluate("document.getElementById('ad').classList.add('b')");
    await t.at(4.05);
    await page.evaluate(REACT("up", 2));
  },
};
