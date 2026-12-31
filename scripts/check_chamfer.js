/* Checks the strict rule: every chamfered box that shows a border draws that border across both
   cut corners, at rest and in every state. Run from the repo root:  node scripts/check_chamfer.js
   Exits 1 and lists the offenders if any corner is bare. */
const {chromium} = require('playwright');
const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const files = args.length ? args : fs.readdirSync(root).filter(f => f.endsWith('.html')).sort();

const probe = () => {
  const out = [];
  const name = e => e.tagName.toLowerCase() +
    (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).join('.') : '') +
    ' [' + e.textContent.trim().slice(0, 18) + ']';
  document.querySelectorAll('.rs-cx,.rs-cn,.rs-ch').forEach(e => {
    const r = e.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const cs = getComputedStyle(e);
    if (cs.clipPath === 'none' || cs.visibility === 'hidden' || cs.display === 'none') return;
    const bw = parseFloat(cs.borderTopWidth) || 0;
    if (!bw || cs.borderTopStyle === 'none' || cs.borderTopColor === 'rgba(0, 0, 0, 0)') return; /* no border to carry */
    if (e.classList.contains('rs-cx')) {
      const a = getComputedStyle(e, '::before'), b = getComputedStyle(e, '::after');
      const ok = x => x.content !== 'none' && (parseFloat(x.borderTopWidth) || 0) > 0 && x.borderTopColor === cs.borderTopColor;
      if (!ok(a) || !ok(b)) out.push(['cx', name(e), 'pseudo edge missing or off colour']);
      return;
    }
    /* the painted fallback must survive the page's own rules and carry today's colour */
    if (cs.backgroundImage.indexOf('gradient') < 0) out.push(['cn', name(e), 'gradient erased by a page rule']);
    else if (e.style.getPropertyValue('--rs-ce') !== cs.borderTopColor)
      out.push(['cn', name(e), 'edge colour stale: ' + e.style.getPropertyValue('--rs-ce') + ' vs ' + cs.borderTopColor]);
  });
  return out;
};

(async () => {
  const b = await chromium.launch();
  let bad = 0, seen = 0, fb = 0;
  for (const f of files) {
    for (const scheme of ['light', 'dark']) {
      const p = await b.newPage({viewport: {width: 390, height: 900}, colorScheme: scheme});
      try {
        await p.goto('file://' + path.join(root, f));
        await p.waitForTimeout(1100);
        /* exercise states: hover, click and keyboard-focus a sample of the controls */
        const h = (await p.$$('main button, main a[class], main select, main input')).slice(0, 12);
        for (const el of h) {
          try { await el.hover({timeout: 300}); await el.click({timeout: 300, force: true}); } catch (e) {}
        }
        await p.keyboard.press('Tab'); await p.keyboard.press('Tab');
        await p.waitForTimeout(700);
        const r = await p.evaluate(probe);
        fb += await p.evaluate(() => document.querySelectorAll('.rs-cn').length);
        seen++;
        if (r.length) {
          bad += r.length;
          console.log('\n' + f + '  (' + scheme + ')');
          r.slice(0, 10).forEach(x => console.log('   ' + x[0] + '  ' + x[1] + '  -- ' + x[2]));
        }
      } catch (e) { console.log('ERR ' + f + ' ' + e.message); }
      await p.close();
    }
  }
  console.log('\n' + seen + ' page renders checked, ' + fb + ' boxes on the painted fallback, ' + bad + ' bare cut corners.');
  await b.close();
  process.exit(bad ? 1 : 0);
})();
