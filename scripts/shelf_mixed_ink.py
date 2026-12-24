#!/usr/bin/env python3
"""Lighten twelve spine colours so their titles can be black, everywhere they appear.

Paul chose "Mixed" on 24 December 2026: black titles on the pale and mid-tone books,
cream on the dark ones. Black needs 4.5:1 against the spine, which only four of the
colours already reached, so twelve more are lifted about a tenth in HSL lightness with
their hue and saturation kept. Every page that draws a book or a site-strip tab carries
these values inline, so the change has to be made in all of them.

Safe to run twice: it only ever rewrites OLD -> NEW, and NEW is never an OLD.
Run from the repo root:  python3 scripts/shelf_mixed_ink.py
"""
import glob, re, sys

# old spine colour -> new spine colour. Case as written in the pages.
COLOURS = {
    "#B5482A": "#D35F3F",   # 2  Levels and central tendency
    "#367854": "#419165",   # 4  Measures of dispersion
    "#34746F": "#408F88",   # 4b Crosstabs
    "#426794": "#5C85B6",   # 5  PRE measures
    "#b34e43": "#C3685E",   # 6  Sampling distributions (face-out cover)
    "#207679": "#279093",   # 8  Difference in means
    "#86673C": "#A17C48",   # 9b Partisans and the First Lady
    "#936251": "#A97664",   # P1 Which way does it run?
    "#577076": "#69878F",   # P5 Who survived the Titanic?
    "#6b7145": "#7F8752",   # P6 Who waited in line to vote?
    "#835a5e": "#A2777B",   # Choosing cases to compare
}
# gilt rule colour on the home shelf, for the books whose ink turns black
BANDS = {
    "#EDBBA8": "#742E1B",   # 2  Levels and central tendency
    "#ABD9C0": "#224B35",   # 4  Measures of dispersion
    "#ABD9D5": "#214A47",   # 4b Crosstabs
    "#ABBFD9": "#2C4562",   # 5  PRE measures
    "#A0E1E3": "#144B4C",   # 8  Difference in means
    "#D9C6AB": "#544025",   # 9b Partisans and the First Lady
    "#cdafa4": "#5A3C32",   # P1 Which way does it run?
    "#a7babe": "#37464A",   # P5 Who survived the Titanic?
    "#bbc199": "#42462B",   # P6 Who waited in line to vote?
    "#c4a9ac": "#573B3E",   # Choosing cases to compare
}
CREAM, BLACK = "#f8f5ec", "#1b1813"

def main():
    total = 0
    for path in sorted(glob.glob("*.html")):
        src = open(path, encoding="utf8").read()
        out, hits = src, 0
        for old, new in COLOURS.items():
            # recolour the spine, and turn its cream ink black in the same declaration
            def swap(m):
                decl = m.group(0)
                return decl.replace(old, new).replace(CREAM, BLACK)
            # --ink follows --k; the face-out cover draws its chart and rule with it
            out, n = re.subn(r'--c:' + old + r'(;--k:' + CREAM + r')?(;--ink:' + CREAM + r')?',
                             swap, out)
            hits += n
        if path == "index.html":
            for old, new in BANDS.items():
                out, n = re.subn('--band:' + old + r'\b', '--band:' + new, out)
                hits += n
        if out != src:
            open(path, "w", encoding="utf8").write(out)
        if hits:
            print("%-44s %3d" % (path, hits))
            total += hits
    print("%-44s %3d" % ("total", total))
    return 0

if __name__ == "__main__":
    sys.exit(main())
