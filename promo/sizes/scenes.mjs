// The Compact and Mini layouts ad, about 27 s. Same recipe as the Full, rank and Mastery ads: every picture of the widget is the real widget
// page, loaded in demo mode (the layout is the link's l=compact or l=mini) and fed the same "react" messages the editor's Try buttons send;
// the other scenes are motion graphics in the ad's look. All numbers are the widget's demo data, and the ad says so in the corner.
// The two layouts are not on the live site until they are deployed, so record this one from a local build:
//   npm run build:next, start the tally-prod server (port 3011), then
//   SITE=http://localhost:3011 node promo/sizes/render.mjs        (the end card still shows the real address)

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { AD, SITE } from "../config.mjs";
import { GO, HIDE_CLUTTER, MOUNT, WIRE_FRAMES, widgetFrame, widgetUrl } from "../lib/brand.mjs";
import { sleep } from "../lib/cdp.mjs";
import { clock } from "../lib/motion.mjs";

// Compact is 300 px wide at 100% and Mini about 232: shown at 125% and 150% they fill the phone canvas (432 px) and read well.
const url = (layout, params) => widgetUrl(SITE, { l: layout, ...params });

/** Resolves once every widget iframe has drawn itself. */
const READY = `
Promise.all([...document.querySelectorAll('#ad iframe')].map((frame) => new Promise((resolve) => {
  const check = () => {
    const w = frame.contentDocument && frame.contentDocument.querySelector('.w[data-ready="true"]');
    if (w && getComputedStyle(w).opacity === '1') resolve(true); else setTimeout(check, 100);
  };
  check();
})))
`;

// The site's own Riot wording, so the end card never drifts from the footer.
const site = readFileSync(fileURLToPath(new URL("../../src/config/site.ts", import.meta.url)), "utf8");
const RIOT = /export const riotDisclaimer = `([^`]+)`/.exec(site)?.[1].replace("${site.name}", AD.name);
if (!RIOT) throw new Error("Couldn't find riotDisclaimer in src/config/site.ts");

// The end card always shows the real address, even when the scenes were recorded from a copy of the site on this computer.
const LOCAL = ["localhost", "127.0.0.1"].includes(new URL(SITE).hostname);
const ADDRESS = LOCAL ? "valwidgets.live" : AD.address;

const TAG = `<div class="tag in-fade" style="--d:0ms"><i></i><span class="label">Tally · Compact and Mini</span></div>`;
const DEMO = `<p class="label demo-corner in-fade" style="--d:300ms">Demo data</p>`;

async function mount(page, html, css, { widgets = false } = {}) {
  await page.goto(SITE, { settle: 1500 });
  await page.evaluate(HIDE_CLUTTER);
  await page.evaluate(MOUNT(html, css));
  if (widgets) {
    await page.evaluate(WIRE_FRAMES);
    await page.evaluate(READY);
    await sleep(500);
  }
}

const REACT = (id, kind, n) =>
  `document.getElementById('${id}').contentWindow.postMessage({ t: 'react', kind: '${kind}', n: ${n} }, location.origin)`;

// ---------------------------------------------------------------------------------------------------------------- 1 · hook
const HOOK_CSS = String.raw`
#ad .chat { position: absolute; left: 20px; right: 36px; top: 108px; height: 290px; display: flex; flex-direction: column; justify-content: flex-end; }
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
#ad .headline { position: absolute; left: 24px; right: 24px; top: 428px; font-size: 36px; display: grid; gap: 2px; white-space: nowrap; }
#ad .headline .amber { font-size: 72px; letter-spacing: -0.035em; }
`;

const HOOK_HTML = `
<div class="bg"></div><div class="grid"></div>
<div class="tag in-fade" style="--d:0ms"><i></i><span class="label">For Valorant streamers</span></div>
<div class="chat">
  <div class="msg" style="--d:60ms"><b style="color:oklch(80% 0.13 160)">mika_ttv</b><span>ur rank card is blocking the map lol</span></div>
  <div class="msg" style="--d:430ms"><b style="color:oklch(80% 0.12 25)">jayjay</b><span>move it to the corner</span></div>
  <div class="msg" style="--d:760ms"><b style="color:oklch(80% 0.12 250)">kuya_val</b><span>can u make it smaller??</span></div>
  <div class="msg" style="--d:1080ms"><b style="color:oklch(84% 0.12 90)">luna</b><span>pls 🙏</span></div>
