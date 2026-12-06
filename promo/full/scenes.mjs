// The Full layout ad, about 26 s. Same recipe as the rank and Mastery ads: every picture of the widget is the real widget page,
// loaded in demo mode (the layout is the link's l=full) and fed the same "react" messages the editor's Try buttons send; the other
// scenes are motion graphics in the ad's look. All numbers are the widget's demo data, and the ad says so in the corner.
// The Full layout is not on the live site until it is deployed, so record this one from a local build:
//   SITE=http://localhost:3011 node promo/full/render.mjs        (the end card still shows the real address)

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { AD, SITE } from "../config.mjs";
import { GO, HIDE_CLUTTER, MOUNT, WIRE_FRAMES, widgetFrame, widgetUrl } from "../lib/brand.mjs";
import { sleep } from "../lib/cdp.mjs";
import { clock } from "../lib/motion.mjs";

// The Full card is 39em wide: at 60% it is about 374 px, which fits the phone canvas (432 px) with room at the sides.
const fullUrl = (params) => widgetUrl(SITE, { l: "full", s: "60", ...params });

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

const TAG = `<div class="tag in-fade" style="--d:0ms"><i></i><span class="label">Tally · Full layout</span></div>`;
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
#ad .headline { position: absolute; left: 24px; right: 24px; top: 428px; font-size: 39px; display: grid; gap: 2px; white-space: nowrap; }
#ad .headline .amber { font-size: 72px; letter-spacing: -0.035em; }
`;

const HOOK_HTML = `
<div class="bg"></div><div class="grid"></div>
<div class="tag in-fade" style="--d:0ms"><i></i><span class="label">For Valorant streamers</span></div>
<div class="chat">
  <div class="msg" style="--d:60ms"><b style="color:oklch(80% 0.13 160)">mika_ttv</b><span>whats ur k/d this act?</span></div>
  <div class="msg" style="--d:480ms"><b style="color:oklch(80% 0.12 25)">jayjay</b><span>ur on a win streak??</span></div>
  <div class="msg" style="--d:880ms"><b style="color:oklch(80% 0.12 250)">kuya_val</b><span>how many wins this act</span></div>
  <div class="msg" style="--d:1230ms"><b style="color:oklch(84% 0.12 90)">luna</b><span>k/d? 👀</span></div>
</div>
<h1 class="display headline">
  <span class="in-rise" style="--d:1550ms">Chat keeps asking</span>
  <span class="amber in-rise" style="--d:1850ms">your K/D?</span>
</h1>
`;

export const hook = {
  name: "f1-hook",
  duration: 3.2,
  setup: (page) => mount(page, HOOK_HTML, HOOK_CSS),
  play: (page) => page.evaluate(GO),
};

// -------------------------------------------------------------------------------------------------------------- 2 · reveal
const REVEAL_CSS = String.raw`
#ad .h1 { position: absolute; left: 24px; right: 24px; top: 92px; font-size: 46px; display: grid; gap: 0; white-space: nowrap; }
#ad .chips { position: absolute; left: 0; right: 0; top: 506px; display: flex; justify-content: center; gap: 8px; }
#ad .sub { position: absolute; left: 24px; right: 24px; top: 552px; text-align: center; font-size: 16px; color: var(--color-muted); }
`;

const REVEAL_HTML = `
<div class="bg"></div><div class="grid"></div>
${TAG}${DEMO}
<h1 class="display h1">
  <span class="in-rise" style="--d:150ms">Meet the new</span>
  <span class="amber in-rise" style="--d:320ms">Full layout.</span>
</h1>
<div class="wslot" style="top:232px"><div class="in-rise" style="--d:650ms">${widgetFrame(fullUrl({}), "card")}</div></div>
<div class="chips">
  <span class="chip in-pop" style="--d:1500ms">K/D</span>
  <span class="chip in-pop" style="--d:1620ms">Act record</span>
  <span class="chip in-pop" style="--d:1740ms">Win rate</span>
  <span class="chip in-pop" style="--d:1860ms">Win streak</span>
</div>
<p class="sub"><span class="in-fade" style="--d:2300ms">For OBS and TikTok LIVE Studio</span></p>
`;

export const reveal = {
  name: "f2-reveal",
  duration: 4.6,
  setup: (page) => mount(page, REVEAL_HTML, REVEAL_CSS, { widgets: true }),
  play: (page) => page.evaluate(GO),
};

// ---------------------------------------------------------------------------------------------------------------- 3 · ranks
// The same card in three ranks, cross-fading: it takes the colour of the rank (Diamond, Immortal, Radiant are the sample ranks).
const RANKS_CSS = String.raw`
#ad .h1 { position: absolute; left: 24px; right: 24px; top: 92px; font-size: 44px; display: grid; gap: 0; white-space: nowrap; }
#ad .trio { position: absolute; left: 0; right: 0; top: 232px; height: 262px; }
#ad .tr { position: absolute; inset: 0; display: grid; place-items: center; opacity: 0; transition: opacity 380ms ease; }
#ad .tr.on { opacity: 1; }
#ad .tr iframe { border: 0; background: transparent; color-scheme: normal; max-width: none; }
#ad .picks { position: absolute; left: 0; right: 0; top: 506px; display: flex; justify-content: center; gap: 8px; }
#ad .picks .chip { transition: border-color 300ms ease, color 300ms ease, background 300ms ease; }
#ad .picks .chip.on { border-color: oklch(80% 0.15 80 / 0.7); background: oklch(80% 0.15 80 / 0.14); color: var(--color-accent); }
`;

const RANKS_HTML = `
<div class="bg"></div><div class="grid"></div>
${TAG}${DEMO}
<h1 class="display h1">
  <span class="in-rise" style="--d:100ms">It glows in</span>
  <span class="amber in-rise" style="--d:260ms">your rank's colour.</span>
