// Puts a voiceover and a music bed under the finished ad, in one command.
//
//   node promo/mix.mjs               the full cut: voice lines from promo/audio/full, music from promo/audio/music.*
//   node promo/mix.mjs --cut short   the 15 s cut: voice lines from promo/audio/short
//   node promo/mix.mjs --print       print each line with its timing window
//   node promo/mix.mjs --paste       write audio/paste-into-elevenlabs.txt: the script to paste into ElevenLabs once, pauses included
//   node promo/mix.mjs --check       check your recorded lines against their timing windows; write nothing
//
// The voice is either one file for the whole script (voice.mp3 in audio/<cut>, from pasting the script into ElevenLabs once),
// which starts at --voice-at, or one file per line named for its number (01.mp3, 02.mp3 ... "01-hook.wav" works too), which
// places every line at its own cue. The mixer trims the silence off the front of each, evens out their loudness, lowers the
// music while anyone is talking, brings the whole mix to -14 LUFS, and puts it under the video without touching the picture.
//
// Options:
//   --music-gain -8    dB applied to the music before it ducks
//   --duck 8           how hard the music ducks under the voice (a ratio; 1 turns ducking off)
//   --voice-gain 0     dB
//   --music-offset 0   seconds. Positive skips that much of the music's start; negative starts the music later
//   --voice-at 0.2     only for a single full-length voice file (audio/<cut>/voice.mp3): when it starts
//   --loudness -14     LUFS of the finished mix
//   --dir <folder>     audio folder (default promo/audio)
//   --out <file>       output file (default out/<video>-voiced.mp4)
//   --stems            also write voice.wav and music.wav beside the output, to hear each part alone

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, extname, join } from "node:path";
import { OUT, ROOT } from "./lib/clip.mjs";

const AUDIO_EXTENSIONS = new Set([".mp3", ".wav", ".m4a", ".aac", ".ogg", ".flac", ".opus"]);
/** Where each voice line is levelled to before they are mixed. The whole mix is then brought to --loudness. */
const VOICE_LUFS = -18;
/** A sliver of lead-in is kept in front of each line so a hard first consonant isn't clipped. */
const LEAD_KEEP = 0.03;
const MUSIC_FADE_IN = 0.5;
const MUSIC_FADE_OUT = 0.9;

// ── Arguments ───────────────────────────────────────────────────────────────────────────────────────────────────────

function parseArguments(argv) {
  const opts = {
    cut: "full", check: false, print: false, paste: false, stems: false,
    musicGain: -8, duck: 8, voiceGain: 0, musicOffset: 0, voiceAt: 0.2, loudness: -14,
    dir: join(ROOT, "audio"), out: null,
  };
  const numbers = {
    "--music-gain": "musicGain", "--duck": "duck", "--voice-gain": "voiceGain", "--music-offset": "musicOffset",
    "--voice-at": "voiceAt", "--loudness": "loudness",
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--check") opts.check = true;
    else if (arg === "--print") opts.print = true;
    else if (arg === "--paste") opts.paste = true;
    else if (arg === "--stems") opts.stems = true;
    else if (arg === "--cut") opts.cut = argv[++i];
    else if (arg === "--dir") opts.dir = argv[++i];
    else if (arg === "--out") opts.out = argv[++i];
    else if (arg in numbers) {
      const value = Number(argv[++i]);
      if (!Number.isFinite(value)) fail(`${arg} needs a number.`);
      opts[numbers[arg]] = value;
    } else fail(`Unknown option ${arg}. See the top of promo/mix.mjs.`);
  }
  return opts;
}

function fail(message) {
  console.error(message);
  process.exit(1);
}

// ── ffmpeg helpers ──────────────────────────────────────────────────────────────────────────────────────────────────

/** Runs ffmpeg and returns what it printed to stderr (that is where its measurements go). Throws with the tail on failure. */
function ffmpeg(args) {
  const run = spawnSync("ffmpeg", ["-hide_banner", "-nostdin", ...args], { encoding: "utf8", maxBuffer: 256 << 20 });
  if (run.error) throw new Error(`Couldn't run ffmpeg: ${run.error.message}`);
  if (run.status !== 0) throw new Error(`ffmpeg failed:\n${(run.stderr ?? "").split("\n").slice(-14).join("\n")}`);
  return run.stderr ?? "";
}

