'use strict';
// ================= Anthroposphere prototype: simulation core =================
// Pure data, no DOM. One engine: stores on tiles + flows between them.
// Every flow moves an amount from one store to another, or across a logged
// boundary, so water, carbon and nitrogen are conserved and checked daily.
const CFG = {
  REGION: 64,        // tiles per side of a playable region (default; change freely, must be a multiple of AIR)
  TILE_M: 100,       // metres per tile side, so a tile is 1 ha
  AIR: 8,            // tiles per side of one air cell (air mixes fast, so it is coarse)
  YEAR: 360,
  PLANET_W: 32, PLANET_H: 16,
  SOIL_CAP: 200,     // mm of plant-available water a soil holds
  FOREST_K: 40,      // tC per tile in a mature forest (game-compressed)
  RIVER_ACC: 900,    // upstream tiles (ha) a side stream needs to count as a river: most valleys keep one main river
  MAIN_ACC: 30,      // the main river is followed upstream until it drains less than this
  BROOK_ACC: 110,     // upstream tiles a brook needs (a brook is walked through, but people drink from it)
  WIDTH_ACC: 45,     // reference catchment for how wide a river is drawn
  REACH: 14,         // tiles a woodcutter will walk
  CN_BIO: 60, CN_CROP: 30, CN_SOM: 15,
  AIR_CO2: 742,      // tC of CO2-carbon above one 8x8 air cell at 280 ppm
};
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
function rng(seed) { let a = seed >>> 0; const f = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; f.state = v => v === undefined ? a : (a = v | 0); return f; } // state: read or set where the dice stand, for saved games
function hash2(x, y, s) { let h = (x * 374761393 + y * 668265263 + s * 982451653) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function vnoise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, s, o = 4) { let t = 0, amp = .5, f = 1, n = 0; for (let i = 0; i < o; i++) { t += amp * vnoise(x * f, y * f, s + i * 17); n += amp; amp *= .5; f *= 2; } return t / n; }

// ---------------------------------------------------------------- planet layer
function planetElev(x, y, seed) { const lat = y / CFG.PLANET_H * 2 - 1; return fbm(x / 6.5, y / 4.5, seed, 5) + .03 - Math.abs(lat) * .05; }
// mountain chains run across the map as winding belts, broken into massifs; 0 = none, 1 = the heart of a range
function mountAt(x, y, seed, e) {
  const belt = 1 - Math.abs(2 * fbm(x / 9 + 11, y / 6 + 5, seed + 61, 3) - 1), gap = clamp((fbm(x / 4, y / 3, seed + 67, 2) - .28) * 5, 0, 1);
  return clamp((belt - .76) / .16, 0, 1) * gap * clamp((e - .5) * 40, 0, 1);
}
// ---- climate decides what grows. Everything follows from three things: how warm a place is (sun, season and altitude), how
// much rain it gets, and how much water its warmth could dry up. The world map and every tile of a region use the same rules.
const LAPSE = 8; // degrees colder for each unit of height
const rainOf = (wet, T) => 1250 * Math.pow(clamp((wet - .2) / .85, .02, 1.3), 1.3) * clamp(.35 + .026 * (T + 5), .3, 1); // mm a year; cold air carries little water
const ampOf = lat => 7 + 8 * Math.abs(lat); // how far summer and winter lie from the yearly mean
const dryOf = T => clamp(.16 * (T + 4), .15, 6); // mm a day that this warmth can dry up
function dryYear(T, amp) { let t = 0; for (let k = 0; k < 12; k++) t += dryOf(T - amp * Math.cos(k / 6 * Math.PI)); return t * 30; }
// T: yearly mean, amp: summer above it, m: water that comes over water that could dry up (1 = as much rain as the air can take back)
function plantLife(T, amp, m) {
  const summer = T + amp, warm = clamp((summer - 12) / 4, 0, 1), chill = 1 - warm, damp = clamp((m - .17) / .4, 0, 1);
  const lush = Math.pow(clamp((m - .03) / .2, 0, 1), 1.5);
  return { tree: damp * warm, lush: lush * clamp((summer - 2) / 12, 0, 1), arid: 1 - lush, chill }; // trees need a real summer and more water than grass does
}
// the land at any spot of the world map
function landAt(x, y, seed, e) {
  const lat = y / CFG.PLANET_H * 2 - 1, T = 27 - 36 * lat * lat - Math.max(0, e - .55) * 30, wet = .66 + .34 * Math.cos(lat * Math.PI * 3) + (fbm(x / 3, y / 3, seed + 9, 3) - .5) * .5;
  const amp = ampOf(lat), rain = rainOf(wet, T), L = plantLife(T, amp, rain / dryYear(T, amp)); L.T = T; L.wet = wet; L.rain = rain; return L;
}
function makePlanet(seed) {
  const W = CFG.PLANET_W, H = CFG.PLANET_H, cells = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const lat = (y + .5) / H * 2 - 1;
    let e = planetElev(x + .5, y + .5, seed);
    const ice = Math.abs(lat) > .87;
    const land = e > .5 || ice;
    const temp = 27 - 36 * lat * lat - Math.max(0, e - .55) * 30;
    cells.push({ x, y, i: y * W + x, lat, e, land, ice, temp, wet: 0, forest: 0, desert: 0, tundra: 0, rain: 0, ai: null });
  }
  for (const c of cells) {
    c.coastal = c.land && !cells[c.y * W + (c.x + W - 1) % W].land;
    // the mean of the land that the map shows inside this square
    const s = { T: 0, wet: 0, tree: 0, arid: 0, chill: 0, rain: 0 }; let n = 0, mt = 0;
    for (let b = 0; b < 5; b++) for (let a = 0; a < 5; a++) { const x = c.x + .1 + a * .2, y = c.y + .1 + b * .2, e = planetElev(x, y, seed); if (c.land && e <= .5) continue; const l = landAt(x, y, seed, e); for (const k in s) s[k] += l[k]; mt += mountAt(x, y, seed, e); n++; }
    c.mount = c.land && !c.ice ? clamp(mt / n * 1.25, 0, 1) : 0; // how mountainous the region is
    c.wet = clamp(s.wet / n, .1, 1.2); if (c.land && !c.ice) { c.temp = s.T / n; c.forest = s.tree / n; c.desert = s.arid / n; c.tundra = s.chill / n; c.rain = s.rain / n; }
  }
  // atmosphere: 594 GtC at 280 ppm. Stored as the change from that baseline so
  // small regional flows are not lost in floating-point rounding.
  return { seed, W, H, cells, co2_0: 594e9, dco2: 0, year: 0 };
}
function planetPPM(p) { return 280 * (1 + p.dco2 / p.co2_0); }
function suggestCell(p) {
  let best = null, bs = -1e9;
  for (const c of p.cells) {
    if (!c.land || c.ice) continue;
    let nl = 0; for (const [dx, dy] of [[0, -1], [1, 0], [0, 1]]) { const y = c.y + dy; if (y < 0 || y >= p.H) continue; const n = p.cells[y * p.W + (c.x + dx + p.W) % p.W]; if (n.land && !n.ice) nl++; }
    const s = (c.coastal ? 3 : 0) - Math.abs(c.temp - 12) * .25 + Math.min(c.wet, 1) * 2 + c.forest * 2 + Math.min(nl, 2) * 2 + (c.mount > .35 ? 1.5 : 0); // a first valley among mountains
    if (s > bs) { bs = s; best = c; }
  }
  return best.i;
}

