// Moment detection tests: the pure block of public/index.html, between the MOMENTS:BEGIN / MOMENTS:END markers
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
const a = html.indexOf('// MOMENTS:BEGIN'), b = html.indexOf('// MOMENTS:END');
assert.ok(a > 0 && b > a, 'markers not found');
const api = new Function(`let S; ${html.slice(a, b)}; return {replay, detect, matchPoint, mergeBest, checkout};`)();

const NOW = 1_700_000_000_000, H = 36e5;
const game = (names, o = {}) => ({cfg:{start:o.start ?? 501, dbl:o.dbl ?? true, names, colors:names.map((_, i) => i)}, legs:[], darts:[], ...o.extra});
const dart = (m, n, x, y) => x === undefined ? {m, n} : {m, n, x, y};
const S20 = dart(1, 20), T20 = dart(3, 20), M = dart(0, 0);
// Throw darts one by one (the way addDart does); returns the detection of the last one
function throwAll(s, ds, now = NOW) { let r; for (const d of ds) { r = api.detect(s, d, now); s.darts.push(d); } return r; }
const V100 = [T20, S20, S20], V121 = [T20, dart(3, 19), dart(1, 4)], V3 = [dart(1, 1), dart(1, 1), dart(1, 1)], V60 = [T20, M, M];

test('record: 100 then 121 beats it, against another player', () => {
  const s = game(['Ann', 'Bob']);
  throwAll(s, V100);
  const r = throwAll(s, V121);
  assert.equal(r.ev.id, 'record'); assert.equal(r.ev.t, 'Record : 121'); assert.equal(r.ev.sub, 'Ann avait fait 100');
});
test('record: same player gets "Ton ancien record"', () => {
  const s = game(['Ann', 'Bob']);
  throwAll(s, V100); throwAll(s, V3);
  assert.equal(throwAll(s, V121).ev.sub, 'Ton ancien record : 100');
});
test('record: equal, first visit, below 80 are not records', () => {
  const s = game(['Ann', 'Bob']);
  assert.equal(throwAll(s, V121).ev.id, 'ton');
  throwAll(s, V3);
  assert.equal(throwAll(s, V121).ev.id, 'ton'); // 121 = 121
  const low = game(['Ann', 'Bob']);
  throwAll(low, V60); throwAll(low, V3);
  assert.equal(throwAll(low, [S20, S20, dart(1, 19)]).ev, null); // 59 < 80
});
test('record: S.best from the evening counts for 12 h, older or malformed is ignored', () => {
  // A first visit of 121 (nothing else known in the leg) against the S.best under test
  const run = best => throwAll(game(['Ann', 'Bob'], {extra:{best}}), V121);
  const r11 = run({sum:100, who:'Tom', at:NOW - 11 * H}); assert.equal(r11.ev.id, 'record'); assert.equal(r11.ev.sub, 'Tom avait fait 100');
  assert.notEqual(run({sum:100, who:'Tom', at:NOW - 13 * H}).ev?.id, 'record');
  for (const bad of [null, 'x', 7, [], {sum:'a', who:'Tom', at:NOW}, {sum:100, who:'', at:NOW}, {sum:100, who:'Tom'}, {sum:-5, who:'Tom', at:NOW}])
    assert.notEqual(run(bad).ev?.id, 'record', JSON.stringify(bad));
});
test('mergeBest keeps the best of the evening, drops a stale one, returns null on nothing', () => {
  const s = game(['Ann', 'Bob']); throwAll(s, V100); throwAll(s, V3);
  assert.deepEqual(api.mergeBest(s, NOW), {sum:100, who:'Ann', at:NOW});
  s.best = {sum:140, who:'Tom', at:NOW - H};
  assert.deepEqual(api.mergeBest(s, NOW), {sum:140, who:'Tom', at:NOW - H});
  s.best = {sum:140, who:'Tom', at:NOW - 13 * H};
  assert.deepEqual(api.mergeBest(s, NOW), {sum:100, who:'Ann', at:NOW});
  assert.equal(api.mergeBest(game(['Ann']), NOW), null);
});

test('lead: only with equal visits, names the old leader, 3 players', () => {
  const s = game(['Ann', 'Bob']);
  throwAll(s, V100); throwAll(s, V60);                    // Ann leads (401 vs 441)
  assert.equal(throwAll(s, [dart(1, 5), dart(1, 5), dart(1, 10)]).ev, null); // Ann visit 2: Bob has one visit
  const r = throwAll(s, V100);                            // Bob 341 vs Ann 381
  assert.equal(r.ev.id, 'lead'); assert.equal(r.ev.t, 'Bob en tête'); assert.equal(r.ev.sub, 'devant Ann'); assert.equal(r.ev.pi, 1);
  // 3 players: Ann 100, Bob 60, Cat 40, then Ann 20, Bob 100, Cat 3 closes the round with Bob ahead
  const u = game(['Ann', 'Bob', 'Cat']);
  throwAll(u, V100); throwAll(u, V60); throwAll(u, [S20, S20, M]);
  throwAll(u, [dart(1, 5), dart(1, 5), dart(1, 10)]); throwAll(u, V100);
  const r3 = throwAll(u, V3);
  assert.equal(r3.ev.id, 'lead'); assert.equal(r3.ev.t, 'Bob en tête'); assert.equal(r3.ev.sub, 'devant Ann');
});
test('lead: tie then same leader again is silent; first leader is silent', () => {
  const s = game(['Ann', 'Bob']);
  assert.equal(throwAll(s, V100).ev.id, 'ton');
  assert.equal(throwAll(s, V60).ev, null);                // first leader of the leg
  throwAll(s, V60);                                       // Ann 341
  assert.equal(throwAll(s, V100).ev.id, 'ton');           // Bob 341: tie
  throwAll(s, [dart(1, 5), dart(1, 5), dart(1, 10)]);     // Ann 321
  assert.equal(throwAll(s, [dart(1, 1), dart(1, 2), M]).ev, null);   // Bob 338: Ann again, same as before the tie (not V3: three 1s are a Bag of nails)
});
test('priority: a record visit that takes the lead is the record only', () => {
  const s = game(['Ann', 'Bob']);
  throwAll(s, [T20, T20, S20]); throwAll(s, V100);        // Ann 140 leads
  throwAll(s, [dart(1, 10), dart(1, 10), dart(1, 10)]);   // Ann 331
  const r = throwAll(s, [T20, T20, dart(3, 10)]);         // Bob 150: 251, leads
  assert.equal(r.ev.id, 'record'); assert.equal(r.ev.sub, 'Ann avait fait 140');
});

