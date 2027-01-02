// ---------------------------------------------------------------- fire that burns: buildings, dry grass and forests
// Fire follows one rule everywhere. How hot it gets at a spot follows from the size of the flames and the distance: the air above a fire
// cools as it rises, its glow weakens with the square of the distance. Every material has a heat at which it catches, and water in it
// has to boil off first. Nothing here is forbidden and no building is a special case: a small fire under a high roof is a good hearth,
// the same fire under low dry grass burns the hut down.
// What burns goes up as carbon into the air; the charred rest goes to the soil. Randomness uses hash2, so the world's dice stay the same.
//
// s.burn = { day, why, f {side: how far burnt 0..1}, h0 {side: how whole it was}, p {part: how far burnt}, by {side: 1} put out, in (what lies inside has caught), saved, lost [], n }
// s.soak: how wet the covers are. s.fw: this building was finished since fire can burn. x.cold: no fire is kept in this hearth
// R.tinder: how dry the land has become since the last rain. R.char[i]: the day tile i last burnt. b.burnt: places where a building burnt down
const BRN = { kW: 60, winter: 1.35, warn: .7, spark: .06, wet: 260, thick: .1, last: 7 };
const BURN_AT = { grass: [250, .5], reed: [270, .42], stick: [310, .3], bark: [330, .26], hide: [430, .15], mat: [280, .36], net: [250, .5] }; // degrees at which it catches, share of a side that burns in one tick
const POLE_AT = 450;
function burnOf(m) { if (BURN_AT[m]) return BURN_AT[m]; const c = MADE.cov[m]; if (!c) return BURN_AT.stick; return c.kind === 'mat' && BURN_AT[c.src] ? [BURN_AT[c.src][0] + 20, BURN_AT[c.src][1] * .85] : BURN_AT[c.kind] || BURN_AT.mat; }
const burnThing = f => { if (f === 'food' || f.startsWith('u:') || f.startsWith('f:')) return 0; const M = RAW[f]; return !M || !(M.C > 0) ? 0 : BURN_AT[f] ? BURN_AT[f][0] : M.cls === 'wood' ? 360 : M.cls === 'fiber' || M.cls === 'seed' ? 260 : 0; }; // things that catch from the hearth by themselves
// ------------------------------------------------------------------ how hot it is where
// the fires that burn in a building. o: a design or a building. k: a bigger fire than usual (winter, a kiln being fired)
function fbFires(o, k, only) { return (o.fits || []).filter(x => only ? x === only : fitIs(x, 'hearth')).map(x => { const S = (fitOf(x.f) || {}).spec, ring = S ? S.base === 'ring' : (o.fits || []).some(q => q.f === 'pebble' && beside(q, x));
  let kW = BRN.kW * k, side = ring ? .6 : 1, z0 = 0; if (S) { if (S.base === 'pit') { z0 = -.25; side *= .6; } if (S.wall !== 'none') side *= .4; if (S.top !== 'none') kW *= .45; if (S.seal) kW *= .2; }
  return { x: x.x, y: x.y, z0, kW, side, h: .8 * Math.pow(kW / 60, .4), it: x }; }); }
// lean: how far the wind pushes the flames over, in metres for each metre they rise. thick: how far the material hangs towards the fire
function fbHeat(f, p, lean, thick) { const z = p[2] - f.z0 - thick, r = Math.max(0, Math.hypot(p[0] - f.x - lean * Math.max(0, z), p[1] - f.y) - thick);
  const up = z > .05 ? Math.min(850, 25 * Math.pow(f.kW, 2 / 3) * Math.pow(z, -5 / 3)) * Math.exp(-((r / (.16 + .13 * z)) ** 2)) : 0;
  const dz = z < 0 ? z : z > f.h ? z - f.h : 0, d2 = Math.max(.01, r * r + dz * dz); return 20 + Math.max(up, Math.min(800, 36 * f.kW / 60 * f.side / d2)); }
function fbGrid(pts) { const o = []; for (let i = 1; i + 1 < pts.length; i++) { const [a, b, c] = [pts[0], pts[i], pts[i + 1]], n = 6; for (let u = 0; u <= n; u++) for (let v = 0; u + v <= n; v++) o.push([0, 1, 2].map(k => a[k] + (b[k] - a[k]) * u / n + (c[k] - a[k]) * v / n)); } return o; }
// everything in a building that its own fires could light, the most endangered first: { k: cov|part|thing, key, m, T, at, r, p (the hottest spot), fire }
function fbRisk(o, caps, q = {}) {
  const fires = fbFires(o, q.size || 1, q.only), out = []; if (!fires.length) return out; const F = q.F || shFrame({ parts: o.parts, cov: o.cov }, caps), lean = q.lean || 0;
  const look = (k, key, m, at, pts, thick) => { let T = 0, p = null, fire = null; for (const f of fires) for (const a of pts) { const t = fbHeat(f, a, lean, thick); if (t > T) { T = t; p = a; fire = f; } } if (T > 60) out.push({ k, key, m, T, at, r: T / at, p, fire }); };
  for (const f of F.faces) { const L = (o.cov || {})[f.key] || []; if (!L.length || (o.fc && o.fc[f.key] <= .05)) continue; const m = L[0]; look('cov', f.key, m, burnOf(m)[0], (f.parts || [f.pts]).flatMap(fbGrid), BRN.thick); } // the innermost layer is the one that faces the fire
  for (const p of o.parts) { if (p.k === 'tie' || (o.down || {})[p.id]) continue; const L = p.k === 'hoop' ? [0, .15, .3, .5, .7, .85, 1].map(f => shHoopPt(p, f)) : (([a, b]) => [0, .1, .2, .3, .4, .5, .6, .7, .8, .9, 1].map(t => [0, 1, 2].map(k => a[k] + (b[k] - a[k]) * t)))(p.k === 'ridge' ? [p.a, p.b] : [[p.x, p.y, 0], shTop(p)]); look('part', p.id, p.k === 'log' || p.m === 'log' ? 'log' : 'pole', POLE_AT, L, 0); }
  for (const x of o.fits || []) { const at = burnThing(x.f); if (at && !fitOf(x.f)) look('thing', (o.fits || []).indexOf(x), x.f, at, [[x.x, x.y, .15]], .18); }
  return out.sort((a, b) => b.r - a.r); }
