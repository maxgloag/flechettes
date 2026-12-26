// Style "Mélange": A (Cible) and C (Régie), one scene per moment. Which pack plays a scene is decided by mixPack() in index.html (pure, tested);
// this file only holds what neither pack has: the fused huge win. No scene code is copied: it runs C and A as they are.
(() => {
const CUT = 2560 - 8;   // C's impact is at 2560 ms (scenes-c.js, win); C stops a few ms before it, A's explosion takes over at its own time 0
const FLASH = 170;

// Huge win: C's slow flight until the impact, then A's explosion at force 3. One flash of the player's colour, full on the frame of the cut, hides the change of framing.
// A touch closes the whole scene (each half has its own full-screen layer and calls done(0) on itself; the parent follows). Reduced motion: A alone (no flight, no flash).
function win(cx) {
  if (cx.rm) { cx.child(PACKS.a.win, {pack: 'a'}, () => cx.done(0)); return; }
  const pal = cx.pal(cx.who), c = cx.child(PACKS.c.win, {pack: 'c'}, () => cx.done(0));
  cx.at(CUT, () => {
    // the flash and the backdrop are created in the same task as the swap: no frame can show the page or an empty canvas in between.
    // The backdrop (the stage colour, under A's layers) stands in for A's own dimming, which takes 470 ms to reach full: the page (scores, buttons) is never seen.
    const f = cx.layer({z: 40, css: `background:${pal.c}`}), bd = cx.layer({z: 19, css: 'background:#0c1016'});
    c.stop();
    cx.child(PACKS.a.win, {pack: 'a'}, () => cx.done(0));
    cx.at(CUT + 560, () => bd.remove());
    const a = cx.anim(f, [{opacity: 1}, {opacity: 1, offset: .25}, {opacity: 0}], {duration: FLASH, easing: 'ease-out'});   // full for the first 3 frames, then it fades
    if (a) a.onfinish = () => f.remove();
  });
}

PACKS.m = {name: 'Mélange', win};
})();
