// ---------------------------------------------------------------- PREVIEW ONLY, never merge into the game:
// the band already lives in a cave with a fire, food and materials, in summer, so that the new things can be seen at once.
{ const demo = setInterval(() => {
    if (!R || !R.band || !R.band.people) return; clearInterval(demo); setTimeout(() => {
      const b = R.band; let at = -1, bd = 1e9; for (let i = 0; i < R.N; i++) if (R.cave[i]) { const d = dist(R, i, b.camp); if (d < bd) { bd = d; at = i; } } if (at < 0) { at = b.camp; R.cave[at] = 1; }
      b.camp = at; b.fire.lit = true; b.daysHere = 150; reveal(R, b, at, 9); R.day += 100; for (const p of b.people) { p.age = Math.max(p.age, 6); p.v = null; p.x = at % R.S + .7; p.y = ((at / R.S) | 0) + .8; }
      for (const [k, n] of [['grass', 12], ['stick', 16], ['pebble', 8], ['hide', 3], ['flint', 3]]) { b.mats[k] = 3; addItem(b, k, n); }
      const C = PORTION_C * 24; b.food.berries = (b.food.berries || 0) + C; b.foodC += C; b.C += C; landTake(R, at, C); ui.staticV = (ui.staticV || 0) + 1; cam.z = 120; centerOn(at); setSpeed(1);
    }, 900); }, 300); }
