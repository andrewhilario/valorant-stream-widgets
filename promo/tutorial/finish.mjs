// Writes a rendered clip as a finished video: the screen frames are full-range, and players expect the standard (limited) range
// with BT.709 colour, tagged as such (the same conversion assemble.mjs does for the ad).
//   node promo/tutorial/finish.mjs <clip name> <output name>        e.g.  t1-dashboard tally-key-dashboard-9x16

import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { FPS, OUT } from "../lib/clip.mjs";

const [name, output] = process.argv.slice(2);
if (!name || !output) throw new Error("Usage: node promo/tutorial/finish.mjs <clip name> <output name>");
mkdirSync(join(OUT, "tutorial"), { recursive: true });
const file = join(OUT, "tutorial", `${output}.mp4`);
const range = "scale=in_range=pc:out_range=tv:out_color_matrix=bt709:flags=lanczos+accurate_rnd+full_chroma_int,format=yuv420p";
execFileSync(
  "ffmpeg",
  [
    "-y", "-v", "error", "-i", join(OUT, "clips", `${name}.mp4`), "-vf", range,
    "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-pix_fmt", "yuv420p", "-r", String(FPS),
    "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv",
    "-movflags", "+faststart", "-an", file,
  ],
  { stdio: "inherit" },
);
console.log(file);
