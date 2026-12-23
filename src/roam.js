// ---------------------------------------------------------------- moving on
// Wild food is finite. A picked patch comes back with the seasons, not in a few days, so a camp feeds the band for a
// while and then runs out. When it does, the band decides by itself to pack up and walks to better land it knows of.
// The player can hurry them, pick another place, ask them to stay a little longer, or take the decision over for good.
// Randomness here uses hash2, never R.rnd, so the world's dice stay the same.
const PATCH_FOOD = .018; // tC of food in an untouched patch
const REGROW = [.003, .0022, .0015, .0006]; // how much of what was picked comes back each tick: spring, summer, autumn, winter
const ROAM = { rad: 6, low: 2.2, lowFire: 1, minStay: 2, notice: 40, walkMax: 45, better: 1.5, stay: 3 };
function regrowPatches(R) { const k = 1 - REGROW[seasonOf(R)]; if (k < 1) for (let i = 0; i < R.N; i++) if (R.picked[i] > 0) R.picked[i] *= k; }
// wild food within a forager's reach of a tile in season q, from the patches the band knows (tC)
function foodLeftAt(R, c, q, rad = ROAM.rad) { let f = 0; for (const s of foodSpots(R, c, rad) || []) if (foodSeason(SRC_KINDS[s.k], q)) f += Math.max(0, .95 - R.picked[s.idx]) * PATCH_FOOD; return f; }
// how many days that food feeds the whole band
function campDays(R, b, c, q) { return foodLeftAt(R, c, q == null ? seasonOf(R) : q) / Math.max(1e-9, b.people.length * FOOD_PER_DAY * TICKS_PER_DAY); }
function carriesFire(b) { return !!b.fire.lit && ((b.caps && b.caps.contain || 0) >= 50 || !!knownFind(b, 'fungus')); }
// the best camp the band knows of: food now and next season, water close by, not too long a walk
function roamBest(R, b, desperate) {
  const S = R.S, q = seasonOf(R), late = R.day % 90 > 45 ? .5 : .25, here = campDays(R, b, b.camp); let best = -1, bs = -1e9, bd = 0;
  for (let y = 3; y < S - 3; y++) for (let x = 3; x < S - 3; x++) { if ((x + y) & 1) continue; const i = y * S + x;
    if (!b.seen[i] || campScore(R, i) < -1e8 || dist(R, i, b.camp) < 7) continue; const w = walkDist(R, i); if (w > ROAM.walkMax) continue;
    if (waterNear(R, i, 3) < 0) continue; if ((R.others || []).some(o => o.pop > 0 && dist(R, o.camp, i) < 8)) continue;
    const d = campDays(R, b, i, q), v = Math.min(9, d * (1 - late) + campDays(R, b, i, (q + 1) % 4) * late) - w * .05 + woodNear(R, i, b.seen) * 2.5 + (R.cave[i] ? .8 : 0) + (b.shelters || []).filter(s => shNear(R, s, i)).length * .8 + b.fields.filter(f => dist(R, f, i) <= 6).length * .4 + (typeof cachePull === 'function' ? cachePull(R, b, i) : 0) + hash2(i, 61, R.seed) * .3;
    if (v > bs) { bs = v; best = i; bd = d; } }
  return best >= 0 && (desperate || (bd > 2 && bd > here * ROAM.better)) ? best : -1;
}
// once a day, after dusk: is there still enough here, or is it time to go?
function roamStep(R, b) {
  b.fedAvg = (b.fedAvg == null ? 1 : b.fedAvg) * .92 + b.fed * .08;
  if (b.trek) return;
  if (b.leave) { if (R.day >= b.leave.at) { const to = b.leave.to; b.leave = null; const m = moveCamp(R, b, to); if (!b.trek) msg(R, m, 'warn'); } return; }
  if (b.stayPut || b.settled || R.day % TICKS_PER_DAY !== 14 || (b.daysHere || 0) < ROAM.minStay * TICKS_PER_DAY || R.day < (b.stayUntil || 0)) return;
  seenInit(R, b); const hungry = b.fedAvg < .9, days = campDays(R, b, b.camp), stored = b.foodC / Math.max(1e-9, b.people.length * FOOD_PER_DAY * TICKS_PER_DAY);
  const loseFire = b.fire.lit && !carriesFire(b); // they cling to a fire they cannot carry
  if (!hungry && (days > (loseFire ? ROAM.lowFire : ROAM.low) || stored > 3)) return;
  if (typeof sbHolds === 'function' && sbHolds(R, b)) return; // they finish the shelter first, as long as nobody goes hungry
  const to = roamBest(R, b, b.fedAvg < .75), who = b.people.slice().sort((x, y) => y.age - x.age)[0]; if (!who) return;
  if (to < 0) { const i = scoutOut(R, b, who); if (!b.warnRoam) { b.warnRoam = true; msg(R, `The food around camp is running out, and nobody knows of a better place yet. ${i >= 0 ? 'Someone goes out to look.' : 'They have to look further away.'}`, 'warn'); } return; }
  b.leave = { to, at: R.day + ROAM.notice, day: R.day, who: nameOf(R, who), pid: who.id, dir: dirName(R, b.camp, to), days: campDays(R, b, to), loseFire };
  msg(R, `${b.leave.who} says the land around camp is empty. In two days, at dawn, the band walks ${b.leave.dir}, to fresh ground.`, 'warn');
  if (loseFire) msg(R, 'They have no way to carry embers, so the fire will stay behind.', 'warn');
}
// the player asks them to hold on a little longer
function roamStay(R, b) { b.leave = null; b.stayUntil = R.day + ROAM.stay * TICKS_PER_DAY; msg(R, `The band stays a few more days. ${b.fedAvg < .9 ? 'They are already hungry.' : 'There is little left to pick.'}`, 'info'); }
// ---- the walk itself: the whole band on the move, picking what grows along the way
function trekStart(R, b, from, to) {
  const path = routeTiles(R, from, to) || [to], L = path.length; b.leave = null;
  b.trek = { from, to, path, k: 0, v: Math.max(1, Math.min(1.5, L / 16)), day: R.day }; b._roleSig = null;
}
function trekTile(R, b) { const T = b.trek; return T ? T.path[Math.min(T.path.length - 1, Math.floor(T.k))] : b.camp; }
function trekStep(R, b) {
  const T = b.trek; if (!T) return; seenInit(R, b); T.k += T.v; reveal(R, b, trekTile(R, b), 5); if (T.k < T.path.length - 1) return;
  b.trek = null; b.daysHere = 0; b.warnRoam = false; b.warnLand = false; reveal(R, b, b.camp, 7);
  for (const p of b.people) if (p.area && dist(R, p.area.c, b.camp) > 12) p.area = null; // their old work area is too far now: they keep the job, around the new camp
  if (typeof cacheFind === 'function') cacheFind(R, b);
  const d = campDays(R, b, b.camp);
  msg(R, `The band made camp on new ground. ${d > 5 ? 'There is plenty to pick here.' : d > 2 ? 'There is enough to pick for a while.' : 'There is little to pick here.'}`, d > 2 ? 'good' : 'warn');
}
if (typeof module !== 'undefined') module.exports = { regrowPatches, roamStep, roamStay, trekStart, trekStep, campDays };
