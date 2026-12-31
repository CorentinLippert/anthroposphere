// ---------------------------------------------------------------- what the people know of the land, and the watchers above
// The simulation stays exact. The band only sees the land through its own eyes, feet and techniques, so every reading
// is turned into words (and later into their own measures) by what they know. The player is an observer from another
// world: the observation hub shows the true numbers, and the observers may now and then arrange a "chance" event.
// Data: data/knowledge.json (KNOW), shared with the Godot port.

// ---- place knowledge: seen from afar (fog), walked on, lived on, dug into
function landInit(R, b) {
  if (b.land) return b.land;
  b.land = { walk: new Uint8Array(R.N), days: new Uint16Array(R.N), bio0: new Float32Array(R.N), som0: new Float32Array(R.N) };
  return b.land;
}
function landStep(R, b) {
  const L = landInit(R, b), S = R.S, cx = b.camp % S, cy = (b.camp / S) | 0;
  // foragers and gatherers range about four tiles out; the camp itself and its neighbours are lived on
  for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
    if (dx * dx + dy * dy > 18) continue; const x = cx + dx, y = cy + dy; if (x < 0 || y < 0 || x >= S || y >= S) continue;
    const i = y * S + x; if (!L.walk[i]) { L.walk[i] = 1; L.bio0[i] = R.bioC[i]; L.som0[i] = R.somC[i]; }
    if (dx * dx + dy * dy <= 2 && L.days[i] < 65000) L.days[i]++;
  }
}
const LIVED_DAYS = 45; // half a season spent close by makes a place familiar
function placeKnow(R, b, i) {
  const L = b.land; const walked = L && L.walk[i], days = L ? L.days[i] : 0;
  return { look: true, feel: !!walked, lived: days >= LIVED_DAYS, dug: R.dug[i] > 0 || !!R.cave[i], days };
}
// someone in the band whose eyes are trained on nature remembers how places change
function hasWatcher(b) { return b.people.some(p => p.enl && (p.enl.nature || p.enl.gather || p.enl.wood)); }
// the band's own ways of measuring things, earned by techniques
function measureKnown(b, tech) {
  const c = b.caps || {};
  if (tech === 'pot') return (c.contain || 0) >= 30;
  if (tech === 'bundle') return typeof knowsFlag === 'function' && knowsFlag(b, 'lash') && (typeof hasCord !== 'function' || !!hasCord(b));
  return false;
}
function scienceKnown(b) { return !!(b.know && b.know.misc && b.know.misc.science); }

// ---- turning a value into words
function kRank(R, key) { // where a value sits among all land tiles today, 0..1 (cached per day)
  const C = R._rank || (R._rank = {}); if (C.day !== R.day) { for (const k in C) delete C[k]; C.day = R.day; }
  if (!C[key]) { const v = []; for (let i = 0; i < R.N; i++) if (R.type[i] === 0) v.push(R[key][i]); v.sort((x, y) => x - y); C[key] = v; }
  return C[key];
}
function rankOf(R, key, val) { const v = kRank(R, key); let lo = 0, hi = v.length; while (lo < hi) { const m = (lo + hi) >> 1; if (v[m] < val) lo = m + 1; else hi = m; } return v.length ? lo / v.length : .5; }
function step5(cuts, x) { let k = 0; while (k < cuts.length && x >= cuts[k]) k++; return k; }
function wordsAt(spec, x) { const k = step5(spec.cuts, x); return spec.words[Math.min(k, spec.words.length - 1)]; }
const marksOf = (k, n) => '●'.repeat(k) + '○'.repeat(Math.max(0, n - k));