test('revenge: 59 no, 60 yes, previous visit without bust no', () => {
  const bust = game(['Ann', 'Bob'], {start:301});
  throwAll(bust, [T20, T20, T20]); throwAll(bust, V3);
  assert.equal(throwAll(bust, [T20, T20]).ev.id, 'bust'); throwAll(bust, V3);
  const r60 = throwAll(structuredClone(bust), V60);
  assert.equal(r60.ev.id, 'revenge'); assert.equal(r60.ev.t, 'Revanche'); assert.equal(r60.ev.sub, 'Ann : 60 après un bust');
  assert.equal(throwAll(structuredClone(bust), [S20, S20, dart(1, 19)]).ev, null);
  const calm = game(['Ann', 'Bob'], {start:301});
  throwAll(calm, V60); throwAll(calm, V3);
  assert.equal(throwAll(calm, V60).ev, null);
});

test('stuck darts: 10 yes, 10.1 no, neighbours no, no position no, third dart silent', () => {
  const base = () => game(['Ann', 'Bob']);
  const at = (n, x, y = -100, m = 1) => dart(m, n, x, y);
  const t = (first, second) => { const s = base(); throwAll(s, [first]); return throwAll(s, [second]); };
  assert.equal(t(at(20, 0), at(20, 10)).ev.id, 'stuck');
  assert.notEqual(t(at(20, 0), at(20, 10.1)).ev?.id, 'stuck');
  assert.notEqual(t(at(20, 0), at(1, 5)).ev?.id, 'stuck');
  assert.notEqual(t(at(20, 0), dart(1, 20)).ev?.id, 'stuck');
  assert.notEqual(t(at(20, 0), at(20, 5, -100, 2)).ev?.id, 'stuck');
  const s = base(); throwAll(s, [at(20, 0), at(20, 6)]);
  assert.notEqual(throwAll(s, [at(20, 3)]).ev?.id, 'stuck');
  assert.notEqual(t(at(20, 0, -100, 0), at(20, 5, -100, 0)).ev?.id, 'stuck');
});

test('three misses: yes; two misses and a 1: no', () => {
  const s = game(['Ann', 'Bob']);
  const r = throwAll(s, [M, M, M]);
  assert.equal(r.ev.t, 'Trois dehors'); assert.equal(r.ev.sub, 'le mur dit merci');
  assert.notEqual(throwAll(game(['Ann', 'Bob']), [M, M, dart(1, 1)]).ev?.id, 'stuck');
});

test('match point: 40 double out yes, 41 no, 40 single out yes (D20)', () => {
  const mp = (start, dbl) => { const s = game(['Ann', 'Bob'], {start, dbl}); return api.matchPoint(api.replay(s), s); };
  assert.deepEqual(mp(40, true), [dart(2, 20)]);
  assert.equal(mp(41, true), null);
  assert.deepEqual(mp(40, false), [dart(2, 20)]);
  assert.equal(mp(1, true), null);
});
test('match point follows the dart that creates it', () => {
  const s = game(['Ann', 'Bob'], {start:61});
  assert.equal(throwAll(s, [S20]).tense, false);          // 41 left: not a one-dart finish
  const t = game(['Ann', 'Bob'], {start:60});
  assert.equal(throwAll(t, [S20]).tense, true);           // 40 left
});

test('missed chance: next player can finish', () => {
  const s = game(['Ann', 'Bob'], {start:40});
  const r = throwAll(s, [M, M, M]);
  assert.equal(r.next.t, 'À Bob de finir'); assert.equal(r.next.sub, 'il reste 40 points');
});
test('missed chance: next player far away gets the usual band', () => {
  const s = game(['Ann', 'Bob'], {start:301});
  throwAll(s, [T20, T20, T20]); throwAll(s, V3);
  throwAll(s, [T20, dart(1, 19), dart(1, 2)]);            // Ann: 40 left
  throwAll(s, V3);                                        // Bob 295
  const r = throwAll(s, [M, M, M]);
  assert.equal(r.next.p, 1); assert.equal(r.next.t, undefined);
});
test('missed chance: nothing for one player; no chance, no line', () => {
  assert.equal(throwAll(game(['Ann'], {start:40}), [M, M, M]).next.t, undefined);
  const s = game(['Ann', 'Bob'], {start:100});
  assert.equal(throwAll(s, [M, M, M]).next.t, undefined); // Bob could finish 100 but Ann had no one-dart chance
});

test('an old game without S.best replays and detects', () => {
  const s = game(['Ann', 'Bob']); assert.equal('best' in s, false);
  assert.doesNotThrow(() => throwAll(s, V100));
  assert.equal(api.replay(s).st[0].visits.length, 1);
});
