// Scene tests: the pure block of public/index.html (MOMENTS markers) and the files of the scenes: force, expressions, win strength, which pack the Mélange style plays,
// prepared situations (tests/helpers/situations.mjs), and the version shared by the page, sw.js and the scene files
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {situations} from './helpers/situations.mjs';

const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
const cut = (x, y) => { const a = html.indexOf(x), b = html.indexOf(y); assert.ok(a > 0 && b > a, `markers ${x}`); return html.slice(a, b); };
const pre = html.match(/const ORDER = .*;/)[0] + html.match(/const R = .*;/)[0];
const base = new Function(`let S; ${pre}; ${cut('// MOMENTS:BEGIN', '// MOMENTS:END')}; return {replay, detect, force, winForce, mixPack, SEG, ORDER, ALL, val};`)();
const api = {...base, ...situations(base)};

const NOW = 1_700_000_000_000;
const dart = (m, n) => ({m, n});
const S = n => dart(1, n), D = n => dart(2, n), T = n => dart(3, n), BULL = D(25), M = dart(0, 0);
// A leg of Ann and Bob (Ann throws first): `a` and `b` = their closed visits in turn, Ann's last one may be partial (the dart under test comes after it).
// Léa-like "best": a 177 made an hour ago, so nothing below it is a record and the expression under test is never hidden by one (best: null to switch it off)
const leg = (a, b = [], o = {}) => {
  const s = {cfg:{start:o.start ?? 501, dbl:true, names:['Ann', 'Bob'], colors:[0, 1]}, legs:o.legs ?? [], darts:[], best:o.best === null ? undefined : {sum:177, who:'Zed', at:NOW - 36e5}};
  for (let k = 0; k < Math.max(a.length, b.length); k++) { if (a[k]) s.darts.push(...a[k]); if (b[k]) s.darts.push(...b[k]); }
  return s;
};
// Throw darts one by one (the way addDart does); returns the detection of the last one
function throwAll(s, ds) { let r; for (const d of ds) { r = api.detect(s, d, NOW); s.darts.push(d); } return r; }
const visit = (ds, o) => throwAll(leg([], [], o), ds);
const ev = ds => visit(ds).ev, id = ds => ev(ds)?.id;
const rep = (v, k) => Array(k).fill(v);

// Ann's past: triples, a bull and a 60, so no dart is a first of anything; Bob (all 1s) is far from finishing; 701 keeps everything far from a finish
const PAST = [[T(20), T(20), BULL], [S(20), S(20), S(20)], [T(20), T(19), S(5)], [S(20), S(20), S(20)]], FAR = rep([S(1), S(1), S(1)], 4);
const at701 = (cur = [], start = 701) => leg([...PAST, cur], FAR, {start});

