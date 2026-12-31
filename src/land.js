// ---------------------------------------------------------------- over the edge: from one region into the next
// A region is one square of the world map. Where its land goes on, the band can walk over the edge into the square beside
// it: another climate, other plants and animals, perhaps other people. What they carry and know comes along; what
// belongs to the ground (camps, huts, things laid down, planted spots, the places they remember) stays there. The land
// they left is kept whole in planet.lands and lives on without them, a day for each of theirs: forests grow back, crops
// ripen for the birds, huts fall in. If they return, they find it as it has become.
// Randomness here uses hash2, never R.rnd, so the world's dice stay the same.
const SIDES = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // in steps on the world map; the sides of a region lie the same way
// what stays with the ground, and what it is when they come to a land where they have nothing yet
const LAND_OWN = { tiles: () => ({}), fields: () => [], seen: () => null, land: () => null, places: () => [], caches: () => [], shelters: () => [], pitsFood: () => [], oldCamps: () => [], kilns: () => [], traps: () => [], projects: () => [], burnt: () => [] };
const folkSeed = R => R.band && R.band.seed != null ? R.band.seed : R.seed; // looks and characters come from the land people started in, and go with them
const sideOf = (R, i) => { const x = i % R.S, y = (i / R.S) | 0; return y === 0 ? 0 : x === R.S - 1 ? 1 : y === R.S - 1 ? 2 : x === 0 ? 3 : -1; };
function cellBeside(planet, ci, side) { const c = planet.cells[ci], y = c.y + SIDES[side][1]; return y < 0 || y >= planet.H ? null : planet.cells[y * planet.W + (c.x + SIDES[side][0] + planet.W) % planet.W]; }
// the way out on each side: { side, ci, i }, i the tile where they step over, or why there is none. near: the tile the player pointed at
function landExit(R, planet, side, near) {
  const c = cellBeside(planet, R.ci, side), S = R.S; if (!c || c.ice) return { side, why: 'ice' }; if (!c.land) return { side, why: 'sea' };
  let best = -1, bd = 1e9; for (let k = 1; k < S - 1; k++) { const i = [k, k * S + S - 1, (S - 1) * S + k, k * S][side]; if (R.type[i] !== 0) continue; const w = walkDist(R, i); if (w > 65000) continue; const d = near == null ? w + Math.abs(k - S / 2) * .3 : dist(R, i, near); if (d < bd) { bd = d; best = i; } }
  return best < 0 ? { side, ci: c.i, why: 'walls' } : { side, ci: c.i, i: best }; }
function landExits(R, planet) { const key = R.band.camp + ':' + (R.crossN || 0); if (!R._exits || R._exits.key !== key) R._exits = { key, L: SIDES.map((_, s) => landExit(R, planet, s)) }; return R._exits.L; }
const landKept = (planet, ci) => (planet.lands || {})[ci] || null;
// ---- setting off: they walk to the edge first, as to any new camp
function moveBeyond(R, planet, side, near) {
  const b = R.band, E = landExit(R, planet, side, near); if (b.trek) return 'They are still walking. Wait until they have made camp.';
  if (E.why) return E.why === 'sea' ? 'Beyond lies only the sea.' : E.why === 'ice' ? 'Beyond lies only ice.' : 'Your people cannot get there: water or walls of rock are in the way.';
  if ((b.trips || []).length) return 'Some of your people are away visiting another people. Wait until they are back.';
  const t = moveCamp(R, b, E.i, E); return t; }
