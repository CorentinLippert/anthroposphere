// ---------------------------------------------------------------- moving on
// Wild food is finite. A picked patch comes back with the seasons, not in a few days, so a camp feeds the band for a
// while and then runs out. The band never moves by itself: it says what it sees, and only the player gives the word to
// go. Whoever waits too long sees the people starve.
// Randomness here uses hash2, never R.rnd, so the world's dice stay the same.
const PATCH_FOOD = .018; // tC of food in an untouched patch
const REGROW = [.003, .0022, .0015, .0006]; // how much of what was picked comes back each tick: spring, summer, autumn, winter
const ROAM = { rad: 6, low: 3.5, empty: 1.2 }; // rad: how far foragers go; low, empty: days of food left when people speak up
// The land around a camp gets tired. A patch picked empty again and again has fewer roots and seeds left to grow from: it comes
// back slower and thinner every year, until people leave it alone for a year or two. What the band planted is tended and
// does not tire. So a camp can last for years only where people plant, fish, store and keep animals.
// TIRED.gain: how much one full picking tires a patch; heal: share that recovers each tick; bite: how much of the regrowth a worn-out patch loses; game: how far the animals keep away
const TIRED = { gain: .14, heal: .0016, bite: .9, game: 1.2, warn: .16, glean: .4 };
const tiredOf = R => R.tired && R.tired.length === R.N ? R.tired : (R.tired = new Float32Array(R.N));
function tirePatch(R, i, part) { const s = srcOf(R, i); if (s && s.planted) return; const W = tiredOf(R); W[i] = Math.min(1, W[i] + part * TIRED.gain); }
function regrowPatches(R) { const g = REGROW[seasonOf(R)], W = tiredOf(R); for (let i = 0; i < R.N; i++) { if (R.picked[i] > 0) R.picked[i] *= 1 - g * (1 - TIRED.bite * W[i]); if (W[i] > 0) W[i] *= 1 - TIRED.heal; } }
// how tired the land is that a camp feeds from, 0 (rested) .. 1 (worn out)
function campTired(R, b, c) { const W = tiredOf(R); let a = 0, n = 0; for (const s of foodSpots(R, c, ROAM.rad) || []) if (!s.planted) { a += W[s.idx]; n++; } return n ? a / n : 0; }
// wild food within a forager's reach of a tile in season q, from the patches the band knows (tC)
function foodLeftAt(R, c, q, rad = ROAM.rad) { let f = 0; for (const s of foodSpots(R, c, rad) || []) if (foodSeason(SRC_KINDS[s.k], q)) f += Math.max(0, .95 - pickedBy(R, s, q == null ? seasonOf(R) : q)) * PATCH_FOOD * srcYield(s); return f; }
// how many days that food feeds the whole band
function campDays(R, b, c, q) { return foodLeftAt(R, c, q == null ? seasonOf(R) : q) / Math.max(1e-9, b.people.length * FOOD_PER_DAY * TICKS_PER_DAY); }
function carriesFire(b) { return !!b.fire.lit && ((b.caps && b.caps.contain || 0) >= 50 || !!knownFind(b, 'fungus')); }
// a few steps away, somebody simply walks over with a burning branch; farther, only embers that are kept well arrive alive
const FIRE_WALK = 3;
function fireGoes(R, b, to) { if (!b.fire.lit) return false; if (carriesFire(b)) return true; const p = routeTiles(R, b.camp, to); return !!p && p.length <= FIRE_WALK; }
// once a day, after dusk: they count what is left and say so. Where to go, and when, is the player's word alone
function foodAhead(R, b) { return campDays(R, b, b.camp) + b.foodC / Math.max(1e-9, b.people.length * FOOD_PER_DAY * TICKS_PER_DAY); }
function roamStep(R, b) {
  b.fedAvg = (b.fedAvg == null ? 1 : b.fedAvg) * .92 + b.fed * .08;
  if (b.trek || R.day % TICKS_PER_DAY !== 14) return; seenInit(R, b); const d = foodAhead(R, b), who = b.people.slice().sort((x, y) => y.age - x.age)[0]; if (!who) return;
  const lvl = d < ROAM.empty ? 2 : d < ROAM.low ? 1 : 0; if (lvl > (b.landWarn || 0)) msg(R, lvl === 2 ? `${nameOf(R, who)} says there is almost nothing left to eat around camp. They stay here until you tell them to move, and soon they will starve.` : `${nameOf(R, who)} says the food around camp lasts ${dur(d * TICKS_PER_DAY)} more. They wait for your word: stay, or move camp.`, lvl === 2 ? 'bad' : 'warn');
  b.landWarn = lvl ? Math.max(lvl, b.landWarn || 0) : 0;
  b.tired = campTired(R, b, b.camp);
  if (b.tired > TIRED.warn && b.tiredAt !== b.camp) { b.tiredAt = b.camp; msg(R, `${nameOf(R, who)} says: "We have eaten from this ground too long. It gives less every year, and the animals keep away from us." The land needs a year or two of rest. Move on, or live from what you plant, catch in the river and store.`, 'warn'); }
}
// ---- the walk itself: the whole band on the move, picking what grows along the way
function trekStart(R, b, from, to) {
  const path = routeTiles(R, from, to) || [to], L = path.length;
  b.trek = { from, to, path, k: 0, v: Math.max(1, Math.min(1.5, L / 16)), day: R.day }; b._roleSig = null;
}
function trekTile(R, b) { const T = b.trek; return T ? T.path[Math.min(T.path.length - 1, Math.floor(T.k))] : b.camp; }
function trekStep(R, b) {
  const T = b.trek; if (!T) return; seenInit(R, b); if (fhTrek(R, b)) return; T.k += T.v; reveal(R, b, trekTile(R, b), 5); if (T.k < T.path.length - 1) return;
  if (T.beyond) { T.k = T.path.length - 1; T.edge = 1; return; } // they stand at the edge of the land: landCross takes them over
  b.trek = null; b.daysHere = 0; b.landWarn = 0; b.tired = campTired(R, b, b.camp); b.tiredAt = -1; reveal(R, b, b.camp, 7);
  for (const p of b.people) if (p.area && dist(R, p.area.c, b.camp) > 12) p.area = null; // their old work area is too far now: they keep the job, around the new camp
  if (typeof cacheFind === 'function') cacheFind(R, b);
  placeReturn(R, b); const d = campDays(R, b, b.camp);
  msg(R, `The band made camp on new ground. ${d > 5 ? 'There is plenty to pick here.' : d > 2 ? 'There is enough to pick for a while.' : 'There is little to pick here.'}`, d > 2 ? 'good' : 'warn');
}
if (typeof module !== 'undefined') module.exports = { regrowPatches, roamStep, trekStart, trekStep, campDays };