const fbLean = J => .35 * (J ? J.windIn : 0); // wind only reaches the flames through an open side
// what the player is told while drawing: judged as in winter, when the fire is fed twice as much
function fbJudge(d, J, caps) { const fires = fbFires(d, 1); if (!fires.length) return null; const F = J && J.F || shFrame({ parts: d.parts, cov: d.cov }, caps), lean = fbLean(J); let L = fbRisk(d, caps, { size: BRN.winter, lean, F });
  for (const f of fires) { const S = fitOf(f.it.f).spec; if (S) L = L.concat(fbFired(d, caps, f.it, S, lean, F).map(w => Object.assign(w, { hot: 1 }))); } // the player's own pits are also fired, and then they burn far bigger
  L.sort((a, c) => c.r - a.r); const w = L[0]; return { L, w, r: w ? w.r : 0, st: !w || w.r < BRN.warn ? 'safe' : w.r < 1 ? 'sparks' : 'sure' }; }
// ---- a pit or kiln while it is fired. The more air is pushed through it, the bigger the flames and the further the sparks fly; walls of stone or clay
// and above all a dome hold them in. size: against an ordinary hearth. reach: how far sparks still set something alight, in metres
const pitSize = S => clamp(1.4 + .35 * (1 + S.tunnels * .3 + Math.min(S.blowers, 8) * .28 + S.bellows * .8), 1.5, 3.2);
const pitHeld = S => S.seal ? .15 : S.top !== 'none' ? .15 : S.wall !== 'none' ? .3 : S.base === 'ring' ? .8 : 1;
const tinderOf = at => at > 0 ? Math.min(1, Math.pow(250 / at, 3)) : 0;
function fbFired(o, caps, x, S, lean, F) { const size = pitSize(S), up = 2.2 * Math.sqrt(size) * pitHeld(S), L = fbRisk(o, caps, { size, only: x, lean, F });
  for (const w of L) { const d = Math.hypot(w.p[0] - x.x, w.p[1] - x.y, w.p[2]); if (w.k !== 'part' && d < up && w.at <= 340) w.r = Math.max(w.r, BRN.warn + .29 * (1 - d / up) * tinderOf(w.at)); } return L.sort((a, c) => c.r - a.r); }
const fbWord = (b, w) => w.k === 'part' ? w.m === 'log' ? 'log' : 'pole' : w.m === 'stick' && w.k === 'cov' ? 'leafy boughs' : itemName0(b, w.m).toLowerCase();
const fbAbove = w => w.p[2] - w.fire.z0 - w.fire.h * .6 > 1.5 * Math.hypot(w.p[0] - w.fire.x, w.p[1] - w.fire.y); // rather above the flames than beside them
function fbSay(b, W) { if (!W) return ''; if (W.st === 'safe') return 'The fire burns well clear of the walls and the roof.'; const w = W.w, m = fbWord(b, w);
  return (W.st === 'sure' ? `The flames reach the ${m}: this will burn down.` : `Sparks can reach the ${m}: sooner or later this burns.`) + ' ' + (w.k === 'thing' ? 'Keep it further from the fire.' : fbAbove(w) ? w.k === 'part' || w.at >= BURN_AT.hide[0] ? 'Make it higher above the fire.' : 'Make it higher above the fire, or lay hides on the inside there.' : w.hot ? 'Move the fire further away, or give the pit walls of stone or clay.' : 'Move the fire further away, or put stones around it.') + (w.hot ? ' When it is fired it burns far bigger than a hearth.' : ''); }