</div>
<h1 class="display headline">
  <span class="in-rise" style="--d:1350ms">Overlay in the way?</span>
  <span class="amber in-rise" style="--d:1650ms">Go small.</span>
</h1>
`;

export const hook = {
  name: "s1-hook",
  duration: 2.8,
  setup: (page) => mount(page, HOOK_HTML, HOOK_CSS),
  play: (page) => page.evaluate(GO),
};

// ------------------------------------------------------------------------------------------------------------ 2 · compact
const COMPACT_CSS = String.raw`
#ad .h1 { position: absolute; left: 24px; right: 24px; top: 92px; font-size: 46px; display: grid; gap: 0; white-space: nowrap; }
#ad .chips { position: absolute; left: 0; right: 0; top: 460px; display: flex; justify-content: center; gap: 8px; }
#ad .sub { position: absolute; left: 24px; right: 24px; top: 506px; text-align: center; font-size: 16px; color: var(--color-muted); }
`;

const COMPACT_HTML = `
<div class="bg"></div><div class="grid"></div>
${TAG}${DEMO}
<h1 class="display h1">
  <span class="in-rise" style="--d:150ms">Meet</span>
  <span class="amber in-rise" style="--d:320ms">Compact.</span>
</h1>
<div class="wslot" style="top:232px"><div class="in-rise" style="--d:650ms">${widgetFrame(url("compact", { s: "125" }), "card")}</div></div>
<div class="chips">
  <span class="chip in-pop" style="--d:1500ms">K/D</span>
  <span class="chip in-pop" style="--d:1620ms">Act record</span>
  <span class="chip in-pop" style="--d:1740ms">Win rate</span>
</div>
<p class="sub"><span class="in-fade" style="--d:2300ms">Full's small version</span></p>
`;

export const compact = {
  name: "s2-compact",
  duration: 4.2,
  setup: (page) => mount(page, COMPACT_HTML, COMPACT_CSS, { widgets: true }),
  play: (page) => page.evaluate(GO),
};

// -------------------------------------------------------------------------------------------------------------------- 3 · mini
const MINI_CSS = String.raw`
#ad .h1 { position: absolute; left: 24px; right: 24px; top: 92px; font-size: 46px; display: grid; gap: 0; white-space: nowrap; }
#ad .chips { position: absolute; left: 0; right: 0; top: 410px; display: flex; justify-content: center; gap: 8px; }
#ad .sub { position: absolute; left: 24px; right: 24px; top: 456px; text-align: center; font-size: 16px; color: var(--color-muted); }
`;

const MINI_HTML = `
<div class="bg"></div><div class="grid"></div>
${TAG}${DEMO}
<h1 class="display h1">
  <span class="in-rise" style="--d:150ms">And</span>
  <span class="amber in-rise" style="--d:320ms">Mini.</span>
</h1>
<div class="wslot" style="top:250px"><div class="in-rise" style="--d:650ms">${widgetFrame(url("mini", { s: "150" }), "w")}</div></div>
<div class="chips">
  <span class="chip in-pop" style="--d:1500ms">Rank</span>
  <span class="chip in-pop" style="--d:1620ms">RR</span>
  <span class="chip in-pop" style="--d:1740ms">Win streak</span>
