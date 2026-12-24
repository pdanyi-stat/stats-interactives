/* Step nudges: pulse Next after each step has finished drawing, show "Step 2 of 5" with dots, and a
   "Next: ..." line until the last step. One SN({...}) call per stepper; configs live in scripts/steppers.py.
   cfg: root (selector), next (selector inside root), read(root) -> {i (1-based), n, names?} or null,
        word ('Step'|'Cell'|'Card'), lines {i: text} (omit for count-only decks), count (true: count only, no pulse),
        min (ms to wait before the pulse, for animations that do not touch the DOM), doneText(n) optional,
        chips (true: the stepper's own named chips show progress, so only the Next line shows; the count is read to screen readers only). */
(function(){
const RM=matchMedia('(prefers-reduced-motion: reduce)');
window.SN=function(cfg){
 const R=()=>typeof cfg.root==='function'?cfg.root():document.querySelector(cfg.root);
 let pressed=false,timer=null,mo=null,quietT=null;
 function ui(btn){let el=R().querySelector('.sn[data-for="'+cfg.next+'"]');
  const row=btn.parentElement;
  if(!el){el=document.createElement('div');el.className='sn';el.dataset.for=cfg.next;el.setAttribute('aria-live','polite')}
  if(el.previousElementSibling!==row)row.after(el);
  return el}
 function refresh(np){const root=R();if(!root)return;const st=cfg.read(root);let btn=root.querySelector(cfg.next);const anchor=btn||(st&&st.i>=st.n&&cfg.alt?root.querySelector(cfg.alt):null);
  root.querySelectorAll('.sn-pulse').forEach(b=>b.classList.remove('sn-pulse'));
  const old=root.querySelector('.sn[data-for="'+cfg.next+'"]');
  if(!st||!anchor||!anchor.offsetParent){if(old&&!anchor)old.remove();return}
  const el=ui(anchor),last=st.i>=st.n,w=cfg.word||'Step';
  if(cfg.count){el.innerHTML='<span class="snc">'+w+' '+st.i+' of '+st.n+'</span>';return}
  const dots='<span class="snd" aria-hidden="true">'+Array.from({length:st.n},(_,k)=>'<i class="'+(k<st.i-1||last?'on':k===st.i-1?'cur':'')+'"'+(st.names&&st.names[k]?' title="'+st.names[k].replace(/"/g,'&quot;')+'"':'')+'></i>').join('')+'</span>';
  const line=!last&&cfg.lines?(typeof cfg.lines==='function'?cfg.lines(st):cfg.lines[st.i]):'';
  const lab=cfg.label?cfg.label(st,last):last?'Done: '+st.n+' of '+st.n:w+' '+st.i+' of '+st.n;
  const sr=cfg.chips?'<span class="sn-sr">'+lab+(st.names&&st.names[st.i-1]?': '+st.names[st.i-1]:'')+'</span>':'';
  el.innerHTML=sr+(cfg.noCount||cfg.chips?'':'<span class="snc">'+lab+'</span>')+(cfg.chips?'':dots)+(cfg.lines?'<span class="snl"'+(line?'':' aria-hidden="true" style="visibility:hidden"')+'>'+(line?'Next: '+line:'&nbsp;')+'</span>':'');
  if(!np&&pressed&&!last&&btn&&!btn.disabled&&!RM.matches)btn.classList.add('sn-pulse')}
 function settle(){clearTimeout(timer);clearTimeout(quietT);if(mo)mo.disconnect();const root=R();if(!root)return;const t0=Date.now(),min=cfg.min||350;
  const done=()=>{if(mo)mo.disconnect();clearTimeout(timer);refresh()};
  const quiet=()=>{clearTimeout(quietT);quietT=setTimeout(()=>{if(Date.now()-t0>=min)done();else quietT=setTimeout(done,min-(Date.now()-t0))},260)};
  mo=new MutationObserver(quiet);mo.observe(root,{subtree:true,childList:true,attributes:true,characterData:true});quiet();timer=setTimeout(done,4000)}
 document.addEventListener('click',e=>{const root=R();if(!root||!root.contains(e.target))return;
  const b=e.target.closest(cfg.next);root.querySelectorAll('.sn-pulse').forEach(x=>x.classList.remove('sn-pulse'));
  if(b&&root.contains(b)){pressed=true;if(cfg.onNext)cfg.onNext(root)}
  else if(e.target.closest('button,a,input,select,label,summary,[role=button]'))pressed=false;
  settle();if(cfg.chips)setTimeout(()=>refresh(true),60)},true);
 document.addEventListener('toggle',e=>{const root=R();if(root&&(root===e.target||root.contains(e.target)))settle()},true);
 document.addEventListener('change',e=>{const root=R();if(root&&root.contains(e.target)){pressed=false;settle()}});
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',refresh);else refresh();
 addEventListener('load',refresh)};
})();

