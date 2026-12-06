# Reddit posts, ready to paste

Read [`plan.md`](plan.md) first: where each of these may go, in what order, and what to do after posting. Nothing here has been
posted for you, and each subreddit's rules need a fresh read before you paste (I couldn't read Reddit's live rule pages from here).

Things in `[square brackets]` are yours to confirm or change before posting. The ones that matter most:

- **Your own story.** I wrote "I stream Valorant on TikTok" because that's how you've described yourself to me. If the real
  reason you built it is different, say that instead. Reddit can smell a made-up origin story.
- **Open source or not.** Developers will ask in the first hour. Decide your answer now.
- **Run it once with your own HenrikDev key** before posting, so the first comments aren't "it doesn't work".

Attach `out/tally-demo-4x5.mp4` (the demo cut) wherever a subreddit allows video. It plays muted in the feed, which is how most
people will see it.

---

## 1. r/SideProject: the main launch post

**Title**

```
I made a free Valorant rank overlay for streamers, with live theme previews and win/rank-up reactions
```

(An earlier draft's title said the editor works "without signing up for anything". That overpromises, because using it for real needs a HenrikDev key, so the title now says only what the overlay does.)

**Body**

```
I stream Valorant on TikTok, and "what rank are you?" comes up in chat every few minutes. So I built an overlay that answers it, then turned it into a site other streamers can use: valwidgets.live

You pick a look in a live editor, copy one link, and paste it into OBS as a Browser Source (the site says TikTok LIVE Studio takes it as a Link source too). It shows your rank, RR, peak rank and session stats (net RR, record, win rate) and updates itself.

What's in it:

- A real live preview: it's the actual widget page in an iframe, so what you see is what OBS renders. Point at a theme card and it tries that theme on before you pick it.
- Four layouts, including a tall one for vertical streams.
- Short reactions when a game ends: a pop for a win, something quieter for a loss, a badge swell on a rank change. "Try a game" buttons show them without playing, and there's a switch to turn them off.
- Colour-blind-safe win/loss colours (blue and orange).

The part I'd most like feedback on is the API key. The rank data comes from the unofficial HenrikDev API, and each key has its own rate limit, so I didn't want one shared key. Every streamer brings their own free key instead. It's saved in their browser and put in the link after a "#", which browsers never send to a server, so the key goes from OBS straight to HenrikDev and never through my site. The whole thing is a static Next.js site with no backend. The catch is that the OBS link contains your key, so you have to treat the link like a password. If you've handled "bring your own key" more gracefully, I'd like to hear how.

Honest caveats: it's Valorant only, you need that free key (the page walks you through it, about a minute), and because the data source is unofficial it can break if that changes. Not affiliated with Riot Games.

You can try the editor right now with sample data, no key needed.

Is the key step the thing that would stop you from using it? What would make setup less annoying?
```

**Pin this as your first comment** (it carries the link in a form people can tap, and saves the questions you'll get):

```
Link: https://valwidgets.live

Fastest way to see it: open the editor and press "Try a game" under the preview, then point at the theme cards in the Look tab. No key needed for that, it runs on sample data.

To use it for real: the Account tab asks for your Riot ID, region and a free HenrikDev key (it links to where you get one). Then copy the link and add it as a Browser Source in OBS. The site's instructions also cover TikTok LIVE Studio, as a Link source.

I'm the one who made it, so tell me what's confusing or broken and I'll fix it.
```

---

## 2. r/webdev: a comment in the Showoff Saturday thread

As far as I could tell from secondary sources, r/webdev wants this in its weekly Showoff Saturday thread and removes standalone
posts. Check the sidebar; if that's still true, paste this as a top-level comment in that week's thread.

```
**Tally: a free Valorant stream overlay (Next.js, fully static)**: valwidgets.live

An editor that produces one link you paste into OBS as a Browser Source. A few things that might interest this sub:

- The streamer's API key travels in the link's #fragment, so it goes from OBS to the data API and never reaches my server. No backend at all.
- OBS can embed an old Chromium, so the widget stylesheet avoids oklch(), color-mix(), :has() and container queries. Colours are authored in OKLCH and converted to rgb() at runtime.
- The editor's preview is the real widget page in an iframe, driven by postMessage, so there's no separate "preview version" to drift.
- Win / loss / rank-up reactions are a pure function of two consecutive lookups, which made them easy to test and easy to simulate in the editor.

[Repo / "it's closed source for now" line.] Feedback welcome, especially on the first-run flow.
```

---

## 3. r/nextjs: a technical write-up that happens to use your project

Rules on this sub are unknown to me; check for a showcase flair or a self-promotion rule. This is the "teach something" version,
which is the one most likely to be welcome.

**Title:** `Building an OBS browser source with Next.js: what I learned about old embedded Chromium, API keys, and previews`

```
I made a free overlay editor for Valorant streamers (valwidgets.live) as a static Next.js site, and a few things were more interesting than I expected:

1. The page OBS loads isn't a modern browser. OBS's embedded Chromium can be old enough to ignore oklch(), color-mix(), :has() and container queries, so the widget's CSS avoids them. The palette is authored in OKLCH in TypeScript and converted to rgb() custom properties at runtime. Progressive enhancement still works: I register the colour variables with @property so a theme change cross-fades in the editor, and where @property isn't supported the theme just changes at once.

2. "Bring your own API key" without a backend. The key lives in localStorage and in the URL's #fragment, which browsers never send to a server. The widget reads it client-side and calls the API directly. The downside is that the link is now a secret, so the UI masks it and the FAQ says so.

3. The preview is the real widget page in an iframe, with settings sent over postMessage. Hovering a theme card sends the settings "as if it were picked" (the same function a real pick uses), and the real ones go back when the pointer leaves.

4. Animations as a pure function of two lookups: given the previous and the next data, which reaction (if any) should play? Because it's pure it's trivial to unit test (no reaction on first load, none for a different account, none for old games) and trivial to simulate for a "Try a game" button.

Happy to go deeper on any of these. [Source link, or "closed for now".]
```

---

## 4. A player-community post: Agent Mastery maths

This is the post with the widest audience, because it doesn't need anyone to stream. It only belongs somewhere the rules allow
tools and calculators; if you're unsure, use the modmail template below first. **Re-check the numbers against Riot's wiki and
the patch notes right before posting**: the site says it checked on 30 September 2026, and a player community will notice any
error immediately.

**Title:** `By Riot's own rule, no game mode is faster for Agent Mastery per hour. Here's what that means in matches`

```
Agent Mastery Points come from minutes played, not from the mode: 80 MP a minute, times 1.3 if you win. Riot hasn't published how much Performance Score adds, so this leaves it out.

That means the hours to a given level are the same in any mode. A short mode just needs more matches. From the start to Act Level 10 (132,400 MP in total) at a 50% win rate, using the middle of Riot's estimated game times:

- Competitive, Unrated or Premier (30-40 min): about 42 matches, around 24.5 hours
- Swiftplay (10-15 min): about 116 matches, around 24.2 hours
- Spike Rush (8-12 min): about 144 matches
- Team Deathmatch (8-10 min): about 160 matches

If Performance Score differs by mode, real results will too, and that's the thing the published numbers can't tell us.

I put the maths in a free calculator where you enter your level, win rate and mode: https://valwidgets.live/valorant-agent-mastery-calculator (disclosure: I made it). It doesn't need an account or a key. One thing I noticed while building it: the VALORANT Wiki prints a running total of 109,000 MP at Level 9, but its own per-level costs add up to 109,900, and its totals from Level 10 on agree with the higher figure. I used the sums.

Numbers are from the VALORANT Wiki and the Patch 13.06 notes. Not affiliated with Riot Games.
```

---

## Templates

### Reply, when someone asks for a rank overlay (or "how do I show my rank in OBS?")

Answer the question first. Mention yours as one option and say it's yours.

```
Free option that doesn't need an account on the overlay site: you pick a look in an editor, copy one link, and add it as a Browser Source in OBS (TikTok LIVE Studio takes it as a Link source). You'll need a free HenrikDev API key for the rank data; the page explains it. Disclosure: I made it, so tell me if anything's off: valwidgets.live
```

### Modmail, to ask a subreddit's moderators before posting

```
Subject: Is it OK to share a free tool here?

Hi, I made a free Valorant [rank overlay for streamers / Agent Mastery calculator] and I think it could be useful to this community. Before I post anything I wanted to check whether it's allowed here and, if so, which flair or thread you'd like it in.

It's free, there are no ads, and the site has no accounts (it needs a free API key from HenrikDev). It isn't affiliated with Riot Games. I'm happy to follow whatever format you prefer. Thanks for your time.
```

### Answers to the questions you'll get

| They ask | Say |
| --- | --- |
| Why do I need an API key? | The rank data comes from the unofficial HenrikDev API and each key has its own rate limit. One shared key would cap how many streamers could be live at once, so each streamer uses their own free one. |
| Is my key safe? | It's saved in your browser and put in your OBS link after a "#", which browsers never send to a server, so it goes from OBS straight to HenrikDev and not through my site. The link is the secret: don't paste it in chat or show it on stream. If it leaks, make a new key and copy a fresh link. |
| Does it need my Riot password? | No. It reads public ranked data by Riot ID. |
| Is it open source? | [Your honest answer.] |
| Does it work in Streamlabs / TikTok LIVE Studio? | [Only say yes to what you've tried. The site's instructions say TikTok LIVE Studio takes it as a Link source, and OBS as a Browser Source.] |
| Will Riot ban me for it? | It doesn't touch the game. It reads public match data from a third-party API. [Don't promise more than that.] |
| Why not just use [other overlay]? | Don't trash anyone. Say what yours does differently (free, no account on the site, live preview, vertical layout, reactions) and that they should use what works for them. |