test('force: the reference darts without rarity, importance or tension', () => {
  const f = (d, cur, start) => api.force(at701(cur, start), d);
  assert.equal(f(T(1)).level, 1);
  assert.equal(f(D(20)).level, 1);
  assert.equal(f(T(20)).level, 2);
  assert.equal(f(T(20), [T(20)]).level, 3);   // the second T20 of a visit
  assert.equal(f(T(20), [T(19)]).level, 3);
  assert.equal(f(D(8)).level, 1);
  assert.equal(f(D(16), [D(8)]).level, 1);    // the second double: 1 point
  assert.equal(f(D(20), [D(16), D(8)]).level, 2);   // the third: 2
  assert.equal(f(T(14)).level, 1); assert.equal(f(T(15)).level, 2);   // 42 points count for nothing, 45 for one (plus the triple)
  assert.equal(f(T(20), [T(20), T(19)], 901).level, 3);   // the third triple: 2 + 1 + 2
  assert.equal(f(T(20), [T(20), T(19)]).level, 4);         // ... and 112 left after it: within reach of a finish, +1
});
test('force: why is the strongest reason, short and true', () => {
  const f = (d, cur, start) => api.force(at701(cur, start), d).why;
  assert.equal(f(T(3)), '9 points'); assert.equal(f(T(20)), '60 points');
  assert.equal(f(T(19), [T(20)]), '2e triple'); assert.equal(f(D(16), [D(8)]), '2e double'); assert.equal(f(D(20), [D(16), D(8)]), '3e double'); assert.equal(f(T(20), [T(20), T(19)], 901), '3e triple');
  assert.equal(f(T(20), [D(8)]), 'double puis triple'); assert.equal(f(BULL, [BULL]), '2e bull');
});
test('force: a dart still to throw can win the leg (+2) or the visit brings a finish within reach (+1); an opponent ready to finish adds 1', () => {
  // Ann on 100 after four visits without a bull or a first triple to count; Bob far, or ready on 101
  const ann = [rep([T(20), S(20), S(20)], 3), [[T(17), T(10), S(20)]]].flat();
  const far = leg([...ann], rep([S(1), S(1), S(1)], 4)), ready = leg([...ann], rep([T(20), S(20), S(20)], 4));
  const a = api.force(far, T(20));          // 40 left, D20 next: 2 (importance) + 2 + 1 = 5
  assert.equal(a.why, 'pour la manche'); assert.equal(a.level, 3);
  assert.equal(api.force(ready, T(20)).level, 4);   // + Bob can finish: 6
  assert.equal(api.force(ready, T(20)).why, 'pour la manche');
  // Not enough for the match point: nothing from the importance when the visit was already in range
  assert.equal(api.force(leg([[M, M, M]], [[M, M, M]], {start:96}), D(8)).level, 1);
  assert.equal(api.force(leg([[M, M, M], [D(8)]], [[M, M, M]], {start:96}), D(20)).why, 'pour la manche');
  // Brought within reach: 197 left, two singles (157) then D8: 141 can be finished in a visit and could not before
  const near = leg([[M, M, M], [S(20), S(20)]], [[M, M, M]], {start:197});
  assert.equal(api.force(near, D(8)).why, 'à portée de finition');
  // A dart that busts never counts as getting closer
  assert.equal(api.force(leg([[M, M, M], [T(20)]], [[M, M, M]], {start:100}), T(20)).why, '2e triple');
});
test('force: rarity counts once: first triple or bull of the leg, or the best dart so far from the 7th', () => {
  const first = leg([[S(20), S(20), S(20)]], [[S(5), S(5), S(5)]], {start:701});
  assert.equal(api.force(first, T(19)).why, 'ton premier triple'); assert.equal(api.force(first, T(19)).level, 3);   // 2 + 1 + 1
  assert.equal(api.force(first, BULL).why, 'ton premier bull');
  assert.equal(api.force(leg([[T(19), S(20), S(20)]], [[S(5), S(5), S(5)]], {start:701}), T(19)).level, 2);          // already thrown one: 3 points
  assert.equal(api.force(leg([[S(20), S(20), S(20)]], [[S(5), S(5), S(5)]], {start:701, legs:[0]}), T(19)).why, 'ton premier triple de la manche');   // earlier legs are not known
  const six = leg([[S(20), S(20), S(20)], [S(20), S(19), S(18)]], rep([S(5), S(5), S(5)], 2), {start:701});          // her 7th dart is a D12, her best
  assert.equal(api.force(six, D(12)).why, 'ta meilleure fléchette');
  const five = leg([[S(20), S(20), S(20)], [S(20), S(19)]], rep([S(5), S(5), S(5)], 1), {start:701});                 // only her 6th
  assert.notEqual(api.force(five, D(12)).why, 'ta meilleure fléchette');
});

