#!/usr/bin/env python3
"""Four small motion fixes, one page each.

1. 9-bivariate-regression: growing the error sticks started two animation
   loops for one move, so each frame was stepped twice.
2. 8-difference-in-means, 10-multiple-regression, causal-inference: these
   canvases sized themselves to the phone's full pixel ratio. The site's
   rule is to cap it at 2; a 3× phone was filling 2.25 times the pixels.

Safe to run twice. Run from the repo root.
"""
import sys

JOBS = [
 ("9-bivariate-regression.html",
  "double animation loop on the error sticks",
  "      if(more)requestAnimationFrame(stp);};\n    stp(t0); requestAnimationFrame(stp); }",
  "      if(more)requestAnimationFrame(stp);};\n    stp(t0); }"),
 ("8-difference-in-means.html",
  "pixel ratio capped at 2",
  "const W=Math.max(280,box.clientWidth),dpr=window.devicePixelRatio||1;",
  "const W=Math.max(280,box.clientWidth),dpr=Math.min(2,window.devicePixelRatio||1);"),
 ("10-multiple-regression.html",
  "pixel ratio capped at 2",
  "  const d=window.devicePixelRatio||1;if(cv.width!==Math.round(W*d)",
  "  const d=Math.min(2,window.devicePixelRatio||1);if(cv.width!==Math.round(W*d)"),
 ("causal-inference.html",
  "pixel ratio capped at 2",
  "dpr = Math.min(3, devicePixelRatio || 1)",
  "dpr = Math.min(2, devicePixelRatio || 1)"),
]

n = 0
for path, what, old, new in JOBS:
    src = open(path, encoding="utf8").read()
    if new in src and old not in src:
        print(f"{path}: already current ({what})"); continue
    if src.count(old) != 1:
        print(f"  ! {path}: {what} found {src.count(old)} times; left alone"); continue
    open(path, "w", encoding="utf8").write(src.replace(old, new))
    print(f"{path}: 1 replacement ({what})"); n += 1
print(f"\n{n} replacements in all.")