</h1>
<div class="trio in-rise" style="--d:420ms">
  <div class="tr on">${widgetFrame(fullUrl({ demo: "diamond" }), "r0")}</div>
  <div class="tr">${widgetFrame(fullUrl({ demo: "immortal" }), "r1")}</div>
  <div class="tr">${widgetFrame(fullUrl({ demo: "radiant" }), "r2")}</div>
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
  name: "f3-ranks",
  duration: 4.6,
  setup: (page) => mount(page, RANKS_HTML, RANKS_CSS, { widgets: true }),
  async play(page) {
    const t = clock();
    await page.evaluate(GO);
    await t.at(1.7);
    await page.evaluate(SHOW(1));
    await t.at(3.2);
    await page.evaluate(SHOW(2));
  },
};

// ---------------------------------------------------------------------------------------------------------------- 4 · react
const REACT_CSS = String.raw`
#ad .h1 { position: absolute; left: 24px; right: 24px; top: 92px; font-size: 44px; display: grid; gap: 0; white-space: nowrap; }
#ad .note { position: absolute; left: 24px; right: 24px; text-align: center; font-size: 16px; color: var(--color-muted); }
#ad .note b { color: var(--color-ink); font-weight: 500; }
#ad .beat-a { transition: opacity 260ms ease, transform 360ms var(--ease); }
#ad.b .beat-a { opacity: 0; transform: translateY(-20px); }
#ad .beat-b { opacity: 0; transform: translateY(24px); transition: opacity 420ms ease 220ms, transform 650ms var(--ease) 220ms; }
#ad.b .beat-b { opacity: 1; transform: none; }
`;

const REACT_HTML = `
<div class="bg"></div><div class="grid"></div>
${TAG}${DEMO}

<h1 class="display h1 beat-a">
  <span class="in-rise" style="--d:100ms">Win a game,</span>
  <span class="amber in-rise" style="--d:260ms">the streak grows.</span>
</h1>
<h1 class="display h1 beat-b">
  <span>…and when you</span>
  <span class="amber">rank up.</span>
</h1>

<div class="wslot" style="top:232px"><div class="in-rise" style="--d:420ms">${widgetFrame(fullUrl({}), "w")}</div></div>

<p class="note beat-a" style="top:506px"><span class="in-fade" style="--d:1400ms">Counts your <b>wins in a row</b></span></p>
<p class="note beat-b" style="top:506px">The new rank lands, and the glow follows it</p>
`;

const REACT = (kind, n) =>
  `document.getElementById('w').contentWindow.postMessage({ t: 'react', kind: '${kind}', n: ${n} }, location.origin)`;

export const react = {
  name: "f4-react",
  duration: 6.4,
  setup: (page) => mount(page, REACT_HTML, REACT_CSS, { widgets: true }),
  async play(page) {
    const t = clock();
    await page.evaluate(GO);
    await t.at(1.2);
    await page.evaluate(REACT("win", 1));
    await t.at(3.5);
    await page.evaluate("document.getElementById('ad').classList.add('b')");
    await t.at(4.0);
    await page.evaluate(REACT("up", 2));
  },
};

// ------------------------------------------------------------------------------------------------------------------- 5 · know
// What the layout really does, in the order a streamer meets it. It says what the code does (src/widgets/valorant-rank/Widget.tsx,
// useRankData.ts and the "What does the Full layout show?" FAQ entry): keep the rows in step with those.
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
  <div class="row in-rise" style="--d:450ms"><b>Pick Full under Layout</b><span>Switch K/D, the streak and the rest on or off under Show</span></div>
  <div class="row in-rise" style="--d:1700ms"><b>Record and win rate: this Act</b><span>K/D: your last ten ranked games</span></div>
  <div class="row row--key in-rise" style="--d:4300ms"><b>Same free HenrikDev key</b><span>K/D is one extra lookup every few minutes</span></div>
</div>
`;

export const know = {
  name: "f5-know",
  duration: 6.8,
  setup: (page) => mount(page, KNOW_HTML, KNOW_CSS),
  play: (page) => page.evaluate(GO),
};

// -------------------------------------------------------------------------------------------------------------------- 6 · end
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
  name: "f6-end",
  duration: 3.6,
  setup: (page) => mount(page, END_HTML, END_CSS),
  play: (page) => page.evaluate(GO),
};

export const scenes = [hook, reveal, ranks, react, know, end];