</div>
<p class="sub"><span class="in-fade" style="--d:2500ms">The flame lights up on a win streak</span></p>
`;

export const mini = {
  name: "s3-mini",
  duration: 4.4,
  setup: (page) => mount(page, MINI_HTML, MINI_CSS, { widgets: true }),
  async play(page) {
    const t = clock();
    await page.evaluate(GO);
    await t.at(2.0);
    await page.evaluate(REACT("w", "win", 1));
  },
};

// ------------------------------------------------------------------------------------------------------------------- 4 · fit
// Where they go: a drawn example of a stream (clearly labelled as an example, not footage), with the facecam and the minimap marked and
// Mini and Compact tucked into the corners, the way a streamer would place them.
const FIT_CSS = String.raw`
#ad .h1 { position: absolute; left: 24px; right: 24px; top: 92px; font-size: 44px; display: grid; gap: 0; white-space: nowrap; }
#ad .rig {
  position: absolute; left: 20px; right: 36px; top: 196px; height: 330px; border-radius: 20px; overflow: hidden;
  border: 1px solid var(--color-rule);
  background: linear-gradient(165deg, oklch(24% 0.02 255), oklch(16% 0.014 255));
}
#ad .rig::before { content: ""; position: absolute; left: 50%; top: 48%; width: 26px; height: 26px; margin: -13px 0 0 -13px; border-radius: 50%; border: 1px solid oklch(95% 0.008 255 / 0.28); }
#ad .rig .box {
  position: absolute; display: grid; place-items: center; border: 1px dashed var(--color-edge); border-radius: 12px;
  font-family: var(--font-outlier); font-size: 9px; letter-spacing: 0.14em; text-transform: uppercase; color: var(--color-muted);
}
#ad .rig .cam { left: 12px; top: 12px; width: 112px; height: 80px; }
#ad .rig .map { right: 12px; top: 12px; width: 88px; height: 88px; }
#ad .rig .slot { position: absolute; }
#ad .rig .slot iframe { border: 0; background: transparent; color-scheme: normal; max-width: none; display: block; }
#ad .rig .slot--mini { left: 4px; top: 94px; }
#ad .rig .slot--compact { left: 2px; bottom: -2px; }
#ad .rig .tagline { position: absolute; right: 12px; bottom: 10px; font-family: var(--font-outlier); font-size: 9px; letter-spacing: 0.1em; text-transform: uppercase; color: var(--color-muted); opacity: 0.8; }
#ad .note { position: absolute; left: 24px; right: 40px; top: 550px; text-align: center; font-size: 15px; color: var(--color-muted); }
`;

const FIT_HTML = `
<div class="bg"></div><div class="grid"></div>
${TAG}${DEMO}
<h1 class="display h1">
  <span class="in-rise" style="--d:100ms">Tuck them in</span>
  <span class="amber in-rise" style="--d:260ms">a corner.</span>
</h1>
<div class="rig in-rise" style="--d:420ms">
  <div class="box cam">Facecam</div>
  <div class="box map">Minimap</div>
  <div class="slot slot--mini in-pop" style="--d:1100ms">${widgetFrame(url("mini", { s: "78" }), "m")}</div>
  <div class="slot slot--compact in-pop" style="--d:1600ms">${widgetFrame(url("compact", { s: "90" }), "c")}</div>
  <span class="tagline">Example layout</span>