test('win strength: simple, fine (finish of 60+, or an opponent one dart from the finish), huge (100+, or 150 points down)', () => {
  // Ann on `rem` after her past visits, Bob far away (3 each visit): the winning visit is pushed
  const win = (past, finish, bob = rep([S(1), S(1), S(1)], past.length)) => { const s = leg(past, bob); s.darts.push(...finish); return api.winForce(s); };
  const t180 = [T(20), T(20), T(20)];
  const to32 = [t180, t180, [T(19), T(17), S(1)]];   // 469
  const a = win(to32, [D(16)]);
  assert.equal(a.level, 1); assert.equal(a.line, 'finition de 32'); assert.equal(a.call, 'Game shot');
  const to84 = [t180, t180, [T(19), M, M]];   // 417
  assert.equal(win(to84, [T(20), D(12)]).level, 2); assert.equal(win(to84, [T(20), D(12)]).line, 'finition de 84');
  assert.equal(win([t180, t180, [T(20), S(10), S(12)]], [S(19), D(20)]).level, 1);   // 59 left: under 60
});
test('win strength: an opponent one dart from the finish makes it fine, 100 and more makes it huge, 170 is a big fish', () => {
  const t180 = [T(20), T(20), T(20)], base = (start, pastA, pastB, finish) => { const s = leg(pastA, pastB, {start}); s.darts.push(...finish); return api.winForce(s); };
  const near = base(40, [[M, M, M]], [[S(1), S(1), S(2)]], [D(20)]);   // Bob on 36 = D18
  assert.equal(near.level, 2); assert.equal(near.line, 'il restait 36 à Bob');
  assert.equal(base(40, [[M, M, M]], [[S(1), S(1), S(1)]], [D(20)]).level, 1);   // Bob on 37: two darts away, a simple win
  assert.equal(base(40, [[M, M, M]], [[M, M, M]], [D(20)]).line, 'il restait 40 à Bob');
  const big = base(120, [[M, M, M]], [[S(1), S(1), S(1)]], [T(20), S(20), D(20)]);
  assert.equal(big.level, 3); assert.equal(big.line, 'finition de 120'); assert.equal(big.call, 'Game shot');
  assert.equal(base(170, [[M, M, M]], [[S(1), S(1), S(1)]], [T(20), T(20), BULL]).call, 'Big fish');
  assert.equal(base(167, [[M, M, M]], [[S(1), S(1), S(1)]], [T(20), T(19), BULL]).call, 'Game shot');
  // 100 points down at equal visits, then a small finish: huge, with the true line
  const ann = [[S(1), S(1), S(1)], t180, t180, [T(20), D(18), S(10)]], bob = [t180, ...rep([S(1), S(1), S(1)], 3)];   // Ann 501 - 469 = 32 left, Bob far
  const s = leg(ann, bob); s.darts.push(D(16));
  const w = api.winForce(s); assert.equal(w.level, 3); assert.equal(w.line, '177 points de retard rattrapés');
  // A single player has nobody to be down against
  const solo = { cfg:{start:40, dbl:true, names:['Ann'], colors:[0]}, legs:[], darts:[M, M, M, D(20)] };
  assert.equal(api.winForce(solo).level, 1);
});

test('mixPack: each line of the table of the Mélange style', () => {
  const m = (...a) => api.mixPack(...a, {});   // a fresh alternation each time
  for (const k of ['double', 'triple']) { assert.equal(m(k, 1, null), 'a'); assert.equal(m(k, 2, null), 'a'); assert.equal(m(k, 4, null), 'c'); }
  assert.equal(m('win', 1), 'a'); assert.equal(m('win', 2), 'c'); assert.equal(m('win', 3), 'm');   // 3 = C's flight, then A's explosion
  for (const k of ['s180', 'tense', 'lead']) assert.equal(m(k), 'c');
  // nicknames are engraved on the board (A), scores are read on plates (C): whichever scene carries them
  for (const id of ['bnb', 'nails', 'bed3s', 'champagne', 'shanghai', 'hat', 'bed3']) for (const k of ['expr', 'double', 'triple']) assert.equal(m(k, 4, id), 'a', `${id} ${k}`);
  for (const id of ['ton', 'baby']) for (const k of ['expr', 'double', 'triple']) assert.equal(m(k, 4, id), 'c', `${id} ${k}`);
});

test('mixPack: every expression of the situations list goes to the pack of its kind', () => {
  const points = ['ton', 'baby'];
  for (const sit of api.EXPR) {
    const s = api.game({vis:sit.vis, cur:sit.cur}), d = api.pos(sit.go[0][0], sit.go[0][1]), r = api.detect(s, d, NOW);
    if (!r.ev?.x) continue;   // the named segments (dtop...) are not expressions
    assert.equal(api.mixPack(r.scene, r.force.level, r.ev.id, {}), points.includes(r.ev.id) ? 'c' : 'a', sit.id);
  }
});

test('mixPack: force 3 alternates A, C, A, C, one alternation shared by double and triple', () => {
  const st = {}, seen = ['double', 'triple', 'triple', 'double', 'double', 'triple'].map(k => api.mixPack(k, 3, null, st));
  assert.deepEqual(seen, ['a', 'c', 'a', 'c', 'a', 'c']);
  api.mixPack('double', 1, null, st); api.mixPack('triple', 4, null, st); api.mixPack('expr', 2, 'ton', st);   // other moments leave the alternation alone
  assert.equal(api.mixPack('triple', 3, null, st), 'a');
});

