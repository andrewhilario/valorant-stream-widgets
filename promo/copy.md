# Words to post with the video

## TikTok / Reels / Shorts caption

Pick one. Keep it short; the video does the talking.

1. `Chat keeps asking your rank? This shows it live in OBS or TikTok LIVE Studio. Free, no Tally account. Link in bio.`
2. `free Valorant rank overlay for your stream. pick a look, copy one link. link in bio`
3. `Your rank, RR and session stats on stream, and it reacts when you win. Free. Link in bio.`

Hashtags (a few that fit beat a wall of them): `#valorant #tiktoklive #obs #streamersetup #valorantstreamer`

Pinned comment, for the first thing people ask:
`You need a free HenrikDev API key (the page walks you through it, about a minute). The key stays in your browser and your link. Not affiliated with Riot Games.`

## On-screen text, in order (all burned into the video)

1. FOR VALORANT STREAMERS · Chat keeps asking your rank?
2. Show your rank on stream. · OBS / TikTok LIVE Studio · Live rank, RR and session stats · Vertical layout for TikTok LIVE
3. Pick a look. Preview it live.
4. It reacts when you win. · …and when you rank up.
5. Set up in three steps. · Add your Riot ID (and your free HenrikDev key) · Pick a look · Paste one link
6. Tally · Free Valorant rank overlay · valwidgets.live · Free / No Tally account / OBS + TikTok LIVE · Link in bio · Not affiliated with Riot Games.

## Voiceover and music

The voiceover script (paste it into ElevenLabs once) is in [`audio/script.md`](audio/script.md), and the music brief is in
[`audio/music.md`](audio/music.md). `node promo/mix.mjs` puts them under the video for you.

If you use an AI voice (ElevenLabs or any other), turn on TikTok's "AI-generated content" label when you post.

## Posting checklist

- Run the site once with **your own** HenrikDev key before sending anyone to it (`npm run check:api`, see the README). The first
  comments on any launch are "it doesn't work", and you want to know first.
- Check that `valwidgets.live` loads on a phone and that the link preview (title, image) looks right when pasted into a chat.
- Put the link where people can reach it: bio on TikTok and Reels, the description on Shorts.
- Reply to every comment in the first hour or two. Pin the answer to the question you see most.
