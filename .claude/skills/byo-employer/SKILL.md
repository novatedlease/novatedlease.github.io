---
name: byo-employer
description: Add, update or re-confirm an employer in the BYO / self-managed novated lease checker (/tools/byo-employer-check/). Use when the user reports what an employer allows ("X allows BYO", "Y is panel only", "a reader at Z says..."), pastes an email/message/Reddit or Facebook comment about an employer's BYO policy, or asks to add aliases or notes to a checker entry.
---

# BYO employer checker: add or update an entry

The repo is **public**. The checker shows only a source *type* and *date*; who said it and
where goes in a private log. Getting that split wrong is the main risk in this task.

## Files

| What | Path | Notes |
|---|---|---|
| Employer data (live) | `docs/assets/javascripts/byo-check.js` | `EMPLOYERS` array at the top. Served via the `new-site/public/assets` symlink. |
| Page text | `new-site/src/pages/tools/byo-employer-check.astro` | Only for page-wide guidance, not per-employer facts. |
| Private source log | `private/byo-sources.md` | iCloud symlink, git-ignored. **Never `git add`.** |
| Stale copy, do not edit | `new-site/src/content/docs/tools/byo-employer-check.md` | Not rendered; the owner wants it left alone. |

## 1. Pin down the report

Get these from the user's message (ask only for what's missing):

- **Employer**, and any sub-unit (a hospital within a health service, an agency within a state government).
- **What it allows:** `possible` (BYO / self-managed allowed), `partial` (some departments, some conditions, or conflicting reports), `not_available` (panel only).
- **Conditions:** direct lender only vs broker accepted; packaging company; admin fee; deferred-finance rules; the employer's own deed of novation and which lenders declined it.
- **Source type:**
  - `industry`: someone in the leasing or broking industry
  - `employee`: someone reporting their **own** employer
  - `author`: the site owner's own lease
- **Date:** the day the owner was told, Perth time (AWST, UTC+8), as `YYYY-MM-DD`.
- **Who and where** (name, channel, a short verbatim quote). This goes only into the private log.

## 2. Look for an existing entry first

```sh
grep -n -i -E "name: \".*TERM|aliases: .*TERM" docs/assets/javascripts/byo-check.js
grep -n -i "TERM" private/byo-sources.md
```

Search for short forms and hospital names too: the employer may be listed under a parent
(for example, a hospital under its health service, or an agency under "WA Government").
Read the **Open threads and conflicts** section of `private/byo-sources.md`. The report may settle one of them.

- **Already listed, same answer:** append a `sources` entry (re-confirmation), keeping them in date order. Add aliases if the report used a name the search would miss.
- **Already listed, different answer:** **don't flip the status on your own.** Show the user both reports with their dates and source types, and ask. Usually: the newer first-hand `employee` report wins over an older second-hand one, or the status becomes `partial` with a note on the conflict. Record the conflict in Open threads.
- **Not listed:** add a new entry (step 3).

## 3. Edit `byo-check.js`

Entry shape (match the existing formatting exactly, double quotes):

```js
    {
      name: "Official employer name",
      aliases: ["Short form", "Common name", "Main hospital or site", "Old name"],
      group: "Existing group label",
      status: "possible",
      notes: "",
      sources: [{ type: "employee", date: "2026-12-27" }]
    },
```

- **Placement:** next to other entries in the same `group`. Reuse an existing group label
  (`grep -o 'group: "[^"]*"' docs/assets/javascripts/byo-check.js | sort | uniq -c`), and only add a new one if none fits.
- **Aliases** drive the search. Include acronyms, informal names, the main hospitals or campuses, and former names.
  Don't add a parent group's name (e.g. "WA Health") unless all its units really share the policy.
- **Notes:** empty unless there is a condition the reader needs. Follow the site's copy rules:
  - Plain language for non-finance readers. Short sentences. No names, usernames or channels.
  - Say what to do, not who said it. Attribute uncertain points softly with a month: "One reader found CBA and Westpac declined it (Dec 2026)."
  - The page defines the terms: Maxxia calls it **BYO** when you go straight to a lender with no broker,
    and **self-managed** when a broker arranges the finance. When an employer accepts only one of these, say which.
  - Don't over-claim. "Permitted" means someone did it or was told so, not that every application will go through.
  - Use the deed-of-novation wording when it applies: "... has its own version of the deed of novation, which some financiers won't accept. Confirm with the lender before applying."

Then check the file still parses, and that a search finds the new entry:

```sh
node --check docs/assets/javascripts/byo-check.js
node -e '
const src=require("fs").readFileSync("docs/assets/javascripts/byo-check.js","utf8");
const E=eval(src.match(/var EMPLOYERS = (\[[\s\S]*?\n  \]);/)[1]);
const q=process.argv[1].toLowerCase();
console.log(E.filter(e=>[e.name,...e.aliases].some(n=>n.toLowerCase().includes(q))).map(e=>e.name+" ["+e.status+"]"));
' "SEARCH TERM"
```

## 4. Append to the private log

In `private/byo-sources.md`, under `## Employers`, find the employer's `### Name` section or add one
(alphabetical within that group's block), formatted like this:

```md
### Employer name
*Group · status: possible*

- **2026-12-27 · Employee:** <who>, <channel>, <date/time if known>: "<short verbatim quote>".
```

Update the `status:` line if it changed. Add or close the item under **Open threads and conflicts** as needed.
Don't edit or reformat older lines.

## 5. Commit (and push only on a yes)

- Stage **only** the public file(s): `git add docs/assets/javascripts/byo-check.js` (and the `.astro` page if changed).
  Check `git status` first: there may be unrelated changes from other work. Never stage `private/`.
- The commit message is public. Keep it generic and never name people, usernames or channels:
  - `BYO checker: <Employer> allows self-managed leases (employee report)`
  - `BYO checker: <Employer> re-confirmed; aliases for <site names>`
  - `BYO checker: <Employer> is panel only (industry source)`
- Work on `main`. Ask before `git push`. Once pushed, the change is live after about 75 s plus up to 10 min of Cloudflare static-file cache.
  No build step is needed for this file, but `cd new-site && npm run build` is a cheap sanity check if the `.astro` page was edited.

## Report back

Tell the user: what changed on the card (status, notes, aliases, new source line as the public will see it, e.g. "Confirmed by an employee · 27 Dec 2026"),
what went into the private log, any conflict left open, and the commit hash (pushed or not).