function duration(file) {
  const run = spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file], { encoding: "utf8" });
  const seconds = Number(run.stdout);
  if (!Number.isFinite(seconds)) throw new Error(`Couldn't read the length of ${file}`);
  return seconds;
}

/** The JSON block loudnorm prints when asked to analyse. */
function loudnormReport(log) {
  const match = log.match(/\{[^{}]*"input_i"[^{}]*\}/);
  if (!match) throw new Error("ffmpeg gave no loudness measurement.");
  const report = JSON.parse(match[0]);
  for (const key of ["input_i", "input_tp", "input_lra", "input_thresh", "target_offset"]) {
    if (!Number.isFinite(Number(report[key]))) throw new Error(`The audio is silent or too short to measure (${key} = ${report[key]}).`);
  }
  return report;
}

/** How much silence is at the front and back of a clip, so a line starts when its speech starts. */
function silenceAround(file, total) {
  const log = ffmpeg(["-i", file, "-af", "silencedetect=noise=-48dB:duration=0.04", "-f", "null", "-"]);
  const starts = [...log.matchAll(/silence_start:\s*(-?[\d.e+-]+)/g)].map((m) => Number(m[1]));
  const ends = [...log.matchAll(/silence_end:\s*(-?[\d.e+-]+)/g)].map((m) => Number(m[1]));
  let lead = 0;
  let tail = 0;
  if (starts.length && starts[0] <= 0.02 && ends.length) lead = ends[0];
  if (starts.length > ends.length) tail = total - starts[starts.length - 1];
  else if (starts.length && ends.length && Math.abs(ends[ends.length - 1] - total) < 0.06) tail = ends[ends.length - 1] - starts[starts.length - 1];
  if (lead >= total - 0.05) throw new Error(`${basename(file)} is silent.`);
  return { lead: Math.max(0, lead), tail: Math.max(0, tail) };
}

// ── Finding the audio ───────────────────────────────────────────────────────────────────────────────────────────────

function audioFiles(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => AUDIO_EXTENSIONS.has(extname(name).toLowerCase()))
    .map((name) => join(dir, name));
}

/** The file for line `id`: the one whose name starts with that number. If there are several, the newest. */
function lineFile(dir, id) {
  const matches = audioFiles(dir).filter((file) => Number(/^\d+/.exec(basename(file))?.[0]) === id);
  matches.sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs);
  if (matches.length > 1) console.warn(`  note: ${matches.length} files look like line ${id}; using the newest, ${basename(matches[0])}`);
  return matches[0] ?? null;
}

function musicFile(dir, cut) {
  for (const folder of [join(dir, cut), dir]) {
    const found = audioFiles(folder).find((file) => /^music/i.test(basename(file)));
    if (found) return found;
  }
  return null;
}

// ── The mix ─────────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * One filter graph for the whole mix. `lines` have their input number, start, how much lead to trim and their loudness
 * measurement. The graph ends at [premix] (or, for stems, also at [voiceStem] and [musicStem]).
 */
