// A tiny Chrome DevTools Protocol client with no dependencies (Node 22 has fetch and WebSocket built in).
// It starts a throwaway headless Chrome (its own empty profile, so none of your own browsing is involved), drives one
// page, and records it as a stream of screenshots.

import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
].filter(Boolean);

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function findChrome() {
  const found = CHROME_CANDIDATES.find((path) => existsSync(path));
  if (!found) throw new Error("No Chrome or Edge found. Set CHROME_PATH to its chrome.exe.");
  return found;
}

/** Starts Chrome and returns { page, close }. */
export async function launch({ width, height, scale, args = [], skipOverride = false }) {
  const port = 9300 + Math.floor(Math.random() * 600);
  const profile = mkdtempSync(join(tmpdir(), "tally-promo-"));
  const chrome = spawn(
    findChrome(),
    [
      "--headless=new",
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${profile}`,
      "--no-first-run",
      "--no-default-browser-check",
      "--hide-scrollbars",
      "--mute-audio",
      // The scale factor has to come from the browser itself: the screen recording ignores a per-page override and
      // would come out at 1x. The viewport is then sized below, in CSS pixels, to give exactly 1080 x 1920.
      ...(scale ? [`--force-device-scale-factor=${scale}`] : []),
      "--force-color-profile=srgb",
      "--font-render-hinting=none",
      "--disable-background-timer-throttling",
      "--disable-renderer-backgrounding",
      "--disable-backgrounding-occluded-windows",
      "--autoplay-policy=no-user-gesture-required",
      ...args,
      "about:blank",
    ],
    { stdio: "ignore" },
  );

  // Wait for the debugging endpoint to come up.
  let target;
  for (let i = 0; i < 100 && !target; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      target = list.find((t) => t.type === "page");
    } catch {
      // not up yet
    }
    if (!target) await sleep(100);
  }
  if (!target) {
    chrome.kill();
    throw new Error("Chrome didn't start in time.");
  }

  const page = await Page.connect(target.webSocketDebuggerUrl);
  await page.send("Page.enable");
  await page.send("Runtime.enable");
  // The Buy Me a Coffee button and its pop-up are the site's own, but they have no place in the footage. Not loading
  // the script at all is simpler than hiding what it draws, and it can't pop up late.
  await page.send("Network.enable");
  // The site counts a visit when a page opens (src/lib/analytics.ts). A render is not a visit, so that request is blocked too.
  await page.send("Network.setBlockedURLs", { urls: ["*buymeacoffee*", "*/api/e", "*/api/e?*"] });
  if (!skipOverride) {
    // deviceScaleFactor 0 keeps the browser's own (the flag above).
    await page.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 0, mobile: false });
  }

  const close = async () => {
    try {
      await page.send("Browser.close");
    } catch {
      // already gone
    }
    chrome.kill();
    await sleep(300);
    try {
      rmSync(profile, { recursive: true, force: true });
    } catch {
      // Windows can hold the profile for a moment; the temp folder is harmless.
    }
  };
  return { page, close };
}

export class Page {
  #ws;
  #id = 0;
  #pending = new Map();
  #handlers = new Map();

  static async connect(url) {
    const ws = new WebSocket(url);
    await new Promise((resolve, reject) => {
      ws.onopen = resolve;
      ws.onerror = () => reject(new Error("Couldn't connect to Chrome."));
    });
    return new Page(ws);
  }

  constructor(ws) {
    this.#ws = ws;
    ws.onmessage = (event) => {
      const message = JSON.parse(event.data);
      if (message.id !== undefined) {
        const waiting = this.#pending.get(message.id);
        if (!waiting) return;
        this.#pending.delete(message.id);
        if (message.error) waiting.reject(new Error(`${waiting.method}: ${message.error.message}`));
        else waiting.resolve(message.result);
      } else {
        for (const handler of this.#handlers.get(message.method) ?? []) handler(message.params);
      }
    };
  }

  send(method, params = {}) {
    const id = ++this.#id;
    return new Promise((resolve, reject) => {
      this.#pending.set(id, { resolve, reject, method });
      this.#ws.send(JSON.stringify({ id, method, params }));
    });
  }

  on(method, handler) {
    const list = this.#handlers.get(method) ?? [];
    list.push(handler);
    this.#handlers.set(method, list);
  }

  once(method) {
    return new Promise((resolve) => {
      const handler = (params) => {
        this.#handlers.set(
          method,
          (this.#handlers.get(method) ?? []).filter((h) => h !== handler),
        );
        resolve(params);
      };
      this.on(method, handler);
    });
  }

  /** Runs JavaScript in the page and returns its value (promises are awaited). */
  async evaluate(expression) {
    const result = await this.send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) {
      throw new Error(`In the page: ${result.exceptionDetails.exception?.description ?? result.exceptionDetails.text}`);
    }
    return result.result.value;
  }

  async goto(url, { settle = 1200 } = {}) {
    const loaded = this.once("Page.loadEventFired");
    await this.send("Page.navigate", { url });
    await loaded;
    await sleep(settle);
  }

  /** Waits until a condition evaluated in the page is truthy. */
  async waitFor(expression, { timeout = 15000 } = {}) {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      if (await this.evaluate(`Boolean(${expression})`)) return;
      await sleep(100);
    }
    throw new Error(`Timed out waiting for: ${expression}`);
  }

  mouse(type, x, y, extra = {}) {
    return this.send("Input.dispatchMouseEvent", { type, x, y, button: "none", ...extra });
  }

  async screenshot(path, { quality = 92 } = {}) {
    const { data } = await this.send("Page.captureScreenshot", { format: "jpeg", quality });
    writeFileSync(path, Buffer.from(data, "base64"));
  }

  /**
   * Starts recording what the page shows. Frames arrive whenever the screen changes, each with a timestamp, so a still
   * moment costs nothing and playback speed never depends on how fast this machine could encode.
   * Returns stop(), which resolves to [{ file, at }] with `at` in seconds since the epoch.
   */
  async record(dir, { quality = 92, maxWidth, maxHeight } = {}) {
    mkdirSync(dir, { recursive: true });
    const frames = [];
    const writes = [];
    let stopped = false;
    this.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
      // Acknowledge first so Chrome keeps sending, then write in the background.
      this.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
      // A page that keeps animating can still deliver a frame after stop() was asked for; it belongs to no clip.
      if (stopped) return;
      const file = join(dir, `${String(frames.length).padStart(6, "0")}.jpg`);
      frames.push({ file, at: metadata.timestamp });
      writes.push(Promise.resolve().then(() => writeFileSync(file, Buffer.from(data, "base64"))));
    });
    await this.send("Page.startScreencast", { format: "jpeg", quality, maxWidth, maxHeight, everyNthFrame: 1 });
    return async () => {
      stopped = true;
      await this.send("Page.stopScreencast");
      await Promise.all(writes);
      return frames;
    };
  }
}
