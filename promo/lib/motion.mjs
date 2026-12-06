// Cursor movement that looks like a hand, and a clock for timing things against a clip.

import { sleep } from "./cdp.mjs";

export const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Starts at zero when created; at(seconds) waits until that moment of the clip. */
export function clock() {
  const start = Date.now();
  return {
    now: () => (Date.now() - start) / 1000,
    at: async (seconds) => {
      const wait = seconds * 1000 - (Date.now() - start);
      if (wait > 0) await sleep(wait);
    },
  };
}

/**
 * Moves the real mouse from one point to another over `ms`, with an ease and a slight arc, sending a move about every
 * frame. These are real input events, so hover styles and pointer handlers in the page react exactly as they do for a person.
 */
export async function glide(page, from, to, ms, { arc = 14 } = {}) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy) || 1;
  const nx = -dy / length;
  const ny = dx / length;
  const start = Date.now();
  for (;;) {
    const t = Math.min(1, (Date.now() - start) / ms);
    const e = easeInOut(t);
    const bend = Math.sin(Math.PI * e) * arc;
    await page.mouse("mouseMoved", from.x + dx * e + nx * bend, from.y + dy * e + ny * bend);
    if (t >= 1) break;
    await sleep(8);
  }
  return to;
}

export async function click(page, at, { hold = 90 } = {}) {
  await page.mouse("mousePressed", at.x, at.y, { button: "left", clickCount: 1, buttons: 1 });
  await sleep(hold);
  await page.mouse("mouseReleased", at.x, at.y, { button: "left", clickCount: 1, buttons: 0 });
}
