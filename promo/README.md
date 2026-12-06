# Tally promo video

An ad for the site, made from the site itself. Nothing here is a mock-up: the widget, the editor window and the reactions are
your real pages (loaded from the live address), recorded with a headless Chrome and cut together with ffmpeg. No AI video
model is involved, so nothing in it can drift from what visitors will actually see.

## What's in `out/`

| File | Size | Use it for |
| --- | --- | --- |
| `tally-ad-9x16.mp4` | 1080 × 1920, 27.8 s | The full ad. TikTok, Reels, Shorts. |
| `tally-ad-short-9x16.mp4` | 1080 × 1920, 14.9 s | A shorter cut for cold audiences and short placements. |
| `tally-demo-4x5.mp4` | 1080 × 1350, 13.0 s | Reddit and other feeds: no hook, no end card, just the product working. |
| `cover-9x16.png` | 1080 × 1920 | Thumbnail / cover image. |

These videos have no audio on purpose, so you can choose how to finish them. Captions are burned in, so they read fine on mute.

- **Add a voice and music:** paste the script in [`audio/paste-into-elevenlabs.txt`](audio/paste-into-elevenlabs.txt) into
  ElevenLabs once (details in [`audio/script.md`](audio/script.md)), save the result as `audio/full/voice.mp3`, add music made
  from the brief in [`audio/music.md`](audio/music.md) as `audio/music.mp3`, and run `node promo/mix.mjs` (see below). That makes
  `out/tally-ad-9x16-voiced.mp4`.
- **Or add a sound in the app** when you post to TikTok or Reels, from the app's own library.

## Re-rendering

You need Node 22, Chrome (or Edge) and ffmpeg on your PATH. There is nothing to install.

```bash
node promo/render.mjs          # records every scene into out/clips (about a minute)
node promo/assemble.mjs        # joins them into the four files above
node promo/check-video.mjs     # opens each file in a real browser and confirms it plays
node promo/sheet.mjs 03-themes # a contact sheet of one clip, to look at it without playing it
node promo/mix.mjs --paste     # writes audio/paste-into-elevenlabs.txt: the script to paste into ElevenLabs once
node promo/mix.mjs --check     # checks your recording against the ad's length
node promo/mix.mjs             # voice + music under the video: out/tally-ad-9x16-voiced.mp4
```

`node promo/render.mjs themes` renders only the scenes whose name contains "themes".

To change what the ad says or where it points, edit [`config.mjs`](config.mjs): the address shown on the end card (it follows
`SITE`, which defaults to `https://valwidgets.live`), the name, the tagline and the call to action (`"Link in bio"`; set it to
`""` to drop that line). Record against another address with `SITE=https://example.com node promo/render.mjs`.

The scenes are in [`scenes/`](scenes): `hook`, `reveal`, `themes`, `react`, `steps`, `end`. Each is a small file: the words and
layout, and a few lines saying when things happen. Shared look is in [`lib/brand.mjs`](lib/brand.mjs); it borrows the site's own fonts
and colour tokens, so the ad follows the site if those change.

## Things worth knowing

- **It records the live site.** If you change the editor or the widget, re-render so the ad still matches what visitors see.
- **The numbers are demo data** (the editor's sample account), and the ad says so in the corner of every scene that shows them.
- **Compatibility claims.** "OBS" and "TikTok LIVE Studio" on the reveal and end cards come from the site's own instructions. Run
  it once in TikTok LIVE Studio yourself before you spend money promoting that claim.
- **Riot's name and art.** The widget shows Valorant rank badges. The end card says "Not affiliated with Riot Games", as the site
  does. For paid ads, read Riot's current policy on promotional use of their IP first; organic posts are the safer place to start.
- **Choose the cover** in the app when you post; the first frame of the video is a nearly empty backdrop by design (the chat
  messages pop in a few frames later).
- `out/clips` and `out/sheets` can be deleted any time; `render.mjs` makes them again.
