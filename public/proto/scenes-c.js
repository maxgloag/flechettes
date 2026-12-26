// Pack C "Régie": the moment is replayed like a broadcast. A real perspective camera (canvas 2D) turns around the board and the darts,
// time stretches before the impact, and every text arrives on split-flap cells. Sounds stay short (400 ms at most): no crowd, no heartbeat.
(() => {
const ORDER = [20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
const R = {bull:9, obull:21, tIn:96, tOut:114, dIn:150, dOut:170, num:203, rim:212};
const RAD = Math.PI / 180, TAU = Math.PI * 2;
const INK = '#0b0d10', PAPER = '#f6f7f9', STAGE = '#0c1016', BACK = '#0f0f10', WIRE = '#c7cad0';
const FONT = '"Saira Condensed","Arial Narrow",sans-serif', CAP = .7;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const prog = (t, a, b) => clamp((t - a) / (b - a));
const eOut = p => 1 - (1 - p) ** 3, eOut2 = p => 1 - (1 - p) ** 2, eOut5 = p => 1 - (1 - p) ** 5, eIn = p => p ** 3, eIn2 = p => p * p;
const eIO = p => p < .5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2;
const hexv = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
const toHex = v => '#' + v.map(c => clamp(Math.round(c), 0, 255).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => { const x = hexv(a), y = hexv(b); return toHex(x.map((v, i) => lerp(v, y[i], t))); };
const darker = (c, t) => mix(c, '#000000', t);
const rgbs = v => `rgb(${v[0] | 0},${v[1] | 0},${v[2] | 0})`;
// piecewise value: keys [[ms, value, ease?]...]; the ease of a key shapes the stretch that ends on it
const kf = (t, k) => {
  if (t <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (t <= k[i][0]) return lerp(k[i - 1][1], k[i][1], (k[i][2] || (x => x))((t - k[i - 1][0]) / (k[i][0] - k[i - 1][0])));
  return k[k.length - 1][1];
};

// ---------- vectors: world = x right, y UP, z toward the players; the board face is the plane z = 0 ----------
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const vlen = a => Math.hypot(a[0], a[1], a[2]), nrm = a => { const l = vlen(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

// ---------- the board as polygons (board units, 1 = 1 mm) ----------
const RINGS = [[R.obull, R.tIn], [R.tIn, R.tOut], [R.tOut, R.dIn], [R.dIn, R.dOut]];
const pt3 = (r, a) => [r * Math.cos(a), -r * Math.sin(a), 0];     // board angle (y down) -> world
const arc3 = (r, a0, a1, n) => Array.from({length: n + 1}, (_, j) => pt3(r, lerp(a0, a1, j / n)));
const disc3 = (r, n) => Array.from({length: n}, (_, j) => pt3(r, j / n * TAU));
let GEO = null;
const geo = () => GEO ??= (() => {
  const q = ORDER.map((n, i) => {
    const am = (i * 18 - 90) * RAD, a0 = am - 9 * RAD, a1 = am + 9 * RAD, dark = i % 2 === 0;
    const single = dark ? '#16171a' : '#e6dcc0', ring = dark ? '#d0262f' : '#14894e';
    return {i, n, am, lab: pt3((R.dOut + R.num) / 2 + 2, am), pieces: RINGS.map(([r1, r2], k) => {
      const fill = k % 2 ? ring : single;
      return {k, fill, rgb: hexv(fill), poly: [...arc3(r2, a0, a1, 6), ...arc3(r1, a1, a0, 6)], mid: pt3((r1 + r2) / 2, am)};
    })};
  });
  const wires = [];
  [R.bull, R.obull, R.tIn, R.tOut, R.dIn, R.dOut].forEach(r => { const pts = Array.from({length: 121}, (_, j) => pt3(r, j / 120 * TAU)); wires.push({pts, nr: pts.map(p => [p[0] / r, p[1] / r])}); });
  for (let i = 0; i < 20; i++) {
    const a = (i * 18 - 99) * RAD, pts = Array.from({length: 6}, (_, j) => pt3(lerp(R.obull, R.dOut, j / 5), a)), nx = Math.sin(a), ny = Math.cos(a);
    wires.push({pts, nr: pts.map(() => [nx, ny])});
  }
  return {q, wires, rim: disc3(R.rim, 96), plate: disc3(R.num, 96), obull: {poly: disc3(R.obull, 48), fill: '#14894e', rgb: hexv('#14894e')}, bull: {poly: disc3(R.bull, 32), fill: '#d0262f', rgb: hexv('#d0262f')}};
})();

// ---------- the camera ----------
// spec: sphere around the point c (the look-at point). th = angle from the board normal, ph = angle in the board plane, uz = 0 keeps world up
// upright, uz = 1 puts the board normal up (floor view), ax / ay = where c lands on the screen (fraction of W and of the usable height).
const cam = o => ({zoom: 1, uz: 0, ax: .5, ay: .5, ...o});
const mixCam = (a, b, e) => ({c: lerp3(a.c, b.c, e), d: lerp(a.d, b.d, e), th: lerp(a.th, b.th, e), ph: lerp(a.ph, b.ph, e), zoom: lerp(a.zoom, b.zoom, e), uz: lerp(a.uz, b.uz, e), ax: lerp(a.ax, b.ax, e), ay: lerp(a.ay, b.ay, e)});
const NEAR = 4;
function makeView(c, W, H) {
  const p = [c.c[0] + c.d * Math.sin(c.th) * Math.cos(c.ph), c.c[1] + c.d * Math.sin(c.th) * Math.sin(c.ph), c.c[2] + c.d * Math.cos(c.th)];
  const f = nrm(sub(c.c, p)), up = nrm([0, 1 - c.uz, c.uz]);
  let r = cross(f, up); if (vlen(r) < 1e-3) r = cross(f, [1, 0, 0]); r = nrm(r);
  return {p, f, r, u: cross(r, f), k: Math.min(W, H * .9) * .95 * c.zoom, cx: W * c.ax, cy: H * c.ay, W, H};
}
const toCam = (V, p) => { const x = p[0] - V.p[0], y = p[1] - V.p[1], z = p[2] - V.p[2]; return [x * V.r[0] + y * V.r[1] + z * V.r[2], x * V.u[0] + y * V.u[1] + z * V.u[2], x * V.f[0] + y * V.f[1] + z * V.f[2]]; };
const scr = (V, c) => [V.cx + V.k * c[0] / c[2], V.cy - V.k * c[1] / c[2]];
const clipNear = c => {
  const o = [];
  for (let i = 0; i < c.length; i++) {
    const a = c[i], b = c[(i + 1) % c.length], ai = a[2] >= NEAR, bi = b[2] >= NEAR;
    if (ai) o.push(a);
    if (ai !== bi) { const t = (NEAR - a[2]) / (b[2] - a[2]); o.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t), NEAR]); }
  }
  return o;
};
// adds a world polygon to the current path (cut by the near plane first); false when nothing of it is on screen
function addPoly(g, V, pts) {
  let c = pts.map(p => toCam(V, p));
  if (c.some(q => q[2] < NEAR)) c = clipNear(c);
  if (c.length < 3) return false;
  const s = c.map(q => scr(V, q));
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const [x, y] of s) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < -30 || x0 > V.W + 30 || y1 < -30 || y0 > V.H + 30) return false;
  g.moveTo(s[0][0], s[0][1]); for (let i = 1; i < s.length; i++) g.lineTo(s[i][0], s[i][1]); g.closePath(); return true;
}
const fillP = (g, V, pts, col, edge) => {
  g.beginPath(); if (!addPoly(g, V, pts)) return; g.fillStyle = col; g.fill();
  if (edge) { g.strokeStyle = edge; g.lineWidth = 1; g.lineJoin = 'round'; g.stroke(); }
};
// a polyline of the world, width in world units; cut by the near plane; drawn in chunks so the width follows the depth
function wire(g, V, pts, w) {
  const c = pts.map(p => toCam(V, p)), CH = 6;
  for (let i = 0; i < c.length - 1; i += CH) {
    const j = Math.min(c.length - 1, i + CH), m = c[(i + j) >> 1];
    if (m[2] < NEAR && c[i][2] < NEAR && c[j][2] < NEAR) continue;
    g.lineWidth = Math.max(.7, w * V.k / Math.max(NEAR, m[2])); g.beginPath();
    for (let s = i; s < j; s++) {
      let a = c[s], b = c[s + 1];
      if (a[2] < NEAR && b[2] < NEAR) continue;
      if (a[2] < NEAR) { const t = (NEAR - a[2]) / (b[2] - a[2]); a = [lerp(a[0], b[0], t), lerp(a[1], b[1], t), NEAR]; }
      else if (b[2] < NEAR) { const t = (NEAR - a[2]) / (b[2] - a[2]); b = [lerp(a[0], b[0], t), lerp(a[1], b[1], t), NEAR]; }
      const pa = scr(V, a), pb = scr(V, b); g.moveTo(pa[0], pa[1]); g.lineTo(pb[0], pb[1]);
    }
    g.stroke();
  }
}

// ---------- drawing the board ----------
const OFF = [9, 12, 17], STG = hexv(STAGE);
// light comes from the upper left: in the world that is (-x, +y)
const LIGHT2 = [-.55, .83];
function drawSlab(g, V) {
  const N = 72, th = 26;
  for (let j = 0; j < N; j++) {
    const a0 = j / N * TAU, a1 = (j + 1) / N * TAU, am = (a0 + a1) / 2, nx = Math.cos(am), ny = Math.sin(am);
    if (dot([nx, ny, 0], sub(V.p, [R.rim * nx, R.rim * ny, -th / 2])) <= 0) continue;
    const col = mix('#06080b', '#3c4552', clamp(.5 + .5 * (nx * LIGHT2[0] + ny * LIGHT2[1])));
    fillP(g, V, [[R.rim * Math.cos(a0), R.rim * Math.sin(a0), 0], [R.rim * Math.cos(a1), R.rim * Math.sin(a1), 0], [R.rim * Math.cos(a1), R.rim * Math.sin(a1), -th], [R.rim * Math.cos(a0), R.rim * Math.sin(a0), -th]], col, col);
  }
}
// o: fade (0..1, everything dark but `lit`), lit {i, k} | {hub}, litCol, vib [{x, y, age}] (world x, y of the impact), rimCol
function drawTarget(g, V, o = {}) {
  const B = geo(), fade = o.fade || 0, lit = o.lit;
  const fog = p => clamp((dot(sub(p, V.p), V.f) - 280) / 760) * .62;
  const shade = (rgb, p, dark) => { const f = fog(p); return rgbs(rgb.map((v, i) => lerp(lerp(v, OFF[i], dark), STG[i], f))); };
  drawSlab(g, V);
  fillP(g, V, B.rim, '#111'); fillP(g, V, B.plate, shade(hexv(BACK), [0, 0, 0], 0));
  if (o.rimCol) { g.strokeStyle = o.rimCol; g.globalAlpha = 1 - fade * .6; wire(g, V, [...B.rim, B.rim[0]], 3.4); g.globalAlpha = 1; }
  const isLit = (i, k) => lit && lit.i === i && lit.k === k;
  B.q.forEach(q => q.pieces.forEach(p => {
    const l = isLit(q.i, p.k);
    fillP(g, V, p.poly, l ? o.litCol : shade(p.rgb, p.mid, fade * .92));
  }));
  [[B.obull, 1], [B.bull, 2]].forEach(([h, id]) => { const l = lit && lit.hub === id; fillP(g, V, h.poly, l ? o.litCol : shade(h.rgb, [0, 0, 0], fade * .92)); });
  // wires: light grey, thicker when close; the ones near an impact tremble once
  g.lineCap = 'round'; g.strokeStyle = WIRE; g.globalAlpha = (.88 - fade * .55);
  const vib = o.vib || [];
  B.wires.forEach(w => {
    let pts = w.pts;
    if (vib.length) pts = pts.map((p, j) => { let off = 0; for (const v of vib) off += v.amp * Math.exp(-(((p[0] - v.x) ** 2 + (p[1] - v.y) ** 2) ** .5) / 38); return off ? [p[0] + w.nr[j][0] * off, p[1] + w.nr[j][1] * off, 0] : p; });
    wire(g, V, pts, 1.25);
  });
  g.globalAlpha = 1;
  if (lit && o.litEdge) { g.strokeStyle = o.litEdge; let poly = null; if (lit.hub) poly = lit.hub === 1 ? B.obull.poly : B.bull.poly; else poly = B.q[lit.i].pieces[lit.k].poly; wire(g, V, [...poly, poly[0]], 1.8); }
  // numbers on the plate: an affine map taken on three projected points
  g.save(); g.font = `800 24px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = '#f3efe2'; g.globalAlpha = 1 - fade * .7;
  B.q.forEach(q => {
    const O = q.lab, S = 12, a = toCam(V, O), b = toCam(V, [O[0] + S, O[1], 0]), c = toCam(V, [O[0], O[1] - S, 0]);
    if (a[2] < NEAR * 4 || b[2] < NEAR || c[2] < NEAR) return;
    const pa = scr(V, a), pb = scr(V, b), pc = scr(V, c);
    if (pa[0] < -80 || pa[0] > V.W + 80 || pa[1] < -80 || pa[1] > V.H + 80) return;
    g.save(); g.transform((pb[0] - pa[0]) / S, (pb[1] - pa[1]) / S, (pc[0] - pa[0]) / S, (pc[1] - pa[1]) / S, pa[0], pa[1]);
    g.fillText(q.n, 0, CAP * 12); g.restore();
  });
  g.restore();
}

// ---------- a dart in volume ----------
// The dart is described along its axis: s = distance from the tip toward the flight, r = radius. tip = world point, a = unit axis tip -> flight.
const DART = {
  parts: [
    {s0: 0, s1: 20, r0: 1.1, r1: 2, lit: '#f2f4f6', sh: '#8a9198'},
    {s0: 20, s1: 66, r0: 3.7, r1: 3.9, lit: '#c8cdd3', sh: '#60676f', grooves: true},
    {s0: 66, s1: 72, r0: 4, r1: 4, tint: true},
    {s0: 72, s1: 96, r0: 1.6, r1: 1.6, lit: '#59616b', sh: '#232830'}
  ],
  wing: [[92, 1.5], [100, 8], [111, 13.5], [127, 13.5], [133, 7], [129, 1.5]]
};
const frameOf = a => { let e1 = cross(a, [0, 1, 0]); if (vlen(e1) < .05) e1 = cross(a, [1, 0, 0]); e1 = nrm(e1); return {e1, e2: cross(a, e1)}; };
const dartAt = (D, F, s, rho = 0, ang = 0) => { const c = Math.cos(ang) * rho, n = Math.sin(ang) * rho; return [D.tip[0] + D.a[0] * s + F.e1[0] * c + F.e2[0] * n, D.tip[1] + D.a[1] * s + F.e1[1] * c + F.e2[1] * n, D.tip[2] + D.a[2] * s + F.e1[2] * c + F.e2[2] * n]; };
const SL = [-.55, -.83];   // the light on the screen: up and to the left

function cyl(g, V, ca, cb, pt, pal) {
  const k = V.k, a = scr(V, ca), b = scr(V, cb), ra = pt.r0 * k / ca[2], rb = pt.r1 * k / cb[2];
  const lit = pt.tint ? mix(pal.c, '#ffffff', .22) : pt.lit, sh = pt.tint ? darker(pal.c, .4) : pt.sh;
  let dx = b[0] - a[0], dy = b[1] - a[1]; const L = Math.hypot(dx, dy);
  if (L < .6) { g.fillStyle = lit; g.beginPath(); g.arc(a[0], a[1], Math.max(ra, rb), 0, TAU); g.fill(); return; }
  let nx = -dy / L, ny = dx / L; if (nx * SL[0] + ny * SL[1] < 0) { nx = -nx; ny = -ny; }
  const q = (f0, f1) => { g.beginPath(); g.moveTo(a[0] + nx * ra * f0, a[1] + ny * ra * f0); g.lineTo(a[0] + nx * ra * f1, a[1] + ny * ra * f1); g.lineTo(b[0] + nx * rb * f1, b[1] + ny * rb * f1); g.lineTo(b[0] + nx * rb * f0, b[1] + ny * rb * f0); g.closePath(); };
  q(-1, 1); g.fillStyle = sh; g.fill();
  q(-.12, 1); g.fillStyle = lit; g.fill();
  if (pt.grooves) {
    q(.38, .62); g.fillStyle = 'rgba(255,255,255,.55)'; g.fill();
    g.strokeStyle = 'rgba(14,16,20,.7)';
    for (let j = 0; j < 8; j++) {
      const u = (j + .5) / 8, za = lerp(ca[2], cb[2], u), r = lerp(ra, rb, u), cx0 = lerp(a[0], b[0], u), cy0 = lerp(a[1], b[1], u);
      g.lineWidth = Math.max(.8, 1.3 * k / za); g.beginPath(); g.moveTo(cx0 - nx * r, cy0 - ny * r); g.lineTo(cx0 + nx * r, cy0 + ny * r); g.stroke();
    }
  }
  q(-1, 1); g.strokeStyle = 'rgba(8,9,12,.8)'; g.lineWidth = 1; g.lineJoin = 'round'; g.stroke();
}
// D: {tip, a, roll}
function drawDart(g, V, D, pal) {
  const F = frameOf(D.a), items = [];
  DART.parts.forEach(pt => {
    const ca = toCam(V, dartAt(D, F, pt.s0)), cb = toCam(V, dartAt(D, F, pt.s1));
    if (ca[2] > NEAR && cb[2] > NEAR) items.push({z: (ca[2] + cb[2]) / 2, fn: () => cyl(g, V, ca, cb, pt, pal)});
  });
  for (let j = 0; j < 4; j++) {
    const ang = D.roll + j * TAU / 4, w = DART.wing.map(([s, r]) => dartAt(D, F, s, r, ang)), cs = w.map(p => toCam(V, p));
    if (cs.some(c => c[2] < NEAR)) continue;
    const radial = sub(dartAt(D, F, 0, 1, ang), D.tip), nw = nrm(cross(D.a, radial)), lam = Math.abs(nw[0] * LIGHT2[0] + nw[1] * LIGHT2[1] + nw[2] * .45);
    const z = cs.reduce((s, c) => s + c[2], 0) / cs.length;
    items.push({z, fn: () => {
      g.beginPath(); cs.forEach((c, i) => { const p = scr(V, c); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }); g.closePath();
      g.fillStyle = lam > .42 ? mix(pal.c, '#ffffff', .18) : darker(pal.c, .38); g.fill(); g.strokeStyle = 'rgba(8,9,12,.85)'; g.lineWidth = 1.1; g.lineJoin = 'round'; g.stroke();
    }});
  }
  items.sort((x, y) => y.z - x.z).forEach(it => it.fn());
}
// a hard, flat shadow on the board, light from the upper left in front: it slides toward the tip and meets it at the impact
const SH = [.46, -.62];
function addShadow(g, V, D) {
  const F = frameOf(D.a), sp = p => [p[0] + SH[0] * p[2], p[1] + SH[1] * p[2], 0];
  const ccw = poly => { let s = 0; poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length]; s += p[0] * q[1] - q[0] * p[1]; }); return s < 0 ? poly.slice().reverse() : poly; };
  DART.parts.forEach(pt => {
    const A = sp(dartAt(D, F, pt.s0)), B = sp(dartAt(D, F, pt.s1)), dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy);
    const nx = L < .01 ? 0 : -dy / L, ny = L < .01 ? 1 : dx / L;
    addPoly(g, V, ccw([[A[0] + nx * pt.r0, A[1] + ny * pt.r0, 0], [B[0] + nx * pt.r1, B[1] + ny * pt.r1, 0], [B[0] - nx * pt.r1, B[1] - ny * pt.r1, 0], [A[0] - nx * pt.r0, A[1] - ny * pt.r0, 0]]));
  });
  for (let j = 0; j < 4; j++) addPoly(g, V, ccw(DART.wing.map(([s, r]) => sp(dartAt(D, F, s, r, D.roll + j * TAU / 4)))));
}
function drawShadows(g, V, ds) {
  g.save(); g.beginPath(); if (!addPoly(g, V, geo().plate)) { g.restore(); return; } g.clip();
  g.beginPath(); ds.forEach(D => addShadow(g, V, D)); g.fillStyle = 'rgba(0,0,0,.5)'; g.fill(); g.restore();
}


// ---------- split-flap cells: every text and number of this pack arrives on them ----------
const LET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', DIG = '0123456789';
const hash = n => { n = Math.imul(n ^ n >>> 15, 0x2c1b3c6d); n = Math.imul(n ^ n >>> 12, 0x297a2d39); return (n ^ n >>> 15) >>> 0; };
const ASP = 1.42, GAPK = .07;   // cell height / width, gap / width
// Cut a name at spaces and after hyphens into at most n lines, the longest line as short as possible ("JEAN-" / "CHRISTOPHE B")
function splitLines(s, n) {
  const toks = [];
  s.split(/\s+/).filter(Boolean).forEach((word, wi, all) => { const parts = word.match(/[^-]+-?|-/g) || [word]; parts.forEach((t, pi) => toks.push({t, sp: pi === parts.length - 1 && wi < all.length - 1})); });
  if (!toks.length) return [''];
  const text = (i, j) => toks.slice(i, j).map((k, x, a) => k.t + (k.sp && x < a.length - 1 ? ' ' : '')).join('');
  let best = null;
  const go = (from, left, acc) => {
    if (left === 1) { const all = [...acc, text(from, toks.length)], key = [Math.max(...all.map(l => l.length)), all.reduce((s2, l) => s2 + l.length ** 2, 0)]; if (!best || key[0] < best.key[0] || (key[0] === best.key[0] && key[1] < best.key[1])) best = {all, key}; return; }
    for (let j = from + 1; j <= toks.length - left + 1; j++) go(j, left - 1, [...acc, text(from, j)]);
  };
  go(0, Math.min(n, toks.length), []);
  return best.all;
}
// Lay text out on flaps inside box {x, y, w, h}: lines, cells as big as the box allows (fewer lines unless more lines clearly give bigger cells)
function flapText(s, box, o = {}) {
  const maxLines = o.maxLines ?? 1, asp = o.asp ?? ASP, wcap = o.wcap ?? 1e9;
  let best = null;
  for (let n = 1; n <= maxLines; n++) {
    const lines = splitLines(s, n); if (n > 1 && lines.length < n) continue;
    const len = Math.max(...lines.map(l => l.length), 1);
    const w = Math.min(box.w / (len * (1 + GAPK) - GAPK), box.h / (lines.length * asp + (lines.length - 1) * GAPK * 1.5), wcap);
    if (!best || w > best.w * 1.05) best = {lines, w};
  }
  const w = best.w, h = w * asp, gp = w * GAPK, rows = best.lines.length, totH = rows * h + (rows - 1) * gp * 1.5, cells = [];
  best.lines.forEach((ln, r) => {
    const tw = ln.length * w + (ln.length - 1) * gp, x0 = box.x + (box.w - tw) / 2, y0 = box.y + (box.h - totH) / 2 + r * (h + gp * 1.5);
    [...ln].forEach((ch, i) => cells.push({ch, x: x0 + i * (w + gp), y: y0, w, h, row: r, col: i}));
  });
  return {cells, w, h, lines: best.lines, x: box.x + (box.w - (Math.max(...best.lines.map(l => l.length)) * (w + gp) - gp)) / 2, y: box.y + (box.h - totH) / 2, tw: Math.max(...best.lines.map(l => l.length)) * (w + gp) - gp, th: totH};
}
// Give each non-blank cell its own spin: blank, a few other characters, then its own. order(i) = start delay of cell i.
function spin(cells, t0, o = {}) {
  const step = o.step ?? 52, delay = o.delay ?? (() => 0), flips = o.flips ?? (() => 4);
  let k = 0;
  cells.forEach((c, i) => {
    if (c.ch === ' ') { c.seq = [' ']; c.t0 = t0; c.step = step; c.end = t0; return; }
    const pool = /[0-9]/.test(c.ch) ? DIG : LET, n = Math.max(2, flips(k, c)), seq = [' '];
    let prev = ' ';
    for (let j = 1; j < n; j++) { let ch, tries = 0; do { ch = pool[hash((i + 1) * 131 + j * 17 + tries++ * 5 + (o.seed ?? 0)) % pool.length]; } while (ch === prev || (j === n - 1 && ch === c.ch)); seq.push(ch); prev = ch; }
    seq.push(c.ch); c.seq = seq; c.t0 = t0 + delay(k, c); c.step = step; c.end = c.t0 + n * step; k++;
  });
  return cells.reduce((m, c) => Math.max(m, c.end ?? 0), t0);
}
const rr = (g, x, y, w, h, r) => { g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
// One cell. s = {from, to, q}: q = 0 shows `from`; the upper half of `from` falls over the hinge and shows the lower half of `to`.
function drawFlap(g, c, s, o = {}) {
  const {x, y, w, h} = c, mid = y + h / 2, fs = c.fs ?? h * .96, r = Math.min(w, h) * .09, top = o.top ?? '#1b2330', bot = o.bot ?? '#131a23', ink = o.ink ?? PAPER;
  const half = (ch, upper, sy, shade) => {
    g.save(); g.translate(0, mid); g.scale(1, Math.max(sy, .001)); g.translate(0, -mid);
    g.beginPath(); g.rect(x - 1, upper ? y - 1 : mid, w + 2, h / 2 + 1); g.clip();
    g.beginPath(); rr(g, x, y, w, h, r); g.fillStyle = upper ? top : bot; g.fill();
    if (ch && ch !== ' ') { g.font = `800 ${fs}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; const wd = g.measureText(ch).width, sx = Math.min(1, (c.fs ? .98 : .86) * w / wd); g.fillStyle = ink; g.save(); g.translate(x + w / 2, mid + CAP * fs / 2); g.scale(sx, 1); g.fillText(ch, 0, 0); g.restore(); }
    if (shade > .01) { g.fillStyle = `rgba(0,0,0,${shade})`; g.fillRect(x - 1, upper ? y - 1 : mid, w + 2, h / 2 + 1); }
    g.restore();
  };
  if (!s.q) { half(s.to, true, 1, 0); half(s.to, false, 1, 0); }
  else {
    half(s.to, true, 1, 0); half(s.from, false, 1, 0);
    const k = Math.cos(s.q * Math.PI), sh = .55 * (1 - Math.abs(k));
    if (s.q < .5) half(s.from, true, k, sh); else half(s.to, false, -k, sh);
  }
  g.fillStyle = 'rgba(4,6,9,.9)'; g.fillRect(x, mid - h * .008 - .5, w, Math.max(1.4, h * .016));
}
const cellAt = (c, t) => {
  const n = (c.seq?.length ?? 1) - 1;
  if (n <= 0) return {from: c.seq?.[0] ?? c.ch, to: c.seq?.[0] ?? c.ch, q: 0};
  const u = (t - c.t0) / c.step;
  if (u <= 0) return {from: c.seq[0], to: c.seq[0], q: 0};
  if (u >= n) return {from: c.ch, to: c.ch, q: 0};
  const k = Math.floor(u); return {from: c.seq[k], to: c.seq[k + 1], q: (u - k) ** 1.4};
};
const drawCells = (g, cells, t, o) => cells.forEach(c => { if (c.ch === ' ' && !o?.blanks) return; drawFlap(g, c, cellAt(c, t), o); });
// clack times of the cells that land, thinned to one every 40 ms at most
const landings = cells => { const l = cells.filter(c => c.ch !== ' ').map(c => c.end).sort((a, b) => a - b), out = []; l.forEach(t => { if (!out.length || t - out[out.length - 1] >= 40) out.push(t); }); return out; };
const clacks = (sd, times, vol = .07) => times.forEach((t, i) => { sd.noise({at: t, dur: 34, f: 2600 + (i % 3) * 500, q: 3, vol}); sd.tone({at: t, f: 1500 + (i % 4) * 120, dur: 24, type: 'triangle', vol: vol * .45}); });

