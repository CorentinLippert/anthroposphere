// ---------------------------------------------------------------- sources: where each thing that can be taken really is
// Every material, find and wild food comes from a real spot on the map (a gravel bar, a reed bed, an ochre scar,
// a berry patch). Each spot has a stock that people use up and that comes back at its own pace.
// The kinds live in data/sources.json (SRC_KINDS, shared with Godot). The carbon still comes out of the tile's
// own stores (takeFromWorld), so the ledger stays balanced: the stock only says how much is left to take here.
// Food spots use R.picked as their stock, so the "Food left for foragers" overlay still tells the truth.
const SRC_WHERE = { // what ground each kind of spot needs
  open: (R, i, t) => t.includes('open') && R.bioC[i] < 8,
  greens: (R, i, t) => t.includes('open') && (t.includes('wet') || R.herbC[i] > .5),
  edge: (R, i) => R.bioC[i] > 3 && R.bioC[i] < 18,
  forest: (R, i, t) => t.includes('forest'),
  oldforest: (R, i) => R.bioC[i] > 20,
  oldwood: (R, i) => R.bioC[i] > Math.min(16, oldWoodC(R)), // dead branches and fallen trunks lie under the oldest woods, not in young scrub
  waterside: (R, i) => (R.marsh && R.marsh[i]) || nbrs8(R, i).some(j => R.type[j] === 2),
  shore: (R, i) => { if (R.bioC[i] > 2.5 || [1, R.S, R.S + 1].some(d => R.bioC[i + d] > 9)) return false; const n = nbrs8(R, i).filter(j => R.type[j] === 2).length; return n > 0 && n < 4; }, // open ground beside a river or a lake, not in it
  conifer: (R, i, t) => t.includes('conifer'),
  bank: (R, i, t) => t.includes('wet'),
  river: (R, i) => nbrs8(R, i).some(j => R.type[j] === 2),
  // round cobbles lie only where running water rolled them: bars on the river's bends, brook beds on a slope, a shingle beach
  gravel: (R, i) => { const S = R.S, x = i % S, y = (i / S) | 0; let riv = 0, sea = 0; for (const j of nbrs8(R, i)) { if (R.type[j] === 2 && !(R.lake && R.lake[j])) riv++; if (R.type[j] === 1) sea++; }
    if (riv) return riv >= 3 || hash2(x, y, R.seed + 5) < .35; // the inside of a bend, where the river slows
    if (R.acc[i] >= CFG.BROOK_ACC) { const d = R.down[i]; return d >= 0 && R.elev[i] - R.elev[d] > .012; } // a fast brook
    return sea > 0 && R.elev[i] > .15 && hash2(x, y, R.seed + 6) < .3; },
  deeprock: (R, i, t) => t.includes('stony') && R.elev[i] > .66 && R.bioC[i] < 12 && !nbrs8(R, i).some(j => R.type[j] === 2), // veins in the bare hills, a long walk from camp
  flint: (R, i) => !!R.flint[i],
  clay: (R, i) => !!R.clay[i],
  rock: (R, i, t) => t.includes('stony') && R.bioC[i] < 12 && !nbrs8(R, i).some(j => R.type[j] === 2),
  salt: (R, i, t) => (t.includes('stony') && R.bioC[i] < 12) || (R.elev[i] < .3 && nbrs8(R, i).some(j => R.type[j] === 1)),
};
// how much wood the oldest tenth of this valley's wooded land holds (in a dry land the old trees are few and small)
function oldWoodC(R) { if (R._oldWood == null) { const v = []; for (let i = 0; i < R.N; i++) if (R.type[i] === 0 && R.bioC[i] > 2) v.push(R.bioC[i]); v.sort((a, b) => b - a); R._oldWood = v.length ? Math.max(4, v[Math.floor(v.length * .1)]) : 4; } return R._oldWood; }
const srcGives = K => Object.keys(K.gives || {});
// does this kind of spot belong in this valley's climate at all (fibre plants, limes, palms)
function srcGrows(R, K) { const g = srcGives(K).filter(k => !k.startsWith('f:')); return !g.length || g.some(k => growsHere(R, k)); }
// the wild plants of this land: the centre of early farming whose climate is nearest. Neighbouring lands lean the same way, so plants come in wide
// regions and not in a patchwork. Cold lands have none: people there lived on roots, berries, game and fish, or learned planting from others
function hearthOf(cl, c) {
  if (!cl || cl.baseT < 2) return null; let best = null, bs = 1e9;
  Object.keys(HEARTHS).forEach((k, n) => { if (k[0] === '_') return; const [t, w] = HEARTHS[k].clim, s = ((cl.baseT - t) / 5) ** 2 + ((cl.wet - w) / .3) ** 2 + (c ? hash2(Math.floor(c.x / 8), Math.floor(c.y / 6), n + 41) * 1.4 : 0); if (s < bs) { bs = s; best = k; } });
  return best; }
