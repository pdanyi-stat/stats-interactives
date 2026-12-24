#!/usr/bin/env python3
"""Lighten eleven spine colours so their titles can be black, everywhere they appear.

Paul chose "Mixed" on 24 December 2026: black titles on the pale and mid-tone books,
cream on the dark ones. Black needs 4.5:1 against the spine, which only four of the
colours already reached, so eleven more are lifted about a tenth in HSL lightness with
their hue and saturation kept.

Every book and every site-strip tab carries its colours inline, so this walks each
style attribute: where it paints one of the old spine colours, the spine becomes the
new one, cream ink (--k and --ink) becomes black, and the band, which is the gilt rule
on the spine, is darkened to suit black ink.

Safe to run twice: a new colour is never an old one, so a converted page no longer
matches. Run from the repo root:  python3 scripts/shelf_mixed_ink.py
"""
import colorsys, glob, re, sys

# old spine colour -> new spine colour, as written in the pages
COLOURS = {
    "#B5482A": "#D35F3F",   # 2  Levels and central tendency
    "#367854": "#419165",   # 4  Measures of dispersion
    "#34746F": "#408F88",   # 4b Crosstabs
    "#426794": "#5C85B6",   # 5  PRE measures
    "#b34e43": "#C3685E",   # 6  Sampling distributions, the face-out cover
    "#207679": "#279093",   # 8  Difference in means
    "#86673C": "#A17C48",   # 9b Partisans and the First Lady
    "#936251": "#A97664",   # P1 Which way does it run?
    "#577076": "#69878F",   # P5 Who survived the Titanic?
    "#6b7145": "#7F8752",   # P6 Who waited in line to vote?
    "#835a5e": "#A2777B",   # Choosing cases to compare
}
CREAM, BLACK = "#f8f5ec", "#1b1813"
BAND_DARKEN = 0.52          # of the new spine colour's lightness


def darken(hex_colour, factor):
    h = hex_colour.lstrip("#")
    r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    hue, light, sat = colorsys.rgb_to_hls(r, g, b)
    out = colorsys.hls_to_rgb(hue, max(0.0, min(1.0, light * factor)), sat)
    return "#%02X%02X%02X" % tuple(round(c * 255) for c in out)


def convert(style):
    """Rewrite one style attribute. Returns it unchanged if it paints no old colour."""
    for old, new in COLOURS.items():
        if "--c:" + old not in style:
            continue
        style = style.replace("--c:" + old, "--c:" + new)
        style = style.replace("--k:" + CREAM, "--k:" + BLACK)
        style = style.replace("--ink:" + CREAM, "--ink:" + BLACK)
        band = re.search(r"--band:(#[0-9A-Fa-f]{6})", style)
        if band:
            style = style.replace(band.group(0), "--band:" + darken(new, BAND_DARKEN))
        return style
    return style


def main():
    total = 0
    for path in sorted(glob.glob("*.html")):
        src = open(path, encoding="utf8").read()
        hits = [0]

        def swap(m):
            new = convert(m.group(1))
            if new == m.group(1):
                return m.group(0)
            hits[0] += 1
            return 'style="%s"' % new

        out = re.sub(r'style="([^"]*--c:[^"]*)"', swap, src)
        if out != src:
            open(path, "w", encoding="utf8").write(out)
        if hits[0]:
            print("%-44s %3d" % (path, hits[0]))
            total += hits[0]
    print("%-44s %3d" % ("total", total))
    return 0


if __name__ == "__main__":
    sys.exit(main())