// ---------- plates: a whole line on one wide flap that turns as a block (like a station board) ----------
let MCX = null;
const measure = s => (MCX ??= document.createElement('canvas').getContext('2d'), MCX.font = `800 100px ${FONT}`, MCX.measureText(s).width / 100);   // width in em
// Each line on its own plate, one common body size fitted to the box. Plates are as wide as their text.
function plateText(lines, box, o = {}) {
  const pad = .17, hk = 1.1, gk = .1, em = Math.max(...lines.map(measure)) + 2 * pad;
  const fs = Math.min(box.w / em, box.h / (lines.length * hk + (lines.length - 1) * gk), o.cap ?? 1e9), h = fs * hk, gp = fs * gk, th = lines.length * h + (lines.length - 1) * gp;
  const cells = lines.map((ln, r) => { const w = (measure(ln) + 2 * pad) * fs; return {ch: ln, fs, x: box.x + (box.w - w) / 2, y: box.y + (box.h - th) / 2 + r * (h + gp), w, h, row: r}; });
  return {cells, fs, h, th, tw: em * fs, plates: true};
}
// The block turns: blank, one scrambled version of the text (none on a long line, where it reads as a bug), then the text. One plate after the other.
function spinPlates(cells, t0, o = {}) {
  const step = o.step ?? 64, gap = o.gap ?? 150;
  cells.forEach((c, i) => {
    const scr2 = j => [...c.ch].map((ch, k) => ch === ' ' || ch === '-' ? ch : LET[hash((i + 1) * 977 + j * 131 + k * 17 + (o.seed ?? 0)) % 26]).join('');
    c.seq = c.ch.length > 10 ? [' ', c.ch] : [' ', scr2(1), c.ch]; c.t0 = t0 + i * gap; c.step = step; c.end = c.t0 + (c.seq.length - 1) * step;
  });
  return Math.max(...cells.map(c => c.end));
}
// A first name on cells (one per letter) when the cells keep a big body, else on one plate per line
function nameFlaps(name, box, o = {}) {
  const cl = flapText(name, box, {maxLines: o.maxLines ?? 3, wcap: o.wcap});
  if (cl.w * ASP * .96 >= 70) return {...cl, plates: false};
  let best = null;
  for (let n = 1; n <= 2; n++) { const lines = splitLines(name, n); if (n > 1 && lines.length < n) continue; const r = plateText(lines, box, {cap: o.fsCap}); if (!best || r.fs > best.fs * 1.05) best = r; }
  return best;
}
const armName = (nf, t0, o = {}) => nf.plates ? spinPlates(nf.cells, t0, {seed: o.seed}) : spin(nf.cells, t0, {step: 44, flips: () => 3, delay: (k, c) => k * Math.min(40, 360 / Math.max(1, nf.cells.length)), seed: o.seed});

