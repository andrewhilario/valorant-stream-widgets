// Makes a contact sheet of a clip: one frame every so often, in a grid, so a clip can be checked at a glance.
//   node promo/sheet.mjs 01-hook            frames every 0.5 s
//   node promo/sheet.mjs 01-hook 0.25       frames every 0.25 s

import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { OUT } from "./lib/clip.mjs";

const [name, every = "0.5"] = process.argv.slice(2);
if (!name) {
  console.error("Usage: node promo/sheet.mjs <clip name, or a path to an mp4> [seconds between frames]");
  process.exit(1);
}
const input = name.endsWith(".mp4") ? name : join(OUT, "clips", `${name}.mp4`);
const dir = join(OUT, "sheets");
mkdirSync(dir, { recursive: true });
const file = join(dir, `${name.replace(/^.*[\\/]/, "").replace(/\.mp4$/, "")}.png`);

const duration = Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", input]).toString());
const count = Math.ceil(duration / Number(every));
const cols = Math.min(count, 6);
const rows = Math.ceil(count / cols);

execFileSync(
  "ffmpeg",
  ["-y", "-v", "error", "-i", input, "-vf", `fps=1/${every},scale=270:480,tile=${cols}x${rows}:padding=6:color=0x222222`, "-frames:v", "1", file],
  { stdio: "inherit" },
);
console.log(`${count} frames, ${duration.toFixed(2)} s -> ${file}`);
