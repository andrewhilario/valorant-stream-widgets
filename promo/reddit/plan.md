# Getting traction on Reddit without getting removed

The drafts are in [`posts.md`](posts.md). This is how to use them.

## The one idea that decides whether it works

Reddit is hostile to ads and generous to people who show up with something useful and are honest about who made it. Reddit's own
guidance on self-promotion boils down to: it's fine to be a Redditor who has a website, and not fine to be a website with a
Reddit account. Moderators judge you by your whole history, not by one post. So every post below is written as "here is something
I made, here is how it works, here is what's wrong with it, what do you think?" and none of them is an ad.

## What I could and couldn't check

I couldn't open Reddit's rule pages from here (the tool I have is blocked from reddit.com), so what follows about specific
subreddits comes from secondary sources and is **not verified**. Read each subreddit's sidebar, rules and recent posts yourself
before posting. Where I wasn't sure, the plan says to ask the moderators first, which is also what usually gets a yes.

What the secondary sources said:

| Subreddit | What I found | What to do |
| --- | --- | --- |
| r/SideProject | Described as welcoming to people sharing their projects. | Your main launch post. |
| r/webdev | Self-promotion is said to belong in the weekly Showoff Saturday thread, with standalone posts removed. | A comment in that thread, not a post. |
| r/nextjs | I found nothing either way. | Read the rules. A technical write-up is the version most likely to be welcome. |
| r/SmallStreamers | Described as "no promotion whatsoever". | Don't post there. |
| r/TwitchStreaming | Described as no self-advertising. | Don't post there. |
| r/streaming | Rule 1, pasted from its sidebar by the site's owner: no posts or comments with any kind of self-promotional links. | Don't post there, not even a comment. |
| r/Twitch, a TikTok LIVE community, r/VALORANT | I couldn't find their rules. r/VALORANT in particular has strict posting requirements and a bot that removes unflaired posts. | Message the moderators first (template in `posts.md`). Until they say yes, only answer people who ask. |

## Before you post

1. **Use the product the way a stranger will.** Do the whole setup once with your own HenrikDev key, on a clean browser profile,
   and again on a phone. Run `npm run check:api` (see the README) so you know the data calls work. The first replies to any
   launch are "it doesn't work for me".
2. **Decide the open-source question.** r/SideProject and r/webdev will ask. "Closed for now" is fine, as long as you've decided
   and say it plainly.
3. **Check the link preview.** Paste `valwidgets.live` into a chat and see what title and image appear. That's what people see
   when they share it.
4. **Be a real member first.** If your account is new or has never commented, spend a week or two answering questions in the
   subreddits you'll post in, with no links. Reddit's rule of thumb is nine non-promotional contributions for each promotional
   one, and it looks at your whole history. A new account whose first act is a link to its own site is the pattern that gets
   removed.
5. **Have the answers ready** (the table at the end of `posts.md`), especially the one about the API key.

## The order I'd go in

1. **Day 1, r/SideProject.** Post at a time when that community is awake (mostly US and Europe, so it's your evening or night
   if you're in Asia). Attach `tally-demo-4x5.mp4`. Pin the first comment from `posts.md`.
2. **Stay for the first few hours.** Answer every comment, including the harsh ones, politely and specifically. Early replies
   keep a post alive, and "the maker is here" is half of why people engage with these.
3. **Days 2 to 3.** Fix anything real that people found and reply to say so ("fixed, thanks"). That's the follow-up that earns a
   second wave of goodwill.
4. **The next Saturday, r/webdev.** The Showoff Saturday comment.
5. **A few days after that, r/nextjs**, if its rules allow, with the technical write-up.
6. **Players and streamers last, and only through the front door.** Message r/VALORANT's (and r/Twitch's)
   moderators; skip r/streaming, whose first rule bans self-promotional links outright. If they say yes, the Agent Mastery post is the one with the widest appeal, because it doesn't need anyone to
   stream. Otherwise, answer threads where people ask for a rank overlay, and say you made it.

Space the posts out. Pasting the same text into five subreddits in one afternoon is the most reliable way to be flagged as
spam, and each of these is written for its own audience anyway.

## What to attach

- **The demo cut** (`out/tally-demo-4x5.mp4`, 13 s, no sound needed). It's the product working, with no hook and no
  "link in bio" (which means nothing on Reddit).
- **Don't use the TikTok ad cut on Reddit.** Its tone is an advertisement, and that's exactly what these communities push back
  on.
- A screenshot as a fallback where video isn't allowed.

## After you post

- Never ask for upvotes, and never ask friends to upvote or comment. Reddit treats organised voting as manipulation and can
  remove the post or the account.
- Don't use second accounts to "discover" it. Disclose that it's yours, every time, in the title or the first line.
- Take criticism as free testing. Thank people, ask a follow-up question, don't argue about taste.
- Don't delete and repost a post that flopped. Moderators notice, and the new one gets less patience.
- Don't ask for donations in the post. Your Buy Me a Coffee link is already on the site; if someone asks how to support it, answer
  in a reply.
- Wait a week or two before promoting in the same subreddit again.
- If you add analytics so you can see what Reddit sends, make sure it can never record the URL fragment (the part after `#`).
  Your site's README says the same: keys travel there, and recording it would put them in your logs.

## What to expect

One post rarely makes a project. A good launch post gets you real feedback and a handful of early users who tell other
streamers, and that compounds. A post that gets little attention is normal, not a verdict. Judge it by what you learn (is the key
step the thing that stops people?) and by whether anyone actually sets it up and comes back.
