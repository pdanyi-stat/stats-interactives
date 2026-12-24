/* Grow-in motion for charts: when a chart is redrawn after a click (or first scrolls into view), its bars rise from the
   baseline with a slight left-to-right stagger and its curves draw across at the same time. Never on slider drags,
   never with reduced motion. Hosts are listed per page in scripts/motion.py: GROW(['#skChart', ...]). */
(function(){
const RM=matchMedia('(prefers-reduced-motion: reduce)');
let lastAct=0;
const act=e=>{const t=e.target;if(t.closest&&t.closest('button,select,[role=tab],[role=radio],label,summary,a,.chip,[data-k]')&&!(t.matches&&t.matches('input[type=range]')))lastAct=performance.now()};
document.addEventListener('click',act,true);document.addEventListener('change',e=>{if(!(e.target.matches&&e.target.matches('input[type=range]')))lastAct=performance.now()},true);
document.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')act(e)},true);
const fitLines=svg=>{const W=(svg.viewBox&&svg.viewBox.baseVal&&svg.viewBox.baseVal.width)||svg.getBoundingClientRect().width;return [...svg.querySelectorAll('line')].filter(l=>{if(l.closest('.tick,.ax,.axis,.grid,.nomove'))return false;const c=getComputedStyle(l);if(parseFloat(c.strokeWidth)<1.75||c.stroke==='none')return false;const w=Math.abs((+l.getAttribute('x2')||0)-(+l.getAttribute('x1')||0));return w>=W*.3})};
const sig=svg=>{const c=[...svg.querySelectorAll('circle')];const st=Math.max(1,Math.floor(c.length/24));return [...svg.querySelectorAll('rect.bar')].map(r=>Math.round(+r.getAttribute('height')||0)).join(',')+'|'+[...svg.querySelectorAll('path.ncurve')].map(p=>(p.getAttribute('d')||'').length).join(',')+'|'+c.length+':'+c.filter((_,i)=>i%st===0).map(e=>Math.round(+e.getAttribute('cx'))+','+Math.round(+e.getAttribute('cy'))).join(';')+'|'+fitLines(svg).map(l=>['x1','y1','x2','y2'].map(a=>Math.round(+l.getAttribute(a))).join(',')).join(';')};
let hushT=0;
/* quiet: record what the chart now shows without animating it, so the next real change compares against this state */
function play(svg,host,quiet){if(!svg||svg.dataset.nomotion)return;const Q=quiet||RM.matches||performance.now()<hushT;if(!Q&&svg._growT&&performance.now()-svg._growT<250)return;
 const A=(e,k,o)=>Q?{}:e.animate(k,o);
 const H=host||svg,idx=H===svg?0:[...H.querySelectorAll('svg')].indexOf(svg),h=(H._mem=H._mem||{})[idx]||(H._mem[idx]={_diff:H._diff});
 const k=sig(svg);if(h._sig===k)return;h._sig=k;if(!Q)svg._growT=performance.now();
 /* a shaded band (such as mean ± 1 SD) sweeps out from its middle the first time it appears; later changes are the page's own */
 {const sh=[...svg.querySelectorAll('rect.shade')];if(sh.length&&!h._shade)sh.forEach(r=>{r.style.transformBox='fill-box';r.style.transformOrigin='50% 50%';A(r,[{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:650,delay:220,easing:'cubic-bezier(.3,.7,.2,1)',fill:'backwards'})});h._shade=sh.length>0}
 /* mean and median markers slide from where they were to where they now are, with their labels */
 if(!H._noslide){const mks=[...svg.querySelectorAll('line.meanl,line.medl')],was=h._mk||{},now={};
  mks.forEach(l=>{const c=l.classList.contains('meanl')?'meanl':'medl',k=c+(now[c+'#']=(now[c+'#']||0)+1),x=+l.getAttribute('x1');now[k]=x;
   const p=was[k];if(p==null||Math.abs(p-x)<.5||l.getAnimations().length)return;const t=svg.querySelector(c==='meanl'?'text.meant':'text.medt');
   [l,t].forEach(e=>{if(e)A(e,[{transform:'translateX('+(p-x)+'px)'},{transform:'none'}],{duration:620,easing:'cubic-bezier(.3,.7,.2,1)',fill:'backwards'})})});
  h._mk=now}
 const all=[...svg.querySelectorAll('rect.bar,rect[class~=bar]')],key=r=>Math.round(+r.getAttribute('x')||0),prev=h._hts,diff=h._diff&&prev;
 h._hts=new Map(all.map(r=>[key(r),+r.getAttribute('height')||0]));
 if(diff){all.forEach(r=>{const now=+r.getAttribute('height')||0,was=prev.has(key(r))?prev.get(key(r)):0;if(now<=0||Math.abs(now-was)<0.5)return;
   r.style.transformBox='fill-box';r.style.transformOrigin='50% 100%';A(r,[{transform:'scaleY('+(was/now)+')'},{transform:'scaleY(1)'}],{duration:700,easing:'cubic-bezier(.25,.7,.25,1)',fill:'backwards'})});return}
 const bars=all.filter(r=>+r.getAttribute('height')>0);
 const xs=bars.map(r=>+r.getAttribute('x')||0),lo=Math.min(...xs),hi=Math.max(...xs),span=(hi-lo)||1;
 bars.forEach(r=>{r.style.transformBox='fill-box';r.style.transformOrigin='50% 100%';
  A(r,[{transform:'scaleY(0)'},{transform:'scaleY(1)'}],{duration:460,delay:((+r.getAttribute('x')||0)-lo)/span*170,easing:'cubic-bezier(.2,.8,.2,1)',fill:'backwards'})});
 /* scatterplots: dots fade and settle in as one group, then the fitted line draws left to right */
 const circ=[...svg.querySelectorAll('circle')];
 let shuf=false;
 if(circ.length>=8){const groups=new Set(circ.map(c=>c.parentNode)),R=e=>Math.round(+e.getAttribute('cx'))+','+Math.round(+e.getAttribute('cy')),xs=circ.map(e=>Math.round(+e.getAttribute('cx'))).sort((a,b)=>a-b).join(','),ys=circ.map(e=>Math.round(+e.getAttribute('cy'))).sort((a,b)=>a-b).join(','),dsig=circ.map(R).join(';'),dotsNew=h._dsig!==dsig;
  /* a shuffle keeps the same x values and the same y values, only paired differently: the dots move but don't fade in again */
  shuf=dotsNew&&h._dsig!==undefined&&h._xs===xs&&h._ys===ys;h._dsig=dsig;h._xs=xs;h._ys=ys;h._dotsNew=dotsNew&&!shuf;
  if(dotsNew&&!shuf)groups.forEach(g=>{if(g===svg){if(circ.length<=600)circ.forEach(c=>A(c,[{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:420,easing:'ease-out',fill:'backwards'}));return}
   A(g,[{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:420,easing:'ease-out',fill:'backwards'})});
  }
 {const fl=fitLines(svg),K=l=>['x1','y1','x2','y2'].map(a=>Math.round(+l.getAttribute(a))).join(','),prev=h._lkeys||new Set(),keys=new Set(fl.map(K));h._lkeys=keys;const dotsNew=!!h._dotsNew;h._dotsNew=false;
  /* only lines that weren't there before draw; the real fitted line stays put while lines are added around it */
  if(!shuf)fl.filter(l=>!prev.has(K(l))).forEach(l=>{const dx=(+l.getAttribute('x2'))-(+l.getAttribute('x1')),dy=(+l.getAttribute('y2'))-(+l.getAttribute('y1')),len=Math.hypot(dx,dy);const dashed=getComputedStyle(l).strokeDasharray!=='none'&&!/^0|^none/.test(getComputedStyle(l).strokeDasharray);
   if(dashed){A(l,[{opacity:0},{opacity:1}],{duration:380,delay:dotsNew?320:0,fill:'backwards'});return}
   const rev=dx<0;if(Q)return;l.style.strokeDasharray=len;const a=A(l,[{strokeDashoffset:rev?-len:len},{strokeDashoffset:0}],{duration:560,delay:dotsNew?300:0,easing:'cubic-bezier(.3,.6,.2,1)',fill:'backwards'});a.onfinish=a.oncancel=()=>{l.style.strokeDasharray=''}})}
 const cv=[...svg.querySelectorAll('path.ncurve,path[class~=grow-line]')],csig=cv.map(p=>p.getAttribute('d')).join('|'),cvNew=h._csig!==csig;h._csig=csig;if(cvNew)cv.forEach(p=>{A(p,[{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0% 0 0)'}],{duration:640,easing:'cubic-bezier(.3,.6,.2,1)',fill:'backwards'})})}
window.GROW=function(sels,opt){opt=opt||{};
 const io='IntersectionObserver' in window?new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){io.unobserve(e.target);(e.target.tagName==='svg'?[e.target]:[...e.target.querySelectorAll('svg')]).forEach(x=>play(x,e.target,document.documentElement.classList.contains('rs')))}}),{threshold:.35}):null;
 const watch=(h,sel)=>{if(!h||h._grow)return;h._grow=1;h._diff=(opt.diff||[]).includes(sel);h._noslide=(opt.noslide||[]).includes(sel);if(io)io.observe(h);
  new MutationObserver(ms=>{if(performance.now()-lastAct>700)return;const t=new Set();
   ms.forEach(m=>[...m.addedNodes].forEach(n=>{if(n.nodeType!==1)return;if(n.tagName==='svg')t.add(n);else if(n.closest&&n.closest('svg')&&n.matches('rect.bar,path.ncurve,g,circle,line'))t.add(n.closest('svg'));else if(n.querySelectorAll)n.querySelectorAll('svg').forEach(x=>t.add(x))}));
   t.forEach(x=>play(x,h))}).observe(h,{childList:true,subtree:true})};
 const go=()=>sels.forEach(s=>document.querySelectorAll(s).forEach(h=>watch(h,s)));
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go()};
/* GROW.hush(ms): changes in the next ms are recorded but not animated (a page running its own motion). GROW.sync(sel): record the current state now. */
window.GROW.hush=ms=>{hushT=performance.now()+ms};
/* COUNT(sels): numbers inside these readouts count from their old value to their new one when a click changes them.
   Text is compared node by node; a node only counts when its wording is unchanged and just its numbers differ
   (so "p = .043" to "p < .001" simply switches). Never during drags, sliders, hushed motion or reduced motion. */
window.COUNT=function(sels){
 const NUM=/[+−-]?(?:\d[\d,]*(?:\.\d+)?|\.\d+)/g,sk=t=>t.replace(NUM,'#'),val=x=>parseFloat(x.replace(/[,+]/g,'').replace('−','-'));
 const fmt=(v,tpl,neg)=>{const dp=(tpl.split('.')[1]||'').length,lead0=!/^[+−-]?\./.test(tpl),comma=/\d,\d/.test(tpl);
  let a=Math.abs(v).toFixed(dp);if(comma){const [i,d]=a.split('.');a=i.replace(/\B(?=(\d{3})+(?!\d))/g,',')+(d!=null?'.'+d:'')}if(!lead0)a=a.replace(/^0\./,'.');
  const r=Math.abs(v)<Math.pow(10,-dp)/2;return (v<0&&!r?neg:(/^\+/.test(tpl)&&!r?'+':''))+a};
 const texts=h=>{const w=document.createTreeWalker(h,NodeFilter.SHOW_TEXT),o=[];let n;while(n=w.nextNode())o.push(n);return o};
 const watch=h=>{if(!h||h._count)return;h._count=1;h.style.fontVariantNumeric='tabular-nums';let snap=texts(h).map(n=>n.data),runs=[];
  const mo=new MutationObserver(()=>{const now=texts(h),cur=now.map(n=>n.data);
   const live=performance.now()-lastAct<700&&performance.now()>=hushT&&!RM.matches&&cur.length===snap.length;
   runs.forEach(cancelAnimationFrame);runs=[];
   if(live){const jobs=[];now.forEach((n,i)=>{const was=snap[i],is=cur[i];if(was===is||sk(was)!==sk(is))return;const A=was.match(NUM),B=is.match(NUM);if(!A||A.length!==B.length)return;
    const neg=/−/.test(was+is)?'−':'-';jobs.push({n,parts:is.split(NUM),from:A.map(val),to:B.map(val),B,neg})});
   /* every number that changed counts up inside one loop, so a panel of numbers is one animation and not one each */
   if(jobs.length){const t0=performance.now(),D=420;
    const step=t=>{const p=Math.max(0,Math.min(1,(t-t0)/D)),e=1-Math.pow(1-p,3);
     for(const g of jobs)g.n.data=g.parts.map((x,j)=>x+(j<g.B.length?(p<1?fmt(g.from[j]+(g.to[j]-g.from[j])*e,g.B[j],g.neg):g.B[j]):'')).join('');
     mo.takeRecords();if(p<1)runs.push(requestAnimationFrame(step))};
    step(t0)}}
   snap=cur});mo.observe(h,{childList:true,subtree:true,characterData:true})};
 const go=()=>sels.forEach(s=>document.querySelectorAll(s).forEach(watch));
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go()};
window.GROW.sync=sel=>document.querySelectorAll(sel).forEach(h=>(h.tagName==='svg'?[h]:[...h.querySelectorAll('svg')]).forEach(x=>play(x,h,1)));
})();