// ---------------------------------------------------------------- region layer
function makeRegion(planet, ci, opts = {}) {
  const cell = planet.cells[ci], seed = (planet.seed * 31 + ci * 7919) >>> 0, rnd = rng(seed);
  const S = CFG.REGION, N = S * S, AS = S / CFG.AIR;
  const F = () => new Float64Array(N), U8 = () => new Uint8Array(N);
  const R = {
    S, N, AS, seed, ci, day: 0, rnd,
    elev: F(), type: U8(), down: new Int32Array(N), acc: F(),
    sw: F(), soilW: F(), gw: F(),
    bioC: F(), bioN: F(), litC: F(), litN: F(), somC: F(), somN: F(), minN: F(), cropC: F(), cropN: F(), herbC: F(), herbN: F(), flint: U8(), dug: U8(), burn: U8(),
    field: U8(), worked: U8(), reserve: U8(), bld: U8(), clay: U8(), stone: U8(), ore: F(), stump: U8(), reach: U8(),
    fRain: F(), fET: F(), fRun: F(), fInf: F(), fPerc: F(), fGrow: F(), fCut: F(),
    vap: new Float64Array(AS * AS), co2: new Float64Array(AS * AS), airElev: new Float64Array(AS * AS),
    sea: 0, sea0: 0,
    log: { W: { in: 0, out: 0 }, C: { in: 0, out: 0 }, N: { in: 0, out: 0 } },
    flowsYear: {}, climate: null, set: null, nbs: [], machines: [], msgs: [], hist: [], years: [],
    T: 10, E0: 2, rainToday: 0,
  };
  const coastal = cell.coastal;
  R.climate = {
    baseT: cell.temp, amp: ampOf(cell.lat), wet: cell.wet, coastal, tree: cell.forest, desert: cell.desert, tundra: cell.tundra,
    vin: 0, // mm·tile of vapour blown in per air row per day, set by rainInit
    fall: [.05, 2.5], // share of the vapour that rains out each day, and how much more of it over high ground
    yearRain: 1, trendRain: 0, trendT: 0, drought: false,
  };
  R.cell = { x: cell.x, y: cell.y }; R.lat = Math.min(62, Math.abs(cell.lat) * 90); // degrees from the equator: where the sun comes up depends on it (kept short of the polar circle, where it would not set)
  // mountains only where the world map has them. tall: how high they stand here (0 = a land of hills)
  R.tall = cell.mount > .15 ? .55 + .45 * cell.mount : 0; if (R.tall) R.hs = 1.02; /* how steeply its heights are drawn; lands made before 28 December 2026 have higher walls and no such number */ const range = R.tall && mountainRange(R, coastal);
  // terrain: rising from a western coast to eastern hills
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x;
    let e = (x / S) * .75 + fbm(x / 13, y / 13, seed, 5) * .7 - .25 + Math.max(0, fbm(x / 7, y / 7, seed + 5, 3) - .55) * 1.1;
    // a main valley winds from the eastern heights to the coast, so side streams gather into one river
    const ax = S * ((range ? .66 : .5) + (fbm(x / 22, 3.7, seed + 21, 3) - .5) * (range ? .5 : 1.1)), dv = Math.min(1, Math.abs(y - ax) / (S * .42));
    e += .22 * Math.pow(dv, 1.2) - .11;
    // mountains rise in the east: ridged crests where the rain falls hardest and the springs begin
    const ridge = 1 - Math.abs(2 * fbm(x / 8, y / 8, seed + 33, 4) - 1), east = clamp((x / S - .6) * 2.5, 0, 1);
    e += east * (.06 + .7 * ridge * ridge) * (.45 + .55 * dv) * (range ? .25 : 1);
    // the valley's rim: hills close it to the north, south and east, so its water leaves by the coast
    const rim = Math.min(y, S - 1 - y, S - 1 - x, coastal ? S : x);
    e += .12 * Math.pow(clamp(1 - rim / 7, 0, 1), 2);
    if (range) e = range(x, y, e);
    if (!coastal) e += .25;
    R.elev[i] = e;
  }
  const seaLevel = .12;
  for (let i = 0; i < N; i++) if (R.elev[i] < seaLevel) R.type[i] = 1;
  // remove tiny inland "seas": keep only sea connected to the west edge
  { const keep = new Uint8Array(N), st = [];
    for (let y = 0; y < S; y++) if (R.type[y * S] === 1) { keep[y * S] = 1; st.push(y * S); }
    while (st.length) { const i = st.pop(), x = i % S, y = (i / S) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= S || ny >= S) continue; const j = ny * S + nx; if (R.type[j] === 1 && !keep[j]) { keep[j] = 1; st.push(j); } } }
    for (let i = 0; i < N; i++) if (R.type[i] === 1 && !keep[i]) { R.type[i] = 0; R.elev[i] = seaLevel + .01; } }
  // priority flood: fill pits, give every land tile a downstream neighbour
  const filled = Float64Array.from(R.elev), seen = U8(), heap = [];
  const push = (i, e) => { heap.push([e, i]); let k = heap.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
  for (let i = 0; i < N; i++) { const x = i % S, y = (i / S) | 0;
    if (R.type[i] === 1) { R.down[i] = -2; seen[i] = 1; push(i, filled[i]); }
    else if (x === 0 || y === 0 || x === S - 1 || y === S - 1) { R.down[i] = -1; seen[i] = 1; push(i, filled[i]); } }
  const order = [];
  while (heap.length) { const [e, i] = pop(); order.push(i); const x = i % S, y = (i / S) | 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= S || ny >= S) continue; const j = ny * S + nx; if (seen[j]) continue; seen[j] = 1; filled[j] = Math.max(R.elev[j], e + 1e-5); R.down[j] = i; push(j, filled[j]); } }
  // hollows the flood had to fill hold standing water: lakes (river water that lies still)
  R.lake = U8();
  { const deep = U8(); for (let i = 0; i < N; i++) if (R.type[i] === 0 && filled[i] - R.elev[i] > .035) deep[i] = 1;
    const done = U8(), lakes = [];
    for (let i = 0; i < N; i++) { if (!deep[i] || done[i]) continue; const grp = [i], st = [i]; done[i] = 1;
      while (st.length) { const k = st.pop(), x = k % S, y = (k / S) | 0;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= S || ny >= S) continue; const j = ny * S + nx; if (deep[j] && !done[j]) { done[j] = 1; grp.push(j); st.push(j); } } }
      if (grp.length >= 6) lakes.push(grp); }
    // most hollows hold no open lake: at most one, the deepest and widest; the others are bogs (see marsh below)
    lakes.sort((a, b) => b.length - a.length); for (const grp of lakes.slice(0, 1)) for (const k of grp) R.lake[k] = 1; }
  R.marsh = U8(); const pit = Float64Array.from(filled, (f, i) => f - R.elev[i]);
  for (let i = 0; i < N; i++) R.elev[i] = filled[i];
  for (let i = 0; i < N; i++) R.acc[i] = 1;
  for (let k = order.length - 1; k >= 0; k--) { const i = order[k]; const d = R.down[i]; if (d >= 0) R.acc[d] += R.acc[i]; }
  // Rivers: one main river drains the valley; side streams become rivers only with a big catchment. Smaller ones
  // are brooks (drawn, walkable) or nothing at all: on 6 km of land you rarely meet more than one river.
  { let out = -1; for (let i = 0; i < N; i++) { if (R.type[i] !== 0) continue; const d = R.down[i]; if ((d === -1 || (d >= 0 && R.type[d] === 1)) && (out < 0 || R.acc[i] > R.acc[out])) out = i; }
    for (let j = out, n = 0; j >= 0 && R.acc[j] >= CFG.MAIN_ACC && n < N; n++) { R.type[j] = 2; let up = -1; for (const k of nbrs8(R, j)) if (R.down[k] === j && R.type[k] === 0 && (up < 0 || R.acc[k] > R.acc[up])) up = k; j = up; }
    R.mainOut = out; }
  // in the mountains a stream that gathers much rain on the heights before it falls into the valley stays a river all the way
  if (range) { const falls = []; for (let i = 0; i < N; i++) { const d = R.down[i]; if (R.type[i] === 0 && d >= 0 && R.acc[i] >= CFG.BROOK_ACC * 1.3 && R.elev[i] - R.elev[d] > CLIFF) falls.push(i); }
    falls.sort((a, b) => R.acc[b] - R.acc[a]); let n = 0; for (const f of falls) { if (R.type[f] !== 0) continue; if (++n > 2) break;
      for (let j = f; j >= 0 && R.type[j] === 0; j = R.down[j]) R.type[j] = 2;
      for (let j = f, q = 0; q < N; q++) { let up = -1; for (const k of nbrs8(R, j)) if (R.down[k] === j && R.type[k] === 0 && (up < 0 || R.acc[k] > R.acc[up])) up = k; if (up < 0 || R.acc[up] < CFG.MAIN_ACC * 2) break; R.type[up] = 2; j = up; } } }
  for (let i = 0; i < N; i++) if (R.type[i] === 0 && (R.acc[i] > CFG.RIVER_ACC || R.lake[i])) R.type[i] = 2;
  // Swamps: shallow hollows and the flat low ground beside the river and the coast stay waterlogged. Only wet
  // climates make many of them; there water lies everywhere, in pools and channels between reeds and alders.
  { const wetK = clamp((cell.wet - .62) * 1.5, 0, 1);
    for (let i = 0; i < N; i++) { if (R.type[i] !== 0) continue; const x = i % S, y = (i / S) | 0;
      if (pit[i] > .005 && hash2(x, y, seed + 71) < .08 + .87 * wetK) { R.marsh[i] = 1; continue; }
      if (R.elev[i] > .3 || wetK <= 0) continue; let water = 9;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= S || ny >= S) continue; const j = ny * S + nx; if (R.type[j]) water = Math.min(water, Math.max(Math.abs(dx), Math.abs(dy))); }
      if (water <= 2 && fbm(x / 6, y / 6, seed + 72, 3) > 1.02 - .5 * wetK - (water === 1 ? .08 : 0)) R.marsh[i] = 1; } }
  if (cell.desert > .5) for (let i = 0; i < N; i++) if (R.type[i] === 0 && R.acc[i] < CFG.BROOK_ACC * 4) R.acc[i] = Math.min(R.acc[i], CFG.BROOK_ACC - 1); // in a desert small streams sink into the sand
  R.order = order;
  rainInit(R, cell); lushInit(R);
  // deposits and initial stores
  for (let i = 0; i < N; i++) {
    const x = i % S, y = (i / S) | 0, e = R.elev[i];
    R.airElev[((y / CFG.AIR) | 0) * AS + ((x / CFG.AIR) | 0)] += e / (CFG.AIR * CFG.AIR);
    if (R.type[i] === 1) continue;
    const hill = R.tall ? Math.max(cliffAt(R, i), clamp((e - 1.1) * 1.2, 0, 1), .5 * clamp((e - .62) * 3, 0, 1)) : clamp((e - .62) * 3, 0, 1);
    R.stone[i] = R.tall ? +(cliffAt(R, i) > .5 || e > 1.7 || (e > .72 && fbm(x / 5, y / 5, seed + 81, 2) > .56)) : e > .72 ? 1 : 0;
    R.soilW[i] = CFG.SOIL_CAP * (R.marsh[i] ? 1 : .55); R.gw[i] = 260 + 200 * (1 - hill) + (R.marsh[i] ? 300 : 0);
    const meadow = fbm(x / 9, y / 9, seed + 99, 3);
    const f = R.type[i] === 2 ? 0 : R.woodK[i] * (R.woodK[i] > .85 ? clamp((meadow - .28) * 2.2, 0, 1) : .9) * (1 - hill * .6) * (R.marsh[i] ? .2 : 1); // a bog holds only a few alders and willows
    R.bioC[i] = CFG.FOREST_K * f * (.75 + .25 * hash2(x, y, seed));
    R.bioN[i] = R.bioC[i] * 1000 / CFG.CN_BIO;
    R.litC[i] = 1 + R.bioC[i] * .06; R.litN[i] = R.litC[i] * 1000 / 50;
    R.somC[i] = (34 - hill * 16) * (.8 + .3 * f) * (.25 + .75 * R.lush[i]); R.somN[i] = R.somC[i] * 1000 / CFG.CN_SOM;
    R.minN[i] = 35;
  }
  for (let i = 0; i < N; i++) { // clay on low ground beside rivers and coast
    if (R.type[i] !== 0) continue; const x = i % S, y = (i / S) | 0; let wet = false;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= S || ny >= S) continue; if (R.type[ny * S + nx]) wet = true; }
    if (wet && R.elev[i] < .5 && hash2(x, y, seed + 3) < .45) R.clay[i] = 1;
  }
  for (let a = 0; a < AS * AS; a++) { R.vap[a] = R.climate.vin * 2; R.co2[a] = CFG.AIR_CO2; }
  let nsea = 0; for (let i = 0; i < N; i++) if (R.type[i] === 1) nsea++;
  R.sea = R.sea0 = nsea * 5000; // a 5 m deep coastal shelf per sea tile, in mm
  R.nsea = nsea;
  R.path = opts.path;
  if (opts.prehistory) { R.prehistory = true; R.set = null; prehistoryInit(R); }
  else { placeSettlement(R); makeNeighbours(R, planet); }
  R.total0 = totals(R, planet);
  // spin up the water cycle for one quiet year so rivers and groundwater settle
  const civ = R.set; R.set = null; const nbs = R.nbs; R.nbs = [];
  for (let d = 0; d < 360; d++) stepDay(R, planet, true);
  R.set = civ; R.nbs = nbs; R.day = 0; if (R.yRain) R.yRain.fill(0); R.msgs = []; R.hist = []; R.years = [];
  for (const k in R.log) R.log[k].in = R.log[k].out = 0;
  R.total0 = totals(R, planet);
  record(R, planet);
  R.reach0 = reachForest(R) || 1;
  if (opts.prehistory && !opts.empty && typeof bandInit === 'function') { bandInit(R, planet); R.total0 = totals(R, planet); }
  return R;
}

