// Re-attaches with the newest blur, checks the existing key is hidden, opens the "Generate New Key" dialog (looking only: nothing
// is submitted), takes a picture and an outline of it, and closes it with Escape.
//   HENRIK_SESSION=<state-file> HENRIK_LITERALS=<name> node promo/tutorial/explore3.mjs <dir>

import { join } from "node:path";
import { FIND, OUTLINE, attach, click, safe, shot } from "./lib.mjs";
import { sleep } from "../lib/cdp.mjs";

const dir = process.argv[2];
const page = await attach();
try {
  console.log("keys page:", JSON.stringify(await safe(page)));
  await shot(page, join(dir, "keys-1.jpg"));

  const button = await page.evaluate(FIND("Generate New Key"));
  if (!button) throw new Error('No "Generate New Key" button found.');
  await click(page, button.x + button.w / 2, button.y + button.h / 2);
  await sleep(1500);
  console.log("dialog:", JSON.stringify(await safe(page)));
  console.log(JSON.stringify(await page.evaluate(OUTLINE)));
  await shot(page, join(dir, "dialog-1.jpg"));

  for (const type of ["keyDown", "keyUp"]) {
    await page.send("Input.dispatchKeyEvent", { type, key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  }
  await sleep(800);
  const after = await page.evaluate(OUTLINE);
  console.log("after Escape:", after.items.map((i) => i.text).filter(Boolean).join(" | "));
} finally {
  process.exit(0);
}