// ---------- the control-room wipe: a slanted band in the player colour; what is behind it is the replay ----------
const SLANT = .27;
const wipeX = (W, H, p) => { const bw = W * .32, a = bw / 2 + H * SLANT / 2; return {bw, c: lerp(-a, W + a, p)}; };
// clip to the replay side (left of the band) and, when asked, paint the band
function wipeClip(g, W, H, p) {
  const {bw, c} = wipeX(W, H, p), xl = y => c - bw / 2 + (H / 2 - y) * SLANT;
  g.beginPath(); g.moveTo(-60, -20); g.lineTo(xl(-20), -20); g.lineTo(xl(H + 20), H + 20); g.lineTo(-60, H + 20); g.closePath(); g.clip();
}
function wipeBand(g, W, H, p, col) {
  const {bw, c} = wipeX(W, H, p), xl = y => c - bw / 2 + (H / 2 - y) * SLANT, xr = y => c + bw / 2 + (H / 2 - y) * SLANT;
  g.beginPath(); g.moveTo(xl(-20), -20); g.lineTo(xr(-20), -20); g.lineTo(xr(H + 20), H + 20); g.lineTo(xl(H + 20), H + 20); g.closePath(); g.fillStyle = col; g.fill();
  const e = W * .026; g.beginPath(); g.moveTo(xl(-20), -20); g.lineTo(xl(-20) + e, -20); g.lineTo(xl(H + 20) + e, H + 20); g.lineTo(xl(H + 20), H + 20); g.closePath(); g.fillStyle = INK; g.fill();
}

// ---------- the dart replay shared by 180 and win ----------
const SPIN = .021;
const barH = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--pbh')) || 0;
const camFromPos = (pos, c, extra) => { const v = sub(pos, c), d = vlen(v); return cam({c, d, th: Math.acos(clamp(v[2] / d, -1, 1)), ph: Math.atan2(v[1], v[0]), ...extra}); };
// Frame a set of world points inside a screen area: same viewpoint, zoom and off-axis centre chosen so that they fill it (never beyond zmax)
function fitCam(spec, pts, area, W, H, zmax = 2.2) {
  const V0 = makeView({...spec, zoom: 1, ax: .5, ay: .5}, W, H), P = [];
  pts.forEach(p => { const c = toCam(V0, p); if (c[2] > NEAR) P.push(scr(V0, c)); });
  if (!P.length) return spec;
  const x0 = Math.min(...P.map(q => q[0])), x1 = Math.max(...P.map(q => q[0])), y0 = Math.min(...P.map(q => q[1])), y1 = Math.max(...P.map(q => q[1]));
  const z = clamp(Math.min(area.w / Math.max(1, x1 - x0), area.h / Math.max(1, y1 - y0)) * .94, .5, zmax), B = [(x0 + x1) / 2, (y0 + y1) / 2];
  return {...spec, zoom: z, ax: (area.x + area.w / 2 - z * (B[0] - W / 2)) / W, ay: (area.y + area.h / 2 - z * (B[1] - H / 2)) / H};
}
// the points that make a planted dart "read": tip, and the flights' extent
const dartPts = (tip, a) => { const D = {tip, a}, F = frameOf(a); return [tip, ...[0, 1, 2, 3].map(j => dartAt(D, F, 133, 15, j * Math.PI / 2)), dartAt(D, F, 66, 5, 0)]; };
// a dart in flight: tip target, axis, and the remaining distance to the board over time (keys); wobbles for a moment after the hit
function dartState(D, t, m) {
  if (t < D.keys[0][0]) return null;
  const rem = kf(t, D.keys), age = t - D.hit; let a = D.a;
  if (age > 0 && m) { const w = .17 * Math.exp(-age / 190) * Math.cos(age * .042), F = frameOf(D.a); a = nrm(add(D.a, mul(F.e1, w))); }
  return {tip: add(D.tip, mul(D.a, rem)), a, roll: D.roll0 + SPIN * (D.L0 - rem), rem};
}
const vibOf = (ds, t) => ds.flatMap(D => { const age = t - D.hit; return age > 0 && age < 420 ? [{x: D.tip[0], y: D.tip[1], amp: 1.9 * Math.exp(-age / 120) * Math.sin(age * .11)}] : []; });
const paintDarts = (g, V, sts, pal) => {
  const list = sts.filter(Boolean).sort((a, b) => dot(sub(b.tip, V.p), V.f) - dot(sub(a.tip, V.p), V.f));
  drawShadows(g, V, list); list.forEach(s => drawDart(g, V, s, pal));
};

