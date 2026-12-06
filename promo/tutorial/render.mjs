// Renders the tutorial's clips into promo/out/clips.   node promo/tutorial/render.mjs [name]
//
// The screen recording only delivers a frame when the picture changes, and a busy machine can drop frames in the middle of a
// camera move, which plays back as a freeze and then a jump. So each clip is checked for gaps inside the moments that move
// (`animated` on the scene) and is rendered again, up to three times, until there are none.

import { renderClip } from "../lib/clip.mjs";
import { dashboard } from "./scene-dashboard.mjs";

const MAX_GAP = 0.14; // seconds; about 7 frames a second at the very least

/**
 * The longest stretch with no frame between two frames that are both inside a window, and where it starts. The hold before a
 * move starts (nothing changes, so no frames come) is not counted: only a pause in the middle of the move is.
 */
export function gaps(times, windows) {
  return windows.map(([from, to]) => {
    const inside = times.filter((t) => t >= from && t <= to);
    let gap = inside.length < 6 ? to - from : 0; // too few frames means it did not move at all
    let at = from;
    for (let i = 1; i < inside.length; i++) {
      if (inside[i] - inside[i - 1] > gap) {
        gap = inside[i] - inside[i - 1];
        at = inside[i - 1];
      }
    }
    return { from, to, gap, at };
  });
}
export const worstGap = (times, windows) => Math.max(0, ...gaps(times, windows).map((g) => g.gap));

const scenes = [dashboard];
const wanted = process.argv.slice(2);
for (const scene of scenes.filter((s) => wanted.length === 0 || wanted.some((w) => s.name.includes(w)))) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    const started = Date.now();
    const { file, frames, times } = await renderClip({ ...scene, keepFrames: process.env.KEEP_FRAMES === "1" });
    const detail = gaps(times, scene.animated ?? []);
    const gap = Math.max(0, ...detail.map((g) => g.gap));
    if (process.env.TUT_LOG) for (const g of detail) console.log(`  window ${g.from}-${g.to} s: longest gap ${(g.gap * 1000).toFixed(0)} ms, starting at ${g.at.toFixed(2)} s`);
    const ok = gap <= MAX_GAP;
    console.log(`${scene.name}: ${frames} frames, longest gap while moving ${(gap * 1000).toFixed(0)} ms -> ${file} (${((Date.now() - started) / 1000).toFixed(1)} s)${ok ? "" : "  too choppy"}`);
    if (ok) break;
    if (attempt === 3) console.log("Still choppy after three tries; the last render was kept. Close other programs and run it again.");
  }
}
