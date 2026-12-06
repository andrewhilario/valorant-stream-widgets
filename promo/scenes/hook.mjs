// 0:00 – chat keeps asking "what rank are you?" Motion graphics only; nothing here is the product yet.

import { SITE } from "../config.mjs";
import { GO, HIDE_CLUTTER, MOUNT } from "../lib/brand.mjs";

const CSS = String.raw`
#ad .chat {
  position: absolute; left: 20px; right: 36px; top: 108px; height: 290px;
  display: flex; flex-direction: column; justify-content: flex-end;
}
#ad .msg {
  display: flex; align-items: baseline; gap: 8px;
  background: var(--color-paper-3); border: 1px solid var(--color-rule); border-radius: 14px;
  padding: 0 14px; margin-top: 0; max-height: 0; opacity: 0; overflow: hidden;
  font-size: 17px; line-height: 1.25;
  animation: msgin 560ms var(--ease) both; animation-delay: var(--d);
}
#ad .msg b { font-family: var(--font-display); font-weight: 600; font-size: 15px; white-space: nowrap; }
@keyframes msgin {
  from { max-height: 0; opacity: 0; transform: translateY(20px) scale(0.97); margin-top: 0; padding-top: 0; padding-bottom: 0; }
  to   { max-height: 64px; opacity: 1; transform: none; margin-top: 10px; padding-top: 10px; padding-bottom: 10px; }
}
#ad .headline { position: absolute; left: 24px; right: 24px; top: 428px; font-size: 39px; display: grid; gap: 2px; white-space: nowrap; }
#ad .headline .amber { font-size: 72px; letter-spacing: -0.035em; }
`;

const HTML = `
<div class="bg"></div><div class="grid"></div>
<div class="tag in-fade" style="--d:0ms"><i></i><span class="label">For Valorant streamers</span></div>
<div class="chat">
  <div class="msg" style="--d:60ms"><b style="color:oklch(80% 0.13 160)">mika_ttv</b><span>what rank are u?</span></div>
  <div class="msg" style="--d:480ms"><b style="color:oklch(80% 0.12 25)">jayjay</b><span>rank??</span></div>
  <div class="msg" style="--d:880ms"><b style="color:oklch(80% 0.12 250)">kuya_val</b><span>bro just say ur rank lol</span></div>
  <div class="msg" style="--d:1230ms"><b style="color:oklch(84% 0.12 90)">luna</b><span>ur rank? 👀</span></div>
</div>
<h1 class="display headline">
  <span class="in-rise" style="--d:1550ms">Chat keeps asking</span>
  <span class="amber in-rise" style="--d:1850ms">your rank?</span>
</h1>
`;

export const hook = {
  name: "01-hook",
  duration: 3.4,
  async setup(page) {
    await page.goto(SITE, { settle: 1500 });
    await page.evaluate(HIDE_CLUTTER);
    await page.evaluate(MOUNT(HTML, CSS));
  },
  async play(page) {
    await page.evaluate(GO);
  },
};
