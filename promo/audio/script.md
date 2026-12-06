# Voiceover script for ElevenLabs

Paste it once, generate once, and you get one audio file about as long as the ad (27.8 s). The same text is in
[`paste-into-elevenlabs.txt`](paste-into-elevenlabs.txt). Both are written from [`cues.json`](cues.json): change a line there, run
`node promo/mix.mjs --paste`, and the text file follows.

## The script

```
Chat keeps asking your rank?
Every single stream.
Meet Tally, a free Valorant rank overlay.
Plus a vertical layout for TikTok.
Pick a look and preview it live.
Hover any theme to try it, then click to keep it.
Then watch it react when you win.
A pop and a pass of light.
And when you rank up, the badge swells and the new rank rises in.
Add your I.D., pick a look, paste one link.
It's free.
Val Widgets dot live, link in bio.
```

It is plain text, so it works with any model. Use the same voice and settings as your last take (Speed 1.0), because the length
is worked out from that take.

## Why it is this long

The first version of this script was short and used `<break>` tags to stretch it to the length of the ad. Those tags only work on
some models (ElevenLabs lists Multilingual v2, Flash v2 and Flash v2.5; Eleven v3 and v4 don't support them), and on the model it
was tried with they were ignored, so the audio came out at about 15 s. This version gets its length from the words instead.

A take of the old 236-character script ran about 15 s, which is about 15.7 characters a second. This script is 415 characters, so
it should run about 26.6 s from a first word at 0.2 s, ending about a second before the video does. The lines were written to land
on what is on screen at that pace: "your rank?" with the chat bubbles, "vertical layout" as it appears, "click to keep it" at the
click, "win" at the win pop, "rank up" at the rank-up swell, the three steps as they appear, and the address with the end card.
That holds to about half a second at the speed it was measured at. A faster or slower voice moves everything a little, and because
it is one recording the difference builds up toward the end.

## After you generate

Put the audio under the video so the first word starts at about 0.2 s. If it comes out a little short or long, stretch it a few
percent in your editor (audio speed 0.95 to 1.05) rather than generating again. If it's off by more than that, send me the exact
length and I'll adjust the script.

Or let the mixer do it: save the audio as `promo/audio/full/voice.mp3`, add the music as `promo/audio/music.mp3` (see
[`music.md`](music.md)) and run `node promo/mix.mjs`. It puts voice and music under the video, tells you if the voice runs past
the end of the ad, and writes `promo/out/tally-ad-9x16-voiced.mp4`.

## How it should sound

Friendly and quick, like a streamer talking to chat, not an announcer. A smile in the voice, no hard sell.

**The voice: Liam**, one of ElevenLabs' default voices (so it's on every account). They list it as a young adult voice with energy
and warmth, suited to reels and shorts. I can't listen to audio, so that is their description rather than something I heard: play
the first line with it before committing. If it isn't right, the other default voices to try are Jessica (young, playful,
American) and Charlie (young, Australian, confident and energetic).

- "Chat keeps asking your rank?": curious, a little exasperated, rising on "rank?".
- "Meet Tally...": bright, a tiny lift on "Tally".
- "Then watch it react when you win." and "And when you rank up...": land on **win** and **rank up**.
- "Add your I.D., pick a look, paste one link.": a brisk list, three beats.
- "Val Widgets dot live, link in bio.": confident and plain, "link in bio" a touch quieter. If your call to action on the end card
  is different, change this line (and `AD.cta` in `promo/config.mjs`) to match.

## Settings and spelling

- **Write it the way it's said.** "Val Widgets dot live" for the address (not "valwidgets.live"), and "I.D." so the letters are
  read out. If a model says "live" to rhyme with "give" (in "preview it live" or "dot live"), respell it "lyve".
- **Use a paid plan.** ElevenLabs' free plan isn't licensed for commercial use and needs an attribution; paid plans (from
  Starter) include a commercial licence. Even an ad for a free tool counts as promotion, so generate the final audio while a paid
  plan is active. Check their terms for what happens to the licence if you cancel later.
- If TikTok asks, mark the video as AI-generated content (it's an AI voice).
- Speed: the slider runs 0.7 to 1.2. Slowing a short script down is not a way to reach the ad's length: 0.7 would stretch a 15 s
  take to about 21 s and sound drawn out.

## The 15-second cut

Only if you want that version too. It has its own script, sized the same way (217 characters, about 14 s):

```
Chat keeps asking your rank?
Meet Tally, a free Valorant rank overlay.
Plus a vertical layout.
Pick a look and preview it live.
Then watch it react when you win.
A pop and a pass of light.
Val Widgets dot live, link in bio.
```

Start it at 0.2 s. To mix it, save the audio as `promo/audio/short/voice.mp3` and run `node promo/mix.mjs --cut short`.

## If you want each line placed exactly (optional)

Generate each line as its own clip (`01` to `12`, in `promo/audio/full/`) instead of pasting the script once. The mixer then
starts every line at its own time from `cues.json`, so nothing drifts, and `node promo/mix.mjs --check` says which lines run long
and what speed to regenerate them at. It means twelve generations instead of one, so only do it if the single take comes out too
far off. `node promo/mix.mjs --print` lists the lines with their timing.

## What was checked

The timing is arithmetic from one measurement (the 15 s take), not a test with a real ElevenLabs voice, which I can't run from here.
The mixer's single-file path was run end to end with a built-in Windows voice as a stand-in; that voice's pauses between
sentences are far longer than ElevenLabs', so it says nothing about the real length. Check the length of the clip you get.
