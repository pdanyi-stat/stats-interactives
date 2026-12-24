/* Presentation mode: the same page, one projector-sized slide at a time.
   Injected into every module page by scripts/present.py. */
(function () {
  const SKIP = 'nav.pager, footer.src, details.srcd, details.instr, script, style, noscript, template';
  const main = document.querySelector('main');
  if (!main) return;
  let slides = [], cur = 0, on = false, bar, btn, head, partSecs = [], dropped = false;

  const kids = el => [...el.children].filter(c => !c.matches(SKIP) && !c.hidden && getComputedStyle(c).display !== 'none');
  const HEAD = 30;
  const headH = () => (head && head.classList.contains('on') ? HEAD : 0);
  const avail = () => window.innerHeight - (bar ? bar.offsetHeight : 56) - 28;

  function unhideAll() {
    document.querySelectorAll('.pv-hide').forEach(e => e.classList.remove('pv-hide'));
    main.style.zoom = '';
    main.style.removeProperty('--pv-mt');
  }
  const unit = (el, parent, h) => ({el, parent, h, part:el.classList.contains('part'), brk:el.matches('[data-pv="break"]'),
    glue:!el.classList.contains('part') && (el.matches('[data-pv="prev"], .btnrow, .controls-row') || h < 64),
    lead:!el.matches('[data-pv="prev"], .btnrow, .controls-row, .part') && h >= 64 && (el.matches('.controls, [data-pv="next"]') || (h < 170 && !!el.querySelector('button, input, select') && !el.querySelector('svg, canvas, table')))});
  function build() {
    unhideAll();
    const H = avail(), units = [];
    const collect = (el, depth) => {
      const h = el.getBoundingClientRect().height;
      if (h <= 1) return;
      const parts = el.matches('section, div, figure, form, fieldset, ul, ol, article') ? kids(el).filter(c => c.getBoundingClientRect().height > 1) : [];
      if (h > H * 1.15 && parts.length === 1 && depth < 6) collect(parts[0], depth);
      else if (h > H * 1.15 && parts.length > 1 && depth < 5) parts.forEach(c => collect(c, depth + 1));
      else units.push(unit(el, null, h + (depth ? 12 : 16)));
    };
    kids(main).forEach(el => collect(el, 0));
    slides = [];
    let s = null, used = 0, sticky = null;
    units.forEach(u => {
      if (u.part) sticky = null;
      const led = s && s.units[s.units.length - 1].lead;
      if (!s || u.part || u.brk || (!u.glue && !led && used + u.h > H)) {
        s = {units:[], sticky:u.lead ? null : sticky}; slides.push(s); used = s.sticky ? s.sticky.h : 0;
      }
      s.units.push(u); used += u.h;
      if (u.lead) sticky = u;
    });
    // A slide too thin to be worth a click joins its neighbour, so nobody
    // meets a screen holding one stray caption.
    const tall = sl => sl.units.reduce((a, u) => a + u.h, 0) + (sl.sticky ? sl.sticky.h : 0);
    const board = sl => sl.units.some(u => u.el.matches('svg, canvas, table') || u.el.querySelector('svg, canvas, table'));
    for (let k = slides.length - 1; k > 0; k--) {
      const sl = slides[k];
      if (sl.units.some(u => u.part || u.brk) || board(sl) || tall(sl) > H * 0.3) continue;
      const back = slides[k - 1], fwd = slides[k + 1];
      if (tall(back) + tall(sl) <= H) { back.units.push(...sl.units); slides.splice(k, 1); }
      else if (fwd && !fwd.units[0].part && !fwd.units[0].brk && tall(fwd) + tall(sl) <= H) { fwd.units.unshift(...sl.units); slides.splice(k, 1); }
    }
  }
  function fit() {
    if (!on) return;
    main.style.zoom = 1;
    main.style.removeProperty('--pv-mt');
    const H = avail(), r = main.getBoundingClientRect();
    const zh = H / Math.max(r.height, 1), zw = (window.innerWidth * 0.97) / Math.max(r.width, 1);
    const z = Math.max(0.62, Math.min(1.8, zh, zw));
    main.style.zoom = z.toFixed(3);
    main.classList.toggle('pv-scroll', r.height * z > H + 2);
    // Where a slide still will not fit, the controls panel carried over from
    // the slide before gives way, so the board itself keeps its size.
    const sk = slides[cur] && slides[cur].sticky;
    if (!dropped && sk && r.height * z > H + 2) { dropped = true; sk.el.classList.add('pv-hide'); fit(); return; }
    // The running head only appears where the slide leaves room for it, so it
    // never costs the board any size.
    head && head.classList.toggle('on', !!head.dataset.want && H - r.height * z >= HEAD * 2 + 10);
    const top = headH();
    // Short slides sit in the middle of the screen rather than up in one corner.
    main.style.setProperty('--pv-mt', ((top + Math.max(0, (H - top - r.height * z) / 2)) / z).toFixed(1) + 'px');
  }
  function show(i) {
    cur = Math.max(0, Math.min(slides.length - 1, i));
    dropped = false;
    unhideAll();
    const s = slides[cur], us = s.sticky ? [s.sticky].concat(s.units) : s.units;
    const keep = new Set(), inside = new Set(us.map(u => u.el)), hosts = new Set([main]);
    us.forEach(u => { let e = u.el; keep.add(e); while (e.parentElement && e.parentElement !== main) { e = e.parentElement; keep.add(e); hosts.add(e); } });
    hosts.forEach(par => [...par.children].forEach(c => { if (!keep.has(c) && !c.matches('script, style')) c.classList.add('pv-hide'); }));
    if (head) {
      const first = us[0].el, p = partSecs.filter(q => q.el === first || q.el.contains(first) || (q.el.compareDocumentPosition(first) & 4)).pop();
      const shown = p && (keep.has(p.title) || [...keep].some(e => e.contains(p.title)));
      head.dataset.want = p && !shown ? '1' : '';
      if (p && !shown) { head.querySelector('.pv-kick').textContent = p.kick; head.querySelector('.pv-title').textContent = p.title.textContent; }
    }
    bar.querySelector('.pv-n').textContent = `${cur + 1} / ${slides.length}`;
    bar.querySelector('.pv-prev').disabled = cur === 0;
    bar.querySelector('.pv-next').disabled = cur === slides.length - 1;
    window.scrollTo(0, 0);
    fit();
    window.dispatchEvent(new Event('resize'));
    setTimeout(fit, 60);
    setTimeout(fit, 400);
  }
  function enter(at) {
    on = true;
    document.documentElement.classList.add('presenting');
    partSecs = [...main.querySelectorAll('section.part')].map(el => {
      const t = el.querySelector('h1, h2, h3'), k = el.querySelector('.kick');
      return t ? {el, title:t, kick:k ? k.textContent.trim() : ''} : null;
    }).filter(Boolean);
    build();
    let i = 0;
    if (at !== undefined) i = at;
    else { const y = window.scrollY; slides.forEach((s, k) => { const top = (s.units[0].el).getBoundingClientRect().top + y; if (top <= y + 80) i = k; }); }
    if (location.hash !== '#present') history.replaceState(null, '', '#present');
    show(i);
    bar.querySelector('.pv-next').focus();
  }
  function exit() {
    const target = slides[cur] && slides[cur].units[0].el;
    on = false;
    unhideAll();
    main.classList.remove('pv-scroll');
    head && head.classList.remove('on');
    document.documentElement.classList.remove('presenting');
    if (location.hash === '#present') history.replaceState(null, '', location.pathname + location.search);
    window.dispatchEvent(new Event('resize'));
    if (target) setTimeout(() => target.scrollIntoView({block:'start'}), 30);
    btn && btn.focus();
  }

  head = document.createElement('div');
  head.className = 'pv-head';
  head.innerHTML = '<span class="pv-kick"></span><span class="pv-title"></span>';
  head.setAttribute('aria-hidden', 'true');
  document.body.appendChild(head);

  function full() {
    const d = document;
    if (d.fullscreenElement) d.exitFullscreen && d.exitFullscreen();
    else d.documentElement.requestFullscreen && d.documentElement.requestFullscreen().catch(() => {});
  }

  bar = document.createElement('div');
  bar.className = 'pv-bar';
  bar.innerHTML = `<button class="pv-prev" aria-label="Previous slide">←</button><span class="pv-n" aria-live="polite"></span><button class="pv-next" aria-label="Next slide">→</button><button class="pv-full" aria-label="Fill the screen" title="Fill the screen (F)">⛶</button><button class="pv-exit">Exit</button>`;
  document.body.appendChild(bar);
  bar.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.classList.contains('pv-prev')) show(cur - 1);
    else if (b.classList.contains('pv-next')) show(cur + 1);
    else if (b.classList.contains('pv-full')) full();
    else if (b.classList.contains('pv-exit')) exit();
  });

  const lab = window.PV_LAB || '';
  const foot = main.querySelector('footer.src') || main.querySelector('nav.pager');
  if (foot) {
    const d = document.createElement('details');
    d.className = 'instr' + (lab ? ' has-lab' : '');
    d.innerHTML = '<summary>For instructors</summary><div class="instr-body">' +
      '<div class="instr-item"><button type="button" class="pv-open">Present</button><p>Show this page as slides for the classroom. The arrow keys move between slides, F fills the screen, and Esc closes it.</p></div>' +
      (lab ? '<div class="instr-item"><a class="instr-pdf" href="' + lab + '">Get a PDF to print</a><p>A companion lab that follows this page part by part, with blanks for what you see on the page and for the paper work.</p></div>' : '') +
      '</div>';
    foot.parentNode.insertBefore(d, foot);
    btn = d.querySelector('.pv-open');
    btn.addEventListener('click', () => enter());
  }

  const tn = document.querySelector('nav.topnav');
  if (tn) {
    const tb = document.createElement('button');
    tb.type = 'button'; tb.className = 'pv-top'; tb.textContent = 'Present';
    tb.setAttribute('aria-label', 'Present this page as slides');
    tb.addEventListener('click', () => { btn = btn || tb; enter(); });
    tn.appendChild(tb);
  }

  document.addEventListener('keydown', e => {
    if (!on) return;
    const t = e.target, tag = t.tagName;
    const typing = tag === 'TEXTAREA' || tag === 'SELECT' || (tag === 'INPUT' && !['button','checkbox','radio','submit'].includes(t.type));
    if (e.key === 'Escape') { if (!document.fullscreenElement) { e.preventDefault(); exit(); } return; }
    if (typing) return;
    if (e.key === 'f' || e.key === 'F') { e.preventDefault(); full(); return; }
    const fwd = e.key === 'PageDown' || e.key === 'ArrowRight' || (e.key === ' ' && tag !== 'BUTTON');
    const back = e.key === 'PageUp' || e.key === 'ArrowLeft';
    if (fwd) { e.preventDefault(); show(cur + 1); }
    else if (back) { e.preventDefault(); show(cur - 1); }
    else if (e.key === 'Home') { e.preventDefault(); show(0); }
    else if (e.key === 'End') { e.preventDefault(); show(slides.length - 1); }
  });
  // Boards that draw themselves after the slide appears, or grow as the class
  // clicks, are re-fitted rather than left spilling off the screen.
  if (window.ResizeObserver) {
    let quiet = 0, rot;
    new ResizeObserver(() => {
      if (!on || Date.now() < quiet) return;
      clearTimeout(rot);
      rot = setTimeout(() => { quiet = Date.now() + 300; fit(); }, 160);
    }).observe(main);
  }
  document.addEventListener('fullscreenchange', () => { if (on) setTimeout(() => { const k = cur; build(); show(Math.min(k, slides.length - 1)); }, 120); });
  let rt;
  window.addEventListener('resize', e => { if (!on || !e.isTrusted) return; clearTimeout(rt); rt = setTimeout(() => { const k = cur; build(); show(Math.min(k, slides.length - 1)); }, 200); });
  main.addEventListener('click', e => {
    if (!on) return;
    const t = e.target;
    setTimeout(() => {
      main.style.zoom = 1;
      if (main.getBoundingClientRect().height > avail() * 1.3) {
        build();
        const k = slides.findIndex(sl => sl.units.some(u => u.el.contains(t)));
        show(k >= 0 ? k : cur);
      } else fit();
    }, 120);
  });
  main.addEventListener('input', () => { if (on) setTimeout(fit, 80); });
  if (location.hash === '#present') window.addEventListener('load', () => setTimeout(() => enter(0), 300));
})();