// ---- Expressions: a case that triggers and a neighbour that does not, for each line of the tables
test('Shanghai: single, double and triple of the same number in a visit, any order', () => {
  for (const ds of [[S(7), D(7), T(7)], [T(7), S(7), D(7)], [D(20), T(20), S(20)]]) assert.equal(id(ds), 'shanghai', JSON.stringify(ds));
  assert.equal(id([S(7), D(7), D(7)]), 'double'); assert.notEqual(id([S(7), D(7), T(8)]), 'shanghai'); assert.notEqual(id([S(7), T(7), T(7)]), 'shanghai');
  const r = visit([S(7), D(7), T(7)]); assert.equal(r.scene, 'triple'); assert.equal(r.force.level, 4); assert.equal(r.ev.t, 'Shanghai');
  const s = visit([T(7), D(7), S(7)]); assert.equal(s.scene, 'expr'); assert.equal(s.force.level, 4);   // ending on a single
});
test('Hat trick: three bulls, 25 or 50', () => {
  assert.equal(id([BULL, BULL, BULL]), 'hat'); assert.equal(id([S(25), BULL, S(25)]), 'hat');
  assert.notEqual(id([BULL, BULL, S(20)]), 'hat'); assert.notEqual(id([BULL, BULL, M]), 'hat');
  assert.equal(visit([BULL, BULL, BULL]).scene, 'double'); assert.equal(visit([BULL, BULL, BULL]).force.level, 4); assert.equal(visit([BULL, BULL, S(25)]).scene, 'expr');
});
test('Three in a bed: the same double or the same triple three times, never a 180', () => {
  assert.equal(id([D(16), D(16), D(16)]), 'bed3'); assert.equal(id([T(19), T(19), T(19)]), 'bed3');
  assert.notEqual(id([D(16), D(16), D(8)]), 'bed3'); assert.notEqual(id([D(16), T(16), D(16)]), 'bed3'); assert.equal(id([T(20), T(20), T(20)]), '180');
  assert.equal(visit([D(16), D(16), D(16)]).force.level, 4); assert.equal(ev([D(16), D(16), D(16)]).sub, 'trois fois le double 16');
});
test('Champagne breakfast: T20, T5 and T1 in any order', () => {
  assert.equal(id([T(20), T(5), T(1)]), 'champagne'); assert.equal(id([T(1), T(20), T(5)]), 'champagne');
  assert.notEqual(id([T(20), T(5), S(1)]), 'champagne'); assert.notEqual(id([T(20), T(5), T(5)]), 'champagne');
  assert.equal(visit([T(20), T(5), T(1)]).scene, 'expr');
  assert.match(visit([T(20), T(5), T(1)]).ev.sub, / : 78$/);   // the total written is the one the app counts
});
test('Bed and breakfast: S20, S5, S1 in any order', () => {
  assert.equal(id([S(20), S(5), S(1)]), 'bnb'); assert.equal(id([S(1), S(5), S(20)]), 'bnb'); assert.equal(ev([S(5), S(20), S(1)]).sub, '20, 5 et 1 : 26');
  assert.notEqual(id([S(20), S(5), D(1)]), 'bnb'); assert.notEqual(id([S(20), S(5), S(5)]), 'bnb'); assert.notEqual(id([S(20), S(5), S(18)]), 'bnb');
});
test('Ton: 100 to 179, "Ton" then the rest; 99 and 180 are not', () => {
  assert.equal(ev([T(20), S(20), S(20)]).t, 'Ton'); assert.equal(ev([T(20), T(20), S(20)]).t, 'Ton 40'); assert.equal(ev([T(20), T(20), T(19)]).t, 'Ton 77');
  assert.notEqual(id([T(20), S(19), S(20)]), 'ton'); assert.equal(id([T(20), T(20), T(20)]), '180');
  assert.equal(visit([T(20), T(20), S(20)]).scene, 'expr');
});
test('Baby ton: a visit of 95', () => {
  assert.equal(ev([T(19), S(20), S(18)]).t, 'Baby ton'); assert.equal(ev([S(19), S(19), T(19)]).t, 'Baby ton');
  assert.notEqual(id([T(19), S(20), S(17)]), 'baby'); assert.notEqual(id([T(19), S(20), S(19)]), 'baby');   // 94, 96
});
test('Bag of nails: S1 three times', () => {
  assert.equal(id([S(1), S(1), S(1)]), 'nails'); assert.notEqual(id([S(1), S(1), S(2)]), 'nails'); assert.notEqual(id([S(1), S(1), D(1)]), 'nails');
});
test('Three in a bed on singles: the same single from 2 to 20 three times; not the 1, not the 25', () => {
  const r = visit([S(7), S(7), S(7)]); assert.equal(r.ev.id, 'bed3s'); assert.equal(r.ev.sub, 'trois fois le 7'); assert.equal(r.scene, 'expr'); assert.equal(r.force.level, 1);
  assert.notEqual(id([S(7), S(7), S(8)]), 'bed3s'); assert.equal(id([S(1), S(1), S(1)]), 'nails'); assert.equal(id([S(25), S(25), S(25)]), 'hat');
});
test('Segment names: Double top D20, Madhouse D1, Bullseye, The Devil T6, Basement D3, and their neighbours', () => {
  const nm = d => api.SEG[`${d.m}:${d.n}`]?.[0];
  assert.equal(nm(D(20)), 'Double top'); assert.equal(nm(D(1)), 'Madhouse'); assert.equal(nm(BULL), 'Bullseye'); assert.equal(nm(T(6)), 'The Devil'); assert.equal(nm(D(3)), 'Basement');
  for (const d of [D(19), D(2), S(25), T(5), T(20), S(6), D(4)]) assert.equal(nm(d), undefined, JSON.stringify(d));
});
test('priority: bust, win, 180, Shanghai, hat trick, three in a bed, champagne, record, lead, revenge, ton, baby, breakfast, nails, misses, bed (singles), stuck, bull, triple, double', () => {
  assert.equal(id([S(20), D(20), T(20)]), 'shanghai'); assert.equal(id([D(20), D(20), D(20)]), 'bed3'); assert.equal(id([T(19), T(19), T(19)]), 'bed3');   // each would be a ton or a record
  const s = leg([[T(20), S(20), S(20)]], [], {best:null});                                        // Ann 100: Bob's 121 is a record, not a ton
  assert.equal(throwAll(s, [T(20), T(19), S(4)]).ev.id, 'record');
  const b = leg([], [], {start:40}); assert.equal(throwAll(b, [T(20)]).ev.id, 'bust');
  const w = leg([], [], {start:40}); assert.equal(throwAll(w, [D(20)]).ev.id, 'win');
  // alone, a double, a triple or a bull gives its scene and nothing else; a single gives nothing
  assert.equal(visit([D(8)]).scene, 'double'); assert.equal(visit([T(3)]).scene, 'triple'); assert.equal(visit([BULL]).scene, 'double'); assert.equal(visit([S(20)]).scene, null);
  assert.equal(visit([M, M, M]).ev.id, 'miss3');
});

