// The Agent Mastery overlay ad, about 25 s. Same recipe as the rank ad (promo/scenes): every picture of the widget is the real
// widget page, loaded live from the site in demo mode and fed the same "react" messages the editor's Try buttons send; the
// other scenes are motion graphics in the ad's look. All numbers are the widget's demo data, and the ad says so in the corner.
// Mastery Points are estimates, and the ad says that too, with how the overlay really counts (the "know" scene) and, on the end card,
// the site's Riot wording.

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { AD, SITE } from "../config.mjs";
import { GO, HIDE_CLUTTER, MOUNT, WIRE_FRAMES, widgetFrame } from "../lib/brand.mjs";
import { sleep } from "../lib/cdp.mjs";
import { clock } from "../lib/motion.mjs";

const masteryUrl = (params) => `${SITE}/w/valorant-mastery?${new URLSearchParams({ preview: "1", demo: "mid", ...params })}`;

/** Resolves once every widget iframe has drawn itself (the Mastery widget marks its root .m, the rank widget uses .w). */
const READY = `
Promise.all([...document.querySelectorAll('#ad iframe')].map((frame) => new Promise((resolve) => {
  const check = () => {
    const w = frame.contentDocument && frame.contentDocument.querySelector('.m[data-ready="true"]');
    if (w && getComputedStyle(w).opacity === '1') resolve(true); else setTimeout(check, 100);
  };
  check();
})))
`;

// The site's own Riot wording, so the end card never drifts from the footer.
const site = readFileSync(fileURLToPath(new URL("../../src/config/site.ts", import.meta.url)), "utf8");
const RIOT = /export const riotDisclaimer = `([^`]+)`/.exec(site)?.[1].replace("${site.name}", AD.name);
if (!RIOT) throw new Error("Couldn't find riotDisclaimer in src/config/site.ts");

const TAG = `<div class="tag in-fade" style="--d:0ms"><i></i><span class="label">Tally · Mastery overlay</span></div>`;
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
#ad .headline .amber { font-size: 62px; letter-spacing: -0.035em; }
`;

const HOOK_HTML = `
<div class="bg"></div><div class="grid"></div>
<div class="tag in-fade" style="--d:0ms"><i></i><span class="label">For Valorant streamers</span></div>
<div class="chat">
  <div class="msg" style="--d:60ms"><b style="color:oklch(80% 0.13 160)">mika_ttv</b><span>what level is ur jett?</span></div>
  <div class="msg" style="--d:480ms"><b style="color:oklch(80% 0.12 25)">jayjay</b><span>how long till lvl 10??</span></div>
  <div class="msg" style="--d:880ms"><b style="color:oklch(80% 0.12 250)">kuya_val</b><span>mastery grind today? 👀</span></div>
  <div class="msg" style="--d:1230ms"><b style="color:oklch(84% 0.12 90)">luna</b><span>how many mp left lol</span></div>
</div>
<h1 class="display headline">
  <span class="in-rise" style="--d:1550ms">Chat keeps asking</span>
  <span class="amber in-rise" style="--d:1850ms">your level?</span>
</h1>
`;

export const hook = {
  name: "m1-hook",
  duration: 3.4,
  setup: (page) => mount(page, HOOK_HTML, HOOK_CSS),
  play: (page) => page.evaluate(GO),
};

// -------------------------------------------------------------------------------------------------------------- 2 · reveal
const REVEAL_CSS = String.raw`
#ad .h1 { position: absolute; left: 24px; right: 24px; top: 92px; font-size: 38px; display: grid; gap: 0; white-space: nowrap; }
#ad .h2 { position: absolute; left: 24px; right: 24px; top: 96px; font-size: 30px; display: grid; gap: 2px; white-space: nowrap; }
#ad .chips { position: absolute; left: 0; right: 0; top: 478px; display: flex; justify-content: center; gap: 8px; }
#ad .sub { position: absolute; left: 24px; right: 24px; top: 522px; text-align: center; font-size: 16px; color: var(--color-muted); }

/* Beat A leaves upward quickly, then beat B arrives from below, so the two are never on screen together for long. */
#ad .beat-a { transition: opacity 260ms ease, transform 360ms var(--ease); }
#ad.b .beat-a { opacity: 0; transform: translateY(-22px) scale(0.98); }
#ad .beat-b { opacity: 0; transform: translateY(28px) scale(0.98); transition: opacity 420ms ease 230ms, transform 700ms var(--ease) 230ms; }
#ad.b .beat-b { opacity: 1; transform: none; }
`;

const REVEAL_HTML = `
<div class="bg"></div><div class="grid"></div>
${TAG}${DEMO}

<h1 class="display h1 beat-a">
  <span class="in-rise" style="--d:150ms">Show your Mastery</span>
  <span class="amber in-rise" style="--d:320ms">grind on stream.</span>
</h1>
<div class="wslot beat-a" style="top:232px"><div class="in-rise" style="--d:650ms">${widgetFrame(masteryUrl({ s: "90" }), "card")}</div></div>
<div class="chips beat-a">
  <span class="chip in-pop" style="--d:1300ms">OBS</span>
  <span class="chip in-pop" style="--d:1420ms">TikTok LIVE Studio</span>
</div>
<p class="sub beat-a"><span class="in-fade" style="--d:1700ms">Level, MP and what's left to go</span></p>

<h2 class="display h2 beat-b">
  <span>Vertical layout</span>
  <span class="amber">for TikTok LIVE</span>
</h2>
<div class="wslot beat-b" style="top:166px">${widgetFrame(masteryUrl({ l: "stack", s: "80" }), "stack")}</div>
`;

