
(function(){
const H=document.documentElement;
const PANEL='.rs-p,.rs-t', CTRL='button:not(:is(.shnav,.pv-prev,.pv-next,.pv-exit,.pv-open,.linkish,.tapterm,.rs-cb,.chip)):not(:is(.skwrap,.drawer,.pv-bar,.shelf2,.mhd) *),select:not(.skwrap *),input[type=number]:not(.skwrap *),input[type=text]:not(.skwrap *),.seg > label,.topnav.rv .pill,.pager a,a.refresh,a.lpm,a.dsbtn,a.fljump,a.flback,a.wexgo,a.pathcard', CAND='main figure,main section.dcard,main section.card,main section.controls,main section.amberbox,main section.wexbox,main section.hcard,#readint,.learn > section,main details.skdrawer,main section:not([class]),main div.act,main div.ord,main .out > div,main section.fljumpbox,main section.ctlcard,main section.helpcard,main section.intro,main section.ph', ACTS='button,input,select,textarea,canvas,table,details.spss,details.tryit,details.stata-wrap,[draggable],.card-v,.tile,.otile,.dk-card,.door';
/* STRICT RULE: a cut corner always carries the box's own outline, in every state.
   First choice, .rs-cx: two hairlines in the box's ::before and ::after, each with border-top:inherit, so the
   colour, width and style are the box's own at that moment. Nothing to keep in step, and a page rule that
   rewrites the box's background cannot erase them.
   Fallback, .rs-cn: boxes that cannot carry pseudo-elements (input, select, textarea) or whose pseudo-elements
   the page already uses keep the painted gradient, and the colour is refreshed on every state change below. */
const NOPSE=/^(input|select|textarea|img|canvas|progress|meter|hr|br|video|iframe|embed|object)$/i;
const freePse=el=>{if(NOPSE.test(el.tagName))return false;
  for(const ps of ['::before','::after']){const q=getComputedStyle(el,ps);if(q.content!=='none'&&q.content!=='normal')return false}
  return ![...el.querySelectorAll('*')].slice(0,40).some(k=>{const d=getComputedStyle(k).position;return d==='absolute'||d==='fixed'})};
const bwx=(el,cs)=>{const bw=parseFloat((cs||getComputedStyle(el)).borderTopWidth)||0;const v=(bw||1)+'px';if(el.style.getPropertyValue('--rs-bw')!==v)el.style.setProperty('--rs-bw',v)};
const edge=el=>{if(el.classList.contains('rs-cx')){bwx(el);return}
  if(freePse(el)){bwx(el);el.classList.add('rs-cx');if(el.classList.contains('rs-cn')){el.classList.remove('rs-cn');el.style.removeProperty('--rs-ce');el.style.removeProperty('--rs-bw')}return}
  const cs=getComputedStyle(el),bw=parseFloat(cs.borderTopWidth)||0,img=cs.backgroundImage;
  if(img!=='none'&&!el.classList.contains('rs-cn'))return;
  const ce=bw>0?cs.borderTopColor:'transparent',bwv=(bw||1)+'px';
  if(el.style.getPropertyValue('--rs-ce')!==ce)el.style.setProperty('--rs-ce',ce);
  if(el.style.getPropertyValue('--rs-bw')!==bwv)el.style.setProperty('--rs-bw',bwv);
  if(!el.classList.contains('rs-cn'))el.classList.add('rs-cn')};
/* the fallback's colour follows hover, press, focus and selection, which change no attribute */
const live=e=>{const t=e.target;if(t&&t.nodeType===1&&t.classList&&t.classList.contains('rs-cn'))edge(t)};
const edges=()=>{document.querySelectorAll(CTRL).forEach(edge);document.querySelectorAll('.rs-cn').forEach(edge);chamfer();spread()};
/* every other visible box with rounded corners is cut the same way. Chart marks, the shelf, SPSS, Present mode and exam tabs keep their shapes. */
const SKIN='.shelf2,.sitestrip,.skwrap,.drawer,.pv-bar,.mast,svg,details.spss,.spsswin,.sp-sheet,.ctab,.bar,.bin,.fill,.track,.meter',SKIP=SKIN+',.shnav,.sp-badge,.mini,.pv-open,.rs-cb,.jbbeans,.bead,.dot,canvas,img,input[type=range],input[type=checkbox],input[type=radio],.rs-p,.rs-t';
const seen=new WeakSet();
const chamfer=()=>{for(const e of document.querySelectorAll('main *:not(svg *):not(.shelf2 *)')){if(seen.has(e))continue;const r=e.getBoundingClientRect();if(!r.width)continue;seen.add(e);
  if(e.matches(SKIP)||e.closest(SKIN)||e.matches(CTRL))continue;const cs=getComputedStyle(e);const br=parseFloat(cs.borderTopLeftRadius)||0;if(br<2.5||cs.clipPath!=='none')continue;
  if(r.width<18||r.height<14)continue;if(Math.abs(r.width-r.height)<3&&br>=Math.min(r.width,r.height)/2-1)continue;
  if(cs.display==='inline'&&e.getClientRects().length>1)continue;
  if(e.getAttribute('role')==='tooltip'||/(^|\s)\w*(tip|tooltip|pop|bubble|tt)(\s|$)/i.test(e.className))continue;
  if([...e.querySelectorAll('*')].slice(0,60).some(k=>{const q=k.getBoundingClientRect();return q.width&&(q.left<r.left-1||q.right>r.right+1||q.top<r.top-1||q.bottom>r.bottom+1)}))continue;
  if(['::before','::after'].some(ps=>{const q=getComputedStyle(e,ps);return q.content!=='none'&&q.position==='absolute'}))continue;
  const tr=v=>v==='rgba(0, 0, 0, 0)'||v==='transparent';const bw=parseFloat(cs.borderTopWidth)||0;
  if(tr(cs.backgroundColor)&&!bw&&cs.boxShadow==='none'&&cs.backgroundImage==='none')continue;
  const c=r.height>=64&&r.width>=120?12:Math.min(6,Math.round(Math.min(r.width,r.height)/4));e.style.setProperty('--rs-cs',c+'px');e.classList.add('rs-ch');
  if(freePse(e)){bwx(e,cs);e.classList.add('rs-cx')}
  else if(bw>0&&cs.backgroundImage==='none'){e.style.setProperty('--rs-ce',cs.borderTopColor);e.style.setProperty('--rs-bw',bw+'px');e.classList.add('rs-cn')}}};
/* controls that sit side by side never touch: 4px apart */
const spread=()=>{document.querySelectorAll(CTRL+',.rs-ch').forEach(e=>{const p=e.previousElementSibling;if(!p||!p.matches(CTRL+',.rs-ch')||e.closest('.skwrap,.pv-bar'))return;const a=p.getBoundingClientRect(),b=e.getBoundingClientRect();
  if(!a.width||!b.width||Math.abs(a.top-b.top)>3||b.left-a.right>2||b.left<a.right-2)return;const par=e.parentElement,d=getComputedStyle(par).display;
  if(/flex|grid/.test(d)){if(par.style.columnGap!=='4px')par.style.columnGap='4px';if(!par.style.rowGap)par.style.rowGap='4px'}else if(e.style.marginLeft!=='4px')e.style.marginLeft='4px'})};
/* focus rings only after the keyboard is used */
addEventListener('keydown',e=>{if(e.key==='Tab'||e.key.startsWith('Arrow')||e.key==='Enter'||e.key===' ')H.setAttribute('data-input','key')},true);
addEventListener('pointerdown',()=>H.removeAttribute('data-input'),true);
let et=0,rsMO=null;const rsSame=r=>r.type==='attributes'&&r.oldValue!==null&&r.oldValue===r.target.getAttribute(r.attributeName);
const later=recs=>{if(recs&&recs.length&&recs.every(rsSame))return;cancelAnimationFrame(et);et=requestAnimationFrame(()=>{et=0;edges();if(rsMO)rsMO.takeRecords()})};
/* palettes for the color-blind switch, so charts already drawn with literal colours change in place */
const mode=()=>{const t=H.getAttribute('data-theme');return t==='dark'||(t!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches)?'d':'l'};
const PAL={l:{n:['#3FA9A6','#1D6B68','#6B3463','#B8901E','#7A5F12','#2F353B'],c:['#234684','#234684','#B8901E','#5DA9D6','#2C6F98','#7A3B10']},
           d:{n:['#3FA9A6','#6FCFCB','#C58ABB','#B8901E','#D9B24A','#A9B0B8'],c:['#7C9BE0','#7C9BE0','#B8901E','#5DA9D6','#8CC6E8','#C8794A']}};
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)).join(',');
const swap=on=>{const p=PAL[mode()],from=on?p.n:p.c,to=on?p.c:p.n,hx={},rg={};
  from.forEach((c,i)=>{if(hx[c.toLowerCase()])return;hx[c.toLowerCase()]=to[i];rg[rgb(c)]=rgb(to[i])});
  const fix=v=>v&&v.replace(/#[0-9a-fA-F]{6}\b/g,m=>hx[m.toLowerCase()]||m).replace(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/g,(m,a,b,c)=>{const k=a+','+b+','+c;return rg[k]?m.replace(k,rg[k]).replace(/\s/g,''):m});
  document.querySelectorAll('main svg:not(.rs-cb svg) *').forEach(e=>{['fill','stroke','stop-color'].forEach(a=>{const v=e.getAttribute(a);if(v&&/#|rgb/.test(v)){const w=fix(v);if(w!==v)e.setAttribute(a,w)}});
    const st=e.getAttribute('style');if(st&&/#|rgb/.test(st)){const w=fix(st);if(w!==st)e.setAttribute('style',w)}})};
/* colour words: a span.rs-w names the colour its chart draws (data-w is s1, s2 or c3) and follows the color-blind setting */
const WORDS={n:{s1:'teal',s2:'purple',c3:'gold'},c:{s1:'blue',s2:'gold',c3:'light blue'}};
const words=()=>{const w=WORDS[H.getAttribute('data-cb')==='1'?'c':'n'];document.querySelectorAll('.rs-w[data-w]').forEach(e=>{let t=w[e.dataset.w];if(!t)return;if(e.hasAttribute('data-cap'))t=t[0].toUpperCase()+t.slice(1);if(e.textContent!==t)e.textContent=t})};
let wt=0;const wordsLater=()=>{if(H.getAttribute('data-cb')!=='1')return;cancelAnimationFrame(wt);wt=requestAnimationFrame(words)};
const ICON='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="12" r="6" fill="var(--rs-cbdot1)"/><circle cx="15" cy="12" r="6" fill="var(--rs-cbdot2)" fill-opacity=".92"/></svg>';
const isChart=p=>[...p.querySelectorAll('svg,canvas')].some(s=>!s.closest('.rs-cb,button,.sp-badge,summary')&&s.getBoundingClientRect().width>=120);
const set=on=>{const was=H.getAttribute('data-cb')==='1';if(on===was)return;swap(on);if(on)H.setAttribute('data-cb','1');else H.removeAttribute('data-cb');
  try{localStorage.setItem('rs-cb',on?'1':'0')}catch(e){}
  document.querySelectorAll('.rs-cb').forEach(b=>b.setAttribute('aria-pressed',on?'true':'false'));
  /* charts that read their colours when the theme changes redraw now, keeping their state */
  const t=H.getAttribute('data-theme');H.setAttribute('data-theme',t||'auto');if(!t)H.removeAttribute('data-theme');later();words()};
const add=()=>{document.querySelectorAll(PANEL).forEach(p=>{if(p.querySelector(':scope > .rs-cb')||!isChart(p))return;
  const b=document.createElement('button');b.type='button';b.className='rs-cb';b.setAttribute('aria-label','Color-blind-safe colors');b.title='Color-blind-safe colors';
  b.setAttribute('aria-pressed',H.getAttribute('data-cb')==='1'?'true':'false');b.innerHTML=ICON;b.addEventListener('click',()=>set(H.getAttribute('data-cb')!=='1'));p.prepend(b)})};
/* the switch sits 8px inside the panel's top-right corner. Whatever row it lands on gives up room at its right end, so the switch never covers a title, link or label */
const clear=()=>document.querySelectorAll('.rs-cb').forEach(b=>{const p=b.parentElement,r=b.getBoundingClientRect();if(!r.width)return;
  for(let n=0;n<3;n++){let hit=null;
    for(const e of p.querySelectorAll('*')){if(e===b||b.contains(e)||e.contains(b))continue;const inS=e.closest('svg');if(inS?!/^(text|tspan)$/i.test(e.tagName):e.children.length&&!/^(canvas|button|a|select|input|img)$/i.test(e.tagName))continue;
      const cs=getComputedStyle(e);if(cs.visibility==='hidden'||cs.display==='none')continue;let rs=[e.getBoundingClientRect()];
      if(!/^canvas$/i.test(e.tagName)&&e.textContent.trim()){const g=document.createRange();g.selectNodeContents(e);rs=[...g.getClientRects()]}
      if(rs.some(t=>t.width&&t.left<r.right+4&&t.right>r.left-4&&t.top<r.bottom+2&&t.bottom>r.top-2)){hit=e;break}}
    if(!hit)return;
    let c=hit;while(c.parentElement&&c.parentElement!==p&&(/^inline/.test(getComputedStyle(c).display)||c.parentElement.getBoundingClientRect().height<140))c=c.parentElement;
    if(c.classList.contains('rs-cbpad'))return;const over=()=>[c,...c.querySelectorAll('*')].filter(x=>x.scrollWidth>x.clientWidth+1).length,o0=over();c.classList.add('rs-cbpad');
    /* a row that is already full keeps its width, and the switch gets a strip of its own above it */
    const cr=c.getBoundingClientRect().right-34;
    if(over()>o0||[...c.querySelectorAll('button,a,input,select')].some(x=>{const q=x.getBoundingClientRect();return q.width&&q.right>cr+1})){c.classList.remove('rs-cbpad');p.classList.add('rs-cbtop');return}}});
let ct=0;const clearLater=()=>{clearTimeout(ct);ct=setTimeout(clear,150)};
/* containers that page scripts build after load are tagged the same way as the ones in the page itself */
const tagLate=()=>document.querySelectorAll(CAND).forEach(e=>{if(/\brs-[ptn]\b/.test(e.className))return;
  const k=e.parentElement&&e.parentElement.closest('.rs-p,.rs-t')?'rs-n':(e.querySelector(ACTS)||[...e.querySelectorAll('svg')].some(v=>!v.classList.contains('cov')))?'rs-p':'rs-n';e.classList.add(k)});
const go=()=>{tagLate();add();edges();clear();['pointerover','pointerout','pointerdown','pointerup','focusin','focusout'].forEach(n=>addEventListener(n,live,true));addEventListener('resize',clearLater);addEventListener('load',clearLater);rsMO=new MutationObserver(later);rsMO.observe(document.body,{subtree:true,attributes:true,attributeOldValue:true,attributeFilter:['class','aria-pressed','aria-checked','disabled']});
  new MutationObserver(wordsLater).observe(document.body,{subtree:true,childList:true});words();
  let ht=0;new MutationObserver(()=>{clearTimeout(ht);ht=setTimeout(()=>{chamfer();spread()},400)}).observe(document.body,{subtree:true,childList:true});
  document.addEventListener('change',later,true);setTimeout(()=>{tagLate();add();edges();clear()},600)};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();
addEventListener('pageshow',()=>{let on=false;try{on=localStorage.getItem('rs-cb')==='1'}catch(e){}set(on)});
})();
