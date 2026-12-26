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
    return {land: true, qs, qx: W * .19, qy: H * .5, tx: W * .64, ty: H * .4, tw: W * .6, tmaxH: H * .56, bandY: H * .84, bandH: H * .22, bandX0: W * .36, nx: W * .68, nw: W * .58};
  }
  const qs = Math.min(H * .56 / 182, W * .6 / 53);
  return {land: false, qs, qx: W / 2, qy: H * .06 + 91 * qs, tx: W / 2, ty: H * .66, tw: W * .94, tmaxH: H * .3, bandY: H * .885, bandH: H * .15, bandX0: -20, nx: W / 2, nw: W * .9};
};

function s180(cx) {
  const m = !cx.rm, who = cx.who, pal = cx.pal(who), name = String(cx.names[who] ?? '').toUpperCase();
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
  let F = 0, name0 = 0, nameS = 0, bandH = 0, L = null;

  cx.canvas((g, t) => {
    const W = g.canvas.clientWidth, H = g.canvas.clientHeight;
    if (!L) {
      const Hh = H - barH();
      L = layout180(W, Hh); F = fitInk(g, '180', L.tw, 9999); F = Math.min(F, L.tmaxH / CAP);
      nameS = fit(g, name, L.nw, Math.min(L.bandH / (CAP + .46), W * .3)); bandH = nameS * (CAP + .46);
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
  fade(mk('circle', {r: 216, fill: '#05070a'}, ov), 0, .78, 460);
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
  cx.say(`Balle de manche : ${['', '', 'double ', 'triple '][f.m] ?? ''}${f.n === 25 ? 'bull' : f.n}`); cx.vibrate(18);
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

// ---------- win: the planted double becomes the winner's plate ----------
const seeded = seed => () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const norm180 = a => { a %= TAU; return a > Math.PI ? a - TAU : a <= -Math.PI ? a + TAU : a; };
function win(cx) {
  const m = !cx.rm, who = cx.who, pal = cx.pal(who), name = String(cx.names[who] ?? '').toUpperCase();
  const {vis, c0, u} = placement(cx), B = board(), rnd = seeded(11);
  const rimCol = getComputedStyle(cx.svg.querySelector('.rim')).stroke || pal.t;
  const real = cx.darts.length > 0, darts = cx.darts.map(d => ({x: d.x, y: d.y}));
  const fin = cx.finish ?? (cx.last ? {m: cx.last.m, n: cx.last.n} : {m: 2, n: 20});
  cx.summit(); cx.style(cx.svg, {visibility: 'hidden'});
  // --- the plate piece
  const lastD = real ? darts[darts.length - 1] : null;
  let plate;
  if (fin.n === 25) { const r = fin.m === 2 ? R.bull : R.obull, p = new Path2D(DISC(r)); plate = {i: -1, path: p, fill: fin.m === 2 ? '#d0262f' : '#14894e', C: {x: 0, y: 0}, psi0: 0, chord: 2 * r, hu: 2 * r, disc: r, ytop: x => -Math.sqrt(Math.max(0, r * r - x * x))}; }
  else {
    const i = Math.max(0, ORDER.indexOf(fin.n)), q = B.q[i], rr = lastD ? Math.hypot(lastD.x, lastD.y) : R.dIn;
    const k = fin.m === 3 ? 1 : fin.m === 2 ? 3 : rr < R.tIn ? 0 : 2, p = q.pieces[k], rc = (p.r1 + p.r2) / 2;
    plate = {i, k, path: p.path, fill: p.fill, C: {x: rc * Math.cos(q.am), y: rc * Math.sin(q.am)}, psi0: norm180(q.am + Math.PI / 2), chord: 2 * p.r2 * Math.sin(9 * RAD), hu: p.r2 - p.r1 * Math.cos(9 * RAD), ytop: x => -(Math.sqrt(p.r2 * p.r2 - x * x) - rc)};
  }
  // --- the other pieces: 79 wedges' pieces, the hub, the rim block (rim, back disc, numbers)
  const parts = [];
  B.q.forEach(q => q.pieces.forEach(p => {
    if (q.i === plate.i && p.k === plate.k) return;
    const rc = (p.r1 + p.r2) / 2; parts.push({path: p.path, fill: p.fill, C: {x: rc * Math.cos(q.am), y: rc * Math.sin(q.am)}, key: q.i * 4 + p.k, rad: 48, wire: true});
  }));
  const hub = {hub: true, C: {x: 0, y: 0}, key: -1, rad: 26}, rim = {rim: true, C: {x: 0, y: 0}, key: -2, rad: 216};
  parts.push(hub, rim);
  const rel0 = 250, G = 3300;
  parts.forEach(p => {
    const rim_ = p.rim;
    p.d = rim_ ? 330 : rnd() * 230 + Math.max(0, 60 - Math.abs(p.C.y)) * .2;
    p.vx = rim_ ? 70 : (rnd() - .5) * 300 + p.C.x * u * .4; p.vy = rim_ ? -60 : -(rnd() * 240 + 20) + (p.C.y > 0 ? 120 : 0); p.w = rim_ ? 1.3 : (rnd() - .5) * 7;
  });
  const order = [rim, ...parts.filter(p => p !== rim).sort((a, b) => b.C.y - a.C.y)];   // the rim is at the back; the upper pieces are drawn last: they fall in front
  // darts ride with their piece
  const att = new Map(); let plateDart = null;
  darts.forEach((d, idx) => {
    const last = real && idx === darts.length - 1, pc = pieceOf(d.x, d.y);
    if (last) { plateDart = d; return; }
    const tgt = pc.hub ? hub : pc.out ? rim : parts.find(p => p.key === pc.i * 4 + pc.k); if (!tgt) return;
    (att.get(tgt) ?? att.set(tgt, []).get(tgt)).push(d);
  });
  const dartPos = lastD ?? {x: plate.C.x, y: plate.C.y};

  // --- timeline
  const exitT = p => { for (let t = rel0 + p.d; t < 3000; t += 20) { const tau = (t - rel0 - p.d) / 1000, y = c0.y + p.C.y * u + p.vy * tau + .5 * G * tau * tau; if (y - p.rad * u > cx.H + 40) return t; } return 3000; };
  // the last pieces are dark and mostly off-screen when exitT says they leave: count the plate as alone a bit earlier
  const alone = m ? Math.max(...parts.map(exitT)) - 130 : 700;
  const tc = Math.max(rel0 + 300, alone - 200), piv0 = alone + 250, piv1 = piv0 + 720, nm0 = piv1 + 70, sub0 = nm0 + 300, out0 = nm0 + 1800, ret1 = out0 + 640, tr = ret1 - 30, END = ret1 + 60;   // tc / tr: the plate takes the player's colour / gives it back, in one frame

  // --- sounds
  const sd = cx.snd;
  sd.tone({f: 120, to: 44, dur: 260, vol: .42}); sd.noise({dur: 100, type: 'lowpass', f: 800, vol: .3});
  if (m) {
    [0, 90, 170, 260, 380, 520].forEach((o, j) => sd.noise({at: rel0 + 20 + o, dur: 70 + j * 12, f: 700 + (j * 523) % 2300, q: 1.4, vol: .22}));
    sd.noise({at: rel0 + 450, dur: 340, type: 'lowpass', f: 600, to: 150, vol: .5}); sd.tone({at: rel0 + 450, f: 80, to: 42, dur: 340, vol: .42});
    sd.noise({at: tc, dur: 50, f: 2200, q: 2.5, vol: .28}); sd.tone({at: tc, f: 170, to: 80, dur: 130, vol: .32}); sd.noise({at: tr, dur: 40, f: 1800, q: 2.5, vol: .16}); sd.tone({at: tr, f: 140, to: 90, dur: 90, vol: .2});
    sd.noise({at: piv0, dur: 380, f: 300, to: 1800, q: 1, vol: .13});
    sd.tone({at: piv1 - 30, f: 110, to: 52, dur: 300, vol: .42}); sd.noise({at: piv1 - 30, dur: 60, f: 1800, q: 2, vol: .25});
    sd.noise({at: nm0, dur: 50, f: 2800, q: 3, vol: .3}); sd.tone({at: nm0, f: 196, to: 120, dur: 220, vol: .4}); sd.tone({at: nm0, f: 784, dur: 260, type: 'triangle', vol: .13}); sd.tone({at: nm0 + 80, f: 1175, dur: 260, type: 'triangle', vol: .11});
    sd.tone({at: out0 + 520, f: 100, to: 56, dur: 220, vol: .35}); sd.noise({at: out0 + 520, dur: 120, type: 'lowpass', f: 700, vol: .25});
  } else { sd.tone({at: 700, f: 523, dur: 200, type: 'triangle', vol: .15}); sd.tone({at: nm0, f: 784, dur: 260, type: 'triangle', vol: .16}); }
  cx.say(`${cx.names[who]} gagne la manche`); cx.vibrate([30, 40, 70]); cx.at(nm0, () => cx.vibrate(40));

  let L = null, nameS = 0, subS = 0, Pend, sxE, syE, tipT, dsE;
  cx.canvas((g, t) => {
    const W = g.canvas.clientWidth, H = g.canvas.clientHeight;
    if (!L) {
      const Hh = H - barH(), land = W > Hh * 1.15;
      const wp = land ? Math.min(W * .62, Hh * 1.2) : W * .94;
      if (plate.disc) sxE = syE = Math.min(wp, Hh * .46) / plate.chord; else { sxE = wp / plate.chord; syE = Math.min(sxE * 1.3, Hh * (land ? .44 : .3) / plate.hu); }
      const Hp = plate.hu * syE, Wp = plate.chord * sxE;
      subS = fitInk(g, 'GAGNE LA MANCHE', Wp, Hh * (land ? .15 : .1));
      const tx = -.3 * plate.chord, ty = plate.ytop(tx) + 1.8; tipT = {x: tx, y: ty};
      // the group (dart sticking up, plate, line under it) is centred in the free height
      const need = subS * 2 + 12;
      dsE = Math.max(1.4, Math.min(Math.max(2.2, Wp / 150), 3.4, (Hh * .94 - Hp - need) / 61));
      Pend = {x: W / 2, y: Math.max(4, (Hh - (61 * dsE + Hp + need)) / 2) + 61 * dsE + Hp / 2};
      nameS = fit(g, name, plate.disc ? Wp * .72 : Wp * .86, (plate.disc ? Hp * .3 : Hp * .56) / CAP);
      L = {Hh, land, Hp, Wp};
    }
    const sh = shake(t, real && m);
    // dark background while the board is gone
    const bgA = m ? eOut(prog(t, rel0, rel0 + 420)) * (1 - eIO(prog(t, out0 + 260, ret1))) : prog(t, rel0, rel0 + 250) * (1 - prog(t, out0 + 200, ret1));
    g.fillStyle = `rgba(12,16,22,${bgA})`; g.fillRect(0, 0, W, H);
    // the board comes back as one block at the end
    const dyB = m ? (1 - eOut(prog(t, out0, ret1))) * (L.Hh * 1.12) * (t >= out0 ? 1 : 0) : 0;
    const back = t >= out0;   // before that the parts follow their own physics
    // --- parts
    order.forEach(p => {
      let ox = 0, oy = 0, rot = 0, dark = 0;
      if (!back) { if (m) { const tau = Math.max(0, t - rel0 - p.d) / 1000; ox = p.vx * tau; oy = p.vy * tau + .5 * G * tau * tau; rot = p.w * tau; dark = .45 * eOut(prog(tau, 0, .45)) * (p.C.y > 0 ? 1 : .55); } else if (t > rel0) { /* reduced motion: pieces fade out */ } }
      else if (m) oy = dyB;
      const aP = m ? 1 : (t < out0 ? 1 - prog(t, rel0, rel0 + 300) : prog(t, out0 + 100, out0 + 400));
      if (aP <= 0) return;
      const sx = c0.x + p.C.x * u + ox + sh.x, sy = c0.y + p.C.y * u + oy + sh.y;
      if (sy - p.rad * u > H + 50 || sx + p.rad * u < -50 || sx - p.rad * u > W + 50) return;
      g.save(); g.globalAlpha *= aP; g.translate(sx, sy); g.rotate(rot + sh.r * (p.rim ? 1 : 0)); g.scale(u, u); g.translate(-p.C.x, -p.C.y);
      if (p.rim) { drawBack(g, rimCol); g.font = `800 25px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#f3efe2'; B.q.forEach(q => g.fillText(q.n, q.lx, q.ly)); }
      else if (p.hub) drawHub(g);
      else { g.fillStyle = p.fill; g.fill(p.path); g.save(); g.strokeStyle = WIRE; g.lineWidth = 1.1; g.globalAlpha = .85; g.stroke(p.path); g.restore(); if (dark > .01) { g.fillStyle = `rgba(0,0,0,${dark})`; g.fill(p.path); } }
      (att.get(p) ?? []).forEach(d => drawDart(g, d.x, d.y, pal.c));
      g.restore();
    });
    // --- the plate
    const press = m ? eOut(prog(t, 0, 110)) * (1 - eOut(prog(t, rel0, rel0 + 160))) : 0;
    const eP = m ? eIO(prog(t, piv0, piv1)) * (1 - (t >= out0 ? eIO(prog(t, out0, ret1)) : 0)) : 0;
    const lifted = m ? eOut(prog(t, rel0, rel0 + 260)) * (1 - (t >= out0 ? eIO(prog(t, out0, ret1)) : 0)) : 0;
    const drawPlate = (pe, alpha, tinted) => {
      const slot = {x: c0.x + u * plate.C.x + sh.x, y: c0.y + u * plate.C.y + sh.y + (t >= out0 ? dyB : 0)};
      const P = {x: lerp(slot.x, Pend.x, pe), y: lerp(slot.y, Pend.y, pe)}, psi = lerp(plate.psi0, 0, pe), sx = lerp(u, sxE, pe), sy = lerp(u, syE, pe);
      const col = tinted ? pal.c : plate.fill, pr = 1 - .06 * press - .05 * (t >= tc && t < tc + 110 ? 1 - (t - tc) / 110 : 0);
      const depth = (lifted * 3.2 * u + pe * Math.min(15, sxE * 2.1)) , dxy = [.58, .82];
      const xf = () => { g.translate(P.x, P.y); g.rotate(psi); g.scale(sx * pr, sy * pr); g.rotate(-plate.psi0); g.translate(-plate.C.x, -plate.C.y); };
      g.save(); g.globalAlpha *= alpha;
      for (let j = Math.ceil(depth); j >= 1; j--) { g.save(); g.translate(dxy[0] * j * depth / Math.ceil(depth), dxy[1] * j * depth / Math.ceil(depth)); xf(); g.fillStyle = darker(col, .62); g.fill(plate.path); g.restore(); }
      g.save(); xf(); g.fillStyle = col; g.fill(plate.path);
      g.strokeStyle = pe > .02 ? mix(col, '#ffffff', .5) : WIRE; g.globalAlpha *= pe > .02 ? 1 : .85; g.lineWidth = (pe > .02 ? 2.2 : 1.1) / Math.sqrt(sx * sy); g.lineJoin = 'round'; g.stroke(plate.path);
      if (press > .01) { g.globalAlpha = .35 * press; g.fillStyle = '#000'; g.fill(plate.path); }
      g.restore(); g.restore();
      // text on the plate
      return {P, psi, sx, sy};
    };
    let pz;
    if (m) pz = drawPlate(eP, 1, t >= tc && t < tr);
    else { const a = prog(t, rel0 + 250, rel0 + 600) * (t < out0 ? 1 : 1 - prog(t, out0, out0 + 250)); pz = drawPlate(0, 1 - a, false); if (a > 0) drawPlate(1, a, true); }
    const showFinal = m ? eP > .999 : (t >= rel0 + 600 && t < out0 + 250);
    // --- the planted dart, in front, following the plate
    if (plateDart || !real) {
      const tipB = {x: plate.C.x, y: plate.C.y};
      const cs = Math.cos(plate.psi0), sn = Math.sin(plate.psi0);
      const endB = {x: plate.C.x + (tipT.x * cs - tipT.y * sn) * 1, y: plate.C.y + (tipT.x * sn + tipT.y * cs) * 1};   // canonical (x,y) back to board coordinates: rotate by psi0
      const e = m ? eP : (showFinal ? 1 : 0), pdx = plateDart ? plateDart.x : dartPos.x, pdy = plateDart ? plateDart.y : dartPos.y;
      if (real) {
        const bx = lerp(pdx, endB.x, e), by = lerp(pdy, endB.y, e);
        // board point -> screen through the plate's current transform
        const vx = bx - plate.C.x, vy = by - plate.C.y, r1x = vx * Math.cos(-plate.psi0) - vy * Math.sin(-plate.psi0), r1y = vx * Math.sin(-plate.psi0) + vy * Math.cos(-plate.psi0);
        const px = r1x * pz.sx, py = r1y * pz.sy, c2 = Math.cos(pz.psi), s2 = Math.sin(pz.psi);
        const X = pz.P.x + px * c2 - py * s2, Y = pz.P.y + px * s2 + py * c2;
        g.save(); g.translate(X, Y); const ds = lerp(u, dsE, e); g.scale(ds, ds); const qn = t - nm0; drawDart(g, 0, 0, pal.c, {rot: m && qn > 0 && qn < 400 ? .14 * (1 - qn / 400) ** 2 * Math.sin(qn / 400 * TAU * 2.2) : 0}); g.restore();
      }
    }
    // --- name engraved, then what it says
    const outA = 1 - prog(t, out0 - 80, out0 + 60);
    if (t >= nm0 && outA > 0) {
      const p = t - nm0, sc = m ? lerp(1.18, 1, eOut5(prog(p, 0, 130))) : 1, a = (m ? 1 : prog(p, 0, 150)) * outA;
      const Pc = pz.P;
      g.save(); g.globalAlpha *= a;
      txt(g, name, Pc.x, Pc.y + (plate.disc ? 0 : L.Hp * .03), nameS, {fill: pal.i, sc, shadow: null});
      g.restore();
      const q = t - sub0;
      if (q > 0) { const off = m ? (1 - eOut(prog(q, 0, 220))) * 16 : 0; txt(g, 'GAGNE LA MANCHE', Pc.x, Pc.y + L.Hp / 2 + subS * .95 + off, subS, {fill: PAPER, stroke: INK, sw: .09, a: (m ? prog(q, 0, 180) : prog(q, 0, 150)) * outA}); }
    }
  });
  cx.done(END);
}

PACKS.a = {name: 'Cible', s180, tense, win, lead};
})();