// ---- a mountain range along the north of a region: high snowy crests, below them a hanging upland where rain gathers, and
// a wall of hard rock down to the main valley. Where the upland's streams go over the edge they have eaten a hollow back
// into the wall, and there they fall. The wall is a little higher than a grown tree; beside the falls it gives way to a slope, so people can walk up.
// (It lies in the north because the map is seen from the south-east: walls that face south and east show their face.)
const CLIFF = .22; // a step higher than this from one tile to the next is a wall nobody walks up
function mountainRange(R, coastal) {
  const { S, seed } = R, M = R.tall, h = k => hash2(k, 5, seed + 300), sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const p1 = S * (.36 + .2 * h(1)), p2 = p1 + S * (.26 + .08 * h(2)), back = [5 + 3 * h(4), 3 + 2 * h(5)], broad = [4.2 + 1.6 * h(6), 3 + h(7)];
  const hollow = (x, p, k) => back[k] * Math.exp(-Math.pow((x - p) / broad[k], 4));
  return (x, y, e) => {
    const foot = S * (.4 + (fbm(x / 15, 1.3, seed + 41, 3) - .5) * .3) + (fbm(x / 2.6, 7.1, seed + 42, 2) - .5) * 2.4 - hollow(x, p1, 0) - hollow(x, p2, 1), d = foot - y; // tiles into the range
    const side = sm((x / S - .1) / .16), off = Math.min(Math.abs(x - p1) - broad[0], Math.abs(x - p2) - broad[1]), w = 1.1 + 13 * sm((off - 1.5) / 4) + (1 - side) * 7; // the wall stands only round the falls: beside it the same hill is a gentle slope
    const up = sm(d / w), inn = clamp((d - w) / 6, 0, 1), low = Math.min(e, .2 + e * .55); // the valley floor lies low and even
    const bowl = Math.min(Math.abs(x - p1) * .016, .1 + Math.abs(x - p2) * .016), ridge = 1 - Math.abs(2 * fbm(x / 9, y / 9, seed + 43, 4) - 1);
    const crest = sm((d - 8 - 3 * fbm(x / 6, 2.2, seed + 44, 2)) / 17) * (.5 + .9 * ridge * ridge);
    const spur = .1 * sm((d + 6) / 6) * (1 - up); // scree and foothills under the wall
    return low + side * (spur + up * (.62 + .18 * M + .08 * inn) + up * (bowl * inn + clamp(d, 0, 30) * .006 + (e - low) * .25) + crest * M); };
}
// how much of a wall a tile is, 0 to 1: from the height of its steepest step
function cliffAt(R, i) {
  let C = R._cliff; if (!C) { C = R._cliff = new Float32Array(R.N); const S = R.S; for (let k = 0; k < R.N; k++) { const x = k % S; let m = 0; for (const j of [x ? k - 1 : -1, x < S - 1 ? k + 1 : -1, k - S, k + S]) if (j >= 0 && j < R.N) m = Math.max(m, Math.abs(R.elev[k] - R.elev[j])); C[k] = clamp((m - .13) / .14, 0, 1); } }
  return C[i];
}
const isStony = (R, i) => !!R.stone[i] || (!R.tall && R.elev[i] > .72);
// where rivers and brooks fall over a wall: [upper tile, lower tile, height, rain area above], the greatest first
function fallsOf(R) {
  if (R._falls) return R._falls; const L = [];
  for (let i = 0; i < R.N; i++) { const d = R.down[i]; if (R.type[i] === 1 || d < 0 || R.acc[i] < CFG.BROOK_ACC || R.elev[i] - R.elev[d] < CLIFF * .8) continue; L.push([i, d, R.elev[i] - R.elev[d], R.acc[i]]); }
  return R._falls = L.sort((a, b) => b[2] * b[3] - a[2] * a[3]);
}
// spray, floods and falling stones keep the ground before a big waterfall open: grass, few trees
function sprayOpen(R, i) { const S = R.S, x = i % S, y = (i / S) | 0; for (const [, d, , acc] of fallsOf(R)) { if (acc < CFG.BROOK_ACC * 1.5) continue; const dx = x - d % S, dy = y - ((d / S) | 0); if (Math.abs(dx - dy) <= 3 && dx + dy >= -2 && dx + dy <= 5) return .08; } return 1; }

// ---- the rain of a region. The west wind brings the vapour, it rains out over high ground first, and what the plants and
// the sea give back rains again further on. This reckons the usual pattern, and how much must blow in for the year's rain
function rainInit(R, cell) {
  const { S, N, AS } = R, A = CFG.AIR, cl = R.climate, E = new Float64Array(AS * AS), sea = new Float64Array(AS * AS); let se = 0; for (let k = 0; k < 12; k++) se += dryOf(cl.baseT - cl.amp * Math.cos(k / 6 * Math.PI)) / 12;
  for (let i = 0; i < N; i++) { E[airOf(R, i)] += R.elev[i] / (A * A); if (R.type[i] === 1) sea[airOf(R, i)] += se * 1.1; }
  const run = (vin, s) => { const v = new Float64Array(AS * AS), P = new Float64Array(AS * AS); for (let t = 0; t < 90; t++) { for (let ay = 0; ay < AS; ay++) v[ay * AS] += vin;
    for (let a = 0; a < AS * AS; a++) { P[a] = v[a] * cl.fall[0] * (1 + cl.fall[1] * clamp(E[a], 0, 1.4)); v[a] += s * sea[a] - P[a] * .35 / 1; }
    for (let ay = 0; ay < AS; ay++) for (let ax = AS - 1; ax >= 0; ax--) { const a = ay * AS + ax, m = v[a] * .5; v[a] -= m; if (ax < AS - 1) v[a + 1] += m; } } return P.map(p => p / (A * A)); };
  const one = run(1, 0), own = run(0, 1), mean = P => P.reduce((a, v) => a + v, 0) / P.length, want = cell.rain / 360;
  cl.vin = Math.max(want * .3, want - mean(own)) / mean(one); R.yRain = new Float32Array(N); R.rainY = new Float32Array(N); // rainY: the rain a tile is used to, mm a year
  for (let i = 0; i < N; i++) R.rainY[i] = (one[airOf(R, i)] * cl.vin + own[airOf(R, i)]) * 360;
  cl.rain = cell.rain; const m = cell.rain / dryYear(cl.baseT, cl.amp); // when it rains: all year near the poles, the equator and in wet lands; mostly in summer in hot half-dry lands; in winter in mild ones
  [cl.sAmp, cl.sPeak] = m > .6 ? [.2, 60] : cl.baseT > 19.5 ? [.75, 135] : cl.baseT > 11 ? [.7, 315] : [.35, 110];
}
const tileT = (R, i, T) => T - LAPSE * (R.elev[i] - .7); // the higher, the colder
// ---- what each tile can carry, from its own warmth and water. lush: grass and herbs, woodK: share of a full forest, arid and
// chill: how much of it is bare for want of water or of warmth, root: water within reach of roots beside a river, brook or bog
function lushInit(R) {
  const { S, N } = R, D = new Uint8Array(N).fill(9), q = []; for (const k of ['lush', 'woodK', 'arid', 'chill', 'root']) R[k] = new Float32Array(N);
  for (let i = 0; i < N; i++) if (R.type[i] === 2 || R.marsh[i] || (R.type[i] === 0 && R.acc[i] >= CFG.BROOK_ACC)) { D[i] = 0; q.push(i); }
  for (let h = 0; h < q.length; h++) { const i = q[h]; if (D[i] >= 2) continue; for (const j of nbrs8(R, i)) if (R.type[j] === 0 && D[j] > D[i] + 1) { D[j] = D[i] + 1; q.push(j); } }
  for (let i = 0; i < N; i++) R.root[i] = [1, .8, .2][D[i]] || 0;
  lushStep(R, 1);
}
function lushStep(R, k) { // k: how far the plants' limits move towards what the climate now allows
  const { S, N, seed } = R, cl = R.climate, T0 = cl.baseT + cl.trendT; let ar = 0, ch = 0, tr = 0, n = 0;
  for (let i = 0; i < N; i++) { if (R.type[i] === 1) continue; const x = i % S, y = (i / S) | 0, T = tileT(R, i, T0), rag = fbm(x / 3, y / 3, seed + 55, 2);
    const L = plantLife(T, cl.amp, R.rainY[i] / dryYear(T, cl.amp) + R.root[i] * .4 * rag), soil = R.tall ? clamp((2.3 - R.elev[i]) * 2, 0, 1) * (1 - .93 * cliffAt(R, i)) : clamp((1.75 - R.elev[i]) * 2.5, 0, 1); // the steepest heights are bare rock
    // half-dry and half-cold land is not thin forest everywhere but groves with open ground between them
    const c = L.tree * soil, grove = clamp((fbm(x / 9, y / 9, seed + 99, 3) - .25) * 2, 0, 1);
    let wood = c > .9 ? c : R.root[i] > .5 && c < .5 ? c * clamp((rag - .45) * 5, .05, .9) : /* a thin line of trees along the water */ clamp((grove - 1 + c) * 5, 0, 1) * (.3 + .7 * c);
    if (R.tall) wood *= sprayOpen(R, i);
    R.woodK[i] += (wood - R.woodK[i]) * k; R.lush[i] += (Math.max(.02, L.lush * (.3 + .7 * soil)) - R.lush[i]) * k; R.arid[i] += (L.arid - R.arid[i]) * k; R.chill[i] += (L.chill - R.chill[i]) * k;
    if (R.type[i] === 0) { n++; ar += R.arid[i]; ch += R.chill[i]; tr += c; } }
  cl.desert = ar / n; cl.tundra = ch / n; cl.tree = tr / n;
}
function lushYear(R) { for (let i = 0; i < R.N; i++) R.rainY[i] += (R.yRain[i] - R.rainY[i]) * .2; R.yRain.fill(0); lushStep(R, .2); } // the rain that really fell changes what can grow: fewer trees, less vapour, less rain downwind
// why a place looks as it does, in words
function climateWhy(R, i) {
  if (!R.woodK || R.type[i] !== 0) return ''; const wet = R.root[i] > .5, high = R.elev[i] > 1.05;
  if (R.tall && cliffAt(R, i) > .6) return 'A wall of rock: only a few plants hold on in its cracks.';
  if (R.chill[i] > .6) return high ? 'Too cold up here for trees: the higher, the colder.' : 'The summer is too short and cool for trees.';
  if (R.arid[i] > .6) return 'Hardly any rain, and the sun dries it up at once: almost nothing grows.';
  if (wet && R.climate.desert > .4) return 'Green only because roots reach the water close by.';
  if (R.woodK[i] < .15) return R.elev[i] > 1.45 ? 'Bare rock, too steep to hold soil.' : 'Enough rain for grass, not enough for trees.';
  if (R.woodK[i] < .6) return 'Just enough water for groves of trees.';
  return 'Warm and wet enough for forest.';
}
function treeLine(e) { return clamp((1.22 - e) * 3.5, 0, 1); } // high on the mountains trees thin out, then give way to bare rock
function nbrs8(R, i) { const S = R.S, x = i % S, y = (i / S) | 0, out = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < S && ny < S) out.push(ny * S + nx); } return out; }
const dist = (R, a, b) => Math.hypot(a % R.S - b % R.S, ((a / R.S) | 0) - ((b / R.S) | 0));
const airOf = (R, i) => (((i / R.S) | 0) / CFG.AIR | 0) * R.AS + ((i % R.S) / CFG.AIR | 0);

