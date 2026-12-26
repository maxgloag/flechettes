// Kit of the animated scenes of the app (the style "Mélange"). Packs: cible.js (PACKS.a), regie.js (PACKS.c), melange.js (PACKS.m):
//   PACKS.a = {name, win, double, triple, expr}, PACKS.c = {name, s180, tense, win, lead, double, triple, expr}; each scene is (cx) => void, and cx.stop() cancels everything it made.
//   PACKS.m only has the fused win; the page picks A or C for each moment (mixPack in index.html: the 180, match point and lead scenes only exist in C).
// The page loads these files with `defer` and reads window.Kit / window.PACKS when it plays a scene, never at load: if they are missing, the page plays its plain bands.
// All times are in ms. Scene time 0 = the moment the dart lands. Nothing here touches the game state.
//
// SCENE CONTRACT. Every scene gets the common cx below; the extra fields depend on the scene.
//   key, pack         scene key ('s180'...), letter of the pack that plays it ('a' | 'c' | 'm' (the fused win))
//   names, who, pal(i) player names, index of the player concerned, pal(i) = {c solid, i ink on it, t tint}
//   toScreen(x, y)    board units (1 = 1 mm, centre 0,0, y down) to screen px;   unit = px per board unit;   svg, hits, rows, darts, scores, sum, rm (reduced motion)
//   W, H, layer, summit, canvas, anim, at, wait, style, cls, add, svgEl, text, on, done, stop, snd, vibrate: see below
//   strike(times, level, {at, gap})   (not `hits`: cx.hits is the board's group of darts) the shared sound + vibration of a double (2) or triple (3): `times` short rising notes, one per strike, louder and longer with
//                     level 1..4; never longer than 400 ms a note. `at` = scene time of the first strike, `gap` = ms between strikes (default Kit.GAP[level]).
//                     Returns the strike times [at, at + gap, ...]: draw the strikes on that clock so all directions sound the same.
//   len               (double, triple, expr) the length of the scene in ms, from Kit.len(key, level, hasLine): without a line 900, 1300, 2000, 2800 by force; with a line 2000, 2300, 2800, 3400; an expression 3000.
//                     The strikes keep their clock, only the hold grows: a text complete stays readable 1.5 s at least. The scene calls cx.done(cx.len); the page schedules "À Léa" and the match-point scene after the same length.
//   child(fn, over, onDone)   runs a scene inside this one with the same init (over = fields to change), stopped with its parent; onDone runs when the child ends by itself (see PACKS.m.win in melange.js)
// 'double' and 'triple' (the bull plays 'double'), 'expr', all short, never blocking (pointer-events:none, the next dart stops them):
//   m, n              segment touched (m 1 single, 2 double, 3 triple; n 1..20 or 25; the bull is m 2, n 25)
//   x, y              board units: where the dart landed, or the centre of the segment when the dart was noted on the pad
//   total             the successive numbers of the strikes: [20, 40] double, [20, 40, 60] triple, [25, 50] bull (absent in 'expr')
//   force {level, why}   level 1..4 (see index.html: force()); why = the strongest reason, short and true ("2e triple", "pour la manche"); '' in 'expr'
//   name, sub         name of a named segment ("Double top", "Madhouse", "Bullseye", "The Devil", "Basement") and its gloss, else ''; sub is also the gloss of expr
//   line              THE one line of text of a double or triple, decided by the page: the expression, else the name, else `why` (force 4 only), else ''. Draw this, nothing else
//   expr              {id, name, sub, level} when the visit completes an expression of the game ("Shanghai", "Hat trick", "Champagne breakfast", "Ton 40"...), else absent.
//                     For Shanghai, hat trick and three in a bed ending on a double, triple or bull, the double/triple scene plays at force 4 with line = the expression;
//                     a Shanghai ending on a single plays 'expr' at level 4. In 'expr': name big, sub below, level = how much it deserves (1..4)
//   variant           0 | 1, alternated per direction and scene (never twice in a row): sense of arrival, angle, exit gesture. Used at forces 1 and 2, always 0 above
// 's180': sub = 'Maximum' (write it under the number).
// 'win': force {level 1..3, line}, level 1 simple, 2 fine (finish of 60+, or an opponent was one dart from the finish), 3 huge (finish of 100+, or 150 points down at some point);
//        line = a true line under "gagne la manche" ("finition de 84", "il restait 12 à Léa"); call = 'Game shot' | 'Big fish' (a 170 finish), above "gagne la manche".
// The scene only draws: the page announces (aria-live) and replaces the plain bands.
(() => {
const NS = 'http://www.w3.org/2000/svg';
const PACKS = window.PACKS = {};
const Kit = window.Kit = {
  on: () => true,   // the page replaces it: false when "Son" is off
  ac() { try { return AC ??= new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
};
let AC = null, WHITE = null, IR = null;
// Length of a double, triple or expr scene (the one source: the scenes and the page read it): owner's choice 2026-12-26, texts must be readable
Kit.len = (key, level, hasLine) => key === 'expr' ? 3000 : (hasLine ? [2000, 2300, 2800, 3400] : [900, 1300, 2000, 2800])[Math.min(4, Math.max(1, Math.round(level) || 1)) - 1];
Kit.GAP = {1:110, 2:150, 3:210, 4:280};   // ms between two strikes of a double or triple, by level
const MAX = 400;   // owner's rule: sounds are short (impact, click, whoosh): tone and noise never last more than 400 ms, no beds, no crowd, no heartbeat
const rnd = (a, b) => a + Math.random() * (b - a);
const guard = fn => { try { return fn(); } catch (e) { console.error(e); } };

// iOS and Chrome only start audio from a gesture: every touch resumes the context (and plays one silent sample)
const unlock = () => {
  const a = Kit.ac(); if (!a) return;
  if (a.state !== 'running') a.resume?.();
  try { const s = a.createBufferSource(); s.buffer = a.createBuffer(1, 1, 22050); s.connect(a.destination); s.start(0); } catch {}
};
['pointerdown', 'touchend', 'click', 'keydown'].forEach(e => addEventListener(e, unlock, {capture: true, passive: true}));

// Shared sample buffers, built once
function buffers(a) {
  if (WHITE && WHITE.sampleRate === a.sampleRate) return;
  const n = a.sampleRate * 2;
  WHITE = a.createBuffer(1, n, a.sampleRate);
  const w = WHITE.getChannelData(0);
  for (let i = 0; i < n; i++) w[i] = Math.random() * 2 - 1;
  // Generated reverb tail: decaying stereo noise, 1 s
  const m = Math.round(a.sampleRate); IR = a.createBuffer(2, m, a.sampleRate);
  for (let c = 0; c < 2; c++) { const d = IR.getChannelData(c); for (let i = 0; i < m; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / m) ** 2.6; }
}

// One audio chain per scene: sources -> dry (+ echo send) -> out -> compressor -> speakers. Fading `out` cuts everything at once.
function chain(a) {
  buffers(a);
  const out = a.createGain(), comp = a.createDynamicsCompressor(), dry = a.createGain(), send = a.createGain();
  const dly = a.createDelay(.6), fb = a.createGain(), lp = a.createBiquadFilter(), conv = a.createConvolver(), wet = a.createGain();
  out.gain.value = 2.4; comp.threshold.value = -18; comp.knee.value = 20; comp.ratio.value = 6; comp.attack.value = .004; comp.release.value = .24;
  dly.delayTime.value = .15; fb.gain.value = .3; lp.type = 'lowpass'; lp.frequency.value = 3000; wet.gain.value = .6; conv.buffer = IR;
  dry.connect(out); send.connect(dly); dly.connect(lp); lp.connect(fb); fb.connect(dly); lp.connect(wet); send.connect(conv); conv.connect(wet); wet.connect(out);
  out.connect(comp); comp.connect(a.destination);
  return {out, comp, dry, send};
}
// pan + dry + echo send for a node
function route(a, c, node, o) {
  let n = node;
  if (o.pan && a.createStereoPanner) { const p = a.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, o.pan)); n.connect(p); n = p; }
  n.connect(c.dry);
  if (o.echo) { const s = a.createGain(); s.gain.value = o.echo; n.connect(s); s.connect(c.send); }
}
// attack ramp, optional hold, exponential decay to silence at t + dur
function env(g, t, dur, vol, attack = 4, decay) {
  const A = Math.min(attack, dur) / 1000, D = dur / 1000, dec = Math.min(D - A, decay != null ? decay / 1000 : D);
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + A);
  if (D - dec > A) g.gain.setValueAtTime(vol, t + D - dec);
  g.gain.exponentialRampToValueAtTime(.0001, t + D);
}

function makeSnd(cx) {
  const a = Kit.ac(), base = a ? a.currentTime + .04 : 0; let c = null, spoke = false; const srcs = [];
  const live = () => !!(cx.live && a && Kit.on() && (c ??= chain(a)));
  const T = ms => base + ms / 1000;
  const keep = s => { srcs.push(s); return s; };
  const noiseSrc = (buf, t, d) => { const s = a.createBufferSource(); s.buffer = buf; s.loop = true; s.start(t, rnd(0, 1.5)); s.stop(t + d + .05); return keep(s); };
  const snd = {
    tone(o) {
      if (!live()) return;
      const {at = 0, f = 440, to, type = 'sine', vol = .25, attack = 4, decay, detune} = o, dur = Math.min(o.dur ?? 200, MAX), t = T(at);
      const os = a.createOscillator(), g = a.createGain();
      os.type = type; os.frequency.setValueAtTime(f, t); if (to) os.frequency.exponentialRampToValueAtTime(to, t + dur / 1000);
      if (detune) os.detune.value = detune;
      env(g, t, dur, vol, attack, decay); os.connect(g); route(a, c, g, o); os.start(t); os.stop(t + dur / 1000 + .03); keep(os);
    },
    noise(o) {
      if (!live()) return;
      const {at = 0, vol = .3, type = 'bandpass', f = 1000, to, q = 1, attack = 4, decay} = o, dur = Math.min(o.dur ?? 300, MAX), t = T(at);
      const flt = a.createBiquadFilter(), g = a.createGain();
      flt.type = type; flt.Q.value = q; flt.frequency.setValueAtTime(f, t); if (to) flt.frequency.exponentialRampToValueAtTime(to, t + dur / 1000);
      env(g, t, dur, vol, attack, decay); noiseSrc(WHITE, t, dur / 1000).connect(flt); flt.connect(g); route(a, c, g, o);
    },
    voice(text, o = {}) {
      if (!cx.live || !Kit.on() || !window.speechSynthesis) return;
      cx.at(o.at ?? 0, () => {
        const u = new SpeechSynthesisUtterance(text), v = speechSynthesis.getVoices().find(x => /^fr/i.test(x.lang));
        u.lang = 'fr-FR'; if (v) u.voice = v; u.rate = o.rate ?? 1; u.pitch = o.pitch ?? 1; spoke = true; speechSynthesis.speak(u);
      });
    },
    // 30 ms fade, then everything is disconnected and stopped
    cut() {
      if (spoke) try { speechSynthesis.cancel(); } catch {}
      if (!c) return;
      const {out, comp} = c, t = a.currentTime; c = null;
      out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(out.gain.value, t); out.gain.linearRampToValueAtTime(0, t + .03);
      setTimeout(() => { srcs.forEach(s => { try { s.stop(); } catch {} }); try { out.disconnect(); comp.disconnect(); } catch {} }, 80);
    }
  };
  return snd;
}

// Runs one scene. init comes from the page (see sceneInit); onDone runs after cx.done(ms) has cleaned up, never after stop().
const run = Kit.run = (fn, init, onDone) => {
  const undo = [], timers = new Set(), t0 = performance.now(), saved = new Map(), texts = new Map();
  let live = true, doneId = 0, buzz = false;
  const cx = {
    ...init,
    get live() { return live; },
    get W() { return document.documentElement.clientWidth; }, get H() { return document.documentElement.clientHeight; },
    stop() {
      if (!live) return; live = false; clearTimeout(doneId);
      timers.forEach(clearTimeout); timers.clear(); cx.snd.cut();
      while (undo.length) guard(undo.pop());
    },
    layer(o = {}) {
      const el = document.createElement('div');
      el.style.cssText = `position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:${o.z ?? 20};${o.css ?? ''}`;
      if (o.cls) el.className = o.cls; if (o.html) el.innerHTML = o.html;   // html: escape player names
      el.setAttribute('aria-hidden', 'true'); document.body.appendChild(el); undo.push(() => el.remove()); return el;
    },
    // Full-screen layer for the two peaks (180, win): it hides the board, so one touch closes the scene and counts no dart.
    // Listens to click, not pointerdown: closing earlier would let the same touch fall through to the board.
    summit(o = {}) {
      const el = cx.layer(o); el.style.pointerEvents = 'auto'; el.style.touchAction = 'manipulation';
      el.addEventListener('click', e => { e.stopPropagation(); cx.done(0); }); return el;
    },
    // Replaces the text of an element of the page, put back when the scene ends
    text(el, s) {
      if (!live || !el) return;
      if (!texts.has(el)) { const old = el.textContent; texts.set(el, old); undo.push(() => { el.textContent = old; }); }
      el.textContent = s;
    },
    // Full-screen 2D canvas, cleared each frame unless {clear:false}; draw(g, t, dt) with t in ms since scene start, CSS px.
    // draw returning false puts the loop to rest (no more frames, the last one stays on screen: draw nothing to leave it blank);
    // wake() restarts it. A scene waiting a minute for the player should rest between effects.
    canvas(draw, o = {}) {
      const el = document.createElement('canvas'), g = el.getContext('2d'); let on = true, run = false, id = 0, prev = performance.now(), k = 0;
      el.style.cssText = `position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:${o.z ?? 20}`; el.setAttribute('aria-hidden', 'true');
      document.body.appendChild(el);
      const end = () => { on = run = false; cancelAnimationFrame(id); el.remove(); };
      const frame = now => {
        run = false; if (!on) return;
        const w = el.clientWidth, h = el.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2);
        if (k !== dpr || el.width !== Math.round(w * dpr)) { k = dpr; el.width = Math.round(w * dpr); el.height = Math.round(h * dpr); }
        g.setTransform(k, 0, 0, k, 0, 0); if (o.clear !== false) g.clearRect(0, 0, w, h);
        const dt = Math.min(50, now - prev); prev = now;
        try { if (draw(g, Math.max(0, now - t0), dt) !== false) wake(); } catch (e) { console.error(e); end(); }
      };
      const wake = () => { if (!on || run) return; run = true; prev = performance.now(); id = requestAnimationFrame(frame); };
      wake(); undo.push(end); return {el, end, wake};
    },
    // Haptics: only with a visible tab, never with reduced motion, cancelled by stop; nothing where the browser has no vibrate (iOS Safari)
    vibrate(pattern) {
      if (!live || cx.rm || document.hidden || !navigator.vibrate) return false;
      const ok = navigator.vibrate(pattern); if (ok && !buzz) { buzz = true; undo.push(() => navigator.vibrate(0)); } return ok;
    },
    // Shared hit sound and buzz of the double and triple scenes (see the contract above). Level 1..4: louder, longer, a higher key; the first strike has a low thump.
    strike(times, level = 1, o = {}) {
      const L = Math.min(4, Math.max(1, Math.round(level) || 1)), gap = o.gap ?? Kit.GAP[L], at = o.at ?? 0, ts = Array.from({length: times}, (_, k) => at + k * gap);
      const base = [330, 392, 466, 554][L - 1], ratio = times < 3 ? [1, 1.5] : [1, 1.26, 1.5];
      ts.forEach((t, k) => {
        cx.snd.tone({at: t, f: base * ratio[Math.min(k, ratio.length - 1)], type: 'triangle', vol: .09 + .04 * L, dur: 90 + 40 * L, decay: 90 + 40 * L});
        cx.snd.noise({at: t, f: 2400, q: 1.2, vol: .05 + .025 * L, dur: 28});
        if (!k) cx.snd.tone({at: t, f: 150, to: 55, vol: .16 + .07 * L, dur: 120});
      });
      const v = [14, 18, 24, 32][L - 1], pattern = ts.flatMap((_, k) => k ? [gap - v, v] : [v]);
      at > 0 ? cx.at(at, () => cx.vibrate(pattern)) : cx.vibrate(pattern);
      return ts;
    },
    // A scene inside this one (same init, `over` changes fields). Stopped with its parent; bypasses Kit.run, so only the parent counts as a scene for the page and the recorder.
    child(fn, over, onDone) {
      if (!live) return null;
      const h = run(fn, {...init, ...over}, onDone); undo.push(h.stop); return h;
    },
    anim(el, kf, o) { if (!live || !el) return null; const a = el.animate(kf, o); undo.push(() => a.cancel()); return a; },
    // Event listener removed with the scene (a resting canvas listens to scroll / resize to redraw once)
    on(target, type, fn, o) { if (!live) return; target.addEventListener(type, fn, o); undo.push(() => target.removeEventListener(type, fn, o)); },
    at(ms, fn) {
      if (!live) return 0;
      const id = setTimeout(() => { timers.delete(id); if (live) guard(fn); }, Math.max(0, ms - (performance.now() - t0)));
      timers.add(id); return id;
    },
    // Promise resolved `ms` from now; never resolved once the scene is stopped, so async scenes just freeze
    wait(ms) { return new Promise(r => cx.at(performance.now() - t0 + ms, r)); },
    style(el, props) {
      if (!live || !el) return;
      if (!saved.has(el)) { const s = el.getAttribute('style'); saved.set(el, s); undo.push(() => s == null ? el.removeAttribute('style') : el.setAttribute('style', s)); }
      for (const [p, v] of Object.entries(props)) p.includes('-') ? el.style.setProperty(p, v) : (el.style[p] = v);
    },
    cls(el, name) {
      if (!live || !el) return;
      const ns = name.split(/\s+/).filter(n => n && !el.classList.contains(n)); el.classList.add(...ns); undo.push(() => el.classList.remove(...ns));
    },
    add(parent, node) { if (!live) return node; parent.appendChild(node); undo.push(() => node.remove()); return node; },
    svgEl(name, attrs = {}) { const e = document.createElementNS(NS, name); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; },
    done(ms = 0) {
      if (!live) return; clearTimeout(doneId);
      doneId = setTimeout(() => { cx.stop(); onDone?.(); }, Math.max(0, ms - (performance.now() - t0)));
    }
  };
  cx.darts ??= []; cx.last = cx.darts[cx.darts.length - 1];
  cx.snd = makeSnd(cx);
  const fail = e => { console.error(e); cx.stop(); onDone?.(); };
  try { const r = fn(cx); r?.catch?.(e => live && fail(e)); } catch (e) { fail(e); }
  return {stop: cx.stop, mute: cx.snd.cut};
};
})();
