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
 const lift=bars.length<=24,picked=bars.some(e=>e.classList.contains('hl'));
 for(const e of bars){
  const f=own(e,'fill'),named=e.classList.contains('bar');
  let color=f&&!PLAIN.test(f)?f:named&&!f?(e.classList.contains('hl')?'var(--databar-hl)':picked?'var(--databar-lo)':'var(--databar)'):'';
  const fo=e.getAttribute('fill-opacity');
  if(!color||/^(rgba|hsla)/.test(color)||(fo!=null&&+fo<.4)){unset(e);continue}
  /* a bar the page drew lighter stays lighter, a little more solid than it was */
  if(fo!=null&&+fo<.8)e.style.setProperty('--ga',Math.min(.88,+fo+.14).toFixed(2));else e.style.removeProperty('--ga');
  set(e,'bar',color,barWidth(e)>=6&&!own(e,'stroke'),lift);
 }
 svg.querySelectorAll('rect.shade').forEach(e=>{const f=own(e,'fill');set(e,'shade',f&&!PLAIN.test(f)?f:'var(--rs-c3)')});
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
/* The big clouds run to 5,450 dots, far too many to copy or redraw as shapes under a moving finger. So any look shared by
   40 or more dots becomes one small stamp, and the lens stamps only the dots that are under it onto a canvas. Lines, labels
   and lone markers stay a real copy of the chart, in two layers, so what was behind the dots stays behind them. */