// one reading of one tile, as the band would say it: { icon, words, marks (0..4), extra[], hidden }
function readTile(R, b, i, key) {
  const D = KNOW.readings[key], P = placeKnow(R, b, i); if (!D) return null;
  if (D.need === 'feel' && !P.feel) return { icon: D.icon, hidden: 'nobody has walked here yet' };
  let lvl = 0;
  if (key === 'trees') lvl = step5(D.cuts, R.bioC[i]);
  else if (key === 'herbs') lvl = step5([.2, .4, .6, .8], rankOf(R, 'herbC', R.herbC[i]));
  else if (key === 'plants') lvl = step5([.2, .4, .6, .8], .5 * rankOf(R, 'minN', R.minN[i]) + .5 * rankOf(R, 'herbC', R.herbC[i]));
  else if (key === 'litter') lvl = step5([.2, .4, .6, .8], rankOf(R, 'litC', R.litC[i]));
  else if (key === 'soil') lvl = step5([.2, .4, .6, .8], rankOf(R, 'somC', R.somC[i]));
  else if (key === 'wet') lvl = step5(D.cuts, R.soilW[i] / CFG.SOIL_CAP);
  else if (key === 'rain') lvl = step5(D.cuts, R.fRain[i]);
  else if (key === 'under') {
    const spring = R.gw[i] > 1400 && rankOf(R, 'gw', R.gw[i]) > .93;
    if (!P.dug) return spring && P.feel ? { icon: D.icon, words: D.spring, marks: 4 } : { icon: D.icon, hidden: 'nobody knows what lies under the ground until they dig' };
    lvl = step5([150, 400, 800, 1500], R.gw[i]);
  }
  const out = { icon: D.icon, words: D.words[lvl], marks: lvl, extra: [] };
  // memory: lived on, or a watcher in the band who noticed
  if (D.memory && P.feel && (P.lived || hasWatcher(b)) && b.land) {
    const M = D.memory;
    if (key === 'trees' && b.land.bio0[i] > 2) { const r = R.bioC[i] / b.land.bio0[i]; if (r < .75) out.extra.push(M.less); else if (r > 1.3) out.extra.push(M.more); }
    if (key === 'soil') { if (R.field[i]) out.extra.push(R.cropC[i] > .35 ? M.field : M.poor); else if (b.land.som0[i] > 1 && R.somC[i] / b.land.som0[i] < .85) out.extra.push(M.less); }
    if (key === 'wet' && P.lived) { if (rankOf(R, 'soilW', R.soilW[i]) > .85 && R.fRain[i] > 6) out.extra.push(M.floods); else if (seasonOf(R) === 1 && R.soilW[i] / CFG.SOIL_CAP < .3) out.extra.push(M.dries); }
  }
  // the band's own measures
  if (D.measure && measureKnown(b, D.measure.tech)) {
    if (key === 'trees' && P.feel) out.extra.push(`about ${Math.max(0, Math.round(R.litC[i] / D.measure.per))} ${D.measure.unit} lying about`);
    if (key === 'rain') out.extra.push(`${D.measure.unit} ${wordsAt(KNOW.fingers, R.fRain[i])}`);
  }
  return out;
}
const TILE_READINGS = ['trees', 'herbs', 'plants', 'litter', 'soil', 'wet', 'under', 'rain'];
function weatherWords(R) {
  const t = wordsAt(KNOW.weather.cold, R.T), mm = rainHere(R), r = mm >= 1 && R.T < 0 ? 'snow is falling' : wordsAt(KNOW.readings.rain, mm > SHOWER.heavy ? 20 : mm * 1.6);
  return `${t}, ${r}${R.climate.drought ? ', the land is parched' : ''}`;
}
function riverWords(R, i) { return wordsAt(KNOW.river, riverRank(R, R.sw[i])); }
function riverRank(R, v) { const C = R._rank || (R._rank = {}); if (C.day !== R.day) { for (const k in C) delete C[k]; C.day = R.day; } if (!C.river) { const a = []; for (let i = 0; i < R.N; i++) if (R.type[i] === 2) a.push(R.sw[i]); C.river = a.sort((x, y) => x - y); } const a = C.river; let n = 0; while (n < a.length && a[n] < v) n++; return a.length ? n / a.length : .5; }
function plentyWords(now, start) { return wordsAt(KNOW.plenty, start > 0 ? now / start : 1); }
function foodDaysWords(days) { return wordsAt(KNOW.foodDays, days); }

