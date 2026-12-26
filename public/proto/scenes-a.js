// Pack A "Cible": the board itself is the actor. It is made of heavy pieces (20 wedges of 4 pieces, a rim) that fold, fall,
// lift and come back; nothing is laid on top of it as a banner. Summits (180, win) redraw the whole board on a canvas,
// at the exact place and scale of the real one, so that the hand-over is invisible (the real board is hidden meanwhile).
// Sounds stay short (400 ms at most): no crowd, no heartbeat.
(() => {
const ORDER = [20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
const R = {bull:9, obull:21, tIn:96, tOut:114, dIn:150, dOut:170, num:203, rim:212};
const RINGS = [[R.obull, R.tIn], [R.tIn, R.tOut], [R.tOut, R.dIn], [R.dIn, R.dOut]];   // single, triple, single, double
const RAD = Math.PI / 180, TAU = Math.PI * 2;
const INK = '#0b0d10', PAPER = '#f6f7f9', STAGE = '#0c1016', BACK = '#0f0f10', WIRE = '#c7cad0';
const FONT = '"Saira Condensed","Arial Narrow",sans-serif';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const prog = (t, a, b) => clamp((t - a) / (b - a));
const eOut = p => 1 - (1 - p) ** 3, eOut5 = p => 1 - (1 - p) ** 5, eIn = p => p ** 3;
const eIO = p => p < .5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2;
const eBack = p => 1 + 2.4 * (p - 1) ** 3 + 1.4 * (p - 1) ** 2;
const hex = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
const toHex = v => '#' + v.map(c => clamp(Math.round(c), 0, 255).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => { const x = hex(a), y = hex(b); return toHex(x.map((v, i) => lerp(v, y[i], t))); };
const darker = (c, t) => mix(c, '#000000', t);
const pt = (r, a) => `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
const sector = (r1, r2, a0, a1) => `M${pt(r1, a0)}L${pt(r2, a0)}A${r2} ${r2} 0 0 1 ${pt(r2, a1)}L${pt(r1, a1)}A${r1} ${r1} 0 0 0 ${pt(r1, a0)}Z`;
const wedgeAngle = i => (i * 18 - 90) * RAD;

// The board as paths, built once. Board units, centre at 0,0, y down; quarter i is centred on i*18-90 degrees.
let BOARD = null;
const board = () => BOARD ??= (() => {
  const q = ORDER.map((n, i) => {
    const a0 = wedgeAngle(i) - 9 * RAD, a1 = wedgeAngle(i) + 9 * RAD, am = wedgeAngle(i), dark = i % 2 === 0;
    const single = dark ? '#16171a' : '#e6dcc0', ring = dark ? '#d0262f' : '#14894e';
    const wire = new Path2D([R.obull, R.tIn, R.tOut, R.dIn, R.dOut].map(r => `M${pt(r, a0)}A${r} ${r} 0 0 1 ${pt(r, a1)}`).join('') + [a0, a1].map(a => `M${pt(R.obull, a)}L${pt(R.dOut, a)}`).join(''));
    const rt = (R.dOut + R.num) / 2 + 2;
    return {i, n, a0, a1, am, single, ring,
      pieces: RINGS.map(([r1, r2], k) => ({k, r1, r2, fill: k % 2 ? ring : single, path: new Path2D(sector(r1, r2, a0, a1))})),
      plate: new Path2D(sector(R.dOut, R.num, a0, a1)), whole: new Path2D(sector(R.obull, R.num, a0, a1)), body: new Path2D(sector(R.obull, R.dOut, a0, a1)),
      wire, lx: rt * Math.cos(am), ly: rt * Math.sin(am)};
  });
  const hubWire = new Path2D(); [R.bull, R.obull].forEach(r => { hubWire.moveTo(r, 0); hubWire.arc(0, 0, r, 0, TAU); });
  const disc = r => { const p = new Path2D(); p.arc(0, 0, r, 0, TAU); return p; };
  return {q, hubWire, rimPath: disc(R.rim), backPath: disc(R.num), obull: disc(R.obull), bull: disc(R.bull)};
})();

// Which piece a dart sits in, from its position: {i, k} (k 0..3 rings, 4 = number plate), or {hub:1|2}, or {out:true}
const pieceOf = (x, y) => {
  const r = Math.hypot(x, y);
  if (r < R.bull) return {hub: 2}; if (r < R.obull) return {hub: 1}; if (r >= R.dOut) return {out: true};
  const i = (Math.round((Math.atan2(y, x) / RAD + 90) / 18) % 20 + 20) % 20;
  return {i, k: r < R.tIn ? 0 : r < R.tOut ? 1 : r < R.dIn ? 2 : 3};
};

// ---------- drawing, in board units (the caller sets the transform) ----------
const drawBack = (g, rimCol, a = 1) => {
  if (a <= 0) return; g.save(); g.globalAlpha *= a;
  g.fillStyle = '#111'; g.strokeStyle = rimCol; g.lineWidth = 4; g.fill(board().rimPath); g.stroke(board().rimPath);
  g.fillStyle = BACK; g.fill(board().backPath); g.restore();
};
const drawHub = (g, a = 1) => {
  if (a <= 0) return; const b = board(); g.save(); g.globalAlpha *= a;
  g.fillStyle = '#14894e'; g.fill(b.obull); g.fillStyle = '#d0262f'; g.fill(b.bull);
  g.strokeStyle = WIRE; g.lineWidth = 1.1; g.globalAlpha *= .85; g.stroke(b.hubWire); g.restore();
};
// One quarter: 4 pieces, its plate, wires, number. o: shade (0..1 black over it), light (0..1 lit edge: {a, alpha}), label (bool)
const drawQ = (g, q, o = {}) => {
  g.save();
  q.pieces.forEach(p => { g.fillStyle = p.fill; g.fill(p.path); });
  g.fillStyle = BACK; g.fill(q.plate);
  g.save(); g.strokeStyle = WIRE; g.lineWidth = 1.1; g.globalAlpha = .85; g.stroke(q.wire); g.restore();
  if (o.label !== false) { g.font = `800 25px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#f3efe2'; g.fillText(q.n, q.lx, q.ly); }
  if (o.shade > .005) { g.fillStyle = `rgba(0,0,0,${o.shade})`; g.fill(q.whole); }
  if (o.light > .005) {
    g.strokeStyle = `rgba(246,247,249,${o.light})`; g.lineWidth = 3.2; g.lineCap = 'butt'; g.beginPath();
    g.moveTo(R.obull * Math.cos(o.edge), R.obull * Math.sin(o.edge)); g.lineTo(R.num * Math.cos(o.edge), R.num * Math.sin(o.edge)); g.stroke();
  }
  g.restore();
};
// A solid look for a wedge: stacked copies pushed down-right (light comes from the top left)
const slab = (g, path, depth, col) => {
  if (depth < .05) return; const n = Math.max(2, Math.ceil(depth * 1.6));
  g.save(); g.fillStyle = col;
  for (let j = n; j >= 1; j--) { g.save(); g.translate(.58 * depth * j / n, .82 * depth * j / n); g.fill(path); g.restore(); }
  g.restore();
};
// A dart planted at x,y (board units). o: rot (rad), s scale, a alpha
const drawDart = (g, x, y, col, o = {}) => {
  g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot); if (o.s && o.s !== 1) g.scale(o.s, o.s); g.globalAlpha *= o.a ?? 1;
  g.save(); g.rotate(-50 * RAD); g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(2, 3, 9, 3, 0, 0, TAU); g.fill(); g.restore();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 2.2, 0, TAU); g.fill();
  const line = (d, c, w, cap = 'butt') => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = cap; g.stroke(new Path2D(d)); };
  line('M0 0L9 -13', '#eee', 1.5); line('M9 -13L21 -30', '#a3a9ae', 5.5, 'round'); line('M12 -17.5L14 -20.5M16 -23L18 -26', '#555', 5.5);
  line('M21 -30L29 -41', '#222', 2.2);
  g.fillStyle = col; g.strokeStyle = '#000'; g.lineWidth = 1; g.lineJoin = 'round';
  const fl = new Path2D('M27 -38L48 -43L35 -50ZM27 -38L29 -61L35 -50Z'); g.fill(fl); g.stroke(fl);
  g.restore();
};
// Text with an ink outline and a hard ink shadow; (x,y) = centre of the capitals (Saira capitals are 0.7 em high)
const CAP = .7;
const txt = (g, s, x, y, size, o = {}) => {
  g.save(); g.globalAlpha *= o.a ?? 1; g.translate(x, y); if (o.rot) g.rotate(o.rot); if (o.sc && o.sc !== 1) g.scale(o.sc, o.sc);
  g.font = `${o.w ?? 800} ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'miter'; g.miterLimit = 2;
  const by = size * CAP / 2;
  if (o.shadow) { g.fillStyle = o.shadow; g.fillText(s, size * .035, by + size * .045); }
  if (o.stroke) { g.lineWidth = size * (o.sw ?? .07); g.strokeStyle = o.stroke; g.strokeText(s, 0, by); }
  g.fillStyle = o.fill ?? PAPER; g.fillText(s, 0, by); g.restore();
};
const tw = (g, s, size = 100, w = 800) => { g.font = `${w} ${size}px ${FONT}`; return g.measureText(s).width; };
// Largest font size for which s fits in maxW, never above maxS
const fit = (g, s, maxW, maxS) => Math.min(maxS, maxW / tw(g, s, 100) * 100);
// Same, counting the outline of width sw*size around the text
const fitInk = (g, s, maxW, maxS, sw = .09) => Math.min(maxS, maxW / (tw(g, s, 100) / 100 + sw));

// What the real board does when the dart lands (runFx): a small shake and a wobble of the last dart, 350 / 420 ms
const shake = (t, on) => {
  if (!on || t >= 350) return {x: 0, y: 0, r: 0};
  const p = t / 350, kf = [[0, 0, 0], [3, -3, .6], [-2, 1, -.4], [0, 0, 0]], s = p * 3, i = Math.min(2, s | 0), f = s - i;
  return {x: lerp(kf[i][0], kf[i + 1][0], f), y: lerp(kf[i][1], kf[i + 1][1], f), r: lerp(kf[i][2], kf[i + 1][2], f) * RAD};
};
const wobble = (t, on) => {
  if (!on || t >= 420) return 0; const s = t / 420 * 3, i = Math.min(2, s | 0), f = s - i, kf = [0, -5, 3, 0];
  return lerp(kf[i], kf[i + 1], f) * RAD;
};

// A darts position for scenes entered with the pad (no coordinates): three darts in the triple 20 (or the centre of a segment)
const triple20 = () => [-4, 0, 4].map(d => ({x: 105 * Math.cos((-90 + d) * RAD), y: 105 * Math.sin((-90 + d) * RAD)}));

// Where the board is on screen. Entered with the pad, the board is hidden: the scene then draws its own, centred, and fades it in.
const placement = cx => {
  const vis = cx.svg.getBoundingClientRect().width > 0;
  return {vis, c0: vis ? cx.toScreen(0, 0) : {x: cx.W / 2, y: cx.H * .42}, u: vis ? cx.unit : Math.min(cx.W, cx.H * .8) * .86 / 430};
};
// ---------- 180 ----------
// Height of the prototype bar pinned at the bottom of the page (the real app has none): layouts keep clear of it
const barH = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--pbh')) || 0;
// W x H = the visible area. Portrait: the wedge on top, the big number over its tip, the name band under. Landscape: wedge left, number and name right.
const layout180 = (W, H) => {
  if (W > H * 1.15) {
    const qs = H * .82 / 182;
    return {land: true, qs, qx: W * .19, qy: H * .5, tx: W * .64, ty: H * .34, tw: W * .6, tmaxH: H * .46, subY: H * .635, subH: H * .075, bandY: H * .85, bandH: H * .22, bandX0: W * .36, nx: W * .68, nw: W * .58};
  }
  const qs = Math.min(H * .56 / 182, W * .6 / 53);
  return {land: false, qs, qx: W / 2, qy: H * .06 + 91 * qs, tx: W / 2, ty: H * .61, tw: W * .94, tmaxH: H * .27, subY: H * .79, subH: H * .06, bandY: H * .9, bandH: H * .13, bandX0: -20, nx: W / 2, nw: W * .9};
};

function s180(cx) {
  const m = !cx.rm, who = cx.who, pal = cx.pal(who), name = String(cx.names[who] ?? '').toUpperCase(), sub = String(cx.sub ?? '').toUpperCase();
  const {vis, c0, u} = placement(cx), B = board();
  const rimCol = getComputedStyle(cx.svg.querySelector('.rim')).stroke || pal.t;
  const real = cx.darts.length > 0, darts = (real ? cx.darts : triple20()).map(d => ({x: d.x, y: d.y}));
  const rem = cx.rows[who]?.querySelector('.rem'), before = cx.scores.before[who], after = cx.scores.after[who];
  cx.summit(); cx.style(cx.svg, {visibility: 'hidden'});
  const Pm = {x: 0, y: -112};   // the pivot of the hero wedge: its middle, board units

  // --- timeline (ms from the landing)
  const dom0 = 230, span = 700, fd = 300;
  const start = k => dom0 + span * (1 - (1 - k / 9) ** 1.7);
  const K = m ? {dim: 200, mv0: 1660, mv1: 2080, c60: 2090, c120: 2330, c180: 2640, nm: 3000, out: 4300}
              : {dim: 200, mv0: 0, mv1: 0, c60: 800, c120: 1200, c180: 1700, nm: 2250, out: 3750};
  const s3 = start(8) + 70, fd3 = 330, hold0 = s3 + fd3;
  const O = K.out;
  const rb0 = O + 130, rb1 = O + 450;                     // the hero goes home
  const riseAt = j => O + 170 + j * 11, riseD = 210;      // j = 0 is the last quarter that fell
  const backAt = O + 380, bg0 = O + 520, bg1 = O + 760;
  const cnt0 = O + 580, cnt1 = O + 1000, END = cnt1 + 60;

  // fall items: the two waves and the 3
  const items = []; const right = [1, 2, 3, 4, 5, 6, 7, 8, 9], left = [19, 18, 17, 16, 15, 14, 13, 12, 11];
  right.forEach((i, k) => {
    items.push({i, hinge: wedgeAngle(i) + 9 * RAD, far: wedgeAngle(i) - 9 * RAD, t0: start(k), dur: fd});
    items.push({i: left[k], hinge: wedgeAngle(left[k]) - 9 * RAD, far: wedgeAngle(left[k]) + 9 * RAD, t0: start(k), dur: fd});
  });
  items.push({i: 10, hinge: wedgeAngle(10) + 9 * RAD, far: wedgeAngle(10) - 9 * RAD, t0: s3, dur: fd3});
  // rising order: the 3 first, then the pairs from the last pair back to the first
  const rank = new Map([[10, 0]]); for (let k = 8, j = 1; k >= 0; k--, j += 2) { rank.set(right[k], j); rank.set(left[k], j + 1); }
  const zorder = [10, ...right.slice().reverse(), ...left.slice().reverse()].map(i => items.find(x => x.i === i));   // drawing order: the 3, then 9..1, then 11..19

  // --- sounds: one clack per pair, the note climbs; the 3 is the heaviest
  const notes = [392, 440, 523, 587, 659, 784, 880, 1047, 1175];
  const sd = cx.snd;
  sd.tone({f: 130, to: 48, dur: 280, vol: .42}); sd.noise({dur: 120, type: 'lowpass', f: 900, vol: .3});
  if (m) {
    for (let k = 0; k < 9; k++) { const at = start(k) + fd * .78; sd.noise({at, dur: 45, f: 2400 + k * 240, q: 2.5, vol: .22}); sd.tone({at, f: notes[k], dur: 110, type: 'triangle', vol: .11}); }
    sd.noise({at: s3 + fd3 * .8, dur: 220, type: 'lowpass', f: 700, to: 200, vol: .5}); sd.tone({at: s3 + fd3 * .8, f: 96, to: 52, dur: 300, vol: .4}); sd.tone({at: s3 + fd3 * .8, f: 1319, dur: 160, type: 'triangle', vol: .1});
    [[K.c60, 523, .17], [K.c120, 659, .19]].forEach(([at, f, v]) => { sd.tone({at, f, dur: 200, type: 'triangle', vol: v}); sd.noise({at, dur: 40, f: 3000, q: 2, vol: .12}); });
    sd.tone({at: K.c180, f: 120, to: 46, dur: 380, vol: .5}); sd.noise({at: K.c180, dur: 260, type: 'lowpass', f: 1500, to: 200, vol: .45});
    sd.tone({at: K.c180, f: 784, dur: 320, type: 'triangle', vol: .13}); sd.tone({at: K.c180 + 60, f: 1047, dur: 300, type: 'triangle', vol: .1});
    for (let j = 0; j < 5; j++) sd.noise({at: riseAt(j * 4) + riseD * .7, dur: 35, f: 1800 + j * 300, q: 2, vol: .1});
    sd.tone({at: rb1 - 40, f: 90, to: 60, dur: 160, vol: .22});
  } else {
    sd.tone({at: K.c60, f: 523, dur: 160, type: 'triangle', vol: .15}); sd.tone({at: K.c120, f: 659, dur: 160, type: 'triangle', vol: .15}); sd.tone({at: K.c180, f: 784, dur: 260, type: 'triangle', vol: .16});
  }
  cx.say(`${cx.names[who]} : cent quatre-vingts`); cx.vibrate([30]);
  cx.at(K.c180, () => cx.vibrate([40, 30, 60]));

  // --- score count in the row, shown once the layer hides it (t = 300 ms), counted down at the end
  let shown = null; const setRem = v => { if (v !== shown && rem) { shown = v; cx.text(rem, String(v)); } };
  setRem(before);
  let F = 0, name0 = 0, nameS = 0, bandH = 0, subS = 0, L = null;

  cx.canvas((g, t) => {
    const W = g.canvas.clientWidth, H = g.canvas.clientHeight;
    if (!L) {
      const Hh = H - barH();
      L = layout180(W, Hh); F = fitInk(g, '180', L.tw, 9999); F = Math.min(F, L.tmaxH / CAP);
      nameS = fit(g, name, L.nw, Math.min(L.bandH / (CAP + .46), W * .3)); bandH = nameS * (CAP + .46);
    subS = sub ? fitInk(g, sub, L.tw * .62, L.subH / CAP) : 0;
    }
    if (t >= cnt0) setRem(Math.round(lerp(before, after, eOut(prog(t, cnt0, cnt1)))));
    // background goes dark, comes back at the end
    const bgA = (m ? eOut(prog(t, 0, K.dim)) : prog(t, 0, 200)) * (1 - (m ? eIO(prog(t, bg0, bg1)) : prog(t, bg0, bg1)));
    g.fillStyle = `rgba(12,16,22,${bgA})`; g.fillRect(0, 0, W, H);

    const sh = shake(t, real && m && vis), intro = vis ? 1 : eOut(prog(t, 0, 240));
    g.save(); g.globalAlpha = intro;
    // alpha of back/hub/rim and of the 19 quarters in the reduced-motion version
    const backA = m ? (1 - eOut(prog(t, 250, 600))) + eOut(prog(t, backAt, backAt + 250)) : 1 - prog(t, 200, 480) + prog(t, O + 150, O + 450);
    const backAc = clamp(backA);
    g.save(); g.translate(c0.x + sh.x, c0.y + sh.y); g.rotate(sh.r); g.scale(u, u);
    if (backAc > 0) { const z = m ? 1 + .035 * (1 - backAc) : 1; g.save(); g.scale(z, z); drawBack(g, rimCol, backAc); g.restore(); }
    drawHub(g, backAc);
    // the 19 quarters
    zorder.forEach(it => {
      const q = B.q[it.i];
      let pf, k = 1, a = 1;
      if (m) {
        pf = t < O ? prog(t, it.t0, it.t0 + it.dur) : 1 - eOut(prog(t, riseAt(rank.get(it.i)), riseAt(rank.get(it.i)) + riseD));
        if (t >= O && t < riseAt(rank.get(it.i))) pf = 1;
        if (pf >= 1) return;
        k = Math.max(.001, Math.cos(Math.PI / 2 * pf ** 2.2));
      } else { a = clamp(1 - prog(t, 200, 480) + prog(t, O + 150, O + 450)); if (a <= 0) return; pf = 0; }
      g.save(); g.globalAlpha *= a;
      if (m) { g.rotate(it.hinge); g.scale(1, k); g.rotate(-it.hinge); }
      const light = m ? .95 * Math.sin(Math.PI * clamp(pf / .62)) * (pf > 0 && pf < .62 ? 1 : 0) : 0;
      drawQ(g, q, {shade: m ? .8 * (1 - k) ** .8 : 0, light, edge: it.far});
      g.restore();
    });
    g.restore();

    // --- the hero: quarter 20 with its darts
    const ret = m ? eIO(prog(t, rb0, rb1)) : 0, e = m ? eIO(prog(t, K.mv0, K.mv1)) * (1 - ret) : 0;
    const rec = m ? eOut5(prog(t, K.c180, K.c180 + 170)) * e : 0;
    const hs = lerp(u, L.qs, e) * (1 - .07 * rec) * (1 + .04 * prog(t, K.c180, O) * e), hx = lerp(c0.x, L.qx, e), hy = lerp(c0.y + Pm.y * u, L.qy, e);
    const depth = m ? 4.6 * eOut(prog(t, hold0, hold0 + 520)) * (1 - ret) : 0;
    g.save(); g.translate(hx + sh.x, hy + sh.y); g.rotate(sh.r); g.scale(hs, hs); g.translate(-Pm.x, -Pm.y);
    const q0 = B.q[0];
    if (depth > .05) { g.save(); g.translate(depth * 1.5, depth * 2.2); g.fillStyle = 'rgba(0,0,0,.45)'; g.fill(q0.body); g.restore(); slab(g, q0.body, depth, '#222831'); }
    drawQ(g, q0, {});
    // rim light in the player colour around the wedge, once it stands alone
    const rl = m ? eOut(prog(t, hold0, hold0 + 300)) * (1 - ret) : 0;
    if (rl > .01) { g.save(); g.globalAlpha = rl; g.strokeStyle = pal.t; g.lineWidth = 1.6; g.lineJoin = 'miter'; g.stroke(q0.whole); g.restore(); }
    // darts
    darts.forEach((d, i) => { const last = real && i === darts.length - 1; drawDart(g, d.x, d.y, pal.c, {rot: last ? wobble(t, m) : 0}); });
    // ripples: each dart lights the triple in turn, a crisp ring from its tip
    g.save(); g.clip(q0.body);
    [K.c60, K.c120, K.c180].forEach((at, i) => {
      const p = prog(t, at, at + 460); if (p <= 0 || p >= 1) return;
      const d = darts[i] ?? darts[0];
      g.save(); g.globalAlpha = .45 * (1 - p) ** 2; g.fillStyle = PAPER; g.fill(q0.pieces[1].path); g.restore();
      g.save(); g.globalAlpha = Math.min(1, 1.6 * (1 - p)); g.strokeStyle = PAPER; g.lineWidth = lerp(4.5, 1, p); g.beginPath(); g.arc(d.x, d.y, 3 + 27 * eOut(p), 0, TAU); g.stroke(); g.restore();
    });
    g.restore();
    g.restore();

    g.restore();
    // --- the count
    const outA = m ? 1 - eIn(prog(t, O, O + 120)) : 1 - prog(t, O, O + 150);
    if (t >= K.c60 && outA > 0) {
      const cur = t >= K.c180 ? 2 : t >= K.c120 ? 1 : 0, at = [K.c60, K.c120, K.c180][cur], sz = [F * .55, F * .74, F][cur], s = ['60', '120', '180'][cur];
      const p = t - at;
      let sc = 1, a = 1;
      if (m) { sc = cur < 2 ? lerp(.7, 1, eBack(prog(p, 0, 220))) : p < 130 ? lerp(1.28, .985, eOut5(p / 130)) : lerp(.985, 1, eOut(prog(p, 130, 300))); sc *= 1 - .18 * (1 - outA); }
      else a = prog(p, 0, 120);
      txt(g, s, L.tx, L.ty, sz, {fill: PAPER, stroke: INK, sw: .09, shadow: INK, sc, a: a * outA});
      if (subS && cur === 2) { const q = m ? prog(p, 120, 340) : prog(p, 0, 150); txt(g, sub, L.tx, L.subY + (m ? (1 - eOut(q)) * 14 : 0), subS, {fill: PAPER, stroke: INK, sw: .09, shadow: INK, a: q * outA}); }
    }
    // --- the name on a band in the player colour
    if (t >= K.nm && outA > 0) {
      const p = t - K.nm, w = m ? eOut5(prog(p, 0, 200)) : 1, off = m ? 1 - eOut(prog(p, 0, 260)) : 0, x0 = L.bandX0, x1 = W + 20;
      const bw = (x1 - x0) * w, cut = L.land ? 22 : 0;
      g.save(); g.globalAlpha = (m ? 1 : prog(p, 0, 150)) * outA;
      g.beginPath(); g.moveTo(x0, L.bandY - bandH / 2); g.lineTo(x0 + bw, L.bandY - bandH / 2); g.lineTo(x0 + bw, L.bandY + bandH / 2); g.lineTo(x0 - cut, L.bandY + bandH / 2); g.closePath();
      g.fillStyle = pal.c; g.fill(); g.clip();
      txt(g, name, L.nx - off * W * .1, L.bandY, nameS, {fill: pal.i});
      g.restore();
    }
  });
  cx.done(END);
}

// ---------- tense: the double to hit lifts out of the board, everything else sinks into the shadow ----------
// SVG inside the board's own <svg>, so it stays glued to the board if the page scrolls or turns; pointer-events none: the real board stays touchable.
const DISC = r => `M${-r} 0A${r} ${r} 0 1 0 ${r} 0A${r} ${r} 0 1 0 ${-r} 0Z`;
function tense(cx) {
  const f = cx.finish, svg = cx.svg;
  if (!f || !svg.getBoundingClientRect().width) return;   // pad mode: the board is not on screen, the page's own "Finition" beats
  const m = !cx.rm, pal = cx.pal(cx.who), SH = 'rgba(0,0,0,';
  // geometry of the piece, in board units
  let d, col, C, o, s, depthN = 4;
  if (f.n === 25) { d = f.m === 2 ? DISC(R.bull) : DISC(R.obull) + DISC(R.bull); col = f.m === 2 ? '#d0262f' : '#14894e'; C = {x: 0, y: 0}; o = {x: 0, y: -1}; s = f.m === 2 ? 2.6 : 1.5; }
  else {
    const i = ORDER.indexOf(f.n), q = board().q[i], rings = f.m === 3 ? [1] : f.m === 2 ? [3] : [0, 2];
    d = rings.map(k => q.pieces[k].path && sector(q.pieces[k].r1, q.pieces[k].r2, q.a0, q.a1)).join('');
    col = q.pieces[rings[0]].fill; const rc = rings.length > 1 ? 85 : (q.pieces[rings[0]].r1 + q.pieces[rings[0]].r2) / 2;
    C = {x: rc * Math.cos(q.am), y: rc * Math.sin(q.am)}; o = {x: Math.cos(q.am), y: Math.sin(q.am)}; s = f.m === 3 ? 1.9 : f.m === 2 ? 2.0 : 1.35;
  }
  const lift = f.n === 25 ? 0 : 14, shx = 3.4, shy = 5.2;
  const plateD = f.n === 25 ? '' : (() => { const q = board().q[ORDER.indexOf(f.n)]; return sector(R.dOut, R.num, q.a0, q.a1); })();
  const lab = f.n === 25 ? null : (() => { const q = board().q[ORDER.indexOf(f.n)]; return q; })();
  const ns = 'http://www.w3.org/2000/svg';
  const mk = (name, a = {}, parent) => { const e = cx.svgEl(name, a); parent?.appendChild(e); return e; };
  const ov = cx.add(svg, mk('g', {'pointer-events': 'none'})); svg.insertBefore(ov, cx.hits);
  cx.style(svg, {overflow: 'visible'});
  svg.querySelectorAll('.aim').forEach(e => cx.style(e, {animation: 'none'}));   // the old blink is off while the piece is lifted
  const T = (x, y, k = 1) => `translate(${x}px,${y}px) scale(${k})`;
  const around = (k, x, y) => `translate(${x}px,${y}px) translate(${C.x}px,${C.y}px) scale(${k}) translate(${-C.x}px,${-C.y}px)`;
  const final = around(s, o.x * lift, o.y * lift), start = around(1, 0, 0), DUR = 520, ease = 'cubic-bezier(.25,1.45,.45,1)';
  const play = (el, a, b, extra = {}) => { el.style.transform = b; if (m) cx.anim(el, [{transform: a, ...extra.from}, {transform: b, ...extra.to}], {duration: extra.dur ?? DUR, easing: extra.ease ?? ease}); };
  const fade = (el, a0, a1, dur, delay = 0) => { el.setAttribute('opacity', a1); if (m) cx.anim(el, [{opacity: a0}, {opacity: a1}], {duration: dur, delay, fill: 'backwards', easing: 'ease-out'}); else cx.anim(el, [{opacity: 0}, {opacity: a1}], {duration: 160, fill: 'backwards'}); };
  // 1. everything sinks: a dark disc over the whole board
  fade(mk('circle', {r: 216, fill: '#05070a'}, ov), 0, .45, 460);   // the player still has to touch this board: it stays readable
  // 2. the number plate behind the label is repainted (hides the real label), the socket is dark
  if (plateD) mk('path', {d: plateD, fill: BACK}, ov);
  fade(mk('path', {d, fill: '#05070a', 'fill-rule': 'evenodd'}, ov), 0, .95, 220);
  // 3. the lifted piece: hard shadow on the board, thickness, face, bright edge
  const g = mk('g', {}, ov); g.style.transformOrigin = '0 0';
  const sh = mk('path', {d, fill: SH + '.78)', 'fill-rule': 'evenodd'}, g); sh.style.transformOrigin = '0 0';
  play(sh, 'translate(0px,0px)', `translate(${shx}px,${shy}px)`, {from: {opacity: 0}, to: {opacity: 1}});
  for (let j = 6; j >= 1; j--) { const e = mk('path', {d, fill: '#3b4552', 'fill-rule': 'evenodd'}, g); e.style.transformOrigin = '0 0'; play(e, 'translate(0px,0px)', `translate(${.6 * j}px,${.88 * j}px)`); }
  mk('path', {d, fill: mix(col, '#ffffff', .12), stroke: PAPER, 'stroke-width': 1.5, 'stroke-linejoin': 'round', 'fill-rule': 'evenodd'}, g);
  play(g, start, final);
  // 4. its number grows and lights up (outside the disc, on the rim)
  if (lab) {
    // outside the rim, pulled in when it would leave the screen (landscape)
    let lr = 190; for (let r = 212; r >= 150; r -= 2) { const p = cx.toScreen(r * Math.cos(lab.am), r * Math.sin(lab.am)), hw = 28 * cx.unit, hh = 17 * cx.unit; if (p.x - hw > 4 && p.x + hw < cx.W - 4 && p.y - hh > 4 && p.y + hh < cx.H - 4) { lr = r; break; } }
    const L0 = {x: lab.lx, y: lab.ly}, L1 = {x: lr * Math.cos(lab.am), y: lr * Math.sin(lab.am)};
    const lg = mk('g', {}, ov); lg.style.transformOrigin = '0 0';
    const t = mk('text', {'text-anchor': 'middle', 'dominant-baseline': 'central', 'paint-order': 'stroke', 'stroke-linejoin': 'round', 'font-size': 25, 'font-weight': 800}, lg);
    t.style.fontFamily = FONT; t.textContent = f.n; t.style.fill = '#fff'; t.style.stroke = pal.c; t.style.strokeWidth = '3.4px';
    lg.style.transform = T(L1.x, L1.y, 1.9);
    if (m) {
      cx.anim(lg, [{transform: T(L0.x, L0.y, 1)}, {transform: T(L1.x, L1.y, 1.9)}], {duration: DUR, easing: ease});
      cx.anim(t, [{fill: '#f3efe2', strokeWidth: '0px'}, {fill: '#ffffff', strokeWidth: '3.4px'}], {duration: DUR, easing: 'ease-out'});
    } else cx.anim(lg, [{opacity: 0}, {opacity: 1}], {duration: 160});
  }
  // one click when it lands, then nothing moves
  const at = m ? 400 : 0;
  cx.snd.noise({at, dur: 60, f: 1700, q: 2, vol: .3}); cx.snd.tone({at, f: 230, to: 90, dur: 130, vol: .35}); cx.snd.tone({at: at + 10, f: 1760, dur: 70, type: 'triangle', vol: .08});
  cx.say(`Pour la manche : ${['', '', 'double ', 'triple '][f.m] ?? ''}${f.n === 25 ? 'bull' : f.n}`); cx.vibrate(18);
}

// ---------- lead: the rim becomes a track; the new leader overtakes the old one, then fills the whole rim ----------
// Tapered arc: solid shape, a flat head at angle `head` (rad), a tail that thins out over `taper` degrees.
const arcShape = (g, head, len, rc, w, col, taper = 80) => {
  if (len < 1 * RAD) return; const n = Math.max(8, Math.ceil(len / (3 * RAD))), top = [], low = [];
  for (let j = 0; j <= n; j++) {
    const s = j / n, a = head - len + len * s, dist = len * s / RAD, h = w / 2 * clamp(dist / taper) ** .7;
    top.push([a, rc + h]); low.push([a, rc - h]);
  }
  g.beginPath(); top.forEach(([a, r], j) => j ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r));
  for (let j = n; j >= 0; j--) g.lineTo(Math.cos(low[j][0]) * low[j][1], Math.sin(low[j][0]) * low[j][1]);
  g.closePath(); g.fillStyle = col; g.fill(); g.lineJoin = 'miter'; g.strokeStyle = INK; g.stroke();
};
function lead(cx) {
  const m = !cx.rm, now = cx.lead?.now ?? cx.who, old = cx.lead?.old ?? (now + 1) % cx.names.length;
  const cA = cx.pal(old).c, cB = cx.pal(now).c, c0 = cx.toScreen(0, 0), u = cx.unit;
  const row = cx.rows[now], avg = row?.querySelector('.avg');
  if (!svgVisible(cx)) return;
  const TP = 1250, END = 2300, w = 26;
  // Room around the board: the ring sits on the rim, pulled inward when the screen edge is too close (landscape),
  // and the lane change at the top goes outward only if there is room above, inward otherwise
  const roomAll = Math.min(c0.x, c0.y, cx.W - c0.x, cx.H - c0.y) / u, rc = Math.min(212, roomAll - w / 2 - 1);
  const amp = c0.y / u > rc + 24 + w / 2 + 2 ? 24 : -24;
  // the page's rim takes the colour of the next player, often the old leader's: grey it out so the arcs stand out
  cx.style(cx.svg.querySelector('.rim'), {stroke: '#3a3f48'});
  // head angles in degrees, clockwise from east: A slows down, B accelerates; they meet at the top (-90) around TP
  const hA = t => -240 + 160 * eOut(prog(t, 0, 1800));
  const hB = t => -430 + 560 * prog(t, 0, 1700) ** 1.26;
  const grow = t => eOut(prog(t, 0, 380));
  if (m) {
    cx.canvas((g, t) => {
      g.save(); g.translate(c0.x, c0.y); g.scale(u, u); g.lineWidth = 2;
      const fill = prog(t, 1250, 1950), swing = Math.sin(Math.PI * prog(t, 800, 1800));
      if (fill >= 1) {
        const ro = lerp(rc + w / 2, Math.min(214, roomAll - 1), eIO(prog(t, 2000, 2250))), ri = rc - w / 2; g.fillStyle = cB; g.strokeStyle = INK; g.beginPath(); g.arc(0, 0, ro, 0, TAU); g.arc(0, 0, ri, 0, TAU, true); g.fill('evenodd');
      } else {
        arcShape(g, hA(t) * RAD, 75 * RAD * grow(t), rc, w, cA);
        // B: its lane swings out while it passes A, its body lengthens until it closes the ring
        const lenB = (70 + 290 * eIn(fill)) * RAD * grow(t), pts = 60;
        g.save();
        const head = hB(t) * RAD, rB = a => rc + amp * swing * Math.max(0, Math.cos((((a / RAD + 90) % 360 + 540) % 360 - 180) / 75 * Math.PI / 2)) ** 2;
        // draw B as a polygon with a radius that depends on the angle (lane change only around the top)
        const taper = 80, n = Math.max(8, Math.ceil(lenB / (3 * RAD))), top = [], low = [];
        for (let j = 0; j <= n; j++) { const sB = j / n, a = head - lenB + lenB * sB, dist = lenB * sB / RAD, h = w / 2 * clamp(dist / taper) ** .7, r = rB(a); top.push([a, r + h]); low.push([a, r - h]); }
        if (lenB > RAD) {
          g.beginPath(); top.forEach(([a, r], j) => j ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r));
          for (let j = n; j >= 0; j--) g.lineTo(Math.cos(low[j][0]) * low[j][1], Math.sin(low[j][0]) * low[j][1]);
          g.closePath(); g.fillStyle = cB; g.fill(); g.strokeStyle = INK; g.stroke();
        }
        g.restore();
      }
      g.restore();
    });
  } else {
    cx.canvas((g, t) => { g.save(); g.translate(c0.x, c0.y); g.scale(u, u); g.globalAlpha = prog(t, 0, 160) * (1 - prog(t, END - 200, END)); g.fillStyle = cB; g.beginPath(); g.arc(0, 0, rc + w / 2, 0, TAU); g.arc(0, 0, rc - w / 2, 0, TAU, true); g.fill('evenodd'); g.restore(); });
  }
  // the leader's row: the average gives way to "Devant …", and the row steps forward once
  cx.at(m ? TP : 0, () => {
    cx.text(avg, `Devant ${cx.names[old]}`);
    cx.style(avg, {font: '800 16px/15px var(--cond)', color: 'var(--ink)'});   // line height kept at the row's own 15 px
    const slot = row?.children[2], cur = slot?.textContent.trim();
    if (slot && (!cur || cur === 'Au lancer')) { cx.cls(slot, 'tag'); cx.text(slot, 'En tête'); cx.style(slot, {background: 'var(--c)', color: 'var(--ci)'}); }
  });
  if (m && row) cx.anim(row, [{transform: 'none'}, {transform: 'none', offset: .53}, {transform: 'translateX(14px)', offset: .58, easing: 'cubic-bezier(.2,.9,.3,1)'}, {transform: 'translateX(14px)', offset: .87}, {transform: 'none'}], {duration: END});
  const sd = cx.snd;
  if (m) { sd.noise({at: 780, dur: 380, f: 400, to: 2400, q: 1.2, vol: .12}); sd.tone({at: TP - 60, f: 587, dur: 150, type: 'triangle', vol: .2}); sd.tone({at: TP + 100, f: 880, dur: 190, type: 'triangle', vol: .2}); sd.tone({at: 1950, f: 196, to: 150, dur: 140, vol: .22}); }
  else { sd.tone({f: 587, dur: 150, type: 'triangle', vol: .18}); sd.tone({at: 150, f: 880, dur: 190, type: 'triangle', vol: .18}); }
  cx.say(`${cx.names[now]} passe en tête, devant ${cx.names[old]}`);
  cx.done(m ? END : 1900);
}
const svgVisible = cx => cx.svg.getBoundingClientRect().width > 0;

const norm180 = a => { a %= TAU; return a > Math.PI ? a - TAU : a <= -Math.PI ? a + TAU : a; };
// ---------- win: three forces, one winning piece ----------
// 1 simple: the board comes unhooked and falls in one block, the winning piece stays, then sits on a dark stage; the colour is a band.
// 2 fine: the board breaks into its pieces; half of the screen takes the player's colour.
// 3 huge: the impact throws the pieces at the screen, a few huge ones pass in front, and the winning piece comes at us until it fills the screen in the player's colour.
// The piece leaves for its place as soon as the board gives way: nothing waits.
const seeded = seed => () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const WT = {1: {rel: 200, a: 160, b: 680}, 2: {rel: 150, a: 100, b: 640}, 3: {rel: 120, a: 200, b: 760}};
function win(cx) {
  const m = !cx.rm, who = cx.who, pal = cx.pal(who), name = String(cx.names[who] ?? '').toUpperCase(), FL = clamp(Math.round(cx.force?.level) || 1, 1, 3), T = WT[FL];
  const call = String(cx.call || 'Game shot').toUpperCase(), line = String(cx.force?.line || '').toUpperCase(), GL = 'GAGNE LA MANCHE';
  const {vis, c0, u} = placement(cx), B = board(), rnd = seeded(11 + FL), rimCol = getComputedStyle(cx.svg.querySelector('.rim')).stroke || pal.t;
  const real = cx.darts.length > 0, darts = cx.darts.map(d => ({x: d.x, y: d.y}));
  const fin = cx.finish ?? (cx.last ? {m: cx.last.m, n: cx.last.n} : {m: 2, n: 20});
  cx.summit(); cx.style(cx.svg, {visibility: 'hidden'});
  const lastD = real ? darts[darts.length - 1] : null, G = segPiece(fin.m, fin.n, lastD ? Math.hypot(lastD.x, lastD.y) : R.dIn);
  // --- the other pieces: 79 pieces, the hub, the rim block (rim, back disc, numbers)
  const parts = [];
  B.q.forEach(q => q.pieces.forEach(p => {
    if (q.i === G.i && p.k === G.k) return;
    const rc = (p.r1 + p.r2) / 2; parts.push({path: p.path, fill: p.fill, C: {x: rc * Math.cos(q.am), y: rc * Math.sin(q.am)}, key: q.i * 4 + p.k, rad: 48});
  }));
  const hub = {hub: true, C: {x: 0, y: 0}, key: -1, rad: 26}, rim = {rim: true, C: {x: 0, y: 0}, key: -2, rad: 216};
  parts.push(hub, rim);
  const rel0 = T.rel, G2 = 3800, G3 = 1100;
  const bigs = new Set(); if (FL === 3) { const cand = parts.filter(p => !p.rim && !p.hub && Math.hypot(p.C.x, p.C.y) > 25 && Math.hypot(p.C.x, p.C.y) < 150); for (let k = 0; k < 7 && cand.length; k++) bigs.add(cand.splice(Math.floor(rnd() * cand.length), 1)[0]); }
  parts.forEach(p => {
    const r_ = p.rim;
    p.d = FL === 3 ? rnd() * 70 : r_ ? 170 : rnd() * 130 + Math.max(0, 60 - Math.abs(p.C.y)) * .2;
    p.vx = r_ ? 70 : (rnd() - .5) * 300 + p.C.x * u * .4; p.vy = r_ ? -60 : -(rnd() * 240 + 20) + (p.C.y > 0 ? 120 : 0); p.w = r_ ? 1.3 : (rnd() - .5) * 7;
    p.zv = r_ ? 1.6 : bigs.has(p) ? 7 + rnd() * 4 : 1.6 + rnd() * 2.2; p.big = bigs.has(p);
  });
  const order = [rim, ...parts.filter(p => p !== rim).sort((a, b) => b.C.y - a.C.y)];
  // darts ride with their piece
  const att = new Map(); let plateDart = null;
  darts.forEach((d, idx) => {
    if (real && idx === darts.length - 1) { plateDart = d; return; }
    const pc = pieceOf(d.x, d.y), tgt = pc.hub ? hub : pc.out ? rim : parts.find(p => p.key === pc.i * 4 + pc.k); if (!tgt) return;
    (att.get(tgt) ?? att.set(tgt, []).get(tgt)).push(d);
  });
  // --- the screen: sizes of the plate and of every text, decided once
  const W = cx.W, Hh = cx.H - barH(), land = W > Hh * 1.15, fitM = (s, maxW, maxS) => Math.min(maxS, maxW / (twm(s, 100) / 100)), fitI = (s, maxW, maxS, sw = .09) => Math.min(maxS, maxW / (twm(s, 100) / 100 + sw));
  const stack = (items, y0, y1) => { const tot = items.reduce((a, b) => a + b.h, 0); let y = y0 + (y1 - y0 - tot) / 2; return items.map(it => { const c = y + it.h / 2; y += it.h; return c; }); };
  const mk = (wmax, hmax) => { if (G.disc) { const D = Math.min(wmax, hmax); return {w: D, h: D, sx: D / G.chord, sy: D / G.hu}; } const sx = wmax / G.chord, sy = Math.min(sx * 1.3, hmax / G.hu); return {w: wmax, h: G.hu * sy, sx, sy}; };
  const gap = Hh * .03, colX = land ? W * .755 : W / 2, colW = land ? W * .45 : W * .92;
  const callS = fitM(call, colW * .8, Hh * (land ? .08 : .05)), subS = fitI(GL, colW, Hh * (land ? .11 : .075)), lineS = line ? fitM(line, colW, Hh * (land ? .075 : .05)) : 0;
  let pl, nameS, nameY = 0, callY, subY, lineY, bandH = 0, tip, halfRect = null, dsE = u * 1.4;
  const topTip = () => { const xt = (FL === 2 && !G.disc ? -.42 : -.3) * G.chord; return {xt, yt: G.ytop(xt) + 1.8}; };
  if (FL === 1) {
    pl = mk(land ? Math.min(W * .44, Hh * 1.3) : W * .8, Hh * (land ? .5 : .27)); nameS = fitM(name, pl.w * .86, pl.h * .56 / CAP); bandH = subS * (CAP + .5);
    const rise = Math.max(0, 61 * dsE - 1.8 * pl.sy);
    if (land) { const ys = stack([{h: callS * 1.2}, {h: gap * 2}, {h: bandH}, {h: gap * 2}, {h: lineS * 1.2}], 0, Hh); callY = ys[0]; subY = ys[2]; lineY = ys[4]; pl.cx = W * .26; pl.cy = (Hh + rise) / 2; }
    else { const ys = stack([{h: callS * 1.2}, {h: gap}, {h: rise}, {h: pl.h}, {h: gap * 1.6}, {h: bandH}, {h: gap}, {h: lineS * 1.2}], 0, Hh); callY = ys[0]; pl.cy = ys[3]; subY = ys[5]; lineY = ys[7]; pl.cx = W / 2; }
    nameY = pl.cy; const t0 = topTip(); tip = {xt: t0.xt, yt: t0.yt};
  } else if (FL === 2) {
    const half = land ? {x: W * .5, y: 0, w: W * .5, h: Hh} : {x: 0, y: Hh * .5, w: W, h: Hh * .5}; halfRect = half;
    nameS = fitM(name, colW, Hh * (land ? .3 : .17) / CAP);
    if (land) { pl = mk(W * .36, Hh * .55); const rise = Math.max(0, 61 * dsE - 1.8 * pl.sy); pl.cx = W * .25; pl.cy = (Hh + rise) / 2; const ys = stack([{h: callS * 1.2}, {h: gap}, {h: nameS * (CAP + .3)}, {h: gap}, {h: subS * 1.2}, {h: gap}, {h: lineS * 1.2}], 0, Hh); callY = ys[0]; nameY = ys[2]; subY = ys[4]; lineY = ys[6]; }
    else {
      pl = mk(W * .7, Hh * .2); const rise = Math.max(0, 61 * dsE - 1.8 * pl.sy), y1 = Hh * .5, ys = stack([{h: callS * 1.2}, {h: gap}, {h: rise}, {h: pl.h}], 0, y1); callY = ys[0]; pl.cx = W / 2; pl.cy = ys[3];
      const yb = stack([{h: nameS * (CAP + .25)}, {h: gap}, {h: subS * 1.2}, {h: gap * .6}, {h: lineS * 1.2}], y1, Hh); nameY = yb[0]; subY = yb[2]; lineY = yb[4];
    }
    const t0 = topTip(); tip = {xt: t0.xt, yt: t0.yt};
  } else {
    pl = {w: W * 1.2, h: 0, sx: 0, sy: 0, cx: W / 2, cy: Hh / 2}; pl.sx = pl.w / G.chord; pl.sy = Hh * 1.45 / G.hu; pl.h = G.hu * pl.sy;
    nameS = fitM(name, colW * 1.02, Hh * (land ? .34 : .22) / CAP);
    if (land) { const ys = stack([{h: callS * 1.2}, {h: gap}, {h: nameS * (CAP + .3)}, {h: gap}, {h: subS * 1.2}, {h: gap}, {h: lineS * 1.2}], 0, Hh); callY = ys[0]; nameY = ys[2]; subY = ys[4]; lineY = ys[6]; dsE = Hh * .36 / 61; tip = {sx: W * .2, sy: Hh * .82}; }
    else { const DR = Hh * .3, ys = stack([{h: callS * 1.2}, {h: gap}, {h: DR}, {h: nameS * (CAP + .25)}, {h: gap}, {h: subS * 1.2}, {h: gap * .6}, {h: lineS * 1.2}], 0, Hh); callY = ys[0]; nameY = ys[3]; subY = ys[5]; lineY = ys[7]; dsE = DR / 61; tip = {sx: W * .3, sy: ys[2] + DR / 2}; }
    dsE = Math.min(dsE, 3.6);
    if (tip.sx != null) { tip.xt = (tip.sx - pl.cx) / pl.sx; tip.yt = (tip.sy - pl.cy) / pl.sy; }
  }
  const segLabel = G.disc ? 'BULL' : (['', '', 'D', 'T'][fin.m] ?? '') + fin.n, labS = FL === 2 ? Math.min(fitI(segLabel, pl.w * .62, 999), pl.h * .62 / CAP) : 0;
  const cs = Math.cos(G.psi0), sn = Math.sin(G.psi0), endB = {x: G.C.x + tip.xt * cs - tip.yt * sn, y: G.C.y + tip.xt * sn + tip.yt * cs}, Pend = {x: pl.cx, y: pl.cy};
  // --- timeline
  const piv0 = rel0 + T.a, piv1 = piv0 + T.b, nm0 = piv1 + 60, sub0 = nm0 + 280, line0 = nm0 + 600, out0 = nm0 + (line ? 800 : 500) + 2500 + 80, ret1 = out0 + 640, END = ret1 + 60, tc = piv0 + T.b * .55, tr = ret1 - 30;
  // --- sounds
  const sd = cx.snd, big = FL === 3 ? 1.35 : 1;
  sd.tone({f: 120, to: 44, dur: 260, vol: .42 * big}); sd.noise({dur: 100, type: 'lowpass', f: 800, vol: .3 * big});
  if (m) {
    [0, 80, 150, 230, 340, 470].forEach((o, j) => sd.noise({at: rel0 + 20 + o, dur: 70 + j * 12, f: 700 + (j * 523) % 2300, q: 1.4, vol: .22}));
    sd.noise({at: rel0 + 400, dur: 340, type: 'lowpass', f: 600, to: 150, vol: .5}); sd.tone({at: rel0 + 400, f: 80, to: 42, dur: 340, vol: .42});
    sd.noise({at: piv0, dur: 380, f: 300, to: 1800, q: 1, vol: .13});
    if (FL === 3) { sd.noise({at: tc, dur: 50, f: 2200, q: 2.5, vol: .28}); sd.tone({at: tc, f: 170, to: 80, dur: 130, vol: .32}); }
    sd.tone({at: piv1 - 30, f: 110, to: 52, dur: 300, vol: .42}); sd.noise({at: piv1 - 30, dur: 60, f: 1800, q: 2, vol: .25});
    sd.noise({at: nm0, dur: 50, f: 2800, q: 3, vol: .3}); sd.tone({at: nm0, f: 196, to: 120, dur: 220, vol: .4}); sd.tone({at: nm0, f: 784, dur: 260, type: 'triangle', vol: .13}); sd.tone({at: nm0 + 80, f: 1175, dur: 260, type: 'triangle', vol: .11});
    sd.tone({at: out0 + 520, f: 100, to: 56, dur: 220, vol: .35}); sd.noise({at: out0 + 520, dur: 120, type: 'lowpass', f: 700, vol: .25});
  } else { sd.tone({at: 700, f: 523, dur: 200, type: 'triangle', vol: .15}); sd.tone({at: nm0, f: 784, dur: 260, type: 'triangle', vol: .16}); }
  cx.say(`${cx.names[who]} gagne la manche`); cx.vibrate([30, 40, 70]); cx.at(nm0, () => cx.vibrate(40));
  cx.canvas((g, t) => {
    const Wc = g.canvas.clientWidth, Hc = g.canvas.clientHeight, k = FL === 3 ? 2 : 1, s0 = shake(t, real && m), sh = {x: s0.x * k, y: s0.y * k, r: s0.r * k};
    const bgA = m ? eOut(prog(t, rel0, rel0 + 350)) * (1 - eIO(prog(t, out0 + 260, ret1))) : prog(t, rel0, rel0 + 250) * (1 - prog(t, out0 + 200, ret1));
    g.fillStyle = `rgba(12,16,22,${bgA})`; g.fillRect(0, 0, Wc, Hc);
    const back = t >= out0, dyB = m && back ? (1 - eOut(prog(t, out0, ret1))) * (Hc * 1.12) : 0;
    // --- the parts
    const fall = Math.max(0, t - rel0 - 150) / 1000, blk = FL === 1 && !back && m ? {a: -.07 * eOut(prog(t, rel0, rel0 + 150)) - .9 * fall * fall, dy: .5 * 2900 * fall * fall} : null;
    const xf = (p) => {
      const o = {x: c0.x + p.C.x * u + sh.x, y: c0.y + p.C.y * u + sh.y, rot: p.rim ? sh.r : 0, sc: 1, dark: 0, a: 1, z: 1};
      if (back) { if (m) o.y += dyB; else o.a = prog(t, out0 + 100, out0 + 400); return o; }
      if (!m) { o.a = 1 - prog(t, rel0, rel0 + 300); return o; }
      if (FL === 1) return o;
      const tau = Math.max(0, t - rel0 - p.d) / 1000;
      if (FL === 2) { o.x += p.vx * tau; o.y += p.vy * tau + .5 * G2 * tau * tau; o.rot += p.w * tau; o.dark = .45 * eOut(prog(tau, 0, .45)) * (p.C.y > 0 ? 1 : .55); return o; }
      const z = 1 + p.zv * tau * (1 + 2.2 * tau); o.z = z; o.sc = z; o.x = c0.x + p.C.x * u * z + p.vx * tau * .5 + sh.x; o.y = c0.y + p.C.y * u * z + p.vy * tau * .5 + .5 * G3 * tau * tau + sh.y; o.rot += p.w * tau * .5;
      o.dark = clamp(.1 + .08 * (z - 1), 0, .65); o.a = p.rim ? 1 - prog(z, 1.2, 2.2) : 1 - prog(z, p.big ? 7 : 4.5, p.big ? 14 : 9); return o;
    };
    const paint = (p, o) => {
      if (o.a <= .01) return; const r = p.rad * u * o.sc;
      if (!(blk) && (o.y - r > Hc + 60 || o.y + r < -60 || o.x + r < -60 || o.x - r > Wc + 60) && !back) return;
      g.save(); g.globalAlpha *= o.a; g.translate(o.x, o.y); g.rotate(o.rot); g.scale(u * o.sc, u * o.sc); g.translate(-p.C.x, -p.C.y);
      if (p.rim) { drawBack(g, rimCol); g.font = `800 25px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#f3efe2'; B.q.forEach(q => g.fillText(q.n, q.lx, q.ly)); }
      else if (p.hub) drawHub(g);
      else { g.fillStyle = p.fill; g.fill(p.path); g.save(); g.strokeStyle = WIRE; g.lineWidth = 1.1; g.globalAlpha = .85; g.stroke(p.path); g.restore(); if (o.dark > .01) { g.fillStyle = `rgba(0,0,0,${o.dark})`; g.fill(p.path); } }
      (att.get(p) ?? []).forEach(d => drawDart(g, d.x, d.y, pal.c));
      g.restore();
    };
    const list = order.map(p => [p, xf(p)]); if (FL === 3 && !back) list.sort((a, b) => a[1].z - b[1].z);
    const front = FL === 3 && !back ? list.filter(([p]) => p.big) : [], rest = FL === 3 && !back ? list.filter(([p]) => !p.big) : list;
    const drawParts = l => { if (blk) { g.save(); g.translate(c0.x, c0.y - 200 * u); g.rotate(blk.a); g.translate(-c0.x, -(c0.y - 200 * u) + blk.dy); } if (t < nm0 || back) l.forEach(([p, o]) => paint(p, o)); if (blk) g.restore(); };
    drawParts(rest);
    // --- the colour of the player: a band (1), half the screen (2), the whole screen (3)
    const outA = 1 - prog(t, out0 - 80, out0 + 60);
    const eP = m ? eIO(prog(t, piv0, piv1)) * (1 - (back ? eIO(prog(t, out0, ret1)) : 0)) : 0;
    const press = m ? eOut(prog(t, 0, 110)) * (1 - eOut(prog(t, rel0, rel0 + 160))) : 0, lifted = m ? eOut(prog(t, rel0, rel0 + 260)) * (1 - (back ? eIO(prog(t, out0, ret1)) : 0)) : 0;
    const showFinal = m ? eP > .999 : (t >= rel0 + 600 && t < out0 + 250), tcDone = FL === 3 && (m ? t >= tc && t < tr : showFinal);
    if (FL === 2 && halfRect) {
      const q = m ? eOut5(prog(t, piv1 - 300, piv1 + 60)) : prog(t, piv1, piv1 + 200), a = outA;
      g.save(); g.globalAlpha = a; g.fillStyle = pal.c; if (land) g.fillRect(lerp(Wc, halfRect.x, q), 0, Wc, Hc); else g.fillRect(0, lerp(Hc, halfRect.y, q), Wc, Hc); g.restore();
    }
    if (FL === 3 && eP > .9) { g.save(); g.globalAlpha = prog(eP, .9, 1) * (t < out0 ? 1 : 1 - eIO(prog(t, out0, ret1))); g.fillStyle = pal.c; g.fillRect(0, 0, Wc, Hc); g.restore(); }
    // --- the winning piece
    const slot = {x: c0.x + u * G.C.x + sh.x, y: c0.y + u * G.C.y + sh.y + (back ? dyB : 0)}, P = {x: lerp(slot.x, Pend.x, eP), y: lerp(slot.y, Pend.y, eP)};
    const col = tcDone ? pal.c : G.fill, pr = 1 - .06 * press;
    const S = {x: P.x, y: P.y, psi: lerp(G.psi0, 0, eP), sx: lerp(u, pl.sx, eP), sy: lerp(u, pl.sy, FL === 3 ? eP ** 2 : eP), depth: lifted * 3.2 * u + eP * Math.min(15, pl.sx * 2.1), col, press: m ? press : 0, a: m ? 1 : 1, edge: tcDone ? mix(pal.c, '#ffffff', .5) : PAPER, ew: eP > .02 ? 2.6 : 1.4};
    if (!m) { const a = prog(t, rel0 + 250, rel0 + 600) * (t < out0 ? 1 : 1 - prog(t, out0, out0 + 250)); S.a = a; S.psi = 0; S.sx = pl.sx; S.sy = pl.sy; S.x = Pend.x; S.y = Pend.y; S.depth = Math.min(15, pl.sx * 2.1); if (a <= 0) S.a = 0; }
    const map = drawSeg(g, G, S);
    // --- force 2: the winning segment engraved on its plate, huge, in the colours of the segment (none of the player's)
    if (FL === 2 && t >= piv1 - 100) {
      const q = m ? prog(t, piv1 - 100, piv1 + 40) : prog(t, rel0 + 600, rel0 + 800), pp = m ? lerp(1.18, 1, eOut5(prog(t - piv1, 0, 140))) : 1;
      txt(g, segLabel, pl.cx, pl.cy + labS * .02 + sh.y, labS, {fill: PAPER, stroke: INK, sw: .09, shadow: INK, sc: pp, a: q * outA * (m ? 1 : (t < out0 ? 1 : 0))});
    }
    // --- the planted dart, on the piece
    if (plateDart) {
      const e = m ? eP : (showFinal ? 1 : 0), b = {x: lerp(plateDart.x, endB.x, e), y: lerp(plateDart.y, endB.y, e)}, q = map(b.x, b.y), qn = t - nm0, ds = lerp(u, dsE, e);
      if (m || S.a > 0) { g.save(); g.globalAlpha *= m ? 1 : S.a; g.translate(q.x, q.y); g.scale(ds, ds); drawDart(g, 0, 0, FL === 3 ? PAPER : pal.c, {rot: m && qn > 0 && qn < 400 ? .14 * (1 - qn / 400) ** 2 * Math.sin(qn / 400 * TAU * 2.2) : 0}); g.restore(); }
    }
    if (FL === 3 && m && !back) drawParts(front);
    // --- the words
    const fin_ = (at, ms = 150) => (m ? 1 : prog(t, at, at + ms)) * (t >= at ? 1 : 0) * outA, pop = at => m ? lerp(1.16, 1, eOut5(prog(t - at, 0, 130))) : 1;
    if (t >= piv1 - 200) { const a = (m ? prog(t, piv1 - 200, piv1 - 60) : prog(t, piv1 - 200, piv1)) * outA; txt(g, call, colX, callY, callS, FL === 3 ? {fill: pal.i, a} : {fill: PAPER, stroke: INK, sw: .09, shadow: INK, a}); }
    if (t >= nm0) {
      const sc = pop(nm0), a = fin_(nm0);
      if (FL === 1) txt(g, name, nameCx(), nameY + pl.h * .02, nameS, {fill: PAPER, stroke: INK, sw: .08, sc, a, shadow: INK});
      else txt(g, name, colX, nameY, nameS, {fill: pal.i, sc, a});
    }
    if (t >= sub0) {
      const q = prog(t, sub0, sub0 + (m ? 220 : 150)), off = m ? (1 - eOut(q)) * 16 : 0;
      if (FL === 1) {
        const bw = (land ? W * .5 : W) * (m ? eOut5(prog(t, sub0, sub0 + 260)) : 1), x0 = land ? W : 0;
        g.save(); g.globalAlpha = outA * (m ? 1 : q); g.fillStyle = pal.c; if (land) g.fillRect(W - bw, subY - bandH / 2, bw, bandH); else g.fillRect(0, subY - bandH / 2, bw, bandH); g.restore();
        txt(g, GL, colX, subY + off, subS, {fill: pal.i, a: q * outA});
      } else txt(g, GL, colX, subY + off, subS, FL === 3 || FL === 2 ? {fill: pal.i, a: q * outA} : {fill: PAPER, a: q * outA});
    }
    if (line && t >= line0) { const q = prog(t, line0, line0 + (m ? 200 : 150)); txt(g, line, colX, lineY + (m ? (1 - eOut(q)) * 12 : 0), lineS, FL === 1 ? {fill: PAPER, stroke: INK, sw: .09, shadow: INK, a: q * outA} : {fill: pal.i, a: q * outA}); }
    function nameCx() { return pl.cx; }
  });
  cx.done(END);
}