// ---------- 180: three darts, three cameras ----------
function s180(cx) {
  const m = !cx.rm, who = cx.who, pal = cx.pal(who), name = String(cx.names[who] ?? '').toUpperCase();
  const fallback = [-4, 0, 4].map(d => pt3(105, (-90 + d) * RAD));
  const tips = [0, 1, 2].map(i => cx.darts[i] ? [cx.darts[i].x, -cx.darts[i].y, 0] : fallback[i]);
  const TILT = [[-.17, .30], [.18, .22], [.36, .28]], L0 = [440, 380, 560];
  const KEYS = [[[430, L0[0]], [780, 50, eOut], [900, 0, eIn]], [[1040, L0[1]], [1280, 34, eOut], [1400, 0, eIn]], [[1600, L0[2]], [1950, 70, eOut], [2200, 36, eOut], [2430, 24], [2480, 0, eIn]]];
  const HIT = [900, 1400, 2480];
  const D = tips.map((tip, i) => ({tip, a: nrm([TILT[i][0], TILT[i][1], 1]), roll0: [.35, 1.1, .7][i], L0: L0[i], keys: KEYS[i], hit: HIT[i]}));
  const GC = tips.reduce((s, p) => add(s, mul(p, 1 / 3)), [0, 0, 0]);
  // timeline
  const T = {w0: 200, w1: 470, cut2: 1050, cut3: 1600, pb0: 2560, pb1: 3060, band: 2850, dig: 2900, nm: 3300, out: 5300, x1: 5570};
  const rem = cx.rows[who]?.querySelector('.rem'), before = cx.scores.before[who], after = cx.scores.after[who];
  cx.summit();
  let shown = null; const setRem = v => { if (v !== shown && rem) { shown = v; cx.text(rem, String(v)); } };
  setRem(before);

  let L = null, digits = null, nameT = null, maxT = null, bandP = 0;
  const layout = (W, H) => {
    const land = W > H * 1.15, Hh = H - barH(), inner = land ? {x: W * .58 + 14, y: 14, w: W * .42 - 28, h: Hh - 28} : {x: 14, y: Hh * .575 + 14, w: W - 28, h: Hh * .425 - 28};
    const dBox = {x: inner.x, y: inner.y, w: inner.w, h: inner.h * (cx.sub ? .52 : .6)}, nBox = {x: inner.x, y: inner.y + inner.h * (cx.sub ? .69 : .66), w: inner.w, h: inner.h * (cx.sub ? .31 : .34)};
    const dg = flapText('180', dBox, {asp: 1.3}), nm = nameFlaps(name, nBox, {maxLines: 2, wcap: dg.w * .8});
    const dEnd = spin(dg.cells, T.dig, {step: 55, flips: k => 6 + 2 * k, seed: 3});
    const nEnd = armName(nm, T.nm, {seed: 9});
    // "Maximum" on one plate under the number, as wide as the number
    maxT = cx.sub ? plateText([String(cx.sub).toUpperCase()], {x: dg.x, y: dBox.y + dBox.h + inner.h * .015, w: dg.tw, h: inner.h * .13}, {cap: inner.h * .12}) : null;
    const mEnd = maxT ? spinPlates(maxT.cells, dEnd - 120, {seed: 4}) : 0;
    digits = dg; nameT = nm;
    const band = land ? {x: W * .58, y: 0, w: W * .42, h: Hh, land} : {x: 0, y: Hh * .575, w: W, h: Hh * .425 + 400, land};
    return {land, Hh, band, dEnd, nEnd, lastEnd: Math.max(dEnd, nEnd, mEnd)};
  };
  const sd = cx.snd;
  sd.noise({at: 205, dur: 160, f: 2400, to: 500, q: 1.1, vol: .09});
  [900, 1400, 2480].forEach((at, i) => { sd.tone({at, f: 120 - i * 8, to: 46, dur: 280, vol: .4 + i * .06}); sd.noise({at, dur: 110, type: 'lowpass', f: 900, vol: .3}); sd.tone({at, f: 1900 + i * 160, dur: 50, type: 'triangle', vol: .06}); });
  sd.noise({at: 1960, dur: 380, f: 2600, to: 320, q: 1.2, vol: .12});
  cx.say(`${cx.names[who]} : cent quatre-vingts`); cx.vibrate([30]); cx.at(HIT[2], () => cx.vibrate([40, 30, 70]));
  let clackDone = false;

  const cv = cx.canvas((g, t) => {
    const W = g.canvas.clientWidth, H = g.canvas.clientHeight;
    if (!L) { L = layout(W, H); if (m) { T.out = L.lastEnd + 2500; T.x1 = T.out + 270; cx.done(T.x1 + 30); }   // the exit follows the last flap: 2.5 s of everything readable
      if (m) clacks(sd, [...landings(digits.cells), ...(maxT ? landings(maxT.cells) : []), ...landings(nameT.cells)].sort((a, b) => a - b).filter((x, i, a) => !i || x - a[i - 1] >= 40), .07); }
    const Hh = L.Hh, lz = L.land ? .8 : 1;
    if (t >= T.out + 120) setRem(Math.round(lerp(before, after, eOut(prog(t, T.out + 120, T.x1 + 200)))));
    // camera: the last view is fitted above the display, the three darts together
    const fin = L.fin ??= fitCam(cam({c: add(GC, [0, 22, 62]), d: 195, th: 60 * RAD, ph: 220 * RAD}), [...tips.flatMap((tp, i) => dartPts(tp, D[i].a)), ...geo().q[0].pieces[1].poly], L.land ? {x: 10, y: 10, w: W * .58 - 20, h: Hh - 20} : {x: 10, y: 10, w: W - 20, h: Hh * .575 - 24}, W, Hh);
    // first view: the triple 20 and its number, big in the upper half, the first dart comes in from below
    L.c1 ??= fitCam(cam({c: add(GC, [0, 20, 0]), d: 150, th: 54 * RAD, ph: -112 * RAD}), [...geo().q[0].pieces[1].poly, geo().q[0].lab, ...tips], L.land ? {x: W * .12, y: 10, w: W * .76, h: Hh - 20} : {x: 10, y: 10, w: W - 20, h: Hh * .56}, W, Hh, 1.45);
    let spec;
    if (!m) spec = fin;
    else if (t < T.cut2) { const c1 = L.c1; spec = {...c1, zoom: c1.zoom * lerp(1, 1.07, eIO(prog(t, 450, T.cut2)))}; }
    else if (t < T.cut3) { const p = prog(t, T.cut2, T.cut3); spec = cam({c: add(tips[0], [0, 0, 40]), d: lerp(104, 88, p), th: 83 * RAD, ph: lerp(-128, -104, p) * RAD, uz: 1, zoom: lz}); }
    else {
      const s3 = dartState(D[2], Math.min(t, HIT[2]), m), c3 = add(tips[2], [0, 4, 0]);
      let kick = t > HIT[2] ? -9 * Math.exp(-(t - HIT[2]) / 70) : 0;
      const off = [-36, 88, 0], end3 = camFromPos(add(add(tips[2], mul(D[2].a, 105)), off), c3, {zoom: lz, ay: .38});
      spec = t < T.pb0 ? camFromPos(add(add(s3.tip, mul(D[2].a, 105 + kick)), off), c3, {zoom: lz, ay: .38}) : mixCam(end3, fin, eIO(prog(t, T.pb0, T.pb1)));
    }
    const V = makeView(spec, W, Hh);
    // the replay is drawn inside the wipe
    g.save();
    if (m && t < T.w1) wipeClip(g, W, H, eIO(prog(t, T.w0, T.w1)));
    else if (m && t > T.out) wipeClip(g, W, H, 1 - eIO(prog(t, T.out, T.x1)));
    if (t >= T.w0) {
      g.fillStyle = STAGE; g.fillRect(0, 0, W, H);
      const sts = D.map(d => dartState(d, m ? t : 1e5, m));
      drawTarget(g, V, {rimCol: pal.t, vib: m ? vibOf(D, t) : []});
      paintDarts(g, V, sts, pal);
      // the display rises at the bottom (or on the right in landscape)
      const rise = m ? eOut(prog(t, T.band, T.band + 280)) : 1, b = L.band;
      if (t >= T.band - 10 || !m) {
        g.save();
        const off = L.land ? (1 - rise) * b.w : (1 - rise) * (b.h > 0 ? Hh * .45 : 0), ox = L.land ? off : 0, oy = L.land ? 0 : off;
        g.translate(ox, oy);
        g.beginPath(); if (L.land) { g.moveTo(b.x + 26, 0); g.lineTo(W + 30, 0); g.lineTo(W + 30, H); g.lineTo(b.x, H); } else { g.moveTo(-10, b.y + 26); g.lineTo(W + 10, b.y); g.lineTo(W + 10, H + 40); g.lineTo(-10, H + 40); }
        g.closePath(); g.fillStyle = pal.c; g.fill();
        const tt = m ? t : 1e5; drawCells(g, digits.cells, tt); if (maxT) drawCells(g, maxT.cells, tt, {top: '#10151d', bot: '#0b0f15'}); drawCells(g, nameT.cells, tt);
        g.restore();
      }
    }
    g.restore();
    if (m && t >= T.w0 && t < T.w1) wipeBand(g, W, H, eIO(prog(t, T.w0, T.w1)), pal.c);
    if (m && t > T.out) wipeBand(g, W, H, 1 - eIO(prog(t, T.out, T.x1)), pal.c);
  });
  if (!m) cx.anim(cv.el, [{opacity: 0}, {opacity: 1, offset: 170 / 4600}, {opacity: 1, offset: 1 - 170 / 4600}, {opacity: 0}], {duration: 4600, fill: 'both'});
  cx.done(m ? T.x1 + 30 : 4600);
}

