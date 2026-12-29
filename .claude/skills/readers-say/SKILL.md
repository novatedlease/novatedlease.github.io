---
name: readers-say
description: Collect new reader comments (Buy Me a Coffee notes, Reddit, OzBargain, Whirlpool, Facebook group) and add the good ones to the "What readers say" page and home-page marquee. Use when the user says "add new testimonials", "update what readers say", "any new coffee notes?", or pastes a comment praising the site or calculator.
---

# What readers say: add new testimonials

One file feeds both `/about/what-readers-say/` and the home-page marquee:
`new-site/src/data/testimonials.ts`. Both pages work out the count (`testimonials.length`),
so there's no number to update by hand. **Read the rules comment at the top of that file first.** It is the authority.

## 1. Gather candidates

### Buy Me a Coffee (automatic)

```sh
python3 .claude/skills/readers-say/scripts/bmac_new_notes.py            # notes since the newest BMaC entry in the file
python3 .claude/skills/readers-say/scripts/bmac_new_notes.py --since 2026-11-01
```

It uses the public coffees endpoint, which shows the real visibility. The MCP connector's `note_hidden` is
unreliable, so don't use the MCP to decide visibility. Hidden notes are already filtered out.
The permalink is `https://buymeacoffee.com/changyang1230/c/<notification_id>`. Older entries use `/t/…` links; leave them.

### Other platforms (the user supplies them)

- **Reddit:** reddit.com blocks curl and Chrome automation. Try Arctic Shift once:
  `curl -s "https://arctic-shift.photon-reddit.com/api/comments/search?subreddit=NovatedLeasingAU&body=calculator&after=YYYY-MM-DD&limit=100"`.
  If it errors ("Technical difficulties" or a redirect loop, as in Dec 2026), **say so and ask the user to paste
  the comment text and permalink**. Never make up or reconstruct a comment from memory.
  Permalink form: `https://www.reddit.com/r/<sub>/comments/<postid>/comment/<commentid>/`.
- **OzBargain:** curl works. Link to the thread anchor `https://www.ozbargain.com.au/node/<n>#comment-<id>`.
- **Whirlpool:** curl gets a 403; the user pastes it. Link form: `https://forums.whirlpool.net.au/archive/<thread>-<page>#r<id>`.
- **Facebook Novated Lease Q&A group:** the user pastes it. Link to the comment.

## 2. Filter

Keep a comment only if it says the site, calculator or articles **helped, or recommends them**.
Drop:

- comments that only *report using* the calculator ("I put it in the calculator and got 12%"). Six of these were removed on 2026-12-05
- one-word or empty notes ("Coffee", "Thanks")
- anyone who works in the novated lease industry (brokers, provider staff), however positive
- duplicates (`grep -n "<notification_id or comment id>" new-site/src/data/testimonials.ts`)
- bug reports or questions. **Don't add them; pass them to the user** as feedback to act on, with the link
  (e.g. a supporter's note pointing out a Guided wording error)

When unsure, list it under "borderline" in the shortlist instead of deciding.

## 3. Show the shortlist before editing

Show the user a short table: date · who (as it will appear) · quote (as it will appear) · keep/skip + reason.
Wait for a yes, or edits, before changing the file. The owner often trims or vetoes.

## 4. Write the entries

```ts
  { quote: "…", who: "Kim · Buy Me a Coffee supporter", domain: "buymeacoffee.com", source: "https://buymeacoffee.com/changyang1230/c/20798120", date: "2026-11-01" },
```

- **Quote verbatim.** Keep the supporter's spelling and typos. Shorten only with `…` / `...`, never reword.
  Turn `<br>` into a space, or `…` if you cut between paragraphs. Escape `"` as `\"`.
- **`who`:**
  - BMaC: `<First name or handle> · Buy Me a Coffee supporter`. Use the first name only (drop surnames), and `Anonymous · …` when the name is "Someone".
  - Reddit: `u/<name> · r/<Sub> commenter`
  - OzBargain: `<name> · OzBargain commenter`
  - Whirlpool: `<name> · Whirlpool forum member`
  - Facebook group: `Facebook group member` (**no names**, even though the group is public)
  - An optional context suffix is fine: `…, on the early-termination risk section`.
- **`domain`:** `buymeacoffee.com`, `reddit.com`, `ozbargain.com.au`, `whirlpool.net.au`, `facebook.com`.
- **`date`:** the date of the note or comment (`YYYY-MM-DD`).
- **Placement:** BMaC notes go at the top of the `// ---- Buy Me a Coffee supporter notes (public) ----` block, newest first.
  New Reddit and other comments go in a new block `// ---- Added YYYY-MM-DD (<platforms>) ----` above `// ---- Other platforms (existing) ----`.

## 5. Check, commit, push on a yes

```sh
cd new-site && npm run build    # catches a broken quote or missing comma; check the build passes
grep -c "quote:" src/data/testimonials.ts
```

- Stage only `new-site/src/data/testimonials.ts`. Check `git status`: other work may be uncommitted.
- Commit message style: `What readers say: add N recent comments (Buy Me a Coffee, Reddit), now <total>`.
- Work on `main`. Ask before `git push`.

## Related: the "More than N readers" line

The coffee nudge (`calculator2/src/components/CoffeeNudgeModal.tsx`) and `new-site/src/pages/tools/checklist.astro`
say "More than N readers have already bought one". If asked to refresh it, `bmac_new_notes.py --count` gives the
total number of supports (purchases, so repeat supporters count more than once). Round **down** to a tens figure
the count is safely above. Don't round up. Changing the modal means rebuilding calculator2 (`docs/assets/calculator/main.js`).
Only change this when the user asks.