let cv,g,cloud,lastE;const LOTS=40;
const rgb=c=>{g.fillStyle='#000';g.fillStyle=c;const f=g.fillStyle;if(f[0]==='#')return [1,3,5].map(i=>parseInt(f.slice(i,i+2),16)).concat(1);const n=f.match(/[\d.]+/g).map(Number);return n.length>3?n:n.concat(1)};
const toward=(c,p,w)=>'rgb('+c.slice(0,3).map(v=>Math.round(v*p+w*(1-p))).join(',')+')';
function stamp(el,scale,dpr){
 const s=getComputedStyle(el),r=+el.getAttribute('r')*scale,line=s.stroke==='none'?0:parseFloat(s.strokeWidth)*scale,half=r+line/2+1;
 const k=document.createElement('canvas');k.width=k.height=Math.ceil(half*2*dpr);const q=k.getContext('2d');q.scale(dpr,dpr);
 let o=+s.opacity;for(let n=el.parentNode;n&&n.tagName!=='svg';n=n.parentNode)o*=+getComputedStyle(n).opacity;
 q.beginPath();q.arc(half,half,Math.max(.1,r),0,7);
 if(el.dataset.gl==='dot'){const c=rgb(s.getPropertyValue('--gc').trim()),d=q.createRadialGradient(half-r*.28,half-r*.4,0,half-r*.28,half-r*.4,r*1.5);
  d.addColorStop(0,toward(c,.52,255));d.addColorStop(.45,toward(c,1,0));d.addColorStop(1,toward(c,.84,0));q.fillStyle=d}else q.fillStyle=s.fill;
 q.globalAlpha=o*s.fillOpacity;if(s.fill!=='none')q.fill();
 if(line){q.globalAlpha=o*s.strokeOpacity;q.lineWidth=line;q.strokeStyle=s.stroke;q.stroke()}
 return {k,half,off:s.display==='none'||s.visibility==='hidden'||!o};
}
function gather(svg,dpr){
 const looks=new Map(),mats=new Map();
 for(const c of svg.getElementsByTagName('circle')){
  const p=c.parentNode;let m=mats.get(p);if(!m){m=p.getScreenCTM();mats.set(p,m);m.n=mats.size}
  const key=[m.n,c.getAttribute('r'),c.getAttribute('fill'),c.getAttribute('fill-opacity'),c.getAttribute('opacity'),c.getAttribute('stroke'),c.getAttribute('stroke-width'),c.getAttribute('class'),c.getAttribute('style'),c.getAttribute('transform')].join('|');
  let l=looks.get(key);if(!l)looks.set(key,l={m,at:[],els:[],own:c.hasAttribute('transform')});l.els.push(c);
 }
 const taken=new Set(),order=[];let i=0;
 for(const l of looks.values()){l.i=i++;if(l.els.length<LOTS||l.own)continue;l.s=stamp(l.els[0],Math.hypot(l.m.a,l.m.b)*Z,dpr)}
 for(const l of looks.values())if(l.s)for(const c of l.els)taken.add(c);
 const look=new Map();for(const l of looks.values())if(l.s)for(const c of l.els)look.set(c,l);
 /* page order, so a group drawn on top stays on top */
 for(const c of svg.getElementsByTagName('circle')){const l=look.get(c);if(!l||l.s.off)continue;const x=+c.getAttribute('cx'),y=+c.getAttribute('cy'),m=l.m;order.push((m.a*x+m.c*y+m.e-box.left)*Z,(m.b*x+m.d*y+m.f-box.top)*Z,l.i)}
 const st=[];for(const l of looks.values())st[l.i]=l.s;
 return {pts:new Float32Array(order),st,taken};
}
/* a copy of the chart without the stamped dots */
function layer(svg,taken,keep){
 const copy=(n)=>{const c=n.cloneNode(false);if(c.nodeType===1){c.removeAttribute('id');for(const k of n.childNodes)if(!taken.has(k))c.appendChild(copy(k))}return c};
 const c=svg.cloneNode(false);c.removeAttribute('id');c.removeAttribute('data-lens');
 [...svg.childNodes].forEach((k,i)=>{if(!taken.has(k)&&keep(i))c.appendChild(copy(k))});
 c.setAttribute('viewBox',svg.getAttribute('viewBox')||'0 0 '+box.width+' '+box.height);
 const d=document.createElement('div');d.className=(svg.parentElement.getAttribute('class')||'')+' gl-layer';d.style.cssText='margin:0;padding:0;border:0;max-width:none;width:'+box.width*Z+'px;height:'+box.height*Z+'px';d.appendChild(c);return d;
}
function show(svg,e){
 const dpr=Math.min(2,devicePixelRatio||1);
 if(!lens){lens=document.createElement('div');lens.className='gl-lens';lens.setAttribute('aria-hidden','true');cv=document.createElement('canvas');cv.width=cv.height=R*2*dpr;g=cv.getContext('2d');document.body.appendChild(lens)}
 from=svg;box=svg.getBoundingClientRect();
 /* while the lens is up the chart gets a layer of its own, so moving the lens doesn't repaint every dot under it */
 svg.style.willChange='transform';
 cloud=gather(svg,dpr);cloud.dpr=dpr;
 let first=-1;[...svg.childNodes].some((k,i)=>{const c=k.tagName==='circle'?k:k.querySelector&&[...k.getElementsByTagName('circle')].find(c=>cloud.taken.has(c));if(c&&cloud.taken.has(c)){first=i;return true}});
 inner=[layer(svg,cloud.taken,i=>i<first),layer(svg,cloud.taken,i=>i>=first)];
 lens.replaceChildren(inner[0],cv,inner[1]);
 move(e);lens.classList.add('on');
}
/* at most one redraw per frame, however fast the finger reports */
let raf=0;
function move(e){lastE={x:e.clientX,y:e.clientY,t:e.pointerType};if(!raf)raf=requestAnimationFrame(draw)}
function draw(){
 raf=0;if(!from)return;
 const x=Math.max(0,Math.min(box.width,lastE.x-box.left)),y=Math.max(0,Math.min(box.height,lastE.y-box.top)),X=x*Z-R,Y=y*Z-R;
 for(const d of inner)d.style.transform='translate('+-X+'px,'+-Y+'px)';
 g.setTransform(cloud.dpr,0,0,cloud.dpr,0,0);g.clearRect(0,0,R*2,R*2);
 const p=cloud.pts,far=R*2;
 for(let i=0;i<p.length;i+=3){const s=cloud.st[p[i+2]],h=s.half,a=p[i]-X,b=p[i+1]-Y;if(a<-h||b<-h||a>far+h||b>far+h)continue;g.drawImage(s.k,a-h,b-h,h*2,h*2)}
 const up=lastE.t==='mouse'?0:92;
 lens.style.transform='translate('+Math.max(R+4,Math.min(innerWidth-R-4,box.left+x))+'px,'+Math.max(R+4,box.top+y-up)+'px)';
}
function hide(){if(lens)lens.classList.remove('on');if(from)from.style.willChange='';from=null}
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