// ------------------------------------------------------------------ keeping a hearth lit or cold
function fbCold(R, b, s, cold) { for (const x of s.fits || []) if (fitOf(x.f)) { if (cold) x.cold = 1; else delete x.cold; } s.litDay = R.day; s.told = 0; s.v = (s.v || 0) + 1; sbRefresh(b, s); }
const fbHearths = s => s.strip ? [] : (s.fits || []).filter(x => fitOf(x.f) && !x.out);
const fbLit = (b, s) => b.fire.lit && !s.isNew && fbHearths(s).some(x => !x.cold);
// the heat in a standing building, worked out again only when something about it changed
const FBC = new WeakMap();
function fbNow(R, b, s) { const wind = b.storm && b.storm.w != null && R.day >= b.storm.day ? b.storm.w : .25, win = seasonOf(R) === 3, k = [s.v, s.parts.length, s.fits.length, Math.round(wind * 10), win, Object.keys(s.down || {}).length].join(), c = FBC.get(s); if (c && c.k === k) return c.L; const L = fbRisk(Object.assign({}, sbAlive(s), { down: s.down }), b.caps, { size: win ? BRN.winter : 1, lean: .35 * (s.windIn || 0) * (.5 + wind) }); FBC.set(s, { k, L }); return L; }
const fbHot = (s, w) => w.r * w.at / (w.at + (w.k === 'thing' ? 0 : BRN.wet * (s.soak || 0))); // the same, with the water that is in it now
// ------------------------------------------------------------------ one tick for all buildings
function fbStep(R, b) {
  const mm = rainHere(R); for (const s of b.shelters || []) {
    s.soak = clamp((s.soak || 0) + (mm > .5 && R.T > 0 ? Math.min(.3, mm / 22) : -.06 * (R.T > 15 ? 1.5 : R.T > 0 ? 1 : .4) - (s.here && fbLit(b, s) ? .03 : 0)), 0, 1);
    if (s.burn) { fbBurn(R, b, s, mm); continue; } if (!s.here || s.isNew) continue; if (!fbHearths(s).length) { s.fw = 1; continue; }
    if (!s.fw) { s.fw = 1; const w = fbRisk(sbAlive(s), b.caps, { size: BRN.winter, lean: .35 * (s.windIn || 0) })[0]; // it was built when fire did no harm: nobody loses it by opening the game
      if (w && w.r >= BRN.warn) { fbCold(R, b, s, true); msg(R, `The fire in ${sbName(s)} is too close to the ${fbWord(b, w)}. Your people keep their fire outside until you say otherwise.`, 'warn'); } continue; }
    if (!fbLit(b, s)) { s.litDay = null; continue; } if (s.litDay == null) s.litDay = R.day;
    const L = fbNow(R, b, s); let w = null, r = 0; for (const x of L) { const v = fbHot(s, x); if (v > r) { r = v; w = x; } } if (!w || r < BRN.warn) continue;
    if (!s.told) { s.told = R.day || 1; msg(R, r >= 1 ? `Smoke curls from the ${fbWord(b, w)} in ${sbName(s)}: the flames reach it. It will catch fire.` : `Sparks fly up to the ${fbWord(b, w)} in ${sbName(s)}. The fire stands too close to it.`, 'warn'); }
    if (R.day - s.litDay < 3) continue; // time to see it coming
    if (hash2(R.day, s.uid, 951) < (r >= 1 ? Math.min(.6, .3 * r) : BRN.spark * Math.pow((r - BRN.warn) / (1 - BRN.warn), 2.5) * (mm > 1 ? .5 : 1))) fbIgnite(R, b, s, w, 'hearth'); }
  // from one burning building to the next, mostly with the wind
  for (const s of (b.shelters || []).filter(s => s.burn && s.burn.day < R.day)) { const A = fbArea(b, s); if (A < 1) continue;
    if (s.here) for (const h of campHeapList(R, b)) { const gap = Math.hypot(h.x - s.x, h.y - s.y) / SB.m - sbRadius(s) - HEAP_R; if (gap < 2 && hash2(R.day * 5 + h.i, s.uid, 975) < .25 * tinderOf(h.at) * (1 - Math.max(0, gap) / 2) * heapDry(b, h.k)) { const L = heapBurn(R, b, h); if (L.length) { msg(R, `The fire spread to what lies beside ${sbName(s)}: ${L.join(', ')}.`, 'bad'); break; } } }
    for (const o of b.shelters) { if (o.burn || o === s) continue; const gap = Math.max(0, Math.hypot(o.x - s.x, o.y - s.y) / SB.m - sbRadius(o) - sbRadius(s)), side = sbSideTo(b, o, s); if (!side || gap > 6) continue; const wind = o.x > s.x ? 1 + (b.storm && b.storm.w || .3) : .8;
      if (hash2(R.day * 7 + o.uid, s.uid, 952) < clamp(A * .014 * Math.exp(-gap / 1.5) * wind * (1 - (o.soak || 0)) * Math.pow(250 / burnOf(side.m)[0], 3), 0, .5)) fbIgnite(R, b, o, side, 'next', s); } } }
const FBF = new WeakMap(); // the sides of a building, kept until something is added to it
function fbSides(b, s) { const k = s.parts.length + '|' + Object.keys(s.cov).join(); let c = FBF.get(s); if (!c || c.k !== k) FBF.set(s, c = { k, F: shFrame({ parts: s.parts, cov: s.cov }, b.caps) }); return c.F.faces.filter(f => (s.cov[f.key] || []).length); }
const fbArea = (b, s) => fbSides(b, s).reduce((a, f) => a + (s.burn.f[f.key] > 0 && s.burn.f[f.key] < 1 && !s.burn.by[f.key] ? f.area : 0), 0);
function sbSideTo(b, o, s) { let best = null, bd = 1e9; for (const f of fbSides(b, o)) { if (!(sbHeld(o, f.key) > .05)) continue; const d = Math.hypot(o.x + f.mid[0] * SB.m - s.x, o.y + f.mid[1] * SB.m - s.y); if (d < bd) { bd = d; const L = o.cov[f.key]; best = { k: 'cov', key: f.key, m: L[L.length - 1], p: f.mid }; } } return best; }
function fbIgnite(R, b, s, w, why, from) {
  if (s.burn) return; const B = s.burn = { day: R.day, why, m: w.m, k: w.k, f: {}, h0: {}, p: {}, by: {}, in: w.k === 'thing' ? .4 : 0, saved: 0, lost: [], n: 0 }; if (w.k === 'cov') { B.f[w.key] = .03; B.h0[w.key] = sbHeld(s, w.key); } else if (w.k === 'part') B.p[w.key] = .1;
  s.v = (s.v || 0) + 1; b.alarm = { day: R.day, uid: s.uid, x: s.x, y: s.y }; const nm = sbCapit(sbName(s));
  msg(R, why === 'next' ? `The fire jumped over: ${sbName(s)} is burning too!` : why === 'wild' ? `The wildfire reached ${sbName(s)}. It is burning!` : why === 'pit' ? `${nm} is on fire! Sparks from beside it lit the ${fbWord(b, w)}.` : why === 'kiln' ? `${nm} is on fire! The fire pit was fired hot, and the ${fbWord(b, w)} caught.` : `${nm} is on fire! The hearth lit the ${fbWord(b, w)}.`, 'bad');
  const t = R.day % TICKS_PER_DAY, night = t >= DUSK_TICK || t < 2; if (night && s.here && !s.isNew) { let n = 0; for (const p of sleepersIn(b, s)) if (hash2(p.id, R.day, 953) < .3 * (burnOf(w.m)[1] > .35 ? 1 : .5)) { p.health = Math.max(.12, p.health - .1 - .2 * hash2(p.id, R.day, 954)); n++; lifeLog(R, p, `Ran out of ${sbName(s)} while it burned, and got hurt.`); } // nobody dies in it, but some get hurt
    if (n) msg(R, n === 1 ? 'Everyone ran out. One of them was hurt by the flames.' : `Everyone ran out. ${n} of them were hurt by the flames.`, 'bad'); }
  for (const p of b.people) if (typeof moodFx === 'function') moodFx(R, p, -.15, TICKS_PER_DAY * 3, 'fire'); }
