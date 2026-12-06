// Joins the Compact and Mini ad's clips into the finished video, with a short cross-fade at each join (every scene shares the same
// backdrop, so a fade reads as the content changing, not the picture).   node promo/sizes/assemble.mjs
//
// Writes, in promo/out:
//   compact-mini-ad-9x16.mp4       the full ad, about 27 s, 1080 x 1920: TikTok, Reels, Shorts
//   compact-mini-cover-9x16.png    a still to use as the thumbnail or cover

import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { FPS, OUT } from "../lib/clip.mjs";

const FADE = 0.25;
const PARTS = ["s1-hook", "s2-compact", "s3-mini", "s4-fit", "s5-ranks", "s6-know", "s7-end"];

const duration = (file) =>
  Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]).toString());

const segments = PARTS.map((name) => {
  const file = join(OUT, "clips", `${name}.mp4`);
  if (!existsSync(file)) throw new Error(`Missing ${file}. Run: SITE=http://localhost:3011 node promo/sizes/render.mjs`);
  return { file, length: duration(file) };
});

const inputs = segments.flatMap(({ file, length }) => ["-t", String(length), "-i", file]);
let filter = "";
let label = "[0:v]";
let elapsed = segments[0].length;
for (let i = 1; i < segments.length; i++) {
  const out = i === segments.length - 1 ? "[joined]" : `[x${i}]`;
  filter += `${label}[${i}:v]xfade=transition=fade:duration=${FADE}:offset=${(elapsed - FADE).toFixed(3)}${out};`;
  label = out;
  elapsed += segments[i].length - FADE;
}
// The screen frames are full-range. Video players expect the standard (limited) range with BT.709 colour, tagged as such;
// without this, some of them show the picture with the wrong contrast.
filter += "[joined]scale=in_range=pc:out_range=tv:out_color_matrix=bt709:flags=lanczos+accurate_rnd+full_chroma_int,format=yuv420p[final]";

const output = join(OUT, "compact-mini-ad-9x16.mp4");
execFileSync(
  "ffmpeg",
  [
    "-y", "-v", "error", ...inputs,
    "-filter_complex", filter, "-map", "[final]",
    "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-pix_fmt", "yuv420p", "-r", String(FPS),
    "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv",
    "-movflags", "+faststart", "-an", output,
  ],
  { stdio: "inherit" },
);
console.log(`${output}  ${elapsed.toFixed(1)} s`);

// The cover: the Compact scene, with the headline, the widget and the three chips in.
const cover = join(OUT, "compact-mini-cover-9x16.png");
execFileSync(
  "ffmpeg",
  ["-y", "-v", "error", "-ss", "3.0", "-i", join(OUT, "clips", "s2-compact.mp4"), "-frames:v", "1", "-vf", "scale=in_range=pc:out_range=pc,format=rgb24", cover],
  { stdio: "inherit" },
);
console.log(cover);