function placeSettlement(R) {
  const S = R.S; let best = -1, bs = -1e9;
  for (let i = 0; i < R.N; i++) {
    if (R.type[i] !== 0) continue; const x = i % S, y = (i / S) | 0;
    if (x < 6 || y < 8 || x > S - 14 || y > S - 8) continue;
    let river = 0, forest = 0, clay = 0;
    for (const j of nbrs8(R, i)) if (R.type[j] === 2) river = 1;
    for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= S || ny >= S) continue; const j = ny * S + nx; forest += R.bioC[j]; clay += R.clay[j]; }
    const sc = river * 30 + forest / 120 + Math.min(clay, 6) * 2 - R.elev[i] * 40 - Math.abs(x - S * .4) * .4;
    if (sc > bs) { bs = sc; best = i; }
  }
  const s = R.set = {
    idx: best, pop: 42, foodC: 4.5, foodN: 4.5 * 1000 / CFG.CN_CROP, wood: 3, structC: 0, charcoalC: 0,
    clay: 60, stone: 20, ore: 0, ceramics: 0, copper: 0,
    alloc: { farm: .5, wood: .32, gather: .18 }, policy: { selective: true, manure: true, trade: true },
    fields: [], houses: [best], cutYear: 0, regrowYear: 0, cutDist: 0, fed: 1, warmth: 1, watered: 1,
    reachList: [], wells: [best, ...nbrs8(R, best)], oreIdx: -1, clayD: 99, stoneD: 99, dead: false, goals: {},
  };
  R.bld[best] = 1;
  const all = [];
  for (let i = 0; i < R.N; i++) { const d = dist(R, i, best); if (d <= CFG.REACH && R.type[i] !== 1) all.push([d, i]); }
  all.sort((a, b) => a[0] - b[0]);
  s.reachList = all; for (const [d, i] of all) if (d <= 10) R.reach[i] = 1;
  for (const [d, i] of all) { if (R.clay[i] && d < s.clayD) s.clayD = d; if (R.stone[i] && d < s.stoneD) s.stoneD = d; }
  // a copper outcrop (malachite) on rising ground, 8 to 16 tiles away
  let ob = -1, os = -1;
  for (let i = 0; i < R.N; i++) { if (R.type[i] !== 0) continue; const d = dist(R, i, best); if (d < 8 || d > 16) continue; const sc = R.elev[i] + hash2(i, 7, R.seed) * .3; if (sc > os) { os = sc; ob = i; } }
  if (ob >= 0) { R.ore[ob] = 400; s.oreIdx = ob; s.oreD = dist(R, ob, best); R.stone[ob] = 1; if (s.oreD < s.stoneD) s.stoneD = s.oreD; }
  // first houses, then fields on the nearest open land around them
  for (const j of nbrs8(R, best)) { if (s.houses.length >= 5) break; if (R.type[j] === 0 && !R.ore[j]) { s.houses.push(j); R.bld[j] = 1; clearTile(R, j, false); } }
  for (const [d, i] of all) { if (s.fields.length >= 8) break; if (R.bld[i] || R.type[i] !== 0 || R.stone[i] || R.ore[i]) continue; makeField(R, i, true); }
}
function clearTile(R, i, toWood) { // fell everything on a tile
  const c = R.bioC[i]; if (c <= 0) return 0;
  const s = R.set;
  R.bioC[i] = 0; R.litN[i] += R.bioN[i]; R.bioN[i] = 0;
  if (toWood && s) { s.wood += c * .7; R.litC[i] += c * .3; } else R.litC[i] += c;
  R.stump[i] = 1; return c;
}
function makeField(R, i, quiet) {
  const s = R.set; if (R.field[i] || R.type[i] !== 0 || R.bld[i]) return false;
  clearTile(R, i, true); R.field[i] = 1; s.fields.push(i); R.reserve[i] = 0; return true;
}
function removeField(R, i) {
  const s = R.set; if (!R.field[i]) return; R.field[i] = 0; s.fields = s.fields.filter(j => j !== i);
  R.litC[i] += R.cropC[i]; R.litN[i] += R.cropN[i]; R.cropC[i] = R.cropN[i] = 0;
}

function makeNeighbours(R, planet) {
  const c = planet.cells[R.ci], W = planet.W, H = planet.H;
  const cand = [[0, -1, 'north'], [1, 0, 'east'], [0, 1, 'south']];
  const names = ['Hollin Vale', 'Sorrow Ridge', 'Amberfield'];
  let k = 0;
  for (const [dx, dy, dir] of cand) {
    const nx = (c.x + dx + W) % W, ny = c.y + dy; if (ny < 0 || ny >= H) continue;
    const n = planet.cells[ny * W + nx]; if (!n.land || n.ice) continue;
    const greedy = R.nbs.length === 0; // the first neighbour overcuts, the second is careful
    const forest0 = 4096 * 16 * (.5 + n.forest * .6);
    R.nbs.push({ name: names[k++], dir, ci: n.i, forest: forest0, forest0, pop: greedy ? 300 : 90, foodC: 20, greed: greedy ? 3 : .8, stress: 0, alive: true, raids: 0, traded: 0 });
    n.ai = R.nbs[R.nbs.length - 1].name;
    if (R.nbs.length >= 2) break;
  }
}

// ---------------------------------------------------------------- accounting
function totals(R, planet) {
  let W = R.sea, C = 0, N = 0;
  for (let i = 0; i < R.N; i++) {
    W += R.sw[i] + R.soilW[i] + R.gw[i];
    C += R.bioC[i] + R.litC[i] + R.somC[i] + R.cropC[i];
    N += R.bioN[i] + R.litN[i] + R.somN[i] + R.minN[i] + R.cropN[i];
  }
  for (let a = 0; a < R.vap.length; a++) { W += R.vap[a]; C += R.co2[a]; }
  C += planet.dco2;
  if (R.prehistory) { for (let i = 0; i < R.N; i++) { C += R.herbC[i]; N += R.herbN[i]; } for (const h of R.herds) C += h.C; for (const p of R.preds || []) C += p.C; for (const f of R.birds || []) C += f.C; C += R.fishC + (R.band ? R.band.C : 0) + (R.left ? R.left.C : 0); }
  const s = R.set; if (s) { C += s.wood + s.foodC + s.structC + s.charcoalC; N += s.foodN; }
  return { W, C, N };
}
function drift(R, planet) {
  const t = totals(R, planet), o = R.total0, L = R.log;
  return { W: t.W - (o.W + L.W.in - L.W.out), C: t.C - (o.C + L.C.in - L.C.out), N: t.N - (o.N + L.N.in - L.N.out), t };
}
function flowAdd(R, k, v) { R.flowsYear[k] = (R.flowsYear[k] || 0) + v; }