function buildGraph({ lines, music, total, opts, stems }) {
  const graph = [];

  for (const line of lines) {
    const n = line.loudness;
    const trim = Math.max(0, line.lead - LEAD_KEEP);
    const kept = line.lead - trim; // how much silence is still in front of the first word
    const delay = Math.max(0, Math.round((line.at - kept) * 1000));
    graph.push(
      `[${line.input}:a]atrim=start=${trim.toFixed(3)},asetpts=PTS-STARTPTS,aformat=sample_fmts=fltp:channel_layouts=stereo,` +
        `loudnorm=I=${VOICE_LUFS}:TP=-2:LRA=7:measured_I=${n.input_i}:measured_TP=${n.input_tp}:measured_LRA=${n.input_lra}:` +
        `measured_thresh=${n.input_thresh}:offset=${n.target_offset}:linear=true,aresample=48000,` +
        `volume=${opts.voiceGain}dB,adelay=${delay}|${delay}[v${line.input}]`,
    );
  }

  // asetpts first: amix leaves odd timestamps, and without fresh ones the trim below keeps a fraction of a second of silence.
  const voiceLabels = lines.map((line) => `[v${line.input}]`).join("");
  graph.push(
    `${voiceLabels}amix=inputs=${lines.length}:normalize=0:duration=longest,highpass=f=80,asetpts=N/SR/TB,apad=whole_dur=${total.toFixed(3)},atrim=end=${total.toFixed(3)}[voice]`,
  );

  if (!music) {
    if (stems) graph.push("[voice]asplit=2[premix][voiceStem]");
    else graph.push("[voice]anull[premix]");
    return graph.join(";");
  }

  const off = opts.musicOffset;
  const skip = off > 0 ? `atrim=start=${off},asetpts=PTS-STARTPTS,` : "";
  const later = off < 0 ? `adelay=${Math.round(-off * 1000)}|${Math.round(-off * 1000)},` : "";
  graph.push(
    `[${music.input}:a]aformat=sample_fmts=fltp:channel_layouts=stereo,aresample=48000,${skip}${later}` +
      `asetpts=N/SR/TB,apad=whole_dur=${total.toFixed(3)},atrim=end=${total.toFixed(3)},` +
      `afade=t=in:st=0:d=${MUSIC_FADE_IN},afade=t=out:st=${Math.max(0, total - MUSIC_FADE_OUT).toFixed(3)}:d=${MUSIC_FADE_OUT},` +
      `volume=${opts.musicGain}dB[music]`,
  );

  // Where the voice is, the music steps back. The voice itself is the control signal.
  const voiceOuts = ["[voiceMix]", ...(opts.duck > 1 ? ["[voiceSide]"] : []), ...(stems ? ["[voiceStem]"] : [])];
  graph.push(voiceOuts.length > 1 ? `[voice]asplit=${voiceOuts.length}${voiceOuts.join("")}` : "[voice]anull[voiceMix]");

  let musicLabel = "[music]";
  if (opts.duck > 1) {
    graph.push(`[music][voiceSide]sidechaincompress=threshold=0.02:ratio=${opts.duck}:attack=15:release=350:makeup=1[ducked]`);
    musicLabel = "[ducked]";
  }
  if (stems) {
    graph.push(`${musicLabel}asplit=2[musicMix][musicStem]`);
    musicLabel = "[musicMix]";
  }
  graph.push(`[voiceMix]${musicLabel}amix=inputs=2:normalize=0:duration=longest[premix]`);
  return graph.join(";");
}

const finalStage = (opts, measured) =>
  measured
    ? `[premix]loudnorm=I=${opts.loudness}:TP=-1.5:LRA=11:measured_I=${measured.input_i}:measured_TP=${measured.input_tp}:measured_LRA=${measured.input_lra}:` +
      `measured_thresh=${measured.input_thresh}:offset=${measured.target_offset}:linear=true,aresample=48000,alimiter=limit=0.8:attack=5:release=50:level=0[aout]`
    : `[premix]loudnorm=I=${opts.loudness}:TP=-1.5:LRA=11:print_format=json[aout]`;

// ── Report ──────────────────────────────────────────────────────────────────────────────────────────────────────────

function printLines(cut, spec, opts) {
  const video = join(OUT, spec.video);
  const total = existsSync(video) ? duration(video) : null;
  console.log(`\n${cut.toUpperCase()} CUT${total ? ` · ${total.toFixed(2)} s` : ""} · ${spec.lines.length} lines`);
  console.log(`Pasting the whole script once is simpler (see --paste). For exact placement, generate each line as its own clip instead and save them as ${spec.lines.map((l) => String(l.id).padStart(2, "0")).slice(0, 3).join(", ")} ... into ${join(opts.dir, cut)}\n`);
  for (const line of spec.lines) {
    const words = line.text.split(/\s+/).length;
    console.log(`${String(line.id).padStart(2, "0")}  starts ${line.at.toFixed(2)} s, must end by ${line.by.toFixed(2)} s  (room for ${(line.by - line.at).toFixed(1)} s; about ${words} words)`);
    console.log(`    ${line.text}`);
    console.log(`    on screen: ${line.cue}\n`);
  }
}

/** `m:ss.s`, for telling someone when a line starts. */
const clock = (seconds) => `${Math.floor(seconds / 60)}:${(seconds % 60).toFixed(2).padStart(5, "0")}`;

/** How fast the voice reads, in characters a second. A take of the earlier 236-character script came out at about 15 s. */
const PACE = 15.7;

