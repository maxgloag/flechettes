// Placeholder pack A: only proves the kit contract (confetti, shake, vignette). Replaced by the real direction.
// Sounds stay short (400 ms at most): no crowd, no heartbeat.
(() => {
const shake = [{transform:'none'}, {transform:'translate(5px,-4px) rotate(.8deg)'}, {transform:'translate(-4px,3px) rotate(-.6deg)'}, {transform:'none'}];
// Confetti from a point: canvas, gravity, fade-out over `life` ms; the loop rests once it is over
const confetti = (cx, from, n, life) => {
  const cols = [cx.pal(cx.who).c, cx.pal(cx.who).t, '#fff', '#ffd23f'];
  const ps = Array.from({length:n}, () => ({x:from.x, y:from.y, vx:(Math.random() - .5) * 900, vy:-250 - Math.random() * 750, c:cols[Math.random() * 4 | 0], r:3 + Math.random() * 4}));
  cx.canvas((g, t, dt) => { if (t > life) return false; g.globalAlpha = Math.max(0, 1 - t / life); for (const p of ps) { p.vy += 1500 * dt / 1000; p.x += p.vx * dt / 1000; p.y += p.vy * dt / 1000; g.fillStyle = p.c; g.fillRect(p.x, p.y, p.r * 2, p.r); } });
};
PACKS.a = {
  name: 'Témoin A',
  s180(cx) {
    confetti(cx, cx.toScreen(0, -105), cx.rm ? 0 : 110, 2600);
    cx.anim(cx.svg, shake, {duration:420}); cx.vibrate([40, 40, 90]);
    cx.snd.tone({f:520, to:1040, dur:260, type:'triangle', vol:.2, echo:.25});
    cx.snd.tone({at:120, f:784, to:1568, dur:300, type:'triangle', vol:.18, echo:.25});
    cx.snd.noise({dur:350, f:3500, to:400, vol:.18});
    cx.say('Cent quatre-vingts'); cx.done(2800);
  },
  lead(cx) {
    const row = cx.rows[cx.lead?.now ?? cx.who];
    cx.style(row, {position:'relative', zIndex:2, outline:'3px solid #fff'});
    cx.anim(row, [{transform:'scale(1)'}, {transform:'scale(1.04)', offset:.3}, {transform:'scale(1)'}], {duration:700, iterations:2});
    cx.snd.tone({f:300, to:900, dur:380, type:'sawtooth', vol:.1, echo:.2});
    cx.say(`${cx.names[cx.lead?.now ?? cx.who]} passe en tête`); cx.done(2000);
  },
  tense(cx) {
    // Visual only, and it lives until the next touch: no cx.done. One short tick at the start, one buzz.
    const v = cx.layer({css:'box-shadow:inset 0 0 90px 10px #000c'});
    cx.anim(v, [{opacity:.35}, {opacity:1, offset:.15}, {opacity:.35, offset:.45}, {opacity:.35}], {duration:1000, iterations:Infinity});
    cx.snd.tone({f:1800, dur:60, type:'square', vol:.08}); cx.vibrate(40);
  },
  win(cx) {
    confetti(cx, cx.toScreen(cx.last.x, cx.last.y), cx.rm ? 0 : 220, 4200);
    cx.anim(cx.svg, shake, {duration:500, iterations:2}); cx.vibrate([80, 50, 80, 50, 220]);
    cx.snd.tone({f:392, to:784, dur:300, type:'triangle', vol:.2, echo:.3});
    cx.snd.tone({at:160, f:523, to:1047, dur:360, type:'triangle', vol:.2, echo:.3});
    cx.snd.noise({at:100, dur:400, f:2500, to:6000, vol:.14});
    cx.say(`${cx.names[cx.who]} gagne la manche`); cx.done(4600);
  }
};
})();