// ---------------------------------------------------------------- daily step
function stepDay(R, planet, spinup) {
  const S = R.S, N = R.N, AS = R.AS, A = CFG.AIR, cl = R.climate, cap = CFG.SOIL_CAP;
  const doy = R.day % CFG.YEAR;
  if (doy === 0 && !spinup) newYear(R, planet);
  R.spinup = !!spinup;
  const T = cl.baseT + cl.trendT - cl.amp * Math.cos(2 * Math.PI * (doy + 60) / 360);
  const E0 = clamp(.16 * (T + 4), .15, 6);
  R.T = T; R.E0 = E0;
  const season = cl.sPeak == null ? 1 + .3 * Math.sin(2 * Math.PI * (doy + 30) / 360) : 1 + cl.sAmp * Math.cos(2 * Math.PI * (doy - cl.sPeak) / 360); // when in the year the rain falls
  const rainFac = season * cl.yearRain * (1 + cl.trendRain);
  // 1. vapour blows in from the west edge (logged boundary flow)
  for (let ay = 0; ay < AS; ay++) { const v = cl.vin * rainFac; R.vap[ay * AS] += v; R.log.W.in += v; }
  // 2. rain falls from each air cell, more over high ground
  R.fRain.fill(0); let rainSum = 0;
  for (let a = 0; a < AS * AS; a++) {
    const r = (cl.fall ? cl.fall[0] * (1 + cl.fall[1] * clamp(R.airElev[a], 0, 1.4)) : .16 * (1 + 1.1 * clamp(R.airElev[a], 0, 1))) * (cl.drought ? .75 : 1) * (R.drought && typeof droughtRain === 'function' ? droughtRain(R, a) : 1);
    const tot = R.vap[a] * r; R.vap[a] -= tot; const per = tot / (A * A);
    const ax = a % AS, ay = (a / AS) | 0;
    for (let ty = 0; ty < A; ty++) for (let tx = 0; tx < A; tx++) {
      const i = (ay * A + ty) * S + ax * A + tx;
      if (R.type[i] === 1) R.sea += per; else { R.sw[i] += per; R.fRain[i] = per; if (R.yRain) R.yRain[i] += per; }
      rainSum += per;
    }
  }
  R.rainToday = rainSum / N;
  // 3. land water: infiltration, evaporation, transpiration, percolation, groundwater
  const nsw = new Float64Array(N), ngw = new Float64Array(N);
  for (let i = 0; i < N; i++) {
    if (R.type[i] === 1) continue;
    const a = airOf(R, i);
    const cover = R.field[i] ? clamp(R.cropC[i] / .6, 0, 1) * .7 : clamp(R.bioC[i] / CFG.FOREST_K, 0, 1);
    const litCover = clamp(R.litC[i] / 4, 0, 1);
    let sw = R.sw[i], soil = R.soilW[i];
    const inf = Math.min(sw, 28 * (.3 + .5 * cover + .2 * litCover), cap - soil); sw -= inf; soil += inf; R.fInf[i] = inf;
    const ev = Math.min(sw, E0 * (R.type[i] === 2 ? 1 : .8)); sw -= ev;
    const es = Math.min(soil, .3 * E0 * (soil / cap) * (1 - cover)); soil -= es;
    const tr = Math.min(soil, E0 * .95 * cover * Math.min(1, soil / (.45 * cap)) * (T > 3 ? 1 : .2)); soil -= tr;
    R.vap[a] += ev + es + tr; R.fET[i] = ev + es + tr;
    const perc = .016 * soil; soil -= perc; R.fPerc[i] = perc;
    let gw = R.gw[i] + perc;
    const d = R.down[i];
    if (R.type[i] === 2) { const bf = .02 * gw; gw -= bf; sw += bf; }
    else { const lat = .004 * gw; gw -= lat; if (d >= 0 && R.type[d] !== 1) ngw[d] += lat; else if (d >= 0) R.sea += lat; else { R.log.W.out += lat; flowAdd(R, 'Groundwater leaving region', lat); } }
    // a lake holds its water and lets a little run on each day, more when it is full
    if (R.lake && R.lake[i]) { const keep = Math.min(sw * .94, 4000); nsw[i] += keep; sw -= keep; }
    // runoff to the downstream tile (river water travels one tile a day)
    R.fRun[i] = R.type[i] === 2 ? 0 : sw;
    if (d >= 0 && R.type[d] !== 1) nsw[d] += sw; else if (d >= 0) R.sea += sw; else { R.log.W.out += sw; flowAdd(R, 'River and runoff leaving region', sw); }
    R.soilW[i] = soil; R.gw[i] = gw;
  }
  for (let i = 0; i < N; i++) { if (R.type[i] === 1) continue; R.sw[i] = nsw[i]; R.gw[i] += ngw[i]; }
  // 4. the sea evaporates and exchanges with the open ocean (logged)
  for (let i = 0; i < N; i++) if (R.type[i] === 1) { const e = E0 * 1.1; R.sea -= e; R.vap[airOf(R, i)] += e; }
  const ex = .02 * (R.sea0 - R.sea); R.sea += ex; if (ex > 0) R.log.W.in += ex; else R.log.W.out -= ex;
  // 5. wind carries vapour east; what leaves the east edge is logged
  for (let ay = 0; ay < AS; ay++) {
    const row = ay * AS; const mv = new Float64Array(AS);
    for (let ax = 0; ax < AS; ax++) mv[ax] = R.vap[row + ax] * .5;
    for (let ax = 0; ax < AS; ax++) R.vap[row + ax] -= mv[ax];
    for (let ax = 0; ax < AS - 1; ax++) R.vap[row + ax + 1] += mv[ax];
    R.log.W.out += mv[AS - 1];
  }
  // 6. carbon and nitrogen
  const tl = clamp((T - 2) / 14, 0, 1), dtl = clamp((T + 5) / 25, 0, 1.3);
  let regrow = 0;
  const growing = T > 8 && doy >= 20 && doy <= 200;
  for (let i = 0; i < N; i++) {
    if (R.type[i] === 1) continue;
    const a = airOf(R, i), soil = R.soilW[i];
    const lush = R.lush ? R.lush[i] : 1, wl = Math.max(clamp(soil / (.4 * cap), 0, 1), R.root ? R.root[i] * .7 : 0); // roots beside water reach it
    let g = 0;
    if (R.field[i]) {
      if (growing && R.cropC[i] < .9) {
        g = .0062 * tl * wl; const need = g * 1000 / CFG.CN_CROP, availN = R.minN[i] * .3;
        if (need > availN) g = availN * CFG.CN_CROP / 1000;
        R.cropC[i] += g; R.cropN[i] += g * 1000 / CFG.CN_CROP; R.minN[i] -= g * 1000 / CFG.CN_CROP; R.co2[a] -= g;
      }
      if (doy === 210) { // harvest
        const s = R.set;
        if (R.onHarvest) R.onHarvest(i);
        else if (s && R.worked[i]) { s.foodC += R.cropC[i]; s.foodN += R.cropN[i]; s.harvestYear = (s.harvestYear || 0) + R.cropC[i]; }
        else { R.litC[i] += R.cropC[i]; R.litN[i] += R.cropN[i]; }
        R.cropC[i] = 0; R.cropN[i] = 0;
      }
    } else if (R.type[i] === 0 && !R.bld[i]) {
      const b = R.bioC[i], K = CFG.FOREST_K * (R.stone[i] ? .6 : 1) * (R.woodK ? R.woodK[i] : treeLine(R.elev[i]));
      if (b < K) {
        let nb = 0; for (const j of [i - 1, i + 1, i - S, i + S]) if (j >= 0 && j < N) nb += R.bioC[j];
        const seedRain = .0006 + .004 * clamp(nb / (4 * CFG.FOREST_K), 0, 1);
        const back = R.scar && R.scar[i] > .25 && R.day - R.char[i] < 7200 ? R.scar[i] * clamp(1 - b / (K * .5), 0, 1) : 0; // burnt land: living roots shoot again, and young trees stand in full sun on fresh ash
        g = ((.15 / 360) * b * (1 - b / K) * (1 + back) + seedRain + .0035 * back) * tl * wl;
        const need = g * 1000 / CFG.CN_BIO, availN = R.minN[i] * .2;
        if (need > availN) g = availN * CFG.CN_BIO / 1000;
        R.bioC[i] += g; R.bioN[i] += g * 1000 / CFG.CN_BIO; R.minN[i] -= g * 1000 / CFG.CN_BIO; R.co2[a] -= g;
        if (R.reach[i]) regrow += g;
        if (R.bioC[i] > 6) R.stump[i] = 0;
      }
      const die = R.tr ? .009 / 360 : .025 / 360 + (R.woodK && b > K ? .25 / 360 * (1 - K / b) : 0), m = R.bioC[i] * die, mn = R.bioN[i] * die; // leaves and twigs that drop; whole trees die one by one in trees.js, also where it has become too dry or cold for so many
      R.bioC[i] -= m; R.bioN[i] -= mn; R.litC[i] += m; R.litN[i] += mn;
    }
    if (R.prehistory && R.type[i] === 0 && !R.field[i]) { // grasses and herbs on open ground
      const open = 1 - clamp(R.bioC[i] / CFG.FOREST_K, 0, 1);
      if (growing && R.herbC[i] < 1.2 * lush) { let h = (.006 * tl * wl * open * (1 - R.herbC[i] / (1.2 * lush)) + .00005) * lush; const need = h * 1000 / 25, av = R.minN[i] * .2; if (need > av) h = av * 25 / 1000; R.herbC[i] += h; R.herbN[i] += h * 40; R.minN[i] -= h * 40; R.co2[a] -= h; }
      if (doy > 230 || T < 0) { const d = R.herbC[i] * .015, dn = R.herbN[i] * .015; R.herbC[i] -= d; R.herbN[i] -= dn; R.litC[i] += d; R.litN[i] += dn; }
    }
    R.fGrow[i] = g;
    const wf = .3 + .7 * soil / cap, till = R.field[i] ? 1.6 : 1;
    const kl = .35 / 360 * dtl * wf * till * (R.snag && R.snag[i] ? 1 - .75 * clamp(R.snag[i] / Math.max(.1, R.litC[i]), 0, 1) : 1), dl = R.litC[i] * kl, dln = R.litN[i] * kl;
    R.litC[i] -= dl; R.somC[i] += .35 * dl; R.co2[a] += .65 * dl; R.litN[i] -= dln; R.somN[i] += dln;
    const ks = .012 / 360 * dtl * wf * till, ds = R.somC[i] * ks, dsn = R.somN[i] * ks;
    R.somC[i] -= ds; R.co2[a] += ds; R.somN[i] -= dsn; R.minN[i] += dsn;
    const fix = 6 / 360; R.minN[i] += fix; R.log.N.in += fix;
    const leach = R.minN[i] * .6 * R.fPerc[i] / Math.max(soil + R.fPerc[i], 1);
    R.minN[i] -= leach; R.log.N.out += leach; flowAdd(R, 'Nitrate leached', leach);
    if (R.fRun[i] > .5) {
      const cover = R.field[i] ? clamp(R.cropC[i] / .6, 0, 1) * .7 : clamp(R.bioC[i] / CFG.FOREST_K, 0, 1);
      if (cover < .4) {
        const fr = Math.min(.02, .00018 * R.fRun[i] * (1 - cover / .4));
        const c = R.somC[i] * fr, n1 = R.somN[i] * fr, n2 = R.minN[i] * fr;
        R.somC[i] -= c; R.somN[i] -= n1; R.minN[i] -= n2;
        R.log.C.out += c; R.log.N.out += n1 + n2; flowAdd(R, 'Topsoil carbon eroded', c); flowAdd(R, 'Topsoil nitrogen eroded', n1 + n2);
      }
    }
  }
  if (R.prehistory) prehistoryStep(R, T, doy);
  // 7. local air mixes with the planet's air (both are counted stores)
  const eq = CFG.AIR_CO2 * (1 + planet.dco2 / planet.co2_0);
  for (let a = 0; a < AS * AS; a++) { const d = (eq - R.co2[a]) * .3; R.co2[a] += d; planet.dco2 -= d; }
  if (!spinup) {
    civStep(R, planet, regrow);
    for (const m of R.machines) { m.firedToday = 0; if (m.repeat && !m.cracked && R.set && !R.set.dead) autoRun(R, m); }
    if (doy % 30 === 0) neighbourStep(R, planet);
    if (doy % 30 === 15) record(R, planet);
    if (!R.prehistory) checkGoals(R); else if (typeof bandStep === 'function') { try { bandStep(R, planet); } catch (e) { R.lastErr = e; if (typeof console !== 'undefined') console.error(e); } } // one broken part of the day must not stop the clock
  }
  R.day++;
  if (!spinup && R.band && planet.lands && typeof landsStep === 'function') landsStep(R, planet); // the lands they left live on (land.js)
}

