// Placeholder pack B: only proves the kit contract (flash and push-in, spotlight, a canvas that rests). Replaced by the real direction.
// Sounds stay short (400 ms at most): no crowd, no heartbeat.
(() => {
// Radial flash centred on a screen point, fading out
const flash = (cx, at, ms, rgb = '255,255,255') => {
  const l = cx.layer({css:`background:radial-gradient(circle at ${at.x}px ${at.y}px,rgba(${rgb},.85),rgba(${rgb},0) 55%)`});
  cx.anim(l, [{opacity:1}, {opacity:0}], {duration:ms, easing:'ease-out', fill:'forwards'});
};
// Sector marked as the target by the game ("aim"): its centre on screen
const target = cx => {
  const r = cx.svg.querySelector('.aim')?.getBoundingClientRect();
  return r ? {x:r.x + r.width / 2, y:r.y + r.height / 2} : {x:cx.W / 2, y:cx.H * .4};
};
PACKS.b = {
  name: 'Témoin B',
  s180(cx) {
    const p = cx.toScreen(0, -105), box = cx.svg.parentElement, r = box.getBoundingClientRect();
    flash(cx, p, 900); cx.vibrate([30, 30, 70]);
    cx.style(box, {transformOrigin:`${p.x - r.x}px ${p.y - r.y}px`});
    cx.anim(box, [{transform:'scale(1)'}, {transform:'scale(1.12)', offset:.2}, {transform:'scale(1)'}], {duration:1400, easing:'ease-out'});
    cx.snd.noise({dur:380, type:'bandpass', f:200, to:5000, q:2, vol:.3, echo:.2});
    cx.snd.tone({at:300, f:880, to:1760, dur:260, type:'sine', vol:.2, echo:.3});
    cx.say('Cent quatre-vingts'); cx.done(2600);
  },
  lead(cx) {
    const i = cx.lead?.now ?? cx.who, row = cx.rows[i];
    flash(cx, {x:cx.W / 2, y:row.getBoundingClientRect().y + 20}, 800);
    cx.style(row, {boxShadow:`0 0 0 4px ${cx.pal(i).t}`});
    cx.anim(row, [{transform:'translateX(-30px)', opacity:.4}, {transform:'none', opacity:1}], {duration:400, easing:'cubic-bezier(.2,.9,.3,1.2)'});
    cx.snd.noise({dur:350, f:400, to:3000, q:3, vol:.25});
    cx.snd.tone({at:250, f:660, dur:150, type:'square', vol:.08, echo:.2});
    cx.say(`${cx.names[i]} passe en tête`); cx.done(1800);
  },
  tense(cx) {
    const t = target(cx);
    const l = cx.layer({css:`background:radial-gradient(circle at ${t.x}px ${t.y}px,transparent 0,transparent ${cx.unit * 22}px,#000b ${cx.unit * 60}px)`});
    cx.anim(l, [{opacity:.55}, {opacity:1}], {duration:1000, direction:'alternate', iterations:Infinity, easing:'ease-in-out'});
    // One ring every 4 s; between rings the canvas loop rests (draw returns false) and wake() restarts it
    let from = 0;
    const ring = cx.canvas((g, tm) => {
      const k = Math.max(0, tm - from) / 900; if (k >= 1) return false;
      g.strokeStyle = '#fff'; g.globalAlpha = 1 - k; g.lineWidth = 3; g.beginPath(); g.arc(t.x, t.y, cx.unit * (18 + 40 * k), 0, 6.2832); g.stroke();
    });
    const pulse = i => { from = i * 4000; ring.wake(); cx.at((i + 1) * 4000, () => pulse(i + 1)); };
    pulse(0); cx.snd.noise({dur:120, type:'highpass', f:3000, vol:.1});
  },
  win(cx) {
    const p = cx.toScreen(cx.last.x, cx.last.y);
    flash(cx, p, 1400, '255,220,120'); cx.vibrate([60, 40, 60, 40, 200]);
    cx.anim(cx.svg, [{transform:'rotate(0)'}, {transform:'rotate(6deg) scale(1.06)', offset:.35}, {transform:'rotate(0)'}], {duration:1800, easing:'ease-in-out'});
    cx.snd.noise({dur:400, f:150, to:6000, q:1.5, vol:.3, echo:.3});
    cx.snd.tone({at:250, f:523, to:784, dur:400, type:'sawtooth', vol:.07, echo:.3});
    cx.say(`${cx.names[cx.who]} gagne la manche`); cx.done(5200);
  }
};
})();