// ---- the observers: history for their instruments, and arranged "chance" events
const NUDGE_RECHARGE = 360 * 4, NUDGE_MAX = 3;
function alienInit(R) {
  if (R.alien) return R.alien;
  R.alien = { E: 1, notice: 0, belief: 0, used: [], reports: [], hist: [], every: TICKS_PER_DAY, seen: {} };
  return R.alien;
}
function histSample(R, b, planet) {
  let bio = 0, herb = 0, lit = 0, som = 0, minN = 0, soilW = 0, gw = 0, sw = 0, land = 0, forest = 0, cleared = 0, fires = 0;
  for (let i = 0; i < R.N; i++) { sw += R.sw[i]; if (R.type[i] !== 0) continue; land++; bio += R.bioC[i]; herb += R.herbC[i]; lit += R.litC[i]; som += R.somC[i]; minN += R.minN[i]; soilW += R.soilW[i]; gw += R.gw[i]; if (R.bioC[i] > 15) forest++; if (R.stump[i] || R.field[i]) cleared++; if (R.burn[i]) fires++; }
  let air = 0; for (let a = 0; a < R.co2.length; a++) air += R.co2[a];
  const pop = b.people.length, ages = b.people.map(p => p.age), techs = techList().filter(t => t.game && techKnown(b, t.game)).length;
  const skills = b.people.reduce((a, p) => a + Object.values(p.skills || {}).filter(v => v >= .15).length, 0);
  const ppm = planetPPM(planet);
  return { d: R.day, pop, kids: ages.filter(a => a < 12).length, elders: ages.filter(a => a >= 45).length, births: b.births, deaths: b.deaths,
    foodDays: b.foodC / Math.max(pop * FOOD_PER_DAY, 1e-9), fed: b.fed, warm: b.warm, needs: (b.needs && b.needs.all) || 0,
    eatC: pop * FOOD_PER_DAY * Math.min(1, b.fed), fuelC: (b.stats && b.stats.fuelC) || 0, techs, skills, wise: b.people.filter(p => p.enl && Object.keys(p.enl).length).length,
    feasts: b.feasts || 0, burials: b.burials || 0, fields: (b.fields || []).length, others: (R.others || []).reduce((a, o) => a + Math.max(0, o.pop || 0), 0),
    bio, herb, lit, som, air, minN, soilW: soilW / land, gw: gw / land, sw, rain: R.rainToday, T: R.T, ppm, globalT: 14 + 3 * Math.log2(ppm / 280),
    forest: forest / land, cleared: cleared / land, fires, herds: R.herds.reduce((a, h) => a + h.C, 0), birds: birdsC(R), fish: R.fishC, preds: (R.preds || []).length };
}
function alienStep(R, planet) {
  const A = alienInit(R), b = R.band; if (!b || b.gone) return;
  landStep(R, b);
  // energy for arranging events refills slowly; being noticed fades slowly
  A.E = Math.min(NUDGE_MAX, A.E + 1 / NUDGE_RECHARGE);
  A.notice = Math.max(0, A.notice - .1 / 360);
  if (R.day % A.every === 0) {
    A.hist.push(histSample(R, b, planet));
    if (A.hist.length > 1600) { A.hist = A.hist.filter((_, k) => k % 2 === 0); A.every *= 2; } // keep the record light: halve its detail as it grows
    alienReports(R, b, A);
  }
}
// dry notes from the observers, written when something worth reporting happens
function report(R, A, t) { A.reports.unshift({ d: R.day, t }); if (A.reports.length > 80) A.reports.pop(); }
function alienReports(R, b, A) {
  const s = A.seen, pop = b.people.length;
  if (!s.start) { s.start = 1; report(R, A, `Observation begins. ${pop} specimens of the upright species are camped in the valley. They have no fire and no idea we are here. Good.`); }
  if (b.fire.lit && !s.fire) { s.fire = 1; report(R, A, b.known.fireMade ? 'The specimens have made fire themselves. Note for the archive: they burnt their fingers first.' : 'The specimens carried fire home and now stare at it all night. We consider this progress.'); }
  const tk = techList().filter(t => t.game && techKnown(b, t.game)).length; if (tk > (s.techs || 0)) { if (s.techs != null && tk % 3 === 0) report(R, A, `${tk} techniques now live in their heads. None of them is written down, so they are one bad winter from forgetting them.`); s.techs = tk; }
  if (b.deaths > (s.deaths || 0) && s.deaths != null) report(R, A, b.deaths - s.deaths > 1 ? `${b.deaths - s.deaths} specimens lost. The band grieves in a way our instruments cannot measure.` : 'A specimen has died. The others sat by the body for a long time.');
  s.deaths = b.deaths;
  if (b.births > (s.births || 0) && s.births != null && b.births % 3 === 0) report(R, A, `Births so far: ${b.births}. The species is stubborn.`);
  s.births = b.births;
  if ((b.feasts || 0) > (s.feasts || 0)) { report(R, A, 'A feast. They ate everything at once, then danced. Food storage remains a theory.'); s.feasts = b.feasts; }
  if (b.settled && !s.settled) { s.settled = 1; report(R, A, 'They have stopped walking. Settling down: the soil will feel it before they do.'); }
  if (b.epoch && b.epoch.age !== s.age) { if (s.age) report(R, A, `Their elders speak of a new age: ${b.epoch.age}. Our archive agrees, more or less.`); s.age = b.epoch.age; }
}
// ---- arranged events: they never hand over a technique, they only put something in front of curious eyes
const NUDGES = {
  lightning: { icon: 'bolt', name: 'A lightning strike', what: 'Lightning sets a tree alight near the camp, in plain sight.', why: 'Fire to look at, and maybe to carry home.' },
  flood:     { icon: 'wave', name: 'A river flood', what: 'The river floods and strips a bank bare near the camp, showing sticky grey earth.', why: 'Clay for curious hands.' },
  shiny:     { icon: 'gem', name: 'A shiny stone', what: 'A brassy stone rolls out of a crumbling bank where the foragers pass.', why: 'Something strange to test.' },
  dream:     { icon: 'moon', name: 'A strange dream', what: 'Someone dreams of the hardship the band feels most, over and over.', why: 'The question comes to the council sooner.' },
  stars:     { icon: 'star', name: 'Falling stars', what: 'A night of shooting stars that nobody will forget.', why: 'Watchers and dreamers think harder for a while.' },
  herd:      { icon: 'deer', name: 'A wandering herd', what: 'A herd drifts close to the camp and lingers.', why: 'Hunters see their prey up close.' },
};
function nudgeBlock(R, k) {
  const A = alienInit(R), b = R.band; if (!b || b.gone) return 'Nobody left to watch.';
  if (A.E < 1) return 'Not enough energy yet.';
  const near = (test, r) => { for (let i = 0; i < R.N; i++) if (dist(R, i, b.camp) <= r && test(i)) return true; return false; };
  if (k === 'lightning' && !near(i => R.type[i] === 0 && R.bioC[i] > 10 && i !== b.camp, 8)) return 'No tree near the camp to strike.';
  if (k === 'flood' && !near(i => R.type[i] === 2, 8)) return 'No river near the camp.';
  if (k === 'shiny' && b.finds.pyrite && b.finds.pyrite.seen) return 'They already have shiny stones.';
  return '';
}
function nudge(R, k) {
  const A = alienInit(R), b = R.band, why = nudgeBlock(R, k); if (why) return why;
  const S = R.S, near = (test, r) => { let best = -1, bd = 1e9; for (let i = 0; i < R.N; i++) { const d = dist(R, i, b.camp); if (d <= r && d >= 1 && test(i) && d + R.rnd() * 2 < bd) { bd = d + R.rnd() * 2; best = i; } } return best; };
  if (k === 'lightning') { const i = near(i => R.type[i] === 0 && R.bioC[i] > 10, 8); R.fires.push({ idx: i, days: 4 }); R.burn[i] = 1; R.lastStrike = i; b.know.sawFire = true; msg(R, 'Out of a clear sky, lightning struck a tree close to camp. It is burning.', 'warn'); }
  if (k === 'flood') { const i = near(i => R.type[i] === 0 && [i - 1, i + 1, i - S, i + S].some(j => j >= 0 && j < R.N && R.type[j] === 2), 8); if (i >= 0) R.clay[i] = 1; if (typeof noticeSample === 'function') { const p = someAdult(R, b); noticeSample(R, b, 'clay', p ? nameOf(R, p) : null); } msg(R, 'The river rose in the night and tore a bank open. Grey sticky earth shows where it was.', 'info'); }
  if (k === 'shiny') { const e = b.finds.pyrite || (b.finds.pyrite = { n: 0, tests: {}, known: false, day: R.day }); e.n += 2; if (!e.seen) { e.seen = true; } const p = someAdult(R, b); msg(R, `${p ? nameOf(R, p) : 'A forager'} picked up two heavy brassy stones that were lying on the path, as if someone had left them there.`, 'info'); }
  if (k === 'dream') { const f = b.felt || feltNeeds(R, b); const need = Object.keys(f).sort((x, y) => f[y] - f[x])[0]; const p = someAdult(R, b); b.wonder = b.wonder || {}; b.wonder[need] = Math.max(b.wonder[need] || 0, WONDER_AT); if (p) xp(p, NEED_DISC[need] || 'thought', 25); msg(R, `${p ? nameOf(R, p) : 'Someone'} woke up shaking from a dream about ${({ hunger: 'empty bellies', cold: 'the cold', spoil: 'rotting food', dark: 'long dark nights', sick: 'the sick', danger: 'beasts in the dark', hunt: 'prey that gets away', carry: 'things too heavy to carry', grief: 'the dead', wet: 'rain on sleeping faces', snow: 'deep snow', river: 'the river', thirst: 'thirst', neighbours: 'strangers' })[need] || 'something strange'}.`, 'info'); }
  if (k === 'stars') { for (const p of b.people) if (p.age >= 12) { xp(p, 'nature', 8); xp(p, 'thought', 5); xp(p, 'spirit', 5); } msg(R, 'A night of falling stars. Nobody slept; everyone talked about what it could mean.', 'good'); }
  if (k === 'herd') { const h = R.herds.filter(h => h.C > .01).sort((x, y) => dist(R, x.idx, b.camp) - dist(R, y.idx, b.camp))[0]; const i = near(i => R.type[i] === 0 && R.herbC[i] > .2, 4); if (h && i >= 0) h.idx = i; msg(R, 'A herd wandered right up to the camp and grazed there, unafraid.', 'info'); }
  // being noticed: too many coincidences close together and the band starts to wonder who is behind them
  const recent = A.used.filter(u => R.day - u.d < 720).length;
  A.E -= 1; A.notice += .3 + .25 * recent; A.used.push({ d: R.day, k });
  beliefStep(R, b, A);
  report(R, A, `Event arranged: ${NUDGES[k].name.toLowerCase()}. ${A.notice > 1 ? 'Some of them now look up at the sky a lot.' : 'Nobody suspects a thing.'}`);
  return '';
}
const BELIEFS = [
  { at: .8, t: 'Stories start to go round the fire about watchers in the sky who leave gifts.', fx: 'stories' },
  { at: 1.4, t: 'The band now holds that sky spirits watch over them. They leave food out at night for them.', fx: 'spirits' },
  { at: 2.2, t: 'Fear of the sky: some refuse to walk out under the open sky at night, and the council argues about angering the watchers.', fx: 'fear' },
];
function beliefStep(R, b, A) {
  while (A.belief < BELIEFS.length && A.notice >= BELIEFS[A.belief].at) {
    const B = BELIEFS[A.belief++]; msg(R, B.t, B.fx === 'fear' ? 'warn' : 'info'); report(R, A, `Belief shift detected: ${B.fx}. Note to self: be subtler.`);
    for (const p of b.people) if (p.age >= 12) xp(p, 'spirit', B.fx === 'stories' ? 6 : 12);
    if (B.fx === 'fear') b.harm = (b.harm || 0) + .15;
  }
}
const BELIEF_NAME = ['none yet', 'stories of sky watchers', 'sky spirits', 'fear of the sky'];
