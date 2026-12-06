// Renders the Mastery ad's clips into promo/out/clips. With no arguments it renders every scene; name some to render only those.
//   node promo/mastery/render.mjs            all scenes
//   node promo/mastery/render.mjs reveal     just the reveal

import { renderClip } from "../lib/clip.mjs";
import { scenes } from "./scenes.mjs";

const wanted = process.argv.slice(2);
const chosen = scenes.filter((scene) => wanted.length === 0 || wanted.some((w) => scene.name.includes(w)));
if (chosen.length === 0) {
  console.error(`No scene matches ${wanted.join(", ")}. Scenes: ${scenes.map((s) => s.name).join(", ")}`);
  process.exit(1);
}

for (const scene of chosen) {
  const started = Date.now();
  const { file, frames } = await renderClip({ ...scene, keepFrames: process.env.KEEP_FRAMES === "1" });
  console.log(`${scene.name}: ${frames} frames -> ${file} (${((Date.now() - started) / 1000).toFixed(1)} s)`);
}
