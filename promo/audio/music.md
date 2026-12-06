# Background music

## My recommendation

**Generate it in ElevenLabs Music**, since you're already there, using the brief below. It's the best option for this ad for
three reasons:

- It can be built to this ad's beats. The video has a build, a lift, an impact on the rank-up and a pull-back for the three steps,
  and a generated track can be asked to hit them. A stock track can't.
- I can't listen to tracks, so I won't name a stock song I haven't heard. A track I'd be guessing at is worse than one made to fit.
- Licensing is simpler: ElevenLabs says Eleven Music is cleared for nearly all commercial uses, including social media videos
  and advertisements.

Things to know before you generate:

- **Use a paid plan** for anything you publish. ElevenLabs' music terms
  ([Eleven Music model-specific terms](https://elevenlabs.io/eleven-music-model-specific-terms), effective 26 May 2026) say the
  Starter, Creator and Pro plans allow online and offline commercial use except film, TV, radio and studio games, so a social
  video or ad is covered; streaming the track and reselling it are not. The free plan needs an attribution and, as far as I can
  tell, isn't cleared for commercial use. Read the terms yourself before you publish.
- **It costs credits.** A 30 s track is roughly 450 credits (about 900 a minute, from third-party price lists; the app shows
  the exact cost before you generate).
- **Don't put artist names or song titles in the prompt.** ElevenLabs' terms prohibit it.
- Length can be anything from a few seconds up to five minutes. Ask for **30 seconds** (the video is 27.8 s; the mixer trims it
  and fades the last 0.9 s). If the app has no length control, say "30 seconds" in the prompt.
- Add **"instrumental only"** or it may sing.
- Make **one or two variations** (not four, because each costs credits) and pick by ear with the voice on top.

## What the ad needs, and why

The style that fits this ad is **clean, precise and confident, with a slight gaming-broadcast edge**: the same feel as the site
(navy panels, one amber signal colour, instrument-panel precision). Energetic but not aggressive, and sparse in the mid-range so
a voice can sit on top. **120 BPM** is the pick: at that tempo a bar is exactly 2 seconds, and the ad's two biggest moments, the
reactions scene at 14 s and the end card at 24 s, land on bar lines.

| Time | The music | What's on screen |
| --- | --- | --- |
| 0:00 to 0:04 | Sparse intro: a filtered pulse, soft ticks, a rising sweep | chat messages pop in |
| 0:04 | **The beat drops**: kick, bass, pluck | the widget appears |
| 0:08 | One more layer (hats or a counter-line) | "Pick a look" |
| 0:12 to 0:14 | Snare roll build | the end of the theme preview |
| 0:14 | **A bigger lift**: open hats, wider chords | "It reacts when you win" |
| 0:18 | **Cymbal swell and impact** | the rank-up swell |
| 0:20 to 0:24 | Stripped back to kick, bass and pluck, so "Add your I.D." is clear | the three steps |
| 0:24 | **The full groove returns** | the end card |
| 0:27 | A short final hit and tail (the mixer fades the last 0.9 s) | |

Generated music won't hit these times exactly. If the drop lands at 3.6 s or 4.5 s instead of 4.0, that's fine: nudge it with
`node promo/mix.mjs --music-offset 0.4` (positive skips the start of the music, negative delays it), or generate another
variation.

## Prompt A: the one I'd start with

```
Instrumental only. Modern electronic pop for a tech product ad, 120 BPM, 4/4, minor key. Confident, clean and precise, with a subtle gaming and live-streaming edge. Tight punchy kick, crisp snare on beats 2 and 4, shuffled 16th hi-hats, a rubbery sub bass riff, a bright plucked synth arpeggio and an airy pad. Keep the mid-range sparse so a voiceover sits on top; no lead melody. The voiceover runs the whole time, so keep the dynamics gentle and understated. 30 seconds, structured like this: 0:00 to 0:04 sparse intro with a filtered pulse, soft ticks and a rising sweep. At 0:04 the beat drops into the main groove. 0:12 to 0:14 snare roll build. At 0:14 a bigger lift with open hi-hats and wider chords. At 0:18 a cymbal swell and impact. 0:20 to 0:24 stripped back to kick, bass and pluck. At 0:24 the full groove returns and plays out, ending on a short final hit. No vocals. Polished, modern, radio-ready.
```

## Two other moods, if A isn't right

**B: harder, esports broadcast.** More aggressive, more "gamer".

```
Instrumental only. Dark, driving esports broadcast intro music, 120 BPM, 4/4, minor key. Distorted sub bass, punchy kick, tight snare, glitchy percussion, tense synth stabs and a sharp rising sweep. Aggressive but clean, no vocals, sparse mid-range so a voiceover sits on top. 30 seconds: sparse tense intro until 0:04, the beat drops at 0:04, builds at 0:12 and lifts at 0:14, a big impact at 0:18, stripped back from 0:20 to 0:24, the full groove returns at 0:24 and ends on a hard final hit.
```

**C: friendlier, warmer.** A creator-tool feel rather than a broadcast one.

```
Instrumental only. Bright, upbeat and friendly indie-electronic for a creator tool ad, 120 BPM, 4/4, major key. Claps, a soft kick, warm bass, a marimba and pluck melody, light shaker, airy pad. Positive and modern, sparse mid-range so a voiceover sits on top. 30 seconds: playful intro until 0:04, the groove enters at 0:04, lifts at 0:14, a quiet stripped-back section from 0:20 to 0:24, the full groove returns at 0:24 and finishes on a short bright final chord.
```

## For the 15-second cut

Its scenes come earlier, so ask for this instead (about 15 seconds):

```
Instrumental only. [the same style as Prompt A.] 15 seconds: a sparse intro with a rising sweep until about 0:02.7, the beat drops at 0:02.7, a lift with open hi-hats at 0:09.5, the full groove with a short final hit from 0:12.
```

Save it as `promo/audio/short/music.mp3`. If there isn't one there, the mixer uses `promo/audio/music.mp3` and trims it.

## The mix, handled for you

`mix.mjs` does what you'd otherwise do by hand in an editor:

- **Ducking:** the music steps down about 11 to 12 dB whenever the voice is speaking and swells back in the gaps (I measured this).
- **Levels:** each voice line is evened out, the music starts 8 dB down (`--music-gain` changes it; make it more negative if the
  music still crowds the voice), and the finished mix lands around −14 to −15 LUFS with a true peak under −1 dBFS, the usual
  level for social video.
- **Fades:** the music fades in over half a second and out over the last 0.9 s.
- `--stems` also writes the voice and the ducked music as separate files, so you can hear each one alone.

## If you don't generate it

- **CapCut's own library** is the quickest route if you edit there. Search for instrumental tracks (tech, electronic, upbeat,
  gaming), preview each one under the voice, and prefer tracks tagged for commercial use. Third-party licensing guides say
  CapCut's tracks are licensed for use inside TikTok and CapCut, not for ads or other platforms such as YouTube, so check the
  track's licence and CapCut's current terms before using one in paid promotion or off TikTok.
- **TikTok's Commercial Music Library** is the safe pool if you'll boost the video or post from a business account. Trending
  sounds are fine for a normal organic post, but not for ads. Check TikTok's current rules.
- **A royalty-free library** works if its licence covers advertising. I haven't checked any library's current terms, so read each
  one. Search for: `tech product ad instrumental 120 bpm`, `modern electronic corporate upbeat`, `esports intro`.
- Whatever you pick, put the track in as `promo/audio/music.mp3` and run the mixer. It trims and fades whatever it's given.