// ---- the step over the edge. Returns the region they are in now; called once b.trek.edge says they stand there
function landOwnC(b) { let C = 0; for (const c of b.caches || []) for (const k in c.it) C += c.it[k] * cacheC(b, k); for (const k of ['shelters', 'kilns', 'projects']) for (const x of b[k] || []) C += x.C || 0; for (const T of b.traps || []) C += (T.C || 0) + (T.fC || 0) + (T.k ? itemC(b, T.k) : 0); for (const i in b.tiles) C += b.tiles[i].C || 0; return C; }
function landCross(R, planet, fill) {
  const b = R.band, X = b.trek.beyond, had = (planet.lands || {})[X.ci]; if (!b.trail) b.trail = [landMark(R, planet, b.places && b.places.length ? b.places[0].i : b.trek.from, 0)];
  // first the new land, so that nothing is lost if it cannot be made
  const Q = had ? landWake(had, planet, R, fill) : makeRegion(planet, X.ci, { prehistory: true, path: R.path, empty: true });
  if (!had) { const D = R.day; Q.day = D; for (const k of ['t', 'b']) for (let q = 0; q < Q.tr[k].length; q++) Q.tr[k][q] += D; Q.climate.trendT = R.climate.trendT; Q.climate.trendRain = R.climate.trendRain; Q.others = []; }
  // what they were in the middle of ends here
  for (const p of b.people) { if (p.ord) endOrder(R, b, p, true); p.area = null; p.home = 0; p.v = null; }
  sbStop(R, b); winterEnd(b); const own = { C: landOwnC(b), day: R.day }; for (const k in LAND_OWN) own[k] = b[k] || LAND_OWN[k]();
  R.left = own; b.C -= own.C; R.band = null; R.guests = []; if (R.rnd) R.dice = R.rnd.state();
  (planet.lands = planet.lands || {})[R.ci] = R; if (had) delete planet.lands[X.ci];
  const old = Q.left; Q.left = null; for (const k in LAND_OWN) b[k] = old && old[k] || LAND_OWN[k](); if (old) b.C += old.C;
  Object.assign(b, { seed: b.seed == null ? R.seed : b.seed, goal: -1, trek: null, plan: null, homing: [], homeAsked: {}, orders: [], heapPos: null, heapMv: {}, prowl: null, storm: null, alarm: null, embers: null, wild: null, trapBy: null, shBuild: null, sup: null, water: null, _wd: null, _arr: null, _roleSig: null, _stayBest: 0, landWarn: 0, landLeft: null, thirst: 0, daysHere: 0, lands: (b.lands || 0) + (had ? 0 : 1) });
  b.shDesigns = (b.shDesigns || []).filter(d => !d.ext); if (b.seen == null) delete b.seen; if (b.land == null) delete b.land;
  Q.band = b; Q.msgs = R.msgs; R.msgs = []; if (R.alien) { Q.alien = R.alien; delete R.alien; } Q.onHarvest = i => harvestField(Q, i); Q.reach0 = 1; herdInit(Q);
  if (!had) { tribesInit(Q); for (const P of Q.folk || []) P.day += Math.floor(Q.day / TICKS_PER_DAY); }
  // in over the other side, at the same height along the edge; the first camp is close by, on dry ground with water near
  const S = Q.S, x = X.i % S, y = (X.i / S) | 0, at = [(S - 1) * S + x, y * S, x, y * S + S - 1][X.side]; b.camp = landIn(Q, b, at, (X.side + 2) % 4); const from = landEdge(Q, (X.side + 2) % 4, at);
  for (const p of b.people) { p.x = p.tx = from % S + .5; p.y = p.ty = ((from / S) | 0) + .5; moodFx(Q, p, had ? .1 : .15, TICKS_PER_DAY * 4, had ? 'back in a land they know' : 'a new land'); if (p.age >= 6) lifeLog(Q, p, had ? 'Came back to a land the band had left.' : 'Walked into a land nobody had seen before.'); }
  seenInit(Q, b); trekStart(Q, b, from, b.camp); workXp(Q, b, 'nature', 1, 3);
  b.trail.push(landMark(Q, planet, b.camp, Q.day)); if (b.trail.length > 80) b.trail.splice(1, 1);
  for (const k in Q.log) Q.log[k].in = Q.log[k].out = 0; Q.total0 = totals(Q, planet);
  msg(Q, had ? `They are back in a land they left ${dur(Q.day - old.day)} ago. It has lived on without them.` : 'The last hills are behind them. Before them lies a land nobody of their people has ever seen.', 'good');
  return Q; }
