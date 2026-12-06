// Joins the rendered clips into the finished videos, with a short cross-fade at each join (every scene shares the same
// backdrop, so a fade reads as the content changing, not the picture).
//   node promo/assemble.mjs
//
// Writes, in promo/out:
//   tally-ad-9x16.mp4         the full ad, about 28 s, 1080 x 1920: TikTok, Reels, Shorts
//   tally-ad-short-9x16.mp4   a cut of about 15 s for short placements
//   tally-demo-4x5.mp4        a demo cut with no hook and no end card, 1080 x 1350, for Reddit and other feeds
//   cover-9x16.png            a still to use as the thumbnail or cover

import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { FPS, OUT } from "./lib/clip.mjs";

const FADE = 0.25;

const duration = (file) =>
  Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]).toString());

/**
 * `parts` are clip names, or { name, from, to } to use only part of a clip (seconds).
 * `crop` is an ffmpeg crop (w:h:x:y) applied to the joined picture.
 */
function cut(parts, output, { crop } = {}) {
  const segments = parts.map((part) => {
    const { name, from = 0, to } = typeof part === "string" ? { name: part } : part;
    const file = join(OUT, "clips", `${name}.mp4`);
    if (!existsSync(file)) throw new Error(`Missing ${file}. Run: node promo/render.mjs`);
    const end = to ?? duration(file);
    return { file, from, length: end - from };
  });

  const inputs = segments.flatMap(({ file, from, length }) => ["-ss", String(from), "-t", String(length), "-i", file]);
  let filter = "";
  let label = "[0:v]";
  let elapsed = segments[0].length;
  for (let i = 1; i < segments.length; i++) {
    const out = i === segments.length - 1 ? "[joined]" : `[x${i}]`;
    filter += `${label}[${i}:v]xfade=transition=fade:duration=${FADE}:offset=${(elapsed - FADE).toFixed(3)}${out};`;
    label = out;
    elapsed += segments[i].length - FADE;
  }
  if (segments.length === 1) filter = "[0:v]null[joined];";
  // The screen frames are full-range. Video players expect the standard (limited) range with BT.709 colour, tagged as
  // such; without this, some of them show the picture with the wrong contrast.
  const range = "scale=in_range=pc:out_range=tv:out_color_matrix=bt709:flags=lanczos+accurate_rnd+full_chroma_int,format=yuv420p";
  filter += crop ? `[joined]crop=${crop},${range}[final]` : `[joined]${range}[final]`;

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
}

cut(["01-hook", "02-reveal", "03-themes", "04-react", "05-steps", "06-end"], join(OUT, "tally-ad-9x16.mp4"));

// The short cut: the hook, the reveal with both layouts, the live theme preview, one win, and the end card.
cut(
  [
    { name: "01-hook", to: 2.9 },
    { name: "02-reveal", from: 0.15, to: 4.25 },
    { name: "03-themes", from: 0.85, to: 4.1 },
    { name: "04-react", from: 0.3, to: 3.0 },
    { name: "06-end", from: 0.3, to: 3.2 },
  ],
  join(OUT, "tally-ad-short-9x16.mp4"),
);

// The demo cut keeps the middle of the picture, where the widget and the editor window are, and drops the rest.
cut(["03-themes", "04-react"], join(OUT, "tally-demo-4x5.mp4"), { crop: "1080:1350:0:140" });

// The cover: the reveal, with the headline and the widget in.
execFileSync(
  "ffmpeg",
  ["-y", "-v", "error", "-ss", "2.3", "-i", join(OUT, "clips", "02-reveal.mp4"), "-frames:v", "1",
   "-vf", "scale=in_range=pc:out_range=pc,format=rgb24", join(OUT, "cover-9x16.png")],
  { stdio: "inherit" },
);
console.log(`${join(OUT, "cover-9x16.png")}`);