export const reveal = {
  name: "m2-reveal",
  duration: 4.8,
  setup: (page) => mount(page, REVEAL_HTML, REVEAL_CSS, { widgets: true }),
  async play(page) {
    const t = clock();
    await page.evaluate(GO);
    await t.at(2.7);
    await page.evaluate("document.getElementById('ad').classList.add('b')");
  },
};

// ---------------------------------------------------------------------------------------------------------------- 3 · react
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
  <span class="in-rise" style="--d:100ms">It reacts</span>
  <span class="amber in-rise" style="--d:260ms">as you earn MP.</span>
</h1>
<h1 class="display h1 beat-b">
  <span>…and when you</span>
  <span class="amber">level up.</span>
</h1>

<div class="wslot" style="top:232px"><div class="in-rise" style="--d:420ms">${widgetFrame(masteryUrl({ s: "96" }), "w")}</div></div>

<p class="note beat-a" style="top:486px"><span class="in-fade" style="--d:1400ms">A 35-minute win is about <b>+3,640 MP</b></span></p>
<p class="note beat-b" style="top:486px">The bar fills and the new level lands</p>
`;

const REACT = (kind, n) =>
  `document.getElementById('w').contentWindow.postMessage({ t: 'react', kind: '${kind}', n: ${n} }, location.origin)`;

export const react = {
  name: "m3-react",
  duration: 6.8,
  setup: (page) => mount(page, REACT_HTML, REACT_CSS, { widgets: true }),
  async play(page) {
    const t = clock();
    await page.evaluate(GO);
    await t.at(1.15);
    await page.evaluate(REACT("mp_gain", 1));
    await t.at(3.55);
    await page.evaluate("document.getElementById('ad').classList.add('b')");
    await t.at(4.05);
    await page.evaluate(REACT("level_up", 2));
  },
};

// ---------------------------------------------------------------------------------------------------------------- 4 · steps
const STEPS_CSS = String.raw`
#ad .h1 { position: absolute; left: 24px; right: 24px; top: 92px; font-size: 44px; display: grid; gap: 0; white-space: nowrap; }
#ad .steps { position: absolute; left: 20px; right: 36px; top: 232px; display: grid; gap: 14px; }
#ad .step {
  display: grid; grid-template-columns: 56px 1fr; align-items: center; gap: 14px;
  background: oklch(20% 0.016 255 / 0.78); border: 1px solid var(--color-rule); border-radius: 18px; padding: 16px 18px;
}
#ad .step .n {
  display: grid; place-items: center; width: 56px; height: 56px; border-radius: 14px;
  background: oklch(80% 0.15 80 / 0.14); border: 1px solid oklch(80% 0.15 80 / 0.5);
  font-family: var(--font-outlier); font-size: 22px; color: var(--color-accent);
}
#ad .step b { display: block; font-family: var(--font-display); font-weight: 600; font-size: 22px; line-height: 1.12; letter-spacing: -0.015em; }
#ad .step span { display: block; margin-top: 4px; font-size: 14px; color: var(--color-muted); line-height: 1.3; }
`;

const STEPS_HTML = `
<div class="bg"></div><div class="grid"></div>
${TAG}
<h1 class="display h1">
  <span class="in-rise" style="--d:80ms">Set up in</span>
  <span class="amber in-rise" style="--d:220ms">three steps.</span>
</h1>
<div class="steps">
  <div class="step in-rise" style="--d:600ms"><div class="n">01</div><div><b>Add your Riot ID</b><span>and your free HenrikDev key</span></div></div>
  <div class="step in-rise" style="--d:1150ms"><div class="n">02</div><div><b>Pick your agent</b><span>your level reads itself, you type the MP</span></div></div>
  <div class="step in-rise" style="--d:1700ms"><div class="n">03</div><div><b>Paste one link</b><span>into OBS, Streamlabs or TikTok LIVE Studio</span></div></div>
</div>
`;

export const steps = {
  name: "m4-steps",
  duration: 3.9,
  setup: (page) => mount(page, STEPS_HTML, STEPS_CSS),
  play: (page) => page.evaluate(GO),
};

// ------------------------------------------------------------------------------------------------------------------- 5 · know
// What the overlay really does, in the order a streamer meets it, ending on the estimate. It says what the code does (see
// src/widgets/valorant-mastery/session.ts and NOTES in definition.ts): keep the four rows in step with those.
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
  <div class="row in-rise" style="--d:500ms"><b>Your level reads itself. Type your MP, then play</b><span>It counts matches that finish after you open it</span></div>
  <div class="row in-rise" style="--d:1900ms"><b>Adds MP after each finished match</b><span>A minute or two later, never during a match. Only the agent you pick</span></div>
  <div class="row in-rise" style="--d:3500ms"><b>Fixes itself if it drifts</b><span>It checks your account's level a few minutes after a match. It can't read your MP</span></div>
  <div class="row row--key in-rise" style="--d:4900ms"><b>Estimates, close enough to track your levels</b><span>Riot hasn't published how Performance Score counts</span></div>
</div>
`;

export const know = {
  name: "m5-know",
  duration: 8.65,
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
  <p class="tagline in-rise" style="--d:300ms">Free Valorant Mastery overlay</p>
  <div class="url in-pop" style="--d:600ms">${AD.address}</div>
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
  name: "m6-end",
  duration: 3.7,
  setup: (page) => mount(page, END_HTML, END_CSS),
  play: (page) => page.evaluate(GO),
};

export const scenes = [hook, reveal, react, steps, know, end];
