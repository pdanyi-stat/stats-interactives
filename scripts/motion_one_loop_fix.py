#!/usr/bin/env python3
"""Count every changed number up in one animation loop, not one loop each.

The grow block gave each number that changed its own animation frame
request. A panel where five numbers change at once therefore ran five
loops side by side, and the site's rule is one loop. The numbers all
start together, last the same 420ms and use the same easing, so one loop
steps them all and nothing looks different.

Safe to run twice. Run from the repo root.
"""
import glob

OLD = """if(live)now.forEach((n,i)=>{const was=snap[i],is=cur[i];if(was===is||sk(was)!==sk(is))return;const A=was.match(NUM),B=is.match(NUM);if(!A||A.length!==B.length)return;
    const neg=/\u2212/.test(was+is)?'\u2212':'-',parts=is.split(NUM),from=A.map(val),to=B.map(val),t0=performance.now(),D=420;
    const step=t=>{const p=Math.max(0,Math.min(1,(t-t0)/D)),e=1-Math.pow(1-p,3);n.data=parts.map((x,j)=>x+(j<B.length?(p<1?fmt(from[j]+(to[j]-from[j])*e,B[j],neg):B[j]):'')).join('');mo.takeRecords();if(p<1)runs.push(requestAnimationFrame(step))};
    step(t0)});"""

NEW = """if(live){const jobs=[];now.forEach((n,i)=>{const was=snap[i],is=cur[i];if(was===is||sk(was)!==sk(is))return;const A=was.match(NUM),B=is.match(NUM);if(!A||A.length!==B.length)return;
    const neg=/\u2212/.test(was+is)?'\u2212':'-';jobs.push({n,parts:is.split(NUM),from:A.map(val),to:B.map(val),B,neg})});
   /* every number that changed counts up inside one loop, so a panel of numbers is one animation and not one each */
   if(jobs.length){const t0=performance.now(),D=420;
    const step=t=>{const p=Math.max(0,Math.min(1,(t-t0)/D)),e=1-Math.pow(1-p,3);
     for(const g of jobs)g.n.data=g.parts.map((x,j)=>x+(j<g.B.length?(p<1?fmt(g.from[j]+(g.to[j]-g.from[j])*e,g.B[j],g.neg):g.B[j]):'')).join('');
     mo.takeRecords();if(p<1)runs.push(requestAnimationFrame(step))};
    step(t0)}}"""

n = 0
for path in sorted(glob.glob("*.html")):
    src = open(path, encoding="utf8").read()
    if NEW in src:
        print(f"{path}: already current"); continue
    if OLD not in src:
        continue
    if src.count(OLD) != 1:
        print(f"  ! {path}: grow block found {src.count(OLD)} times; left alone"); continue
    open(path, "w", encoding="utf8").write(src.replace(OLD, NEW))
    print(f"{path}: 1 replacement"); n += 1
print(f"\n{n} replacements in all.")