// where they were, on the world map: for the arrows of their journey
function landMark(R, planet, i, day) { const c = planet.cells[R.ci]; return { ci: R.ci, x: c.x + (i % R.S + .5) / R.S, y: c.y + (((i / R.S) | 0) + .5) / R.S, day }; }
// the first camp: a good dry spot near where they came in, from where the rest of the land can be reached
function landIn(R, b, at, side) {
  const was = b.camp, S = R.S; for (const r of [14, 26, 90]) { const L = []; for (let i = 0; i < R.N; i++) { const d = dist(R, i, at), x = i % S, y = (i / S) | 0; if (d > r || x < 3 || y < 3 || x > S - 4 || y > S - 4) continue; const v = campScore(R, i); if (v > -1e8) L.push([v - d * 1.1 + (R.others || []).filter(o => o.pop > 0 && dist(R, o.camp, i) < 10).length * -60, i]); }
    L.sort((p, q) => q[0] - p[0]); for (let k = 0; k < Math.min(L.length, 90); k += k < 6 ? 1 : 7) { b.camp = L[k][1]; const m = reachMap(R); let n = 0, all = 0; for (let i = 0; i < R.N; i++) if (R.type[i] === 0) { all++; if (m[i] < 65000) n++; } if (n > all * .2 && landEdge(R, side, at) >= 0 && m[landEdge(R, side, at)] < 65000) return b.camp; } }
  b.camp = was; const s = bestSite(R, () => true); return b.camp = s >= 0 ? s : R.type.indexOf(0); }
// the edge tile nearest to where they stepped over from which the camp can be reached
function landEdge(R, side, at) { const S = R.S, m = reachMap(R); let best = -1, bd = 1e9; for (let k = 0; k < S; k++) { const i = [k, k * S + S - 1, (S - 1) * S + k, k * S][side]; if (R.type[i] !== 0) continue; const d = dist(R, i, at) + (m[i] > 65000 ? 500 : 0); if (d < bd) { bd = d; best = i; } } return best < 0 ? R.band.camp : best; }
// ---------------------------------------------------------------- the lands they left live on
function landRouse(L) { if (!L.rnd) { L.rnd = rng(0); L.rnd.state(L.dice || 0); } L.onHarvest = null; }
// one day for one land, always the one furthest behind. Its breath mixes with the planet's air, so the region being played logs it
function landsStep(R, planet) { if (!planet.lands || !R.band) return; let L = null; for (const k in planet.lands) { const q = planet.lands[k]; if (q !== R && q.day < R.day && (!L || q.day < L.day)) L = q; } if (!L) return;
  const c = planet.dco2; landDay(L, planet, R.band); const d = planet.dco2 - c; if (d > 0) R.log.C.in += d; else R.log.C.out -= d; }
function landDay(L, planet, b) { landRouse(L); L.band = null; const y = planet.year, n = L.msgs.length; stepDay(L, planet); regrowPatches(L); cropStep(L); /* else done in bandStep: wild food grows back and tired ground rests */ planet.year = y; L.msgs.length = Math.min(L.msgs.length, n); if (L.hist.length > 40) L.hist.shift(); if (L.left) leftDay(L, L.left, b); L.dice = L.rnd.state(); }
// what they left behind: heaps rot and are found by animals, empty huts fall apart. The band's own rules do it (load.js, build.js), on a stand-in that is nowhere near
function leftDay(L, own, b) { const w = Object.assign({}, own, { camp: -1, people: [], items: {}, food: {}, foodC: 0, designs: b.designs, caps: b.caps || {}, trek: null, made: b.made }); for (const s of w.shelters) s.here = false; cacheStep(L, w); shWear(L, w); L.msgs.length = 0; for (const k of ['C', 'caches', 'shelters']) own[k] = w[k];
  own.oldCamps = (own.oldCamps || []).filter(o => L.day - o.left < 720); }
// they come back: the days it is still behind are made up now
const LAND_LATE = 360;
function landWake(L, planet, R, fill) { if (fill) fill(L); let n = 0; while (L.day < R.day && n++ < LAND_LATE) landDay(L, planet, R.band); landRouse(L); if (L.day < R.day) L.day = R.day; for (const k in L) if (/^_(reach|reachKey|foodAround|dead|exits|fog)$/.test(k)) delete L[k]; return L; }
if (typeof module !== 'undefined') module.exports = { landExits, moveBeyond, landCross, landsStep };