// ---------- win: one flight, one shot, no cut. Only the winning dart is in the picture ----------
// Three forces (cx.force.level): 1 calm (colour only on the band and the lit piece), 2 the rim and a firmer hit, 3 violent (kick, one flash, the whole background takes the colour).
// The board is behind the dart from the first image (a second camera, far behind it) and grows fast: it gives the speed. It blends into the real view before the hit.
const dirOf = (th, ph) => [Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph), Math.cos(th)];
function win(cx) {
  const m = !cx.rm, who = cx.who, pal = cx.pal(who), name = String(cx.names[who] ?? '').toUpperCase();
  const LV = clamp(Math.round(cx.force?.level) || 2, 1, 3), callTxt = String(cx.call ?? 'Game shot').toUpperCase(), lineTxt = String(cx.force?.line ?? '').toUpperCase();
  const fin = cx.finish ?? (cx.last ? {m: cx.last.m, n: cx.last.n} : {m: 2, n: 20});
  const last = cx.darts.length ? cx.darts[cx.darts.length - 1] : null;
  // where the winning dart lands, and the piece that lights up
  let T, lit;
  if (fin.n === 25) { lit = {hub: fin.m === 2 ? 2 : 1}; T = last ? [last.x, -last.y, 0] : fin.m === 2 ? [0, 0, 0] : pt3(15, -90 * RAD); }
  else {
    const i = Math.max(0, ORDER.indexOf(fin.n)), r = last ? Math.hypot(last.x, last.y) : null;
    lit = {i, k: fin.m === 3 ? 1 : fin.m === 2 ? 3 : (r ?? 132) < R.tIn ? 0 : 2};
    T = last ? [last.x, -last.y, 0] : pt3(fin.m === 3 ? 105 : fin.m === 2 ? 160 : 132, (i * 18 - 90) * RAD);
  }
  const a = nrm([.04, .24, 1]), L0 = 650;
  const keys = [[420, L0], [1150, 260, eIn2], [1550, 96, eOut], [2300, 62, eOut2], [2560, 0, eIn]];
  const HIT = 2560;
  const wd = {tip: T, a, roll0: .4, L0, keys, hit: HIT};
  const side = T[0] > 8 ? 1 : -1;   // the camera turns toward the board's middle, where there is room
  const tm = {w0: 200, w1: 470, dive: 420, orb0: 1250, orb1: 2400, hit: HIT, band: 2800, nm: 2900, out: 5200, x1: 5470};
  const rem = cx.rows[who]?.querySelector('.rem'), before = cx.scores.before[who], after = cx.scores.after[who];
  cx.summit();
  let shown = null; const setRem = v => { if (v !== shown && rem) { shown = v; cx.text(rem, String(v)); } };
  setRem(before);
  const sd = cx.snd, vol = [.3, .46, .62][LV - 1], BF = LV === 3 ? .38 : .46;   // BF: where the display starts, as a share of the height
  sd.noise({at: 205, dur: 160, f: 2400, to: 500, q: 1.1, vol: .09});
  sd.noise({at: 560, dur: 390, f: 2600, to: 280, q: 1.2, vol: .13});
  sd.tone({at: HIT, f: 112, to: 44, dur: 300, vol}); sd.noise({at: HIT, dur: 120, type: 'lowpass', f: 900, vol: vol * .7});
  if (LV === 3) { sd.tone({at: HIT + 150, f: 84, to: 40, dur: 260, vol: vol * .8}); sd.noise({at: HIT, dur: 60, f: 3200, q: 1.4, vol: .22}); }
  sd.tone({at: HIT + 20, f: 1175, dur: 200, type: 'triangle', vol: .09}); sd.tone({at: HIT + 90, f: 1568, dur: 220, type: 'triangle', vol: .07});
  cx.say(`${cx.names[who]} gagne la manche`); cx.vibrate([30, 40, 70]); cx.at(HIT, () => cx.vibrate([[40], [60], [60, 40, 90]][LV - 1]));

  let L = null, nameT = null, subT = null, callT = null, lineT = null;
  const layout = (W, H) => {
    const land = W > H * 1.15, Hh = H - barH(), bandTop = Hh * BF;
    const inner = land ? {x: W * .58 + 18, y: 16, w: W * .42 - 36, h: Hh - 32} : {x: 14, y: bandTop + 18, w: W - 28, h: Hh - bandTop - 30};
    // the sentence is one plate across the whole width, the call above it and the true line under it; the first name takes the rest of the height
    const sb = plateText(['GAGNE LA MANCHE'], {x: inner.x, y: inner.y, w: inner.w, h: inner.h}, {cap: inner.h * .22});
    const cl = plateText([callTxt], {x: inner.x, y: inner.y, w: inner.w * .62, h: inner.h}, {cap: inner.h * .11});
    const ln = lineTxt ? plateText([lineTxt], {x: inner.x, y: inner.y, w: inner.w, h: inner.h}, {cap: inner.h * .1}) : null;
    const g1 = Math.max(8, inner.h * .035), extra = cl.h + g1 + g1 * .6 + (ln ? g1 * .6 + ln.h : 0);
    const nBox = {x: inner.x, y: inner.y, w: inner.w, h: inner.h - sb.h - g1 - extra};
    const nm = nameFlaps(name, nBox, {maxLines: 3, wcap: land ? 150 : 140});
    const ys = nm.cells.map(c => c.y), nh = nm.plates ? nm.th : Math.max(...nm.cells.map(c => c.y + c.h)) - Math.min(...ys);
    const top = inner.y + (inner.h - nh - g1 - sb.h - extra) / 2, dy = top - Math.min(...ys);
    nm.cells.forEach(c => { c.y += dy; });
    let y = top + nh + g1; cl.cells[0].y = y; y += cl.h + g1 * .6; sb.cells[0].y = y; y += sb.h; if (ln) { ln.cells[0].y = y + g1 * .6; }
    const e1 = armName(nm, tm.nm, {seed: 5}), e2 = spinPlates(cl.cells, Math.max(tm.nm + 250, e1 - 120), {seed: 3}), e3 = spinPlates(sb.cells, e2 - 60, {seed: 8});
    const e4 = ln ? spinPlates(ln.cells, e3 - 40, {seed: 12}) : e3;
    nameT = nm; subT = sb; callT = cl; lineT = ln;
    return {land, Hh, band: land ? {x: W * .58, y: 0, w: W * .42, h: Hh} : {x: 0, y: bandTop, w: W, h: Hh - bandTop + 400, land}, bandTop, nY0: top, nY1: top + nh, lastEnd: Math.max(e1, e2, e3, e4)};
  };
  const cv = cx.canvas((g, t) => {
    const W = g.canvas.clientWidth, H = g.canvas.clientHeight;
    if (!L) { L = layout(W, H); if (m) { tm.out = L.lastEnd + 2500; tm.x1 = tm.out + 270; cx.done(tm.x1 + 30); }   // the exit follows the last flap: 2.5 s of everything readable
      if (m) clacks(sd, [...landings(nameT.cells), ...landings(callT.cells), ...landings(subT.cells), ...(lineT ? landings(lineT.cells) : [])].sort((x, y) => x - y).filter((x, i, arr) => !i || x - arr[i - 1] >= 40), .07); }
    const Hh = L.Hh;
    if (t >= tm.out + 120) setRem(Math.round(lerp(before, after, eOut(prog(t, tm.out + 120, tm.x1 + 200)))));
    const ws = dartState(wd, m ? t : 1e5, m) ?? dartState(wd, tm.dive, m);
    // --- the camera. The dart is the subject: it is always fitted to a share of the screen, whatever the angle
    const lp = lit.hub ? (lit.hub === 1 ? geo().obull : geo().bull).poly : geo().q[lit.i].pieces[lit.k].poly, ql = lit.hub ? [] : [geo().q[lit.i].lab];
    const phE = (side > 0 ? 255 : -75) * RAD, Tc = add(T, [0, 0, 18]), finPos = add(Tc, mul(dirOf(58 * RAD, phE), 170));
    // the tip lands inside the screen with a margin: the final view is fitted on the piece, the dart and the labels, then kept off the borders
    const finArea = L.land ? {x: 24, y: 24, w: W * .58 - 48, h: Hh - 48} : {x: 24, y: 24, w: W - 48, h: Hh * BF - 66};
    const fitS = L.fit ??= fitCam(camFromPos(finPos, Tc, {}), [...dartPts(T, a), ...lp, ...ql], finArea, W, Hh);
    let spec;
    if (!m) spec = fitS;
    else {
      // orbit around the dart's middle: from below and to the side, to the final view
      const e = eIO(prog(t, tm.orb0, tm.orb1)), th = lerp(48, 60, e) * RAD, ph = phE + side * lerp(22, 0, e) * RAD;
      const mid = add(ws.tip, mul(ws.a, 66)), base = camFromPos(add(mid, mul(dirOf(th, ph), lerp(120, 150, e))), mid, {}), dp = dartPts(ws.tip, ws.a);
      // approach: the dart alone, more than half the height. Time stopped: the dart still huge, with the spot it is about to hit under its tip
      const spA = fitCam(base, dp, {x: 10, y: Hh * .03, w: W - 20, h: Hh * .6}, W, Hh, 5);
      const spH = fitCam(base, [...dp, T], {x: 10, y: 6, w: W - 20, h: Hh - 12}, W, Hh, 5);
      const sp = mixCam(spA, spH, eIO(prog(t, 1450, 1950)));
      spec = mixCam(sp, fitS, eIO(prog(t, HIT - 80, HIT + 760)));
      // the hit kicks the camera: a punch of zoom, a second one on the huge win
      const age = t - HIT; if (age > 0) spec = {...spec, zoom: spec.zoom * (1 + [.02, .045, .09][LV - 1] * Math.exp(-age / 90) + (LV === 3 ? .04 * Math.exp(-Math.abs(age - 150) / 60) : 0))};
    }
    // the tip stays between 30 and 70 % of the width, whatever the segment
    { const Vt = makeView(spec, W, Hh), tc = toCam(Vt, ws.tip); if (tc[2] > NEAR) { const x = scr(Vt, tc)[0]; spec = {...spec, ax: spec.ax + (x < W * .3 ? W * .3 - x : x > W * .7 ? W * .7 - x : 0) / W}; } }
    const V = makeView(spec, W, Hh);
    // the board's own camera: far behind the dart at first, anchored under the dart's tip, then blended into the real view
    let Vb = V, shadows = true;
    if (m && t < HIT + 250) {
      // the target is half the width or more from the first image, ahead of the tip ON the dart's own line, and rushes at it without a pause until the hit
      const p = prog(t, tm.w0, HIT), sb0 = cam({c: T, d: 800 * (150 / 800) ** (p ** 1.4), th: 44 * RAD, ph: phE, zoom: 1});
      const V0 = makeView(sb0, W, Hh), tp = scr(V, toCam(V, ws.tip)), fl = scr(V, toCam(V, add(ws.tip, mul(ws.a, 100)))), pT = scr(V0, toCam(V0, T));
      let ux = tp[0] - fl[0], uy = tp[1] - fl[1]; const ul = Math.hypot(ux, uy) || 1; ux /= ul; uy /= ul;
      let sMax = 300; for (const [lo, hi, o, u] of [[W * .2, W * .8, tp[0], ux], [Hh * .3, Hh * .85, tp[1], uy]]) if (Math.abs(u) > 1e-3) sMax = Math.min(sMax, Math.max(0, ((u > 0 ? hi : lo) - o) / u));
      const s = sMax * (1 - p ** 1.6), eb = eIO(prog(t, HIT - 150, HIT + 250));
      const anch = {...sb0, ax: .5 + (tp[0] + ux * s - pT[0]) / W, ay: .5 + (tp[1] + uy * s - pT[1]) / Hh};
      Vb = makeView(mixCam(anch, spec, eb), W, Hh); shadows = eb > .98;
    }
    g.save();
    if (m && t < tm.w1) wipeClip(g, W, H, eIO(prog(t, tm.w0, tm.w1)));
    else if (m && t > tm.out) wipeClip(g, W, H, 1 - eIO(prog(t, tm.out, tm.x1)));
    if (t >= tm.w0) {
      const hitP = m ? prog(t, HIT, HIT + 250) : 1;
      g.fillStyle = LV === 3 ? mix(STAGE, pal.c, m ? eOut(prog(t, HIT, HIT + 140)) : 1) : STAGE; g.fillRect(0, 0, W, H);   // level 3: the whole screen in the player's solid colour, the board an ink silhouette on it
      const fade = m ? eOut(prog(t, HIT, HIT + 170)) : 1, vibs = m ? vibOf([wd], t).map(v => ({...v, amp: v.amp * [.7, 1, 1.8][LV - 1]})) : [];
      drawTarget(g, Vb, {rimCol: LV === 2 ? pal.t : null, fade, lit, litCol: LV === 3 ? PAPER : pal.c, litEdge: fade > .02 ? '#ffffff' : null, vib: vibs});
      if (shadows) paintDarts(g, V, [ws], pal); else sortedDart(g, V, ws, pal);
      // the one flash of the scene, on the huge win only: the player's colour, gone in 150 ms
      if (m && LV === 3 && t >= HIT && t < HIT + 150) { g.globalAlpha = .85 * (1 - prog(t, HIT, HIT + 150)); g.fillStyle = pal.c; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
      // the display: the first name, the call, "gagne la manche" on one plate, the true line
      const rise = m ? eOut(prog(t, tm.band, tm.band + 280)) : 1, b = L.band;
      if (t >= tm.band - 10 || !m) {
        g.save();
        const off = (1 - rise) * (L.land ? b.w : Hh * .5);
        g.translate(L.land ? off : 0, L.land ? 0 : off);
        // level 1: one band, behind the name only. Level 2: the lower half. Level 3: no band, the whole screen is the colour
        const y0 = LV === 1 ? L.nY0 - 16 : 0, y1 = LV === 1 ? L.nY1 + 16 : H;
        if (LV < 3) {
          g.beginPath(); if (L.land) { g.moveTo(b.x + 26, y0); g.lineTo(W + 30, y0); g.lineTo(W + 30, y1); g.lineTo(b.x, y1); } else if (LV === 1) { g.moveTo(-10, y0 + 22); g.lineTo(W + 10, y0); g.lineTo(W + 10, y1); g.lineTo(-10, y1 + 22); } else { g.moveTo(-10, b.y + 26); g.lineTo(W + 10, b.y); g.lineTo(W + 10, H + 40); g.lineTo(-10, H + 40); }
          g.closePath(); g.fillStyle = pal.c; g.fill();
        }
        const tt = m ? t : 1e5, soft = LV === 1 ? {top: '#243044', bot: '#1a2230'} : {top: '#10151d', bot: '#0b0f15'}; drawCells(g, nameT.cells, tt);
        drawCells(g, callT.cells, tt, {...soft, ink: pal.t ?? PAPER});
        drawCells(g, subT.cells, tt, soft);
        if (lineT) drawCells(g, lineT.cells, tt, {top: PAPER, bot: '#dfe2e7', ink: INK});
        g.restore();
      }
    }
    g.restore();
    if (m && t >= tm.w0 && t < tm.w1) wipeBand(g, W, H, eIO(prog(t, tm.w0, tm.w1)), pal.c);
    if (m && t > tm.out) wipeBand(g, W, H, 1 - eIO(prog(t, tm.out, tm.x1)), pal.c);
  });
  if (!m) cx.anim(cv.el, [{opacity: 0}, {opacity: 1, offset: 170 / 4600}, {opacity: 1, offset: 1 - 170 / 4600}, {opacity: 0}], {duration: 4600, fill: 'both'});
  cx.done(m ? tm.x1 + 30 : 4600);
}
// the dart without the shadows it throws on the board (they would not match the board's own camera)
const sortedDart = (g, V, st, pal) => { if (st) drawDart(g, V, st, pal); };

// ---------- tense: the focus pull (the board stays flat and touchable) ----------
const svgOn = cx => cx.svg.getBoundingClientRect().width > 0;
function tense(cx) {
  const f = cx.finish; if (!f || !svgOn(cx)) return;   // entered with the pad: the board is not on screen, the page's own "Finition" beats
  const m = !cx.rm, pal = cx.pal(cx.who);
  // the page dims the board and blinks the sector itself: this scene does both, once
  const st = document.createElement('style'); st.textContent = '#board.tense [data-m]:not(.aim){filter:none!important}#board .aim{animation:none!important}'; cx.add(document.head, st);
  // the piece, in board units (y down)
  const P2 = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
  let poly, mid;
  if (f.n === 25) { const r = f.m === 2 ? R.bull : R.obull; poly = Array.from({length: 24}, (_, j) => P2(r, j / 24 * TAU)); mid = [0, 0]; }
  else {
    const am = (Math.max(0, ORDER.indexOf(f.n)) * 18 - 90) * RAD, [r1, r2] = f.m === 3 ? [R.tIn, R.tOut] : f.m === 2 ? [R.dIn, R.dOut] : [R.tOut, R.dIn];
    poly = [...Array.from({length: 9}, (_, j) => P2(r2, am - 9 * RAD + j * 18 * RAD / 8)), ...Array.from({length: 9}, (_, j) => P2(r1, am + 9 * RAD - j * 18 * RAD / 8))]; mid = P2((r1 + r2) / 2, am);
  }
  const label = f.n === 25 ? (f.m === 2 ? 'BULL' : '25') : (['', '', 'D', 'T'][f.m] ?? '') + f.n;
  // the label frame, on flaps: cells relative to the frame's corner
  const ch = 50, cw = ch / ASP, gp = cw * GAPK, pad = 8, bar = 7, n = [...label].length, LW = bar + 2 * pad + n * cw + (n - 1) * gp, LH = 2 * pad + ch;
  const cells = [...label].map((c, i) => ({ch: c, x: bar + pad + i * (cw + gp), y: pad, w: cw, h: ch}));
  spin(cells, 700, {step: 42, flips: () => 3, delay: k => k * 55, seed: 4});
  const sd = cx.snd;
  if (m) { sd.tone({at: 640, f: 190, to: 80, dur: 130, vol: .26}); sd.noise({at: 640, dur: 40, f: 2400, q: 2.5, vol: .22}); clacks(sd, landings(cells), .06); }
  else sd.tone({at: 0, f: 190, to: 80, dur: 120, vol: .2});
  cx.say(`Pour la manche : ${['', '', 'double ', 'triple '][f.m] ?? ''}${f.n === 25 ? 'bull' : f.n}`);
  // the number of the segment is printed outside the double: the frame takes it in, so nothing is drawn over it
  const numAt = f.n === 25 ? null : P2((R.dOut + R.num) / 2 + 2, (Math.max(0, ORDER.indexOf(f.n)) * 18 - 90) * RAD);
  const geom = () => {
    const pts = poly.map(([x, y]) => cx.toScreen(x, y)), P = cx.toScreen(mid[0], mid[1]), C = cx.toScreen(0, 0), E = cx.toScreen(R.rim, 0);
    const all = numAt ? [...pts, ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => cx.toScreen(numAt[0] + sx * 12, numAt[1] + sy * 12))] : pts;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; all.forEach(q => { x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); });
    const pd = 8, cxb = (x0 + x1) / 2, cyb = (y0 + y1) / 2, hw = Math.max(24, (x1 - x0) / 2 + pd), hh = Math.max(24, (y1 - y0) / 2 + pd);
    return {pts, P, C, ru: Math.hypot(E.x - C.x, E.y - C.y), box: {x: cxb, y: cyb, hw, hh}};
  };
  const INKA = 'rgba(11,13,16,.75)';
  const cvh = cx.canvas((g, t) => {
    const W = g.canvas.clientWidth, H = g.canvas.clientHeight, G = geom(), {P, C, box} = G;
    const e = m ? kf(t, [[0, 0], [520, 1.035, eOut5], [640, 1, eIO]]) : 1, lock = m ? prog(t, 640, 720) : 1, veil = m ? eOut(prog(t, 0, 520)) : 1;
    const bx0 = box.x - box.hw, bx1 = box.x + box.hw, by0 = box.y - box.hh, by1 = box.y + box.hh;
    // a light veil over the board, with the framed piece and its number left open
    g.save(); g.beginPath(); g.arc(C.x, C.y, G.ru, 0, TAU); g.clip(); g.beginPath(); g.rect(0, 0, W, H); g.rect(bx0, by0, 2 * box.hw, 2 * box.hh); g.fillStyle = `rgba(5,7,10,${.35 * veil})`; g.fill('evenodd'); g.restore();
    // two fine wires cross on the piece and stop at the frame's outer edge
    g.save(); g.beginPath(); g.arc(C.x, C.y, G.ru * 1.04, 0, TAU); g.clip(); g.beginPath(); g.rect(0, 0, W, H); g.rect(bx0 - 4, by0 - 4, 2 * box.hw + 8, 2 * box.hh + 8); g.clip('evenodd');
    const lx = lerp(W / 2, P.x, e), ly = lerp(H / 2, P.y, e);
    [[INKA, 3.6], ['rgba(246,247,249,.92)', 1.5]].forEach(([col, w]) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(lx, 0); g.lineTo(lx, H); g.moveTo(0, ly); g.lineTo(W, ly); g.stroke(); });
    g.restore();
    // four sharp corner brackets leave the screen corners and settle on the frame
    const arm = clamp(Math.min(box.hw, box.hh) * .32, 9, 17), bw = lerp(3, 5.6, lock);
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sy]) => {
      const hx = sx > 0 ? W - 8 : 8, hy = sy > 0 ? H - 8 : 8, bx = box.x + sx * box.hw, by = box.y + sy * box.hh, x = lerp(hx, bx, e), y = lerp(hy, by, e);
      [[INKA, bw + 3.4], [PAPER, bw]].forEach(([col, w]) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'butt'; g.lineJoin = 'miter'; g.beginPath(); g.moveTo(x - sx * arm, y); g.lineTo(x, y); g.lineTo(x, y - sy * arm); g.stroke(); });
    });
    // the label, hooked under the brackets, toward the middle of the board
    let vx = C.x - P.x, vy = C.y - P.y; const vl = Math.hypot(vx, vy); if (vl < 4) { vx = 0; vy = -1; } else { vx /= vl; vy /= vl; }
    const hx = Math.abs(vx) * LW / 2 + Math.abs(vy) * LH / 2, hy = Math.abs(vx) * LH / 2 + Math.abs(vy) * LW / 2, ex = Math.min(box.hw / Math.max(Math.abs(vx), 1e-3), box.hh / Math.max(Math.abs(vy), 1e-3)) + 6, dd = ex + 8 + hx;
    const lcx = clamp(box.x + vx * dd, LW / 2 + 6, W - LW / 2 - 6), lcy = clamp(box.y + vy * dd, LH / 2 + 6, H - LH / 2 - 6), lx0 = lcx - LW / 2, ly0 = lcy - LH / 2;
    const show = m ? eOut(prog(t, 560, 700)) : 1;
    if (show > 0) {
      g.save(); g.globalAlpha = show;
      g.strokeStyle = PAPER; g.lineWidth = 3; g.beginPath(); g.moveTo(box.x + vx * ex, box.y + vy * ex); g.lineTo(lcx - vx * hx, lcy - vy * hy); g.stroke();
      g.beginPath(); rr(g, lx0, ly0, LW, LH, 6); g.fillStyle = '#0b0f15'; g.fill(); g.strokeStyle = PAPER; g.lineWidth = 2.5; g.stroke();
      g.fillStyle = pal.c; g.fillRect(lx0 + 2, ly0 + 2, bar, LH - 4);
      g.translate(lx0, ly0); drawCells(g, cells, m ? t : 1e5); g.restore();
    }
    return t < 1100;
  });
  if (!m) cx.anim(cvh.el, [{opacity: 0}, {opacity: 1}], {duration: 160});
  cx.on(window, 'scroll', cvh.wake, {passive: true}); cx.on(window, 'resize', cvh.wake);
}