function newYear(R, planet) {
  const cl = R.climate, s = R.set, y = R.day / 360;
  if (R.yRain) lushYear(R);
  if (R.prehistory && R.band) R.band.yearLog = [];
  if (y > 0 && s) {
    R.years.push({ year: y, cut: s.cutYear, regrow: s.regrowYear, harvest: s.harvestYear || 0, rain: R.rainYear || 0, drought: cl.drought });
    s.cutYear = 0; s.regrowYear = 0; s.harvestYear = 0;
  }
  R.rainYear = 0; R.flowsYear = {};
  cl.trendT += .012; cl.trendRain -= .003; // slow regional drying and warming
  cl.drought = y > 2 && R.rnd() < .14;
  cl.yearRain = cl.drought ? .55 : .9 + .2 * R.rnd();
  if (cl.drought) msg(R, 'Drought year: the westerlies are dry. Rivers and harvests will suffer.', 'warn');
  planet.year = y;
}
function msg(R, t, k = 'info') { // the same note again within the last few is counted, not repeated
  const same = R.msgs.slice(0, 6).find(m => m.t === t); if (same) { R.msgs.splice(R.msgs.indexOf(same), 1); same.n = (same.n || 1) + 1; same.day = R.day; R.msgs.unshift(same); return; }
  R.msgs.unshift({ day: R.day, t, k }); if (R.msgs.length > 60) R.msgs.pop(); }

function reachForest(R) { let f = 0; for (let i = 0; i < R.N; i++) if (R.reach[i]) f += R.bioC[i]; return f; }
function record(R, planet) {
  const s = R.set; let gw = 0, n = 0, fn = 0, nf = 0, co2 = 0;
  for (let i = 0; i < R.N; i++) { if (R.type[i] !== 0) continue; gw += R.gw[i]; n++; if (R.field[i]) { fn += R.somN[i] + R.minN[i]; nf++; } }
  for (let a = 0; a < R.co2.length; a++) co2 += R.co2[a];
  let river = 0; for (let i = 0; i < R.N; i++) if (R.type[i] === 2 && R.down[i] < 0 || (R.type[i] === 2 && R.down[i] >= 0 && R.type[R.down[i]] === 1)) river += R.sw[i];
  R.hist.push({ day: R.day, pop: s ? s.pop : 0, forest: reachForest(R), gw: gw / Math.max(n, 1), fieldN: nf ? fn / nf : 0, ppm: 280 * co2 / (CFG.AIR_CO2 * R.co2.length), food: s ? s.foodC : 0, wood: s ? s.wood : 0, river });
  if (R.hist.length > 600) R.hist.shift();
}

// ---------------------------------------------------------------- civilisation
function toolBonus(s) { const w = s.pop * .45; return 1 + .45 * clamp(s.copper / (w * .15 + 1), 0, 1); }
function civStep(R, planet, regrow) {
  const s = R.set; if (!s || s.dead) return;
  s.regrowYear += regrow;
  const T = R.T, workers = s.pop * .45, tool = toolBonus(s), a = airOf(R, s.idx);
  // farming: each farm worker tends about 1.6 ha
  const farmW = workers * s.alloc.farm; const canWork = Math.floor(farmW * 1.6 * tool);
  R.worked.fill(0); s.fields.forEach((i, k) => { if (k < canWork) R.worked[i] = 1; }); s.fieldsWorked = Math.min(canWork, s.fields.length);
  // woodcutting: walk to the nearest standing forest; farther walks bring back less
  let labour = workers * s.alloc.wood, cut = 0, lastD = 0; const keep = s.policy.selective ? 12 : 1;
  for (const [d, i] of s.reachList) {
    if (labour <= 1e-6) break;
    if (R.type[i] !== 0 || R.field[i] || R.reserve[i] || R.bld[i]) continue;
    const avail = R.bioC[i] - keep; if (avail < .4) continue;
    const per = .17 * tool / (1 + d / 7);
    const take = Math.min(avail, labour * per); labour -= take / per;
    const fr = take / R.bioC[i], n = R.bioN[i] * fr;
    R.bioC[i] -= take; R.bioN[i] -= n; R.litN[i] += n; R.litC[i] += take * .3; s.wood += take * .7; cut += take; lastD = d;
    R.fCut[i] += take; if (R.bioC[i] < 5) R.stump[i] = 1;
  }
  s.cutYear += cut; s.cutDist = lastD; s.cutToday = cut;
  // gathering clay, stone and copper ore
  const gw = workers * s.alloc.gather; const hasOre = s.oreIdx >= 0 && R.ore[s.oreIdx] > 0;
  const share = gw / (hasOre ? 3 : 2);
  s.clay += share * .4 * tool / (1 + s.clayD / 10);
  s.stone += share * .3 * tool / (1 + s.stoneD / 10);
  if (hasOre) { const o = Math.min(R.ore[s.oreIdx], share * .12 * tool / (1 + s.oreD / 10)); R.ore[s.oreIdx] -= o; s.ore += o; }
  // fire for cooking and heat
  const cold = clamp((14 - T) / 16, 0, 1);
  const demand = s.pop * .011 * (.55 + 1.3 * cold);
  const burn = Math.min(demand, s.wood); s.wood -= burn; R.co2[a] += burn; s.warmth = demand > 0 ? burn / demand : 1; s.woodDemand = demand;
  // houses hold timber: new houses as people arrive, old timber slowly rots
  const rot = s.structC * .03 / 360; s.structC -= rot; R.co2[a] += rot;
  if (s.houses.length < Math.ceil(s.pop / 7) && s.wood > 1) {
    const ring = nbrs8(R, s.houses[(s.houses.length * 7) % s.houses.length]).concat(nbrs8(R, s.idx));
    for (const j of ring) { if (R.type[j] === 0 && !R.bld[j] && !R.field[j] && !R.ore[j]) { clearTile(R, j, true); R.bld[j] = 1; s.houses.push(j); s.wood -= .8; s.structC += .8; break; } }
  }
  // food: eat, spoil, return nitrogen as manure
  const need = s.pop * .1 / 360, eat = Math.min(need, s.foodC);
  const nf = s.foodC > 0 ? s.foodN / s.foodC : 0;
  s.foodC -= eat; s.foodN -= eat * nf; R.co2[a] += eat; s.fed = need > 0 ? eat / need : 1;
  const sp = .25 / 360 * Math.max(.25, 1 - s.ceramics / (s.pop * .6 + 1));
  const spC = s.foodC * sp, spN = s.foodN * sp; s.foodC -= spC; s.foodN -= spN; R.co2[a] += spC;
  const wasteN = eat * nf + spN;
  if (s.policy.manure && s.fields.length) { const per = wasteN / s.fields.length; for (const i of s.fields) R.minN[i] += per; }
  else R.minN[s.idx] += wasteN;
  // wells draw groundwater; used water drains back to the surface
  const wneed = s.pop * .006; let wsum = 0; for (const j of s.wells) wsum += R.gw[j];
  const got = Math.min(wneed, wsum * .5);
  if (wsum > 0) for (const j of s.wells) R.gw[j] -= got * R.gw[j] / wsum;
  R.sw[s.idx] += got; s.watered = wneed > 0 ? got / wneed : 1;
  // people
  const stock = s.foodC / Math.max(need * 30, 1e-9);
  const born = (s.fed > .97 && s.warmth > .8 && s.watered > .95 && stock > 1) ? .042 / 360 : 0;
  const died = .017 / 360 + (1 - s.fed) * .7 / 360 + (1 - s.warmth) * cold * .5 / 360 + (1 - s.watered) * .8 / 360;
  s.pop *= 1 + born - died;
  if (!s.warnFood && stock < 2 && s.fed < 1) { s.warnFood = true; msg(R, 'Granaries are empty: people are going hungry.', 'bad'); }
  if (s.fed >= 1) s.warnFood = false;
  if (!s.warnCold && s.warmth < .7 && cold > .3) { s.warnCold = true; msg(R, 'Not enough firewood for the cold season.', 'bad'); }
  if (s.warmth > .95) s.warnCold = false;
  if (s.pop < 3) { s.dead = true; msg(R, 'The settlement has been abandoned. Look at the pressures to see why.', 'bad'); }
  const rf = reachForest(R) / R.reach0;
  if (!s.warnForest && rf < .5) { s.warnForest = true; msg(R, 'Half the forest within walking distance is gone. Woodcutters walk further every year.', 'warn'); }
  // stocks that are not tracked as elements decay slowly so hoarding has a cost
}

