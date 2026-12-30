#!/usr/bin/env python3
"""The graphics pass of 30 December 2026, for the parts that have to live in a page.

Nearly all of the pass is assets/css/elevate.css. Three things cannot be done from a
shared file, and this script does them:

1. Every restyled page links elevate.css as the last stylesheet in <head>, so its rules
   come after the page's own.
2. On the Module 4 section shelf, the "Where observations fall" cover printed its
   "±1 SD" label on top of the tallest dots. The label moves to the open space beside
   the right-hand dashed line. No dot, line or number changes.

3. Module 10's puzzle keeps its own colour reader, so it gets the same one-line change
   as assets/js/pzlib.js: it reads its colours from the Try this box it sits in, which
   is dark in both themes, instead of from the page.

Safe to run twice: each step looks for its own result first and reports what it did
per page. A page that another branch rewrote can simply be run through it again.
Run from the repo root:  python3 scripts/graphics_pass.py
"""
import glob
import sys

LINK = '<link rel="stylesheet" id="elevate" href="assets/css/elevate.css">'

COVER_ANCHOR = 'aria-label="Part 3: Where observations fall"'
COVER_OLD_TEXT = '<text x="85" y="14" text-anchor="middle"'
COVER_NEW_TEXT = '<text x="110" y="29" text-anchor="start"'


PZ_PAGE = "10-multiple-regression.html"
PZ_OLD = ("NS='http://www.w3.org/2000/svg';\n"
          "const css=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();")
PZ_NEW = ("NS='http://www.w3.org/2000/svg';\n"
          "const css=n=>getComputedStyle(document.querySelector('.rs-t .pzchart')||document.documentElement).getPropertyValue(n).trim();")


def fix_puzzle_colours(path, html):
    if path != PZ_PAGE:
        return html, None
    if PZ_NEW in html:
        return html, "puzzle already reads its colours from its box"
    if html.count(PZ_OLD) != 1:
        return html, "puzzle colour reader not as expected, left alone"
    return html.replace(PZ_OLD, PZ_NEW, 1), "puzzle reads its colours from its box"


def link_stylesheet(html):
    if 'id="elevate"' in html:
        return html, "already linked"
    if '<html lang="en" class="rs">' not in html or "</head>" not in html:
        return html, "not a restyled page, skipped"
    return html.replace("</head>", LINK + "</head>", 1), "linked"


def fix_cover(html):
    start = html.find(COVER_ANCHOR)
    if start < 0:
        return html, None
    end = html.find("</svg>", start)
    cover = html[start:end]
    if COVER_NEW_TEXT in cover:
        return html, "cover label already moved"
    if COVER_OLD_TEXT not in cover:
        return html, "cover drawing not as expected, left alone"
    cover = cover.replace(COVER_OLD_TEXT, COVER_NEW_TEXT, 1)
    return html[:start] + cover + html[end:], "cover label moved"


def main():
    changed = 0
    for path in sorted(glob.glob("*.html")):
        with open(path, encoding="utf-8") as f:
            before = f.read()
        html, note = link_stylesheet(before)
        notes = [note]
        html, note = fix_cover(html)
        if note:
            notes.append(note)
        html, note = fix_puzzle_colours(path, html)
        if note:
            notes.append(note)
        if html != before:
            with open(path, "w", encoding="utf-8") as f:
                f.write(html)
            changed += 1
        print(f"{path}: {'; '.join(notes)}")
    print(f"{changed} page(s) changed")
    return 0


if __name__ == "__main__":
    sys.exit(main())
