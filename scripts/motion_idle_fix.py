#!/usr/bin/env python3
"""Stop the restylejs chamfer pass from running a frame forever.

`edges()` rewrote the same class and style values on every pass, which the
MutationObserver that calls it watched, so every page asked for an animation
frame 60 times a second with nothing happening on screen. Three changes:

  1. `edge()` writes only when the value really changes.
  2. `spread()` does the same with its gaps and margin.
  3. `later()` drops the records its own pass caused, so the observer
     cannot wake itself.

Safe to run twice: each page reports how many of the three it changed.
Run from the repo root: python3 scripts/motion_idle_fix.py
"""
import glob, sys

EDGE_OLD = """const edge=el=>{const cs=getComputedStyle(el),bw=parseFloat(cs.borderTopWidth)||0,img=cs.backgroundImage;
  if(img!=='none'&&!el.classList.contains('rs-cn'))return;
  el.style.setProperty('--rs-ce',bw>0?cs.borderTopColor:'transparent');el.style.setProperty('--rs-bw',(bw||1)+'px');el.classList.add('rs-cn')};"""

EDGE_NEW = """const edge=el=>{const cs=getComputedStyle(el),bw=parseFloat(cs.borderTopWidth)||0,img=cs.backgroundImage;
  if(img!=='none'&&!el.classList.contains('rs-cn'))return;
  const ce=bw>0?cs.borderTopColor:'transparent',bwv=(bw||1)+'px';
  if(el.style.getPropertyValue('--rs-ce')!==ce)el.style.setProperty('--rs-ce',ce);
  if(el.style.getPropertyValue('--rs-bw')!==bwv)el.style.setProperty('--rs-bw',bwv);
  if(!el.classList.contains('rs-cn'))el.classList.add('rs-cn')};"""

SPREAD_OLD = """  if(/flex|grid/.test(d)){par.style.columnGap='4px';par.style.rowGap=par.style.rowGap||'4px'}else e.style.marginLeft='4px'})};"""
SPREAD_NEW = """  if(/flex|grid/.test(d)){if(par.style.columnGap!=='4px')par.style.columnGap='4px';if(!par.style.rowGap)par.style.rowGap='4px'}else if(e.style.marginLeft!=='4px')e.style.marginLeft='4px'})};"""

LATER_OLD = """let et=0;const later=()=>{cancelAnimationFrame(et);et=requestAnimationFrame(edges)};"""
LATER_NEW = """let et=0,rsMO=null;const later=()=>{cancelAnimationFrame(et);et=requestAnimationFrame(()=>{et=0;edges();if(rsMO)rsMO.takeRecords()})};"""

OBS_OLD = """new MutationObserver(later).observe(document.body,{subtree:true,attributes:true,attributeFilter:['class','aria-pressed','aria-checked','disabled']});"""
OBS_NEW = """rsMO=new MutationObserver(later);rsMO.observe(document.body,{subtree:true,attributes:true,attributeFilter:['class','aria-pressed','aria-checked','disabled']});"""

PAIRS = [("edge", EDGE_OLD, EDGE_NEW), ("spread", SPREAD_OLD, SPREAD_NEW),
         ("later", LATER_OLD, LATER_NEW), ("observer", OBS_OLD, OBS_NEW)]

# A second pair, for drawing code that rewrites a class with the value it
# already had. The jelly-bean run did that 150 times, and each batch woke a
# whole-page chamfer pass. The observer now ignores a record that changed
# nothing.
LATER2_OLD = """let et=0,rsMO=null;const later=()=>{cancelAnimationFrame(et);et=requestAnimationFrame(()=>{et=0;edges();if(rsMO)rsMO.takeRecords()})};"""
LATER2_NEW = """let et=0,rsMO=null;const rsSame=r=>r.type==='attributes'&&r.oldValue!==null&&r.oldValue===r.target.getAttribute(r.attributeName);
const later=recs=>{if(recs&&recs.length&&recs.every(rsSame))return;cancelAnimationFrame(et);et=requestAnimationFrame(()=>{et=0;edges();if(rsMO)rsMO.takeRecords()})};"""

OBS2_OLD = """rsMO=new MutationObserver(later);rsMO.observe(document.body,{subtree:true,attributes:true,attributeFilter:['class','aria-pressed','aria-checked','disabled']});"""
OBS2_NEW = """rsMO=new MutationObserver(later);rsMO.observe(document.body,{subtree:true,attributes:true,attributeOldValue:true,attributeFilter:['class','aria-pressed','aria-checked','disabled']});"""

PAIRS += [("later ignores no-op records", LATER2_OLD, LATER2_NEW),
          ("observer keeps old values", OBS2_OLD, OBS2_NEW)]

total = 0
for path in sorted(glob.glob("*.html")):
    src = open(path, encoding="utf8").read()
    if "const edges=()=>" not in src:
        continue
    out, done = src, []
    for name, old, new in PAIRS:
        if new in out:
            continue
        if old not in out:
            print(f"  ! {path}: {name} block not found as expected; left alone")
            continue
        if out.count(old) != 1:
            print(f"  ! {path}: {name} appears {out.count(old)} times; left alone")
            continue
        out = out.replace(old, new)
        done.append(name)
    if out != src:
        open(path, "w", encoding="utf8").write(out)
        total += len(done)
        print(f"{path}: {len(done)} replacements ({', '.join(done)})")
    else:
        print(f"{path}: already current")
print(f"\n{total} replacements in all.")
