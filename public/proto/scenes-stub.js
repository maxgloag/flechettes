// Plain placeholder scenes (double, triple, expr), played when a pack has none of its own: the running total climbs at each strike next to the segment,
// holds, and fades; an expression is a plate with its name and its gloss. Sober on purpose: no direction's style, only the contract of kit.js.
(() => {
const FONT = '"Saira Condensed","Arial Narrow",sans-serif';
const WIDTH = [0, .16, .33, .66, .96];   // share of the screen width taken by the total, by force level
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const INK = '#0b0d10', PAPER = '#f6f7f9';

// A column of plates, centred on (0, 0) of its layer until placed; plates are filled by `tag`, sized by `fit`
const column = root => {
  const el = document.createElement('div');
  el.style.cssText = 'position:absolute;left:0;top:0;display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-50%);opacity:0';
  root.appendChild(el); return el;
};
const tag = (parent, css) => {
  const el = document.createElement('div');
  el.style.cssText = `font:800 100px/1 ${FONT};text-transform:uppercase;white-space:nowrap;text-align:center;padding:.08em .2em .02em;${css}`;
  parent.appendChild(el); return el;
};
// Font size such that `widest` is `w` px wide and at most `cap` px high; the plate keeps that width whatever it shows
function fit(el, widest, w, cap) {
  const was = el.textContent; el.textContent = widest; el.style.fontSize = '100px'; el.style.minWidth = '';
  el.style.fontSize = 100 * Math.min(w / el.offsetWidth, cap / el.offsetHeight) + 'px'; el.style.minWidth = el.offsetWidth + 'px'; el.textContent = was;
}
// Next to the segment, towards the board centre (small totals), or in the half of the board away from the segment (large ones); kept inside the board
function place(cx, box, big) {
  const p = cx.toScreen(cx.x, cx.y), c = cx.toScreen(0, 0), a = cx.toScreen(-215, -215), b = cx.toScreen(215, 215), w = box.offsetWidth, h = box.offsetHeight;
  let x = p.x, y = p.y;
  if (big) { x = c.x; y = c.y + (p.y < c.y ? 1 : -1) * (b.y - a.y) * .26; }
  else { const dx = c.x - p.x, dy = c.y - p.y, l = Math.hypot(dx, dy), off = h / 2 + 34 * cx.unit; x += (l > 1 ? dx / l : 0) * off; y += (l > 1 ? dy / l : -1) * off; }
  box.style.left = clamp(x, w / 2 + 6, cx.W - w / 2 - 6) + 'px'; box.style.top = clamp(y, a.y + h / 2, Math.max(a.y + h / 2, b.y - h / 2)) + 'px';
}
const pop = (cx, el) => { if (!cx.rm) cx.anim(el, [{transform: 'scale(1.12)'}, {transform: 'scale(1)'}], {duration: 150, easing: 'cubic-bezier(.2,1.4,.4,1)'}); };
const fadeOut = (cx, box, len, ms) => cx.at(len - ms, () => cx.anim(box, [{opacity: 1}, {opacity: 0}], {duration: ms, fill: 'forwards'}));

// double and triple: 20, 40 (, 60) at each strike, held, gone; the one line (cx.line), if any, under the last strike
function strikes(cx) {
  const L = cx.force.level, P = cx.pal(cx.who), len = Kit.DUR[L], box = column(cx.layer({z: 21})), tot = cx.total;
  const num = tag(box, `background:${P.c};color:${P.i}`);
  fit(num, String(tot.at(-1)), WIDTH[L] * cx.W, cx.H * .34); num.textContent = tot[0];
  const gap = parseFloat(num.style.fontSize) * .08;
  let ln = null;
  if (cx.line) {
    ln = tag(box, `background:${INK};color:${PAPER};margin-top:${gap}px;opacity:0`); ln.textContent = cx.line;
    fit(ln, cx.line, clamp(num.offsetWidth * 1.1, cx.W * .4, cx.W * .9), num.offsetHeight * .5);
  }
  place(cx, box, L >= 3);
  const ts = cx.strike(tot.length, L);
  tot.forEach((v, k) => cx.at(ts[k], () => { num.textContent = v; box.style.opacity = 1; pop(cx, num); if (ln && k === tot.length - 1) ln.style.opacity = 1; }));
  fadeOut(cx, box, len, L === 1 ? 180 : 250);
  cx.done(len);
}

// expr: the name in the player's colour, its gloss under it
function expr(cx) {
  const P = cx.pal(cx.who), len = Kit.DUR.expr, {name, sub, level} = cx.expr, box = column(cx.layer({z: 21}));
  const t = tag(box, `background:${P.c};color:${P.i}`); t.textContent = name; fit(t, name, cx.W * (level >= 3 ? .92 : .76), cx.H * .12);
  const s = tag(box, `background:${INK};color:${PAPER};margin-top:${parseFloat(t.style.fontSize) * .08}px`); s.textContent = sub;
  fit(s, sub, Math.min(cx.W * .88, t.offsetWidth * 1.2), t.offsetHeight * .42);
  place(cx, box, true);
  cx.strike(2, level);
  cx.at(0, () => { box.style.opacity = 1; pop(cx, t); });
  fadeOut(cx, box, len, 220);
  cx.done(len);
}

PACKS.stub = {name: 'Témoin', double: strikes, triple: strikes, expr};
})();
