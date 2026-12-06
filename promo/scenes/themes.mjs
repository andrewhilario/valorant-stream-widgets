// 0:08 – pick a look. The window is the real editor; the big widget above it is a second copy of the real widget page that
// is fed the same messages the editor sends its own preview, so it changes exactly when (and because) the cursor hovers a card.

import { SITE } from "../config.mjs";
import { GO, HIDE_CLUTTER, MOUNT, WIRE_FRAMES, widgetFrame, widgetUrl } from "../lib/brand.mjs";
import { sleep } from "../lib/cdp.mjs";
import { clock, click, glide } from "../lib/motion.mjs";

const WIDGET_SCALE = 78;

const CSS = String.raw`
#ad .h2 { position: absolute; left: 24px; right: 24px; top: 86px; font-size: 33px; display: grid; gap: 0; white-space: nowrap; }
#ad .window {
  position: absolute; left: 16px; right: 16px; top: 394px; height: 208px; overflow: hidden;
  border-radius: 16px; border: 1px solid var(--color-edge); background: var(--color-paper-2);
  box-shadow: 0 22px 60px oklch(4% 0.012 255 / 0.65);
}
#ad .window iframe { display: block; width: 100%; height: 100%; border: 0; background: var(--color-paper-2); color-scheme: normal; }
#ad .pv { position: absolute; left: 0; right: 0; top: 354px; display: flex; justify-content: center; }
#ad .pv .chip { min-width: 150px; justify-content: center; }
#ad .pv .chip i { width: 7px; height: 7px; border-radius: 50%; background: var(--color-muted); }
#ad .pv .chip.live i { background: var(--color-accent); box-shadow: 0 0 10px var(--color-accent); }
#ad .pv .chip b { color: var(--color-ink); font-weight: 500; }

/* The cursor is drawn by the page (a headless browser has none), following the real mouse events. */
#ad .cursor { position: absolute; left: 0; top: 0; z-index: 20; pointer-events: none; opacity: 0; transition: opacity 200ms; }
#ad .cursor.on { opacity: 1; }
#ad .cursor svg { display: block; width: 26px; height: 26px; filter: drop-shadow(0 3px 5px oklch(0% 0 0 / 0.55)); transform: translate(-4px, -3px); transition: transform 90ms ease-out; }
#ad .cursor.down svg { transform: translate(-4px, -3px) scale(0.86); }
#ad .ripple { position: absolute; z-index: 19; width: 12px; height: 12px; margin: -6px 0 0 -6px; border-radius: 50%; border: 2px solid var(--color-accent); pointer-events: none; animation: ripple 620ms ease-out forwards; }
@keyframes ripple { from { opacity: 0.9; transform: scale(0.6); } to { opacity: 0; transform: scale(4.2); } }
`;

const big = widgetFrame(widgetUrl(SITE, { s: String(WIDGET_SCALE) }), "big");

const HTML = `
<div class="bg"></div><div class="grid"></div>
<div class="tag in-fade" style="--d:0ms"><i></i><span class="label">Tally · rank overlay</span></div>
<p class="label demo-corner in-fade" style="--d:300ms">Demo data</p>
<h2 class="display h2">
  <span class="in-rise" style="--d:100ms">Pick a look.</span>
  <span class="amber in-rise" style="--d:240ms">Preview it live.</span>
</h2>
<div class="wslot" style="top:164px"><div class="in-rise" style="--d:420ms">${big}</div></div>
<div class="pv in-fade" style="--d:900ms"><span class="chip" id="chip"><i></i><span id="chipText">Point at a theme</span></span></div>
<div class="window in-rise" style="--d:560ms"><iframe id="editor" src="${SITE}/" scrolling="no"></iframe></div>
<div class="cursor" id="cursor"><svg viewBox="0 0 26 26"><path d="M4 2.5 L4 20.5 L8.6 16.2 L11.8 23.4 L15 22 L11.8 14.9 L18 14.9 Z" fill="#fff" stroke="#0b1016" stroke-width="1.6" stroke-linejoin="round"/></svg></div>
`;

