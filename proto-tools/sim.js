// Throwaway, removed with public/proto before merge. Plays N legs of 501 double-out between two average players (a visit is 30 to 45 points) with the real
// detect() and force() of public/proto/index.html, a fixed seed, and counts what the animations would show.
// node sim.js [legs=300] [seed=1] [--sigma 38,46 (dispersion in mm of the two players)] [--json]
const fs = require('fs'), path = require('path');
const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1]; };
const N = +(a[0] && !a[0].startsWith('--') ? a[0] : 300), SEED = +(a[1] && !a[1].startsWith('--') ? a[1] : 1), SIGMA = String(opt('sigma', '38,46')).split(',').map(Number);
const html = fs.readFileSync(path.join(__dirname, '../public/proto/index.html'), 'utf8');
const cut = (x, y) => html.slice(html.indexOf(x), html.indexOf(y));
const api = new Function(`let S; ${html.match(/const ORDER = .*;/)[0]}${html.match(/const R = .*;/)[0]}; ${cut('// MOMENTS:BEGIN', '// MOMENTS:END')}; return {replay, detect, checkout, winForce, val, ORDER, R};`)();
const {replay, detect, checkout, winForce, val, ORDER, R} = api;

let st = SEED >>> 0;
const rnd = () => { st = st + 0x6D2B79F5 | 0; let t = Math.imul(st ^ st >>> 15, 1 | st); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());

// Where a target dart is aimed on the board (mm, y down) and what a dart landing at (x, y) hits
const aimAt = t => {
  if (t.n === 25) return {x: 0, y: t.m === 2 ? 0 : -15};
  const ang = (ORDER.indexOf(t.n) * 18 - 90) * Math.PI / 180, r = t.m === 3 ? 105 : t.m === 2 ? 160 : 62;
  return {x: r * Math.cos(ang), y: r * Math.sin(ang)};
};
function land(x, y) {
  const r = Math.hypot(x, y);
  if (r < R.bull) return {m: 2, n: 25};
  if (r < R.obull) return {m: 1, n: 25};
  if (r >= R.dOut) return {m: 0, n: 0};
  const th = (Math.atan2(y, x) * 180 / Math.PI + 90 + 360 + 9) % 360, n = ORDER[Math.floor(th / 18) % 20];
  return {m: r < R.tIn ? 1 : r < R.tOut ? 3 : r < R.dIn ? 1 : 2, n};
}
// What an average player aims at: T20 far from the end, the checkout when there is one, else a single that leaves a double
function target(rem, left) {
  const co = checkout(rem, left, true);
  if (co) return co[0];
  if (rem > 170) return {m: 3, n: 20};
  if (rem > 40) { const n = rem - 32; return n >= 1 && n <= 20 ? {m: 1, n} : {m: 1, n: 20}; }
  return {m: 1, n: 1};
}

const types = {}, why = {}, forces = {1: 0, 2: 0, 3: 0, 4: 0}, perLeg = [], winForces = {1: 0, 2: 0, 3: 0};
let visits = 0, points = 0, darts = 0;
const tally = (o, k) => { o[k] = (o[k] ?? 0) + 1; };
for (let i = 0; i < N; i++) {
  const s = {cfg: {start: 501, dbl: true, names: ['A', 'B'], colors: [0, 1]}, legs: Array(i % 2).fill(0), darts: []};
  const leg = {scenes: [0, 0], force4: 0, ex3: 0, moments: {}};
  while (s.darts.length < 700) {
    const g = replay(s), p = g.p, left = 3 - g.cur.length, t = target(g.rem[p] - g.cur.reduce((x, d) => x + val(d), 0), left);
    const c = aimAt(t), d = land(c.x + gauss() * SIGMA[p], c.y + gauss() * SIGMA[p]);
    const r = detect(s, d, 0); darts++;
    const ev = r.ev?.id, sc = r.scene;
    if (ev) { tally(types, ev); tally(leg.moments, ev); }
    if (r.tense) tally(types, 'tense');
    if (sc) tally(types, 'scene:' + sc);
    if (sc || ev === '180' || ev === 'win' || ev === 'lead') leg.scenes[p]++;
    if (sc) { forces[r.force.level]++; tally(why, r.force.level + ' ' + (r.force.why.replace(/^\d+ points$/, 'N points').replace(/^\w+ peut finir$/, 'X peut finir'))); if (r.force.level === 4) leg.force4++; }
    s.darts.push(d);
    if (r.closed) { visits++; const v = replay(s).st[p].visits.at(-1); if (!v.bust) points += v.sum; }
    if (r.won) { const w = winForce(s, replay(s)); winForces[w.level]++; break; }
  }
  perLeg.push(leg);
}
const per = x => (x / N).toFixed(2);
const out = {legs: N, seed: SEED, sigma: SIGMA, visitsPerLeg: +per(visits), avgPerVisit: +(points / visits).toFixed(1), dartsPerLeg: +per(darts),
  eventsPerLeg: Object.fromEntries(Object.entries(types).sort((x, y) => y[1] - x[1]).map(([k, v]) => [k, +per(v)])),
  forceShare: Object.fromEntries(Object.entries(forces).map(([k, v]) => [k, `${(100 * v / Object.values(forces).reduce((x, y) => x + y)).toFixed(0)}% (${per(v)} per leg)`])),
  force4PerLeg: +per(forces[4]), legsWithForce4: `${(100 * perLeg.filter(l => l.force4).length / N).toFixed(0)}%`,
  scenesPerPlayerPerLeg: +((perLeg.reduce((x, l) => x + l.scenes[0] + l.scenes[1], 0)) / (2 * N)).toFixed(2),
  maxScenesOnePlayerInALeg: Math.max(...perLeg.map(l => Math.max(...l.scenes))),
  winStrength: winForces, whyByLevel: Object.fromEntries(Object.entries(why).sort().map(([k, v]) => [k, +per(v)]))};
console.log(JSON.stringify(out, null, 1));
