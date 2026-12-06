// The look of the ad. It borrows the site's own fonts and colour tokens (they're already on the page the clips are
// recorded from), so the ad matches the site without copying any values. Sizes are in CSS pixels on a 432 x 768 phone
// canvas, which render at 2.5x into the 1080 x 1920 video.

export const BASE_CSS = String.raw`
#ad, #ad * { box-sizing: border-box; }
#ad {
  --ease: cubic-bezier(0.16, 1, 0.3, 1);
  position: fixed; inset: 0; z-index: 2147483000; overflow: hidden;
  background: var(--color-paper); color: var(--color-ink);
  font-family: var(--font-body); -webkit-font-smoothing: antialiased;
}
#ad.hold *, #ad.hold *::before, #ad.hold *::after { animation-play-state: paused !important; }

/* Backdrop: a control-room grid with two soft lights, the same colours the site uses. */
#ad .bg {
  position: absolute; inset: 0;
  background:
    radial-gradient(110% 55% at 12% -5%, oklch(80% 0.15 80 / 0.13), transparent 60%),
    radial-gradient(90% 50% at 105% 105%, oklch(62% 0.14 255 / 0.18), transparent 62%);
}
#ad .grid {
  position: absolute; inset: 0;
  background-image:
    linear-gradient(oklch(95% 0.008 255 / 0.05) 1px, transparent 1px),
    linear-gradient(90deg, oklch(95% 0.008 255 / 0.05) 1px, transparent 1px);
  background-size: 27px 27px;
  -webkit-mask-image: radial-gradient(85% 70% at 50% 42%, #000 25%, transparent 85%);
  mask-image: radial-gradient(85% 70% at 50% 42%, #000 25%, transparent 85%);
}

/* Type */
#ad .display { font-family: var(--font-display); font-weight: 700; letter-spacing: -0.025em; line-height: 1.02; }
#ad .mono { font-family: var(--font-outlier); letter-spacing: 0.02em; }
#ad .amber { color: var(--color-accent); }
#ad .muted { color: var(--color-muted); }
#ad .label {
  font-family: var(--font-outlier); font-size: 12px; letter-spacing: 0.14em; text-transform: uppercase;
  color: var(--color-muted);
}
#ad .demo-corner { position: absolute; right: 24px; top: 64px; opacity: 0.85; }
#ad .tag { position: absolute; left: 24px; top: 64px; display: flex; align-items: center; gap: 8px; }
#ad .tag i { width: 8px; height: 8px; border-radius: 50%; background: var(--color-accent); box-shadow: 0 0 12px var(--color-accent); }

/* A live copy of the real widget page, sized by the widget itself (it reports its own size, as it does to the editor). */
#ad .wslot { position: absolute; left: 0; right: 0; display: grid; place-items: center; }
#ad .wslot iframe { border: 0; background: transparent; color-scheme: normal; max-width: none; }
#ad .chip {
  display: inline-flex; align-items: center; gap: 6px; padding: 7px 12px; border-radius: 999px;
  border: 1px solid var(--color-edge); background: oklch(20% 0.016 255 / 0.7);
  font-family: var(--font-outlier); font-size: 12px; letter-spacing: 0.06em; color: var(--color-ink-2);
}

/* Entrances */
@keyframes rise  { from { opacity: 0; transform: translateY(26px) scale(0.97); } to { opacity: 1; transform: none; } }
@keyframes fade  { from { opacity: 0; } to { opacity: 1; } }
@keyframes drop  { from { opacity: 0; transform: translateY(-18px); } to { opacity: 1; transform: none; } }
@keyframes pop   { 0% { opacity: 0; transform: scale(0.82); } 60% { opacity: 1; transform: scale(1.04); } 100% { opacity: 1; transform: none; } }
@keyframes grow  { from { transform: scaleX(0); } to { transform: scaleX(1); } }
#ad .in-rise { animation: rise 700ms var(--ease) both; animation-delay: var(--d, 0ms); }
#ad .in-fade { animation: fade 600ms ease-out both; animation-delay: var(--d, 0ms); }
#ad .in-drop { animation: drop 600ms var(--ease) both; animation-delay: var(--d, 0ms); }
#ad .in-pop  { animation: pop 560ms var(--ease) both; animation-delay: var(--d, 0ms); }

/* A caption that sits in the safe zone: clear of the status bar above and TikTok's caption and buttons below and right. */
#ad .caption {
  position: absolute; left: 24px; right: 40px; text-wrap: balance;
}
`;

/** The page's own clutter, hidden for the length of a recording: the Buy Me a Coffee button and its pop-up bubble. */
export const HIDE_CLUTTER = `
(() => {
  const style = document.createElement('style');
  style.textContent = '[id^="bmc-"], iframe[src*="buymeacoffee"] { display: none !important; }';
  document.head.appendChild(style);
  for (const el of document.querySelectorAll('div')) {
    if (getComputedStyle(el).position === 'fixed' && /Thank you for your support/i.test(el.textContent)) el.remove();
  }
})();
`;

/** Adds the stylesheet and an empty, opaque, paused #ad layer. Scenes fill it in and then remove "hold" to begin. */
export const MOUNT = (html, extraCss = "") => `
(() => {
  document.getElementById('ad')?.remove();
  document.getElementById('ad-css')?.remove();
  const css = document.createElement('style');
  css.id = 'ad-css';
  css.textContent = ${JSON.stringify(BASE_CSS + extraCss)};
  document.head.appendChild(css);
  const root = document.createElement('div');
  root.id = 'ad';
  root.className = 'hold';
  root.innerHTML = ${JSON.stringify(html)};
  document.documentElement.appendChild(root);
})();
`;

export const GO = `document.getElementById('ad').classList.remove('hold')`;

/**
 * Helpers for scenes that show the real widget. widgetFrame() builds one iframe pointing at the live widget page (the
 * same page OBS loads) and keeps it sized to the widget, which reports its own size by message.
 */
export const widgetUrl = (site, params) => `${site}/w/valorant-rank?${new URLSearchParams({ preview: "1", demo: "1", ...params })}`;

export const widgetFrame = (src, id) =>
  `<iframe id="${id}" src="${src}" scrolling="no" style="width:420px;height:260px"></iframe>`;

export const WIRE_FRAMES = `
(() => {
  window.addEventListener('message', (e) => {
    if (!e.data || e.data.t !== 'size') return;
    for (const frame of document.querySelectorAll('#ad iframe')) {
      if (frame.contentWindow === e.source) {
        frame.style.width = e.data.w + 'px';
        frame.style.height = e.data.h + 'px';
      }
    }
  });
})();
`;

/** Resolves once every widget iframe in the ad has drawn itself (fonts in, first data in). */
export const FRAMES_READY = `
Promise.all([...document.querySelectorAll('#ad iframe')].map((frame) => new Promise((resolve) => {
  const check = () => {
    const w = frame.contentDocument && frame.contentDocument.querySelector('.w[data-ready="true"]');
    if (w && getComputedStyle(w).opacity === '1') resolve(true); else setTimeout(check, 100);
  };
  check();
})))
`;