// ---- The prepared situations are played by the engine: their forces are the ones announced
const play = sit => { const s = api.game({legs:sit.legs, vis:sit.vis, cur:sit.cur ?? []}); const d = api.pos(...sit.go[0]); return {r:api.detect(s, d, NOW), s, d}; };
test('situations: double and triple walk through forces 1, 2, 3, 4 with a true reason', () => {
  for (const k of ['double', 'triple']) {
    assert.equal(api.SITU[k].length, 4);
    api.SITU[k].forEach((sit, i) => { const {r} = play(sit); assert.equal(r.scene, k, `${k} ${i + 1}`); assert.equal(r.force.level, i + 1, `${k} ${i + 1}: ${r.force.why}`); });
  }
  assert.equal(play(api.SITU.double[2]).r.force.why, 'pour la manche'); assert.equal(play(api.SITU.double[3]).r.force.why, 'pour la manche'); assert.equal(play(api.SITU.triple[2]).r.force.why, '2e triple');
});
test('situations: win walks through strengths 1, 2, 3', () => {
  api.SITU.win.forEach((sit, i) => { const {r, s, d} = play(sit); assert.equal(r.won, true); s.darts.push(d); assert.equal(api.winForce(s).level, i + 1, api.winForce(s).line); });
});
test('situations: every expression situation gives its expression and its scene', () => {
  const want = {shanghai:['shanghai', 'triple'], 'shanghai-s':['shanghai', 'expr'], hat:['hat', 'double'], bed3:['bed3', 'double'], champagne:['champagne', 'expr'], ton:['ton', 'expr'], baby:['baby', 'expr'],
    bnb:['bnb', 'expr'], nails:['nails', 'expr'], bed3s:['bed3s', 'expr'], dtop:['double', 'double'], madhouse:['double', 'double'], basement:['double', 'double'], bullseye:['bull', 'double'], devil:['triple', 'triple'], bigfish:['win', null]};
  assert.equal(api.EXPR.length, Object.keys(want).length);
  for (const sit of api.EXPR) {
    const {r, s, d} = play(sit), [e, sc] = want[sit.id]; assert.equal(r.ev?.id, e, sit.id); assert.equal(r.scene, sc, sit.id);
    if (r.won) { s.darts.push(d); assert.equal(api.winForce(s).call, 'Big fish'); }
  }
});
test('situations: the named-segment situations throw the segment they name', () => {
  for (const [id, key] of [['dtop', '2:20'], ['madhouse', '2:1'], ['basement', '2:3'], ['bullseye', '2:25'], ['devil', '3:6']]) { const g = api.EXPR.find(e => e.id === id).go[0]; assert.equal(`${g[0]}:${g[1]}`, key); assert.ok(api.SEG[key]); }
});

