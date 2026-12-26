// ---------------------------------------------------------------- what comes home, and what lies out in the rain
// The model counts a thing as gathered at once; on the map someone still has to carry it in. b.haul holds what each
// kind of worker is bringing, until one of them reaches camp: only then does the heap grow and a "+3" show.
const HAUL_LATE = 24; // ticks: whatever nobody was seen carrying by then is simply there
function haulAdd(R, b, role, k, n) { if (!(n > 0)) return; const h = b.haul || (b.haul = {}), r = h[role] || (h[role] = { t: R.day, it: {} }); r.it[k] = (r.it[k] || 0) + n; }
// one person's load out of it: no more than room(k) of anything; the rest is still on its way with the others
function haulTake(b, role, room) { const r = b.haul && b.haul[role]; if (!r) return null; const it = {}; let left = 0;
  for (const k in r.it) { const n = room ? Math.min(r.it[k], room(k)) : r.it[k]; it[k] = n; r.it[k] -= n; if (r.it[k] <= n * .05) { it[k] += r.it[k]; delete r.it[k]; } else left++; }
  if (!left) delete b.haul[role]; return it; }
function haulStep(R, b) { for (const k in b.haul || {}) if (R.day - b.haul[k].t > HAUL_LATE || b.trek) delete b.haul[k]; }
// what lies at camp for all to see: the stock, less what is still on somebody's back
function heapOf(b, k) { let n = b.items[k] || 0; for (const r in b.haul || {}) n -= b.haul[r].it[k] || 0; return Math.max(0, n); }
// ---- dry grass rots in the rain unless it lies under a roof
const HAY = { roof: 20, rain: 2, rot: .05 }; // bundles any tight shelter keeps dry (the bedding), mm that wets the heap, share lost per wet tick
function hayRoom(R, b) { if (R.cave && R.cave[b.camp]) return 1e9; let n = 0; for (const s of b.shelters || []) if (s.here && !s.isNew && s.cond > .4 && s.rain >= .5) n += HAY.roof; for (const p of keptSpots(b)) if (p.f === 'grass' && p.s.cond > .4 && p.s.rain >= .5) n += p.room; return n; }
function hayStep(R, b) {
  const n = b.items.grass || 0, room = hayRoom(R, b), out = Math.max(0, n - room); b.hayOut = out; if (b.trek || out < 1 || rainHere(R) < HAY.rain) return;
  const lost = useItem(b, 'grass', out * HAY.rot); R.litC[b.camp] += lost * RAW.grass.C; b.hayLost = (b.hayLost || 0) + lost;
  if (R.day - (b.warnHay == null ? -1e9 : b.warnHay) > 5 * TICKS_PER_DAY) { b.warnHay = R.day; msg(R, room ? 'The dry grass that does not fit under the roof is rotting in the rain.' : 'The dry grass lies out in the rain and starts to rot. Give it a place in a building with a tight roof, and it stays dry.', 'warn'); }
}
// ---- in hungry days those with free hands, and all gatherers but one, go looking for food too, and come back to their own work afterwards
function hungerShift(b, free) {
  const J = b.jobs, H = b.hungry, f = b.fedAvg == null ? 1 : b.fedAvg;
  if (!H && f < .92 && J.forage > 0) { const g = Math.max(0, J.gather - 1), i = Math.max(0, free); if (g + i < 1) return; J.gather -= g; J.forage += g + i; b.hungry = { g, i }; b._roleSig = null; }
  else if (H && f > .97) { const n = Math.min(H.g + H.i, Math.max(0, J.forage - 1)), g = Math.min(H.g, n); J.forage -= n; J.gather += g; b.hungry = null; b._roleSig = null; } }
if (typeof module !== 'undefined') module.exports = { haulAdd, haulTake, haulStep, heapOf, hayRoom, hayStep };
