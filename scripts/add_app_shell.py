#!/usr/bin/env python3
"""Put the install block (manifest, icons, theme colour, service worker) in the
head of every page. Idempotent: run it again after a page is rewritten."""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
START, END = "<!-- app-shell -->", "<!-- /app-shell -->"
BLOCK = (
    START
    + '<link rel="manifest" href="site.webmanifest">'
    + '<meta name="theme-color" content="#D8DEE5" media="(prefers-color-scheme: light)">'
    + '<meta name="theme-color" content="#161B21" media="(prefers-color-scheme: dark)">'
    + '<link rel="icon" href="icons/favicon.svg" type="image/svg+xml">'
    + '<link rel="icon" href="icons/favicon-32.png" sizes="32x32" type="image/png">'
    + '<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">'
    + '<meta name="apple-mobile-web-app-capable" content="yes">'
    + '<meta name="mobile-web-app-capable" content="yes">'
    + '<meta name="apple-mobile-web-app-status-bar-style" content="default">'
    + '<meta name="apple-mobile-web-app-title" content="Methods">'
    + '<script id="appinstall" src="assets/js/app-install.js" defer></script>'
    + END
)
OLD = re.compile(re.escape(START) + ".*?" + re.escape(END), re.S)
VIEWPORT = re.compile(r'(<meta name="viewport"[^>]*>)')

def main():
    changed, skipped = [], []
    for page in sorted(ROOT.glob("*.html")):
        text = page.read_text(encoding="utf-8")
        if OLD.search(text):
            new = OLD.sub(lambda m: BLOCK, text, count=1)
            where = "replaced"
        else:
            m = VIEWPORT.search(text)
            if not m:
                skipped.append((page.name, "no viewport meta"))
                continue
            new = text[: m.end()] + "\n" + BLOCK + text[m.end() :]
            where = "added"
        if new != text:
            page.write_text(new, encoding="utf-8")
            changed.append((page.name, where))
    for name, where in changed:
        print(f"{where}: {name}")
    for name, why in skipped:
        print(f"skipped: {name} ({why})", file=sys.stderr)
    print(f"{len(changed)} pages written, {len(skipped)} skipped")

main()
