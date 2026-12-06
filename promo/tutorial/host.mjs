// Opens a visible Chrome window with its own empty profile (none of your own Chrome is involved), on a page where you sign in
// yourself, and keeps it open until it is told to stop. When it stops it closes the window and deletes the profile, which is
// where the sign-in lives.
//
//   node promo/tutorial/host.mjs <state-file> [url]
//
// The state file gets { port, profile, pid }; tutorial scripts attach to that port. Create <state-file>.stop (or close the
// window) to end it.

import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { findChrome, sleep } from "../lib/cdp.mjs";

const [stateFile, url = "https://api.henrikdev.xyz/dashboard/"] = process.argv.slice(2);
if (!stateFile) throw new Error("Usage: node host.mjs <state-file> [url]");
const stopFile = `${stateFile}.stop`;
rmSync(stopFile, { force: true });

const port = 9300 + Math.floor(Math.random() * 600);
const profile = mkdtempSync(join(tmpdir(), "tally-henrik-"));

// No password manager in this window: it would offer to save the sign-in into a profile that is about to be deleted anyway.
mkdirSync(join(profile, "Default"), { recursive: true });
writeFileSync(
  join(profile, "Default", "Preferences"),
  JSON.stringify({ credentials_enable_service: false, profile: { password_manager_enabled: false } }),
);

const chrome = spawn(
  findChrome(),
  [
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profile}`,
    "--no-first-run",
    "--no-default-browser-check",
    "--window-size=1100,900",
    "--window-position=60,40",
    url,
  ],
  { stdio: "ignore" },
);
let exited = false;
chrome.on("exit", () => {
  exited = true;
});

writeFileSync(stateFile, JSON.stringify({ port, profile, pid: chrome.pid }));
console.log(`Chrome is open (debugging port ${port}). Waiting for ${stopFile} or for the window to be closed.`);

while (!exited && !existsSync(stopFile)) await sleep(500);

try {
  const list = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
  const ws = new WebSocket(list.webSocketDebuggerUrl);
  await new Promise((resolve) => {
    ws.onopen = () => {
      ws.send(JSON.stringify({ id: 1, method: "Browser.close" }));
      setTimeout(resolve, 500);
    };
    ws.onerror = resolve;
  });
} catch {
  // already gone
}
if (!exited) chrome.kill();
await sleep(1500);
for (let i = 0; i < 10; i++) {
  try {
    rmSync(profile, { recursive: true, force: true });
    break;
  } catch {
    await sleep(500); // Windows can hold the profile for a moment
  }
}
rmSync(stateFile, { force: true });
rmSync(stopFile, { force: true });
console.log(existsSync(profile) ? `Profile left behind: ${profile}` : "Window closed and profile deleted.");
