// Prepared games for tests/scenes.test.mjs: Tom and Léa in a given state of a leg, and the dart that triggers a moment. Same ones the scenes were validated on.
// Needs the page's ORDER (board order), ALL (every dart) and val, as they come out of the MOMENTS block of public/index.html.
export function situations({ORDER, ALL, val}) {
  // Seeded games. Positions are in board units (1 = 1 mm), a little irregular but always inside the ring they name.
  let sa = 1;
  const rnd = () => { sa = sa + 0x6D2B79F5 | 0; let t = Math.imul(sa ^ sa >>> 15, 1 | sa); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const jit = w => (rnd() - .5) * w;
  function pos(m, n) {
    let r, a = rnd() * 6.2832;
    if (!m) r = 178 + rnd() * 18;
    else if (n === 25) r = m === 2 ? rnd() * 6 : 12 + rnd() * 6;
    else {
      a = (ORDER.indexOf(n) * 18 - 90 + jit(10)) * Math.PI / 180;
      r = m === 3 ? 105 + jit(11) : m === 2 ? 160 + jit(12) : rnd() < .5 ? 58 + jit(40) : 132 + jit(28);
    }
    return {m, n, x:+(r * Math.cos(a)).toFixed(1), y:+(r * Math.sin(a)).toFixed(1)};
  }
  // Three darts adding up to s: highest first (a plausible visit)
  const POOL = [...ALL].sort((a, b) => val(b) - val(a));
  function split(s) {
    const go = (k, from, left) => { if (!k) return left ? null : []; for (let i = from; i < POOL.length; i++) { const v = val(POOL[i]); if (v > left) continue; const r = go(k - 1, i, left - v); if (r) return [POOL[i], ...r]; } return null; };
    return go(3, 0, s);
  }
  // vis: visits per player [Tom, Léa], each a total (split into three darts) or a list of [m, n]; cur: darts [m, n] already in the current visit.
  // Legs won decide who starts.
  function game({legs = [], vis, cur = []}) {
    sa = 7;
    const first = legs.length % 2, order = [first, 1 - first], darts = [];
    for (let k = 0; k < Math.max(...vis.map(v => v.length)); k++) order.forEach(p => { const v = vis[p][k]; if (v != null) (typeof v === 'number' ? split(v) : v.map(([m, n]) => ({m, n}))).forEach(t => darts.push(pos(t.m, t.n))); });
    cur.forEach(([m, n]) => darts.push(pos(m, n)));
    return {cfg:{start:501, dbl:true, names:['Tom', 'Léa'], colors:[0, 1]}, legs, darts};
  }
  // 180, match point and lead. cur: darts already in the visit; go: the dart(s) thrown by the test.
  const SCN = {
    180: {vis:[[44], [[[2, 20], [1, 12], [1, 10]]]], cur:[[3, 20], [3, 20]], go:[[3, 20]]},
    // Tom on 60 throws S20: 40 left, match point on D20, and the board waits for the player
    balle: {vis:[[140, 121, 100, 80], [100, 85, 60, [[3, 19], [1, 18], [1, 6]]]], cur:[], go:[[1, 20]]},
    // Léa starts the leg and leads by 4 after two visits each; Tom's last dart puts him 7 ahead at equal visits
    tete: {legs:[1], vis:[[41, 60], [45, 60, 60]], cur:[[1, 20], [1, 17]], go:[[2, 17]]}
  };
  // Situations for a double, a triple and a win: always played by the engine, the force is computed, never imposed. Tom (index 0) is always the one to throw.
  // Léa's totals keep her out of finishing range unless the situation says so (tension). Doubles, triples and bull of Tom's earlier darts matter for the rarity.
  const MID = [[100, 81], [85, 60]];
  const NO3 = [[[1, 20], [2, 20], [2, 20]], [[1, 20], [2, 20], [2, 20]], [[1, 20], [2, 20], [2, 20]], [[2, 20], [2, 18], [1, 25]]];   // Tom: 401, no triple, no bull
  const SITU = {
    double: [
      {vis:MID, cur:[], go:[[2, 8]]},                                                              // 1: D8 in the middle of a leg
      {vis:MID, cur:[[2, 16], [2, 8]], go:[[2, 20]]},                                              // 2: third double of the visit
      {vis:[[140, 100, 100, 65], [100, 100, 100, 100]], cur:[[2, 8]], go:[[2, 20]]},               // 3: D20 leaves 40, the next dart can win, Léa on 101 can finish
      {vis:[NO3, [100, 100, 100, 100]], cur:[], go:[[2, 25]]}                                          // 4: first bull leaves the bull for the leg, Léa on 101 can finish
    ],
    triple: [
      {vis:MID, cur:[], go:[[3, 3]]},                                                              // 1: T3
      {vis:MID, cur:[], go:[[3, 20]]},                                                             // 2: T20
      {vis:MID, cur:[[3, 19]], go:[[3, 20]]},                                                      // 3: second triple of the visit
      {vis:[[140, 100, 100, 61], [100, 100, 100, 100]], cur:[], go:[[3, 20]]}                      // 4: T20 leaves 40 for the leg, Léa on 101 can finish
    ],
    win: [
      {vis:[[140, 100, 100, 81, 48], [60, 60, 60, 60, 60]], cur:[], go:[[2, 16]]},                 // 1: finish of 32
      {vis:[[140, 100, 100, 77], [60, 60, 60, 60]], cur:[[3, 20]], go:[[2, 12]]},                  // 2: finish of 84
      {vis:[[140, 100, 81, 60], [60, 60, 60, 60]], cur:[[3, 20], [1, 20]], go:[[2, 20]]}           // 3: finish of 120
    ]
  };
  // Expressions, one situation each (the third dart of a visit completes them). Léa's 177 keeps every record out of the way.
  const BX = [[60, 45], [177, 60]];
  const EXPR = [
    {id:'shanghai', cur:[[1, 7], [2, 7]], go:[[3, 7]]},       // ends on a triple: triple scene at force 4
    {id:'shanghai-s', cur:[[2, 7], [3, 7]], go:[[1, 7]]},     // ends on a single: expr scene at level 4
    {id:'hat', cur:[[2, 25], [2, 25]], go:[[2, 25]]},
    {id:'bed3', cur:[[2, 16], [2, 16]], go:[[2, 16]]},
    {id:'champagne', cur:[[3, 20], [3, 5]], go:[[3, 1]]},
    {id:'ton', cur:[[3, 20], [3, 20]], go:[[1, 20]]},
    {id:'baby', cur:[[3, 19], [1, 20]], go:[[1, 18]]},
    {id:'bnb', cur:[[1, 20], [1, 5]], go:[[1, 1]]},
    {id:'nails', cur:[[1, 1], [1, 1]], go:[[1, 1]]},
    {id:'bed3s', cur:[[1, 7], [1, 7]], go:[[1, 7]]},
    {id:'dtop', cur:[], go:[[2, 20]]},
    {id:'madhouse', cur:[], go:[[2, 1]]},
    {id:'basement', cur:[], go:[[2, 3]]},
    {id:'bullseye', cur:[], go:[[2, 25]]},
    {id:'devil', cur:[], go:[[3, 6]]},
    {id:'bigfish', vis:[[140, 100, 91], [60, 60, 60]], cur:[[3, 20], [3, 20]], go:[[2, 25]]}   // win by 170
  ].map(e => ({vis:BX, ...e}));
  return {game, pos, SITU, EXPR, SCN};
}