// ---------- lead: the ranking board flips ----------
function lead(cx) {
  const m = !cx.rm, now = cx.lead?.now ?? cx.who, old = cx.lead?.old ?? (now + 1) % cx.names.length, volEl = document.getElementById('vol');
  if (!volEl) return;
  const nm = i => String(cx.names[i] ?? '').toUpperCase(), chars = s => [...s];
  const N = Math.min(18, Math.max(chars(nm(old)).length, chars(nm(now)).length, 3));
  const pad = (s, k) => { const c = chars(s).slice(0, N); while (c.length < N) c.push(' '); return c; };
  const diff = Math.abs((cx.scores.after[old] ?? 0) - (cx.scores.after[now] ?? 0)), gapTxt = diff === 1 ? "1 POINT D'AVANCE" : `${diff} POINTS D'AVANCE`;
  const sd = cx.snd, S0 = 620; let END = 2650;
  const rank = ['1', '2'];
  // the zone: the "Volée" block down to "Dernière volée", and up to 90 px over the top of the board
  const land = cx.W > cx.H * 1.15;
  let Z = null;
  const zone = () => {
    const a = volEl.getBoundingClientRect(), l = document.getElementById('last')?.getBoundingClientRect(), b = document.getElementById('boardBox')?.getBoundingClientRect();
    const y0 = a.top, y1 = land ? Math.max(a.bottom, l?.bottom ?? 0) : Math.min(Math.max(l?.bottom ?? a.bottom, (b?.top ?? 0) + 90), a.top + 240);
    return {x: a.left, y: y0, w: a.width, h: Math.max(y1 - y0, 96)};
  };
  let rows = null, line = null, tags = null;
  const build = () => {
    Z = zone(); const ip = 8, availW = Z.w - 2 * ip - 12, availH = Z.h - 2 * ip;
    // the gap on one plate across the width, then two rows sharing the rest of the height; the cells as big as the longer name allows
    const pl = plateText([gapTxt], {x: Z.x + ip, y: 0, w: Z.w - 2 * ip, h: availH * .26});
    const rowH = (availH - pl.h - 8) / 2, h0 = Math.min(rowH - 10, 100);
    // "En tête" gets its room first: big and in light ink, at the right of the leader's row
    const tagFs0 = Math.min(h0 * .55, 46), tagW = (measure('EN TÊTE') + .34) * tagFs0 + 12;
    let cw = Math.min(h0 / ASP, (availW - tagW) / ((N + 1.2) * (1 + GAPK))), gp = cw * GAPK, h = cw * ASP;
    // long names: one plate per name (the whole name turns as a block) instead of tiny cells
    const plateMode = cw * ASP * .96 < 40, em = Math.max(measure(nm(old)), measure(nm(now))) + .34, fs0 = h0 / 1.1, pxs = fs0 * 1.1 / ASP * 1.3;
    const pfs = Math.min((availW - pxs - tagW) / em, fs0);
    if (plateMode) { h = pfs * 1.1; cw = h / ASP; }
    const y0 = Z.y + ip + 2, x0 = Z.x + ip + 12, ry = r => y0 + r * rowH + (rowH - h) / 2;
    rows = [0, 1].map(r => ({rank: {ch: rank[r], x: x0, y: ry(r), w: cw, h}, cells: plateMode ? [{ch: nm(r === 0 ? old : now), fs: pfs, x: x0 + pxs, y: ry(r), w: em * pfs, h}] : pad(r === 0 ? nm(old) : nm(now)).map((c, i) => ({ch: c, x: x0 + (1.2 + i) * (cw + gp), y: ry(r), w: cw, h})), y: y0 + r * rowH, h: rowH - 4}));
    pl.cells[0].y = y0 + 2 * rowH + 6; line = pl.cells;
    // "En tête" on the leader's row, only if it fits to the right of the longest name at a readable size
    const rowEnd = (plateMode ? x0 + pxs + em * pfs : x0 + (N + 1.2) * (cw + gp)) + 10, free = Z.x + Z.w - ip - rowEnd, fsT = Math.min(h * .62, free / (measure('EN TÊTE') + .34));
    tags = fsT >= 20 ? plateText(['EN TÊTE'], {x: Z.x + Z.w - ip - free, y: ry(0), w: free, h}, {cap: fsT}).cells : null;
    if (tags) tags[0].x = Z.x + Z.w - ip - tags[0].w;
    // timing: the old order is already in place (no turn); then every letter of both rows turns into the other name, left to right
    rows.forEach((r, ri) => {
      const from0 = pad(ri === 0 ? nm(old) : nm(now)), to0 = pad(ri === 0 ? nm(now) : nm(old)), cs = r.cells, stepMs = 48;
      if (plateMode) {
        const c = cs[0], a = nm(ri === 0 ? old : now), to = nm(ri === 0 ? now : old), scr2 = j => [...to].map((ch, k) => ch === ' ' || ch === '-' ? ch : LET[hash(k * 17 + j * 131 + ri * 7) % 26]).join('');
        c.seq = [a]; c.t0 = 0; c.step = 44; c.end = 0; c.phase2 = {t0: S0 + ri * 60, step: 64, from: a, to, seq: [a, scr2(1), scr2(2), to]}; c.phase2.end = c.phase2.t0 + 3 * 64;
      } else cs.forEach((c, i) => {
        const to = to0[i], a = from0[i];
        c.seq = [a]; c.t0 = 0; c.step = 44; c.end = 0;
        c.phase2 = {t0: S0 + i * Math.min(30, 330 / N) + ri * 30, step: stepMs, from: a, to, seq: [a, ...Array.from({length: 3}, (_, j) => LET[hash(i * 19 + j * 5 + ri * 3 + 1) % 26]), to]};
        const p = c.phase2; if (p.seq[p.seq.length - 2] === to) p.seq[p.seq.length - 2] = LET[(LET.indexOf(to) + 5) % 26] ?? 'Q'; p.end = p.t0 + (p.seq.length - 1) * p.step;
      });
      r.swapEnd = Math.max(...cs.map(c => c.phase2.end));
      r.rank.seq = [rank[ri]]; r.rank.t0 = 0; r.rank.step = 44; r.rank.end = 0;
    });
    const lEnd = spinPlates(line, S0 + 380, {seed: 2}), tEnd = tags ? spinPlates(tags, Math.max(rows[0].swapEnd, S0 + 300), {seed: 6}) : 0;
    END = Math.max(rows[0].swapEnd, rows[1].swapEnd, lEnd, tEnd) + 2000 + 160;   // everything stays readable 2 s after the last flap, then the 160 ms fade
    if (m) cx.done(END);
    if (m) {
      const times = [...rows.flatMap(r => r.cells.map(c => c.phase2.end)), ...landings(line), ...(tags ? landings(tags) : [])].sort((a, b) => a - b).filter((x, i, arr) => !i || x - arr[i - 1] >= 40);
      clacks(sd, times, .06); sd.tone({at: Math.max(rows[0].swapEnd, rows[1].swapEnd) - 40, f: 587, dur: 150, type: 'triangle', vol: .16}); sd.tone({at: Math.max(rows[0].swapEnd, rows[1].swapEnd) + 90, f: 880, dur: 190, type: 'triangle', vol: .16});
    } else sd.tone({at: 0, f: 587, dur: 150, type: 'triangle', vol: .14});
  };
  cx.say(`${nm(now)} passe en tête, devant ${nm(old)}`);
  const colAt = (ri, t, final) => ri === 0 ? (t < S0 ? cx.pal(old).c : t < rows[0].swapEnd ? '#2a3340' : cx.pal(now).c) : (t < S0 ? cx.pal(now).c : t < rows[1].swapEnd ? '#2a3340' : cx.pal(old).c);
  const cv2 = cx.canvas((g, t) => {
    const W = g.canvas.clientWidth;
    if (!rows) build();
    const tt = m ? t : 1e5, out = m ? 1 - prog(t, END - 160, END) : 1;
    g.save(); g.globalAlpha = out;
    // the panel hides what is under it (the page keeps working under a canvas that does not catch touches)
    g.fillStyle = '#0d1219'; g.fillRect(Z.x - 2, Z.y - 2, Z.w + 4, Z.h + 4);
    g.fillStyle = '#161d27'; g.fillRect(Z.x, Z.y, Z.w, 3);
    rows.forEach((r, ri) => {
      g.fillStyle = '#151c26'; g.fillRect(Z.x + 6, r.y + 3, Z.w - 12, r.h);
      const col = m ? colAt(ri, t) : cx.pal(ri === 0 ? now : old).c;
      g.fillStyle = col; g.fillRect(Z.x + 6, r.y + 3, 8, r.h);
      drawFlap(g, r.rank, cellAt(r.rank, tt), {ink: PAPER});
      r.cells.forEach(c => {
        let st;
        if (!m) st = {from: ' ', to: c.phase2.to, q: 0};
        else if (t >= c.phase2.t0) { const p = c.phase2, n = p.seq.length - 1, u = (t - p.t0) / p.step; if (u >= n) st = {from: p.to, to: p.to, q: 0}; else { const k = Math.floor(u); st = {from: p.seq[k], to: p.seq[k + 1], q: (u - k) ** 1.4}; } }
        else st = cellAt(c, t);
        drawFlap(g, c, st);
      });
    });
    drawCells(g, line, tt);
    if (tags && (!m || t > rows[0].swapEnd)) { const pc = cx.pal(now).c, v = hexv(pc), lum = (.299 * v[0] + .587 * v[1] + .114 * v[2]) / 255; drawCells(g, tags, tt, lum > .62 ? {top: pc, bot: darker(pc, .2), ink: INK} : {top: darker(pc, .1), bot: darker(pc, .3), ink: PAPER}); }
    g.restore();
  });
  if (!m) cx.anim(cv2.el, [{opacity: 0}, {opacity: 1, offset: 170 / 2400}, {opacity: 1, offset: 1 - 170 / 2400}, {opacity: 0}], {duration: 2400, fill: 'both'});
  cx.done(m ? END : 2400);
}

