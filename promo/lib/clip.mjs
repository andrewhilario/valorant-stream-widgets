// Turns a recorded page into a clip: launches Chrome, lets a scene set itself up and play, and writes a constant
// 30 fps MP4 from the frames that arrived (see Page.record in cdp.mjs).

import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, sleep } from "./cdp.mjs";

export const ROOT = fileURLToPath(new URL("..", import.meta.url));
export const OUT = join(ROOT, "out");
export const FPS = 30;

/** 432 x 768 CSS pixels at 2.5x is exactly 1080 x 1920: a phone-sized layout, rendered at full 9:16 resolution. */
export const PHONE = { width: 432, height: 768, scale: 2.5 };

const ffmpeg = process.env.FFMPEG_PATH ?? "ffmpeg";

export async function renderClip({ name, duration, setup, play, viewport = PHONE, keepFrames = false }) {
  const frameDir = join(OUT, "frames", name);
  rmSync(frameDir, { recursive: true, force: true });
  mkdirSync(join(OUT, "clips"), { recursive: true });

  const { page, close } = await launch(viewport);
  try {
    await setup(page);
    const stop = await page.record(frameDir, { quality: 93, maxWidth: viewport.width * viewport.scale, maxHeight: viewport.height * viewport.scale });
    await sleep(350); // a frame of the still, covered page, so the clip never opens on something half-built

    const start = Date.now() / 1000;
    await play(page);
    const remaining = duration - (Date.now() / 1000 - start);
    if (remaining > 0) await sleep(remaining * 1000);
    const end = start + duration;

    const frames = await stop();
    const file = join(OUT, "clips", `${name}.mp4`);
    toClip(frames, start, end, file, frameDir);
    if (!keepFrames) rmSync(frameDir, { recursive: true, force: true });
    // `times` (seconds from the clip's start) lets a caller check that a busy machine did not drop frames during a move.
    return { file, frames: frames.length, times: frames.map((f) => f.at - start) };
  } finally {
    await close();
  }
}

/** Frames arrive only when the screen changes. Hold each one until the next arrives, and sample that at 30 fps. */
function toClip(frames, start, end, file, dir) {
  const lines = ["ffconcat version 1.0"];
  let last = null;
  for (let i = 0; i < frames.length; i++) {
    const from = Math.max(frames[i].at, start);
    const to = Math.min(frames[i + 1]?.at ?? end, end);
    if (to <= start || from >= end) continue;
    const length = to - from;
    if (length <= 0) continue;
    lines.push(`file '${frames[i].file.replaceAll("\\", "/")}'`, `duration ${length.toFixed(5)}`);
    last = frames[i].file;
  }
  if (!last) throw new Error("No frames were recorded for this clip.");
  lines.push(`file '${last.replaceAll("\\", "/")}'`); // the concat demuxer ignores the last duration unless the file repeats
  const list = join(dir, "frames.txt");
  writeFileSync(list, lines.join("\n"));

  execFileSync(
    ffmpeg,
    [
      "-y", "-v", "error",
      "-f", "concat", "-safe", "0", "-i", list,
      "-vf", `fps=${FPS},format=yuv420p`,
      "-t", String(end - start),
      // An intermediate: near-lossless, so joining the clips doesn't compress the picture a second time.
      "-c:v", "libx264", "-preset", "medium", "-crf", "6", "-pix_fmt", "yuv420p",
      "-r", String(FPS), "-an", file,
    ],
    { stdio: "inherit" },
  );
}