// ---------- shared by double, triple, expr and win: the piece of the board that detaches ----------
const MG = document.createElement('canvas').getContext('2d');
const twm = (s, size, w = 800) => { MG.font = `${w} ${size}px ${FONT}`; return MG.measureText(s).width; };
const eB = (p, o = 1.4) => 1 + (o + 1) * (p - 1) ** 3 + o * (p - 1) ** 2;   // ease out with an overshoot o (1.4 = the eBack above)
const eInP = (p, k = 2.4) => p ** k;
// The piece of a segment (m 1..3, n 1..20 or 25): path in board units, centre C, orientation psi0 (0 = outer edge up), chord and height, outer edge
const segPiece = (m, n, rr = R.dIn) => {
  if (n === 25) {
    const r = m === 2 ? R.bull : R.obull;
    return {i: -1, k: -1, disc: r, path: new Path2D(DISC(r)), fill: m === 2 ? '#d0262f' : '#14894e', C: {x: 0, y: 0}, psi0: 0, chord: 2 * r, hu: 2 * r, r1: 0, r2: r, ytop: x => -Math.sqrt(Math.max(0, r * r - x * x))};
  }
  const i = Math.max(0, ORDER.indexOf(n)), q = board().q[i], k = m === 3 ? 1 : m === 2 ? 3 : rr < R.tIn ? 0 : 2, p = q.pieces[k], rc = (p.r1 + p.r2) / 2;
  return {i, k, q, path: p.path, fill: p.fill, C: {x: rc * Math.cos(q.am), y: rc * Math.sin(q.am)}, psi0: norm180(q.am + Math.PI / 2), chord: 2 * p.r2 * Math.sin(9 * RAD), hu: p.r2 - p.r1 * Math.cos(9 * RAD),
    r1: p.r1, r2: p.r2, ytop: x => -(Math.sqrt(p.r2 * p.r2 - x * x) - rc)};
};
// The piece drawn solid at screen centre S.x,S.y: psi = its rotation, sx,sy = scale along its own axes (so it can widen into a plate), depth = thickness in px, col = face
// Returns a map board point -> screen point, so that darts can ride on it
function drawSeg(g, G, S) {
  // S.flip (rad): the piece turns over about its own horizontal axis: edge-on at 90 degrees (the thickness shows), then its dark back
  const cf = S.flip ? Math.cos(S.flip) : 1, k = 1 - .07 * (S.press || 0), sx = S.sx * k, sy = S.sy * k * (cf >= 0 ? Math.max(cf, .035) : Math.min(cf, -.035)), d = S.depth * (1 + .9 * Math.abs(Math.sin(S.flip || 0))), n = Math.max(1, Math.ceil(d));
  if (cf < 0) S = {...S, col: darker(S.col, .55)};
  const xf = () => { g.translate(S.x, S.y); g.rotate(S.psi); g.scale(sx, sy); g.rotate(-G.psi0); g.translate(-G.C.x, -G.C.y); };
  g.save(); g.globalAlpha *= S.a ?? 1;
  if (d > .3) {
    g.save(); g.translate(d * 1.5, d * 2.3); xf(); g.fillStyle = 'rgba(0,0,0,.5)'; g.fill(G.path); g.restore();
    for (let j = n; j >= 1; j--) { g.save(); g.translate(.58 * d * j / n, .82 * d * j / n); xf(); g.fillStyle = darker(S.col, .62); g.fill(G.path); g.restore(); }
  }
  g.save(); xf(); g.fillStyle = S.col; g.fill(G.path);
  g.strokeStyle = S.edge ?? PAPER; g.lineWidth = (S.ew ?? 2.4) / Math.sqrt(Math.abs(sx * sy)); g.lineJoin = 'round'; g.stroke(G.path);
  if (S.press > .01) { g.globalAlpha *= .4 * S.press; g.fillStyle = '#000'; g.fill(G.path); }
  g.restore(); g.restore();
  return (bx, by) => {
    const vx = bx - G.C.x, vy = by - G.C.y, c = Math.cos(-G.psi0), s = Math.sin(-G.psi0), a = (vx * c - vy * s) * sx, b = (vx * s + vy * c) * sy, c2 = Math.cos(S.psi), s2 = Math.sin(S.psi);
    return {x: S.x + a * c2 - b * s2, y: S.y + a * s2 + b * c2};
  };
}
// The empty socket of a piece (board units): dark, with the wires that stay in place
const wireOf = G => G.disc ? new Path2D(`M${G.disc} 0A${G.disc} ${G.disc} 0 1 0 ${-G.disc} 0A${G.disc} ${G.disc} 0 1 0 ${G.disc} 0Z`)
  : new Path2D([G.r1, G.r2].map(r => `M${pt(r, G.q.a0)}A${r} ${r} 0 0 1 ${pt(r, G.q.a1)}`).join('') + [G.q.a0, G.q.a1].map(a => `M${pt(G.r1, a)}L${pt(G.r2, a)}`).join(''));
