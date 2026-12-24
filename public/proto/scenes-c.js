// Placeholder pack C: only proves the kit contract (rings and sparks from the dart, dimmed rows). Replaced by the real direction.
// Sounds stay short (400 ms at most): no crowd, no heartbeat.
(() => {
// Expanding rings from a screen point, drawn on a canvas; `sparks` short lines flying out; the loop rests when it is over
const rings = (cx, p, life, sparks = 0) => {
  const col = cx.pal(cx.who).t, sp = Array.from({length:sparks}, () => ({a:Math.random() * 6.2832, v:300 + Math.random() * 700, l:10 + Math.random() * 18}));
  cx.canvas((g, t) => {
    if (t > life + 320) return false;
    g.strokeStyle = col; g.lineWidth = 4;
    for (let i = 0; i < 3; i++) { const k = Math.max(0, t - i * 160) / life; if (k > 0 && k < 1) { g.globalAlpha = 1 - k; g.beginPath(); g.arc(p.x, p.y, 20 + k * cx.unit * 200, 0, 6.2832); g.stroke(); } }
    g.globalAlpha = Math.max(0, 1 - t / life); g.lineWidth = 2.5;
    for (const s of sp) { const d = s.v * t / 1000; g.beginPath(); g.moveTo(p.x + Math.cos(s.a) * d, p.y + Math.sin(s.a) * d); g.lineTo(p.x + Math.cos(s.a) * (d + s.l), p.y + Math.sin(s.a) * (d + s.l)); g.stroke(); }
  });
};
// Everything but the player's row steps back for a while
const dim = (cx, who) => cx.rows.forEach((r, i) => i !== who && cx.style(r, {opacity:.35, filter:'grayscale(1)'}));
PACKS.c = {
  name: 'Témoin C',
  s180(cx) {
    rings(cx, cx.toScreen(cx.last.x, cx.last.y), 1600, cx.rm ? 0 : 36); dim(cx, cx.who); cx.vibrate([30, 30, 30, 30, 80]);
    cx.darts.forEach((d, i) => cx.anim(d.el, [{transform:`translate(${d.x}px,${d.y}px) scale(1)`}, {transform:`translate(${d.x}px,${d.y}px) scale(1.35)`, offset:.4}, {transform:`translate(${d.x}px,${d.y}px) scale(1)`}], {duration:700, delay:i * 120}));
    [0, 7, 12].forEach((s, i) => cx.snd.tone({at:i * 90, f:440 * 2 ** (s / 12), dur:180, type:'square', vol:.07, echo:.2}));
    cx.snd.noise({dur:300, f:5000, to:800, type:'highpass', vol:.15});
    cx.say('Cent quatre-vingts'); cx.done(2400);
  },
  lead(cx) {
    const i = cx.lead?.now ?? cx.who, r = cx.rows[i].getBoundingClientRect();
    rings(cx, {x:r.x + r.width / 2, y:r.y + r.height / 2}, 1200); dim(cx, i);
    cx.snd.tone({f:220, to:660, dur:400, type:'sawtooth', vol:.08, echo:.2}); cx.snd.noise({at:350, dur:150, f:2000, q:2, vol:.12});
    cx.say(`${cx.names[i]} passe en tête`); cx.done(1700);
  },
  tense(cx) {
    // Visual only: a ring pulsing around the target sector until the next touch (no cx.done)
    const a = cx.svg.querySelector('.aim'); if (!a) return;
    const b = a.getBBox(), c = cx.svgEl('circle', {cx:b.x + b.width / 2, cy:b.y + b.height / 2, r:34, fill:'none', stroke:'#fff', 'stroke-width':3, 'pointer-events':'none'});
    c.style.cssText = 'transform-box:fill-box;transform-origin:center';
    cx.add(cx.hits, c);
    cx.anim(c, [{transform:'scale(.7)', opacity:1}, {transform:'scale(1.5)', opacity:0}], {duration:1000, iterations:Infinity});
    cx.snd.tone({f:1200, to:900, dur:80, type:'square', vol:.06});
  },
  win(cx) {
    rings(cx, cx.toScreen(cx.last.x, cx.last.y), 3000, cx.rm ? 0 : 80); dim(cx, cx.who); cx.vibrate([60, 40, 60, 40, 200]);
    [0, 4, 7].forEach((s, i) => cx.snd.tone({at:i * 120, f:392 * 2 ** (s / 12), dur:300, type:'square', vol:.07, echo:.3}));
    cx.snd.noise({at:100, dur:400, f:1500, to:6000, vol:.12});
    cx.say(`${cx.names[cx.who]} gagne la manche`); cx.done(4800);
  }
};
})();
