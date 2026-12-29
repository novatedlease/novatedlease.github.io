#!/usr/bin/env python3
"""List public Buy Me a Coffee notes newer than the newest one already in testimonials.ts.

Usage (from the repo root):
  python3 .claude/skills/readers-say/scripts/bmac_new_notes.py [--since YYYY-MM-DD]
  python3 .claude/skills/readers-say/scripts/bmac_new_notes.py --count

Uses the public, no-auth endpoint. The MCP connector's note_hidden flag is unreliable,
so visibility is judged here: msg_hidden=1, support_visibility!=1 or an empty note = skip.
Prints one block per candidate: date, name, /c/<notification_id> permalink, note.
"""
import argparse, json, re, subprocess, sys

SLUG = "changyang1230"
API = f"https://app.buymeacoffee.com/api/creators/slug/{SLUG}/coffees?web=1&per_page=20&page="
DEFAULT_TS = "new-site/src/data/testimonials.ts"


def fetch(page):
    # curl, not urllib: the python.org build lacks the CA bundle.
    # No browser User-Agent: BMaC answers 403 to curl claiming to be "Mozilla/5.0".
    raw = subprocess.run(["curl", "-sf", "-m", "30", API + str(page)],
                         capture_output=True, text=True, check=True).stdout
    return json.loads(raw)


ap = argparse.ArgumentParser()
ap.add_argument("--since", help="only notes on or after this date (default: newest BMaC date in testimonials.ts)")
ap.add_argument("--testimonials", default=DEFAULT_TS)
ap.add_argument("--count", action="store_true", help="count all supports (for the 'More than N readers' line)")
args = ap.parse_args()

if args.count:
    n, page = 0, 1
    while True:
        d = fetch(page)
        rows = d.get("data") or []
        n += len(rows)
        if not rows or not (d.get("links") or {}).get("next"):
            break
        page += 1
    print(f"{n} supports in total (one per purchase; repeat supporters count more than once)")
    sys.exit()

ts = open(args.testimonials, encoding="utf-8").read()
known_ids = set(re.findall(r"buymeacoffee\.com/" + SLUG + r"/c/(\d+)", ts))
bmac_dates = re.findall(r'domain: "buymeacoffee\.com".*?date: "(\d{4}-\d{2}-\d{2})"', ts)
since = args.since or (max(bmac_dates) if bmac_dates else "2000-01-01")
print(f"# since {since}; {len(known_ids)} /c/ links already in the file\n")

page, found = 1, 0
while True:
    d = fetch(page)
    rows = d.get("data") or []
    if not rows:
        break
    oldest = None
    for r in rows:
        day = (r.get("support_created_on") or "")[:10]
        oldest = day
        if day < since:
            continue
        note = (r.get("support_note") or "").strip()
        if r.get("msg_hidden") or not note or r.get("support_visibility") != 1:
            continue
        nid = str(r.get("notification_id"))
        flag = "  (ALREADY IN FILE)" if nid in known_ids else ""
        found += 1
        print(f"{day} · {r.get('supporter_name')} · {r.get('support_coffees')} coffee(s){flag}")
        print(f"https://buymeacoffee.com/{SLUG}/c/{nid}")
        print(note, "\n")
    if (oldest and oldest < since) or not (d.get("links") or {}).get("next"):
        break
    page += 1

print(f"# {found} public note(s) since {since}", file=sys.stderr)