const hearthPlants = h => h ? Object.keys(SRC_KINDS).filter(k => k[0] !== '_' && SRC_KINDS[k].hearth && SRC_KINDS[k].hearth.includes(h)) : [];
// how much more than a wild plant this one bears: people replant from the best ones, and each time the plants are a little fatter
const srcYield = s => 1 + .25 * Math.min(6, s.gen || 0);
function srcInit(R) {
  R.hearth = hearthOf(R.climate, R.cell);
  R.srcs = []; R.srcAt = new Int32Array(R.N).fill(-1);
  const tags = []; for (let i = 0; i < R.N; i++) tags.push(R.type[i] === 0 ? tileTags(R, i) : null);
  let salt = 101; for (const k in SRC_KINDS) if (k[0] !== '_') srcLay(R, k, ++salt, tags);
}
function srcLay(R, k, salt, tags) { // the spots of one kind
  if (!tags) { tags = []; for (let i = 0; i < R.N; i++) tags.push(R.type[i] === 0 ? tileTags(R, i) : null); }
  { const K = SRC_KINDS[k], at = SRC_WHERE[K.where];
    if (!at || !srcGrows(R, K) || (K.hearth && !K.hearth.includes(R.hearth))) return;
    const cand = []; for (let i = 0; i < R.N; i++) if (tags[i] && R.srcAt[i] < 0 && !R.cave[i] && !(R.tall && cliffAt(R, i) > .5) && at(R, i, tags[i])) cand.push([hash2(i, salt, R.seed), i]);
    cand.sort((a, b) => a[0] - b[0]); const want = Math.min(K.cap || 1e9, Math.ceil(cand.length * K.dens)), mine = [];
    for (const [, i] of cand) { if (mine.length >= want) break; if (R.srcAt[i] >= 0) continue; if (K.gap && mine.some(j => dist(R, i, j) <= K.gap)) continue;
      mine.push(i); R.srcAt[i] = R.srcs.length; R.srcs.push({ k, idx: i, n: K.max || 0 }); }
  }
}
function srcOf(R, i) { return R.srcAt && i >= 0 && R.srcAt[i] >= 0 ? R.srcs[R.srcAt[i]] : null; }
// how full a spot is, 0..1 (food spots: what foragers have not picked)
function srcFull(R, s) { const K = SRC_KINDS[s.k]; return K.food ? 1 - R.picked[s.idx] : K.max ? s.n / K.max : 1; }
// fire empties every spot where something grows. Reeds, grass and roots are back within a season; trees and bushes killed by it start again
// small (SRC_BACK: years until they bear as before). s.fire = the day it burnt
const SRC_BACK = { blueberry: 1.5, redberry: 2, banana: 1.5, hazel: 3, saplings: 3, willows: 4, palms: 5, birches: 6, limes: 10, pines: 10 };
function srcBurn(R, i, hot) { const s = srcOf(R, i); if (!s) return; const K = SRC_KINDS[s.k]; if (K.cat !== 'plant' && K.cat !== 'food') return; const tall = SRC_BACK[s.k] > 3;
  if (tall && !hot) { s.n *= .5; return; } if (K.max) s.n = 0; else R.picked[i] = .95; s.fire = R.day; }
