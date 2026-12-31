// ---------------------------------------------------------------- moving on
// Wild food is finite. A picked patch comes back with the seasons, not in a few days, so a camp feeds the band for a
// while and then runs out. The band never moves by itself: it says what it sees, and only the player gives the word to
// go. Whoever waits too long sees the people starve.
// Randomness here uses hash2, never R.rnd, so the world's dice stay the same.
const PATCH_FOOD = .018; // tC of food in an untouched patch
const REGROW = [.003, .0022, .0015, .0006]; // how much of what was picked comes back each tick: spring, summer, autumn, winter
const ROAM = { rad: 6, low: 3.5, empty: 1.2 }; // rad: how far foragers go; low, empty: days of food left when people speak up
function regrowPatches(R) { const k = 1 - REGROW[seasonOf(R)]; if (k < 1) for (let i = 0; i < R.N; i++) if (R.picked[i] > 0) R.picked[i] *= k; }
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
}
// ---- the walk itself: the whole band on the move, picking what grows along the way
function trekStart(R, b, from, to) {
  const path = routeTiles(R, from, to) || [to], L = path.length;
  b.trek = { from, to, path, k: 0, v: Math.max(1, Math.min(1.5, L / 16)), day: R.day }; b._roleSig = null;
}
function trekTile(R, b) { const T = b.trek; return T ? T.path[Math.min(T.path.length - 1, Math.floor(T.k))] : b.camp; }
function trekStep(R, b) {
  const T = b.trek; if (!T) return; seenInit(R, b); T.k += T.v; reveal(R, b, trekTile(R, b), 5); if (T.k < T.path.length - 1) return;
  if (T.beyond) { T.k = T.path.length - 1; T.edge = 1; return; } // they stand at the edge of the land: landCross takes them over
  b.trek = null; b.daysHere = 0; b.landWarn = 0; reveal(R, b, b.camp, 7);
  for (const p of b.people) if (p.area && dist(R, p.area.c, b.camp) > 12) p.area = null; // their old work area is too far now: they keep the job, around the new camp
  if (typeof cacheFind === 'function') cacheFind(R, b);
  placeReturn(R, b); const d = campDays(R, b, b.camp);
  msg(R, `The band made camp on new ground. ${d > 5 ? 'There is plenty to pick here.' : d > 2 ? 'There is enough to pick for a while.' : 'There is little to pick here.'}`, d > 2 ? 'good' : 'warn');
}
if (typeof module !== 'undefined') module.exports = { regrowPatches, roamStep, trekStart, trekStep, campDays };
