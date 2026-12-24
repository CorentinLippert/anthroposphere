// ---------------------------------------------------------------- PREVIEW ONLY, never merge into the game:
// one people is already known and friendly, there are things at camp to give and swap, and strangers of another people are about to walk up to the camp.
{ const demo = setInterval(() => {
    if (!R || !R.band || !R.band.people) return; clearInterval(demo); setTimeout(() => {
      const b = R.band; tribesInit(R); R.folk = []; tribeArrive(R, 'open'); tribeArrive(R, 'shy'); const F = R.others.filter(o => o.kind === 'folk'), a = F[0], c = F[1] || F[0]; b.fire.lit = true;
      for (const [k, n] of [['flint', 6], ['hide', 4], ['stick', 14], ['bone', 4], ['pole', 3], ['resin', 3], ['pebble', 6]]) { if (!matState(b, k)) b.mats[k] = 1; addItem(b, k, n); }
      const C = PORTION_C * 30; b.food.nuts = (b.food.nuts || 0) + C; b.foodC += C; b.C += C; landTake(R, b.camp, C);
      Object.assign(a, { met: 1, found: 1, rel: .42, words: .45, seenWays: a.ways.slice() }); tribeLog(R, a, 'The first meeting.'); tribeLog(R, a, 'An evening together at your fire.'); reveal(R, b, a.camp, 6);
      for (const p of b.people) p.age = Math.max(p.age, 16); const G = guestSend(R, b, c, 'greet'); if (G) G.k = Math.max(0, G.path.length - 6); setSpeed(1); openTribe(a);
    }, 900); }, 300); }
