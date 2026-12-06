// Opens each finished video in a real browser and checks it decodes and plays, the way a website's upload page would.
//   node promo/check-video.mjs

import { readdirSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { OUT } from "./lib/clip.mjs";
import { launch } from "./lib/cdp.mjs";

const files = readdirSync(OUT).filter((name) => name.endsWith(".mp4"));
const { page, close } = await launch({ width: 540, height: 960, scale: 1 });
let failed = false;
try {
  for (const name of files) {
    await page.goto(pathToFileURL(join(OUT, name)).href, { settle: 500 });
    const info = await page.evaluate(`new Promise((resolve) => {
      const v = document.querySelector('video');
      if (!v) return resolve({ error: 'no video element' });
      v.muted = true;
      const done = () => resolve({ w: v.videoWidth, h: v.videoHeight, seconds: Number(v.duration.toFixed(2)), error: v.error && v.error.message });
      if (v.readyState >= 2) return done();
      v.addEventListener('loadeddata', done, { once: true });
      v.addEventListener('error', done, { once: true });
      setTimeout(done, 6000);
    })`);
    const ok = !info.error && info.w > 0;
    failed ||= !ok;
    console.log(`${ok ? "plays " : "FAILED"} ${name.padEnd(28)} ${info.w}x${info.h}  ${info.seconds} s  ${info.error ?? ""}`);
  }
} finally {
  await close();
}
process.exit(failed ? 1 : 0);