const sbCapit = t => t ? t[0].toUpperCase() + t.slice(1) : t;
// carbon that burns leaves the building: most of it into the air, some as charcoal into the soil
function fbUp(R, b, s, C, i) { C = Math.min(C, s.C); if (!(C > 0)) return; s.C -= C; b.C -= C; R.co2[airOf(R, s.tile)] += C * .9; R.somC[s.tile] += C * .1; }
const fbFaceC = (b, s, f) => (s.cov[f.key] || []).reduce((a, m) => a + Math.max(1, Math.ceil(f.area / coverOf(m).area)) * itemC(b, m), 0);
const fbRate = (s, k) => { const L = s.cov[k] || []; return L.length ? L.reduce((a, m) => a + burnOf(m)[1], 0) / L.length : .3; };
// how much of a fire (square metres of dry grass in a tick) those at camp can put out: with water in something, with their hands, or only by beating at it
function fbHands(R, b) { const t = R.day % TICKS_PER_DAY, home = t >= DUSK_TICK || t < 2 ? .9 : .55, n = b.people.filter(p => p.age >= 12 && p.health > .3).length * home; return n * (b.water ? (b.caps || {}).contain >= 30 ? .5 : .2 : .1); }
function fbBurn(R, b, s, mm) {
  const B = s.burn, near = s.here && !b.trek, S = fbSides(b, s), wet = 1 - .6 * (s.soak || 0); let left = (near ? fbHands(R, b) : 0) + mm * .15; B.n++;
  // people save what is inside first, for as long as they can go in
  const hot = Object.values(B.f).filter(v => v > .3).length; if (near && B.in < .3) B.saved = Math.min(.9, B.saved + .04 * fbHands(R, b) + .1);
  for (const f of S.filter(f => B.f[f.key] > 0 && B.f[f.key] < 1 && !B.by[f.key]).sort((x, y) => B.f[x.key] * x.area - B.f[y.key] * y.area)) { const k = f.key, v = fbRate(s, k) * wet, need = f.area * v * 6 * (.4 + B.f[k]);
    if (left >= need) { left -= need; B.by[k] = 1; continue; } const d = Math.min(1 - B.f[k], v * (B.f[k] < .1 ? .7 : 1) * Math.max(.45, 1 - left / need)); left = 0; fbUp(R, b, s, d * fbFaceC(b, s, f) * B.h0[k]); B.f[k] = B.f[k] + d > .97 ? 1 : B.f[k] + d; s.fc[k] = B.f[k] >= 1 ? 0 : B.h0[k] * (1 - B.f[k]); }
  // to the sides next to it, and up
  const live = S.filter(f => B.f[f.key] > .2 && !B.by[f.key]); for (const f of S) { const k = f.key; if (B.f[k] || !(sbHeld(s, k) > .05)) continue; const g = live.find(g => g !== f && fbTouch(f, g)); if (!g && !(B.in > .8)) continue;
    if (hash2(R.day * 3 + Math.round(f.mid[0] * 40), Math.round(f.mid[1] * 40) + s.uid, 955) < clamp(fbRate(s, k) * wet * 1.7 * (g && g.mid[2] < f.mid[2] ? 1.3 : 1), .1, .95)) { B.f[k] = .06; B.h0[k] = sbHeld(s, k); delete B.by[k]; } }
  // the frame chars more slowly than the cover on it
  for (const p of s.parts) { if (s.down[p.id] === 2 || p.k === 'tie') continue; const E = p.k === 'hoop' ? [shHoopPt(p, .5), [p.x, p.y, 0], [p.x2, p.y2, 0]] : p.k === 'ridge' ? [p.a, p.b] : [[p.x, p.y, 0], shTop(p)], by = live.filter(f => f.pts.some(q => E.some(e => shD3(e, q) < .45))).length, was = B.p[p.id] || 0; if (!by && !(was > .35 && was < 1) && !(was && !Object.keys(B.f).length)) continue;
    if (!by && left > .6) { left -= .6; B.p[p.id] = .3; continue; } const big = p.k === 'log' || p.m === 'log', d = Math.min(1 - was, (by ? .13 + .05 * Math.min(3, by) : .14) * (big ? .5 : 1) * wet), C = itemC(b, p.k === 'log' ? 'log' : p.k === 'ridge' ? p.m || 'pole' : 'pole'); fbUp(R, b, s, d * C); B.p[p.id] = was + d > .97 ? 1 : was + d; if (B.p[p.id] >= 1) s.down[p.id] = 2;
    if (!Object.keys(B.f).length && was > .3) { const f = S.find(f => sbHeld(s, f.key) > .05 && f.pts.some(q => E.some(e => shD3(e, q) < .45))); if (f) { B.f[f.key] = .05; B.h0[f.key] = sbHeld(s, f.key); } } }
  if (!s.isNew && (hot || B.in)) { const w = B.in; B.in = Math.min(1, B.in + .22 * Math.max(1, hot)); if (w < .5 && B.in >= .5) fbLose(R, b, s); if (B.in >= .4 && !Object.keys(B.f).length && S.length) { const f = S.slice().sort((x, y) => x.mid[2] - y.mid[2])[0]; B.f[f.key] = .05; B.h0[f.key] = sbHeld(s, f.key); } }
  s.v = (s.v || 0) + 1; sbRefresh(b, s); if (b.alarm && b.alarm.uid === s.uid) b.alarm.day = R.day;
  if (typeof wfSparks === 'function') wfSparks(R, b, s, live.reduce((a, f) => a + f.area, 0));
  const sides = S.some(f => B.f[f.key] > 0 && B.f[f.key] < 1 && !B.by[f.key]), frame = Object.values(B.p).some(v => v > .35 && v < 1); if ((sides || frame) && B.n < 40) return; fbOver(R, b, s); }
