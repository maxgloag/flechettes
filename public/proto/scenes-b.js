// Pack B "Film": each moment is a tiny film. The scene CUTS to another set (a police photo, a bar counter, a finish-line photo),
// tells its joke in five seconds, then cuts back to the game. Light and cuts do the work, never a crossfade.
// The darts are the actors: one profile drawing, seen from the side, that leans, jumps and slumps. Flat two-tone shapes,
// one light from the top left, hard shadows all on the same side. Sounds stay short (400 ms at most): no crowd, no heartbeat.
(() => {
const RAD = Math.PI / 180, TAU = Math.PI * 2;
const INK = '#0b0d10', PAPER = '#f6f7f9', STAGE = '#0c1016', AMBER = '#e0a12b';
const FONT = '"Saira Condensed","Arial Narrow",sans-serif';
const CAP = .7;   // Saira capitals are 0.7 em high
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const prog = (t, a, b) => clamp((t - a) / (b - a));
const eOut = p => 1 - (1 - p) ** 3, eOut5 = p => 1 - (1 - p) ** 5, eIn = p => p ** 3, eIn2 = p => p * p;
const eIO = p => p < .5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2;
const eBack = p => 1 + 2.4 * (p - 1) ** 3 + 1.4 * (p - 1) ** 2;
const hex = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
const toHex = v => '#' + v.map(c => clamp(Math.round(c), 0, 255).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => { const x = hex(a), y = hex(b); return toHex(x.map((v, i) => lerp(v, y[i], t))); };
const darker = (c, t) => mix(c, '#000000', t);
// Height of the prototype bar pinned at the bottom of the page (the real app has none): layouts keep clear of it
const barH = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--pbh')) || 0;
const seeded = seed => () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;

// ---------- text ----------
// (x, y) = centre of the capitals; hard shadow and outline optional
const txt = (g, s, x, y, size, o = {}) => {
  g.save(); g.globalAlpha *= o.a ?? 1; g.translate(x, y); if (o.rot) g.rotate(o.rot); if (o.sc && o.sc !== 1) g.scale(o.sc, o.sc);
  g.font = `${o.w ?? 800} ${size}px ${FONT}`; g.textAlign = o.align ?? 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'miter'; g.miterLimit = 2;
  if (o.ls) g.letterSpacing = `${o.ls}px`;
  const by = size * CAP / 2;
  if (o.shadow) { g.fillStyle = o.shadow; g.fillText(s, size * .035, by + size * .045); }
  if (o.stroke) { g.lineWidth = size * (o.sw ?? .07); g.strokeStyle = o.stroke; g.strokeText(s, 0, by); }
  g.fillStyle = o.fill ?? PAPER; g.fillText(s, 0, by); g.restore();
};
const tw = (g, s, size = 100, w = 800) => { g.font = `${w} ${size}px ${FONT}`; return g.measureText(s).width; };
const fit = (g, s, maxW, maxS, w = 800) => Math.min(maxS, maxW / tw(g, s, 100, w) * 100);

// ---------- the dart, in profile ----------
// Local frame: the tip is at (0,0), the body runs along +x (the dart points left), the "top" of the dart is -y. About 180 long, flight 56 high.
// Hard light from the top left: upper half = base tone, lower half = shade.
const smooth = (pts, x) => { for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], p = (x - x0) / (x1 - x0); return lerp(y0, y1, p * p * (3 - 2 * p)); } return pts[pts.length - 1][1]; };
const BARREL = [[26, 3.6], [34, 6.8], [46, 9], [58, 9.6], [84, 9.6], [96, 8.4], [104, 6.6]];
const hb = x => smooth(BARREL, x);
let DART = null;
const dartParts = () => DART ??= (() => {
  const half = (sign, x0, x1, step = 2) => { let d = `M${x0} 0`; for (let x = x0; x <= x1 + .01; x += step) d += `L${x} ${(sign * hb(x)).toFixed(2)}`; return d + `L${x1} 0Z`; };
  const ring = (x0, x1) => { let d = `M${x0} ${-hb(x0)}`; for (let x = x0; x <= x1; x += 1) d += `L${x} ${-hb(x).toFixed(2)}`; for (let x = x1; x >= x0; x -= 1) d += `L${x} ${hb(x).toFixed(2)}`; return d + 'Z'; };
  let knurl = ''; for (let x = 46; x < 94; x += 4.2) knurl += `M${x} ${(-hb(x) + .6).toFixed(2)}L${x} ${(hb(x) - .6).toFixed(2)}`;
  return [
    {d: 'M0 0L27 -3.3L27 0Z', f: '#dfe4e8'}, {d: 'M0 0L27 0L27 3.3Z', f: '#8f99a4'},                      // steel point
    {d: half(-1, 26, 104), f: '#c9d0d7'}, {d: half(1, 26, 104), f: '#868f99'},                            // barrel: base and shade
    {d: ring(29, 35), f: 'c'},                                                                           // ring in the player colour
    {d: 'M100 -6.8L108 -5.2L108 5.2L100 6.8Z', f: '#4a5360'},                                             // collar
    {d: 'M106 -2.6L134 -2.6L134 0L106 0Z', f: '#59626f'}, {d: 'M106 0L134 0L134 2.6L106 2.6Z', f: '#2b313a'},   // stem
    {d: 'M128 2.5L148 28L180 28L174 2.5Z', f: 'cs'}, {d: 'M158 28L180 28L174 2.5L154 2.5Z', f: 'c'},      // lower fin (shade) with its stripe
    {d: 'M128 -2.5L148 -28L180 -28L174 -2.5Z', f: 'c'}, {d: 'M158 -28L180 -28L174 -2.5L154 -2.5Z', f: 'ct'},   // upper fin (light) with its stripe
    {knurl, st: 'rgba(11,14,20,.5)', lw: 1.15},
    {d: 'M30 -5.6L88 -6.4', st: '#f8fafb', lw: 1.8, cap: 'round'},                                        // specular line
    {d: 'M128 0L174 0', st: 'rgba(11,14,20,.45)', lw: 1.2}                                                // fold of the flight
  ];
})();
const DART_LEN = 180, DART_H = 56;
// o: x, y (the tip), rot, s, flip (point to the right), col (player colour), flat (a single colour: shadows), a
const dart = (g, col, o = {}) => {
  const P = dartParts(); g.save(); g.translate(o.x ?? 0, o.y ?? 0); if (o.rot) g.rotate(o.rot); g.scale((o.flip ? -1 : 1) * (o.s ?? 1), o.s ?? 1);
  if (o.a != null) g.globalAlpha *= o.a;
  const pal = {c: col, cs: darker(col, .4), ct: mix(col, '#ffffff', .45)};
  g.lineJoin = 'round';
  P.forEach(p => {
    if (p.knurl) { if (!o.flat) { g.strokeStyle = p.st; g.lineWidth = p.lw; g.stroke(new Path2D(p.knurl)); } return; }
    if (p.st) { if (!o.flat) { g.strokeStyle = p.st; g.lineWidth = p.lw; g.lineCap = p.cap ?? 'butt'; g.stroke(new Path2D(p.d)); } return; }
    g.fillStyle = o.flat ?? pal[p.f] ?? p.f; g.fill(new Path2D(p.d));
  });
  g.restore();
};

// ---------- the mug (chope) ----------
// Local frame: the middle of the base at (0,0), 100 high, the handle on the right. tilt (rad) about the base; slosh (rad) = tilt of the beer, set apart.
const GLASS = '#e4e8ec', GLASS_S = '#a9b2bd', AMBER_S = '#b3790f', AMBER_L = '#f1bd55', FOAM = '#f6f3e6', FOAM_S = '#d3cdb5';
const mug = (g, o = {}) => {
  const {x = 0, y = 0, s = 1, tilt = 0, slosh = 0, foam = 1, drop = 0, over = 0} = o;
  g.save(); g.translate(x, y); g.scale(s, s); if (tilt) g.rotate(tilt);
  const poly = (pts, f) => { g.fillStyle = f; g.beginPath(); pts.forEach(([px, py], i) => i ? g.lineTo(px, py) : g.moveTo(px, py)); g.closePath(); g.fill(); };
  // handle: two strokes, a shade one and the light one a hair up and left
  const hp = new Path2D('M35.5 -84C74 -92 76 -14 33 -19');
  g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = GLASS_S; g.lineWidth = 11; g.stroke(hp);
  g.save(); g.translate(-1.1, -1.4); g.strokeStyle = GLASS; g.lineWidth = 7.2; g.stroke(hp); g.restore();
  // glass body (thick, pale) then the beer inside
  poly([[-31, 0], [31, 0], [36, -100], [-36, -100]], GLASS);
  poly([[17, 0], [31, 0], [36, -100], [21.5, -100]], GLASS_S);
  poly([[-31, 0], [31, 0], [31, -3.2], [-31, -3.2]], '#8f9aa6');
  const sl = Math.tan(slosh), top = -88;
  const L = [-31.5, top + 31.5 * sl], R = [31.5, top - 31.5 * sl];
  poly([[-27.4, -12], [27.4, -12], [R[0] + .5, R[1]], [L[0] - .5, L[1]]], AMBER);
  poly([[13, -12], [27.4, -12], [R[0] + .5, R[1]], [18.5, top - 18.5 * sl]], AMBER_S);
  // beer highlight strip and bubbles, flat
  poly([[-21, -18], [-16.5, -18], [-17.3, top + 5 + 17 * sl], [-21.7, top + 5 + 21 * sl]], AMBER_L);
  g.fillStyle = AMBER_L; [[-5, -30, 1.7], [6, -52, 1.4], [-9, -62, 1.2], [4, -20, 1.2], [10, -70, 1.5]].forEach(([bx, by, br]) => { g.beginPath(); g.arc(bx, by, br, 0, TAU); g.fill(); });
  // glass gloss, inside the left wall
  poly([[-29.9, -9], [-28.2, -9], [-31.7, -90], [-33.4, -90]], '#ffffff');
  // foam: a crown that rides on the beer, bumps over the rim, one drip down the left side
  if (foam > 0.01) {
    g.save(); g.translate(0, 0);
    const fy = top - 6;
    g.fillStyle = FOAM_S; g.beginPath(); g.moveTo(-36, fy + 30 * sl + 3); g.lineTo(36, fy - 30 * sl + 3); g.lineTo(36, fy - 30 * sl + 10); g.lineTo(-36, fy + 30 * sl + 10); g.closePath(); g.fill();
    g.fillStyle = FOAM; g.beginPath(); g.moveTo(-36.5, fy + 30 * sl + 9);
    const bumps = [[-27, -16, 11], [-12, -21, 12.5], [4, -23, 13], [19, -20, 12], [31, -13, 10]];
    g.lineTo(-36.5, fy + 30 * sl); bumps.forEach(([bx, by, br]) => { const k = foam * (1 + .5 * over), rk = br * (1 + .35 * over); g.moveTo(bx + rk, fy + by * k + 14); g.arc(bx, fy + by * k + 14 - rk * .1, rk, 0, TAU); });
    g.moveTo(-36.5, fy + 30 * sl - 3); g.lineTo(36.5, fy - 30 * sl - 3); g.lineTo(36.5, fy - 30 * sl + 11); g.lineTo(-36.5, fy + 30 * sl + 11); g.closePath(); g.fill();   // joins the bumps, never pokes out of them
    // drip
    g.beginPath(); g.moveTo(-36, fy + 6); g.lineTo(-31, fy + 6); g.lineTo(-31, fy + 26); g.arc(-33.5, fy + 26, 2.5, 0, Math.PI); g.lineTo(-36, fy + 6); g.fill();
    g.restore();
  }
  // a drop of foam that jumps
  if (drop > 0 && drop < 1) { const dy = -4 - 34 * 4 * drop * (1 - drop), dr = 4.2 * (1 - .25 * drop); g.fillStyle = FOAM; g.beginPath(); g.arc(8, -104 + dy, dr, 0, TAU); g.fill(); g.fillStyle = FOAM_S; g.beginPath(); g.arc(9.4, -102.6 + dy, dr * .55, 0, TAU); g.fill(); }
  g.restore();
};


// ---------- the board, in board units (1 = 1 mm), for the police photo and the spotlight maths ----------
const ORDER = [20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
const R = {bull: 9, obull: 21, tIn: 96, tOut: 114, dIn: 150, dOut: 170, num: 203};
const RINGS = [[R.obull, R.tIn], [R.tIn, R.tOut], [R.tOut, R.dIn], [R.dIn, R.dOut]];
const wedgeAngle = i => (i * 18 - 90) * RAD;
const pt = (r, a) => `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
const sector = (r1, r2, a0, a1) => `M${pt(r1, a0)}L${pt(r2, a0)}A${r2} ${r2} 0 0 1 ${pt(r2, a1)}L${pt(r1, a1)}A${r1} ${r1} 0 0 0 ${pt(r1, a0)}Z`;
let WEDGES = null;
const wedges = () => WEDGES ??= ORDER.map((n, i) => {
  const a0 = wedgeAngle(i) - 9 * RAD, a1 = wedgeAngle(i) + 9 * RAD, am = wedgeAngle(i), dark = i % 2 === 0, rt = (R.dOut + R.num) / 2 + 2;
  return {i, n, a0, a1, am, single: dark ? '#16171a' : '#e6dcc0', ring: dark ? '#d0262f' : '#14894e', lx: rt * Math.cos(am), ly: rt * Math.sin(am),
    pieces: RINGS.map(([r1, r2], k) => new Path2D(sector(r1, r2, a0, a1))), plate: new Path2D(sector(R.dOut, R.num, a0, a1)),
    wire: new Path2D([R.obull, R.tIn, R.tOut, R.dIn, R.dOut].map(r => `M${pt(r, a0)}A${r} ${r} 0 0 1 ${pt(r, a1)}`).join('') + [a0, a1].map(a => `M${pt(R.obull, a)}L${pt(R.dOut, a)}`).join(''))};
});
// A visit with no coordinates (entered with the pad): three darts in the triple 20
const triple20 = () => [-4, 0, 4].map(d => ({x: 105 * Math.cos((-90 + d) * RAD), y: 105 * Math.sin((-90 + d) * RAD)}));
// Height of a block, shared by every layout: the visible area is the page minus the prototype bar
const area = g => { const W = g.canvas.clientWidth, H = g.canvas.clientHeight, Hh = Math.max(200, H - barH()); return {W, H, Hh, land: W > Hh * 1.15}; };

// ---------- 180 : the report ----------
// The police photographs the scene: black, one flash, the photo with numbered markers and a chalk outline of the triple 20,
// then the file: the photo is slapped on the paper, stamped "180", and the form is filled in.
// One picture function draws the photo, full screen or small on the file. The frame is tight on the bed of the triple 20 (the chalk joke):
// 50 mm wide, 72 mm high, bed in the middle, darts going up, the three markers in a row below the bed, on the black.
const CHALK = '#f6f7f9';
const FR = {w: 50, h: 72, cy: -111};
const chalkPath = (k, amp) => {
  // the outline of the triple 20 bed, as a hand would draw it: starts at a corner, overshoots a little, never quite closes
  const w = wedges()[0], a0 = w.a0, a1 = w.a1, r1 = R.tIn, r2 = R.tOut, pts = [];
  const seg = (ax, ay, bx, by) => { const n = Math.max(2, Math.ceil(Math.hypot(bx - ax, by - ay) / 1.2)); for (let j = 0; j < n; j++) pts.push([lerp(ax, bx, j / n), lerp(ay, by, j / n)]); };
  const arc = (r, b0, b1) => { const n = Math.max(3, Math.ceil(Math.abs(b1 - b0) * r / 1.2)); for (let j = 0; j < n; j++) { const a = lerp(b0, b1, j / n); pts.push([r * Math.cos(a), r * Math.sin(a)]); } };
  const C = a => [r1 * Math.cos(a), r1 * Math.sin(a)], D = a => [r2 * Math.cos(a), r2 * Math.sin(a)];
  arc(r1, a0, a1); seg(...C(a1), ...D(a1)); arc(r2, a1, a0); seg(...D(a0), ...C(a0));
  // overshoot: the line goes on along the first arc, a bit outside
  for (let j = 0; j < 7; j++) { const a = a0 + j * 1.3 / r1 + .2 / r1; pts.push([(r1 - .6 - j * .1) * Math.cos(a), (r1 - .6 - j * .1) * Math.sin(a)]); }
  const rn = seeded(k * 7 + 3), ph = [rn() * 6, rn() * 6, rn() * 6];
  return pts.map(([x, y], j) => {
    const u = j / pts.length, n = amp * (Math.sin(u * 41 + ph[0]) * .5 + Math.sin(u * 97 + ph[1]) * .28 + Math.sin(u * 211 + ph[2]) * .14), n2 = amp * Math.sin(u * 53 + ph[2]) * .5;
    return [x + n, y + n2];
  });
};
// The photo. rect = where it is drawn; the frame FR is fitted in it. st = {chalk 0..1, plots: [0..1 x3]}
const photo = (g, rect, pal, darts, st) => {
  const s = Math.min(rect.w / FR.w, rect.h / FR.h), ox = rect.x + rect.w / 2, oy = rect.y + rect.h / 2 - FR.cy * s, X = x => ox + x * s, Y = y => oy + y * s;
  g.save(); g.beginPath(); g.rect(rect.x, rect.y, rect.w, rect.h); g.clip();
  g.fillStyle = '#0f0f10'; g.fillRect(rect.x, rect.y, rect.w, rect.h);
  g.save(); g.translate(ox, oy); g.scale(s, s);
  const WG = wedges(); g.lineJoin = 'round';
  for (let q = -4; q <= 4; q++) {
    const w = WG[(q + 20) % 20];
    w.pieces.slice(0, 3).forEach((p, k) => { g.fillStyle = k % 2 ? w.ring : w.single; g.fill(p); });   // no double ring: it is out of the frame
    g.strokeStyle = '#c7cad0'; g.lineWidth = 1.05; g.globalAlpha = .85; g.stroke(w.wire); g.globalAlpha = 1;
  }
  g.restore();
  // chalk: thick, shaky, whole
  const cp = st.chalk > 0 ? chalkPath(1, .45) : null;
  if (cp) {
    const n = Math.max(2, Math.floor(cp.length * st.chalk));
    const stroke = (lw, a, dx, dy) => { g.save(); g.globalAlpha = a; g.strokeStyle = CHALK; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); for (let j = 0; j < n; j++) { const [x, y] = cp[j]; j ? g.lineTo(X(x) + dx, Y(y) + dy) : g.moveTo(X(x) + dx, Y(y) + dy); } g.stroke(); g.restore(); };
    stroke(2.4 * s, .96, 0, 0); stroke(.8 * s, 1, .5 * s, -.35 * s);
  }
  // the darts: tips left to right, fanned so that they read as three darts; each with its hard shadow (down and right)
  const ds = .2 * s, order = darts.map((d, i) => i).sort((a, b) => darts[a].x - darts[b].x), ang = [-103, -90, -77].map(a => a * RAD);
  const tips = order.map(i => ({x: X(darts[i].x), y: Y(darts[i].y), wx: darts[i].x}));
  tips.forEach(p => {
    g.save(); g.translate(p.x, p.y); const sa = 36 * RAD, ux = Math.cos(sa) * .5, uy = Math.sin(sa) * .5; g.transform(ux, uy, -uy * .7, ux * .7, 0, 0);
    dart(g, '#000', {s: ds, flat: 'rgba(0,0,0,.6)'}); g.restore();
  });
  // markers: a row under the bed, on the black, each tied to its tip by a thin thread
  const pw = 8.2 * s, ph = 8.6 * s, pitch = 9.2 * s, top = Y(-90.6);
  tips.forEach((p, i) => {
    const k = st.plots[i] ?? 0; if (k <= 0) return;
    const bx = X(0) + (i - 1) * pitch, lift = (1 - eIn(clamp(k))) * 5 * s, by = top + ph - lift;
    g.save(); g.strokeStyle = 'rgba(246,247,249,.8)'; g.lineWidth = Math.max(1.2, .2 * s); g.beginPath(); g.moveTo(p.x, p.y + .5 * s); g.lineTo(bx, by - ph); g.stroke(); g.restore();
    g.save(); g.translate(bx, by);
    g.fillStyle = 'rgba(0,0,0,.55)'; g.beginPath(); g.moveTo(-pw / 2 + 1.1 * s, 0); g.lineTo(pw / 2 + 1.7 * s, 0); g.lineTo(pw * .4 + 1.7 * s, -ph + 1.2 * s); g.lineTo(-pw * .4 + 1.1 * s, -ph + 1.2 * s); g.closePath(); g.fill();
    const e = .75 * s;
    g.fillStyle = pal.c; g.beginPath(); g.moveTo(-pw / 2, 0); g.lineTo(pw / 2, 0); g.lineTo(pw * .4, -ph); g.lineTo(-pw * .4, -ph); g.closePath(); g.fill();
    g.fillStyle = PAPER; g.beginPath(); g.moveTo(-pw / 2 + e, -e); g.lineTo(pw / 2 - e, -e); g.lineTo(pw * .4 - e * .8, -ph + e); g.lineTo(-pw * .4 + e * .8, -ph + e); g.closePath(); g.fill();
    txt(g, String(i + 1), 0, -ph * .48, ph * .62, {fill: INK});
    g.restore();
  });
  tips.forEach((p, i) => dart(g, pal.c, {x: p.x, y: p.y, s: ds, rot: ang[i % 3]}));
  g.restore();
};

// stamp, made once on a hidden canvas: ink eaten away at fixed places. The frame is thin and tight: the figures take most of the width.
const makeStamp = (g, text, col, Wmax, Hmax, sub = '') => {
  // with a sub line ("MAXIMUM") the frame holds the figures and, under them, the word in small spaced capitals
  const per = tw(g, text, 100) / 100, size = Math.min(Wmax / (per + .2), Hmax / (sub ? CAP + .5 : CAP + .2)), Ws = size * (per + .2), subS = sub ? Math.min(size * .27, (Ws - size * .3) / (tw(g, sub, 100) / 100 + sub.length * .22)) : 0, Hs = sub ? size * (CAP + .3) + subS * (CAP + .5) : size * (CAP + .2), k = 2;
  const c = document.createElement('canvas'); c.width = Math.ceil((Ws + 12) * k); c.height = Math.ceil((Hs + 12) * k);
  const h = c.getContext('2d'); h.scale(k, k); h.translate(6 + Ws / 2, 6 + Hs / 2);
  h.strokeStyle = col; h.fillStyle = col; h.lineJoin = 'round';
  const rr = (w, hh, r) => { h.beginPath(); h.roundRect(-w / 2, -hh / 2, w, hh, r); };
  h.lineWidth = size * .04; rr(Ws - size * .04, Hs - size * .04, size * .05); h.stroke();
  h.lineWidth = size * .014; rr(Ws - size * .15, Hs - size * .15, size * .03); h.stroke();
  if (sub) {
    const y0 = -Hs / 2 + size * .1 + size * CAP / 2;
    txt(h, text, 0, y0, size, {fill: col});
    const ys = Hs / 2 - size * .1 - subS * CAP / 2 - subS * .2; h.fillRect(-Ws / 2 + size * .16, ys - subS * CAP / 2 - subS * .3, Ws - size * .32, Math.max(2, size * .02));
    txt(h, sub, subS * .11, ys, subS, {fill: col, ls: subS * .22});
  } else txt(h, text, 0, 0, size, {fill: col});
  const rn = seeded(5); h.globalCompositeOperation = 'destination-out';
  for (let j = 0; j < 70; j++) { h.globalAlpha = .6 + rn() * .4; h.beginPath(); h.arc((rn() - .5) * Ws, (rn() - .5) * Hs, .5 + rn() * rn() * size * .016, 0, TAU); h.fill(); }
  for (let j = 0; j < 14; j++) { h.globalAlpha = .9; h.lineWidth = .5 + rn() * 1.6; h.beginPath(); const x = (rn() - .5) * Ws, y = (rn() - .5) * Hs, a = rn() * TAU, l = 14 + rn() * size * .3; h.moveTo(x, y); h.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); h.stroke(); }
  for (let j = 0; j < 3; j++) { h.globalAlpha = 1; h.beginPath(); h.arc((rn() - .5) * Ws, (rn() > .5 ? .5 : -.5) * Hs * (.8 + rn() * .3), size * (.02 + rn() * .02), 0, TAU); h.fill(); }
  return {c, w: Ws + 12, h: Hs + 12, Hs, size};
};

const layout180 = (W, Hh, land) => {
  const wh = land ? Hh * .84 : Hh * .44;
  return land
  ? {win: {w: wh * FR.w / FR.h, h: wh, x: W * .235, y: Hh * .5, rot: -2 * RAD}, title: {x: W * .5, y: Hh * .07}, stamp: {x: W * .735, y: Hh * .365, w: W * .45, hmax: Hh * .46, rot: -4 * RAD}, lab: {x: W * .5, y: Hh * .67, s: Hh * .062},
     band: {x0: W * .5, x1: W * .965, y: Hh * .79, h: Hh * .17}, vic: {x: W * .735, y: Hh * .945, w: W * .46, s: Hh * .065}}
  : {win: {w: wh * FR.w / FR.h, h: wh, x: W * .31, y: Hh * .275, rot: -2.6 * RAD}, title: {x: W * .62, y: Hh * .075}, stamp: {x: W * .5, y: Hh * .575, w: W * .95, hmax: Hh * .255, rot: -3.5 * RAD}, lab: {x: W * .06, y: Hh * .715, s: Hh * .046},
     band: {x0: W * .04, x1: W * .96, y: Hh * .805, h: Hh * .12}, vic: {x: W * .5, y: Hh * .925, w: W * .9, s: Hh * .055}};
};

function s180(cx) {
  const m = !cx.rm, who = cx.who, pal = cx.pal(who), name = String(cx.names[who] ?? '').toUpperCase();
  const real = cx.darts.length > 0, darts = (real ? cx.darts : triple20()).map(d => ({x: d.x, y: d.y})).slice(0, 3);
  const rem = cx.rows[who]?.querySelector('.rem'), before = cx.scores.before[who], after = cx.scores.after[who];
  const sum = cx.summit();
  // --- timeline (ms from the landing). The board stays as it is for 250 ms, the lamp goes out, one flash, the photo.
  const K = m ? {dark: 250, flash: 700, p1: 1150, p2: 1400, p3: 1650, ch0: 1850, ch1: 2480, cut: 2700, slap: 2700, stamp: 3000, lab: 3400, nm: 3560, out: 5000}
              : {dark: 150, flash: 150, p1: 150, p2: 150, p3: 150, ch0: 150, ch1: 150, cut: 1500, slap: 1500, stamp: 1900, lab: 2100, nm: 2300, out: 4000};
  const END = K.out, CNT = 420;
  const sd = cx.snd;
  if (m) {
    sd.tone({at: K.dark - 20, f: 110, to: 70, dur: 90, vol: .22});
    sd.noise({at: K.flash, dur: 60, type: 'highpass', f: 3200, vol: .32}); sd.tone({at: K.flash, f: 2600, to: 1300, dur: 70, type: 'triangle', vol: .12});
    [[K.p1, 523], [K.p2, 659], [K.p3, 784]].forEach(([at, f]) => { sd.noise({at, dur: 35, f: 1900, q: 2.5, vol: .26}); sd.tone({at, f: 150, to: 90, dur: 70, vol: .26}); sd.tone({at: at + 20, f, dur: 110, type: 'triangle', vol: .09}); });
    for (let j = 0; j < 5; j++) sd.noise({at: K.ch0 + j * 120, dur: 80, f: 3400 + j * 250, q: 1.1, vol: .07});
    sd.noise({at: K.slap, dur: 60, type: 'lowpass', f: 1400, vol: .3}); sd.tone({at: K.slap, f: 190, to: 90, dur: 90, vol: .28});
    sd.tone({at: K.stamp, f: 130, to: 44, dur: 300, vol: .46}); sd.noise({at: K.stamp, dur: 220, type: 'lowpass', f: 1500, to: 220, vol: .42}); sd.tone({at: K.stamp, f: 784, dur: 160, type: 'triangle', vol: .1});
    sd.noise({at: K.lab, dur: 30, f: 2400, q: 3, vol: .16});
    sd.noise({at: K.nm, dur: 50, f: 2800, q: 3, vol: .3}); sd.tone({at: K.nm, f: 196, to: 120, dur: 200, vol: .36}); sd.tone({at: K.nm, f: 880, dur: 220, type: 'triangle', vol: .12}); sd.tone({at: K.nm + 90, f: 1175, dur: 240, type: 'triangle', vol: .1});
  } else { sd.tone({at: K.flash, f: 660, dur: 140, type: 'triangle', vol: .14}); sd.tone({at: K.nm, f: 880, dur: 220, type: 'triangle', vol: .15}); }
  cx.say(`${cx.names[who]} : cent quatre-vingts. Victime : le triple vingt`); cx.vibrate([30]); cx.at(K.stamp, () => cx.vibrate([40, 30, 60]));

  // score in the row: the old one is put back while the scene hides the page, then it counts down once we cut back to the game
  let shown = null; const setRem = v => { if (v !== shown && rem) { shown = v; cx.text(rem, String(v)); } };
  setRem(before);
  cx.at(END, () => { sum.style.pointerEvents = 'none'; if (m) for (let j = 1; j <= 10; j++) cx.at(END + j * CNT / 10, () => setRem(Math.round(lerp(before, after, eOut(j / 10))))); else setRem(after); });

  let L = null, stamp = null, nameS = 0, vicS = 0;
  cx.canvas((g, t) => {
    const {W, H, Hh, land} = area(g);
    if (t >= END) { if (!m && shown !== after) setRem(after); return false; }
    if (!L) {
      L = layout180(W, Hh, land); L.land = land;
      stamp = makeStamp(g, '180', pal.c, L.stamp.w, L.stamp.hmax, String(cx.sub || '').toUpperCase());
      nameS = Math.min(fit(g, name, (L.band.x1 - L.band.x0) * .9, 9999), L.band.h * .9 / CAP); vicS = fit(g, 'Victime : le triple 20', L.vic.w, L.vic.s);
    }
    if (t < K.dark) return;   // the real board stays visible: nothing is drawn
    if (t < K.cut) {
      g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
      if (t < K.flash) return;
      if (m && t < K.flash + 70) { g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); return; }
      const st = {chalk: m ? eIO(prog(t, K.ch0, K.ch1)) : 1, plots: [prog(t, K.p1, K.p1 + 90), prog(t, K.p2, K.p2 + 90), prog(t, K.p3, K.p3 + 90)].map(x => m ? x : 1)};
      photo(g, {x: 0, y: 0, w: W, h: Hh}, pal, darts, st);
      return;
    }
    // the file
    g.fillStyle = PAPER; g.fillRect(0, 0, W, H);
    paperDecor(g, W, Hh, L, t - K.slap);
    drawWin(g, L, pal, darts, t, K, m);
    if (t >= K.stamp) { const q = t - K.stamp, sc = m ? lerp(1.22, 1, eOut5(prog(q, 0, 130))) : 1, a = m ? 1 : prog(q, 0, 150); g.save(); g.globalAlpha = a; g.translate(L.stamp.x, L.stamp.y); g.rotate(L.stamp.rot); g.scale(sc, sc); g.drawImage(stamp.c, -stamp.w / 2, -stamp.h / 2, stamp.w, stamp.h); g.restore(); }
    if (t >= K.lab) { txt(g, 'COUPABLE', L.lab.x, L.lab.y, L.lab.s, {fill: INK, align: 'left', ls: L.lab.s * .2, w: 800, a: .7}); }
    if (t >= K.nm) {
      const q = t - K.nm, w = m ? eOut5(prog(q, 0, 160)) : 1, b = L.band, bw = (b.x1 - b.x0) * w;
      g.save(); g.globalAlpha = m ? 1 : prog(q, 0, 150);
      g.beginPath(); g.moveTo(b.x0, b.y - b.h / 2); g.lineTo(b.x0 + bw, b.y - b.h / 2); g.lineTo(b.x0 + bw - 16, b.y + b.h / 2); g.lineTo(b.x0, b.y + b.h / 2); g.closePath(); g.fillStyle = pal.c; g.fill(); g.clip();
      const sc = m ? lerp(1.12, 1, eOut5(prog(q, 0, 150))) : 1; txt(g, name, (b.x0 + b.x1) / 2, b.y, nameS, {fill: pal.i, sc}); g.restore();
      const v = q - 300; if (v > 0) txt(g, 'Victime : le triple 20', L.vic.x, L.vic.y, vicS, {fill: INK, w: 800, a: m ? prog(v, 0, 160) : prog(v, 0, 150), sc: 1});
    }
  });
  cx.done(m ? END + CNT + 40 : END + 120);
}
// faint ruled lines and a header, so the sheet reads as a file: the header never sits under the stamp
const paperDecor = (g, W, Hh, L, q) => {
  g.save(); g.strokeStyle = '#dfe3e8'; g.lineWidth = 1.5;
  if (L.land) { const x0 = W * .5, x1 = W * .965; for (let y = Hh * .62; y < Hh; y += 26) { g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); } }
  else { for (let y = Hh * .19; y < Hh * .4; y += 26) { g.beginPath(); g.moveTo(W * .6, y); g.lineTo(W * .96, y); g.stroke(); } for (let y = Hh * .72; y < Hh; y += 26) { g.beginPath(); g.moveTo(W * .04, y); g.lineTo(W * .96, y); g.stroke(); } }
  g.restore();
  const ts = Math.max(13, Hh * .022);
  if (L.land) txt(g, 'BRIGADE DES FLÉCHETTES', L.title.x, L.title.y, ts, {fill: INK, align: 'left', ls: 3, w: 700, a: .5});
  else ['BRIGADE', 'DES', 'FLÉCHETTES'].forEach((s, i) => txt(g, s, L.title.x, L.title.y + i * ts * 1.5, ts, {fill: INK, align: 'left', ls: 3, w: 700, a: .5}));
};
const drawWin = (g, L, pal, darts, t, K, m) => {
  const q = t - K.slap, k = m ? eIn(prog(q, 0, 130)) : 1, sc = m ? lerp(1.15, 1, k) : 1, w = L.win;
  g.save(); g.translate(w.x, w.y); g.rotate(w.rot); g.scale(sc, sc);
  g.fillStyle = '#c7cad0'; g.fillRect(-w.w / 2 - 9 + 6, -w.h / 2 - 9 + 7, w.w + 18, w.h + 18);
  g.fillStyle = '#fff'; g.fillRect(-w.w / 2 - 9, -w.h / 2 - 9, w.w + 18, w.h + 18);
  g.save(); g.translate(-w.w / 2, -w.h / 2);
  photo(g, {x: 0, y: 0, w: w.w, h: w.h}, pal, darts, {chalk: 1, plots: [1, 1, 1]}); g.restore();
  // paper clip on the top edge
  g.translate(-w.w * .27, -w.h / 2 - 9); g.rotate(2 * RAD);
  g.strokeStyle = '#8a929c'; g.lineWidth = 3; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath();
  g.moveTo(-6, 26); g.lineTo(-6, -8); g.arc(0, -8, 6, Math.PI, 0); g.lineTo(6, 34); g.arc(0, 34, 6, 0, Math.PI); g.lineTo(-12, 8); g.arc(-6, 8, 6, Math.PI, 0); g.lineTo(0, 22);
  g.stroke(); g.restore();
};

// ---------- win : the glass ----------
// The bar seen from the front, at counter height. A beer mug slides along the counter, stops in front of the loser, who believes it,
// then goes on to the winner. Each player has a coaster in his colour, his dart standing in the wood and his name painted on the front panel.
// Largest font for one or two lines of a name: [lines, size]
const bigName = (g, name, maxW, maxH) => {
  const one = Math.min(fit(g, name, maxW, 9999), maxH / CAP);
  let best = {lines: [name], size: one};
  const cuts = []; for (let i = 1; i < name.length - 1; i++) if (name[i] === ' ' || name[i] === '-') cuts.push(name[i] === ' ' ? i : i + 1);
  cuts.forEach(i => { const ls = [name.slice(0, i).trim(), name.slice(i).trim()], sz = Math.min(...ls.map(l => fit(g, l, maxW, 9999)), maxH / (CAP * 2 + .14)); if (sz > best.size * 1.25) best = {lines: ls, size: sz}; });
  return best;
};
const smoothstep = p => p * p * (3 - 2 * p);

// Three strengths, one scene (cx.force.level 1..3): 1 the panel stays dark and a BAND in the winner's colour carries his name; 2 the whole front of the counter takes his colour;
// 3 the whole screen does (wall and bottles in two tones of it), the mug stops so hard that everything standing jumps, the foam spills over and runs down the front in one clean tongue.
// Under the name: the call ("Game shot", "Big fish") above, "gagne la manche" below it, then ONE true line (cx.force.line).
const NIGHT = {bg: STAGE, wall: '#10171f', bot: '#16202c', botHi: '#1d2a3a', botLab: mix('#16202c', '#8aa0b8', .16), shelfA: '#1d2836', shelfB: '#0d131a', cone: '#131c27', pole: '#2a3646', head: '#3d4d63',
  top: '#34425a', topEdge: '#4a5b76', lip: '#222d3f', lipEdge: '#2d3a50', panel: '#18212e', plank: '#121a25', foot: '#6f7885', footHi: '#9aa3af'};
const tintOf = c => ({bg: mix(c, '#000000', .58), wall: mix(c, '#000000', .5), bot: mix(c, '#000000', .72), botHi: mix(c, '#000000', .4), botLab: mix(c, '#ffffff', .1), shelfA: mix(c, '#000000', .34), shelfB: mix(c, '#000000', .74),
  cone: mix(c, '#000000', .62), pole: mix(c, '#000000', .42), head: mix(c, '#000000', .22), top: mix(c, '#ffffff', .22), topEdge: mix(c, '#ffffff', .5), lip: mix(c, '#000000', .28), lipEdge: mix(c, '#000000', .12),
  panel: c, plank: mix(c, '#000000', .16), foot: mix(c, '#000000', .42), footHi: mix(c, '#000000', .22)});
function win(cx) {
  const m = !cx.rm, who = cx.who, pal = cx.pal(who), names = cx.names, N = names.length;
  const FL = clamp(Math.round(cx.force?.level) || 2, 1, 3), call = String(cx.call || 'Game shot').toUpperCase(), fline = String(cx.force?.line || ''), VI = [.55, 1, 1.7][FL - 1];
  const after = cx.scores.after, before = cx.scores.before[who], rem = cx.rows[who]?.querySelector('.rem'), fin = after[who];
  const losers = names.map((_, i) => i).filter(i => i !== who).sort((a, b) => (after[b] ?? 0) - (after[a] ?? 0));
  const Lc = losers.length, seats = [...losers, who], last = Lc ? losers[Lc - 1] : -1, sum = cx.summit();
  const tint = tintOf(pal.c), INKC = FL === 1 ? PAPER : pal.i;   // ink of the texts on the panel
  // --- timeline (ms from the landing)
  const T = m ? {on: 450, stop: 1400, wave: 2100, clac: 3300, flip: 3460, sub: 3900, out: 4950}
              : {on: 150, stop: 150, wave: 150, clac: 150, flip: 1500, sub: 1900, out: 3600};
  const END = T.out, CNT = 420, HOLD = 850;
  const sd = cx.snd;
  if (m) {
    sd.noise({at: T.on - 30, dur: 40, f: 2200, q: 2.5, vol: .22}); sd.tone({at: T.on - 30, f: 120, to: 80, dur: 80, vol: .24});
    sd.noise({at: T.on, dur: 400, f: 1500, to: 300, q: 1.4, vol: .13});
    sd.noise({at: T.stop - 40, dur: 50, f: 1500, q: 3, vol: .24}); sd.tone({at: T.stop - 40, f: 300, to: 160, dur: 90, vol: .3});
    if (Lc) { sd.tone({at: T.stop + 20, f: 520, to: 880, dur: 120, type: 'triangle', vol: .13}); sd.tone({at: T.stop + 420, f: 440, to: 330, dur: 160, type: 'triangle', vol: .07}); }
    sd.noise({at: T.wave - 20, dur: 380, type: 'lowpass', f: 400, to: 1800, vol: .13});
    sd.noise({at: T.clac, dur: 55, f: 2300, q: 2.5, vol: .22 + .16 * VI}); sd.tone({at: T.clac, f: 200, to: 80, dur: 160, vol: .26 + .16 * VI}); sd.tone({at: T.clac, f: 1760, dur: 170, vol: .09}); sd.tone({at: T.clac + 40, f: 700, to: 1050, dur: 100, type: 'triangle', vol: .1});
    if (FL === 3) { sd.tone({at: T.clac, f: 120, to: 42, dur: 300, vol: .42}); sd.noise({at: T.clac + 60, dur: 260, type: 'highpass', f: 2600, to: 1200, vol: .11}); sd.noise({at: T.clac + 6, dur: 140, f: 900, q: .8, vol: .2}); }
    sd.noise({at: T.flip, dur: 50, f: 2800, q: 3, vol: .3}); sd.tone({at: T.flip, f: 196, to: 120, dur: 220, vol: .4}); sd.tone({at: T.flip, f: 784, dur: 260, type: 'triangle', vol: .13}); sd.tone({at: T.flip + 80, f: 1175, dur: 260, type: 'triangle', vol: .11});
    if (fline) sd.noise({at: T.sub, dur: 35, f: 2000, q: 3, vol: .12});
  } else { sd.tone({at: T.flip, f: 784, dur: 260, type: 'triangle', vol: .15}); }
  cx.say(`${names[who]} gagne la manche`); cx.vibrate(FL === 3 ? [30, 40, 70, 60, 40] : [30, 40, 70]); cx.at(T.clac, () => cx.vibrate(FL === 3 ? [70, 30, 40] : 40));

  let shown = null; const setRem = v => { if (v !== shown && rem) { shown = v; cx.text(rem, String(v)); } };
  setRem(before);
  cx.at(END, () => { sum.style.pointerEvents = 'none'; if (m) for (let j = 1; j <= 10; j++) cx.at(END + j * CNT / 10, () => setRem(Math.round(lerp(before, fin, eOut(j / 10))))); else setRem(fin); });

  let G = null;
  cx.canvas((g, t) => {
    const {W, H, Hh, land} = area(g);
    if (t >= END) { if (!m && shown !== fin) setRem(fin); return false; }
    if (t < 200) return;                                              // the real board, the dart sticks
    if (!G) {
      const u = Hh / 730, hm = Hh * (land ? (FL === 3 ? .26 : .3) : .25), ms = hm / 100, yP = Hh * (land ? .37 : .5);
      // the dart is as long as DL; its stand is far enough from the mug that it can lean 25 degrees towards it with a real gap left
      const DL = Hh * (land ? .34 : .29), ds = DL / 180, LEAN = .44, SLUMP = -.25, hopH = Math.max(30, Hh * .045);
      const D = land ? W * (Lc >= 2 ? .4 : .6) : W * (Lc >= 2 ? 1.05 : 1.3), dOff = ms * 36 + 16 * u + DL * Math.sin(LEAN) + 14 * u;
      const X = k => k * D, XS = Lc ? X(Lc - 1) : X(0) - hm * .2, XL = X(Lc), XS0 = X(0) - (W * .5 + hm * .7);
      const camA = Lc ? XS : XL, SPREAD = DL * Math.sin(.8) + 26 * u, ofs = (76 * ms - (dOff + DL * Math.sin(-SLUMP + .05) + 22 * u)) / 2, panelTop = yP + 52 * u, P = Hh - panelTop;
      G = {u, hm, ms, yP, D, dOff, X, XS, XL, XS0, camA, ofs, panelTop, P, baseY: yP + 20 * u, ds, DL, LEAN, SLUMP, hopH};
      G.dolly = Math.max(0, SPREAD - (W / 2 - dOff - ofs));   // how far the camera slides left so that the dart can fall in the frame
      G.seatS = seats.map(i => fit(g, String(names[i]).toUpperCase(), Math.min(D * .84, W * .7), P * .3 / CAP));
      // texts on the panel, top to bottom: call, name (on a band at force 1), "gagne la manche", the line. Force 3: the whole set has stepped up the screen (yP1), the front is taller,
      // the name is the biggest of the three victories, and a strip under the counter stays free for the short drips of foam.
      const yP1 = FL === 3 ? Hh * (land ? .32 : .4) : yP, pT = FL === 3 ? yP1 + 52 * u : panelTop, PP = Hh - pT, nm = String(names[who]).toUpperCase();
      G.yP1 = yP1; G.dripMax = 60 * clamp(u / .9, .5, 1);
      const tongue = FL === 3 ? Math.max(0, G.dripMax - 22 * u + 8) : 0;
      const sizeOf = (lines, maxW, maxH) => Math.min(...lines.map(l => fit(g, l, maxW, 9999)), maxH / (CAP * lines.length + (lines.length - 1) * .14));
      const mk = (Pv, tg, forced, wide) => {
        const avail = Pv - tg - 17 * u - 6 * u, maxW = land ? W * (wide ? .48 : .44) : W * (wide ? .96 : .92), maxH = land ? avail * .84 : avail * .4;
        const nl = forced ? {lines: forced, size: sizeOf(forced, maxW, maxH)} : bigName(g, nm, maxW, maxH);
        const base = {cs: fit(g, call, land ? W * .34 : W * .62, avail * (land ? .2 : .125)), ns: nl.size, s1: fit(g, 'GAGNE LA MANCHE', land ? W * .4 : W * .92, avail * (land ? .24 : .12)), s2: fline ? fit(g, fline, land ? W * .4 : W * .9, avail * (land ? .17 : .1), 800) : 0};
        const tot = (k, kn = k) => { const ns = base.ns * kn, hn = nl.lines.length * ns * CAP + (nl.lines.length - 1) * ns * .14, pad = FL === 1 ? ns * .1 : 0, gp = avail * .035, hc = base.cs * k * CAP, h1 = base.s1 * k * CAP, h2 = base.s2 * k * CAP;
          return {hc, hn, pad, hb: hn + 2 * pad, h1, h2, gp, T: land ? Math.max(hn + 2 * pad, hc + gp + h1 + (fline ? gp * .75 + h2 : 0)) : hc + gp + hn + 2 * pad + gp * .85 + h1 + (fline ? gp * .75 + h2 : 0)}; };
        let k = 1; for (let i = 0; i < 3; i++) k = Math.min(1, k * avail / tot(k).T);
        return {avail, nl, base, tot, k, maxW};
      };
      let pl = mk(PP, tongue);
      if (FL === 3) {   // the name of the third victory is at least 18% above the second's (same lines): the rest of the stack gives way
        const p2 = mk(Hh - (yP + 52 * u), 0), ns2 = p2.nl.size * p2.k; pl = mk(PP, tongue, p2.nl.lines, true);
        const want = Math.min(ns2 * 1.18, pl.nl.size), cur = pl.nl.size * pl.k;
        if (cur < want) { pl.kn = want / pl.nl.size; let ko = pl.k; for (let i = 0; i < 6; i++) ko = Math.min(1, ko * pl.avail / pl.tot(ko, pl.kn).T); pl.k = ko; }
      }
      const k = pl.k, kn = pl.kn ?? k, nl = pl.nl, base = pl.base, q = pl.tot(k, kn), avail = pl.avail, y0 = pT + tongue + (avail - q.T) / 2 + 3 * u;
      let lay;
      if (land) {   // two columns: the name on the left (on its band at force 1), call / "gagne la manche" / line on the right; the middle stays free for the foam
        const mid = pT + tongue + avail / 2 + 3 * u, rh = q.hc + q.gp + q.h1 + (fline ? q.gp * .75 + q.h2 : 0), r0 = mid - rh / 2;
        lay = {yc: r0 + q.hc / 2, yn: mid, y1: r0 + q.hc + q.gp + q.h1 / 2, y2: r0 + q.hc + q.gp + q.h1 + q.gp * .75 + q.h2 / 2, xN: W * .25, xR: W * .75, band: {y0: mid - q.hb / 2, h: q.hb, x1: W * .5}};
      } else {
        const yb = y0 + q.hc + q.gp;
        lay = {yc: y0 + q.hc / 2, yn: yb + q.pad + q.hn / 2, y1: yb + q.hb + q.gp * .85 + q.h1 / 2, xN: W / 2, xR: W / 2, band: {y0: yb, h: q.hb, x1: W}};
        lay.y2 = lay.y1 + q.h1 / 2 + q.gp * .75 + q.h2 / 2;
      }
      G.lay = {...lay, lines: nl.lines, k, cs: base.cs * k, ns: base.ns * kn, s1: base.s1 * k, s2: base.s2 * k, tongue, q};
    }
    const {u, hm, ms, yP, D, dOff, X, XS, XL, XS0, camA, ofs, panelTop, P, baseY, ds, DL, LEAN, SLUMP, hopH} = G, LY = G.lay;
    const col = FL === 3 && t >= T.clac, Pl = col ? tint : NIGHT, flipped = t >= T.flip, panelCol = FL === 2 ? flipped : false, tj = m ? t - T.clac : -1;
    // everything standing on the counter jumps when the mug stops (force 3): two bounces, damped
    const jmp = amp => tj < 0 || FL < 3 ? 0 : -amp * Math.abs(Math.sin(Math.PI * tj / 200)) * Math.exp(-tj / 170);
    // the winner's mug and its coaster, from force 2: a short damped hop (force 2) or a big double bounce (force 3)
    const jm2 = amp => tj < 0 || FL < 2 ? 0 : -amp * Math.abs(Math.sin(Math.PI * tj / (FL === 3 ? 200 : 260))) * Math.exp(-tj / (FL === 3 ? 170 : 130)), mugJ = jm2(FL === 3 ? 30 * u : 20 * u);
    // --- the mug: position, tilt, beer
    let mx, tilt = 0, slosh = 0, drop = 0, cam, over = 0;
    if (m) {
      const pa = prog(t, T.on, T.stop), pm = 1 - (1 - pa) ** 2.3, pb = prog(t, T.wave, T.clac), pmb = pb ** 2;
      // the camera stays on the loser's dart while the mug leaves (it watches the dart follow, then fall), THEN whips after the mug and stops with it
      if (t < T.wave) { mx = lerp(XS0, XS, pm); cam = lerp(X(0), camA, pm); }
      else { mx = lerp(XS, XL, pmb); cam = lerp(camA - G.dolly * eIO(prog(t, T.wave + 250, T.wave + 650)), mx, eIO(prog(t, T.wave + HOLD, T.clac))); }
      // leaning back while braking, then a damped rock; again when it is pushed off and when it stops dead (harder from force 1 to 3)
      const rock = (at, k) => { const tau = (t - at) / 1000; return tau < 0 ? 0 : -k * Math.exp(-6.5 * tau) * Math.cos(20 * tau); };
      if (t < T.stop) tilt = -.13 * eOut(prog(t, T.stop - 380, T.stop)) * (t >= T.on ? 1 : 0);
      else if (t < T.wave) tilt = rock(T.stop, .13);
      else if (t < T.clac) tilt = -.1 * eOut(prog(t, T.wave, T.wave + 330)) - (.04 + .03 * VI) * eIn(prog(t, T.clac - 130, T.clac));
      else tilt = rock(T.clac, [.11, .17, .3][FL - 1]);
      slosh = -1.8 * tilt;
      if (t >= T.stop + 330 && t < T.wave) slosh += .2 * smoothstep(prog(t, T.wave - 220, T.wave));   // the beer comes back forward, in a wave
      drop = FL < 3 ? prog(t, T.clac, T.clac + 440) : 0; over = FL === 3 ? prog(t, T.clac + 20, T.clac + 420) : 0;
    } else { mx = XL; cam = XL; }
    const camX = cam + ofs, sx = wx => W / 2 + (wx - camX);
    // force 3: at the shock the whole set steps up the screen (the counter goes to 40% of the height), the front of the counter grows
    const dyS = FL === 3 && t >= T.clac ? (G.yP1 - yP) * (m ? eB(prog(t, T.clac, T.clac + 150), 1.3) : 1) : 0;
    // --- set: night, shelf of bottles (far, slow), lamps, counter
    g.fillStyle = Pl.bg; g.fillRect(0, 0, W, H);
    g.save(); g.translate(0, dyS);
    g.fillStyle = Pl.wall; g.fillRect(0, -Hh, W, yP + Hh);
    const par = (k, off) => W / 2 + (off - camX * k);
    const shelfY = yP - Hh * .24, bj = jmp(15 * u);
    { const pitch = 52 * u + 6, k = .42, i0 = Math.floor((camX * k - W / 2 - 40) / pitch), i1 = Math.ceil((camX * k + W / 2 + 40) / pitch);
      g.save(); g.translate(0, bj);
      for (let i = i0; i <= i1; i++) {
        const rn = seeded(i * 97 + 11), kind = rn(), bh = (kind < .3 ? 98 : kind < .7 ? 78 : 62) * u * (.9 + rn() * .25), bw = (kind < .3 ? 24 : 32) * u, x = par(k, i * pitch);
        g.fillStyle = Pl.bot; g.fillRect(x - bw / 2, shelfY - bh * .62, bw, bh * .62);
        g.beginPath(); g.moveTo(x - bw * .2, shelfY - bh * .62); g.lineTo(x - bw * .2, shelfY - bh * .86); g.lineTo(x - bw * .12, shelfY - bh); g.lineTo(x + bw * .12, shelfY - bh); g.lineTo(x + bw * .2, shelfY - bh * .86); g.lineTo(x + bw * .2, shelfY - bh * .62); g.fill();
        g.fillStyle = Pl.botHi; g.fillRect(x - bw / 2, shelfY - bh * .62, bw * .28, bh * .62);
        g.fillStyle = Pl.botLab; g.fillRect(x - bw / 2 + 1, shelfY - bh * .46, bw - 2, bh * .16);
      }
      g.restore();
      g.fillStyle = Pl.shelfA; g.fillRect(0, shelfY + bj, W, 7 * u); g.fillStyle = Pl.shelfB; g.fillRect(0, shelfY + 7 * u + bj, W, 5 * u); }
    // lamps
    { const pitch = Math.max(W * 1.1, D * 1.05), k = .8, i0 = Math.floor((camX * k - W) / pitch), i1 = Math.ceil((camX * k + W) / pitch);
      for (let i = i0; i <= i1; i++) {
        const x = par(k, i * pitch + pitch * .25), topY = 0, sy = Hh * .1, sw = 62 * u, cw = 150 * u;
        g.fillStyle = Pl.cone; g.beginPath(); g.moveTo(x - sw * .5, sy + 24 * u); g.lineTo(x + sw * .5, sy + 24 * u); g.lineTo(x + cw, yP); g.lineTo(x - cw, yP); g.closePath(); g.fill();
        g.fillStyle = Pl.pole; g.fillRect(x - 1.5 * u, topY, 3 * u, sy);
        g.fillStyle = Pl.head; g.beginPath(); g.moveTo(x - 14 * u, sy); g.lineTo(x + 14 * u, sy); g.lineTo(x + sw * .5, sy + 26 * u); g.lineTo(x - sw * .5, sy + 26 * u); g.closePath(); g.fill();
        g.fillStyle = PAPER; g.fillRect(x - sw * .5 + 3 * u, sy + 24 * u, sw - 6 * u, 4 * u);
      } }
    // counter: top surface, lip, panel
    g.fillStyle = Pl.top; g.fillRect(0, yP, W, 34 * u); g.fillStyle = Pl.topEdge; g.fillRect(0, yP, W, 2.5 * u);
    g.fillStyle = Pl.lip; g.fillRect(0, yP + 34 * u, W, 18 * u); g.fillStyle = Pl.lipEdge; g.fillRect(0, yP + 34 * u, W, 3 * u);
    g.fillStyle = panelCol ? pal.c : Pl.panel; g.fillRect(0, panelTop, W, Hh - panelTop - dyS);
    if (!panelCol) { g.fillStyle = Pl.plank; const pl = 150 * u; for (let i = Math.floor((camX - W / 2) / pl); i <= Math.ceil((camX + W / 2) / pl); i++) g.fillRect(sx(i * pl), panelTop, 2 * u, P - dyS); }
    g.fillStyle = Pl.foot; g.fillRect(0, Hh - 13 * u - dyS, W, 6 * u); g.fillStyle = Pl.footHi; g.fillRect(0, Hh - 13 * u - dyS, W, 2 * u);
    // seats: coaster, name on the panel (the names go when the winner's colour takes the panel, or when his name is announced)
    seats.forEach((pi, k) => {
      const pc = cx.pal(pi), x = sx(X(k)), cj = pi === who ? mugJ : jmp(7 * u);
      if (x < -300 || x > W + 300) return;
      g.fillStyle = darker(pc.c, .45); g.beginPath(); g.ellipse(x, baseY + 5 * u + cj, 98 * u, 14 * u, 0, 0, TAU); g.fill();
      g.fillStyle = pc.c; g.beginPath(); g.ellipse(x, baseY + cj, 98 * u, 14 * u, 0, 0, TAU); g.fill();
      g.strokeStyle = mix(pc.c, '#ffffff', .4); g.lineWidth = 2 * u; g.beginPath(); g.ellipse(x, baseY + cj, 82 * u, 10.6 * u, 0, 0, TAU); g.stroke();
      if (!flipped && !col) txt(g, String(names[pi]).toUpperCase(), x, panelTop + P * .46, G.seatS[k], {fill: pc.t, shadow: '#0c1016'});
    });
    // darts, standing in the wood to the left of each coaster (bigger than before: they are the actors, they stand about as tall as the mug)
    const darts = seats.map((pi, k) => {
      const pc = cx.pal(pi), x0 = X(k) - dOff, isW = pi === who, idle = isW ? .02 : -.05 - .05 * (k % 2);
      let ang = idle, hop = 0;
      if (m) {
        const rel = (mx - x0) / (W * .55), fade = clamp(2.2 - Math.abs(rel) * 1.1, 0, 1), track = clamp(rel, -1.2, 1.2) * .34;
        ang = lerp(idle, track, fade);
        if (!isW) {
          const bored = pi === last;
          if (bored) {
            // waits slumped; when the mug stops it jumps and leans to it, shivers once; when the mug leaves it follows, then falls the other way and bounces
            if (t < T.stop) ang = SLUMP;
            else if (t < T.wave) {
              const q = t - T.stop;
              ang = lerp(SLUMP, LEAN, eBack(prog(q, 0, 220))) + (q > 420 && q < 600 ? .07 * Math.sin(TAU * prog(q, 420, 600)) : 0);
            } else {
              const q = t - T.wave, fall = prog(q, 380, 640), tb = (q - 640) / 1000;
              ang = q < 380 ? lerp(LEAN, .58, eOut(prog(q, 0, 300))) : lerp(.58, -.78, eIn2(fall)) + (tb > 0 ? .22 * Math.exp(-7 * tb) * Math.abs(Math.sin(11 * tb)) : 0);
            }
            if (t >= T.stop - 40 && t < T.stop + 340) hop = -hopH * Math.sin(Math.PI * prog(t, T.stop - 40, T.stop + 340));
          } else if (mx - x0 > W * .75) ang = lerp(ang, .5, eBack(prog(mx - x0, W * .75, W * 1.05)));
          hop += jmp(hopH * .9);
        } else {
          ang = lerp(ang, 0, prog(t, T.clac, T.clac + 160));
          const q = prog(t, T.clac + 30, T.clac + 360); hop = (FL === 1 ? 0 : -hopH * (.55 + .25 * VI) * 4 * q * (1 - q)) + jmp(hopH * .6);
        }
      } else if (!isW) ang = pi === last ? .85 : .5;
      return {x: sx(x0), y: yP + 9 * u, ang, hop, col: isW && col ? PAPER : pc.c};
    });
    darts.forEach(d => {
      g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.ellipse(d.x + 8 * u, d.y + 3 * u, 16 * u, 4 * u, 0, 0, TAU); g.fill();
      dart(g, d.col, {x: d.x, y: d.y + d.hop, s: ds, rot: -90 * RAD + d.ang});
    });
    // --- force 3: the foam goes over the rim of the glass (see mug), a skin of foam on the front edge of the counter and three or four short rounded drips, cream in two tones, run down the front.
    // They start under the mug, stay short (60 px at most) and never reach the texts (those start under them).
    const mxS = sx(mx);
    if (FL === 3 && t > T.clac + 20) {
      const o1 = m ? eOut(prog(t, T.clac + 40, T.clac + 260)) : 1, sw = 92 * ms * o1, sy0 = yP + 28 * u, sh = 9 * u, WD = [10, 12.5, 9, 11.5].map(v => v * ms), DR = [.55, 1, .4, .78], DX = [-.36, -.12, .15, .39];
      g.fillStyle = FOAM_S; g.beginPath(); g.roundRect(mxS - 4 * ms - sw / 2 + 2 * u, sy0 + 2 * u, sw, sh, sh / 2); g.fill();
      g.fillStyle = FOAM; g.beginPath(); g.roundRect(mxS - 4 * ms - sw / 2, sy0, sw, sh, sh / 2); g.fill();
      DR.forEach((f, i) => {
        const wd = WD[i], len = (G.dripMax - wd * .5) * f * (m ? eOut5(prog(t, T.clac + 110 + i * 50, T.clac + 520 + i * 50)) : 1), x = mxS - 4 * ms + DX[i] * 92 * ms, y0 = yP + 31 * u;
        if (len < 2) return;
        const shape = () => { g.beginPath(); g.roundRect(x - wd / 2, y0, wd, len + wd * .5, wd / 2); };
        g.fillStyle = FOAM; shape(); g.fill();
        g.save(); shape(); g.clip(); g.fillStyle = FOAM_S; g.fillRect(x + wd * .12, y0, wd, len + wd); g.restore();
      });
    }
    // the mug
    g.fillStyle = 'rgba(0,0,0,.42)'; g.beginPath(); g.ellipse(mxS + 24 * u, baseY + 6 * u + mugJ, 84 * u, 9 * u, 0, 0, TAU); g.fill();
    mug(g, {x: mxS, y: baseY + mugJ, s: ms, tilt, slosh, drop, over});
    g.restore();
    // --- the colour takes the panel, the name is stamped on it
    if (flipped) {
      const q = t - T.flip, a = m ? 1 : prog(q, 0, 150), sc = m ? lerp(1.15, 1, eOut5(prog(q, 0, 140))) : 1;
      g.save(); g.globalAlpha = a;
      if (FL === 1) {   // the band: edge to edge (a cut plate on the left in landscape), the winner's colour, a darker rule under it
        const b = LY.band, bw = m ? eOut5(prog(q, 0, 150)) * b.x1 : b.x1, cut = land ? Math.min(18, b.h * .25) : 0;
        g.fillStyle = darker(pal.c, .45); g.beginPath(); g.moveTo(0, b.y0 + Math.max(3, 4 * u)); g.lineTo(bw, b.y0 + Math.max(3, 4 * u)); g.lineTo(bw - cut, b.y0 + b.h + Math.max(3, 4 * u)); g.lineTo(0, b.y0 + b.h + Math.max(3, 4 * u)); g.closePath(); g.fill();
        g.fillStyle = pal.c; g.beginPath(); g.moveTo(0, b.y0); g.lineTo(bw, b.y0); g.lineTo(bw - cut, b.y0 + b.h); g.lineTo(0, b.y0 + b.h); g.closePath(); g.fill();
      }
      if (LY.cs > 5) txt(g, call, LY.xR, LY.yc, LY.cs, {fill: INKC, ls: LY.cs * .1, w: 800, a: m ? prog(q, 60, 220) : 1});
      const lns = LY.lines, nh = lns.length * LY.ns * CAP + (lns.length - 1) * LY.ns * .14;
      lns.forEach((l, i) => { const cy = LY.yn - nh / 2 + LY.ns * CAP / 2 + i * (LY.ns * CAP + LY.ns * .14); g.save(); g.translate(LY.xN, cy); g.scale(sc, sc); txt(g, l, 0, 0, LY.ns, {fill: pal.i}); g.restore(); });
      txt(g, 'GAGNE LA MANCHE', LY.xR, LY.y1, LY.s1, {fill: INKC, w: 800, a: m ? prog(q, 120, 300) : 1});
      if (fline && t >= T.sub) { const v = t - T.sub; txt(g, fline, LY.xR, LY.y2 + (m ? (1 - eOut(prog(v, 0, 200))) * 10 : 0), LY.s2, {fill: INKC, w: 700, a: m ? prog(v, 0, 200) : 1}); }
      g.restore();
    }
    // --- the cuts: black, then the lamp comes on (t 200 to the lamp: the board is replaced by black)
    if (t < T.on) { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); }
    else if (!m && t < T.on + 180) { g.fillStyle = '#000'; g.globalAlpha = 1 - prog(t, T.on, T.on + 160); g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
  });
  cx.done(m ? END + CNT + 40 : END + 120);
}

// ---------- tense : the follow spot ----------
// The board alone goes dark. A theatre lamp searches for the double (wrong side, wrong number, too far), then closes on it with a clack.
// The board underneath is the real one in its real colours; only a dark sheet with a round hole lies over it. Then nothing moves.
// Drawn in the board's own <svg>, in board units, so it stays glued to the board while the player aims (page scrolled, phone turned).
let MEASURE = null;

const measure = (s, size) => { MEASURE ??= document.createElement('canvas').getContext('2d'); MEASURE.font = `800 ${size}px ${FONT}`; return MEASURE.measureText(s).width; };
const circ = (x, y, r) => `M${x - r} ${y}A${r} ${r} 0 1 0 ${x + r} ${y}A${r} ${r} 0 1 0 ${x - r} ${y}Z`;
function tense(cx) {
  const f = cx.finish, svg = cx.svg;
  if (!f || !svg.getBoundingClientRect().width) return;   // pad mode: the board is not on screen
  const m = !cx.rm, u = cx.unit, box = svg.getBoundingClientRect();
  const bull = f.n === 25, am = bull ? -Math.PI / 2 : wedgeAngle(Math.max(0, ORDER.indexOf(f.n)));
  // the double: the disc sits a little outside it so that it holds the whole double AND its number (the number plate is just beyond)
  const rC = bull ? 0 : f.m === 3 ? 105 : f.m === 2 ? 172 : 132, rF = bull ? (f.m === 2 ? 19 : 28) : f.m === 3 ? 23 : f.m === 2 ? 34 : 29;
  const label = bull ? (f.m === 2 ? 'BULL' : '25') : `${['', '', 'D', 'T'][f.m] ?? ''}${f.n}`;
  const Rf = Math.max(rF, 25 / u), Rs = Math.max(Rf * 1.9, 46 / u), RIM = 214;
  const P = (r, a) => ({x: r * Math.cos(a), y: r * Math.sin(a)}), T = P(rC, am);
  // the real board keeps its real colours: the page's own dimming and blinking are put aside while the sheet is on
  svg.querySelectorAll('[data-m]').forEach(e => cx.style(e, {filter: 'none', transition: 'none'}));
  svg.querySelectorAll('.aim').forEach(e => cx.style(e, {animation: 'none'}));
  // the path of the spot: wrong side, wrong number, hesitation, too far, then the double
  const pts = bull ? [P(105, am + 2.9), P(80, am + 1.2), P(70, am + 1.45), P(34, am - .7), T]
                   : [P(120, am + 2.95), P(134, am + 1.25), P(128, am + 1.0), P(rC + 24, am - .3), T];
  const K = [200, 520, 820, 1030, 1190], LOCK = m ? K[4] : 0;
  const spot = t => {
    if (t <= K[0]) return pts[0]; if (t >= K[4]) return pts[4];
    let i = 0; while (t > K[i + 1]) i++;
    const p = prog(t, K[i], K[i + 1]), e = i === 3 ? eIn2(p) * .5 + eIO(p) * .5 : eIO(p);
    return {x: lerp(pts[i].x, pts[i + 1].x, e), y: lerp(pts[i].y, pts[i + 1].y, e)};
  };
  // the lamp hangs outside the board, on the side away from the target, so that its beam crosses the whole board and stays visible once locked
  const VEIL = .62, aa = am + Math.PI + (Math.cos(am) < 0 ? -.55 : .55), apex = {x: 330 * Math.cos(aa), y: 330 * Math.sin(aa)};
  // the big label: always in the middle of the board, except for the bull (the label goes just under it)
  const size = 112, L = bull ? {x: 0, y: Rf + 12 + size * CAP / 2} : {x: 0, y: 0};
  const NS = n => cx.svgEl(n);
  const ov = cx.add(svg, NS('g')); ov.setAttribute('pointer-events', 'none');
  const cid = 'bf' + Math.round(Math.random() * 1e6), cp = NS('clipPath'); cp.id = cid; cp.appendChild(cx.svgEl('circle', {r: RIM})); ov.appendChild(cp);
  const sheet = cx.svgEl('path', {fill: '#04060a', 'fill-rule': 'evenodd'}), beam = cx.svgEl('path', {fill: '#f6f7f9', 'fill-opacity': .36, stroke: '#f6f7f9', 'stroke-opacity': .6, 'stroke-width': 1.4 / u, 'stroke-linejoin': 'round', 'clip-path': `url(#${cid})`});
  const ring = cx.svgEl('circle', {fill: 'none', stroke: '#f6f7f9', 'stroke-opacity': .9, 'stroke-width': 1.7 / u});
  const lab = cx.svgEl('g'); lab.setAttribute('clip-path', 'none');
  const mkT = (fill, ox, oy, stroke) => { const e = cx.svgEl('text', {x: L.x + ox, y: L.y + oy, 'text-anchor': 'middle', 'dominant-baseline': 'central'}); e.style.font = `800 ${size}px ${FONT}`; e.style.fill = fill; if (stroke) { e.setAttribute('stroke', stroke); e.setAttribute('stroke-width', size * .1); e.setAttribute('stroke-linejoin', 'round'); } e.textContent = label; return e; };
  lab.append(mkT(INK, size * .035, size * .045, INK), mkT(PAPER, 0, 0, INK)); lab.lastChild.setAttribute('paint-order', 'stroke');
  ov.append(sheet, beam, ring, lab);
  const draw = t => {
    const S = m ? spot(t) : T, R = m ? lerp(Rs, Rf, eOut5(prog(t, LOCK, LOCK + 70))) : Rf, show = m ? prog(t, K[0] - 60, K[0] + 40) : 1, rr = R * show;
    const dark = m ? VEIL * eIO(prog(t, 0, 260)) : VEIL * prog(t, 0, 160);
    sheet.setAttribute('d', circ(0, 0, RIM) + (rr > .5 ? circ(S.x, S.y, rr) : '')); sheet.setAttribute('fill-opacity', dark);
    ring.setAttribute('cx', S.x); ring.setAttribute('cy', S.y); ring.setAttribute('r', rr); ring.setAttribute('stroke-opacity', .9 * show * (dark > .3 ? 1 : 0));
    // the beam: flat, from the lamp to the near side of the disc, so the hole stays clean
    const vx = apex.x - S.x, vy = apex.y - S.y, d = Math.hypot(vx, vy), ux = vx / d, uy = vy / d, c = clamp(rr / d, 0, .98), sn = Math.sqrt(1 - c * c); const w0 = 20, nx = -uy * w0, ny = ux * w0; let dstr = `M${apex.x + nx} ${apex.y + ny}`;
    const th = Math.acos(c); for (let j = 0; j <= 10; j++) { const a = th - 2 * th * j / 10, ca = Math.cos(a), sa = Math.sin(a); dstr += `L${S.x + rr * (ca * ux - sa * uy)} ${S.y + rr * (ca * uy + sa * ux)}`; }
    beam.setAttribute('d', dstr + `L${apex.x - nx} ${apex.y - ny}Z`); beam.setAttribute('fill-opacity', .36 * dark / VEIL * (show > .5 ? 1 : 0)); beam.setAttribute('stroke-opacity', .6 * dark / VEIL * (show > .5 ? 1 : 0));
    const la = m ? eOut(prog(t, LOCK - 10, LOCK + 120)) : prog(t, 0, 200), sc = m ? lerp(1.18, 1, eOut5(prog(t, LOCK - 10, LOCK + 140))) : 1;
    lab.setAttribute('opacity', la); lab.setAttribute('transform', `translate(${L.x} ${L.y}) scale(${sc}) translate(${-L.x} ${-L.y})`);
  };
  const sd = cx.snd;
  if (m) { sd.noise({at: 40, dur: 200, f: 600, to: 200, q: 1, type: 'lowpass', vol: .1}); sd.noise({at: LOCK - 20, dur: 55, f: 1800, q: 2.5, vol: .3}); sd.tone({at: LOCK - 20, f: 230, to: 90, dur: 130, vol: .34}); sd.tone({at: LOCK - 10, f: 1760, dur: 80, type: 'triangle', vol: .08}); }
  else sd.tone({f: 880, dur: 120, type: 'triangle', vol: .12});
  cx.say(`Pour la manche : ${['', '', 'double ', 'triple '][f.m] ?? ''}${bull ? 'bull' : f.n}`); cx.vibrate(18);
  // our own clock, stopped by cx.stop: one last frame and it rests
  const t0 = performance.now(), end = LOCK + (m ? 400 : 260);
  const tick = () => { if (!cx.live) return; const t = performance.now() - t0; draw(Math.min(t, end)); if (t < end) requestAnimationFrame(tick); };
  draw(0); requestAnimationFrame(tick);
}

// ---------- lead : the photo finish ----------
// A strip laid over the "volée" zone: two darts race nose to nose towards a finish line (wide shot). The shutter fires the instant the new
// leader's point touches the line: one white flash, then a hard CUT to a tight shot of the two points against the line, huge, the gap
// between them plain to see. That shot becomes the print (a little taller than the strip: it may cover the top of the board while it is
// there), its caption is written under it, and it is flicked away. The gap between the points follows the points gap.
const rectOf = el => { if (!el || !el.getClientRects().length) return null; const r = el.getBoundingClientRect(); return {x: r.left, y: r.top, w: r.width, h: r.height, b: r.bottom, r: r.right}; };

// wide shot, while the darts run: lanes, a ruler, the checkered line, the two darts (tips at fractions of the width), streaks of speed
const finishImage = (g, r, pN, pO, fN, fO, run) => {
  g.save(); g.beginPath(); g.rect(r.x, r.y, r.w, r.h); g.clip();
  const rh = r.h * .1, lh = (r.h - rh) / 2, line = r.x + r.w * .78;
  g.fillStyle = '#18202c'; g.fillRect(r.x, r.y, r.w, lh); g.fillStyle = '#212b3a'; g.fillRect(r.x, r.y + lh, r.w, lh); g.fillStyle = '#323f53'; g.fillRect(r.x, r.y + 2 * lh, r.w, rh);
  g.fillStyle = 'rgba(246,247,249,.35)'; g.fillRect(r.x, r.y + lh - .5, r.w, 1.2);
  g.fillStyle = 'rgba(246,247,249,.55)'; for (let i = 0, x = r.x + 6; x < r.x + r.w; i++, x += r.w / 52) g.fillRect(x, r.y + 2 * lh, 1.2, rh * (i % 5 ? .38 : .7));
  const sq = lh / 5; for (let j = 0; j * sq < 2 * lh; j++) for (let c = 0; c < 2; c++) { g.fillStyle = (j + c) % 2 ? '#f6f7f9' : INK; g.fillRect(line + c * sq, r.y + j * sq, sq, Math.min(sq, 2 * lh - j * sq)); }
  const ds = lh * .86 / DART_H, tipN = r.x + r.w * fN, tipO = r.x + r.w * fO;
  [[pO, tipO, r.y + lh * .5], [pN, tipN, r.y + lh * 1.5]].forEach(([pal, tx, cy], i) => {
    if (run) { g.fillStyle = 'rgba(246,247,249,.3)'; for (let j = 0; j < 4; j++) { const ly = cy + (j - 1.5) * lh * .16, ln = (24 + ((j * 37 + i * 11) % 50)) * (r.w / 390), st = tx - DART_LEN * ds - 6 - ((j * 13) % 20); g.fillRect(st - ln, ly, ln, 1.4); } }
    dart(g, pal.c, {x: tx, y: cy, s: ds, flip: true});
  });
  g.restore();
};
// tight shot, the frozen instant: the points of the two darts against the line. gap = distance between the points in px.
const closeUp = (g, r, pN, pO, gap) => {
  g.save(); g.beginPath(); g.rect(r.x, r.y, r.w, r.h); g.clip();
  const rh = Math.max(12, r.h * .13), lh = (r.h - rh) / 2, line = r.x + r.w * .8, k = r.w / 390;
  // dark lanes: the steel points are the hero and must stand out
  g.fillStyle = '#18202c'; g.fillRect(r.x, r.y, r.w, lh); g.fillStyle = '#212b3a'; g.fillRect(r.x, r.y + lh, r.w, lh); g.fillStyle = '#323f53'; g.fillRect(r.x, r.y + 2 * lh, r.w, rh);
  g.fillStyle = 'rgba(246,247,249,.35)'; g.fillRect(r.x, r.y + lh - .6, r.w, 1.4);
  g.fillStyle = 'rgba(246,247,249,.6)'; for (let i = 0, x = r.x + 4 * k; x < r.x + r.w; i++, x += 7 * k) g.fillRect(x, r.y + 2 * lh, 1.3, rh * (i % 5 ? .34 : .62));
  const sq = lh / 4; for (let j = 0; j * sq < 2 * lh; j++) for (let c = 0; c < 2; c++) { g.fillStyle = (j + c) % 2 ? '#f6f7f9' : INK; g.fillRect(line + c * sq, r.y + j * sq, sq, Math.min(sq, 2 * lh - j * sq)); }
  const ds = lh * .78 / 19.2, tipN = line + 2 * k, tipO = tipN - gap;
  [[pO, tipO, r.y + lh * .5], [pN, tipN, r.y + lh * 1.5]].forEach(([pal, tx, cy]) => {
    dart(g, pal.c, {x: tx, y: cy, s: ds, flip: true});
  });
  // the gap: a hairline from each point down to the ruler, in the colour of its dart, and a bracket between them
  [[pO, tipO], [pN, tipN]].forEach(([pal, tx]) => {
    g.fillStyle = pal.c; g.fillRect(tx - 1.2 * k, r.y, 2.4 * k, 2 * lh + rh * .5);
    g.beginPath(); g.moveTo(tx - 7 * k, r.y + r.h); g.lineTo(tx + 7 * k, r.y + r.h); g.lineTo(tx, r.y + 2 * lh + 1); g.closePath(); g.fill();
  });
  const by = r.y + 2 * lh + rh * .52;
  g.fillStyle = PAPER; g.fillRect(tipO, by - .8, tipN - tipO, 1.6); g.fillRect(tipO, by - 4 * k, 1.6, 8 * k); g.fillRect(tipN - 1.6, by - 4 * k, 1.6, 8 * k);
  g.restore();
};
function lead(cx) {
  const m = !cx.rm, now = cx.lead?.now ?? cx.who, old = cx.lead?.old ?? (now + 1) % cx.names.length;
  const pN = cx.pal(now), pO = cx.pal(old), nN = String(cx.names[now]), nO = String(cx.names[old]);
  const row = cx.rows[now], slot = row?.children[2];
  const gapPts = Math.abs((cx.scores.after[old] ?? 0) - (cx.scores.after[now] ?? 0)) || 12;
  const vol = rectOf(document.querySelector('.vol')), lst = rectOf(document.querySelector('.last')), kp = rectOf(document.querySelector('.keypanel')), gfx = rectOf(document.querySelector('.gfx'));
  if (!vol) return;
  // the strip: the "volée" zone and "Dernière volée", biting 40 px on the board; the print goes down to 90 px; never over the buttons
  const x0 = (gfx?.w < innerWidth * .8 ? gfx.x : 0), x1 = gfx?.w < innerWidth * .8 ? gfx.r : innerWidth;
  const y0 = vol.y - 2, yb = lst ? lst.b : vol.b, low = h => { let y1 = yb + h; if (kp && kp.y > y0) y1 = Math.min(y1, kp.y - 3); return Math.max(96, y1 - y0); };
  const B = {x: x0, y: y0, w: x1 - x0, h: low(40)}, PR = {x: x0, y: y0, w: x1 - x0, h: Math.max(B.h, low(90))};
  // 2.7 s in all, the caption held 1.4 s
  const T = m ? {shut: 800, print: 860, cap: 980, flick: 2400, end: 2660} : {shut: 0, print: 120, cap: 200, flick: 1900, end: 2150};
  const sd = cx.snd;
  if (m) { sd.noise({at: 400, dur: 380, f: 300, to: 2600, q: 1.2, vol: .12}); sd.noise({at: T.shut, dur: 50, type: 'highpass', f: 3000, vol: .3}); sd.tone({at: T.shut, f: 1800, to: 800, dur: 70, type: 'triangle', vol: .12});
    sd.tone({at: T.print, f: 170, to: 90, dur: 90, vol: .22}); sd.tone({at: T.cap, f: 784, dur: 140, type: 'triangle', vol: .13}); sd.tone({at: T.cap + 90, f: 1047, dur: 200, type: 'triangle', vol: .13}); sd.noise({at: T.flick, dur: 150, f: 1500, to: 3400, q: 1.2, vol: .09}); }
  else { sd.tone({at: T.cap, f: 784, dur: 140, type: 'triangle', vol: .12}); sd.tone({at: T.cap + 90, f: 1047, dur: 200, type: 'triangle', vol: .12}); }
  cx.say(`${nN} passe en tête, devant ${nO}`);
  // the leader's row: "En tête" tag, as in the other directions
  cx.at(T.cap, () => { const cur = slot?.textContent.trim(); if (slot && (!cur || cur === 'Au lancer')) { cx.cls(slot, 'tag'); cx.text(slot, 'En tête'); cx.style(slot, {background: 'var(--c)', color: 'var(--ci)'}); } });
  const gapClose = lerp(26, PR.w * .3, clamp(gapPts / 90)), gapWide = gapClose / 3.6;
  let C = null;
  cx.canvas((g, t) => {
    const W = g.canvas.clientWidth;
    if (t >= T.end) return false;
    if (!C) {
      const bd = 7, capH = Math.max(40, PR.h * .36), A = {x: PR.x + bd, y: PR.y + bd, w: PR.w - 2 * bd, h: PR.h - 2 * bd - capH}, cap = {y: A.y + A.h, h: capH + bd * .3};
      const full = tw(g, `${nN.toUpperCase()}  devant  ${nO.toUpperCase()}`, 100), size = Math.min(capH * .8 / CAP, (PR.w - 24) / full * 100);
      C = {bd, A, cap, size};
    }
    const A = C.A;
    if (m && t < T.shut) {
      // wide shot: the run
      const p = m ? prog(t, 0, T.shut) : 1, q = 1 - p, gf = gapWide / B.w, lineF = .78;
      const fN = lineF - (lineF + .22) * q ** 1.7, fO = lineF - gf - (lineF + .12 - gf) * q ** 2.2;
      finishImage(g, B, pN, pO, fN, fO, true);
      return;
    }
    if (m && t < T.shut + 60) { g.fillStyle = '#fff'; g.fillRect(PR.x, PR.y, PR.w, PR.h); return; }   // the shutter: the only flash
    // the print: the tight shot, framed in white, its caption under it
    const k = m ? eOut(prog(t, T.print, T.print + 110)) : 1, rot = -.9 * RAD * k, fl = m ? eIn(prog(t, T.flick, T.end - 30)) : 0;
    g.save(); g.translate(PR.x + PR.w / 2 + fl * W * 1.15, PR.y + PR.h / 2 + fl * 20); g.rotate(rot + fl * 7 * RAD); g.translate(-PR.x - PR.w / 2, -PR.y - PR.h / 2); if (!m) g.globalAlpha = prog(t, T.print, T.print + 120) * (1 - prog(t, T.flick, T.end - 30));   // reduced motion: fades only
    g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(PR.x + 4, PR.y + 5, PR.w, PR.h); g.fillStyle = '#fff'; g.fillRect(PR.x, PR.y, PR.w, PR.h);
    closeUp(g, A, pN, pO, gapClose);
    if (t >= T.cap) {
      const a = prog(t, T.cap, T.cap + 110), cy = C.cap.y + C.cap.h / 2 - 1, parts = [[nN.toUpperCase(), pN.c, 800], ['  devant  ', INK, 500], [nO.toUpperCase(), pO.c, 800]];
      g.font = `800 ${C.size}px ${FONT}`; const ws = parts.map(([s_, , w]) => tw(g, s_, C.size, w)), tot = ws.reduce((a_, b) => a_ + b, 0); let x = PR.x + PR.w / 2 - tot / 2;
      parts.forEach(([s_, col, w], i) => { txt(g, s_, x + ws[i] / 2, cy, C.size, {fill: col, w, a}); x += ws[i]; });
    }
    g.restore();
  });
  cx.done(T.end + 40);
}
// ---------- coasters: double, triple, expr ----------
// Bar mats seen from above, flat on the table. A double throws two of them, a triple three (round for the double, square for the triple); each strike is ONE mat that
// slaps on the ones already there: 20, 40, 60. Paper face with a printed edge in the player's colour, the last one printed solid. The back is plain card with a small mug.
// Light from the top left, hard shadows down and right, no blur, no gradient. Everything is drawn on one canvas, in screen px.
const CARD = '#e6dcc0', CARD_S = '#c3b48a', PRINT = '#b5a470';
const shapeP = (g, shape, w, h) => { g.beginPath(); if (shape === 'round') g.ellipse(0, 0, w / 2, h / 2, 0, 0, TAU); else g.roundRect(-w / 2, -h / 2, w, h, Math.min(w, h) * (shape === 'rect' ? .085 : .17)); };
// one flat colour: the mug of the back of the mat
const mugPrint = (g, x, y, s, col) => {
  g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = col; g.strokeStyle = col; g.lineJoin = 'round'; g.lineCap = 'round';
  g.lineWidth = 9; g.stroke(new Path2D('M35.5 -84C74 -92 76 -14 33 -19'));
  g.lineWidth = 6; g.beginPath(); g.moveTo(-31, 0); g.lineTo(31, 0); g.lineTo(36, -100); g.lineTo(-36, -100); g.closePath(); g.stroke();
  g.beginPath(); g.moveTo(-25, -6); g.lineTo(25, -6); g.lineTo(28, -60); g.lineTo(-28, -60); g.closePath(); g.fill();
  [[-23, -73, 11], [-8, -82, 12], [9, -84, 12.5], [24, -76, 10.5]].forEach(([bx, by, br]) => { g.beginPath(); g.arc(bx, by, br, 0, TAU); g.fill(); });
  g.restore();
};
// o: x, y (centre), w, h, shape round|square|rect, rot, th (edge, px), sc (scale), sy (flip: 1 face up, 0 edge on), lift (0 on the table, 1 high: the shadow moves away),
//    face paper|solid|back, pal, text + F + ty (the number, its size, its shift up to clear the strip of card), content(g) (anything else, drawn in the mat's own frame), a
const coaster = (g, o) => {
  const {x, y, w, pal, shape = 'round', face = 'paper'} = o, h = o.h ?? w, th = Math.max(2, Math.round(o.th ?? w * .05)), sc = o.sc ?? 1, ky = Math.max(.001, Math.abs(o.sy ?? 1)), lift = o.lift ?? 0, rot = o.rot ?? 0;
  const place = (dx, dy) => { g.translate(x + dx, y + dy); g.scale(sc, sc * ky); g.rotate(rot); };
  g.save(); g.globalAlpha *= o.a ?? 1;
  g.save(); place((th * .5 + 3 + 26 * lift) * sc, (th * .85 + 4 + 36 * lift) * sc); shapeP(g, shape, w, h); g.fillStyle = 'rgba(0,0,0,.45)'; g.fill(); g.restore();
  for (let j = th; j >= 1; j--) { g.save(); place(j * .5 * sc, j * .85 * sc); shapeP(g, shape, w, h); g.fillStyle = j === th ? CARD_S : CARD; g.fill(); g.restore(); }
  g.save(); place(0, 0); shapeP(g, shape, w, h); g.fillStyle = face === 'solid' ? pal.c : face === 'back' ? CARD : PAPER; g.fill();
  g.lineWidth = 1.2; g.strokeStyle = face === 'back' ? CARD_S : 'rgba(11,13,16,.2)'; g.stroke();
  if (ky > .05) {
    const s0 = Math.min(w, h), ins = Math.max(6, s0 * .055);
    shapeP(g, shape, w - 2 * ins, h - 2 * ins); g.lineWidth = Math.max(2.6, s0 * (face === 'back' ? .014 : .034));
    g.strokeStyle = face === 'paper' ? pal.c : face === 'solid' ? pal.i : CARD_S; g.globalAlpha *= face === 'solid' ? .42 : 1; g.stroke(); g.globalAlpha /= face === 'solid' ? .42 : 1;
    if (face === 'back') mugPrint(g, -w * .02, Math.min(w, h) * .2, Math.min(w, h) * .0046, PRINT);
    else { if (o.text != null) txt(g, o.text, 0, o.ty ?? 0, o.F, {fill: face === 'solid' ? pal.i : INK}); o.content?.(g); }
  }
  g.restore(); g.restore();
};
// a strip of card (the line under a double or a triple): ink on card, a printed filet in the player's colour, a hard shadow
const tagStrip = (g, o) => {
  const {x, y, w, h, pal, line, sub, f, sc = 1, a = 1} = o, th = Math.max(3, Math.round(h * .12));
  g.save(); g.globalAlpha *= a; g.translate(x, y); g.scale(sc, sc);
  const rr = (dx, dy, c) => { g.beginPath(); g.roundRect(-w / 2 + dx, -h / 2 + dy, w, h, Math.min(5, h * .12)); g.fillStyle = c; g.fill(); };
  rr(th * .5 + 3, th * .85 + 4, 'rgba(0,0,0,.45)');
  for (let j = th; j >= 1; j--) rr(j * .5, j * .85, j === th ? CARD_S : CARD);
  rr(0, 0, CARD); g.strokeStyle = pal.c; g.lineWidth = Math.max(2, h * .06); g.beginPath(); g.roundRect(-w / 2 + h * .09, -h / 2 + h * .09, w - h * .18, h - h * .18, Math.min(4, h * .1)); g.stroke();
  if (sub) { txt(g, line, 0, -h * .17, f, {fill: INK}); txt(g, sub, 0, h * .24, f * .54, {fill: INK, w: 700, a: .85}); } else txt(g, line, 0, 0, f, {fill: INK});
  g.restore();
};
// The part of the screen the scenes may use (never "Raté", "Annuler", the scores nor the "volée" zone), the touched point P, the dart that sticks out of it
const stageOf = cx => {
  const W = cx.W, H = cx.H, Hh = Math.max(200, H - barH()), land = W > Hh * 1.15, M = 10, vis = cx.svg.getBoundingClientRect().width > 0;
  const u = vis ? cx.unit : Math.min(W, Hh) * .8 / 430, c0 = vis ? cx.toScreen(0, 0) : {x: W / 2, y: Hh * .45}, bd = rectOf(cx.svg);
  const miss = rectOf(document.getElementById('missBtn')), undo = rectOf(document.getElementById('undoBtn')), top = rectOf(document.querySelector('.last')) ?? rectOf(document.querySelector('.vol'));
  let x0 = M, x1 = W - M, y0 = M, y1 = Hh - M;
  if (land) { if (bd) x1 = Math.min(x1, bd.r + 8); if (miss) x1 = Math.min(x1, miss.x - 8); }
  else { if (top) y0 = Math.max(y0, top.b + 4); const t = [miss, undo].filter(r => r && r.y > Hh * .3).map(r => r.y); if (t.length) y1 = Math.min(y1, ...t) - 6; }
  const S = {x: x0, y: y0, w: x1 - x0, h: y1 - y0}, P = vis && cx.x != null ? cx.toScreen(cx.x, cx.y) : {x: S.x + S.w / 2, y: S.y + S.h / 2};
  const real = vis && cx.darts.some(d => Math.abs(d.x - cx.x) < .5 && Math.abs(d.y - cx.y) < .5);
  const others = vis ? cx.darts.filter(d => Math.abs(d.x - cx.x) >= .5 || Math.abs(d.y - cx.y) >= .5).map(d => cx.toScreen(d.x, d.y)) : [];
  const padR = cx.n === 25 && cx.m === 2 ? 9 * u + 4 : Math.max(12, 12 * u + 6), DB = real ? {x0: P.x - 8, x1: P.x + 52 * u + 4, y0: P.y - 66 * u - 4, y1: P.y + 8} : {x0: P.x - 10, x1: P.x + 10, y0: P.y - 10, y1: P.y + 10};
  return {W, H, Hh, land, M, vis, u, c0, S, P, real, others, padR, DB};
};
// the four free zones around the touched point: below, above, left, right of it (the dart that sticks out is left alone)
const zonesOf = E => {
  const {S, P, padR, DB} = E, b = S.y + S.h, r = S.x + S.w;
  if (!E.vis) return [S];
  return [{x: S.x, y: P.y + padR, w: S.w, h: b - P.y - padR}, {x: S.x, y: S.y, w: S.w, h: DB.y0 - S.y - 2}, {x: S.x, y: S.y, w: P.x - padR - S.x, h: S.h}, {x: DB.x1 + 2, y: S.y, w: r - DB.x1 - 2, h: S.h}].filter(z => z.w > 40 && z.h > 40);
};
const rectCircle = (r, c, rad) => { const dx = Math.max(r.x0 - c.x, 0, c.x - r.x1), dy = Math.max(r.y0 - c.y, 0, c.y - r.y1); return dx * dx + dy * dy < rad * rad; };
const rectRect = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
// box of a set of mats [dx, dy, deg] (in units of the mat's width), edge and shadow included
const unitBox = (offs, shape, th = .06) => {
  let l = 1e9, t = 1e9, r = -1e9, b = -1e9;
  offs.forEach(([dx, dy, deg]) => { const a = Math.abs(deg) * RAD, he = shape === 'round' ? .5 : .5 * (Math.cos(a) + Math.sin(a)) * .985; l = Math.min(l, dx - he); r = Math.max(r, dx + he + th); t = Math.min(t, dy - he); b = Math.max(b, dy + he + th); });
  return {l, t, r, b};
};
// where the mats lie when they land (a crooked pile), and, from force 3 on, where the fan ends up [dx, dy, deg] relative to the last mat
const STK = {2: [[-.09, -.05, -8], [0, 0, 3.5]], 3: [[-.1, -.06, -8], [.07, .06, 6], [0, 0, -3.5]]};
// force 3 opens only a hair (the edge, the filet and a rim of paper show, never a piece of a number); force 4 opens wider, the mats underneath have turned to their backs
const FAN = {3: {2: [[-.06, -.035, -8], [0, 0, 3]], 3: [[-.07, -.03, -8], [.07, .035, 7], [0, 0, -3]]}, 4: {2: [[-.27, 0, -16], [0, 0, 3]], 3: [[-.19, 0, -14], [.19, .02, 12], [0, 0, -3]]}};
const eB = (p, o = 1.4) => 1 + (o + 1) * (p - 1) ** 3 + o * (p - 1) ** 2;
const MG = document.createElement('canvas').getContext('2d');
const twm = (s, size, w = 800) => { MG.font = `${w} ${size}px ${FONT}`; return MG.measureText(s).width; };
const NW = [0, 60, 120, 190, 240];   // width of the total at each force (px, 390 wide): the mat takes what it needs

function hit(cx) {
  const L = cx.force.level, tot = cx.total.map(String), n = tot.length, m = !cx.rm, len = Kit.DUR[L], pal = cx.pal(cx.who), shape = cx.m === 3 ? 'square' : 'round', V = L <= 2 && cx.variant === 1 ? 1 : 0;
  const E = stageOf(cx), {S, P, W, Hh, land, u, c0, others, padR, DB} = E, line = cx.line ? String(cx.line) : '';
  const tm = [0, V ? {A: 110, gap: 80, ft: 200, ex: 130} : {A: 70, gap: 95, ft: 95, ex: 135}, V ? {A: 100, gap: 140, ft: 200, ex: 160} : {A: 90, gap: 150, ft: 150, ex: 160}, {A: 100, gap: 210, ft: 140, ex: 170}, {A: 120, gap: 280, ft: 130, ex: 170}][L];
  const ts = cx.strike(n, L, {at: tm.A, gap: tm.gap}), widest = Math.max(...tot.map(s => twm(s, 100))) / 100, rho = shape === 'round' ? .82 : .92, capH = shape === 'round' ? .6 : .66;
  const kW = clamp(Math.min(S.w, 372) / 372, .8, 1), fontOf = D => Math.min(rho * D / widest, capH * D / CAP);
  const tagF = D => L >= 3 ? clamp(D * .15, 20, 36) : L === 2 ? 19 : 16;
  // the strip of card with the line (and, from force 3, the gloss): size
  const tagSize = (D, withSub) => {
    if (!line) return null; let f = tagF(D), w = Math.max(twm(line, f) + f * 1.3, withSub ? twm(String(cx.sub), f * .54, 700) + f * 1.1 : 0); const maxW = Math.max(60, S.w - 8);
    if (w > maxW) { f *= maxW / w; w = maxW; }
    return {f, w, h: f * (withSub ? 2.05 : 1.5), sub: withSub};
  };
  const sub = L >= 3 && cx.sub ? String(cx.sub) : '';
  let D = NW[L] * kW / rho, C, offs = STK[n], fin, tagR = null, withSub = false;
  const sideIn = land ? -1 : P.x < c0.x ? -1 : 1;
  if (L >= 3) {
    // force 3 and 4: in the free zone opposite to the touched segment, as big as it goes (force 4 is always the bigger of the two, at the same place)
    const tagBelow = (Dm, ws) => { const t = tagSize(Dm, ws); return t ? t.h * .4 : 0; };
    const capOf = (z, fan, Dm0, ws) => { const bx = unitBox(fan, shape); let Dm = Dm0; for (let i = 0; i < 4; i++) Dm = Math.min(Dm0, z.w / (bx.r - bx.l), (z.h - tagBelow(Dm, ws)) / (bx.b - bx.t)); return {D: Dm, bx}; };
    const D4t = NW[4] * kW / rho, D3t = NW[3] * kW / rho;
    const solve = ws => { let best = null; zonesOf(E).forEach(z => { const c = capOf(z, FAN[4][n], D4t, ws); if (!best || c.D > best.c.D + 1) best = {z, c}; }); if (!best) best = {z: S, c: capOf(S, FAN[4][n], D4t, ws)}; return best; };
    let best = solve(false); const bs = sub ? solve(true) : null;
    if (bs && bs.c.D >= best.c.D * .93) { best = bs; withSub = true; }   // the gloss goes under the line only if the mats do not shrink for it
    const ws = withSub;
    let D4 = best.c.D, D3 = Math.min(D3t, capOf(best.z, FAN[3][n], D3t, ws).D, D4 / 1.22);
    D = L === 4 ? D4 : D3; offs = FAN[L][n];
    const bx = unitBox(offs, shape), tb = tagBelow(D, withSub), z = best.z, bw = D * (bx.r - bx.l), bh = D * (bx.b - bx.t) + tb;
    // the best spot of the zone: the fewest darts under the mats
    const x0 = z.x + (z.w - bw) / 2 - D * bx.l, y0 = z.y + (z.h - bh) / 2 - D * bx.t, sx = Math.max(0, (z.w - bw) / 2), sy = Math.max(0, (z.h - bh) / 2);
    let bc = null;
    for (const fx of [0, -1, 1, -.5, .5]) for (const fy of [0, -1, 1, -.5, .5]) {
      const c = {x: x0 + fx * sx, y: y0 + fy * sy}, cover = others.filter(o => offs.some(([dx, dy]) => Math.hypot(o.x - (c.x + dx * D), o.y - (c.y + dy * D)) < D * .52 + 8)).length;
      const cost = cover * 100 + Math.abs(fx) + Math.abs(fy); if (!bc || cost < bc.cost) bc = {c, cost};
    }
    C = bc.c;
  } else {
    // force 1 and 2: a small pile near the touched segment, on the side of the board centre, clear of the dart, the segment and the rest of the volée.
    // If the free room is too small (a small landscape board, the bull), the pile shrinks a little until it fits.
    const bx = unitBox(STK[n], shape), a0 = Math.atan2(c0.y - P.y, c0.x - P.x), D0 = D; let best = null;
    for (const kk of [1, .9, .8, .7, .6]) {
      D = D0 * kk; const tg = tagSize(D, false), extraB = tg ? tg.h + 6 : 0, tw0 = tg ? tg.w : 0;
      const boxAt = (c, above) => ({x0: Math.min(c.x + D * bx.l, c.x - tw0 / 2), x1: Math.max(c.x + D * bx.r, c.x + tw0 / 2), y0: c.y + D * bx.t - (above ? extraB : 0), y1: c.y + D * bx.b + (above ? 0 : extraB)});
      if (!E.vis) { best = {c: {x: S.x + S.w / 2, y: S.y + S.h / 2}, above: false}; break; }
      for (const dev of [0, .4, -.4, .8, -.8, 1.2, -1.2, 1.7, -1.7, 2.3, -2.3, Math.PI]) for (let d = 0; d < 340; d += 5) {
        const c = {x: P.x + Math.cos(a0 + dev) * d, y: P.y + Math.sin(a0 + dev) * d};
        for (const above of [false, true]) {
          const b = boxAt(c, above); if (b.x0 < S.x || b.x1 > S.x + S.w || b.y0 < S.y || b.y1 > S.y + S.h) continue;
          if (rectCircle(b, P, padR) || rectRect(b, {x0: DB.x0 - 3, x1: DB.x1 + 3, y0: DB.y0 - 3, y1: DB.y1 + 3})) continue;
          const cover = others.filter(o => o.x > b.x0 - 8 && o.x < b.x1 + 8 && o.y > b.y0 - 8 && o.y < b.y1 + 8).length;
          const rim = [[b.x0, b.y0], [b.x1, b.y0], [b.x0, b.y1], [b.x1, b.y1]].filter(([px, py]) => Math.hypot(px - c0.x, py - c0.y) > 184 * u).length;
          if (L === 1 && rim) continue;   // force 1 never touches a number of the board
          const cost = d + 70 * Math.abs(dev) + cover * 400 + rim * 30 + (above ? 25 : 0);
          if (!best || cost < best.cost) best = {c, above, cost};
        }
      }
      if (best) break;
    }
    if (!best) { D = D0 * .6; best = {c: {x: clamp(P.x + (c0.x - P.x) * .5, S.x + D, S.x + S.w - D), y: clamp(P.y + (c0.y - P.y) * .5, S.y + D, S.y + S.h - D)}, above: false}; }
    C = best.c;
    tagR = best?.above ? 'above' : 'below';
  }
  // with a strip of card across its bottom (force 3 and 4), the number shrinks a hair and moves up so that the strip never bites it
  const strip = L >= 3 ? tagSize(D, withSub && !!sub) : null, room = strip ? D * .5 - strip.h * .62 - Math.max(5, D * .025) : 0, topY = -D * (shape === 'round' ? .35 : .39);
  const F = strip ? Math.min(fontOf(D) * .94, (room - topY) / CAP) : fontOf(D), ty = strip ? Math.min(0, room - F * CAP / 2) : 0, th = clamp(Math.round(D * .05), 3, 14);
  const land_ = STK[n].map(([dx, dy, deg]) => ({x: C.x + dx * D, y: C.y + dy * D, r: deg * RAD})), fin_ = offs.map(([dx, dy, deg]) => ({x: C.x + dx * D, y: C.y + dy * D, r: deg * RAD}));
  // the strip with the line
  const tg = tagSize(D, withSub && !!sub); let TG = null;
  if (tg) {
    const lastC = fin_[n - 1];
    if (L >= 3) TG = {...tg, x: lastC.x, y: lastC.y + D / 2 - tg.h * .62 + tg.h / 2};
    else { const bx = unitBox(STK[n], shape); TG = {...tg, x: C.x, y: tagR === 'above' ? C.y + D * bx.t - 6 - tg.h / 2 : C.y + D * bx.b + 6 + tg.h / 2}; }
    TG.x = clamp(TG.x, S.x + TG.w / 2, S.x + S.w - TG.w / 2);
  }
  // group box, to throw it away at the end
  const gb = (() => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; fin_.concat(land_).forEach(p => { x0 = Math.min(x0, p.x - D * .62); x1 = Math.max(x1, p.x + D * .62); y0 = Math.min(y0, p.y - D * .62); y1 = Math.max(y1, p.y + D * .62); }); if (TG) { x0 = Math.min(x0, TG.x - TG.w / 2); x1 = Math.max(x1, TG.x + TG.w / 2); y1 = Math.max(y1, TG.y + TG.h); } return {x0, y0, x1, y1}; })();
  const exDir = V ? (land ? [-1, 0] : [sideIn, 0]) : L <= 2 ? (land ? [0, 1] : [-sideIn, 0]) : (land ? [-1, 0] : [-sideIn, 0]);
  const exitVec = exDir[0] ? {x: exDir[0] > 0 ? W - gb.x0 + 24 : -(gb.x1 + 24), y: 0} : {x: 0, y: S.y + S.h + 40 + D - gb.y0};
  // ----- the strikes. Each mat arrives, stops dead on the strike, and from force 3 the mats already there are pushed (3) or jump (4) into the fan
  const flightOf = k => k ? Math.min(tm.ft, 600) : ts[0], REB = [0, .03, .04, .05, .075][L];
  const phi = (k, t) => { if (L < 3 || k >= n - 1) return 0; let s = 0; for (let j = k + 1; j < n; j++) { const p = prog(t, ts[j], ts[j] + (L === 3 ? 140 : 240)); s += (L === 3 ? eB(p, 1.7) : eIO(p)) / (n - 1 - k); } return s; };
  const hopZ = (k, t) => { let z = 0; if (L === 4) for (let j = k + 1; j < n; j++) z += Math.sin(Math.PI * prog(t, ts[j], ts[j] + 240)); return z; };
  const edgeDist = sd => sd > 0 ? W - land_[0].x + D : land_[0].x + D;
  const stateOf = (k, t) => {
    const last = k === n - 1, a = land_[k], b = fin_[k], ph = phi(k, t), st = ts[k] - flightOf(k), fa = last ? 'solid' : 'paper';
    if (t < st) return null;
    let x = lerp(a.x, b.x, ph), y = lerp(a.y, b.y, ph), r = lerp(a.r, b.r, ph), sc = 1, sy = 1, lift = 0, face = fa;
    if (t < ts[k]) {
      const p = prog(t, st, ts[k]);
      if (L <= 2 && !V) { const e = p ** .82, dist = L === 1 ? Math.max(D * 2.4, 130) : edgeDist(sideIn); x = a.x + sideIn * dist * (1 - e); r = a.r + sideIn * (L === 1 ? .5 : .7) * (1 - e); lift = .15 * (1 - p); }
      else if (L <= 2) {
        const H = D * (L === 1 ? .9 : .6), th2 = Math.PI * p; x = lerp(a.x - sideIn * D * .55, a.x, p); y = lerp(a.y + D * .8, a.y, p) - H * Math.sin(th2); r = a.r - sideIn * 1.1 * (1 - p);
        sc = 1 + .4 * Math.sin(th2); lift = Math.sin(th2); sy = Math.cos(th2); face = th2 < Math.PI / 2 ? 'back' : fa;
      }
      else if (L === 3) { const sd = k % 2 ? -sideIn : sideIn, e = p ** .8; x = a.x + sd * edgeDist(sd) * (1 - e); y = a.y + (k % 2 ? .12 : -.12) * D * (1 - e); r = a.r + sd * .8 * (1 - e); lift = .3 * (1 - p) ** 1.4; }
      else { const s = 1 - p * p; sc = 1 + 1.45 * s; lift = 1.3 * s; r = a.r + (k % 2 ? -1 : 1) * .35 * s; }
    } else {
      const tau = t - ts[k]; sc = 1 + REB * Math.exp(-tau / 38);
      for (let j = k + 1; j < n; j++) { const tj = t - ts[j]; if (tj > 0 && L <= 3) sc *= 1 - .03 * Math.exp(-tj / 45); }
      const z = hopZ(k, t); lift += 1.25 * z; sc += .2 * z; if (z > 0) { r += (k % 2 ? -1 : 1) * .1 * z; y -= D * .2 * z; }
      // force 4: the first jump after it has landed turns the mat over, it comes down on its back (cream, small mug); the next jumps leave it so
      if (L === 4 && !last) { const q = prog(t, ts[k + 1], ts[k + 1] + 240); if (q > 0) { const th2 = Math.PI * eIO(q); sy = Math.cos(th2); face = th2 < Math.PI / 2 ? fa : 'back'; } }
    }
    return {x, y, r, sc, sy, lift, face};
  };
  const sd = cx.snd; sd.noise({at: len - tm.ex, dur: tm.ex, f: 700, to: 2600, q: .9, vol: .04 + .02 * L});
  if (L === 4) ts.forEach(t => sd.noise({at: t - 50, dur: 50, f: 500, to: 1400, q: .8, vol: .06}));
  cx.say(`${cx.m === 3 ? 'Triple' : cx.m === 2 ? 'Double' : ''} ${cx.n === 25 ? 'bull' : cx.n}`);
  cx.canvas((g, t) => {
    if (!m) {   // reduced motion: the last mat with the total, a short fade, the same line
      const a = Math.min(prog(t, 0, 120), 1 - prog(t, len - 120, len - 10)), f = fin_[n - 1];
      coaster(g, {x: f.x, y: f.y, w: D, th, shape, rot: f.r, face: 'solid', pal, text: tot[n - 1], F, ty, a});
      if (TG) tagStrip(g, {...TG, pal, line, sub: TG.sub ? sub : '', a});
      return;
    }
    const e = prog(t, len - tm.ex, len - 6) ** 2.2; g.save(); g.translate(exitVec.x * e, exitVec.y * e);
    for (let k = 0; k < n; k++) { const s = stateOf(k, t); if (s) coaster(g, {x: s.x, y: s.y, w: D, th, shape, rot: s.r, sc: s.sc, sy: s.sy, lift: s.lift, face: s.face, pal, text: s.face === 'back' ? null : tot[k], F, ty}); }
    if (TG && t >= ts[n - 1] + 10) { const p = prog(t, ts[n - 1] + 10, ts[n - 1] + 100); tagStrip(g, {...TG, pal, line, sub: TG.sub ? sub : '', sc: L >= 2 ? lerp(1.22, 1, eOut5(p)) : 1}); }
    g.restore();
  });
  cx.done(len);
}

// ---------- expr: one big mat ----------
// The mat falls from the camera back up (card, mug), turns over in the air and slaps down face up: the name very big, the gloss under it, all on the same mat.
// Complete at 440 ms, held to the last 165 ms, then pushed off to the side in one go. Two winks drawn in one colour, only where they are kind: "Bed and breakfast" (a bed that sleeps) and "Bag of nails".
const splitWords = s => { const w = s.split(' '); if (w.length < 2) return [s]; let best = null; for (let i = 1; i < w.length; i++) { const a = w.slice(0, i).join(' '), b = w.slice(i).join(' '), k = Math.max(a.length, b.length); if (!best || k < best.k) best = {k, l: [a, b]}; } return best.l; };
// the wink, in a box of s px high, centred on (x, y); w = its width
const WINK = {bnb: 1.5, nails: .9};
const wink = (g, id, x, y, s, col, bg) => {
  g.save(); g.translate(x, y); g.scale(s / 40, s / 40); g.translate(-(WINK[id] * 40) / 2, -20); g.fillStyle = col; g.strokeStyle = col; g.lineJoin = 'round'; g.lineCap = 'round';
  const rr = (a, b, w, h, r) => { g.beginPath(); g.roundRect(a, b, w, h, r); };
  if (id === 'bnb') {
    rr(0, 4, 6, 32, 2); g.fill(); rr(54, 16, 6, 20, 2); g.fill(); rr(6, 22, 48, 9, 3); g.fill(); g.fillRect(0, 34, 6, 5); g.fillRect(54, 34, 6, 5);
    rr(10, 12, 17, 9, 4.5); g.fill(); g.lineWidth = 2.6; rr(29, 15, 25, 6, 3); g.stroke();
    [[40, 8, 8], [49, 0, 11]].forEach(([zx, zy, zs]) => { g.lineWidth = 2.4; g.beginPath(); g.moveTo(zx, zy); g.lineTo(zx + zs * .6, zy); g.lineTo(zx, zy + zs * .6); g.lineTo(zx + zs * .6, zy + zs * .6); g.stroke(); });
  } else {
    g.beginPath(); g.moveTo(5, 39); g.bezierCurveTo(-3, 28, 2, 17, 13, 14); g.lineTo(11, 8); g.lineTo(25, 8); g.lineTo(23, 14); g.bezierCurveTo(34, 17, 39, 28, 31, 39); g.closePath(); g.fill();
    g.lineWidth = 2; [13, 18, 23].forEach((nx, i) => { g.beginPath(); g.moveTo(nx, 11); g.lineTo(nx + (i - 1) * 1.5, -3); g.stroke(); g.fillRect(nx + (i - 1) * 1.5 - 2.6, -4.6, 5.2, 2.6); });
    g.strokeStyle = bg; g.lineWidth = 2.2; g.beginPath(); g.moveTo(11, 16.5); g.lineTo(25, 16.5); g.stroke();
  }
  g.restore();
};
function expr(cx) {
  const {name, sub, id} = cx.expr, L = clamp(Math.round(cx.expr.level) || 1, 1, 4), len = Kit.DUR.expr, m = !cx.rm, pal = cx.pal(cx.who);
  const E = stageOf(cx), {S, W, land} = E, up = String(name).toUpperCase(), gl = String(sub || ''), wantW = land ? S.w - 4 : W * .88, doodle = WINK[id] ? id : null;
  // the free zone opposite to the last dart, as wide as the mat wants
  let Z = null; zonesOf(E).forEach(z => { const k = Math.min(z.w / wantW, 1) * Math.min(z.h / 210, 1); if (!Z || k > Z.k + .01) Z = {z, k}; }); const z = Z?.z ?? S;
  const Wc = Math.min(wantW, z.w), th = clamp(Math.round(Wc * .028), 4, 11), Hmax = z.h - th - 12;
  const lay = Wc => {
    const pad = Wc * .06, inner = Wc - 2 * pad; let best = null;
    [[up], ...(up.includes(' ') ? [splitWords(up)] : [])].forEach(ls => {
      const wmax = Math.max(...ls.map(s => twm(s, 100))) / 100; let F = Math.min(inner / wmax, Wc * .3), res = null;
      for (let i = 0; i < 4; i++) {
        const gw = twm(gl, 100, 700) / 100 + (doodle ? WINK[doodle] * 1.7 + .5 : 0);
        let Fg = Math.min(F * .4, inner / gw), gls = [gl];
        if (Fg < 17 && gl.includes(' ')) { gls = splitWords(gl); Fg = Math.min(F * .4, inner / (Math.max(...gls.map(s => twm(s, 100, 700))) / 100 + (doodle ? WINK[doodle] * 1.7 + .5 : 0))); }
        const nameH = ls.length * F * CAP + (ls.length - 1) * F * .2, glH = gl ? F * .22 + gls.length * Fg * 1.22 : 0, H = Math.max(Wc * .36, 2 * pad + nameH + glH);
        res = {ls, F, Fg, gls, nameH, glH, H, pad}; if (H <= Hmax) break; F *= Math.max(.5, (Hmax - 2 * pad - glH) / nameH) * .98;
      }
      if (!best || res.F > best.F * (res.ls.length > 1 ? 1.2 : 1)) best = res;
    });
    return best;
  };
  const Y = lay(Wc), Hc = Math.min(Y.H, Hmax), D = {x: z.x + z.w / 2, y: z.y + z.h / 2 - th * .25}, fr = -.025;
  const T = 400, ex = 165, tC = len - ex, sideIn = land ? -1 : (E.P.x < E.c0.x ? -1 : 1), AMP = .03 + .012 * L;
  const dirX = land ? -1 : -sideIn, exitVec = {x: dirX < 0 ? -(D.x + Wc / 2 + 30) : W - (D.x - Wc / 2) + 30, y: 0};
  const ts = cx.strike(2, L, {at: 290, gap: 110}); cx.snd.noise({at: tC, dur: ex, f: 700, to: 2600, q: .9, vol: .06});
  const content = g => {
    const {ls, F, Fg, gls, nameH, glH, pad} = Y, top = -(nameH + glH) / 2; let yy = top;
    ls.forEach((s, i) => { txt(g, s, 0, yy + F * CAP / 2, F, {fill: pal.i}); yy += F * CAP + F * .2; });
    if (gl) {
      yy += F * .02; gls.forEach((s, i) => {
        const cy = yy + Fg * .61, tw0 = twm(s, Fg, 700), iw = doodle && i === 0 ? WINK[doodle] * Fg * 1.7 : 0, gap = iw ? Fg * .5 : 0, x0 = -(tw0 + iw + gap) / 2;
        if (iw) wink(g, doodle, x0 + iw / 2, cy, Fg * 1.7, pal.i, pal.c);
        txt(g, s, x0 + iw + gap + tw0 / 2, cy, Fg, {fill: pal.i, w: 700, a: .95}); yy += Fg * 1.22;
      });
    }
  };
  cx.canvas((g, t) => {
    const base = {x: D.x, y: D.y, w: Wc, h: Hc, shape: 'rect', th, pal, content};
    if (!m) { coaster(g, {...base, rot: fr, face: 'solid', a: Math.min(prog(t, 0, 130), 1 - prog(t, len - 130, len - 10))}); return; }
    const p = prog(t, 0, T), th2 = Math.PI * eIO(prog(t, 60, 360)), q = p * p, e = prog(t, tC, len - 6) ** 2.2;
    g.save(); g.translate(exitVec.x * e, 0);
    const tau = t - T;
    coaster(g, {...base, rot: fr + (1 - p) * (.16 * -sideIn), sc: t < T ? 1 + .75 * (1 - q) : 1 + AMP * Math.exp(-tau / 42), sy: Math.cos(th2), lift: t < T ? 1.1 * (1 - q) : 0, face: th2 < Math.PI / 2 ? 'back' : 'solid'});
    g.restore();
  });
  cx.done(len);
}

PACKS.b = {name: 'Film', s180, tense, win, lead, double: hit, triple: hit, expr};
})();
