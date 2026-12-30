#!/usr/bin/env python3
"""Links the subtle glass finish (assets/css/glass.css, assets/js/glass.js) on every page with charts.

The finish itself lives in those two files. This script only adds the two links, last in
<head> and last in <body>, so the rules come after the page's own. Module pages that copy
the look of SPSS output (visualizing-data.html) are left out on purpose.
Safe to run twice, and it reports what it did per page.
Run from the repo root:  python3 scripts/glass_pass.py
"""
import glob

CSS = '<link rel="stylesheet" id="glass" href="assets/css/glass.css">'
JS = '<script id="glassjs" src="assets/js/glass.js"></script>'
SKIP = {"index.html", "visualizing-data.html", "exam-prep.html", "case-selection.html", "crosstabs.html"}

for path in sorted(glob.glob("*.html")):
    with open(path, encoding="utf-8", newline="") as f:
        html = f.read()
    if 'id="elevate"' not in html or path in SKIP or "createElementNS" not in html and "<svg" not in html:
        continue
    if 'id="glass"' in html:
        print(f"{path}: already linked")
        continue
    head, body = html.find("</head>"), html.rfind("</body>")
    if head < 0 or body < 0:
        print(f"{path}: no </head> or </body>, skipped")
        continue
    html = html[:head] + CSS + html[head:body] + JS + html[body:]
    with open(path, "w", encoding="utf-8", newline="") as f:
        f.write(html)
    print(f"{path}: linked")