const fbTouch = (f, g) => f.pts.some(p => g.pts.some((q, i) => shSegDist(p, q, g.pts[(i + 1) % g.pts.length])[0] < .3)) || g.pts.some(p => f.pts.some((q, i) => shSegDist(p, q, f.pts[(i + 1) % f.pts.length])[0] < .3));
// what lay inside and nobody could save
function fbLose(R, b, s) { const a = airOf(R, s.tile), go = 1 - s.burn.saved, lost = s.burn.lost;
  for (const p of keptSpots(b).filter(p => p.s === s && p.n > 0)) { const f = p.f, n = p.n * go;
    if (f === 'food') { const all = foodPortions(b), k = all > 0 ? Math.min(1, n / all) : 0; let C = 0; for (const q in b.food) { let c = b.food[q]; for (const r in b.haul || {}) c -= b.haul[r].it['food:' + q] || 0; c = Math.max(0, c) * k; b.food[q] -= c; C += c; } if (C > 0) { b.foodC -= C; b.C -= C; R.co2[a] += C; lost.push(['food', n]); } }
    else if (f.startsWith('f:')) { const e = b.finds[f.slice(2)], m = Math.floor(n); if (FINDS[f.slice(2)].C > 0 && e && m >= 1 && useFind(R, b, f.slice(2), Math.min(m, e.n))) lost.push([f, m]); }
    else for (const k of f.startsWith('u:') ? thingItems(b, f) : [f]) { const c = itemC(b, k), m = f.startsWith('u:') ? Math.floor(Math.min(n, b.items[k])) : n; if (!(c > 0) || !(m > 0) || (RAW[k] && RAW[k].cls === 'clay')) continue; const got = useItem(b, k, m); R.co2[a] += got * c; if (got >= 1) lost.push([k, got]); if (b.wet && b.wet[k]) b.wet[k] = Math.min(b.wet[k], b.items[k]); } } }
// the fire is out: is there still a building?
function fbOver(R, b, s) { const B = s.burn, wood = s.parts.filter(p => p.k !== 'tie'), gone = wood.filter(p => s.down[p.id] === 2).length / Math.max(1, wood.length), S = fbSides(b, s), whole = S.filter(f => sbHeld(s, f.key) > .3).length / Math.max(1, S.length), nm = sbCapit(sbName(s)); delete s.burn; s.v++;
  const lost = {}; for (const [k, n] of B.lost) lost[k] = (lost[k] || 0) + n; const what = Object.keys(lost).map(k => k === 'food' ? 'food' : k.startsWith('f:') ? FINDS[k.slice(2)].name.toLowerCase() : `${Math.round(lost[k])} × ${itemName0(b, k).toLowerCase()}`).join(', '), also = what ? ` Lost with it: ${what}.` : '';
  if (gone > .45 || (whole < .15 && (gone > .15 || s.isNew))) { const C = s.C; R.co2[airOf(R, s.tile)] += C * .3; R.somC[s.tile] += C * .2; R.litC[s.tile] += C * .5; b.C -= C; s.C = 0; // charred wood and ash stay on the ground
    if (b.shBuild && b.shBuild.uid === s.uid) sbStop(R, b); b.shelters = b.shelters.filter(x => x !== s); b.shDesigns = shDesigns(b).filter(d => d.ext !== s.uid); (b.burnt = b.burnt || []).unshift({ x: s.x, y: s.y, r: sbRadius(s), day: R.day, id: s.uid }); b.burnt.length = Math.min(b.burnt.length, 12);
    msg(R, `${nm} burned to the ground.${also}${B.why === 'hearth' ? ` The fire stood too close to the ${fbWord(b, B)}.` : ''}`, 'bad'); for (const p of b.people) if (p.age >= 12 && hash2(p.id, R.day, 956) < .4) lifeLog(R, p, `Saw ${sbName(s)} burn down.`); return; }
  sbRefresh(b, s); if (B.why === 'hearth' || B.why === 'kiln') fbCold(R, b, s, true); msg(R, `Your people put out the fire in ${sbName(s)}. What burnt has to be mended.${also}${B.why === 'hearth' ? ' They keep their fire outside until you say otherwise.' : ''}`, 'warn'); }
// a fire pit inside is fired: for a few hours it burns far bigger than a hearth
function fbKiln(R, b, k) { const s = sbById(b, k.in), x = s && s.fits.find(x => x.kiln === k.id); if (!x || s.burn) return ''; const w = fbFired(sbAlive(s), b.caps, x, k.spec, .35 * (s.windIn || 0))[0], r = w ? fbHot(s, w) : 0;
  if (r < BRN.warn || hash2(R.day, s.uid, 957) > (r >= 1 ? .7 : .08 + .8 * (r - BRN.warn))) return ''; fbIgnite(R, b, s, w, 'kiln'); return ` The heat set the ${fbWord(b, w)} alight!`; }