function drawHole(g, G, wire) {
  g.save(); g.fillStyle = '#03050a'; g.fill(G.path);
  g.save(); g.clip(G.path); g.strokeStyle = 'rgba(246,247,249,.3)'; g.lineWidth = 3.2; g.stroke(G.path); g.restore();
  g.strokeStyle = WIRE; g.lineWidth = 1.2; g.globalAlpha = .95; g.stroke(wire); g.restore();
}
// The wires around the socket twang once: they shift sideways, damped (amp in board units)
function twang(g, G, amp) {
  if (Math.abs(amp) < .05) return;
  g.save(); g.strokeStyle = PAPER; g.lineWidth = 1.5; g.lineCap = 'butt';
  if (G.disc) { g.beginPath(); g.arc(0, 0, G.disc + amp, 0, TAU); g.stroke(); }
  else {
    [G.r1, G.r2].forEach((r, j) => { g.beginPath(); g.arc(0, 0, r + amp * (j ? 1 : -1), G.q.a0, G.q.a1); g.stroke(); });
    [[G.q.a0, 1], [G.q.a1, -1]].forEach(([a, sg]) => { const dx = -Math.sin(a) * amp * sg, dy = Math.cos(a) * amp * sg; g.beginPath(); g.moveTo(G.r1 * Math.cos(a) + dx, G.r1 * Math.sin(a) + dy); g.lineTo(G.r2 * Math.cos(a) + dx, G.r2 * Math.sin(a) + dy); g.stroke(); });
  }
  g.restore();
}
// Pad mode: the real board is hidden, the scene draws its own, centred (a = opacity)
const padBoard = (g, c0, u, rimCol, a) => { if (a <= 0) return; const B = board(); g.save(); g.globalAlpha *= a; g.translate(c0.x, c0.y); g.scale(u, u); drawBack(g, rimCol); drawHub(g); B.q.forEach(q => drawQ(g, q, {})); g.restore(); };