function neighbourStep(R, planet) {
  const s = R.set;
  for (const nb of R.nbs) {
    if (!nb.alive) continue;
    const regrow = nb.forest * .014 * (1 - nb.forest / nb.forest0) + nb.forest0 * .0004;
    const use = nb.pop * .011 * 30 * nb.greed;
    nb.forest = Math.max(0, nb.forest + regrow - use);
    nb.stress = clamp(1 - nb.forest / nb.forest0 - .1, 0, 1);
    const prod = nb.pop * .1 / 12 * (1.25 - nb.stress * .9);
    nb.foodC += prod - nb.pop * .1 / 12;
    if (nb.stress > .7 || nb.foodC < 0) nb.pop *= .975; else nb.pop *= 1.003;
    nb.foodC = Math.max(nb.foodC, 0);
    if (nb.pop < 10) { nb.alive = false; msg(R, `${nb.name} has collapsed. Its people have scattered.`, 'bad'); continue; }
    if (nb.stress > .55 && !nb.warned) { nb.warned = true; msg(R, `${nb.name} has stripped its own forests. Expect trouble on your ${nb.dir}ern edge.`, 'warn'); }
    // hostile: a stressed neighbour sends woodcutters into your border forest
    if (nb.stress > .55 && R.rnd() < .6) {
      let taken = 0; const S = R.S;
      for (let k = 0; k < 400 && taken < 25; k++) {
        const t = Math.floor(R.rnd() * S), dd = Math.floor(R.rnd() * 6);
        const x = nb.dir === 'east' ? S - 1 - dd : t, y = nb.dir === 'north' ? dd : nb.dir === 'south' ? S - 1 - dd : t;
        const i = y * S + x; if (R.type[i] !== 0 || R.bioC[i] < 8) continue;
        const tk = Math.min(R.bioC[i] - 3, 25 - taken), n = R.bioN[i] * tk / R.bioC[i];
        R.bioC[i] -= tk; R.bioN[i] -= n; R.litN[i] += n; R.litC[i] += tk * .3; R.stump[i] = R.bioC[i] < 5 ? 1 : 0;
        R.log.C.out += tk * .7; flowAdd(R, 'Wood taken by neighbours', tk * .7); taken += tk;
      }
      nb.forest += taken * .7; nb.raids++;
      if (taken > 0 && nb.raids % 4 === 1) msg(R, `Woodcutters from ${nb.name} took ${(taken * .7).toFixed(0)} tC of timber from your ${nb.dir}ern woods.`, 'bad');
    }
    // trade: food for ceramics, copper or timber while they have surplus
    if (s && !s.dead && s.policy.trade && nb.stress < .5 && nb.foodC > 3) {
      let pay = null;
      if (s.ceramics >= 36) { s.ceramics -= 6; pay = '6 ceramics'; }
      else if (s.copper >= 1) { s.copper -= 1; pay = '1 copper'; }
      else if (s.wood > 4) { s.wood -= .5; R.log.C.out += .5; flowAdd(R, 'Timber exported', .5); pay = 'timber'; }
      if (pay) {
        const f = pay === 'timber' ? .35 : .9; nb.foodC -= f; s.foodC += f; s.foodN += f * 1000 / CFG.CN_CROP;
        R.log.C.in += f; R.log.N.in += f * 1000 / CFG.CN_CROP; flowAdd(R, 'Grain imported', f); nb.traded += f;
      }
    } else if (s && nb.traded > 0 && nb.stress >= .5 && !nb.tradeStopped) { nb.tradeStopped = true; msg(R, `${nb.name} has no grain left to trade. Imports have stopped.`, 'bad'); }
  }
}

// ---------------------------------------------------------------- goals
const GOALS = [
  { id: 'survive5', t: 'Keep the settlement alive for 5 years', ok: R => R.day >= 1800 && !R.set.dead },
  { id: 'pottery', t: 'Fire pottery in a kiln you designed', ok: R => R.set.goals.pottery },
  { id: 'charcoal', t: 'Make charcoal (wood heated with little air)', ok: R => R.set.goals.charcoal },
  { id: 'copper', t: 'Smelt copper (needs about 1,085 °C)', ok: R => R.set.goals.copper },
  { id: 'steady', t: 'After 30 years, still 40+ people and at least half the forest within reach', ok: R => R.day >= 10800 && reachForest(R) / R.reach0 >= .5 && R.set.pop >= 40 },
];
function checkGoals(R) {
  const s = R.set; if (!s) return; s.done = s.done || {};
  for (const g of GOALS) if (!s.done[g.id] && g.ok(R)) { s.done[g.id] = R.day; msg(R, 'Goal reached: ' + g.t, 'good'); }
}
if (typeof module !== 'undefined') module.exports = { CFG, makePlanet, makeRegion, stepDay, totals, drift, suggestCell, reachForest, planetPPM, makeField, removeField, airOf, msg, toolBonus, clamp, hash2, GOALS, nbrs8, dist };