/** The script as a plain text file, for copying from. It is plain text, pasted in whole and read in one take. */
function pasteText(cues) {
  const rule = "-".repeat(64);
  const lengthOf = (spec) => {
    const file = join(OUT, spec.video);
    return existsSync(file) ? ` (${duration(file).toFixed(1)} seconds)` : "";
  };
  const characters = (spec) => spec.lines.reduce((sum, line) => sum + line.text.length, 0);
  // The first word starts a moment into the video (the first line's `at`), then the take runs at PACE.
  const expected = (spec) => Math.round(spec.lines[0].at + characters(spec) / PACE);

  const full = cues.full;
  const short = cues.short;
  return [
    "TALLY AD - VOICEOVER SCRIPT FOR ELEVENLABS",
    "==========================================",
    "",
    "Paste it once, generate once, download one audio file. It is plain text, so there are no tags to go wrong, and it is long",
    "enough to come out about as long as the ad.",
    "",
    "BEFORE YOU GENERATE",
    "  - Use the same voice and settings as your last take (Speed 1.0). The length is worked out from that take.",
    "  - Copy everything between the dashed lines.",
    "",
    `THE AD${lengthOf(full)}`,
    rule,
    ...full.lines.map((line) => line.text),
    rule,
    "",
    "AFTER YOU GENERATE",
    `  It should come out at about ${expected(full)} seconds. Put it under the video so the first word starts at about ${full.lines[0].at.toFixed(1)} seconds.`,
    "  If it is a little short or long, stretch it a few percent in your editor (audio speed 0.95 to 1.05) rather than generating again.",
    "",
    "",
    `THE 15-SECOND CUT${lengthOf(short)} - only if you want that version too`,
    rule,
    ...short.lines.map((line) => line.text),
    rule,
    `  It should come out at about ${expected(short)} seconds.`,
    "",
  ].join("\n");
}

function checkLines(spec, files, opts) {
  const rows = [];
  let problems = 0;
  for (const line of spec.lines) {
    const file = files.get(line.id);
    if (!file) {
      rows.push(`${String(line.id).padStart(2, "0")}  missing: no file starting with ${String(line.id).padStart(2, "0")} in the folder`);
      problems++;
      continue;
    }
    const total = duration(file);
    const { lead, tail } = silenceAround(file, total);
    const speech = total - lead - tail;
    const end = line.at + speech;
    const room = line.by - line.at;
    const spare = line.by - end;
    // A whole take is mostly pauses, which the speed setting doesn't change: fix it by stretching it, not by regenerating.
    const whole = line.text === "(whole take)";
    const tooLong = whole
      ? `runs ${(-spare).toFixed(2)} s past the end of the ad: speed it up about ${Math.ceil((speech / room - 1) * 100)}% in your editor, or shorten the pauses in cues.json and paste again`
      : `TOO LONG by ${(-spare).toFixed(2)} s: regenerate at speed ${Math.min(1.2, (speech / room) * 1.02).toFixed(2)}+ or trim the words`;
    let status = spare >= 0.15 ? "fits" : spare >= 0 ? "fits, tight" : tooLong;
    if (spare < 0) problems++;
    rows.push(
      `${String(line.id).padStart(2, "0")}  ${basename(file).padEnd(26)} starts ${line.at.toFixed(2)}  speaks ${speech.toFixed(2)} s  ends ${end.toFixed(2)}  limit ${line.by.toFixed(2)}  ${status}`,
    );
  }
  console.log(rows.join("\n"));
  return problems;
}

// ── Main ────────────────────────────────────────────────────────────────────────────────────────────────────────────

const opts = parseArguments(process.argv.slice(2));
const cues = JSON.parse(readFileSync(join(ROOT, "audio", "cues.json"), "utf8"));
const spec = cues[opts.cut];
if (!spec) fail(`No "${opts.cut}" cut in audio/cues.json. Choose one of: ${Object.keys(cues).filter((k) => !k.startsWith("_")).join(", ")}`);

if (opts.print) {
  printLines(opts.cut, spec, opts);
  process.exit(0);
}

if (opts.paste) {
  const file = join(opts.dir, "paste-into-elevenlabs.txt");
  writeFileSync(file, pasteText(cues));
  console.log(file);
  process.exit(0);
}

const video = join(OUT, spec.video);
if (!existsSync(video)) fail(`Missing ${video}. Run: node promo/render.mjs && node promo/assemble.mjs`);
const total = duration(video);

const folder = join(opts.dir, opts.cut);
let files = new Map(spec.lines.map((line) => [line.id, lineFile(folder, line.id)]));
const music = musicFile(opts.dir, opts.cut);