// The screen for a short scene: the zone opposite to the segment (the other half of the screen in portrait, the side away from the board in landscape), above "Raté" and "Annuler"
function zoneOf(cx, c0, u, pad = 36) {
  const W = cx.W, H = cx.H, Hh = H - barH(), land = W > H * 1.15, M = 10, P = {x: c0.x + u * (cx.x ?? 0), y: c0.y + u * (cx.y ?? 0)}, ru = u * R.rim;
  const tops = ['missBtn', 'undoBtn'].map(i => document.getElementById(i)?.getBoundingClientRect().top).filter(v => v > 40), bot = Math.min(Hh, ...tops);
  let zone;
  if (land) { const bx = c0.x + ru + 14; zone = c0.x < W / 2 ? {x: bx, y: M, w: W - bx - M, h: bot - 2 * M} : {x: M, y: M, w: c0.x - ru - 14 - M, h: bot - 2 * M}; }
  else {
    const up = P.y - pad - M, down = bot - M - (P.y + pad), low = P.y <= c0.y + 8, pref = low ? down : up, other = low ? up : down, flip = pref < 170 && other > pref * 1.15 || other > pref * 1.6;
    zone = (low ? flip : !flip) ? {x: M, y: M, w: W - 2 * M, h: up} : {x: M, y: P.y + pad, w: W - 2 * M, h: down};
  }
  return {W, H, Hh, land, M, P, c0, ru, zone, bot};
}

