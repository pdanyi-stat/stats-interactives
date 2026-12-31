#!/usr/bin/env python3
"""Two label fixes on the practice pages. Safe to run again.
Airports, Step 5: a mean close to the left edge gets its label on the right of its line, not over the panel's edge,
and drops a line if the other mean's label is right beside it.
Leaners, Step 7: the names at the line ends get enough room, so "Pure independents, women" stays in the panel."""
for f,a,b in (
 ('practice-airports.html',"txt(svg,xs(mu)+(right?6:-6),top+12,pc(mu),{class:'mlab',","txt(svg,xs(mu)+(right?6:-6),top+12+(right&&Math.abs(xs(T.m1)-xs(T.m2))<46&&mu===Math.min(T.m1,T.m2)?14:0),pc(mu),{class:'mlab halo',"),
 ('practice-airports.html',"const right=(k===0)===(T.m1>=T.m2);","const right=(k===0)===(T.m1>=T.m2)||xs(mu)<44;"),
 ('practice-leaners.html',"r:narrow?84:122","r:narrow?84:152")):
    t=open(f,encoding='utf-8').read()
    if b in t: print('already done',f);continue
    assert t.count(a)==1,(f,a,t.count(a));open(f,'w',encoding='utf-8').write(t.replace(a,b));print('changed',f)