const srcSince = (R, s) => s.fire == null ? 99 : (R.day - s.fire) / 360; // years since it burnt
const srcYoung = (R, s) => s.fire != null && SRC_BACK[s.k] && srcSince(R, s) < SRC_BACK[s.k] * .6; // too small to bear anything yet
// stock comes back: plants regrow, floods bring gravel, frost cracks out flint
function srcStep(R) { if (!R.srcs) return; for (const s of R.srcs) { const K = SRC_KINDS[s.k]; if (srcGrowing(R, s)) { R.picked[s.idx] = Math.max(R.picked[s.idx], .95); continue; } if (s.fire != null && srcYoung(R, s)) { if (K.food) R.picked[s.idx] = Math.max(R.picked[s.idx], .95); continue; } if (K.max && K.regen && s.n < K.max) s.n = Math.min(K.max, s.n + K.regen / 360); } }
// how many of k can still be taken from tile i (Infinity when the tile is not a spot, so old saves and orders still work)
function srcRoom(R, i, k) { const lie = treeRoom(R, i, k); if (lie >= 1) return lie; const s = srcOf(R, i); if (!s) return R.srcs ? 0 : Infinity; const K = SRC_KINDS[s.k], c = K.gives && K.gives[k]; if (!c) return 0; return K.max ? s.n / c : Infinity; }
function srcUse(R, i, k, got) { const s = srcOf(R, i); if (!s) return; const K = SRC_KINDS[s.k], c = K.gives && K.gives[k]; if (c && K.max) s.n = Math.max(0, s.n - got * c); }
// the nearest spot within reach that still has some of k (k = material, or 'f:find')
function srcNear(R, from, k, maxD = 14) {
  if (!R.srcs) { const tag = k.startsWith('f:') ? FINDS[k.slice(2)].src : GATHER[k].src; return nearestSrc(R, from, tag, maxD); }
  let [best, bd] = k === 'log' || k === 'pole' || k === 'stick' ? treeNear(R, from, k, maxD) : [-1, 1e9]; const S = R.S, x0 = from % S, y0 = (from / S) | 0;
  for (const s of R.srcs) { const K = SRC_KINDS[s.k]; if (!K.gives || !K.gives[k]) continue; const dx = s.idx % S - x0, dy = ((s.idx / S) | 0) - y0; if (Math.abs(dx) > maxD || Math.abs(dy) > maxD) continue;
    const d = Math.hypot(dx, dy); if (d >= bd || d > maxD) continue; if (K.max && s.n < K.gives[k]) continue; if (!seenBy(R, s.idx)) continue; // nobody knows it is there yet
    if (typeof reachable === 'function' && !reachable(R, s.idx, maxD * 1.6)) continue; bd = d; best = s.idx; }
  return [best, bd];
}
// the kind of spot a material comes from, in words ("a gravel bar")
function srcWord(R, k) { for (const n in SRC_KINDS) { const K = SRC_KINDS[n]; if (K.gives && K.gives[k] && (!R || srcGrows(R, K))) return K.name.toLowerCase(); } return GATHER[k] ? SRC_NAME[GATHER[k].src] : 'place'; }
// food spots around a tile that foragers can reach (the forage loop and the walkers use the same list)
function foodSpots(R, c, rad = 6) {
  if (!R.srcs) return null; const S = R.S, x0 = c % S, y0 = (c / S) | 0, out = [];
  for (const s of R.srcs) { if (!SRC_KINDS[s.k].food) continue; const x = s.idx % S, y = (s.idx / S) | 0; if (Math.abs(x - x0) <= rad && Math.abs(y - y0) <= rad && seenBy(R, s.idx)) out.push(s); }
  return out;
}
// how much a food spot gives in this season (sum of its food shares)
function foodSeason(K, s) { let f = 0; for (const t in K.food) f += K.food[t][s]; return f; }
// what the people call it: its name once they know what it is, else just what it looks like
function srcKnown(b, s) { const K = SRC_KINDS[s.k]; if (K.known || !b) return true;
  return srcGives(K).some(k => k.startsWith('f:') ? (b.finds && b.finds[k.slice(2)] && b.finds[k.slice(2)].known) : matState(b, k) >= 2); }
function srcLabel(R, b, s) { const K = SRC_KINDS[s.k]; return srcKnown(b, s) ? s.planted && SOW[s.k] ? SOW[s.k].plant : K.name : K.look[0].toUpperCase() + K.look.slice(1); }
function srcState(R, s) { const K = SRC_KINDS[s.k], f = srcFull(R, s), se = seasonOf(R);
  if (srcGrowing(R, s)) return s.by ? `planted by ${s.by}, still growing` : 'planted by the band, still young';
  if (srcYoung(R, s)) return srcSince(R, s) < .3 ? 'burnt by the fire' : 'burnt, young shoots are coming up';
  if (K.food && !foodSeason(K, se)) return { spring: 'nothing to pick in spring', summer: 'nothing to pick in summer', autumn: 'nothing to pick in autumn', winter: 'bare in winter' }[['spring', 'summer', 'autumn', 'winter'][se]];
  if (!K.food && !K.max) return 'plenty';
  if (K.food && !s.planted && tiredOf(R)[s.idx] > .35) return f > .4 ? 'thin, picked too often' : 'worn out, it needs a year or two of rest';
  if (f > .75) return 'plenty'; if (f > .4) return 'some left'; if (f > .1) return 'thinning out';
  return K.regen === 0 ? 'worked out' : K.food ? 'picked clean, it grows back' : 'used up for now, it comes back slowly';
}
if (typeof module !== 'undefined') module.exports = { srcInit, srcStep, srcNear, srcOf, srcFull, srcRoom, srcUse, foodSpots };
