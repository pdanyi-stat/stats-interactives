#!/usr/bin/env python3
"""Move the gray bars to the site's own palette. Safe to run again; prints what changed on each page.

Bars are teal. In a chart that points one bar out (the mode, or the bar just tapped), the others are pale teal.
What is drawn over bars has its own color: the mean is plum, the median is a dotted ink line, one SD is mustard,
and the student's own pick is mustard. Module 6 draws the population in mustard, because the sample means there
are already teal. The color-blind setting swaps all of them through the same tokens.
The tokens are at the top of assets/css/polish.css. How the marks look is in assets/css/glass.css.
"""
import glob,re,sys
MED='var(--s1);box-shadow:inset 0 0 0 1px var(--s1-edge)"></i>Median'
PICK='background:var(--ink)"></i>Your pick'
PAGES={
 '1-problems-of-causation.html':[
  ('height="16" rx="3" style="fill:var(--axis)"/>','height="16" rx="3" style="fill:var(--databar)"/>')],
 '2-levels-and-central-tendency.html':[
  ('.hbars .b{height:20px;background:var(--pop)','.hbars .b{height:20px;background:var(--databar)'),
  ("'Median '+md,'var(--s1)']","'Median '+md,'var(--ink)']"),
  ("l-7,12 h14 z`,fill:'var(--s1)'}","l-7,12 h14 z`,fill:'var(--ink)'}"),
  ('y2="${ax}" stroke="var(--s1-line)" stroke-width="2" stroke-dasharray="5 4"/><circle cx="${X(med)}" cy="${ax}" r="4" fill="var(--s1-line)"/>',
   'y2="${ax}" stroke="var(--ink)" stroke-width="2" stroke-dasharray="2 3"/><circle cx="${X(med)}" cy="${ax}" r="4" fill="var(--ink)"/>'),
  ('font-weight="700" fill="var(--s1-ink)">median = ','font-weight="700" fill="var(--ink)">median = ')],
 '3-skew-and-kurtosis.html':[
  ('<i style="background:var(--pop)"></i>Observations','<i style="background:var(--databar)"></i>Observations'),
  (MED,'var(--ink)"></i>Median'),(PICK,'background:var(--rs-c3)"></i>Your pick'),
  ("lines.push({x:gpick,cls:''","lines.push({x:gpick,cls:'pickl'"),("lines.push({x:apick,cls:''","lines.push({x:apick,cls:'pickl'"),
  ("fill:css('--pop')||css('--muted'),'fill-opacity':.55","fill:css('--databar'),'fill-opacity':.55"),
  ("stroke:css('--s1-line')||css('--ink'),'stroke-width':2.5,'stroke-dasharray':'6 4'","stroke:css('--ink'),'stroke-width':2.5,'stroke-dasharray':'2 3'")],
 '4-dispersion.html':[
  ('var(--s1);box-shadow:inset 0 0 0 1px var(--s1-edge);height:6px"></i>One SD','var(--rs-c3);height:6px"></i>One SD'),
  ("y2:yb+8,stroke:'var(--s1-line)','stroke-width':6","y2:yb+8,stroke:'var(--rs-c3)','stroke-width':6"),
  ("height:7,rx:0,fill:'var(--s1-line)'","height:7,rx:0,fill:'var(--rs-c3)'"),
  ('.dragdots .band{fill:var(--s1);opacity:.14}','.dragdots .band{fill:var(--rs-c3);opacity:.2}'),
  ("height:RH-28,fill:css('--s1'),'fill-opacity':.14","height:RH-28,fill:css('--rs-c3'),'fill-opacity':.2")],
 '6-sampling-distributions.html':[
  ("overflow:!!p.overflow,color:css('--pop'),ylab:'Counties'","overflow:!!p.overflow,color:css('--rs-c3'),ylab:'Counties'")],
}
PRACTICE=[
 ("rx:3,fill:isMode?css('--s1'):css('--pop'),'fill-opacity':isMode?0.95:0.6}","rx:3,fill:isMode?css('--databar'):css('--databar-lo'),'fill-opacity':0.95}"),
 ("rx:2,fill:css('--pop'),'fill-opacity':.6},g);","rx:2,fill:css('--databar'),'fill-opacity':.95},g);"),
 ('style="background:var(--pop)"></i>other categories','style="background:var(--databar-lo)"></i>other categories')]
bad=0
for f in sorted(glob.glob('*.html')):
    t=t0=open(f,encoding='utf-8').read()
    # the bar color now has one home, polish.css, so the gray copies on each page go
    t=re.sub(r'--databar:#(?:8B939B|6B747D);?','',t)
    for old,new in PAGES.get(f,PRACTICE if f.startswith('practice-') else []):
        if old in t: t=t.replace(old,new)
        elif new not in t and f in PAGES: print('  NOT FOUND',f,old[:70]);bad=1
    if t!=t0: open(f,'w',encoding='utf-8').write(t);print('changed',f)
sys.exit(bad)
