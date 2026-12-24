#!/usr/bin/env python3
"""Move the CSS and JS blocks that are byte-identical on every page into shared
files under assets/, and point each page at them.

Safe to run twice: a page already pointing at a shared file is left alone and
reported as "linked". Run from the repo root:

    python3 scripts/consolidate_shared.py            # report only
    python3 scripts/consolidate_shared.py --write    # make the change

The two big JSON data blocks that pages 6 and 7 carry identically (cmapData,
data26) are deliberately left alone: they are <script type="application/json">
read with textContent, and an external file would have to be fetched.

The 123-byte rs-early block stays inline on purpose: its whole job is to set a
class before the first paint, and a separate request in <head> is a poor trade
for 4 KB across the site.

Only blocks listed in SHARED are touched, and a block is only shared when every
page that carries it has exactly the same bytes. Each block keeps its id and its
place in the document, so the cascade and the script order do not change.
"""
import argparse, glob, hashlib, os, re, subprocess, sys, tempfile

# id -> kind.  "css" blocks become <link rel="stylesheet">, "js" blocks become
# <script src>.  Order within a page is never changed.
SHARED = {
    'eyebrows': 'css', 'a11y': 'css', 'toggle-sel': 'css', 'sec-lines': 'css',
    'polish': 'css', 'presentcss': 'css', 'tryit': 'css', 'skcss': 'css',
    'sncss': 'css', 'rs': 'css',
    'a11y-js': 'js', 'restylejs': 'js', 'presentjs': 'js',
    'rvshelf': 'js', 'pzlib': 'js',
}
# Blocks that differ from page to page but open with a long identical stretch:
# the design tokens at the top of restylecss, and the library half of the three
# motion scripts.  The identical opening goes into a shared file and the page
# keeps only its own tail.  The cut is always made at a safe boundary (CSS: the
# end of a top-level rule; JS: the end of a top-level statement), and the two
# halves are checked before anything is written.  skjs is deliberately not here:
# its engine and the page's own config sit inside one arrow IIFE, so the shared
# half cannot be cut out without rewriting the engine.
SPLIT = {
    'restylecss': ('css', 'restyle-base'),
    'growjs': ('js', 'grow-lib'),
    'stepnudge': ('js', 'stepnudge-lib'),
}
MIN_PAGE_BYTES = 4000  # below this a file is one of the 13 forwarding stubs


def css_boundary(pre):
    """Last index in pre that ends a top-level CSS rule, at a line end."""
    depth, i, n, cut = 0, 0, len(pre), 0
    while i < n:
        c = pre[i]
        if c == '/' and pre[i:i + 2] == '/*':
            j = pre.find('*/', i + 2)
            if j < 0:
                break
            i = j + 2
            if depth == 0 and pre[i:i + 1] == '\n':
                cut = i + 1
            continue
        if c == '{':
            depth += 1
        elif c == '}':
            depth -= 1
            if depth == 0 and pre[i + 1:i + 2] == '\n':
                cut = i + 2
        i += 1
    return cut


def js_cuts(pre):
    """Every index in pre that follows a line ending in ; or }, largest first."""
    cuts, last = [], ''
    for i, c in enumerate(pre):
        if c == '\n' and last in ';}':
            cuts.append(i + 1)
        if not c.isspace():
            last = c
    return list(reversed(cuts))


def js_ok(*parts):
    """True when every part parses on its own as a classic script."""
    for part in parts:
        with tempfile.NamedTemporaryFile('w', suffix='.js', delete=False,
                                         encoding='utf8') as t:
            t.write(part)
            name = t.name
        try:
            r = subprocess.run(['node', '--check', name], capture_output=True)
        finally:
            os.unlink(name)
        if r.returncode != 0:
            return False
    return True


def pages():
    return [f for f in sorted(glob.glob('*.html'))
            if os.path.getsize(f) >= MIN_PAGE_BYTES]


def inline_re(bid, tag):
    return re.compile(r'<%s id="%s"\s*>(.*?)</%s\s*>' % (tag, re.escape(bid), tag), re.S)