// ---------------------------------------------------------------- prehistory world: wild plants, herds, fish, flint
// Predators: which ones live in a valley depends on its climate. tmin/tmax: the region's mean temperature they live in
const PREDS = {
  wolf:   { name: 'Wolf pack', one: 'wolves', tmin: -15, tmax: 22, n: 5, C: .03, danger: .5, hurt: .45, open: .5, steals: true, col: '#8a8a86', hint: 'Hunt in packs, follow the herds, and come for meat left at camp at night.' },
  bear:   { name: 'Cave bear', one: 'a cave bear', tmin: -12, tmax: 17, n: 1, C: .025, danger: .35, hurt: .8, open: .2, steals: true, col: '#4a3424', hint: 'Lives in forest and caves. Rarely hunts people, but a bear in a cave you want is deadly.' },
  lion:   { name: 'Cave lion', one: 'a cave lion', tmin: 2, tmax: 20, n: 2, C: .022, danger: .7, hurt: .75, open: .9, col: '#c49a5a', hint: 'Stalks the open grassland and the herds on it.' },
  sabre:  { name: 'Sabre-toothed cat', one: 'a sabre-toothed cat', tmin: 9, tmax: 40, n: 1, C: .022, danger: .8, hurt: .9, open: .6, col: '#b8843e', hint: 'An ambush hunter of forest edges. Fire and many spears keep it off.' },
  hyena:  { name: 'Cave hyena pack', one: 'hyenas', tmin: 6, tmax: 40, n: 4, C: .025, danger: .4, hurt: .45, open: .8, steals: true, col: '#9a8a62', hint: 'Scavengers that raid camps for meat at night when no fire burns.' },
};
function predKindsFor(R) {
  const t = R.climate ? R.climate.baseT : 10, ks = Object.keys(PREDS).filter(k => t >= PREDS[k].tmin && t <= PREDS[k].tmax);
  ks.sort((a, b) => (b === 'wolf') - (a === 'wolf') || hash2(a.charCodeAt(0), a.charCodeAt(1), R.seed) - hash2(b.charCodeAt(0), b.charCodeAt(1), R.seed)); // wolves nearly everywhere, then a stable pick for this valley
  return ks;
}
function spawnPred(R, kind, edge) {
  const K = PREDS[kind], S = R.S; let i = -1;
  for (let t = 0; t < 600; t++) { const j = edge ? (R.rnd() < .5 ? (R.rnd() < .5 ? 0 : S - 1) * S + Math.floor(R.rnd() * S) : Math.floor(R.rnd() * S) * S + (R.rnd() < .5 ? 0 : S - 1)) : Math.floor(R.rnd() * R.N);
    if (R.type[j] !== 0) continue; if (R.band && dist(R, j, R.band.camp) < 14) continue; const open = 1 - clamp(R.bioC[j] / CFG.FOREST_K, 0, 1); if (R.rnd() > .3 + Math.abs(open - (1 - K.open)) * .7) { i = j; break; } i = j; }
  if (i < 0) return null; const p = { kind, idx: i, C: K.C, hunger: R.rnd() * .5, seen: false };
  R.preds.push(p); return p;
}
function prehistoryInit(R) {
  const S = R.S;
  for (let i = 0; i < R.N; i++) if (R.type[i] === 0) { const open = 1 - clamp(R.bioC[i] / CFG.FOREST_K, 0, 1); R.herbC[i] = (.7 * open + .05) * (R.lush ? R.lush[i] : 1); R.herbN[i] = R.herbC[i] * 40; }
  // flint nodules weather out of a few chalky hillsides
  // in two or three places (an outcrop), each a handful of tiles together, often far from the river
  const cand = []; for (let i = 0; i < R.N; i++) if (R.type[i] === 0 && R.elev[i] > .5) cand.push([hash2(i, 11, R.seed), i]);
  cand.sort((a, b) => a[0] - b[0]); const outc = [], nOut = 2 + (hash2(3, 11, R.seed) < .4 ? 1 : 0);
  for (const [, i] of cand) { if (outc.length >= nOut) break; if (outc.some(j => dist(R, i, j) < 16)) continue; outc.push(i); }
  for (const c of outc) { const x0 = c % S, y0 = (c / S) | 0; let n = 0;
    for (let r = 0; r <= 2 && n < 4; r++) for (let dy = -r; dy <= r && n < 4; dy++) for (let dx = -r; dx <= r && n < 4; dx++) { const x = x0 + dx, y = y0 + dy; if (x < 0 || y < 0 || x >= S || y >= S) continue; const j = y * S + x;
      if (R.type[j] === 0 && !R.flint[j] && R.elev[j] > .45 && hash2(j, 12, R.seed) < .7) { R.flint[j] = 1; n++; } } }
  R.herds = [];
  for (let k = 0; k < 4; k++) { let i; for (let t = 0; t < 500; t++) { i = Math.floor(R.rnd() * R.N); if (R.type[i] === 0 && R.herbC[i] > .3) break; } R.herds.push({ idx: i, C: .12 + R.rnd() * .06, kind: k < 3 ? 'deer' : 'boar' }); }
  let rv = 0; for (let i = 0; i < R.N; i++) if (R.type[i] === 2) rv++; else if (R.marsh && R.marsh[i]) rv += .25; // pike and eels in the bog pools too
  R.fishC = rv * .0012; R.fish0 = R.fishC; R.rivers = rv;
  R.fires = []; // burning tiles
  // predators and snakes, by climate
  R.preds = []; R.predKinds = predKindsFor(R).slice(0, 3); R.predBack = [];
  for (const k of R.predKinds) { spawnPred(R, k); if (k === 'wolf' && R.rnd() < .6) spawnPred(R, k); }
  R.snakes = R.climate ? clamp((R.climate.baseT - 4) / 12, 0, 2) : .5; // 0 none, 1 adders in summer, 2 vipers most of the year
  // how picked-over the wild food on each tile is (0 fresh, 1 stripped); it grows back over a season or two
  R.picked = new Float32Array(R.N);
  caveInit(R);
  flatInit(R);
  if (typeof treeInit === 'function') treeInit(R); // the trees themselves (trees.js)
  if (typeof srcInit === 'function') srcInit(R); // real spots for every material, find and wild food (sources.js)
}
// Caves are rare, and only where rock really opens: a cliff the sea beats on, a river's cut bank, a mountain face, or
// limestone that water dissolves (the chalk with flint in it is limestone too). R.cave holds which of these made it.
const CAVE_SEA = 1, CAVE_RIVER = 2, CAVE_ROCK = 3, CAVE_LIME = 4;
function caveInit(R) {
  const S = R.S; R.cave = new Uint8Array(R.N); R.lime = new Uint8Array(R.N); let lime = 0, land = 0; const cc = [];
  for (let i = 0; i < R.N; i++) if (R.flint[i]) { const x0 = i % S, y0 = (i / S) | 0; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const x = x0 + dx, y = y0 + dy; if (x >= 0 && y >= 0 && x < S && y < S && R.type[y * S + x] === 0) R.lime[y * S + x] = 1; } }
  for (let i = 0; i < R.N; i++) { if (R.type[i] !== 0) continue; land++; if (R.elev[i] > .3 && fbm((i % S) / 14, ((i / S) | 0) / 14, R.seed + 77, 3) > .56) R.lime[i] = 1; lime += R.lime[i]; }
  for (let i = 0; i < R.N; i++) { const x = i % S, y = (i / S) | 0;
    if (R.type[i] !== 0 || (R.marsh && R.marsh[i]) || R.acc[i] >= CFG.BROOK_ACC || x < 3 || y < 3 || x > S - 4 || y > S - 4) continue; // not on the edge of the map
    if (R.type[i - S - 1] || R.type[i - 1] === 2 || R.type[i - S] === 2) continue; // the rock rises at the back of the tile: no water there
    let steep = 0, sea = 0, river = 0;
    for (const j of nbrs8(R, i)) { const d = R.elev[i] - R.elev[j]; steep = Math.max(steep, d); if (R.type[j] === 1) sea = Math.max(sea, d); if (R.type[j] === 2 && !(R.lake && R.lake[j])) river = Math.max(river, d); }
    // the share of such places that really holds a cave: limestone is full of them, hard mountain rock has few
    const k = sea > .07 ? CAVE_SEA : river > .06 ? CAVE_RIVER : R.lime[i] && steep > .07 ? CAVE_LIME : R.elev[i] > .72 && steep > .13 ? CAVE_ROCK : 0;
    if (k) cc.push([hash2(i, 31, R.seed) / [0, 120, 6, 2, 1][k], i, k]); }
  // none to three in a whole valley, more where there is much limestone, and far apart
  const want = Math.min(3, Math.floor(hash2(5, 31, R.seed) * 1.8 + (land ? lime / land : 0) * 3)), got = [];
  cc.sort((a, b) => a[0] - b[0]);
  for (const [, i, k] of cc) { if (got.length >= want) break; if (got.some(g => dist(R, i, g[0]) < 12) || got.filter(g => g[1] === k).length >= 2) continue; got.push([i, k]); R.cave[i] = k; }
}
// big flat stones to work on: in every cave, and here and there among rocks (hash only: the world's dice stay untouched)
function flatInit(R) {
  R.flat = new Uint8Array(R.N); const cc = [], got = [];
  for (let i = 0; i < R.N; i++) { if (R.cave[i]) { R.flat[i] = 1; got.push(i); continue; } if (R.type[i] !== 0) continue; let steep = 0, bank = false; for (const j of nbrs8(R, i)) { steep = Math.max(steep, Math.abs(R.elev[i] - R.elev[j])); if (R.type[j] === 2) bank = true; }
    if ((R.stone && R.stone[i]) || steep > .06 || R.elev[i] > .66 || (bank && hash2(i, 48, R.seed) < .25)) cc.push([hash2(i, 47, R.seed), i]); }
  cc.sort((a, b) => a[0] - b[0]); let n = 0;
  for (const [, i] of cc) { if (n >= 24) break; if (got.some(j => dist(R, i, j) < 4)) continue; got.push(i); R.flat[i] = 2; n++; }
}
function prehistoryStep(R, T, doy) {
  const S = R.S;
  if (typeof srcStep === 'function') srcStep(R);
  if (typeof treeStep === 'function') treeStep(R);
  if (typeof birdsStep === 'function') birdsStep(R);
  // herds graze the open ground near them and wander towards better grazing
  for (const h of R.herds) {
    const x = h.idx % S, y = (h.idx / S) | 0; let best = h.idx, bv = -1; let eaten = 0;
    const want = h.C * .03;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= S || ny >= S) continue; const j = ny * S + nx; if (R.type[j] !== 0) continue;
      const v = R.herbC[j] + R.rnd() * .2; if (v > bv && !(R.band && dist(R, j, R.band.camp) < 3)) { bv = v; best = j; }
      if (eaten < want) { const e = Math.min(R.herbC[j] * .05, want - eaten); const dN = R.herbC[j] > 0 ? R.herbN[j] * e / R.herbC[j] : 0; R.herbC[j] -= e; R.herbN[j] -= dN; R.minN[j] += dN; eaten += e; } // dung returns the nitrogen
    }
    const K = h.kind === 'mammoth' ? .6 : .2, grow = eaten * .1 * (1 - h.C / (2 * K)), resp = eaten - Math.max(0, grow);
    h.C += Math.max(0, grow); R.co2[airOf(R, h.idx)] += resp;
    const m = h.C * .0005 * (h.C / K); h.C -= m; R.litC[h.idx] += m;
    if (R.rnd() < (h.kind === 'mammoth' ? .12 : .35)) h.idx = best; // the giants wander slowly
  }
  // predators follow the herds, keep away from fire, and grow hungry between kills
  for (const p of R.preds) {
    const K = PREDS[p.kind], wolf = p.kind === 'wolf' && typeof wolfInit === 'function'; p.hunger = Math.min(1, p.hunger + .035); if (wolf) { wolfInit(R, p); if (p.meet) continue; } // standing face to face with people (wolves.js)
    let tgt = -1, td = 1e9; for (const h of R.herds) { const d = dist(R, h.idx, p.idx); if (d < td && h.C > .02) { td = d; tgt = h.idx; } }
    const bc = R.band && !R.band.gone ? R.band.camp : -1, fire = bc >= 0 && R.band.fire.lit;
    if (bc >= 0 && fire && dist(R, p.idx, bc) < 4) tgt = -2; // fire: back off
    else if (wolf && bc >= 0 && (R.day < (p.flee || 0) || R.day < (p.rest || 0) && p.trust < .35 || (p.hunger < .7 || p.fear > .8) && p.trust < .35 && dist(R, p.idx, bc) < (R.day < (p.rest || 0) ? 6 : 4))) tgt = -2; // wolves shun people unless hunger or trust brings them
    else if (bc >= 0 && (p.hunger > .7 || wolf && p.trust > .5) && dist(R, p.idx, bc) < 12 && R.rnd() < .5) tgt = bc; // a hungry predator closes in on people
    if (R.rnd() < .6) {
      const x = p.idx % S, y = (p.idx / S) | 0; let best = p.idx, bv = -1e9;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= S || ny >= S) continue; const j = ny * S + nx; if (R.type[j] === 1) continue;
        let v = R.rnd() * 2; if (tgt >= 0) v -= dist(R, j, tgt) * 3; else if (tgt === -2) v += dist(R, j, bc) * 3; if (v > bv) { bv = v; best = j; } }
      p.idx = best;
    }
    if (p.hunger > .3) for (const h of R.herds) if (h.C > .03 && dist(R, h.idx, p.idx) <= 1 && R.rnd() < .5) { const k = Math.min(.004 * K.n / 2, h.C - .02); h.C -= k; let pup = 0; if (wolf && p.n < K.n && R.day % 360 < 120 && R.rnd() < .08) { pup = Math.min(k, p.C / p.n); p.C += pup; p.n++; } R.litC[h.idx] += k - pup; p.hunger = 0; break; } // the kill rots where it fell
  }
  // a predator killed by the band is replaced, in time, by another wandering in from outside the valley
  if (R.predBack.length && R.day >= R.predBack[0].day) { const q = R.predBack.shift(); const p = spawnPred(R, q.kind, true); if (p) { R.log.C.in += p.C; flowAdd(R, 'Animals wandering into the valley', p.C); } }
  // fish grow in the rivers (their carbon comes from the air via river plants)
  const fg = R.fishC * (.3 / 360) * (1 - R.fishC / (R.fish0 * 1.2)) + R.fish0 * .00002;
  R.fishC += fg; R.co2[0] -= fg;
  // lightning: on hot summer days a strike may set a forest alight, unless it is too wet to burn (the same limit puts wildfires out below)
  if (T > 17 && R.rainToday < 3 && R.rnd() < .006) {
    const rare = wfParch(R) > .7 && R.band && R.band.know.sawFire || !R.band && wfParch(R) > .7; // lightning mostly comes with rain; a dry storm is rare, but then whole forests go. A band that has never seen fire gets its chance
    for (let t = 0; t < 50; t++) { const i = Math.floor(R.rnd() * R.N); if (R.type[i] === 0 && R.bioC[i] > 15) { if (rare && hash2(R.day, 747, R.seed) > .3) break; R.fires.push({ idx: i, days: 3 + Math.floor(R.rnd() * 4) }); R.burn[i] = 1; msg(R, 'Lightning set a forest alight. Fire can be carried home from a wildfire.', 'warn'); R.lastStrike = i; break; } }
  }
  wfStep(R); // how fire runs through grass and forests (burn.js)
}
