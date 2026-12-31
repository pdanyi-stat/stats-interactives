#!/usr/bin/env python3
"""Step 6 chart on the airports and waiting pages: where there is no room to the right of the second column,
its label goes above the column, and "rise" moves up to make room. Safe to run again."""
for f,name in (('practice-airports.html','West'),('practice-waiting.html','South')):
    t=open(f,encoding='utf-8').read()
    pairs=[("txt(svg,xs(1)-10,yS(c0+b)-24,'rise = '","const tight=xs(1)+118>W;\n    txt(svg,xs(1)-10,yS(c0+b)-(tight?32:24),'rise = '"),
     (f"txt(svg,xs(1)+34,yS(c0+b)+4,'{name} '+pc(c0+b),{{'text-anchor':'start',",f"txt(svg,tight?xs(1):xs(1)+34,yS(c0+b)+(tight?-12:4),'{name} '+pc(c0+b),{{'text-anchor':tight?'middle':'start',")]
    if pairs[1][1] in t: print('already done',f);continue
    for a,b in pairs:
        assert t.count(a)==1,(f,a,t.count(a));t=t.replace(a,b)
    open(f,'w',encoding='utf-8').write(t);print('changed',f)
