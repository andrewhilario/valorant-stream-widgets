// The HenrikDev dashboard part of the tutorial. It is built from real pictures of the dashboard (out/tutorial/stills, taken by
// capture-stills.mjs with the account name, the keys and email addresses blurred inside the page itself): a camera that pans and
// zooms over them, a cursor that goes where a person would click, and captions in the ad's look. The dashboard itself is not
// redrawn, and the cursor and ripples are drawn on top, so nothing here was clicked in the real account.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { SITE } from "../config.mjs";
import { GO, HIDE_CLUTTER, MOUNT } from "../lib/brand.mjs";
import { sleep } from "../lib/cdp.mjs";
import { clock } from "../lib/motion.mjs";

const OUT = join(fileURLToPath(new URL("..", import.meta.url)), "out", "tutorial");
const dash = JSON.parse(readFileSync(join(OUT, "stills", "dashboard.json"), "utf8"));
const uri = (file) => `data:image/jpeg;base64,${readFileSync(join(OUT, "stills", file)).toString("base64")}`;
const { w: VW, h: VH } = dash.view;
const T = dash.targets;
const mid = (r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
// The card sits above TikTok's caption and button area (the bottom quarter) and clear of its right-hand buttons.
const CARD = { w: 384, h: 330 };

const CSS = String.raw`
#ad .h1 { position: absolute; left: 24px; right: 24px; top: 88px; font-size: 38px; display: grid; white-space: nowrap; }
#ad .note { position: absolute; left: 24px; right: 40px; top: 516px; font-size: 16px; line-height: 1.35; color: var(--color-muted); text-wrap: balance; }
#ad .note b { color: var(--color-ink); font-weight: 500; }
#ad .note b.mono { color: var(--color-accent); font-size: 14px; }

#ad .beat { opacity: 0; transform: translateY(16px); transition: opacity 240ms ease, transform 420ms var(--ease); }
#ad.b1 .beat-1, #ad.b2 .beat-2, #ad.b3 .beat-3, #ad.b4 .beat-4 { opacity: 1; transform: none; transition: opacity 420ms ease 200ms, transform 650ms var(--ease) 200ms; }

#ad .screen {
  position: absolute; left: 24px; top: 172px; width: ${CARD.w}px; height: ${CARD.h}px; border-radius: 16px; overflow: hidden;
  border: 1px solid var(--color-edge); background: var(--color-paper); box-shadow: 0 24px 60px oklch(0% 0 0 / 0.5);
}
#ad .cam { position: absolute; left: 0; top: 0; width: ${VW}px; height: ${VH}px; transform-origin: 0 0; --z: 1; transition: transform 1050ms cubic-bezier(0.5, 0, 0.15, 1); will-change: transform; }
#ad .still { position: absolute; left: 0; top: 0; width: ${VW}px; height: ${VH}px; max-width: none; display: block; }
#ad .still.keys { opacity: 0; transition: opacity 140ms linear; }
#ad.keys .still.keys { opacity: 1; }

/* Everything drawn over the pictures keeps its size on screen however far the camera has zoomed (--z is the zoom). */
#ad .cursor {
  position: absolute; left: 0; top: 0; z-index: 5; width: calc(24px / var(--z)); height: auto; opacity: 0;
  fill: var(--color-ink); stroke: var(--color-paper); stroke-width: 1.3; stroke-linejoin: round;
  filter: drop-shadow(0 calc(2px / var(--z)) calc(3px / var(--z)) oklch(0% 0 0 / 0.55));
  transition: transform 800ms cubic-bezier(0.45, 0, 0.2, 1), opacity 240ms ease, width 1050ms cubic-bezier(0.5, 0, 0.15, 1);
}
#ad .ripple {
  position: absolute; z-index: 4; width: calc(64px / var(--z)); height: calc(64px / var(--z));
  margin: calc(-32px / var(--z)) 0 0 calc(-32px / var(--z)); border-radius: 50%;
  border: calc(3px / var(--z)) solid var(--color-accent); opacity: 0; transform: scale(0.2); pointer-events: none;
}
#ad .ripple.go { animation: ripple 640ms ease-out both; }
@keyframes ripple { 0% { opacity: 0.95; transform: scale(0.2); } 100% { opacity: 0; transform: scale(1); } }
#ad .ring {
  position: absolute; z-index: 3; border-radius: calc(10px / var(--z)); pointer-events: none; opacity: 0; transition: opacity 240ms ease;
  border: calc(3px / var(--z)) solid var(--color-accent); box-shadow: 0 0 calc(22px / var(--z)) var(--color-accent);
}
#ad .ring.on { opacity: 1; animation: pulse 1100ms ease-in-out infinite; }
@keyframes pulse { 50% { box-shadow: 0 0 calc(36px / var(--z)) var(--color-accent); } }
#ad .copied {
  position: absolute; z-index: 6; display: inline-flex; align-items: center; gap: calc(6px / var(--z)); white-space: nowrap;
  padding: calc(7px / var(--z)) calc(12px / var(--z)); border-radius: 999px; font-family: var(--font-outlier);
  font-size: calc(14px / var(--z)); color: var(--color-paper); background: var(--color-accent); opacity: 0; transform: scale(0.85);
  transition: opacity 200ms ease, transform 360ms var(--ease);
}
#ad .copied.on { opacity: 1; transform: none; }
`;

const HTML = `
<div class="bg"></div><div class="grid"></div>
<div class="tag in-fade" style="--d:0ms"><i></i><span class="label">Tally · free key</span></div>

<h1 class="display h1 beat beat-1"><span>Get your</span><span class="amber">free key.</span></h1>
<h1 class="display h1 beat beat-2"><span>Click</span><span class="amber">API Keys.</span></h1>
<h1 class="display h1 beat beat-3"><span>First time?</span><span class="amber">Generate New Key.</span></h1>
<h1 class="display h1 beat beat-4"><span>Copy</span><span class="amber">your key.</span></h1>

<div class="screen in-fade" style="--d:200ms">
  <div class="cam" id="cam">
    <img class="still" alt="" src="${uri("overview.jpg")}" />
    <img class="still keys" alt="" src="${uri("api-keys.jpg")}" />
    <div class="ring" id="ring"></div>
    <div class="copied" id="copied">✓ Copied</div>
    <div class="ripple" id="ripple"></div>
    <svg class="cursor" id="cursor" viewBox="0 0 16 23" aria-hidden="true"><path d="M1 1 L1 18 L5.6 14 L8.6 21 L11.4 19.8 L8.4 12.9 L14.5 12.9 Z" /></svg>
  </div>
</div>

<p class="note beat beat-1">Open <b class="mono">api.henrikdev.xyz/dashboard</b> and sign in with Discord.</p>
<p class="note beat beat-2">In the menu on the left.</p>
<p class="note beat beat-3">Top right. Fill in the form.</p>
<p class="note beat beat-4">Click the copy icon. <b>Never show your key on stream.</b></p>
`;

// The few controls the timeline below uses, defined in the page.
const BOOT = String.raw`
(() => {
  const CARD_W = ${CARD.w};
  const ad = document.getElementById('ad');
  const cam = document.getElementById('cam');
  const cursor = document.getElementById('cursor');
  const ring = document.getElementById('ring');
  const ripple = document.getElementById('ripple');
  const copied = document.getElementById('copied');
  // getBoundingClientRect works on the SVG cursor too (offsetWidth does not exist on SVG, so it forced nothing).
  const reflow = (el) => void el.getBoundingClientRect();
  window.TUT = {
    beat(n) { ad.classList.remove('b1', 'b2', 'b3', 'b4'); ad.classList.add('b' + n); },
    // The camera shows the part of the dashboard picture that starts at (rx, ry) and is rw wide (the card's shape decides the height).
    cam(rx, ry, rw, instant) {
      const z = CARD_W / rw;
      if (instant) cam.style.transition = 'none';
      cam.style.setProperty('--z', z);
      cam.style.transform = 'translate(' + (-rx * z) + 'px,' + (-ry * z) + 'px) scale(' + z + ')';
      if (instant) { reflow(cam); cam.style.transition = ''; }
    },
    // Puts the cursor somewhere without moving it there, then shows it.
    place(x, y) {
      cursor.style.transition = 'none';
      cursor.style.transform = 'translate(' + x + 'px,' + y + 'px)';
      reflow(cursor);
      cursor.style.transition = '';
      cursor.style.opacity = 1;
    },
    glide(x, y, ms) {
      cursor.style.transitionDuration = ms + 'ms, 240ms, 1050ms';
      cursor.style.transform = 'translate(' + x + 'px,' + y + 'px)';
    },
    hideCursor() { cursor.style.opacity = 0; },
    click(x, y) {
      ripple.style.left = x + 'px'; ripple.style.top = y + 'px';
      ripple.classList.remove('go'); reflow(ripple); ripple.classList.add('go');
    },
    ring(r, on) {
      if (r) {
        const pad = 5;
        ring.style.left = (r.x - pad) + 'px'; ring.style.top = (r.y - pad) + 'px';
        ring.style.width = (r.w + 2 * pad) + 'px'; ring.style.height = (r.h + 2 * pad) + 'px';
      }
      ring.classList.toggle('on', on);
    },
    keysPage(on) { ad.classList.toggle('keys', on); },
    copied(x, y, on) {
      if (on) { copied.style.left = x + 'px'; copied.style.top = y + 'px'; }
      copied.classList.toggle('on', on);
    },
  };
})();
`;

const call = (name, ...args) => `TUT.${name}(${args.map((a) => JSON.stringify(a)).join(", ")})`;

export const dashboard = {
  name: "t1-dashboard",
  duration: 13.4,
  // When things move (camera and cursor), as [from, to] seconds: the render is checked for dropped frames inside these.
  animated: [[2.7, 3.7], [3.2, 4.1], [5.3, 6.3], [6.4, 7.2], [8.9, 9.9], [10.0, 10.8]],
  async setup(page) {
    await page.goto(SITE, { settle: 1500 });
    await page.evaluate(HIDE_CLUTTER);
    await page.evaluate(MOUNT(HTML, CSS));
    await page.evaluate(BOOT);
    for (const view of [[812, 10, 272], [273, 258, 400], [0, 0, 400]]) {
      await page.evaluate(`${call("keysPage", true)};${call("cam", ...view, true)}`);
      await sleep(350);
    }
    await page.evaluate(`${call("keysPage", false)};${call("cam", 0, 0, 560, true)}`);
    await sleep(600);
  },
  async play(page) {
    const t = clock();
    const nav = mid(T.apiKeysNav); // the menu label, where the cursor goes
    const gen = mid(T.generate);
    const copy = mid(T.copy);
    // TUT_LOG=1 prints when each step really ran, which is how a stalled page shows up.
    const run = async (...code) => {
      const began = t.now();
      await page.evaluate(code.join(";"));
      if (process.env.TUT_LOG) console.log(`  ${began.toFixed(2)}s +${(t.now() - began).toFixed(2)}s  ${code[0].slice(0, 60)}`);
    };

    await page.evaluate(GO);
    await run(call("beat", 1));

    // 2. Click API Keys
    await t.at(2.7);
    await run(call("beat", 2), call("cam", 0, 0, 400), call("place", 330, 250));
    await t.at(3.2);
    await run(call("glide", nav.x, nav.y, 800));
    await t.at(4.05);
    await run(call("ring", T.apiKeysLink, true));
    await t.at(4.45);
    await run(call("click", nav.x, nav.y));
    await t.at(4.6);
    await run(call("keysPage", true), call("ring", null, false));

    // 3. First time? Generate New Key
    await t.at(5.3);
    await run(call("beat", 3), call("cam", 812, 10, 272), call("hideCursor"));
    await t.at(6.2);
    await run(call("place", gen.x - 90, gen.y + 100));
    await t.at(6.4);
    await run(call("glide", gen.x, gen.y, 700));
    await t.at(7.15);
    await run(call("ring", T.generate, true));
    await t.at(7.6);
    await run(call("click", gen.x, gen.y));
    await t.at(8.8);
    await run(call("ring", null, false));

    // 4. Copy your key
    await t.at(8.9);
    await run(call("beat", 4), call("cam", 273, 258, 400), call("hideCursor"));
    await t.at(9.8);
    await run(call("place", copy.x - 70, copy.y + 130));
    await t.at(10.0);
    await run(call("glide", copy.x, copy.y, 700));
    await t.at(10.75);
    await run(call("ring", T.copy, true));
    await t.at(11.15);
    await run(call("click", copy.x, copy.y));
    await t.at(11.25);
    await run(call("copied", copy.x - 118, copy.y - 58, true));
  },
};
