/* Subtle glass on the charts. Marks each bar, dot and shaded band so assets/css/glass.css can style it.
   It never adds anything inside a chart and never changes a position, a size or a fill attribute, so the
   page's own drawing, dragging and animation code works as before. It runs only when a chart is redrawn. */
(function(){
const NS='http://www.w3.org/2000/svg';
/* charts whose bars carry no .bar class */
const BARS='#rvChart rect,#sbSk rect,#jbPop rect,#popChart path,#sdChart path,#shHist rect,#mnSvg rect,#c1 rect,#c2 rect,#c2 path,#dmChart rect,#skPz rect';
const SKIP='.ovb,.bk,.shelf2,.sitestrip,.skwrap,.gl-lens,button,#gl-defs';
const MANY=600;
let defs;const made=new Map();
function gradient(kind,color){
 const key=kind+color;if(made.has(key))return made.get(key);
 if(!defs){const s=document.createElementNS(NS,'svg');s.id='gl-defs';s.setAttribute('aria-hidden','true');s.setAttribute('width',0);s.setAttribute('height',0);defs=document.createElementNS(NS,'defs');s.appendChild(defs);document.body.appendChild(s)}
 const id='gl-'+made.size,g=document.createElementNS(NS,kind==='dot'?'radialGradient':'linearGradient');g.id=id;
 const at=kind==='dot'?{cx:.36,cy:.3,r:.75}:kind==='shade'?{x1:0,y1:0,x2:0,y2:1}:{x1:0,y1:0,x2:1,y2:0};for(const k in at)g.setAttribute(k,at[k]);
 const mix=(p,c)=>'color-mix(in srgb,'+color+' '+p+'%,'+c+')';
 const stops=kind==='dot'?[[0,mix(52,'#fff')],[.45,color],[1,mix(84,'#000')]]
  :kind==='shade'?[[0,color,.28],[1,color,.09]]
  :[[0,mix(88,'#fff')],[.16,mix(62,'#fff')],[.42,mix(96,'#fff')],[.7,color],[1,mix(88,'#000')]];
 for(const [o,c,a] of stops){const s=document.createElementNS(NS,'stop');s.setAttribute('offset',o);s.style.stopColor=c;if(a!=null)s.style.stopOpacity=a;g.appendChild(s)}
 defs.appendChild(g);made.set(key,id);return id;
}
const PLAIN=/^(none|transparent|url|inherit|currentcolor)/i;
const own=(e,k)=>(e.style[k]||e.getAttribute(k)||'').trim();
function set(e,kind,color,rim,lift){
 const gf='url(#'+gradient(kind,color)+') '+color;
 if(e._gf!==gf){e._gf=gf;e.style.setProperty('--gf',gf);e.style.setProperty('--gc',color)}
 e.dataset.gl=kind;e.toggleAttribute('data-rim',!!rim);e.toggleAttribute('data-lift',!!lift);
}
function unset(e){if(e.dataset.gl){delete e.dataset.gl;e.removeAttribute('data-rim');e.removeAttribute('data-lift')}}
function barWidth(e){if(e.tagName==='rect')return Math.min(+e.getAttribute('width')||0,1e4);try{return e.getBBox().width}catch(_){return 0}}
function paint(svg){
 if(!svg.isConnected||svg.closest(SKIP))return;
 const bars=[...svg.querySelectorAll('rect.bar')];
 svg.querySelectorAll('rect,path').forEach(e=>{if(!e.classList.contains('bar')&&e.matches(BARS))bars.push(e)});
 const lift=bars.length<=24;
 for(const e of bars){
  const f=own(e,'fill'),named=e.classList.contains('bar');
  let color=f&&!PLAIN.test(f)?f:named&&!f?(e.classList.contains('hl')?'var(--databar-hl)':'var(--databar)'):'';
  const fo=e.getAttribute('fill-opacity');
  if(!color||/^(rgba|hsla)/.test(color)||(fo!=null&&+fo<.4)){unset(e);continue}
  /* a bar the page drew lighter stays lighter, a little more solid than it was */
  if(fo!=null&&+fo<.8)e.style.setProperty('--ga',Math.min(.88,+fo+.14).toFixed(2));else e.style.removeProperty('--ga');
  set(e,'bar',color,barWidth(e)>=6&&!own(e,'stroke'),lift);
 }
 svg.querySelectorAll('rect.shade').forEach(e=>{const f=own(e,'fill');set(e,'shade',f&&!PLAIN.test(f)?f:'var(--s1)')});
 const all=svg.getElementsByTagName('circle');
 if(all.length){
  const css=getComputedStyle(svg),ring=['var(--surface)',css.getPropertyValue('--surface').trim()],ink=['var(--ink)',css.getPropertyValue('--ink').trim(),...ring];
  const dots=[];for(const c of all){const f=own(c,'fill');if(f&&!PLAIN.test(f)&&!ink.includes(f)&&ring.includes(own(c,'stroke'))&&+c.getAttribute('r')>=2.4)dots.push([c,f]);else unset(c)}
  /* where the shade of a dot is itself a value, light on the dot would change what it says */
  if(dots.length<=MANY&&new Set(dots.map(d=>d[1])).size<=8)for(const [c,f] of dots)set(c,'dot',f,false,dots.length<=60);else dots.forEach(d=>unset(d[0]));
 }
 lensable(svg,all.length);
}

/* ---- the lens ---- */
const Z=2.2,R=64;let lens,inner,from,box;
function draggable(svg){const c=svg.querySelectorAll('circle'),n=c.length,pick=[...c].filter((_,i)=>i<12||i>=n-12);return pick.some(e=>/grab|pointer|resize|move/.test(getComputedStyle(e).cursor))}
function lensable(svg,n){
 if(svg._lens)return;
 if(n<150||svg.closest('.pzchart,.rs-t')||svg.classList.contains('pzchart'))return;
 const r=svg.getBoundingClientRect();if(r.width<200||r.height<190||draggable(svg))return;
 svg._lens=true;svg.setAttribute('data-lens','');
 const host=/^(svg)$/i.test(svg.tagName)&&svg.id?svg:svg.parentElement;
 if(!(host.nextElementSibling&&host.nextElementSibling.classList.contains('gl-hint'))){const p=document.createElement('p');p.className='gl-hint';p.textContent='Press and hold on the chart to magnify it.';host.after(p)}
 let timer=0,held=false,last=null;
 const stop=()=>{clearTimeout(timer);held=false;hide()};
 svg.addEventListener('pointerdown',e=>{if(e.button>0)return;last=e;clearTimeout(timer);const go=()=>{held=true;show(svg,last)};if(e.pointerType==='mouse')go();else timer=setTimeout(go,160)});
 svg.addEventListener('pointermove',e=>{last=e;if(held)move(e)});
 for(const k of ['pointerup','pointercancel','pointerleave'])svg.addEventListener(k,stop);
 /* once the lens is up, the finger moves the lens and not the page; before that, a swipe scrolls as usual */
 svg.addEventListener('touchmove',e=>{if(held&&e.cancelable)e.preventDefault()},{passive:false});
 svg.addEventListener('contextmenu',e=>{if(held)e.preventDefault()});
}
function show(svg,e){
 if(!lens){lens=document.createElement('div');lens.className='gl-lens';lens.setAttribute('aria-hidden','true');inner=document.createElement('div');lens.appendChild(inner);document.body.appendChild(lens)}
 const c=svg.cloneNode(true);c.removeAttribute('id');c.removeAttribute('data-lens');c.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));
 /* the copy keeps the look it had inside its panel */
 inner.className=svg.parentElement.className;inner.style.cssText='margin:0;padding:0;border:0;max-width:none';
 from=svg;box=svg.getBoundingClientRect();inner.style.width=box.width*Z+'px';inner.style.height=box.height*Z+'px';
 c.setAttribute('viewBox',svg.getAttribute('viewBox')||'0 0 '+box.width+' '+box.height);inner.replaceChildren(c);
 move(e);lens.classList.add('on');
}
function move(e){
 if(!from)return;box=from.getBoundingClientRect();
 const x=Math.max(0,Math.min(box.width,e.clientX-box.left)),y=Math.max(0,Math.min(box.height,e.clientY-box.top));
 inner.style.transform='translate('+(R-x*Z)+'px,'+(R-y*Z)+'px)';
 const up=e.pointerType==='mouse'?0:92;
 lens.style.transform='translate('+Math.max(R+4,Math.min(innerWidth-R-4,box.left+x))+'px,'+Math.max(R+4,box.top+y-up)+'px)';
}
function hide(){if(lens)lens.classList.remove('on');from=null}
addEventListener('scroll',()=>{if(from)hide()},{passive:true,capture:true});

/* ---- when a chart is drawn or a mark changes color ---- */
function go(){
 document.querySelectorAll('svg').forEach(paint);
 new MutationObserver(ms=>{const t=new Set();
  for(const m of ms){const e=m.target;
   if(m.type==='attributes'){const s=e.ownerSVGElement;if(s&&/^(rect|circle|path)$/.test(e.tagName))t.add(s);continue}
   if(e.closest&&e.closest('.gl-lens'))continue;
   if(m.addedNodes.length){const s=e.ownerSVGElement||(e.tagName==='svg'?e:null);if(s)t.add(s);else m.addedNodes.forEach(n=>{if(n.nodeType!==1)return;if(n.tagName==='svg')t.add(n);else if(n.querySelectorAll)n.querySelectorAll('svg').forEach(s=>t.add(s))})}}
  t.forEach(paint)}).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['fill','class','stroke']});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();
})();
