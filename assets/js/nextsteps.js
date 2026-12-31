/* Small chart helpers shared by the Next step methods drafts. Nothing here moves on its own. */
window.NS=(()=>{
const N='http://www.w3.org/2000/svg';
const $=id=>typeof id==='string'?document.getElementById(id):id;
const el=(t,a,p)=>{const e=document.createElementNS(N,t);for(const k in (a||{})){if(k==='text')e.textContent=a[k];else e.setAttribute(k,a[k])}if(p)p.appendChild(e);return e};
const svg=(host,W,H,label)=>{host=$(host);host.textContent='';return el('svg',{class:'chart nx',viewBox:'0 0 '+W+' '+H,role:'img','aria-label':label||''},host)};
const lin=(d0,d1,r0,r1)=>v=>r0+(v-d0)/(d1-d0)*(r1-r0);
const fmt=(v,d)=>{d=d==null?1:d;const s=Math.abs(v).toFixed(d);return (v<0&&+s!==0?'\u2212':'')+s};
/* axes: ticks is an array of values, f formats a tick label */
const xaxis=(s,x,ticks,y,title,f,H)=>{el('line',{class:'axis',x1:x(ticks[0]),x2:x(ticks[ticks.length-1]),y1:y,y2:y},s);
 ticks.forEach(t=>{el('line',{class:'axis',x1:x(t),x2:x(t),y1:y,y2:y+4},s);el('text',{x:x(t),y:y+16,'text-anchor':'middle',text:f?f(t):t},s)});
 if(title)el('text',{x:(x(ticks[0])+x(ticks[ticks.length-1]))/2,y:y+33,'text-anchor':'middle',class:'b',text:title},s)};
const yaxis=(s,y,ticks,x0,x1,title,f)=>{ticks.forEach(t=>{el('line',{class:'gridl',x1:x0,x2:x1,y1:y(t),y2:y(t)},s);el('text',{x:x0-6,y:y(t)+4,'text-anchor':'end',text:f?f(t):t},s)});
 if(title)el('text',{x:x0-6,y:y(ticks[ticks.length-1])-12,'text-anchor':'start',class:'b',text:title,dx:-(x0-8)},s)};
/* a group of buttons where one is pressed */
const seg=(host,fn)=>{host=$(host);const bs=[...host.querySelectorAll('button')];
 bs.forEach(b=>b.addEventListener('click',()=>{bs.forEach(o=>o.setAttribute('aria-pressed',o===b?'true':'false'));fn(b.dataset.v)}));
 const on=bs.find(b=>b.getAttribute('aria-pressed')==='true')||bs[0];if(on)fn(on.dataset.v)};
const path=(pts)=>pts.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+','+p[1].toFixed(1)).join('');
/* v2 helpers: filled areas, haloed labels, least squares, and a drag-to-read scrub */
const area=(s,pts,y0,cls)=>el('path',{class:cls||'area1',d:path(pts)+'L'+pts[pts.length-1][0].toFixed(1)+','+y0+'L'+pts[0][0].toFixed(1)+','+y0+'Z'},s);
const lab=(s,x,y,text,anchor,cls)=>el('text',{x:x,y:y,'text-anchor':anchor||'start',class:'halo'+(cls?' '+cls:''),text:text},s);
const ols=(xs,ys)=>{const n=xs.length,mx=xs.reduce((a,b)=>a+b,0)/n,my=ys.reduce((a,b)=>a+b,0)/n;let sxy=0,sxx=0,syy=0;for(let i=0;i<n;i++){sxy+=(xs[i]-mx)*(ys[i]-my);sxx+=(xs[i]-mx)*(xs[i]-mx);syy+=(ys[i]-my)*(ys[i]-my)}const b=sxy/sxx;return {a:my-b*mx,b:b,r:sxy/Math.sqrt(sxx*syy)}};
/* fn gets the pointer's x in viewBox units while a finger or the mouse is on the chart */
const scrub=(s,fn)=>{const vb=s.viewBox.baseVal;const at=e=>{const r=s.getBoundingClientRect();fn(vb.x+(e.clientX-r.left)/r.width*vb.width)};
 s.addEventListener('pointerdown',at);s.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'||e.buttons||e.pressure>0)at(e)});s.style.cursor='crosshair'};
const cap=(a,b,c)=>Math.max(a,Math.min(b,c));
return {$,el,svg,lin,fmt,xaxis,yaxis,seg,path,area,lab,ols,scrub,cap};
})();
