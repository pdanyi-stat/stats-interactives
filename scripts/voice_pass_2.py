#!/usr/bin/env python3
"""Second voice pass on the site copy (2026-12-30). Wording and punctuation only.

  python3 scripts/voice_pass_2.py            apply every change (safe to run again)
  python3 scripts/voice_pass_2.py --list     show every change
  python3 scripts/voice_pass_2.py --revert V012 V030    undo those changes
  python3 scripts/voice_pass_2.py --revert --all        undo everything
  add --dry-run to check without writing

The changes live in voice_pass_2.json beside this file. Each one is an exact
piece of text and its replacement, with the pages it applies to. A change is
skipped, and reported, where its text is no longer on the page. Run it again
after a merge that rewrote a page, since the pages are single long lines and
git cannot merge them by hand.
"""
import argparse, json, pathlib, sys

here = pathlib.Path(__file__).resolve().parent
repo = here.parent
ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument('ids', nargs='*')
ap.add_argument('--list', action='store_true')
ap.add_argument('--revert', action='store_true')
ap.add_argument('--all', action='store_true')
ap.add_argument('--dry-run', action='store_true')
a = ap.parse_args()
log = json.loads((here / 'voice_pass_2.json').read_text(encoding='utf-8'))

if a.list:
    for c in log:
        print(f"{c['id']}  {len(c['pages'])} page(s)  {c['why']}\n   was: {c['old']}\n   now: {c['new']}")
    sys.exit()
unknown = set(a.ids) - {c['id'] for c in log}
if unknown:
    sys.exit('No such change: ' + ', '.join(sorted(unknown)))
if a.revert and not (a.ids or a.all):
    sys.exit('Say what to undo: change IDs or --all.')
picked = [c for c in log if not a.ids or c['id'] in a.ids]
if a.revert:
    picked = picked[::-1]

text, done, skipped = {}, 0, []
for c in picked:
    src, dst = (c['new'], c['old']) if a.revert else (c['old'], c['new'])
    for page in c['pages']:
        if page not in text:
            text[page] = (repo / page).read_text(encoding='utf-8')
        s = text[page]
        if src in s:
            text[page] = s.replace(src, dst)
            done += 1
        elif dst not in s:
            skipped.append(f"{c['id']} {page}")
if not a.dry_run:
    for page, s in text.items():
        p = repo / page
        if p.read_text(encoding='utf-8') != s:
            p.write_text(s, encoding='utf-8')
print(f"{'Undid' if a.revert else 'Applied'} {done} edit(s) on {len(text)} page(s)." + (' Nothing was written.' if a.dry_run else ''))
if skipped:
    print('Text not found, left alone:\n  ' + '\n  '.join(skipped))