// ---- Kit.len: the one source of the length of a double, triple or expression scene
test('Kit.len: lengths by force, with and without a line of text, and the expression', () => {
  const win = {}, src = readFileSync(new URL('../public/scenes/kit.js', import.meta.url), 'utf8');
  new Function('window', 'addEventListener', src)(win, () => {});
  const len = win.Kit.len;
  assert.deepEqual([1, 2, 3, 4].map(l => len('double', l, false)), [900, 1300, 2000, 2800]);
  assert.deepEqual([1, 2, 3, 4].map(l => len('triple', l, true)), [2000, 2300, 2800, 3400]);
  assert.equal(len('expr', 1, true), 3000); assert.equal(len('expr', 4, false), 3000);
  assert.equal(len('double', 9, true), 3400); assert.equal(len('double', 0, false), 900);   // out of range: clamped
  assert.equal(win.Kit.DUR, undefined);
});

test('situations: the 180, the match point and the lead are what they say', () => {
  const run = sit => { const s = api.game({legs:sit.legs, vis:sit.vis, cur:sit.cur ?? []}); return api.detect(s, api.pos(...sit.go[0]), NOW); };
  assert.equal(run(api.SCN[180]).ev.id, '180');
  assert.equal(run(api.SCN.balle).tense, true);
  assert.equal(run(api.SCN.tete).ev.id, 'lead');
});

// ---- One version for the page, the service worker and the scene files (a page read from the network, the scenes from the cache)
const SCENE_FILES = ['kit', 'cible', 'regie', 'melange'];
test('scenes: the page and sw.js carry the version of the content of the four scene files', () => {
  const want = createHash('sha256').update(Buffer.concat(SCENE_FILES.map(n => readFileSync(new URL(`../public/scenes/${n}.js`, import.meta.url))))).digest('hex').slice(0, 10);
  const sw = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');
  const hint = `expected ?v=${want} (sha256 of kit, cible, regie, melange put end to end, first 10 characters): set it in public/index.html and public/sw.js and change CACHE`;
  for (const n of SCENE_FILES) {
    const tag = html.match(new RegExp(`<script defer src="/scenes/${n}\\.js\\?v=([0-9a-f]+)"></script>`));
    assert.ok(tag, `public/index.html loads /scenes/${n}.js with defer and ?v=`);
    assert.equal(tag[1], want, `public/index.html, ${n}.js: ${hint}`);
    const m = sw.match(new RegExp(`"/scenes/${n}\\.js\\?v=([0-9a-f]+)"`));
    assert.ok(m, `public/sw.js lists /scenes/${n}.js?v= in FILES`);
    assert.equal(m[1], want, `public/sw.js, ${n}.js: ${hint}`);
  }
  assert.equal([...html.matchAll(/<script defer src=/g)].length, 4, 'no other deferred script in the page');
});
test('scenes: the page reads Kit and PACKS when it plays, never at load', () => {
  const script = html.slice(html.indexOf('<script>\n{'));
  // top-level statements of the page's script start at column 0: none may touch the deferred globals
  const bad = script.split('\n').filter(l => /^\S/.test(l) && !l.startsWith('//') && /\b(Kit|PACKS)\b/.test(l));
  assert.deepEqual(bad, []);
});