// ---- fired in the open: what lies or stands around it. Heaps of dry grass and branches, buildings, and the land itself when it is dry
const PIT_AT = [.78, .3], HEAP_R = .6; // where on the camp's tile a pit lies; how wide a heap is, in metres
const campHeapList = (R, b) => typeof heapPiles === 'function' && !b.trek ? heapPiles(b).map((q, i) => ({ i, k: q.h.k, n: q.h.n, x: b.camp % R.S + q.at[0], y: ((b.camp / R.S) | 0) + q.at[1], at: burnThing(q.h.k) })).filter(q => q.at && q.n >= 1) : [];
const heapDry = (b, k) => 1 - .9 * clamp(((b.wet || {})[k] || 0) / Math.max(1, b.items[k] || 0), 0, 1);
function pitNear(R, b, k) { // everything the sparks can reach: { heap | s | land, p: how likely it catches in one firing }
  if (k.in) return []; const S = k.spec, hold = pitHeld(S), size = pitSize(S), reach = 1.3 * Math.sqrt(size) * hold * (b.storm && b.storm.w != null ? 1.3 : 1), x = k.tile % R.S + PIT_AT[0], y = ((k.tile / R.S) | 0) + PIT_AT[1], rain = rainHere(R) > .5 ? .3 : 1, out = [], p = (gap, at) => gap >= reach ? 0 : .9 * tinderOf(at) * (1 - Math.max(0, gap) / reach) * rain;
  for (const h of campHeapList(R, b)) { const v = p(Math.hypot(h.x - x, h.y - y) / SB.m - HEAP_R, h.at) * heapDry(b, h.k); if (v > .02) out.push({ heap: h, p: v }); }
  for (const s of b.shelters || []) { if (!s.here || s.burn) continue; const side = sbSideTo(b, s, { x, y }); if (!side) continue; const v = p(Math.hypot(s.x - x, s.y - y) / SB.m - sbRadius(s), burnOf(side.m)[0]) * (1 - .9 * (s.soak || 0)); if (v > .02) out.push({ s, side, p: v }); }
  const D = wfDry(R, k.tile) - WF.dry; if (D > 0 && wfFuel(R, k.tile) > 0 && !wfRing(R, b, k.tile)) out.push({ land: 1, p: clamp(D * 1.2 * hold * size / 2.5, 0, .6) * rain });
  return out.sort((a, c) => c.p - a.p); }
function pitSparks(R, b, k) { const got = []; pitNear(R, b, k).forEach((q, i) => { if (hash2(R.day * 3 + i, k.runs + k.tile, 972) >= q.p) return; if (q.heap) got.push(...heapBurn(R, b, q.heap)); else if (q.s) { if (!q.s.burn) { fbIgnite(R, b, q.s, q.side, 'pit'); got.push(sbName(q.s)); } } else if (wfLight(R, k.tile, 'camp')) { b.wild = { n: 0, day: R.day }; b.alarm = { day: R.day, uid: 0, x: k.tile % R.S + .5, y: ((k.tile / R.S) | 0) + .5 }; got.push('the dry land around the camp'); } });
  return got.length ? ` Sparks flew out and set alight: ${[...new Set(got)].join(', ')}!` : ''; }
// a heap at camp burns, and may light the next one or a building. People save what they can. Gives the names of all that caught
function heapBurn(R, b, h, seen) { seen = seen || new Set(); if (seen.has(h.i)) return []; seen.add(h.i); const have = heapOf(b, h.k), n = Math.min(have, h.n) * clamp(1.05 - .3 * fbHands(R, b), .35, 1); if (!(n > 0)) return []; const names = [itemName0(b, h.k).toLowerCase()], got = useItem(b, h.k, n), C = got * itemC(b, h.k); R.co2[airOf(R, b.camp)] += C * .9; R.somC[b.camp] += C * .1; if (b.wet && b.wet[h.k]) b.wet[h.k] = Math.min(b.wet[h.k], b.items[h.k]);
  (b.heapFire = (b.heapFire || []).filter(q => R.day - q.day < 5)).push({ x: h.x, y: h.y, day: R.day }); (b.burnt = b.burnt || []).unshift({ x: h.x, y: h.y, r: .7, day: R.day, id: -1 - h.i }); b.burnt.length = Math.min(b.burnt.length, 12); b.alarm = { day: R.day, uid: 0, x: h.x, y: h.y };
  for (const o of campHeapList(R, b)) { const gap = Math.hypot(o.x - h.x, o.y - h.y) / SB.m - 2 * HEAP_R; if (!seen.has(o.i) && gap < 1.6 && hash2(R.day + o.i, h.i, 973) < .8 * tinderOf(o.at) * (1 - Math.max(0, gap) / 1.6) * heapDry(b, o.k)) names.push(...heapBurn(R, b, o, seen)); }
  for (const s of b.shelters || []) { if (!s.here || s.burn) continue; const side = sbSideTo(b, s, h), gap = Math.hypot(s.x - h.x, s.y - h.y) / SB.m - HEAP_R - sbRadius(s); if (side && gap < 1.6 && hash2(R.day + s.uid, h.i, 974) < .8 * tinderOf(burnOf(side.m)[0]) * (1 - Math.max(0, gap) / 1.6) * (1 - .9 * (s.soak || 0))) { fbIgnite(R, b, s, side, 'pit'); names.push(sbName(s)); } }
  return names; }

// ================================================================== fire in the open: grass, forests, camps
// The land dries out from the day of the last rain. Dry grass and forests carry fire from tile to tile, faster with the west wind and
// uphill; rivers, lakes, bogs, bare rock and ground that burnt lately stop it, and rain puts it out. Lightning starts some fires. The others
// come from people: an open campfire without stones, embers left behind at an old camp, a burning building.
const WF = { max: 500, dry: .38 };
function wfInit(R) { if (R.tinder == null) R.tinder = .3; if (!R.char) R.char = new Float32Array(R.N).fill(-1e6); if (!R.scar) { R.scar = new Float32Array(R.N); R.snag = new Float32Array(R.N); } }
const wfRing = (R, b, i) => !!((R.cave && R.cave[i]) || ((b.tiles[i] || {}).pebble || 0) >= 6); // stones around it, or bare rock: sparks find nothing to burn
const wfOpen = (R, b) => b.fire.lit && !b.trek && !wfRing(R, b, b.camp) && !fireInside(b);
function wfStones(R, b) { const have = (b.tiles[b.camp] || {}).pebble || 0; if (have >= 6) return 'There are already stones around the fire.'; const n = Math.ceil(6 - have); if ((b.items.pebble || 0) < n) return `It takes ${n} river stones.`; placeOnTile(R, b, b.camp, 'pebble', n); return ''; }
// how readily tile i burns: 0 not at all .. 1 like tinder
function wfFuel(R, i) { if (R.type[i] !== 0 || (R.marsh && R.marsh[i]) || R.field[i]) return 0; const b = R.band, camp = b && !b.trek && i === b.camp ? .4 : 1; // trampled bare around the hearth
  return clamp(R.bioC[i] / 22, 0, 1) * .6 + clamp(R.herbC[i] / .9, 0, 1) * .55 > .12 ? clamp((clamp(R.bioC[i] / 22, 0, 1) * .6 + clamp(R.herbC[i] / .9, 0, 1) * .55) * clamp((R.day - R.char[i]) / 270, 0, 1), 0, 1) * camp : 0; }