// ---------- double and triple: the replay window and the total on split-flaps ----------
// One strike = one note = one turn of the flaps: 2 strikes for a double, 3 for a triple, on the clock of cx.strike. Every strike the whole cartouche takes the blow (dry squash, then back).
// Level 1: a plate hooked next to the segment. 2: bigger plate, a small replay if it stays readable. 3: replay window opposite the segment and a big plate. 4: wide window, the camera turns around
// THE dart planted in THE segment, then the total fills the frame, then the line.
const HL = {
  1: {share: .30, f0: 1,   at: 0,   out: 70,  step: 30, amp: .10, hcap: .12},
  2: {share: .34, f0: .86, at: 0,   out: 140, step: 34, amp: .11, hcap: .36},
  3: {share: .52, f0: .74, at: 240, out: 170, step: 40, amp: .12, hcap: .42},
  4: {share: .94, f0: .56, at: 340, out: 190, step: 46, amp: .13, hcap: .66}
};
const BEZ = INK, DG = '0123456789';
const litOf = (m, n) => n === 25 ? {hub: m === 2 ? 2 : 1} : {i: Math.max(0, ORDER.indexOf(n)), k: m === 3 ? 1 : 3};
// One text on plates, as big as the width and the height allow; two lines only when that makes it clearly bigger. Cells are placed later (centre + top).
// floor = smallest body size of a line under a number: read from afar, capitals 26 px high (a 37 px body), less in a short zone (a phone on its side); on two lines if need be
function linePlate(str, wMax, capH, floor = 0) {
  const F0 = floor, up = str.toUpperCase(), one = plateText([up], {x: 0, y: 0, w: wMax, h: floor ? Math.max(capH, F0 * 1.1) : capH});
  const sp = splitLines(up, 2);
  if (sp.length > 1) {
    const two = plateText(sp, {x: 0, y: 0, w: wMax, h: floor ? Math.max(capH * 1.75, F0 * 2.4) : capH * 1.75});
    if (two.fs > one.fs * 1.3 || floor && one.fs < F0 && two.fs > one.fs * 1.05) return two;
  }
  return one;
}
const stackCells = (pl, cxm, top) => { const gp = pl.fs * .1; pl.cells.forEach(c => { c.x = cxm - c.w / 2; c.y = top + c.row * (c.h + gp); }); return pl; };

// The screen as the double, triple and expr scenes use it: the zone opposite the segment (the other half of the board's half in portrait, the part right of the board in landscape)
function zoneOf(cx) {
  const W = cx.W, H = cx.H, Hh = H - barH(), land = W > H * 1.15, M = 10;
  const P = cx.toScreen(cx.x ?? 0, cx.y ?? 0), Cb = cx.toScreen(0, 0), Eb = cx.toScreen(R.rim, 0), ru = Math.hypot(Eb.x - Cb.x, Eb.y - Cb.y);
  // never over "Raté" and "Annuler": the zone stops above them
  const tops = ['missBtn', 'undoBtn'].map(i => document.getElementById(i)?.getBoundingClientRect().top).filter(v => v > 40), bot = Math.min(Hh, ...tops);
  let zone;
  if (land) { const bx = Cb.x + ru + 14; zone = Cb.x < W / 2 ? {x: bx, y: M, w: W - bx - M, h: bot - 2 * M} : {x: M, y: M, w: Cb.x - ru - 14 - M, h: bot - 2 * M}; }
  else { const up = P.y - 36 - M, down = bot - M - (P.y + 36), low = P.y <= Cb.y + 8;   // opposite half of the board, unless it is much tighter
    const pref = low ? down : up, other = low ? up : down, flip = pref < 170 && other > pref * 1.15 || other > pref * 1.6;   // a tight opposite half gives way
    zone = (low ? flip : !flip) ? {x: M, y: M, w: W - 2 * M, h: up} : {x: M, y: P.y + 36, w: W - 2 * M, h: down}; }
  return {W, H, Hh: bot, land, M, P, Cb, ru, zone};
}

function hitScene(cx) {
  const L = cx.force.level, K = HL[L], m = !cx.rm, len = cx.len, pal = cx.pal(cx.who), tot = cx.total, n = tot.length, nd = String(tot[n - 1]).length;
  const ts = cx.strike(n, L, {at: K.at}), tEnd = len - K.out, vr = cx.variant ?? 0;
  const {W, H, Hh, land, M, P, Cb, ru, zone} = zoneOf(cx);
  const Wref = land ? zone.w : W;
  // ----- the number plate
  const pw = Math.min(K.share * Wref, L === 1 ? Math.max(80, ru * .6) : 1e9), pad = clamp(pw * .045, 4, 12);
  // the plate, its line and its gloss, for a given plate height; level 3 shrinks them (gloss first) until the replay window above keeps a readable height
  const build = (hc, wantSub) => {
    const sz = flapText('0'.repeat(Math.max(2, nd)), {x: 0, y: 0, w: pw - 2 * pad, h: hc - 2 * pad}, {asp: L === 4 ? 1.1 : ASP});
    const cw = sz.w, ch = sz.h, gp = cw * GAPK, tw = nd * cw + (nd - 1) * gp, pl = {w: tw + 2 * pad, h: ch + 2 * pad, pad, cw, ch, gp};
    const lw = Math.min(L === 1 ? Wref * .5 : L === 2 ? Wref * .66 : L === 3 ? pw * 1.08 : Wref * .92, land ? zone.w : W - 2 * M), gap = Math.max(5, pl.w * .04);
    const ln = cx.line ? linePlate(cx.line, lw, pl.h * (L === 1 ? .62 : L === 2 ? .56 : L === 3 ? .34 : .3), Math.min(26 / CAP, zone.h * .2)) : null;
    let sb = null;
    if (cx.sub && wantSub && L >= 3) { sb = linePlate(cx.sub, Math.max(ln?.tw ?? pl.w, pl.w), (ln?.h ?? pl.h * .3) * .6); if (sb.fs < 22) sb = null; }
    return {pl, ln, sb, gap, cw, ch, gp, stH: pl.h + (ln ? gap + ln.th : 0) + (sb ? gap + sb.th : 0), stW: Math.max(pl.w, ln?.tw ?? 0, sb?.tw ?? 0)};
  };
  const hc0 = L === 1 ? Hh * K.hcap : zone.h * K.hcap;
  let B0 = build(hc0, true);
  if (L >= 3) for (const [f, sub] of [[1, true], [1, false], [.85, false], [.7, false], [.6, false]]) { B0 = build(hc0 * f, sub); if (B0.stH <= zone.h - 16) break; }   // the block always fits above the buttons
  const {pl, ln, sb, gap, cw, ch, gp, stH, stW} = B0;
  // ----- where it all goes
  let st, win = null, subj = null, vig = false;   // st: the stack of plates {x, y}; win: replay window {x, y, w, h}; subj: where the dart and the segment must stay (window coordinates)
  if (L === 1) {
    // next to the segment, never over the dart the page draws there (up and to the right of the tip): the first free spot among four directions
    let vx = Cb.x - P.x, vy = Cb.y - P.y; const vl = Math.hypot(vx, vy); if (vl < 6) { vx = 0; vy = 1; } else { vx /= vl; vy /= vl; }
    const u = cx.unit, dart = {x0: P.x - 6, x1: P.x + 52 * u, y0: P.y - 64 * u, y1: P.y + 6};
    const dirs = vr ? [[-vy, vx], [vy, -vx], [vx, vy], [-vx, -vy]] : [[vx, vy], [-vy, vx], [vy, -vx], [-vx, -vy]];
    let best = null;
    dirs.forEach(([dx, dy]) => {
      const off = Math.hypot(dx * stW / 2, dy * stH / 2) + 16 * u + 6, x = clamp(P.x + dx * off - stW / 2, M, W - M - stW), y = clamp(P.y + dy * off - stH / 2, M, Hh - M - stH);
      const ov = Math.max(0, Math.min(x + stW, dart.x1) - Math.max(x, dart.x0)) * Math.max(0, Math.min(y + stH, dart.y1) - Math.max(y, dart.y0));
      if (!best || ov < best.ov - 1) best = {x, y, ov, v: [dx, dy]};
    });
    st = best;
  } else if (L === 2) {
    const vh = pl.w * .8; vig = pl.w >= 118 && stH + vh + gap <= zone.h;
    const tH = stH + (vig ? vh + gap : 0), x = land ? zone.x + (zone.w - stW) / 2 : clamp(P.x - stW / 2, zone.x, zone.x + zone.w - stW);
    const y0 = zone.y + (zone.h - tH) / 2;
    st = {x, y: y0 + (vig ? vh + gap : 0)};
    if (vig) win = {x: x + (stW - pl.w) / 2, y: y0, w: pl.w, h: vh};
  } else if (L === 4) {
    // wide window; the plate starts small in its bottom-left corner, the last strike makes it fill the frame
    win = land ? {x: zone.x - 8, y: 0, w: W - zone.x + 8, h: Hh} : {x: 0, y: zone.y - 4, w: W, h: zone.h + 4};
    st = {x: win.x + (win.w - stW) / 2, y: win.y + win.h - stH - M};
    const small = pl.w * .56 + 22; subj = {x: small, y: 14, w: win.w - small - 16, h: win.h - 28};
  } else {
    // level 3: ONE block, the replay window with the total in its empty half (the side away from the tip), all above the buttons
    const subRight = P.x >= Cb.x - 4;
    win = land ? {x: zone.x, y: zone.y, w: zone.w, h: zone.h} : {x: zone.x + W * .02, y: zone.y, w: zone.w - W * .04, h: zone.h};
    st = {x: subRight ? win.x + 8 : win.x + win.w - stW - 8, y: win.y + win.h - stH - 8};
    subj = {x: subRight ? stW + 22 : 6, y: 6, w: Math.max(90, win.w - stW - 28), h: win.h - 12};
  }
  if (L === 2 && win) subj = {x: 4, y: 4, w: win.w - 8, h: win.h - 8};
  const pcx = st.x + stW / 2, pby = st.y + stH;   // plate: centre x, and the bottom of the stack (the plate grows from there)
  const plx = pcx - pl.w / 2;
  // text plates
  if (ln) stackCells(ln, pcx, st.y + pl.h + gap);
  if (sb) stackCells(sb, pcx, st.y + pl.h + gap + ln.th + gap);
  // ----- faces of the number cells
  const stage = tot.map(v => String(v).padStart(nd, ' ')), STEP = K.step, LEAD = 8;
  const t0j = (k, j) => ts[k] - LEAD + j * 14;
  const faceAt = (j, t) => {
    let k = -1; for (let i = 0; i < n; i++) if (t >= t0j(i, j)) k = i;
    if (k < 0) return null;
    const from = k ? stage[k - 1][j] : ' ', to = stage[k][j];
    if (!m) return {from: to, to, q: 0};
    let mid = DG[hash(j * 31 + k * 7 + 3) % 10]; if (mid === from || mid === to) mid = DG[(DG.indexOf(mid) + 3) % 10];
    const seq = [from, mid, to], u = (t - t0j(k, j)) / STEP;
    if (u >= 2) return {from: to, to, q: 0};
    const i = Math.floor(u); return {from: seq[i], to: seq[i + 1], q: (u - i) ** 1.4};
  };
  const solid = L >= 3, cellCol = solid ? {top: pal.c, bot: darker(pal.c, .2), ink: pal.i} : {top: '#1b2330', bot: '#131a23', ink: PAPER};
  // line and gloss turn on one flip each: L1-2 as the first strike lands, L3 just before the last, L4 right after it
  const lnAt = L <= 2 ? ts[0] + 30 : L === 3 ? ts[n - 1] - 50 : ts[n - 1] + 30;
  if (ln) spinPlates(ln.cells, lnAt, {step: 40, gap: 0, seed: 2});
  if (sb) spinPlates(sb.cells, lnAt + 90, {step: 40, gap: 0, seed: 7});
  // ----- the replay
  const T3 = [cx.x, -cx.y, 0], lit = litOf(cx.m, cx.n), B = geo(), Tc = add(T3, [0, 0, 16]);
  const lp = lit.hub ? (lit.hub === 1 ? B.obull : B.bull).poly : B.q[lit.i].pieces[lit.k].poly, ql = lit.hub ? [] : [B.q[lit.i].lab];
  const tilt = vr ? [-.12, .2] : [.05, .25], a = nrm([tilt[0], tilt[1], 1]), r3 = Math.hypot(T3[0], T3[1]), side = vr ? -1 : 1;
  const ph0 = (r3 > 10 ? Math.atan2(T3[1], T3[0]) + Math.PI : 255 * RAD) + side * 16 * RAD;
  const ORB = [0, 14, 40, 150][L - 1] * RAD, L0 = 100, REM0 = L >= 3 && K.at ? 60 : 0;
  const ctx = lit.hub ? lp : [...B.q[lit.i].pieces.slice(1).flatMap(pc => pc.poly), ...ql], planted = [T3, dartAt({tip: T3, a}, frameOf(a), 70, 0, 0)], keys = REM0 ? [[0, REM0], [K.at, 0, p => p ** 1.7]] : [[0, 0]];
  const DD = {tip: T3, a, roll0: .5, L0, keys, hit: ts[0]};
  const lastHit = t => { let h = ts[0]; ts.forEach(x => { if (t >= x) h = x; }); return h; };
  const paintWin = (g, r, t) => {
    const tt = m ? t : 1e5, ds = dartState({...DD, hit: lastHit(tt)}, tt, m);
    g.save(); g.beginPath(); g.rect(r.x, r.y, r.w, r.h); g.clip(); g.translate(r.x, r.y);
    g.fillStyle = STAGE; g.fillRect(0, 0, r.w, r.h);
    const e = m ? eIO(prog(tt, 0, tEnd)) : 1, th = (L === 4 ? lerp(66, 54, e) : L === 3 ? 62 : 60) * RAD, ph = ph0 + side * ORB * (m ? e : 0);
    const base = camFromPos(add(Tc, mul(dirOf(th, ph), 175)), Tc, {});
    const pts = [...planted, ...ctx, ds.tip, dartAt(ds, frameOf(ds.a), 70, 0, 0)];
    const sp = fitCam(base, pts, subj, r.w, r.h, L === 2 ? 3 : 3.4);
    let punch = 0; if (m) ts.forEach(x => { const age = tt - x; if (age >= 0 && age < 320) punch += .05 * Math.exp(-age / 90); });
    const V = makeView({...sp, zoom: sp.zoom * (1 + punch)}, r.w, r.h);
    const fade = m ? .55 * eOut(prog(tt, ts[0], ts[0] + 160)) : .55, landed = tt >= ts[0];
    const vib = m ? ts.flatMap((x, k) => { const age = tt - x; return age >= 0 && age < 420 ? [{x: T3[0], y: T3[1], amp: (1.5 + .3 * k) * Math.exp(-age / 120) * Math.sin(age * .11)}] : []; }) : [];
    drawTarget(g, V, {rimCol: pal.t, fade, lit: landed ? lit : null, litCol: pal.c, litEdge: landed ? '#ffffff' : null, vib});
    paintDarts(g, V, [ds], pal);
    g.fillStyle = pal.c; g.fillRect(0, 0, 7, r.h);
    g.restore();
    g.strokeStyle = PAPER; g.lineWidth = 2.5; g.strokeRect(r.x, r.y, r.w, r.h);
  };
  // ----- drawing
  const bbox = (() => {
    const x0 = Math.min(win ? win.x : 1e9, st.x), y0 = Math.min(win ? win.y : 1e9, st.y), x1 = Math.max(win ? win.x + win.w : -1e9, st.x + stW), y1 = Math.max(win ? win.y + win.h : -1e9, st.y + stH);
    return {x: x0 - 6, y: y0 - 6, w: x1 - x0 + 12, h: y1 - y0 + 12};
  })();
  // the plate grows with the strikes; level 4 keeps it small until the last one, which fills the frame
  const growth = t => { let k = -1; ts.forEach((x, i) => { if (t >= x) k = i; }); if (k < 0) k = 0; return L === 4 ? (k === n - 1 ? 1 : lerp(.42, .56, n > 2 ? k / (n - 2) : 0)) : lerp(K.f0, 1, n > 1 ? k / (n - 1) : 1); };
  const cv = cx.canvas((g, t) => {
    const tt = m ? t : 1e5;
    g.save();
    // arrival (level 1: slides in from the segment) and the blow of each strike
    let sx = 1, sy = 1, tx = 0, ty = 0, ex = 1;
    if (m) {
      sx = sy = 1 + .02 * eIO(prog(t, ts[n - 1] + 200, tEnd));   // a long hold is never frozen: the block swells by 2 % while it waits
      ts.forEach(x => { const age = t - x; if (age >= 0 && age < 160) { const k = 1 - eOut(age / 160); sy -= K.amp * k; sx += K.amp * .45 * k; } });
      if (L === 1) { const e = eOut(prog(t, 0, 90)); tx = st.v[0] * -12 * (1 - e); ty = st.v[1] * -12 * (1 - e); }
      if (L >= 3 && t < 100) { const e = eOut5(prog(t, 0, 100)); sx *= lerp(.93, 1, e); sy *= lerp(.93, 1, e); }
      if (L === 1 && t > tEnd) { const p = eIn2(prog(t, tEnd, len)); if (vr) sx *= 1 - p; else sy *= 1 - p; }
    }
    const gx = bbox.x + bbox.w / 2, gy = L === 1 ? st.y + stH / 2 : bbox.y + bbox.h / 2;
    g.translate(gx + tx, gy + ty); g.scale(sx, sy); g.translate(-gx, -gy);
    if (m && L >= 2 && t > tEnd) { const p = eIO(prog(t, tEnd, len)); g.beginPath(); g.rect(bbox.x - 2, bbox.y - 2, bbox.w + 4, bbox.h + 4); g.clip(); g.translate(bbox.x, bbox.y); wipeClip(g, bbox.w, bbox.h, 1 - p); g.translate(-bbox.x, -bbox.y); }
    if (win) paintWin(g, win, t);
    // the plate
    if (t >= t0j(0, 0)) {
      const f = m ? growth(t) : 1;
      g.save();
      if (L === 4 && f < 1) { g.translate(win.x + 12, win.y + win.h - 12); g.scale(f, f); g.translate(-plx, -(st.y + pl.h)); }
      else { g.translate(pcx, pby); g.scale(f, f); g.translate(-pcx, -pby); }
      g.beginPath(); rr(g, plx, st.y, pl.w, pl.h, 6); g.fillStyle = solid ? BEZ : pal.c; g.fill(); g.strokeStyle = PAPER; g.lineWidth = 2; g.stroke();
      for (let j = 0; j < nd; j++) {
        const c = {x: plx + pad + j * (cw + gp), y: st.y + pad, w: cw, h: ch}, fc = faceAt(j, t);
        if (fc) drawFlap(g, c, fc, cellCol);
      }
      g.restore();
      if (L === 1) {   // the hook: a thin line from the plate toward the segment, stopping short of it
        const hx = P.x - st.v[0] * 14 * cx.unit, hy = P.y - st.v[1] * 14 * cx.unit, cxm = st.x + stW / 2, cym = st.y + stH / 2, hw = stW / 2, hh = stH / 2;
        const dx = hx - cxm, dy = hy - cym, k = Math.min(hw / Math.max(Math.abs(dx), 1e-3), hh / Math.max(Math.abs(dy), 1e-3));
        if (k < 1) { g.strokeStyle = PAPER; g.lineWidth = 2; g.beginPath(); g.moveTo(cxm + dx * k, cym + dy * k); g.lineTo(hx, hy); g.stroke(); g.fillStyle = pal.c; g.beginPath(); g.arc(hx, hy, 3.4, 0, TAU); g.fill(); g.stroke(); }
      }
    }
    if (ln && t >= lnAt) drawCells(g, ln.cells, tt, {top: '#10151d', bot: BEZ});
    if (sb && t >= lnAt + 90) drawCells(g, sb.cells, tt, {top: '#10151d', bot: BEZ});
    g.restore();
    if (m && L >= 2 && t > tEnd) { g.save(); g.beginPath(); g.rect(bbox.x - 2, bbox.y - 2, bbox.w + 4, bbox.h + 4); g.clip(); g.translate(bbox.x, bbox.y); wipeBand(g, bbox.w, bbox.h, 1 - eIO(prog(t, tEnd, len)), pal.c); g.restore(); }
  });
  if (!m) cx.anim(cv.el, [{opacity: 0}, {opacity: 1, offset: 170 / len}, {opacity: 1, offset: 1 - 170 / len}, {opacity: 0}], {duration: len, fill: 'both'});
  cx.done(len);
}