// A single full-length voice file instead of numbered lines: it can't be placed line by line, so it just starts at --voice-at.
if ([...files.values()].every((f) => !f)) {
  const single = audioFiles(folder).find((file) => /^voice/i.test(basename(file)));
  if (single) {
    console.log(`one voice file (${basename(single)}, ${duration(single).toFixed(1)} s) instead of numbered lines: starting it at ${opts.voiceAt} s under a ${total.toFixed(1)} s ad. Lines can't be lined up individually this way.`);
    spec.lines = [{ id: 1, at: opts.voiceAt, by: total, text: "(whole take)", cue: "" }];
    files = new Map([[1, single]]);
  }
}

console.log(`${opts.cut} cut: ${basename(video)}, ${total.toFixed(2)} s`);
console.log(`voice lines from ${folder}`);
console.log(music ? `music: ${basename(music)}` : "music: none found (looking for audio/music.mp3 or similar), so this will be voice only");
console.log("");
const problems = checkLines(spec, files, opts);
if (files.size === 0 || [...files.values()].every((f) => !f)) fail(`\nNo voice lines found. Run with --print to see what to generate.`);
if ([...files.values()].some((f) => !f)) fail(`\nSome lines are missing, so nothing was written.`);
if (opts.check) process.exit(problems ? 1 : 0);
if (problems) console.log("\nSome lines run past their window. The mix will still be written, but they will overlap what follows.");

// Measure each line, then the mix, then write the file.
const inputs = [];
const lines = spec.lines.map((line) => {
  const file = files.get(line.id);
  const length = duration(file);
  const { lead } = silenceAround(file, length);
  const loudness = loudnormReport(
    ffmpeg(["-i", file, "-af", `atrim=start=${Math.max(0, lead - LEAD_KEEP).toFixed(3)},asetpts=PTS-STARTPTS,loudnorm=I=${VOICE_LUFS}:TP=-2:LRA=7:print_format=json`, "-f", "null", "-"]),
  );
  inputs.push(file);
  return { ...line, lead, loudness, input: inputs.length }; // input 0 is the video
});
const musicInput = music ? { input: inputs.push(music) } : null;

const output = opts.out ?? join(OUT, `${basename(spec.video, ".mp4")}-voiced.mp4`);
mkdirSync(dirname(output), { recursive: true });
const inputArgs = ["-i", video, ...inputs.flatMap((file) => ["-i", file])];

console.log("\nmeasuring the mix...");
const analysisGraph = buildGraph({ lines, music: musicInput, total, opts, stems: false });
const premixReport = loudnormReport(
  ffmpeg([...inputArgs, "-filter_complex", `${analysisGraph};${finalStage(opts, null)}`, "-map", "[aout]", "-f", "null", "-"]),
);

console.log("writing...");
const maps = ["-map", "0:v", "-map", "[aout]"];
const stemFiles = [];
const renderGraph = `${buildGraph({ lines, music: musicInput, total, opts, stems: opts.stems })};${finalStage(opts, premixReport)}`;
if (opts.stems) {
  const base = join(dirname(output), basename(output, ".mp4"));
  stemFiles.push(["[voiceStem]", `${base}-voice.wav`]);
  if (musicInput) stemFiles.push(["[musicStem]", `${base}-music.wav`]);
}
const stemMaps = stemFiles.flatMap(([label, file]) => ["-map", label, "-t", String(total), "-c:a", "pcm_s16le", file]);
ffmpeg([
  "-y", ...inputArgs, "-filter_complex", renderGraph,
  ...maps, "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2", "-t", String(total), "-movflags", "+faststart", output,
  ...stemMaps,
]);

// Check what came out.
const heard = ffmpeg(["-i", output, "-map", "0:a", "-af", "ebur128=peak=true", "-f", "null", "-"]);
const summary = heard.slice(heard.lastIndexOf("Summary:"));
const lufs = /I:\s*(-?[\d.]+) LUFS/.exec(summary)?.[1];
const peak = /Peak:\s*(-?[\d.]+) dBFS/.exec(summary)?.[1];
console.log(`\n${output}`);
console.log(`${duration(output).toFixed(2)} s, ${lufs ?? "?"} LUFS, true peak ${peak ?? "?"} dBFS${stemFiles.length ? `\nstems: ${stemFiles.map(([, f]) => basename(f)).join(", ")}` : ""}`);