</div>
<p class="note"><span class="in-fade" style="--d:2300ms">Mini by the facecam, Compact in the corner</span></p>
`;

export const fit = {
  name: "s4-fit",
  duration: 4.6,
  setup: (page) => mount(page, FIT_HTML, FIT_CSS, { widgets: true }),
  play: (page) => page.evaluate(GO),
};

// ---------------------------------------------------------------------------------------------------------------- 5 · ranks
// The same small card in three ranks, cross-fading: it takes the colour of the rank (Diamond, Immortal, Radiant are the sample ranks).
const RANKS_CSS = String.raw`
#ad .h1 { position: absolute; left: 24px; right: 24px; top: 92px; font-size: 44px; display: grid; gap: 0; white-space: nowrap; }
#ad .trio { position: absolute; left: 0; right: 0; top: 232px; height: 200px; }
#ad .tr { position: absolute; inset: 0; display: grid; place-items: center; opacity: 0; transition: opacity 380ms ease; }
#ad .tr.on { opacity: 1; }
#ad .tr iframe { border: 0; background: transparent; color-scheme: normal; max-width: none; }
#ad .picks { position: absolute; left: 0; right: 0; top: 452px; display: flex; justify-content: center; gap: 8px; }
#ad .picks .chip { transition: border-color 300ms ease, color 300ms ease, background 300ms ease; }
#ad .picks .chip.on { border-color: oklch(80% 0.15 80 / 0.7); background: oklch(80% 0.15 80 / 0.14); color: var(--color-accent); }
`;

const RANKS_HTML = `
<div class="bg"></div><div class="grid"></div>
${TAG}${DEMO}
<h1 class="display h1">
  <span class="in-rise" style="--d:100ms">Both glow in</span>
  <span class="amber in-rise" style="--d:260ms">your rank's colour.</span>
</h1>
<div class="trio in-rise" style="--d:420ms">
  <div class="tr on">${widgetFrame(url("compact", { s: "125", demo: "diamond" }), "r0")}</div>
  <div class="tr">${widgetFrame(url("compact", { s: "125", demo: "immortal" }), "r1")}</div>
  <div class="tr">${widgetFrame(url("compact", { s: "125", demo: "radiant" }), "r2")}</div>
</div>
<div class="picks">
  <span class="chip on in-pop" style="--d:900ms">Diamond</span>
  <span class="chip in-pop" style="--d:1020ms">Immortal</span>
  <span class="chip in-pop" style="--d:1140ms">Radiant</span>
</div>
`;

const SHOW = (i) =>
  `document.querySelectorAll('#ad .tr').forEach((el, n) => el.classList.toggle('on', n === ${i})); document.querySelectorAll('#ad .picks .chip').forEach((el, n) => el.classList.toggle('on', n === ${i}))`;

export const ranks = {
  name: "s5-ranks",
  duration: 4.4,
  setup: (page) => mount(page, RANKS_HTML, RANKS_CSS, { widgets: true }),
  async play(page) {
    const t = clock();
    await page.evaluate(GO);
    await t.at(1.6);
    await page.evaluate(SHOW(1));
    await t.at(3.0);
    await page.evaluate(SHOW(2));
  },
};

// ------------------------------------------------------------------------------------------------------------------- 6 · know
// What the layouts really do, in the order a streamer meets it. It says what the code does (src/widgets/valorant-rank/Widget.tsx,
// useRankData.ts and the "What are the Compact and Mini layouts?" FAQ entry): keep the rows in step with those.
const KNOW_CSS = String.raw`
#ad .h1 { position: absolute; left: 24px; right: 24px; top: 92px; font-size: 44px; display: grid; white-space: nowrap; }
#ad .rows { position: absolute; left: 20px; right: 36px; top: 170px; display: grid; gap: 10px; }
#ad .row { background: oklch(20% 0.016 255 / 0.78); border: 1px solid var(--color-rule); border-radius: 18px; padding: 13px 18px 14px; }
#ad .row b { display: block; font-family: var(--font-display); font-weight: 600; font-size: 18px; line-height: 1.15; letter-spacing: -0.015em; text-wrap: balance; }
#ad .row span { display: block; margin-top: 4px; font-size: 14px; color: var(--color-muted); line-height: 1.3; text-wrap: balance; }
#ad .row--key { border-color: oklch(80% 0.15 80 / 0.55); background: oklch(80% 0.15 80 / 0.1); }
#ad .row--key b { color: var(--color-accent); }
`;

const KNOW_HTML = `
<div class="bg"></div><div class="grid"></div>
${TAG}
<h1 class="display h1"><span class="in-rise" style="--d:80ms">Good to know.</span></h1>
<div class="rows">
  <div class="row in-rise" style="--d:450ms"><b>Pick Compact or Mini under Layout</b><span>The Size slider scales either one</span></div>
  <div class="row in-rise" style="--d:1500ms"><b>Compact: record and win rate are this Act</b><span>K/D: your last ten ranked games</span></div>
  <div class="row in-rise" style="--d:2700ms"><b>Mini: rank, RR and win streak</b><span>The flame shows from two wins in a row</span></div>
  <div class="row row--key in-rise" style="--d:3700ms"><b>Same free HenrikDev key</b><span>Compact adds a K/D lookup every few minutes, Mini adds none</span></div>
