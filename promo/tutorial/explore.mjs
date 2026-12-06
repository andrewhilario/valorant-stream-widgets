// First look at the page in the host window: installs the blur, reports what is on it (text cut short, keys hidden) and takes
// one picture.   HENRIK_SESSION=<state-file> node promo/tutorial/explore.mjs <picture.jpg>

import { OUTLINE, attach, safe, shot } from "./lib.mjs";

const page = await attach();
try {
  const state = await safe(page);
  console.log(`blur installed: ${state.secrets} secret(s) on the page, ${state.unblurred} unblurred`);
  const outline = await page.evaluate(OUTLINE);
  console.log(JSON.stringify(outline, null, 1));
  if (process.argv[2]) await shot(page, process.argv[2]);
} finally {
  process.exit(0);
}