// how dry the plants themselves are: litter dries in a week or two (R.tinder), leaves and wood follow the rain of the last month against what the
// warmth could dry up (R.rain30). In the dry season a whole forest is fuel, in the rains even a week of sun does not make it burn
const wfParch = R => { if (R.rain30 == null) return .5; const mean = ((R.climate && R.climate.rain) || 500) / 360; return clamp(1.1 - .9 * R.rain30 / Math.max(.35, R.E0 || 2), 0, 1) * clamp(1.75 - R.rain30 / mean, .1, 1); };
// under the closed roof of a rainforest the ground hardly ever dries
function wfDamp(R, i) { if (!R.woodK || !(R.climate.baseT > 18)) return 1; const m = R.rainY[i] / dryYear(tileT(R, i, R.climate.baseT), R.climate.amp); return 1 - .45 * clamp((m - .5) / .25, 0, 1) * clamp(R.bioC[i] / 25, 0, 1); }
const wfDry = (R, i) => R.tinder * clamp((R.T + 2) / 18, .1, 1) * (.35 + .65 * clamp(1.25 - R.soilW[i] / (CFG.SOIL_CAP * .7), 0, 1)) * (.25 + .85 * wfParch(R)) * wfDamp(R, i);
// 0: the fire creeps through the litter and only kills what is small or thin in the bark; 1: it runs from crown to crown and takes every tree
const wfCrown = (R, i) => clamp((wfDry(R, i) - .48) / .22, 0, 1);
const wfWood = (R, i) => R.bioC[i] > 6;
function wfLight(R, i, by) { if (R.burn[i] || R.type[i] !== 0) return false; wfInit(R); R.burn[i] = 1; const h = hash2(i, R.day, 961); R.fires.push({ idx: i, days: wfWood(R, i) ? 3 + Math.floor(h * 3) : 1 + Math.floor(h * 2), by }); return true; }
function wfStep(R) {
  wfInit(R); const mm = R.shower == null ? R.rainToday : R.shower, b = R.band, S = R.S; R.rain30 = R.rain30 == null ? R.rainToday : R.rain30 + (mm - R.rain30) / 40; R.tinder = clamp(R.tinder + (mm > .5 ? -mm * .09 : .011 * clamp((R.T + 2) / 16, 0, 1.6)), 0, 1);
  if (!R.fires.length) return; const next = [], wind = b && b.storm && b.storm.w || .35;
  for (const f of R.fires) { const i = f.idx, a = airOf(R, i), hb = R.herbC[i] * .5; let b0, l;
    if (R.tr) { l = Math.max(0, R.litC[i] - (f.keep || 0)) * .4; b0 = burnTrees(R, i, f); } else { const hard = .2 + .25 * clamp(wfDry(R, i), 0, 1); b0 = R.bioC[i] * hard; l = R.litC[i] * .4; R.bioC[i] -= b0; R.litN[i] += R.bioN[i] * hard; R.bioN[i] *= 1 - hard; }
    if (!f.src) { f.src = 1; if (typeof srcBurn === 'function') srcBurn(R, i, (f.c0 > 6 || f.hot) && wfCrown(R, i) > .3); }
    R.litC[i] -= l; R.herbC[i] -= hb; R.minN[i] += R.herbN[i] * .5; R.herbN[i] *= .5; R.co2[a] += b0 + l + hb; if (b0 > .5) R.stump[i] = 1; // the ash feeds the soil
    R.char[i] = R.day; f.days -= wfDry(R, i) < .2 ? 2 : 1; if (f.by && b && !f.n) { b.wild = b.wild || { n: 0 }; b.wild.n++; f.n = 1; }
    if (f.days > 0 && mm < 3 + 5 * hash2(i, R.day, 962)) next.push(f); else R.burn[i] = 0;
    if (mm > .8) continue; const x = i % S, y = (i / S) | 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const u = x + dx, v = y + dy; if (u < 0 || v < 0 || u >= S || v >= S) continue; const j = v * S + u; if (R.burn[j]) continue; let q = wfFuel(R, j); const D = wfDry(R, j) - WF.dry; if (D <= 0) continue; if (f.c0 > 6 && R.bioC[j] > .5 && R.type[j] === 0 && R.day - R.char[j] > 90 && !(R.marsh && R.marsh[j]) && nbrs8(R, j).filter(n => R.day - R.char[n] < 20).length > 3) q = Math.max(q, .7 * wfCrown(R, j)); /* the heat of a burning forest takes the few trees in its clearings too */ if (!q) continue;
      if (hash2(j + R.day * 5, i, 963) < clamp(.75 * D * (1 + .4 * wfCrown(R, j)) * q * (dx && dy ? .6 : 1) * (1 + dx * (.35 + .5 * wind)) * clamp(1 + (R.elev[j] - R.elev[i]) * 6, .5, 1.8), 0, .8)) { R.burn[j] = 1; next.push({ idx: j, days: wfWood(R, j) ? 2 + Math.floor(hash2(j, R.day, 964) * 3) : 1 + Math.floor(hash2(j, R.day, 965) * 2), hot: f.c0 > 6, by: f.by }); } } }
  R.fires = next.slice(0, WF.max); for (const f of next.slice(WF.max)) R.burn[f.idx] = 0;
  for (const h of R.herds) if (R.burn[h.idx]) { const j = nbrs8(R, h.idx).filter(j => R.type[j] === 0 && !R.burn[j]).sort((p, q) => R.char[p] - R.char[q])[0]; if (j != null) h.idx = j; } } // the animals run
