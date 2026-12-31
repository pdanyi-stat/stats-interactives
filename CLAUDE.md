# stats-interactives

Companion site for PLS2033 (Statistical Methods, EIU), published with GitHub Pages from `main`.

- Follow **STYLE.md** for every word of copy. Its rules are strict, and the first section lists sentence forms that are banned.
- Pages are plain HTML. The CSS and JavaScript they all share sits in `assets/`, and each page keeps the blocks that are its own. `scripts/consolidate_shared.py` made the split and reports what is shared; run it after writing a new page. Datasets students can download live in `data/`.
- A cut corner always carries the box's own outline, and nothing may take it away, not a click, a tap, a hover, a keyboard focus, a pressed state or a disabled one. The rule lives in `.rs-cx` in `assets/css/restyle-base.css`, which draws each cut edge out of the box's own border, so the edge follows whatever the border is doing at that moment. Never paint a cut edge by hand in a page, and never give a chamfered control a `background` shorthand that could wipe the fallback out from under it. Run `node scripts/check_chamfer.js` after any change to a chamfered box, and it has to report no bare cut corners.
- Push straight to `main`. Pages redeploys in a minute or two.
- Test at 390 px wide in light and dark mode before pushing.