// ---------- expr: the expression on plates, its gloss under it ----------
// Everything is down by 400 ms: the name turns line by line (first line lands on the first note), the gloss lands on the second. Level 1..4 sets the size and, from 3, the colour.
// "Bed and breakfast" and "Bag of nails" are winks: the second plate is served like a tray, the nails rattle in their bag. Never a failure.
const EL = {1: {share: .62, cap: .15, amp: .06}, 2: {share: .78, cap: .19, amp: .08}, 3: {share: .90, cap: .25, amp: .10}, 4: {share: .96, cap: .32, amp: .12}};
function exprScene(cx) {
  const {name, sub, id} = cx.expr, level = clamp(Math.round(cx.expr.level) || 1, 1, 4), K = EL[level], m = !cx.rm, len = cx.len, pal = cx.pal(cx.who);
  const {W, Hh, land, zone} = zoneOf(cx), Wref = land ? zone.w : W - 2 * 10, bw = K.share * Wref;
  const ts = cx.strike(2, level, {at: 170, gap: 150}), tEnd = len - 150;
  // the name on 1 to 3 plates: the most lines only when they make the text clearly bigger
  const up = name.toUpperCase(), cap = Math.min(zone.h * K.cap * 2.2, Hh * .3);
  let nm = plateText([up], {x: 0, y: 0, w: bw, h: cap});
  for (const k of [2, 3]) { const sp = splitLines(up, k); if (sp.length === k) { const t = plateText(sp, {x: 0, y: 0, w: bw, h: cap * (k === 2 ? 1.7 : 2.3)}); if (t.fs > nm.fs * 1.25) nm = t; } }
  const sb = linePlate(sub, Math.max(nm.tw * .98, bw * .6), nm.fs * .62), gap = Math.max(6, nm.fs * .1), bez = Math.max(4, nm.fs * .09);
  const stH = nm.th + gap + sb.th, stW = Math.max(nm.tw, sb.tw), x0 = land ? zone.x + zone.w / 2 : W / 2, y0 = zone.y + (zone.h - stH) / 2;
  const gp = nm.fs * .1; nm.cells.forEach(c => { c.x = x0 - c.w / 2; c.y = y0 + c.row * (c.h + gp); });
  stackCells(sb, x0, y0 + nm.th + gap);
  // timing: name lines land at ts[0], then every 100 ms; the gloss lands on ts[1]
  const STEP = 56, last = nm.cells.length - 1;
  nm.cells.forEach((c, i) => { const t0 = ts[0] - 3 * STEP + i * 100; c.seq = [' ', ...Array.from({length: 2}, (_, j) => [...c.ch].map((ch, k) => ch === ' ' || ch === '-' ? ch : LET[hash((i + 1) * 977 + j * 131 + k * 17 + 11) % 26]).join('')), c.ch]; c.t0 = t0; c.step = STEP; c.end = t0 + 3 * STEP; });
  spinPlates(sb.cells, ts[1] - 150, {step: 50, gap: 0, seed: 5});
  const land0 = nm.cells.map(c => c.end);
  const solid = level >= 3, colName = solid ? {top: pal.c, bot: darker(pal.c, .2), ink: pal.i} : {top: '#1b2330', bot: '#131a23', ink: PAPER}, colSub = {top: '#10151d', bot: BEZ};
  const bbox = {x: x0 - stW / 2 - bez - 8, y: y0 - bez - 8, w: stW + 2 * bez + 16, h: stH + 2 * bez + 16};
  const wink = (c, i, t) => {   // per plate: [dx, dy, angle]
    const age = t - land0[i]; if (!m || age < 0) return [0, 0, 0];
    if (id === 'nails') { const e = Math.exp(-age / 200); return age < 700 ? [Math.sin(age * .09) * 4 * e, 0, Math.sin(age * .07) * .03 * e] : [0, 0, 0]; }
    return [0, 0, 0];
  };
  const cv = cx.canvas((g, t) => {
    g.save();
    let sx = 1, sy = 1;
    if (m) sx = sy = 1 + .02 * eIO(prog(t, ts[1] + 300, tEnd));   // a long hold is never frozen: the block swells by 2 % while it waits
    if (m) ts.forEach(x => { const age = t - x; if (age >= 0 && age < 160) { const k = 1 - eOut(age / 160); sy -= K.amp * k; sx += K.amp * .45 * k; } });
    const gx = bbox.x + bbox.w / 2, gy = bbox.y + bbox.h / 2;
    g.translate(gx, gy); g.scale(sx, sy); g.translate(-gx, -gy);
    if (m && t > tEnd) { g.beginPath(); g.rect(bbox.x - 2, bbox.y - 2, bbox.w + 4, bbox.h + 4); g.clip(); g.translate(bbox.x, bbox.y); wipeClip(g, bbox.w, bbox.h, 1 - eIO(prog(t, tEnd, len))); g.translate(-bbox.x, -bbox.y); }
    const tt = m ? t : 1e5;
    nm.cells.forEach((c, i) => {
      if (t < c.t0) return;
      let [dx, dy, a] = wink(c, i, t);
      if (id === 'bnb' && i === last && m) {   // the breakfast is served: it slides in from below on a tilt, overshoots, settles
        const p = prog(t, c.t0, c.t0 + 330), e = 1 - (1 - p) ** 3 * Math.cos(p * 9); dy = (1 - e) * 46; a = (1 - e) * -.09;
      }
      g.save(); g.translate(c.x + c.w / 2 + dx, c.y + c.h / 2 + dy); g.rotate(a); g.translate(-(c.x + c.w / 2), -(c.y + c.h / 2));
      g.beginPath(); rr(g, c.x - bez, c.y - bez, c.w + 2 * bez, c.h + 2 * bez, 7); g.fillStyle = solid ? BEZ : pal.c; g.fill(); g.strokeStyle = PAPER; g.lineWidth = 2; g.stroke();
      drawFlap(g, c, cellAt(c, tt), colName); g.restore();
    });
    sb.cells.forEach(c => { if (t < c.t0) return; g.beginPath(); rr(g, c.x - bez * .7, c.y - bez * .7, c.w + bez * 1.4, c.h + bez * 1.4, 6); g.fillStyle = BEZ; g.fill(); g.strokeStyle = PAPER; g.lineWidth = 1.5; g.stroke(); drawFlap(g, c, cellAt(c, tt), colSub); });
    g.restore();
    if (m && t > tEnd) { g.save(); g.beginPath(); g.rect(bbox.x - 2, bbox.y - 2, bbox.w + 4, bbox.h + 4); g.clip(); g.translate(bbox.x, bbox.y); wipeBand(g, bbox.w, bbox.h, 1 - eIO(prog(t, tEnd, len)), pal.c); g.restore(); }
  });
  if (!m) cx.anim(cv.el, [{opacity: 0}, {opacity: 1, offset: 170 / len}, {opacity: 1, offset: 1 - 170 / len}, {opacity: 0}], {duration: len, fill: 'both'});
  cx.done(len);
}

PACKS.c = {name: 'Régie', s180, tense, win, lead, double: hitScene, triple: hitScene, expr: exprScene};
})();