</div>
`;

export const know = {
  name: "s6-know",
  duration: 5.0,
  setup: (page) => mount(page, KNOW_HTML, KNOW_CSS),
  play: (page) => page.evaluate(GO),
};

// -------------------------------------------------------------------------------------------------------------------- 7 · end
const END_CSS = String.raw`
#ad .center { position: absolute; left: 0; right: 0; top: 112px; display: grid; justify-items: center; text-align: center; gap: 0; }
#ad .mark { display: flex; align-items: center; gap: 14px; }
#ad .mark i { width: 22px; height: 22px; border-radius: 50%; background: var(--color-accent); box-shadow: 0 0 34px var(--color-accent); }
#ad .mark b { font-family: var(--font-display); font-weight: 700; font-size: 74px; letter-spacing: -0.04em; line-height: 1; }
#ad .tagline { margin-top: 10px; font-size: 20px; color: var(--color-ink-2); }
#ad .url {
  position: relative; margin-top: 34px; padding: 14px 24px 18px; border-radius: 20px;
  background: oklch(80% 0.15 80 / 0.12); border: 1px solid oklch(80% 0.15 80 / 0.55);
  font-family: var(--font-display); font-weight: 700; font-size: 38px; letter-spacing: -0.025em; color: var(--color-accent);
}
#ad .chips { margin-top: 26px; display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; max-width: 360px; }
#ad .cta { margin-top: 30px; font-family: var(--font-outlier); font-size: 15px; letter-spacing: 0.14em; text-transform: uppercase; color: var(--color-ink); }
#ad .cta::before, #ad .cta::after { content: ""; display: inline-block; width: 26px; height: 1px; background: var(--color-edge); vertical-align: middle; margin: 0 12px; }
#ad .fine { position: absolute; left: 36px; right: 36px; top: 506px; text-align: center; font-family: var(--font-outlier); font-size: 10px; line-height: 1.5; letter-spacing: 0.04em; color: var(--color-muted); opacity: 0.85; text-wrap: balance; }
`;

const END_HTML = `
<div class="bg"></div><div class="grid"></div>
<div class="center">
  <div class="mark in-pop" style="--d:80ms"><i></i><b>${AD.name}</b></div>
  <p class="tagline in-rise" style="--d:300ms">${AD.tagline}</p>
  <div class="url in-pop" style="--d:600ms">${ADDRESS}</div>
  <div class="chips">
    <span class="chip in-pop" style="--d:900ms">Free</span>
    <span class="chip in-pop" style="--d:1020ms">No Tally account</span>
    <span class="chip in-pop" style="--d:1140ms">OBS + TikTok LIVE</span>
  </div>
  ${AD.cta ? `<p class="cta in-fade" style="--d:1500ms">${AD.cta}</p>` : ""}
</div>
<p class="fine in-fade" style="--d:1700ms">${RIOT}</p>
`;

export const end = {
  name: "s7-end",
  duration: 3.4,
  setup: (page) => mount(page, END_HTML, END_CSS),
  play: (page) => page.evaluate(GO),
};

export const scenes = [hook, compact, mini, fit, ranks, know, end];