/** Runs inside the page once the editor window has loaded: opens Look, hides the editor's own bars, and wires the mirror and cursor. */
const WIRE = `
(async () => {
  const frame = document.getElementById('editor');
  const win = frame.contentWindow;
  const doc = frame.contentDocument;

  // Quiet the editor's own chrome and third-party button inside the window.
  const style = doc.createElement('style');
  // The tab bar normally sticks under the nav; with the nav gone it would sit on top of the cards, so let it scroll away.
  style.textContent = 'header.nav, .stickybar, .undobar { display: none !important; } .tabs { position: static !important; } html { scroll-behavior: auto !important; }';
  doc.head.appendChild(style);

  // Open the Look tab and scroll the theme cards into the window.
  [...doc.querySelectorAll('[role=tab]')].find((t) => t.textContent === 'Look').click();
  await new Promise((r) => setTimeout(r, 400));
  const legend = doc.querySelector('.gallery').closest('fieldset');
  win.scrollTo(0, legend.getBoundingClientRect().top + win.scrollY - 16);

  // Mirror: whatever the editor tells its own preview, tell the big widget too (at the big widget's size).
  const preview = doc.querySelector('.stage__frame').contentWindow;
  const big = document.getElementById('big').contentWindow;
  preview.addEventListener('message', (e) => {
    if (!e.data) return;
    if (e.data.t === 'config') big.postMessage({ ...e.data, config: { ...e.data.config, scale: ${WIDGET_SCALE} } }, location.origin);
    else if (e.data.t === 'react') big.postMessage(e.data, location.origin);
  });

  // The caption under the widget follows the editor's own "Previewing …" line.
  const note = doc.querySelector('.stage__caption--trial');
  const chip = document.getElementById('chip');
  const text = document.getElementById('chipText');
  const sync = () => {
    const m = /Previewing\\s+(.+?)\\./.exec(note.textContent || '');
    chip.classList.toggle('live', Boolean(m));
    text.innerHTML = m ? 'Previewing <b>' + m[1] + '</b>' : 'Point at a theme';
  };
  new MutationObserver(sync).observe(note, { childList: true, characterData: true, subtree: true });

  // The cursor follows the real mouse events the editor receives.
  const cursor = document.getElementById('cursor');
  const root = document.getElementById('ad');
  const place = (e) => {
    const r = frame.getBoundingClientRect();
    cursor.style.transform = 'translate(' + (r.left + e.clientX) + 'px,' + (r.top + e.clientY) + 'px)';
    cursor.classList.add('on');
  };
  win.addEventListener('mousemove', place, true);
  win.addEventListener('mousedown', (e) => {
    place(e);
    cursor.classList.add('down');
    const r = frame.getBoundingClientRect();
    const ring = document.createElement('i');
    ring.className = 'ripple';
    ring.style.left = r.left + e.clientX + 'px';
    ring.style.top = r.top + e.clientY + 'px';
    root.appendChild(ring);
    setTimeout(() => ring.remove(), 700);
  }, true);
  win.addEventListener('mouseup', () => cursor.classList.remove('down'), true);
  return true;
})()
`;

const READY = `
Promise.all([
  new Promise((resolve) => { const check = () => { const f = document.getElementById('big'); const w = f.contentDocument && f.contentDocument.querySelector('.w[data-ready="true"]'); (w && getComputedStyle(w).opacity === '1') ? resolve(true) : setTimeout(check, 100); }; check(); }),
  new Promise((resolve) => { const check = () => { const d = document.getElementById('editor').contentDocument; (d && d.querySelector('[role=tab]') && d.querySelector('.stage__frame') && d.querySelector('.stage__frame').contentDocument && d.querySelector('.stage__frame').contentDocument.querySelector('.w')) ? resolve(true) : setTimeout(check, 100); }; check(); }),
])
`;

/** Where, in the video's coordinates, to put the pointer for each card: the middle of its miniature. */
const CARDS = `
(() => {
  const frame = document.getElementById('editor');
  const r = frame.getBoundingClientRect();
  return [...frame.contentDocument.querySelectorAll('.gallery__card')].map((card) => {
    const t = card.querySelector('.thumb').getBoundingClientRect();
    return { x: r.left + t.left + t.width * 0.55, y: r.top + t.top + t.height * 0.5 };
  });
})()
`;

let cards = [];

export const themes = {
  name: "03-themes",
  duration: 6.6,
  async setup(page) {
    await page.goto(SITE, { settle: 1500 });
    await page.evaluate(HIDE_CLUTTER);
    await page.evaluate(MOUNT(HTML, CSS));
    await page.evaluate(WIRE_FRAMES);
    await page.evaluate(READY);
    await sleep(800);
    await page.evaluate(WIRE);
    await sleep(500);
    cards = await page.evaluate(CARDS); // [Tactical, Clean, Paper]
  },
  async play(page) {
    const [, clean, paper] = cards;
    const t = clock();
    // Start outside the window, straight below the Clean card: a pointer parked over a card would begin the clip already
    // previewing it, and a path across another card would flash that theme on the way. Clean, Paper and back to Clean are
    // neighbours, so nothing is crossed, and the last click keeps Clean.
    let at = { x: clean.x, y: 650 };
    await page.mouse("mouseMoved", at.x, at.y);
    await page.evaluate(GO);

    await t.at(1.0);
    at = await glide(page, at, clean, 800, { arc: 6 });
    await t.at(2.9);
    at = await glide(page, at, paper, 600, { arc: 4 });
    await t.at(4.4);
    at = await glide(page, at, clean, 600, { arc: 4 });
    await t.at(5.15);
    await click(page, at);
  },
};