// ---------- double and triple: the touched segment itself lifts out of the board ----------
// One strike = one note = the piece jumps one notch bigger and the number written on it changes (2 strikes for a double, 3 for a triple, on the clock of cx.strike).
// Then it holds, goes back into its socket with a clack, and the wires around it twang once. The empty socket shows while it is away.
// Level 1: small hop beside the socket. 2: bigger, still the segment's colour. 3: upright plate in the player's colour in the free half. 4: wide plate; at every strike a wave
// runs round the whole ring (each piece rises towards us, thick, then falls back), the last one the strongest.
// Variant 1 (levels 1 and 2): the piece leaves sideways and tumbles over itself at every hop, its edge showing, instead of hopping towards the centre.
// A: first strike (ms), H: length of one hop, ov: overshoot, rt: flight back, vib: time left after the clack, dep: thickness (px), g0: how far it has travelled at the first strike
const LV = {
  1: {A: 110, H: 150, ov: 1.9, rt: 90,  vib: 90,  dep: 4,  f0: .74, g0: 1,   ds: 1, tw: .12, wr: .3},
  2: {A: 120, H: 170, ov: 1.7, rt: 110, vib: 170, dep: 6,  f0: .62, g0: .55, ds: 1.2, tw: .33, wr: .52},
  3: {A: 150, H: 190, ov: 1.3, rt: 140, vib: 250, dep: 9, f0: .5,  g0: .45, ds: 1.2,  tw: .6,  wr: .72},
  4: {A: 190, H: 220, ov: 1.0, rt: 170, vib: 380, dep: 12, f0: .42, g0: .35, ds: 1,  tw: .86, wr: 1}
};
function hit(cx) {
  const L = cx.force.level, K = LV[L], m = !cx.rm, len = cx.len, pal = cx.pal(cx.who), tot = cx.total, n = tot.length, line = cx.line ? String(cx.line).toUpperCase() : '';
  const vr = L <= 2 && cx.variant === 1;
  const {vis, c0, u} = placement(cx), G = segPiece(cx.m, cx.n, Math.hypot(cx.x, cx.y)), wire = wireOf(G), Z = zoneOf(cx, c0, u, Math.max(22, G.hu * u / 2 + 12)), {W, land, M, P, zone, bot} = Z;
  const rimCol = getComputedStyle(cx.svg.querySelector('.rim')).stroke || pal.t;
  const mine = vis ? cx.darts.find(d => Math.abs(d.x - cx.x) < .5 && Math.abs(d.y - cx.y) < .5) : null, real = !!mine;
  const Wref = land ? zone.w : W - 2 * M, Cs = {x: c0.x + u * G.C.x, y: c0.y + u * G.C.y}, r2 = twm('00', 100) / 100;
  const rr = Math.max(...tot.map(s => twm(String(s), 100) / 100)) + .09;       // widest total per unit of font size, outline included
  // ----- sizes. F = font size of the total at the last strike. The four levels hang on F4, so that a tight half never makes force 4 smaller than force 3
  const Fl = lv => clamp(Wref * [.052, .066, .08, .085][lv - 1], 18, 36), lg = 3, ds = lv => LV[lv].ds * u;
  // The line under the plate: capitals 26 px high at least (a 37 px body), the same at every force; two lines when one is too wide for that (or one line shrunk to fit if two would not do)
  const emOf = s => twm(s, 100) / 100 + .09, one = line ? Wref / emOf(line) : 0, two = line && one < Math.min(26 / CAP, zone.h * .2) ? splitName(line) : [line];
  const lns = two.length > 1 && Wref / Math.max(...two.map(emOf)) > one * 1.05 ? two : [line], LF = line ? Math.min(26 / CAP, zone.h * .2, Wref / Math.max(...lns.map(emOf))) : 0, lineH = () => line ? LF * 1.12 * lns.length : 0;
  const HK = lv => G.disc || lv < 4 ? 1.02 : .84, sp = lv => 2.3 * LV[lv].dep;  // plate height per font size (force 4 hugs its number); room kept for the shadow
  const below = lv => Math.max(line ? lg + lineH() : 0, sp(lv));              // under the plate: the line, or the room of its shadow (the line is written over it)
  const rise = lv => Math.max(0, 61 * ds(lv) - 14);                              // dart on the top edge: it rises above it
  // The dart stands at the bottom left of a plate, the total sits right of it (the plate narrows towards its inner edge): never one over the other
  const rho = G.disc ? 1 : G.r1 / G.r2, hw = (w, yf) => w / 2 * (1 - (1 - rho) * yf);
  const laneOf = (w, h, dd) => { const tx = -hw(w, .9) + 10; return {tx, ty: .4 * h, dr: tx + 48 * dd + 4, xr: hw(w, .9) - 5}; };
  const laneF = (w, dd) => { const l = laneOf(w, 0, dd); return Math.max(0, (l.xr - l.dr) / rr); };
  const Fmax = (lv, tm) => {
    const Fh = Math.min((zone.h - below(lv) - (tm ? rise(lv) : 0)) / HK(lv), Z.Hh * .5), Wc = Wref;   // (a single digit never makes a plate taller than half the screen)
    if (G.disc) return Math.min(Fh, Wref * .86 / r2);
    return Math.min(Fh, tm || !real ? Wc * .9 / rr : laneF(Wc, ds(lv)));
  };
  const tm = real && (G.disc || Fmax(4, true) > Fmax(4, false)), lane = real && !tm && !G.disc;   // tm: the dart stands on the top edge; lane: at the bottom left
  const F4 = Fmax(4, tm);
  let F = Math.max(18, L === 4 ? F4 : Math.min(Wref * K.tw / r2, F4 * K.wr)); if (L === 3) F = Math.min(F, Math.max(18, Fmax(3, tm)));
  // forces 3 and 2 stay smaller than the force 4 of the other pack (C's force 4 total is .25 to .38 of its zone high): the weight of a force is the same whoever plays it
  if (L === 3) F = Math.min(F, .2 * zone.h / CAP); else if (L === 2) F = Math.min(F, .15 * zone.h / CAP);
  let Wp, Hp = HK(L) * F;
  if (L === 4) Wp = Wref;
  else if (L === 3) { Wp = lane ? Wref * .98 : Math.min(Wref * .96, Math.max(Wref * .74, F * rr / .72)); if (lane) for (let w = Wref * .66; w <= Wref * .98; w += 3) if (laneF(w, ds(3)) >= F) { Wp = w; break; } }
  else Wp = F * r2 / (L === 2 ? .72 : .7);
  if (G.disc) { const D = Math.min(Hp, Wp); Wp = Hp = D; F = D * .66 / r2; }
  // ----- where it ends up
  let dest;
  const lineAbove = L <= 2 && P.y > c0.y + 8;
  if (L >= 3) {
    const rs = tm ? rise(L) : 0, gh = rs + Hp + (line ? lg + lineH() : 0), blk = Math.max(gh, rs + Hp + sp(L)), y0 = zone.y + (zone.h - blk) / 2 + rs;
    dest = {x: land ? zone.x + zone.w / 2 : W / 2, y: y0 + Hp / 2};
  } else {
    let vx = c0.x - P.x, vy = c0.y - P.y; const vl = Math.hypot(vx, vy); if (vl < 4) { vx = 0; vy = -1; } else { vx /= vl; vy /= vl; }
    const lh = line ? lineH() + 6 : 0, place = (ax, ay) => {
      const off = L === 1 ? (Math.abs(ax) * Wp / 2 + Math.abs(ay) * Hp / 2) * (vr ? 1.9 : .85) : Math.abs(ax) * Wp / 2 + Math.abs(ay) * Hp / 2 + 14 + (G.disc ? 8 * u : 0);
      return {x: clamp(Cs.x + ax * off, M + Wp / 2, W - M - Wp / 2), y: clamp(Cs.y + ay * off, M + Hp / 2 + (lineAbove ? lh : 0), bot - M - Hp / 2 - (lineAbove ? 0 : lh))};
    };
    if (vr) { const a = place(-vy, vx), b = place(vy, -vx); dest = Math.hypot(a.x - Cs.x, a.y - Cs.y) >= Math.hypot(b.x - Cs.x, b.y - Cs.y) ? a : b; }   // sideways, towards the side with more room
    else dest = place(vx, vy);
  }
  // ----- the stages: one per strike, each a notch bigger and nearer to the destination, and a turn nearer to the horizontal (one way only: the last is straight, the one before at 12 degrees at most)
  const fr = k => n > 1 ? k / (n - 1) : 1, f = k => lerp(K.f0, 1, fr(k)), gk = k => lerp(K.g0, 1, fr(k)), o0 = G.psi0;
  // first strike: the origin angle, snapped to a plain horizontal (within 50 degrees of it) or a plain vertical, never a tilted diamond; then 12 degrees at most; then straight
  const hz = Math.abs(o0) > Math.PI / 2 ? Math.sign(o0) * Math.PI : 0, d0 = o0 - hz, a0 = Math.abs(d0) <= 50 * RAD ? hz + d0 * .3 : hz + Math.sign(d0) * 90 * RAD;
  const ang = k => k === n - 1 ? 0 : k === n - 2 && n > 2 ? Math.sign(o0) * Math.min(Math.abs(o0), 12 * RAD) : a0;
  const stage = Array.from({length: n}, (_, k) => ({x: lerp(Cs.x, dest.x, gk(k)), y: lerp(Cs.y, dest.y, gk(k)), w: Wp * f(k), h: Hp * f(k), psi: ang(k), d: K.dep * lerp(.55, 1, fr(k)), e: (k + 1) / n}));
  const base = {x: Cs.x, y: Cs.y, w: G.chord * u, h: G.hu * u, psi: o0, d: 0, e: 0}, KEYS = ['x', 'y', 'w', 'h', 'psi', 'd', 'e'];
  const ts = cx.strike(n, L, {at: K.A}), tSlam = len - K.vib, tRet = tSlam - K.rt, flipK = L === 3 ? n - 1 : L === 4 ? Math.min(1, n - 1) : 99;
  const hop = (t, k) => prog(t, ts[k] - .45 * K.H, ts[k] + .55 * K.H);
  const stateAt = t => {
    const s = {...base}; let prev = base, bump = 0;
    stage.forEach((st, k) => { const p = hop(t, k), e = eB(p, K.ov); for (const q of KEYS) s[q] += (st[q] - prev[q]) * e; prev = st; bump += Math.sin(Math.PI * p); });
    s.d += K.dep * .5 * bump;
    if (L >= 3) {   // the overshoot of a hop never takes a plate across the edge of its zone (and so of the screen)
      const cw = hop(t, 0), w = Math.min(s.w, zone.w), h = Math.min(s.h, zone.h);   // (faded in with the first hop, the plate starts on its segment)
      s.x = lerp(s.x, clamp(s.x, zone.x + w / 2, zone.x + zone.w - w / 2), cw); s.y = lerp(s.y, clamp(s.y, zone.y + h / 2, zone.y + zone.h - h / 2), cw); s.w = lerp(s.w, w, cw); s.h = lerp(s.h, h, cw);
    }
    const dr = 1 + .02 * eIO(prog(t, ts[n - 1] + K.H, tRet)); s.w *= dr; s.h *= dr;   // a long hold is never frozen: the piece swells by 2 % while it waits
    const ret = eInP(prog(t, tRet, tSlam)); if (ret > 0) for (const q of KEYS) s[q] = lerp(s[q], base[q], ret);
    s.ret = ret; return s;
  };
  // the dart rides on the piece; on a plate it moves to the bottom left (lane) or to its top edge
  const dsE = ds(L), topTip = (() => {
    if (!tm || L < 3) return null;
    const sxF = Wp / G.chord, syF = Hp / G.hu, dx = -.3 * Wp, dy = -Hp / 2 + 1.8 * syF, xt = dx / sxF, yt = dy / syF, c = Math.cos(G.psi0), s = Math.sin(G.psi0);
    return {x: G.C.x + xt * c - yt * s, y: G.C.y + xt * s + yt * c};
  })();
  // ----- the ring that heaves behind a force 4: at each strike, from the touched piece both ways round, one by one; the last wave is the strongest
  const kr = G.disc || cx.m === 2 ? 3 : 1, i0 = G.i < 0 ? 0 : G.i, ringD = j => Math.min((j - i0 + 20) % 20, (i0 - j + 20) % 20);
  const wAmp = k => n > 1 ? lerp(.6, 1, k / (n - 1)) : 1, waveLam = (j, t) => {
    let lam = 0; ts.forEach((tk, k) => { const p = prog(t, tk + 10 + ringD(j) * 36, tk + 10 + ringD(j) * 36 + 360), v = p <= 0 || p >= 1 ? 0 : p < .3 ? eOut(p / .3) : 1 - eIO((p - .3) / .7); lam = Math.max(lam, v * wAmp(k)); });
    return lam;
  };
  // ----- sounds and hand-over
  const sd = cx.snd;
  sd.noise({at: tSlam, dur: 40, f: 2200, q: 2.4, vol: .12 + .04 * L}); sd.tone({at: tSlam, f: 160, to: 70, dur: 110, vol: .16 + .06 * L});
  if (L === 4) ts.forEach((tk, k) => { for (let j = 1; j <= 3; j++) sd.noise({at: tk + 40 + j * 90, dur: 30, f: 1500 + j * 450, q: 2, vol: .05 + .03 * wAmp(k)}); });
  cx.at(tSlam, () => { if (L >= 3) cx.vibrate([20]); });
  if (real && m) { cx.style(mine.el, {visibility: 'hidden'}); cx.at(tSlam, () => cx.style(mine.el, {visibility: 'visible'})); }
  const flights = L >= 3 ? PAPER : pal.c;
  cx.canvas((g, t) => {
    const sh = shake(t, real && m), s = m ? stateAt(t) : {...stage[n - 1], ret: 0}, vs = L >= 3 ? [.38, .55][L - 3] : 0;
    const veil = m ? vs * eOut(prog(t, ts[0] - 40, ts[0] + 160)) * (1 - s.ret) : vs * (t > ts[0] && t < tRet ? 1 : 0), fade = m ? 1 : (t < ts[0] ? 0 : t < ts[0] + 120 ? prog(t, ts[0], ts[0] + 120) : t > tRet ? 1 - prog(t, tRet, tRet + 120) : 1);
    if (!vis) padBoard(g, c0, u, rimCol, eOut(prog(t, 0, 200)) * (1 - prog(t, len - 150, len)));
    // ----- anchored to the board
    g.save(); g.translate(c0.x + sh.x, c0.y + sh.y); g.rotate(sh.r); g.scale(u, u);
    if (veil > .005) { g.fillStyle = `rgba(4,6,10,${veil})`; g.beginPath(); g.arc(0, 0, R.rim + 3, 0, TAU); g.fill(); }
    if (L === 4 && m) {   // the ring heaves: every piece rises towards us (1.35 about its centre), thick, hard shadow, then falls back
      const ws = []; for (let j = 0; j < 20; j++) { const lam = waveLam(j, t); if (lam > .01 && !(j === G.i && kr === G.k)) ws.push([lam, j]); }
      ws.sort((a, b) => a[0] - b[0]).forEach(([lam, j]) => {
        const q = board().q[j], pc = q.pieces[kr], rc = (pc.r1 + pc.r2) / 2, cxm = rc * Math.cos(q.am), cym = rc * Math.sin(q.am);
        g.save(); g.fillStyle = '#03050a'; g.fill(pc.path); g.restore();
        g.save(); g.translate(cxm + Math.cos(q.am) * 7 * lam, cym + Math.sin(q.am) * 7 * lam); const k = 1 + .4 * lam; g.scale(k, k); g.translate(-cxm, -cym);
        g.save(); g.translate(3 * lam, 4.5 * lam); g.fillStyle = 'rgba(0,0,0,.55)'; g.fill(pc.path); g.restore();
        slab(g, pc.path, 8 * lam, darker(pc.fill, .62)); g.fillStyle = mix(pc.fill, '#ffffff', .2 * lam); g.fill(pc.path); g.strokeStyle = PAPER; g.lineWidth = 1.7; g.stroke(pc.path); g.restore();
      });
    }
    if (m && t < tSlam + 8) drawHole(g, G, wire);
    if (m && t >= tSlam) { const tau = t - tSlam, a = [1.4, 1.8, 2.4, 3.2][L - 1] * Math.exp(-tau / 70) * Math.cos(tau * .1); if (tau < K.vib) twang(g, G, a); }
    g.restore();
    // ----- the piece
    if (t < tSlam || !m) {
      const last = Math.max(-1, ...ts.map((x, k) => t >= x ? k : -1));
      const pk = m ? eOut(prog(t, 0, ts[0] - .45 * K.H)) * (1 - eIO(prog(t, ts[0] - .45 * K.H, ts[0] - .2 * K.H))) : 0;
      const face = (last >= flipK && s.ret < .4) ? pal.c : G.fill;
      const sxk = s.w / G.chord, syk = s.h / G.hu, px = s.x + sh.x * (1 - hop(t, 0)), py = s.y + sh.y * (1 - hop(t, 0)), th = vr && m ? TAU * ts.slice(1).reduce((a, tk, k) => a + eIO(prog(t, tk - .85 * (tk - ts[k]), tk + 15)), 0) : 0;   // one full tumble before each next strike: it always lands face up
      const map = drawSeg(g, G, {x: px, y: py, psi: s.psi, sx: sxk, sy: syk, depth: s.d, col: face, press: pk, a: fade, flip: vr ? th : undefined});
      const cp = Math.cos(s.psi), sp_ = Math.sin(s.psi), at = (ox, oy) => ({x: px + ox * cp - oy * sp_, y: py + ox * sp_ + oy * cp});
      const ed = lane && L >= 3 ? eB(hop(t, 0), K.ov) * (1 - s.ret) : s.e, dd = lerp(u, dsE, ed), ln = lane && L >= 3 ? laneOf(s.w, s.h, dd) : null;
      // the dart
      if (real && m) {
        const b = topTip ? {x: lerp(cx.x, topTip.x, s.e), y: lerp(cx.y, topTip.y, s.e)} : {x: cx.x, y: cx.y}, q0 = map(b.x, b.y), q = ln ? (tp => ({x: lerp(q0.x, tp.x, ed), y: lerp(q0.y, tp.y, ed)}))(at(ln.tx, ln.ty)) : q0;
        g.save(); g.globalAlpha *= fade; g.translate(q.x, q.y); g.scale(dd, dd); drawDart(g, 0, 0, flights, {rot: wobble(t, m) * (1 - ed)}); g.restore();
      }
      // the total: one style all along (white, ink outline), at the same place relative to the plate
      if (last >= 0 && s.ret < .5) {
        let Fk = F * s.w / Wp, c = {x: px, y: py + Fk * .02};
        if (ln) { Fk = Math.max(0, Math.min(Fk, (ln.xr - ln.dr) / rr)); const nw = Fk * rr; c = at(Math.min(ln.xr - nw / 2, Math.max(0, ln.dr + nw / 2)), 0); c.y += Fk * .02; }
        const p = t - ts[last], sc = m ? lerp(1.3, 1, eOut5(prog(p, 0, 130))) : 1, a = fade * (1 - prog(s.ret, .2, .5));
        const cf = Math.cos(th);   // the number is painted on the face: it tumbles with the piece
        if (Fk > 6 && cf > .04) { g.save(); g.translate(0, py); g.scale(1, cf); g.translate(0, -py); txt(g, String(tot[last]), c.x, c.y, Fk, {fill: PAPER, stroke: INK, sw: .09, shadow: INK, sc, a}); g.restore(); }
      }
      // the one line of text, glued under the plate
      if (line && last >= 0 && s.ret < .3) {
        const q = prog(t - ts[n - 1], 0, 120), yy = L >= 3 ? dest.y + Hp / 2 + lg + lineH() / 2 : lineAbove ? dest.y - Hp / 2 - 6 - lineH() / 2 : dest.y + Hp / 2 + 6 + lineH() / 2;
        lns.forEach((ln, i) => {
          const fs = fitInk(g, ln, Wref, LF), hw = fs * tw(g, ln, 100) / 100 / 2, lx = clamp(dest.x, (land ? zone.x : M) + hw, (land ? zone.x + zone.w : W - M) - hw);
          if (q > 0) txt(g, ln, lx, yy + (i - (lns.length - 1) / 2) * LF * 1.12, fs, {fill: PAPER, stroke: INK, sw: .09, shadow: INK, a: q * (1 - prog(s.ret, .1, .3))});
        });
      }
    }
  });
  cx.done(len);
}