def linked_re(bid, tag):
    if tag == 'style':
        return re.compile(r'<link rel="stylesheet" id="%s" href="[^"]+">' % re.escape(bid))
    return re.compile(r'<script id="%s" src="[^"]+"></script>' % re.escape(bid))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--write', action='store_true')
    a = ap.parse_args()

    src = {f: open(f, encoding='utf8').read() for f in pages()}
    assets, rows, bad = {}, [], []

    for bid, kind in SHARED.items():
        tag = 'style' if kind == 'css' else 'script'
        ir, lr = inline_re(bid, tag), linked_re(bid, tag)
        bodies, inline_pages, linked_pages = {}, [], []
        for f, s in src.items():
            m = ir.search(s)
            if m:
                bodies[f] = m.group(1)
                inline_pages.append(f)
            elif lr.search(s):
                linked_pages.append(f)
        if not bodies and not linked_pages:
            bad.append('%s: found on no page' % bid)
            continue
        if bodies:
            hashes = {hashlib.sha1(b.encode()).hexdigest() for b in bodies.values()}
            if len(hashes) != 1:
                bad.append('%s: %d different versions across %d pages, not shared'
                           % (bid, len(hashes), len(bodies)))
                continue
            body = next(iter(bodies.values()))
            path = 'assets/%s/%s.%s' % ('css' if kind == 'css' else 'js', bid,
                                        'css' if kind == 'css' else 'js')
            if os.path.exists(path):
                have = open(path, encoding='utf8').read()
                if have != body:
                    bad.append('%s: %s on disk differs from the pages' % (bid, path))
                    continue
            assets[path] = body
            href = path
            repl = ('<link rel="stylesheet" id="%s" href="%s">' % (bid, href)
                    if kind == 'css' else
                    '<script id="%s" src="%s"></script>' % (bid, href))
            for f in inline_pages:
                src[f] = ir.sub(lambda _m, r=repl: r, src[f], count=1)
        rows.append((bid, kind, len(inline_pages), len(linked_pages),
                     len(next(iter(bodies.values()))) if bodies else 0))

    if bad:
        for b in bad:
            print('REFUSED  ' + b)
        return 1

    total = 0
    print('%-12s %-4s %7s %7s %9s %9s' % ('block', 'kind', 'moved', 'linked', 'bytes', 'saved'))
    for bid, kind, n, nl, size in sorted(rows, key=lambda r: -r[2] * r[4]):
        saved = size * max(n + nl - 1, 0)
        total += size * n
        print('%-12s %-4s %7d %7d %9d %9d' % (bid, kind, n, nl, size, saved))
    print('\n%d bytes come out of the pages this run.' % total)

    # ---- phase 2: shared opening of the per-page blocks
    split_assets, split_rows = {}, []
    for bid, (kind, name) in SPLIT.items():
        tag = 'style' if kind == 'css' else 'script'
        ir = inline_re(bid, tag)
        path = 'assets/%s/%s.%s' % ('css' if kind == 'css' else 'js', name,
                                    'css' if kind == 'css' else 'js')
        link = ('<link rel="stylesheet" id="%s" href="%s">' % (name, path)
                if kind == 'css' else
                '<script id="%s" src="%s"></script>' % (name, path))
        have = open(path, encoding='utf8').read() if os.path.exists(path) else None
        bodies = {}
        for f, s2 in src.items():
            if link in s2:
                continue           # already split on this page
            m = ir.search(s2)
            if m:
                bodies[f] = m.group(1)
        if not bodies:
            split_rows.append((bid, 0, 0, 0))
            continue
        if have is not None:
            base = have
            if not all(b.startswith(base) for b in bodies.values()):
                bad.append('%s: %s on disk is not the opening of every page' % (bid, path))
                continue
        else:
            pre = os.path.commonprefix(list(bodies.values()))
            if kind == 'css':
                cut = css_boundary(pre)
            else:
                cut = 0
                for c in js_cuts(pre):
                    if c < 500:
                        break
                    if js_ok(pre[:c], *[b[c:] for b in bodies.values()]):
                        cut = c
                        break
            if cut < 500:
                bad.append('%s: no safe cut found in a %d byte common opening'
                           % (bid, len(pre)))
                continue
            base = pre[:cut]
        if kind == 'css' and base.count('{') != base.count('}'):
            bad.append('%s: the shared opening has unbalanced braces' % bid)
            continue
        split_assets[path] = (base, kind)
        for f in bodies:
            tail = bodies[f][len(base):]
            repl = link + ('<style id="%s">%s</style>' % (bid, tail) if kind == 'css'
                           else '<script id="%s">%s</script>' % (bid, tail))
            src[f] = ir.sub(lambda _m, r=repl: r, src[f], count=1)
        split_rows.append((bid, len(bodies), len(base), len(base) * (len(bodies) - 1)))

    if bad:
        for b in bad:
            print('REFUSED  ' + b)
        return 1

    print('\n%-12s %7s %9s %9s' % ('split', 'pages', 'shared', 'saved'))
    for bid, n, size, saved in split_rows:
        print('%-12s %7d %9d %9d' % (bid, n, size, saved))

    if not a.write:
        print('\nReport only. Pass --write to make the change.')
        return 0

    for path, (body, kind) in split_assets.items():
        os.makedirs(os.path.dirname(path), exist_ok=True)
        open(path, 'w', encoding='utf8').write(body)
    for path, body in assets.items():
        os.makedirs(os.path.dirname(path), exist_ok=True)
        open(path, 'w', encoding='utf8').write(body)
    changed = 0
    for f in pages():
        new = src[f]
        if new != open(f, encoding='utf8').read():
            open(f, 'w', encoding='utf8').write(new)
            changed += 1
    print('%d pages rewritten, %d shared files written.'
          % (changed, len(assets) + len(split_assets)))
    return 0


if __name__ == '__main__':
    sys.exit(main())
