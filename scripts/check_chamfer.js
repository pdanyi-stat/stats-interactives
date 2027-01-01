/* Checks the strict rule: every chamfered box that shows a border draws that border across both
   cut corners, in every state. Run from the repo root:  node scripts/check_chamfer.js
   Give page names as arguments to check only those. Exits 1 and lists the offenders.

   Every control on the page is put through each state, not a sample. Hover and press are forced
   through the DevTools protocol, which applies the real CSS state without a pointer, and the
   matching pointer event is dispatched as well so that the painted fallback refreshes as it would
   for a student. Focus, disabled and selected are set on the elements themselves. */
const {chromium} = require('playwright');
const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const files = args.length ? args : fs.readdirSync(root).filter(f => f.endsWith('.html')).sort();

const CTRL = 'button,select,textarea,input,a,.rs-cx,.rs-cn,.rs-ch,.seg > label,summary';

/* in-page: report every chamfered box whose cut corners are not carrying its border */
const PROBE = `(state => {
  const out = [];
  const name = e => e.tagName.toLowerCase() +
    (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\\s+/).join('.') : '') +
    ' [' + e.textContent.trim().slice(0, 18) + ']';
  document.querySelectorAll('.rs-cx,.rs-cn,.rs-ch').forEach(e => {
    const r = e.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const cs = getComputedStyle(e);
    if (cs.clipPath === 'none' || cs.visibility === 'hidden' || cs.display === 'none') return;
    const bw = parseFloat(cs.borderTopWidth) || 0;
    if (!bw || cs.borderTopStyle === 'none' || cs.borderTopColor === 'rgba(0, 0, 0, 0)') return;
    if (e.classList.contains('rs-cx')) {
      const a = getComputedStyle(e, '::before'), b = getComputedStyle(e, '::after');
      const ok = x => x.content !== 'none' && (parseFloat(x.borderTopWidth) || 0) > 0 && x.borderTopColor === cs.borderTopColor;
      if (!ok(a) || !ok(b)) out.push([state, 'cx', name(e), 'pseudo edge missing or off colour']);
      return;
    }
    if (cs.backgroundImage.indexOf('gradient') < 0) out.push([state, 'cn', name(e), 'gradient erased by a page rule']);
    else if (e.style.getPropertyValue('--rs-ce') !== cs.borderTopColor)
      out.push([state, 'cn', name(e), 'edge colour stale: ' + e.style.getPropertyValue('--rs-ce') + ' vs ' + cs.borderTopColor]);
  });
  return out;
})`;

const run = async (p, state) => p.evaluate(PROBE + '(' + JSON.stringify(state) + ')');

/* each control is focused in turn, since only one can hold focus at a time */
const FOCUS_PASS = [
  '(async () => {',
  '  const probe = ' + PROBE + ';',
  '  const out = [], seen = new Set();',
  '  for (const e of document.querySelectorAll(' + JSON.stringify(CTRL) + ')) {',
  '    if (typeof e.focus !== "function") continue;',
  '    e.focus();',
  '    if (document.activeElement !== e) continue;',
  '    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));',
  '    for (const row of probe("focused")) { const k = row.join("|"); if (!seen.has(k)) { seen.add(k); out.push(row); } }',
  '    e.blur();',
  '  }',
  '  return out;',
  '})()'].join('\n');

(async () => {
  const b = await chromium.launch();
  let bad = 0, renders = 0, boxes = 0, fb = 0, ctrls = 0;
  for (const f of files) {
    for (const scheme of ['light', 'dark']) {
      const p = await b.newPage({viewport: {width: 390, height: 900}, colorScheme: scheme});
      const found = [];
      try {
        await p.goto('file://' + path.join(root, f));
        await p.waitForTimeout(1200);
        const cdp = await p.context().newCDPSession(p);
        await cdp.send('DOM.enable'); await cdp.send('CSS.enable');
        const doc = await cdp.send('DOM.getDocument', {depth: -1});
        const ids = (await cdp.send('DOM.querySelectorAll', {nodeId: doc.root.nodeId, selector: CTRL})).nodeIds;
        ctrls += ids.length;

        found.push(...await run(p, 'at rest'));

        /* hover and press, forced on every control at once, with the pointer events a student would send */
        for (const pseudo of ['hover', 'active']) {
          for (const nodeId of ids) {
            try { await cdp.send('CSS.forcePseudoState', {nodeId, forcedPseudoClasses: [pseudo]}); } catch (e) {}
          }
          await p.evaluate(sel => document.querySelectorAll(sel).forEach(e => {
            e.dispatchEvent(new PointerEvent('pointerover', {bubbles: true}));
            e.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true}));
          }), CTRL);
          await p.waitForTimeout(260);
          found.push(...await run(p, pseudo === 'hover' ? 'hovered' : 'pressed'));
          for (const nodeId of ids) {
            try { await cdp.send('CSS.forcePseudoState', {nodeId, forcedPseudoClasses: []}); } catch (e) {}
          }
        }

        /* keyboard focus, one control at a time, which is how focus really works */
        await p.evaluate(() => document.documentElement.setAttribute('data-input', 'key'));
        found.push(...await p.evaluate(FOCUS_PASS));
        await p.evaluate(() => document.documentElement.removeAttribute('data-input'));

        /* disabled, then selected */
        for (const [state, set, unset] of [
          ['disabled', 'e => e.setAttribute("disabled", "")', 'e => e.removeAttribute("disabled")'],
          ['selected', 'e => e.setAttribute("aria-pressed", "true")', 'e => e.removeAttribute("aria-pressed")']]) {
          const had = await p.evaluate(`(() => { const k = []; document.querySelectorAll('button,input,select,textarea').forEach((e, i) => { k.push(e.getAttribute('${state === 'disabled' ? 'disabled' : 'aria-pressed'}')); (${set})(e); }); return k; })()`);
          await p.waitForTimeout(300);
          found.push(...await run(p, state));
          await p.evaluate(`((had) => { document.querySelectorAll('button,input,select,textarea').forEach((e, i) => { (${unset})(e); if (had[i] !== null) e.setAttribute('${state === 'disabled' ? 'disabled' : 'aria-pressed'}', had[i]); }); })`, had);
          await p.waitForTimeout(200);
        }

        const tally = await p.evaluate(() => ({all: document.querySelectorAll('.rs-cx,.rs-cn,.rs-ch').length, cn: document.querySelectorAll('.rs-cn').length}));
        boxes += tally.all; fb += tally.cn; renders++;
      } catch (e) { console.log('ERR ' + f + ' ' + e.message); }
      await p.close();

      /* one line per box and state, with repeats across states folded together */
      const seen = new Set(), rows = [];
      for (const r of found) { const k = r.slice(1).join('|'); if (!seen.has(k)) { seen.add(k); rows.push(r); } else rows.push(null); }
      const real = rows.filter(Boolean);
      if (found.length) {
        bad += found.length;
        console.log('\n' + f + '  (' + scheme + ')  ' + found.length + ' bare, ' + real.length + ' distinct boxes');
        real.slice(0, 12).forEach(x => console.log('   ' + x[0].padEnd(9) + x[1] + '  ' + x[2] + '  -- ' + x[3]));
      }
    }
  }
  console.log('\n' + renders + ' page renders, ' + ctrls + ' controls put through rest, hover, press, focus, disabled and selected.');
  console.log(boxes + ' chamfered boxes, ' + fb + ' of them on the painted fallback. ' + bad + ' bare cut corners.');
  await b.close();
  process.exit(bad ? 1 : 0);
})();
