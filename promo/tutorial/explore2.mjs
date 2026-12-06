// Re-attaches with the account name blurred, takes a picture of the Overview, clicks "API Keys" in the sidebar (reading only), and
// takes a picture and an outline of that page.
//   HENRIK_SESSION=<state-file> HENRIK_LITERALS=<name> node promo/tutorial/explore2.mjs <dir>

import { join } from "node:path";
import { FIND, OUTLINE, attach, click, safe, shot } from "./lib.mjs";
import { sleep } from "../lib/cdp.mjs";

const dir = process.argv[2];
const page = await attach();
try {
  console.log("overview:", JSON.stringify(await safe(page)));
  await shot(page, join(dir, "dash-1.jpg"));

  const link = await page.evaluate(FIND("API Keys"));
  if (!link) throw new Error('No "API Keys" item found.');
  await click(page, link.x + link.w / 2, link.y + link.h / 2);
  await sleep(2000);
  console.log("api keys:", JSON.stringify(await safe(page)));
  console.log(JSON.stringify(await page.evaluate(OUTLINE)));
  await shot(page, join(dir, "dash-2.jpg"));
} finally {
  process.exit(0);
}
