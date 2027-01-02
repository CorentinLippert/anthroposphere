// ---------------------------------------------------------------- wild birds and their feathers
// Every land has the birds of its climate, each kind on its own ground: ducks on the water, grouse in the open wood, ravens at its edge,
// cranes in the wet meadows, guineafowl in hot dry grass. A flock is real matter like the herds: it eats herbs, grows, can be hunted
// (R.birds: { kind, idx, land, C, n0 }). Hunters who throw or shoot far now and then bring one home. Where birds rest by the water they
// lose feathers (the spot "roost" in data/sources.json), for whoever passes. Randomness uses hash2, never R.rnd.
const BIRD_C = .0004, BIRD_FEATHERS = 6; // carbon in one bird, feathers worth keeping on it
const BIRDS = { // clim: mean temperature from, to, and wetness from, to; at: the ground they like; n: how many together; size: height on the map; shy: how near people may come (tiles)
  duck:       { name: 'ducks', clim: [-8, 24, .2, 9], n: 5, size: .66, shy: 1.1, water: 1, at: (R, i) => R.type[i] === 2 },
  grouse:     { name: 'grouse', clim: [-30, 13, .2, 9], n: 4, size: .66, shy: .8, at: (R, i) => R.type[i] === 0 && R.bioC[i] > 1 && R.bioC[i] < 14 },
  raven:      { name: 'ravens', clim: [-30, 14, 0, 9], n: 3, size: .68, shy: .7, at: (R, i) => R.type[i] === 0 && R.bioC[i] < 9 },
  crane:      { name: 'cranes', clim: [-4, 26, .35, 9], n: 3, size: 1.02, shy: 1.7, at: (R, i) => R.type[i] === 0 && R.bioC[i] < 5 && (!!(R.marsh && R.marsh[i]) || nbrs8(R, i).some(j => R.type[j] === 2)) },
  guineafowl: { name: 'guineafowl', clim: [16, 60, 0, 1.1], n: 6, size: .66, shy: .8, at: (R, i) => R.type[i] === 0 && R.bioC[i] < 9 && R.herbC[i] > .01 },
};
const birdsIn = f => Math.floor(f.C / BIRD_C + .3); // how many there are in a flock
const birdLand = (R, i) => R.type[i] === 0 ? i : nbrs8(R, i).find(j => R.type[j] === 0); // where they feed and what they leave behind
const birdOk = (R, K, i) => K.at(R, i) && birdLand(R, i) != null && !(R.tall && cliffAt(R, i) > .5);
// a new land, or one saved before there were birds: they come out of what lies rotting on the ground there, so nothing is made from nothing
function birdsInit(R) {
  R.birds = []; const cl = R.climate || { baseT: R.T, wet: 1 }; let salt = 0;
  for (const k in BIRDS) { const K = BIRDS[k], [t0, t1, w0, w1] = K.clim; salt++; if (cl.baseT < t0 || cl.baseT > t1 || cl.wet < w0 || cl.wet > w1) continue;
    const L = []; for (let i = 0; i < R.N; i++) if (birdOk(R, K, i)) L.push([hash2(i, 760 + salt, R.seed), i]); L.sort((a, b) => a[0] - b[0]);
    const mine = []; for (const [, i] of L) { if (mine.length >= 6) break; if (mine.some(f => dist(R, f.idx, i) < 9)) continue; const land = birdLand(R, i), n = K.n + Math.floor(hash2(i, 771, R.seed) * 3) - 1, c = Math.min(n * BIRD_C, R.litC[land] * .5); if (c < BIRD_C * 2) continue;
      R.litC[land] -= c; const f = { kind: k, idx: i, land, C: c, n0: n }; mine.push(f); R.birds.push(f); } }
  if (R.srcs && !R.srcs.some(s => s.k === 'roost')) srcLay(R, 'roost', 190); // resting places, in games begun before there were any
}
function birdsStep(R) {
  if (!R.birds) birdsInit(R);
  R.birds.forEach((f, n) => { const K = BIRDS[f.kind], i = f.land, top = f.n0 * BIRD_C;
    const e = Math.min(R.herbC[i] * .05, f.C * .03), dN = R.herbC[i] > 0 ? R.herbN[i] * e / R.herbC[i] : 0; R.herbC[i] -= e; R.herbN[i] -= dN; R.minN[i] += dN; // droppings give the nitrogen back
    const grow = Math.max(0, e * .1 * (1 - f.C / (2 * top))); f.C += grow; R.co2[airOf(R, i)] += e - grow; const m = f.C * .0005 * (f.C / top); f.C -= m; R.litC[i] += m;
    if (hash2(R.day, n, R.seed + 781) > .03) return; // now and then the whole flock flies on
    const S = R.S, x = f.idx % S, y = (f.idx / S) | 0; for (let t = 0; t < 14; t++) { const nx = x + Math.floor((hash2(R.day, t, n + 782) - .5) * 13), ny = y + Math.floor((hash2(R.day, t, n + 783) - .5) * 13); if (nx < 1 || ny < 1 || nx >= S - 1 || ny >= S - 1) continue; const j = ny * S + nx;
      if (j === f.idx || !birdOk(R, K, j) || R.birds.some(q => q !== f && dist(R, q.idx, j) < 3) || R.band && dist(R, j, R.band.camp) < 3) continue; f.idx = j; f.land = birdLand(R, j); break; } });
}
const birdsC = R => (R.birds || []).reduce((a, f) => a + f.C, 0);
// hunters who can reach far take one now and then, beside the big game. reach: how far and hard their weapons go, 0..100
function birdHunt(R, b, hunters, reach) {
  for (const p of hunters) { if (!p) continue; /* more hunters are counted than are free today */ const A = workArea(b, p), from = A ? A.c : b.camp; let f = null, fd = 13; for (const q of R.birds || []) { const d = dist(R, q.idx, from); if (d < fd && birdsIn(q) > 2) { fd = d; f = q; } } if (!f) continue;
    if (hash2(R.day, p.id, R.seed + 791) >= (.004 + reach / 100 * .06) * (fd < 6 ? 1 : .6) * workerSkill(p, 'hunt')) continue;
    const c = Math.min(f.C, BIRD_C), n = Math.min(BIRD_FEATHERS, Math.floor(c / 2 / RAW.feather.C)); f.C -= c; addItem(b, 'feather', n); const left = c - n * RAW.feather.C, meat = left * .8; addFood(b, 'meat', meat); R.litC[f.land] += left - meat;
    haulAdd(R, b, 'hunt', 'food:meat', meat); haulAdd(R, b, 'hunt', 'feather', n); b.stats.birds = (b.stats.birds || 0) + 1; if (b.stats.birds === 1) msg(R, 'The hunters brought back a bird: a little meat, and a handful of feathers.', 'good'); noticeSample(R, b, 'feather', nameOf(R, p)); }
}