// ---------- expr: engraved on the black number ring, which turns one notch; the band unrolls into a big plate ----------
// A strip of the ring (its own length, thickness and curvature) straightens and grows until it reads from 2 m; the gloss is written under it; then it rolls back into the ring.
// The gloss is engraved in the same plate, under the name (nothing is written over the app). Complete at 600 ms, held 750 ms at least. Level 1..4 sets the thickness, and from 3 the colour.
// "Bed and breakfast" serves its second line like a tray, "Bag of nails" rattles.
const EX = {1: {share: .86, dep: 5}, 2: {share: .88, dep: 7}, 3: {share: .9, dep: 9}, 4: {share: .9, dep: 12}};   // share of the width taken by the plate, all levels
const splitName = s => {   // best balanced split in two lines, or the whole
  const w = s.split(' '); if (w.length < 2) return [s]; let best = null;
  for (let i = 1; i < w.length; i++) { const a = w.slice(0, i).join(' '), b = w.slice(i).join(' '), k = Math.max(a.length, b.length); if (!best || k < best.k) best = {k, l: [a, b]}; }
  return best.l;
};
// Characters laid along the strip's centre line (curvature kap, 1/px), at normal offset d, centred on s = 0
function bandText(g, str, size, kap, d, o = {}) {
  g.font = `800 ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; kap = Math.max(kap, 1e-4);
  const ls = size * .035, ws = [...str].map(ch => g.measureText(ch).width + ls), tot = ws.reduce((a, b) => a + b, 0); let s = -tot / 2;
  const by = size * CAP / 2, pass = (dx, dy, col) => {
    g.fillStyle = col; let ss = -tot / 2;
    [...str].forEach((ch, i) => { const sc = ss + ws[i] / 2, th = kap * sc, x = Math.sin(th) / kap + d * Math.sin(th), y = (1 - Math.cos(th)) / kap - d * Math.cos(th);
      g.save(); g.translate(x + dx, y + dy); g.rotate(th); g.fillText(ch, 0, by); g.restore(); ss += ws[i]; });
  };
  if (o.shadow) pass(size * .035, size * .05, o.shadow);
  pass(0, 0, o.fill ?? '#f3efe2');
  return tot;
}
function expr(cx) {
  const {name, sub, id} = cx.expr, L = clamp(Math.round(cx.expr.level) || 1, 1, 4), K = EX[L], m = !cx.rm, len = cx.len, pal = cx.pal(cx.who);
  const {vis, c0, u} = placement(cx), rimCol = getComputedStyle(cx.svg.querySelector('.rim')).stroke || pal.t, Z = zoneOf(cx, c0, u), {W, land, M, zone} = Z;
  const Wref = land ? zone.w : W - 2 * M, up = String(name).toUpperCase(), sp = 2.3 * K.dep;
  // ----- the final plate: one or two lines of name, the gloss under them, all in the plate
  const subS = String(sub || ''), Wp = Wref * K.share, widthOf = (s, F) => twm(s, F) + F * .035 * s.length, TOP = .2, BOT = .2, GAP = .1, LH = .95;
  const fitLines = ls => {
    const F0 = Wp * .92 / Math.max(...ls.map(s => widthOf(s, 100) / 100)), Fh = (zone.h - sp - 6) / (TOP + BOT + LH * ls.length + (subS ? GAP + .42 : 0));
    return {ls, F: Math.min(F0, Fh, Wref * .34)};
  };
  let lay = fitLines([up]); const two = splitName(up); if (two.length === 2) { const t = fitLines(two); if (t.F > lay.F * 1.25) lay = t; }
  const {ls, F} = lay, subF = subS ? Math.min(F * .38, fitInk(MG, subS, Wp * .9, 999)) : 0, plateH = F * (TOP + BOT + LH * ls.length) + (subS ? F * GAP + subF * 1.1 : 0);
  const sag = Math.min(.04 * Wp, 16), kap1 = 8 * sag / (Wp * Wp), gh = plateH + sag;
  const dest = {x: land ? zone.x + zone.w / 2 : W / 2, y: zone.y + (zone.h - sp - gh) / 2 + plateH / 2};
  // ----- the strip as it sits on the ring (top of the ring), engraved with the whole name on one line
  const rc = (R.dOut + R.num) / 2, Pr = {x: c0.x, y: c0.y - rc * u}, h0 = (R.num - R.dOut) * u, kap0 = 1 / (rc * u), f0 = h0 * .62 / CAP;
  const oneF = Math.min(F, Wp * .92 / (widthOf(up, 100) / 100)), L0 = Math.max(twm(up, f0) + f0 * .035 * up.length + 26, 110), reflow = ls.length > 1;
  const ts = cx.strike(2, L, {at: 130, gap: 300}), tC = len - 250, TURN = 18 * RAD, T1 = 440;   // T1: the plate is up; the gloss and the tray follow within 160 ms
  const sd = cx.snd; sd.noise({at: 0, dur: 50, f: 2600, q: 3, vol: .12}); sd.noise({at: T1, dur: 40, f: 1800, q: 2.5, vol: .14}); sd.tone({at: T1, f: 150, to: 70, dur: 120, vol: .2});
  sd.noise({at: tC + 200, dur: 40, f: 2200, q: 2.5, vol: .12});
  const poly = (kap, Lc, h) => {   // the strip as a path around its centre point, curving down on both sides
    const p = new Path2D(), N = 36, pt = (s, d) => { const th = kap * s; return [Math.sin(th) / kap + d * Math.sin(th), (1 - Math.cos(th)) / kap - d * Math.cos(th)]; };
    for (let i = 0; i <= N; i++) { const [x, y] = pt(-Lc / 2 + Lc * i / N, h / 2); i ? p.lineTo(x, y) : p.moveTo(x, y); }
    for (let i = N; i >= 0; i--) { const [x, y] = pt(-Lc / 2 + Lc * i / N, -h / 2); p.lineTo(x, y); }
    p.closePath(); return p;
  };
  const face = L >= 4 ? pal.c : '#101216', ink = L >= 4 ? pal.i : '#f3efe2', edge = L === 3 ? pal.c : PAPER;
  cx.canvas((g, t) => {
    const tt = m ? t : 1e5, sh = shake(t, false);
    if (!vis) padBoard(g, c0, u, rimCol, eOut(prog(t, 0, 200)) * (1 - prog(t, len - 150, len)));
    const eo = m ? eB(prog(t, 140, T1), 1.1) : 1, ec = m ? eInP(prog(t, tC, len - 40), 2) : 0, e = eo * (1 - ec), fadeA = m ? 1 : prog(t, 0, 150) * (1 - prog(t, len - 150, len));
    // the number ring: it turns one notch, its numbers fade, and come back when the strip rolls in
    if (m) {
      const rot = TURN * eIO(prog(t, 0, 240)) * (1 - eIO(prog(t, tC, len - 40))), na = (1 - prog(t, 90, 300)) + prog(t, tC + 120, len - 20);
      g.save(); g.translate(c0.x, c0.y); g.scale(u, u);
      g.fillStyle = BACK; g.beginPath(); g.arc(0, 0, R.num, 0, TAU); g.arc(0, 0, R.dOut, 0, TAU, true); g.fill('evenodd');
      if (na > .01) { g.font = `800 25px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = `rgba(243,239,226,${clamp(na)})`; board().q.forEach(q => { const a = rot, x = q.lx * Math.cos(a) - q.ly * Math.sin(a), y = q.lx * Math.sin(a) + q.ly * Math.cos(a); g.fillText(q.n, x, y); }); }
      g.restore();
    }
    // the strip
    const Lc = lerp(L0, Wp, e), h = lerp(h0, plateH, e), kap = lerp(kap0, kap1, clamp(e) ** .6);
    const lift = m ? eOut(prog(t, 60, 260)) * (1 - ec) : 1, depth = K.dep * lift, pos = {x: lerp(Pr.x, dest.x, e), y: lerp(Pr.y, dest.y, e)};
    if (id === 'nails' && m && t > T1 && t < tC) { const age = t - T1, k = Math.exp(-age / 200); pos.x += Math.sin(age * .09) * 4 * k; }
    const P = poly(kap, Lc, h), edgeA = m ? prog(t, 30, 160) * (1 - prog(ec, .6, 1)) : 1;
    const dr = m ? 1 + .02 * eIO(prog(t, T1, tC)) : 1;   // a long hold is never frozen: the plate swells by 2 % while it waits
    g.save(); g.globalAlpha *= fadeA; g.translate(pos.x, pos.y); g.scale(dr, dr);
    if (depth > .3) {
      g.save(); g.translate(depth * 1.5, depth * 2.3); g.fillStyle = 'rgba(0,0,0,.5)'; g.fill(P); g.restore();
      const n = Math.ceil(depth); for (let j = n; j >= 1; j--) { g.save(); g.translate(.58 * depth * j / n, .82 * depth * j / n); g.fillStyle = darker(face, .5); g.fill(P); g.restore(); }
    }
    g.fillStyle = face; g.fill(P); g.save(); g.globalAlpha *= edgeA; g.strokeStyle = edge; g.lineWidth = L === 3 ? 3.2 : 2.4; g.lineJoin = 'round'; g.stroke(P); g.restore();
    // the engraving: the whole name on one line at first, then the final lines
    const ta = m ? prog(t, 40, 200) * (1 - prog(ec, .4, .9)) : 1, x = reflow ? prog(e, .4, .55) : 1, fs1 = lerp(f0, oneF, clamp(e)), fsN = lerp(f0, F, clamp(e));
    const sty = {fill: ink, shadow: L >= 4 ? null : INK};
    const dTop = fs => h / 2 - TOP * fs, dName = fs => dTop(fs) - LH * fs / 2;   // the gloss takes the bottom of the plate: the name sits at the top
    if (reflow ? x < 1 : true) { g.save(); g.globalAlpha *= ta * (reflow ? 1 - x : 1); bandText(g, up, fs1, kap, subS ? lerp(0, dName(fs1), prog(e, .15, .7)) : 0, sty); g.restore(); }
    if (reflow && x > 0) {
      ls.forEach((s, i) => {
        const d = subS ? dTop(fsN) - LH * fsN * (i + .5) : ((ls.length - 1) / 2 - i) * fsN * .98; let dy = 0, a = 1;
        if (id === 'bnb' && i === 1 && m) { const p = prog(t, 330, 580), bk = 1 - (1 - p) ** 3 * Math.cos(p * 9); dy = (1 - bk) * 46; a = prog(t, 310, 370); }
        g.save(); g.globalAlpha *= ta * x * a; if (id === 'bnb' && i === 1 && m) { g.clip(P); }
        g.translate(0, dy); bandText(g, s, fsN, kap, d, sty); g.restore();
      });
    }
    // the gloss: engraved in the plate, under the name
    if (subS) {
      const ga = m ? prog(t, 360, 480) * (1 - prog(ec, .3, .7)) : 1, sF = subF * clamp(e);
      if (ga > .01 && sF > 6) { g.save(); g.globalAlpha *= ga; bandText(g, subS, sF, kap, -h / 2 + BOT * fsN + sF * .55, {fill: ink, shadow: L >= 4 ? null : INK}); g.restore(); }
    }
    g.restore();
  });
  cx.done(len);
}

PACKS.a = {name: 'Cible', s180, tense, win, lead, double: hit, triple: hit, expr};
})();