// a burning building throws sparks into the grass around it
function wfSparks(R, b, s, A) { const D = wfDry(R, s.tile) - WF.dry; if (A > 0 && D > 0 && wfFuel(R, s.tile) > 0 && hash2(R.day, s.uid, 966) < clamp(A * .05 * D, 0, .4) && wfLight(R, s.tile, 'house')) { b.wild = { n: 0, day: R.day }; msg(R, `Sparks from ${sbName(s)} set the land around it alight!`, 'bad'); } }
// what people have to do with it, once a tick
function wfBand(R, b) {
  wfInit(R); const i = b.camp, D = wfDry(R, i) - WF.dry, storm = b.storm && b.storm.w || .3;
  if (wfOpen(R, b) && D > 0 && wfFuel(R, i) > 0 && hash2(R.day, 967, R.seed) < .012 * D * (1 + storm)) { // sparks from an open fire: the first time someone sees it in time
    const n = b.sparks = (b.sparks || 0) + 1, p = someAdult(R, b), stop = n === 1 || hash2(R.day, 968, R.seed) < .45 + .3 * (b.water ? 1 : 0) - .5 * D; if (stop) msg(R, `Sparks from the open fire lit the dry grass. ${p ? nameOf(R, p) : 'Someone'} stamped it out in time. Stones around the fire would hold the sparks back.`, 'warn'); else if (wfLight(R, i, 'camp')) { b.wild = { n: 0, day: R.day }; msg(R, 'Sparks from the open fire set the dry grass around the camp alight, and nobody could stop it!', 'bad'); b.warnWild = b.warnCamp = R.day; b.alarm = { day: R.day, uid: 0, x: i % R.S + .5, y: ((i / R.S) | 0) + .5 }; } }
  if (wfOpen(R, b) && D > .3 && R.day - (b.dryTold == null ? -1e9 : b.dryTold) > 120) { b.dryTold = R.day; msg(R, (b.items.pebble || 0) >= 6 ? 'The land is dry as tinder. Sparks from the open fire could set it alight. Lay stones around the fire: right-click the camp.' : 'The land is dry as tinder. Sparks from the open fire could set it alight. Six river stones around it would hold them back.', 'warn'); }
  if (b.embers && R.day >= b.embers.day) { const e = b.embers; b.embers = null; const d = wfDry(R, e.i) - WF.dry; if (d > 0 && wfFuel(R, e.i) > 0 && hash2(e.day, 969, R.seed) < clamp(d * 1.6, 0, .85) && wfLight(R, e.i, 'left')) { b.wild = { n: 0, day: R.day }; msg(R, 'Smoke behind you: the embers left at the old camp set the dry land alight.', 'bad'); } }
  if (R.fires.length) { let bd = 1e9, bi = -1; for (const f of R.fires) { const d = dist(R, f.idx, i); if (d < bd) { bd = d; bi = f.idx; } }
    if (!b.trek && bd <= 5 && bd > 0 && R.day - (b.warnWild == null ? -1e9 : b.warnWild) > 20) { b.warnWild = R.day; b.alarm = { day: R.day, uid: 0, x: bi % R.S + .5, y: ((bi / R.S) | 0) + .5 }; msg(R, `${bd <= 1.5 ? `A wildfire burns right beside the camp, to the ${dirName(R, i, bi)}.` : `A wildfire burns ${Math.round(bd)} tiles to the ${dirName(R, i, bi)} of the camp.`} Move away, or hope for rain.`, 'bad'); }
    if (!b.trek && bd <= 1.5) { let left = fbHands(R, b) * .22; for (const f of R.fires) if (dist(R, f.idx, i) <= 1.5) { const need = .3 + wfFuel(R, f.idx) + R.bioC[f.idx] / 25; if (left < need) continue; left -= need; f.days = 0; R.burn[f.idx] = 0; R.char[f.idx] = R.day; } R.fires = R.fires.filter(f => R.burn[f.idx]); } // they beat out what comes right up to the camp
    for (const s of b.shelters || []) if (!s.burn && R.burn[s.tile] && hash2(R.day, s.uid, 970) < .6 * (1 - (s.soak || 0))) { const f = fbSides(b, s).filter(f => sbHeld(s, f.key) > .05).sort((p, q) => p.mid[2] - q.mid[2])[0]; if (f) fbIgnite(R, b, s, { k: 'cov', key: f.key, m: s.cov[f.key][s.cov[f.key].length - 1], p: f.mid }, 'wild'); }
    if (R.burn[i] && !b.trek) { const a = airOf(R, i); let any = 0; for (const k of ['grass', 'stick', 'reed', 'bark']) { const n = heapOf(b, k) * .3; if (n < 1) continue; R.co2[a] += useItem(b, k, n) * RAW[k].C; if (b.wet && b.wet[k]) b.wet[k] = Math.min(b.wet[k], b.items[k]); any = 1; } for (const p of b.people) if (hash2(p.id, R.day, 971) < .15) p.health = Math.max(.12, p.health - .08); if (any && R.day - (b.warnCamp || -1e9) > 20) { b.warnCamp = R.day; msg(R, 'The wildfire runs through the camp. What lay in the open is burning.', 'bad'); } } }
  else if (b.wild && b.wild.day != null) { const n = b.wild.n; b.wild = null; if (n >= 3) { b.wildN = (b.wildN || 0) + n; msg(R, `The fire has died down. ${n} tiles of land burnt because of your people. The ash feeds new grass, but a forest takes many years to come back.`, 'warn'); } } }
const wfRisky = (R, b) => wfOpen(R, b) && wfDry(R, b.camp) - WF.dry > .08 && wfFuel(R, b.camp) > 0;
// the band leaves: is a fire left burning in dry grass? b.douse: the player had them put it out first
function wfLeave(R, b, from, lit) { const out = b.douse; b.douse = false; if (lit && !out && !wfRing(R, b, from) && !fireInside(b)) b.embers = { i: from, day: R.day + 3 }; }
if (typeof module !== 'undefined') module.exports = { fbRisk, fbJudge, fbStep, wfStep };
