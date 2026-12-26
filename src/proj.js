// ---------------------------------------------------------------- great works: raised by many hands, over more than one life
// Once a thinker has asked "what if we made one great thing together", the player can draw a work on any open ground the
// band knows: stones, timber, dug and heaped earth, a fire. Nothing in the drawing has a function. What it is, a ring,
// a gate the midsummer sun rises through, a chamber for the dead, follows only from where things stand.
// A great stone has a real weight. How it is moved is worked out by trying (haulTry), and the council takes it up.
// Nobody can write the plan down: it lives in people's heads. If the last one who knows it dies, what is not built yet
// is lost, and those who come after draw their own ending. Randomness here uses hash2, never R.rnd.
//
// b.projects: { id, name, x, y (centre, in tiles), tile, state 'draft'|'yes', ask null|'draft'|'talk', els, want, team [ids the player chose] | null,
//   cur { id, st 'haul'|'raise'|'do', path, k, t }, dawns {day of the year: 1}, hands {person id: {n, g}}, log, graves, C, day, done, lost, marks, J, pw }
// element: { id, k, x (metres east), y (metres north), h (height or length, m), r (bearing it lies along), nw (drawn, not agreed yet), st 0 planned, 1 in hand, 2 stands, t (share done), by [names], day, folk, C }
const MASTERY = ['', 'wise', 'seasoned', 'master', 'great master', 'legend'];
function enlLevel(p, d) { if (!(p.enl && p.enl[d] != null)) return 0; return Math.min(5, 1 + Math.floor(Math.max(0, ((p.xp || {})[d] || 0) - WISE_XP) / (WISE_XP * 1.5))); }
const GW = { rad: 10, m: .23, near: 8, far: 14, know: .5, pull: .035, push: .025, lift: .04, lever: .24, max: 60, rot: 12 * 360 }; // rad: metres from the middle to the edge; m: a metre in tiles; near: tiles from camp at which they can still work on it; pull: tonnes one person drags on a rope
const GEL = { // what a work is made of: only matter, no functions
  stone: { name: 'Standing stone', h: [.5, 5, 1.2] }, slab: { name: 'Stone laid across', h: [1, 5, 2.4] }, post: { name: 'Timber post', h: [1, 4, 2.4] },
  dig: { name: 'Dug earth', h: [1, 1, 1] }, heap: { name: 'Heaped earth', h: [.5, 3, 1] }, fire: { name: 'Fire place', h: [1, 1, 1] } };
const upEl = e => e.k === 'stone' || e.k === 'post';
const elTons = e => e.k === 'stone' ? .3 * e.h ** 3 : e.k === 'slab' ? .18 * e.h ** 3 : 0;
const projOn = b => !!(b.know.misc && b.know.misc.proposition);
const benchMax = b => projOn(b) ? 7 : 5; // planning together lets people hold more parts of an idea in mind
const works = b => b.projects || (b.projects = []);
const wkById = (b, id) => works(b).find(P => P.id === id) || null;
const wkOpen = P => P.els.filter(e => !e.nw && e.st !== 2);
const wkNear = (R, P, i, d) => Math.hypot(P.x - i % R.S - .5, P.y - ((i / R.S) | 0) - .5) <= d;
// north on the map is straight up the screen: a point e metres east and n metres north of the middle, in tiles
const wkAt = (P, e, n) => [P.x + (e - n) * .7071 * GW.m, P.y + (-e - n) * .7071 * GW.m];
const wkTile = (R, x, y) => clamp(Math.floor(y), 0, R.S - 1) * R.S + clamp(Math.floor(x), 0, R.S - 1);
const elTile = (R, P, e) => { const [x, y] = wkAt(P, e.x, e.y); return wkTile(R, x, y); };
// ---------------------------------------------------------------- the sun over the horizon
// where it comes up, in degrees from north through east; it sets at the mirror of that
function sunAz(R, doy) { const d = 23.44 * Math.sin(doy / 360 * 2 * Math.PI) * Math.PI / 180, l = (R.lat == null ? 45 : R.lat) * Math.PI / 180; return Math.acos(clamp(Math.sin(d) / Math.cos(l), -1, 1)) * 180 / Math.PI; }
const TURNS = { // the turning points a work can mark
  sr: { doy: 90, set: 0, name: 'the midsummer sunrise' }, ss: { doy: 90, set: 1, name: 'the midsummer sunset' },
  wr: { doy: 270, set: 0, name: 'the midwinter sunrise' }, ws: { doy: 270, set: 1, name: 'the midwinter sunset' } };
const turnAz = (R, k) => { const T = TURNS[k], a = sunAz(R, T.doy); return T.set ? 360 - a : a; };
// have they watched the sun turn back here: seen the longest (or shortest) day and the days on both sides of it
function turnSeen(R, b, P, k) { const c = TURNS[k].doy / TICKS_PER_DAY, D = P.dawns || {}, w = b.people.some(p => enl(p, 'nature')); return !!D[c] && (w || !!(D[c - 1] && D[c + 1])); }
const angOff = (a, c) => Math.abs(((a - c) % 360 + 540) % 360 - 180), brg = (x, y) => (Math.atan2(x, y) * 180 / Math.PI + 360) % 360;
// ---------------------------------------------------------------- what a set of things standing on the ground is
function workJudge(R, els) {
  const ups = els.filter(upEl), slabs = els.filter(e => e.k === 'slab'), fires = els.filter(e => e.k === 'fire'), what = [], J = { turns: [], ring: 0, rows: 0, gates: 0, rooms: 0, mound: 0, z: {}, what };
  const near = (e, s) => { const a = s.r * Math.PI / 180, dx = e.x - s.x, dy = e.y - s.y, l = dx * Math.sin(a) + dy * Math.cos(a), w = dx * Math.cos(a) - dy * Math.sin(a); return Math.abs(l) <= s.h / 2 + .15 && Math.abs(w) <= .25 + s.h * .18; };
  for (const s of slabs) { const U = ups.filter(e => near(e, s)), top = Math.max(0, ...U.map(e => e.h)), L = U.filter(e => e.h > top - .5); s._on = L.map(e => e.id); J.z[s.id] = L.length >= 2 ? Math.min(...L.map(e => e.h)) : 0; if (L.length >= 3) J.rooms++; else if (L.length === 2) J.gates++; }
  const heaps = els.filter(e => e.k === 'heap'); J.mound = heaps.length; const covered = slabs.some(s => J.z[s.id] > 0 && s._on.length >= 3 && heaps.filter(h => Math.hypot(h.x - s.x, h.y - s.y) < s.h / 2 + 1.6).length >= 3);
  // a ring: things at one distance round a middle, with no wide gap in it
  const inGate = new Set(slabs.flatMap(s => J.z[s.id] ? s._on : [])), ringOf = (L, all, go = 0) => { if (L.length < 5) return null; all = all || L; let cx = 0, cy = 0; for (let it = 0; it < 3; it++) { const M = L.map(e => [e.x, e.y]); let sx = 0, sy = 0, n = 0; for (const a of M) for (const c of M) { sx += (a[0] + c[0]) / 2; sy += (a[1] + c[1]) / 2; n++; } cx = sx / n; cy = sy / n; }
    const ds = L.map(e => Math.hypot(e.x - cx, e.y - cy)).sort((a, c) => a - c), r = ds[ds.length >> 1]; if (r < 1.5) return null; const on = all.filter(e => Math.abs(Math.hypot(e.x - cx, e.y - cy) - r) < Math.max(.45, r * .12)); if (on.length < 5) return null; if (go < 2 && (on.length !== L.length || !go && all !== L)) return ringOf(on, all, go + 1); // look again with only those that lie on it
    const A = on.map(e => brg(e.x - cx, e.y - cy)).sort((a, c) => a - c); let gap = 0; A.forEach((a, i) => gap = Math.max(gap, ((A[(i + 1) % A.length] - a) + 360) % 360)); return gap < 100 ? { on, r, x: cx, y: cy } : null; };
  const findRing = L => { let best = ringOf(L); if (best || L.length < 6) return best; const better = r => { if (r && (!best || r.on.length > best.on.length)) best = r; };
    const left = new Set(L); while (left.size) { const g = [left.values().next().value]; left.delete(g[0]); for (let i = 0; i < g.length; i++) for (const q of left) if (Math.hypot(q.x - g[i].x, q.y - g[i].y) < 2.7) { left.delete(q); g.push(q); } better(ringOf(g)); } // things that stand close to each other belong together
    for (const c of [fires[0], { x: 0, y: 0 }]) if (c) for (const e of L) { const r = Math.hypot(e.x - c.x, e.y - c.y); if (r > 1.5) better(ringOf(L.filter(q => Math.abs(Math.hypot(q.x - c.x, q.y - c.y) - r) < Math.max(.4, r * .08)))); } return best; }; // or they go round one middle
  const ring = findRing(ups);
  if (ring) { J.ring = ring.on.length; J.rr = ring.r; }
  const dug = els.filter(e => e.k === 'dig'); J.ditch = !!(dug.length >= 8 && findRing(dug));
  // rows: four or more in one straight line
  const used = new Set(ring ? ring.on.map(e => e.id) : []), rows = []; for (let i = 0; i < ups.length; i++) for (let j = i + 1; j < ups.length; j++) { const a = ups[i], c = ups[j], l = Math.hypot(c.x - a.x, c.y - a.y); if (l < 3) continue; const L = ups.filter(e => { const t = ((e.x - a.x) * (c.x - a.x) + (e.y - a.y) * (c.y - a.y)) / l; return t > -.1 && t < l + .1 && Math.abs((e.x - a.x) * (c.y - a.y) - (e.y - a.y) * (c.x - a.x)) / l < .35; }); if (L.length >= 4) rows.push({ L, l, b: brg(c.x - a.x, c.y - a.y) }); }
  rows.sort((a, c) => c.L.length - a.L.length || c.l - a.l); const inRow = new Set(); for (const q of rows) { if (q.L.some(e => inRow.has(e.id)) || q.L.filter(e => used.has(e.id)).length > 1) continue; q.L.forEach(e => inRow.add(e.id)); J.rows++; (J.rowB = J.rowB || []).push(q.b); }
  // the heart: the fire, or the middle of the ring, or the middle of it all
  const all = ups.concat(slabs), H = fires.length ? fires[0] : ring || (all.length ? { x: all.reduce((a, e) => a + e.x, 0) / all.length, y: all.reduce((a, e) => a + e.y, 0) / all.length } : { x: 0, y: 0 }); J.heart = [H.x, H.y];
  // what a person standing in the heart sees on the horizon where the sun turns: a stone that stands out, a gate, or a row that leads there
  const mean = ups.length ? ups.reduce((a, e) => a + e.h, 0) / ups.length : 0, ptr = [];
  if (fires.length || ring) for (const e of ups) { const d = Math.hypot(e.x - H.x, e.y - H.y); if (d < 2.5 || inGate.has(e.id)) continue; if ((ring && !ring.on.includes(e) && d > ring.r + 1.2) || (!ring && !inRow.has(e.id)) || e.h >= mean * 1.3) ptr.push([brg(e.x - H.x, e.y - H.y), 3]); }
  for (const s of slabs) if (J.z[s.id] && s._on.length === 2) { const d = Math.hypot(s.x - H.x, s.y - H.y); if (d > 1.5) ptr.push([brg(s.x - H.x, s.y - H.y), 3.5]); else ptr.push([(s.r + 90) % 360, 4], [(s.r + 270) % 360, 4]); }
  for (const a of J.rowB || []) ptr.push([a, 3], [(a + 180) % 360, 3]);
  for (const k in TURNS) if (ptr.some(([a, tol]) => angOff(a, turnAz(R, k)) <= tol)) J.turns.push(k);
  const stones = els.filter(e => e.k === 'stone' || e.k === 'slab'), wood = els.filter(e => e.k === 'post').length;
  if (ring) what.push(`${ring.on.length} ${ring.on.every(e => e.k === 'stone') ? 'stones' : ring.on.every(e => e.k === 'post') ? 'posts' : 'stones and posts'} stand in a ring`);
  if (J.rows) what.push(J.rows === 1 ? 'a long row leads the eye across the land' : `${J.rows} long rows lead the eye across the land`);
  if (J.gates) what.push(J.gates === 1 ? 'two uprights carry a stone, like a gate' : `${J.gates} gates of three stones`);
  if (J.rooms) what.push(covered ? 'a stone chamber lies hidden under a hill' : 'a great stone rests on others, like a roof'); J.tomb = J.rooms > 0; J.hill = covered;
  if (J.mound >= 4 && !covered) what.push('a hill made by hands'); if (J.ditch) what.push('a ditch closes it off from the everyday world'); if (fires.length) what.push('a fire burns at its heart');
  if (!what.length && ups.length) what.push(ups.length === 1 ? 'one upright alone, seen from afar' : `${ups.length} uprights, with no shape people can read yet`); if (!els.length) what.push('nothing yet');
  const tons = stones.reduce((a, e) => a + elTons(e), 0); J.tons = tons; J.n = els.length;
  let v = Math.sqrt(tons) * .11 + wood * .012 + J.mound * .008 + dug.length * .006 + (ring ? .14 : 0) + Math.min(3, J.rows) * .07 + Math.min(4, J.gates) * .07 + (J.tomb ? .14 : 0) + (covered ? .08 : 0) + (J.ditch ? .05 : 0) + (fires.length ? .04 : 0); v *= 1 + .18 * Math.min(2, J.turns.length); J.power = els.length ? clamp(v, .01, 1) : 0; return J; }
const wkBuilt = P => P.els.filter(e => e.st === 2), wkPlan = P => P.els;
function wkRefresh(R, P) { P.J = workJudge(R, wkBuilt(P)); P.pw = P.J.power * (P.done ? 1 : .6); P.what = P.J.what.slice(); P.v = (P.v || 0) + 1; }
// ---------------------------------------------------------------- moving a great stone: what helps is decided by its weight, not by its name
const HAUL = { // the things that can be put to work, and in which kind of job
  rope: { max: 8, for: ['drag', 'raise', 'lift'], name: 'Ropes' }, wet: { max: 1, for: ['drag'], name: 'Water on the track' }, sled: { max: 1, for: ['drag'], name: 'Two logs as runners' },
  pole: { max: 8, for: ['drag'], name: 'Thin poles underneath' }, log: { max: 8, for: ['drag'], name: 'Round logs underneath' },
  pit: { max: 1, for: ['raise'], name: 'A hole with one sloping side' }, ramp: { max: 1, for: ['raise', 'lift'], name: 'A ramp of earth' }, lever: { max: 10, for: ['raise', 'lift'], name: 'Long poles as levers' }, legs: { max: 1, for: ['raise'], name: 'Two poles tied into a frame' }, crib: { max: 1, for: ['lift'], name: 'Logs stacked crosswise' } };
const HAUL_USE = { rope: { tie: 1 }, sled: { log: 2 }, pole: { pole: 1 }, log: { log: 1 }, lever: { pole: 1 }, legs: { pole: 2, tie: 1 }, crib: { log: 6 } };
const HAUL_MODE = { drag: 'Move it', raise: 'Stand it up', lift: 'Lay it on top' };
function haulCant(R, b, k) { // why the band cannot use this yet
  if ((k === 'rope' || k === 'legs') && !supTieKnown(b)) return 'Nobody knows how to make cord yet.'; if (['sled', 'log', 'crib'].includes(k) && !matFound(b, 'log')) return 'They have never brought a log to camp.';
  if (['pole', 'lever', 'legs'].includes(k) && !matFound(b, 'pole')) return 'They have never cut a straight pole.'; if ((k === 'pit' || k === 'ramp') && !((b.caps || {}).dig >= 15)) return 'They have nothing that digs well enough.'; return ''; }
function haulTry(mode, set, m, n, x = {}) { // m tonnes, n people. Gives back what it takes, what they give (in tonnes of pull) and what goes wrong
  const S = k => +set[k] || 0, hold = x.hold || 4, beat = x.beat || 1, o = { need: 0, give: 0, why: '', set, mode };
  const pullers = (free, k) => Math.min(free, S('rope') * hold) * k;
  if (mode === 'drag') { const small = S('pole'), big = S('log'), rolls = small + big, bear = small * .3 + big * 1.6; let mu = S('wet') ? .5 : .62;
    if (S('sled')) mu = S('wet') ? .22 : .42; let free = n;
    if (rolls) { if (rolls < 3) o.why = 'tip'; else if (bear < m * .8) o.why = small && !big ? 'crush' : 'sink'; else { mu = (S('sled') ? .075 : .13) * (S('wet') ? 1.7 : 1); o.shift = n > 7 ? 2 : 1; free = Math.max(0, n - o.shift); } if (o.why) mu = Math.min(mu, .55); }
    o.mu = mu; o.need = m * mu; const roped = Math.min(free, S('rope') * hold), push = Math.min(free - roped, 4); o.give = (roped * GW.pull + push * GW.push) * beat; }
  else if (mode === 'raise') { let f = .5; if (S('pit')) f *= .62; if (S('ramp')) f *= .6; o.need = m * f; const lev = Math.min(n, S('lever')), left = n - lev, rp = Math.min(left, S('rope') * hold), hands = Math.min(left - rp, 6);
    o.give = (lev * GW.lever * .6 + rp * GW.pull * (S('legs') ? 1.7 : 1) + hands * GW.lift) * beat; if (!S('pit') && m > .35) { o.why = 'slide'; } else if (lev && o.need / Math.max(1, lev) > .9) o.why = 'snap'; }
  else { const lev = Math.min(n, S('lever')), left = n - lev; if (!S('ramp') && !S('crib')) { o.need = m; o.give = Math.min(n, 6) * GW.lift * beat; o.why = m > .2 ? 'high' : ''; }
    else if (S('crib')) { o.need = m * .5; o.give = lev * GW.lever * .7 * beat + Math.min(left, 4) * GW.lift; if (!lev) o.why = 'nolever'; } else { o.need = m * (.62 + .28); o.give = (Math.min(left, S('rope') * hold) * GW.pull + Math.min(4, Math.max(0, left - S('rope') * hold)) * GW.push + lev * GW.lever * .5) * beat; } }
  o.ok = !o.why && o.give >= o.need; if (!o.ok && !o.why) o.why = 'heavy'; o.margin = o.need > 0 ? o.give / o.need : 9; return o; }
const HAUL_WHY = { heavy: 'It does not move. Too heavy for them this way.', tip: 'The stone tips off: it needs at least three to roll on.', crush: 'The thin poles crack under the weight.', sink: 'The logs are pressed into the ground. More of them would share the weight.', slide: 'The foot of the stone slides away. Nothing holds it in place.', snap: 'The levers snap. More of them, or a gentler way up.', high: 'Nobody can lift that above their head.', nolever: 'The logs are ready beside it, but nothing lifts the stone onto them.' };
function haulMax(mode, set, n, x) { let lo = 0, hi = GW.max; for (let k = 0; k < 24; k++) { const m = (lo + hi) / 2; if (haulTry(mode, set, m, n, x).ok) lo = m; else hi = m; } return lo; } // the heaviest stone n people can do it with
const haulWay = (b, mode) => (b.stoneWays && b.stoneWays[mode]) || {};
function haulX(b) { const c = supCords(b).reduce((a, k) => Math.max(a, cordOf(b, k) || .4), 0) || .5; return { hold: Math.round(2 + 4 * Math.min(1, c)), beat: 1 + (typeof musicLevel === 'function' && musicLevel(b) > 0 ? .1 + .1 * musicLevel(b) : 0) }; } // how many one rope holds; a drum or a song keeps them pulling together
function haulNeeds(set) { const n = {}; for (const k in set) if (set[k] && HAUL_USE[k]) for (const m in HAUL_USE[k]) n[m] = (n[m] || 0) + HAUL_USE[k][m] * set[k]; return n; }
const haulSame = (a, c) => Object.keys(HAUL).every(k => (+(a || {})[k] || 0) === (+(c || {})[k] || 0));
// a way that worked is brought to the council by whoever tried it
function haulBring(R, b, mode, set, p) { const s = {}; for (const k in set) if (set[k]) s[k] = set[k]; if (haulSame(s, haulWay(b, mode))) return 'They already do it this way.'; const L = b.haulIdeas || (b.haulIdeas = []); b.haulIdeas = L.filter(x => x.mode !== mode); b.haulIdeas.push({ id: 'h' + (b.nextId++), mode, set: s, who: nameOf(R, p), pid: p.id, day: R.day }); return ''; }
// ---------------------------------------------------------------- drawing one
function wkWhyNot(R, b, x, y) { const S = R.S, i = wkTile(R, x, y); if (x < 3 || y < 3 || x > S - 3 || y > S - 3) return 'Too close to the edge of the valley.'; if (R.type[i] !== 0) return 'Pick dry land.'; if (!seenBy(R, i)) return 'Nobody has been there yet.';
  if (!reachable(R, i, GW.far)) return 'Too far from camp.'; let wood = 0, wet = 0, lo = 9, hi = -9, n = 0; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { if (Math.hypot(dx, dy) > 2.3) continue; const j = wkTile(R, x + dx, y + dy); n++; if (R.type[j] !== 0) wet++; else { if (R.bioC[j] > 9) wood++; lo = Math.min(lo, R.elev[j]); hi = Math.max(hi, R.elev[j]); } }
  if (wet > n * .3) return 'There is too much water around it.'; if (wood > n * .45) return 'The trees stand too close: nobody would see the sky.'; if (hi - lo > .2) return 'The ground is too steep.';
  if (works(b).some(P => Math.hypot(P.x - x, P.y - y) < 2 * GW.rad * GW.m)) return 'Another great work stands too close.'; if (Math.hypot(b.camp % S + .5 - x, ((b.camp / S) | 0) + .5 - y) < GW.rad * GW.m * .7) return 'Too close to the fire at camp.'; return ''; }
function wkSite(R, x, y) { const i = wkTile(R, x, y), L = wkRocks(R, i); return { rock: L.length ? L[0].d : -1, high: R.elev[i] }; }
function wkNew(R, b, x, y) { const P = { id: 'w' + (b.nextId++), name: '', x, y, tile: wkTile(R, x, y), state: 'draft', ask: 'draft', els: [], nid: 1, want: 0, team: null, dawns: {}, hands: {}, log: [], graves: [], C: 0, made: R.day }; works(b).push(P); P.J = workJudge(R, []); P.pw = 0; return P; }
function wkCanPut(R, P, k, x, y) { if (Math.hypot(x, y) > GW.rad + .05) return 'Too far from the middle.'; const [tx, ty] = wkAt(P, x, y), j = wkTile(R, tx, ty); if (R.type[j] !== 0 || (R.marsh && R.marsh[j])) return 'The ground is under water there.'; if (P.els.length >= 90) return 'Nobody could remember a bigger plan than this.';
  if (k === 'slab') return ''; const min = k === 'heap' || k === 'dig' ? .5 : .55; if (P.els.some(e => (k === 'heap' || k === 'dig' ? e.k === k || (k === 'dig' && upEl(e)) : e.k !== 'slab' && e.k !== 'heap') && Math.hypot(e.x - x, e.y - y) < min)) return 'Something stands there already.'; return ''; }
function wkPut(R, P, k, x, y, h, r) { const why = wkCanPut(R, P, k, x, y); if (why) return why; P.els.push({ id: P.nid++, k, x, y, h: clamp(h || GEL[k].h[2], GEL[k].h[0], GEL[k].h[1]), r: r || 0, st: 0, t: 0, nw: 1 }); if (P.ask !== 'talk') P.ask = 'draft'; else P.ask = 'draft'; return ''; }
function wkErase(P, id) { P.els = P.els.filter(e => e.id !== id || !e.nw); P.ask = P.els.some(e => e.nw) ? 'draft' : P.state === 'yes' ? null : 'draft'; }
function wkBring(R, b, P) { if (!projOn(b)) return 'Nobody has thought of working together on one great thing yet.'; if (!P.els.some(e => e.nw)) return 'Draw something first.'; const p = b.people.filter(p => p.age >= 14).sort((x, y) => enlLevel(y, 'thought') + enlLevel(y, 'spirit') + ((y.plan || {})[P.id] || 0) - enlLevel(x, 'thought') - enlLevel(x, 'spirit') - ((x.plan || {})[P.id] || 0) || y.age - x.age)[0]; if (!p) return 'Nobody is old enough to speak for it.';
  P.ask = 'talk'; P.who = nameOf(R, p); P.pid = p.id; return ''; }
function wkLabour(R, b, P, els) { // about how many days the work takes with n hands
  const n = Math.max(1, P.want || wkWant(b)), X = haulX(b), d = Math.max(3, wkSite(R, P.x, P.y).rock); let t = 0, heavy = 0; for (const e of els) { const m = elTons(e); if (m) { const D = haulTry('drag', haulWay(b, 'drag'), m, n, X), U = haulTry(e.k === 'slab' ? 'lift' : 'raise', haulWay(b, e.k === 'slab' ? 'lift' : 'raise'), m, n, X); if (!D.ok || (e.k === 'stone' ? !U.ok : false)) heavy++; t += d / .045 / clamp(D.margin, .7, 2.5) + (20 + m * 25) / clamp(U.margin, .7, 2.5); } else t += wkEasy(b, P, e) / n; } return { days: t / TICKS_PER_DAY, heavy }; }
const wkEasy = (b, P, e) => e.k === 'post' ? 14 * e.h : e.k === 'dig' ? 50 * 25 / clamp((b.caps || {}).dig || 10, 15, 60) : e.k === 'heap' ? (30 + 25 * e.h) : 15; // hours of one pair of hands
// ---------------------------------------------------------------- who works on it, who knows the plan
const wkCrew = (b, P) => b.people.filter(p => p.ord && p.ord.kind === 'work' && p.ord.work === P.id);
const planOf = (p, P) => (p.plan || {})[P.id] || 0;
const wkKnow = (b, P) => b.people.filter(p => planOf(p, P) >= GW.know).sort((x, y) => planOf(y, P) - planOf(x, P));
function wkLearn(p, P, v) { (p.plan = p.plan || {})[P.id] = clamp(planOf(p, P) + v, 0, 1); }
const wkWant = b => clamp(Math.round(adults(b) * .4), 1, 12);
const workActive = (R, b) => b.trek ? null : works(b).find(P => P.state === 'yes' && !P.rest && !P.lost && wkOpen(P).length && wkNear(R, P, b.camp, GW.near)) || null;
const projActive = b => works(b).find(P => P.state === 'yes' && wkOpen(P).length) || null;
function wkAdd(R, b, P, p) { if (p.ord && p.ord.kind === 'work') return ''; return giveOrder(R, b, p, { kind: 'work', idx: -1, work: P.id }); }
function wkSend(R, b, p) { if (p.ord && p.ord.kind === 'work') endOrder(R, b, p, true); }
function wkGather(R, b, P) { const team = wkCrew(b, P), want = P.want || Math.max(wkWant(b), P.more || 0), fit = p => p.age >= 13 && p.health > .4 && !p.ord && p.mode !== 'pin';
  if (P.team) { for (const p of team) if (!P.team.includes(p.id)) wkSend(R, b, p); for (const id of P.team) { const p = b.people.find(q => q.id === id); if (p && p.age >= 12 && p.health > .3 && !p.ord) wkAdd(R, b, P, p); } return; }
  while (team.length > want) wkSend(R, b, team.pop()); if (team.length >= want) return; assignRoles(b); const by = (x, y) => aptScore(y, 'build') + (y.age < 25 ? .6 : 0) + planOf(y, P) * 2 - aptScore(x, 'build') - (x.age < 25 ? .6 : 0) - planOf(x, P) * 2; // the young come along to learn it
  const take = (role, ok) => { while (team.length < want && ok()) { assignRoles(b); const p = b.people.filter(p => fit(p) && p.role === role).sort(by)[0]; if (!p || wkAdd(R, b, P, p)) break; team.push(p); } };
  take('idle', () => true); take('craft', () => !b.queue.length); take('hunt', () => b.fed > .95 && b.jobs.hunt > 1); take('gather', () => b.jobs.gather > 1); take('forage', () => b.fed > .9 && b.jobs.forage > Math.max(3, b.people.length * .28)); }
// people of a friendly tribe who come to pull along
function wkGuests(R, b, P) { const out = []; for (const o of R.others || []) if (o.kind === 'folk' && o.met && o.pop > 3 && !o.trek && !o.feud && o.rel >= .35 && Math.hypot(P.x - o.camp % R.S, P.y - ((o.camp / R.S) | 0)) <= 34) out.push({ o, n: clamp(Math.floor(o.pop * (o.ally ? .5 : .3)), 1, 8) }); return out; }
// ---------------------------------------------------------------- where the great stones come from
const isRock = (R, i) => R.type[i] === 0 && (R.stone[i] || R.elev[i] > .68 || (R.cave && R.cave[i]));
function wkRocks(R, from) { // rocky ground they can drag from, nearest first
  if (R._rocks && R._rocks.k === from + ':' + (R.crossN || 0)) return R._rocks.L; const S = R.S, d = new Int16Array(R.N).fill(-1), q = [from], L = []; d[from] = 0; for (let h = 0; h < q.length && L.length < 24; h++) { const i = q[h], x = i % S, y = (i / S) | 0; if (d[i] > 2 && isRock(R, i)) L.push({ i, d: d[i] }); if (d[i] > 45) break;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, j = ny * S + nx; if (nx < 0 || ny < 0 || nx >= S || ny >= S || d[j] >= 0 || !passable(R, j)) continue; d[j] = d[i] + 1; q.push(j); } }
  R._rocks = { k: from + ':' + (R.crossN || 0), L }; return L; }
// ---------------------------------------------------------------- the work, tick by tick
const PH = { dig: 0, stone: 1, post: 1, fire: 2, slab: 2, heap: 3 };
function wkNext(P) { const L = wkOpen(P); if (!L.length) return null; const one = L.find(e => e.id === P.next); if (one && one.k !== 'slab') return one; const ph = Math.min(...L.map(e => PH[e.k])); return L.find(e => PH[e.k] === ph); }
function wkSay(R, P, t) { P.log.unshift({ day: R.day, t }); if (P.log.length > 24) P.log.length = 24; }
function wkWish(R, b, need) { const W = b.wkW = b.wkW || {}; for (const k in W) if (!need[k]) { if (b.wish[k] === W[k][1]) b.wish[k] = W[k][0]; delete W[k]; } // the gatherers' list goes up while something is missing, and back afterwards
  for (const k in need) { if (!GATHER[k]) continue; const n = Math.ceil(need[k]); if (W[k] && W[k][1] === n && b.wish[k] === n) continue; const base = W[k] && b.wish[k] === W[k][1] ? W[k][0] : b.wish[k] || 0; if (n > base) { supKnow(R, b, k); W[k] = [base, n]; b.wish[k] = n; } } }
function wkLack(R, b, need) { const out = {}, w = {}; for (const k in need) { const h = supHeld(b, k); if (h < need[k]) { out[k] = Math.ceil(need[k] - h); w[k === 'tie' ? supRawCords(R).find(c => matFound(b, c) && !supBlock(R, b, c)) || 'bark' : k] = need[k]; } } wkWish(R, b, w); return Object.keys(out).length ? out : null; }
function workStep(R, b) {
  if (R.day % 360 === 200) wkYears(R, b); if (!works(b).length) return; const tick = R.day % TICKS_PER_DAY, P = workActive(R, b);
  for (const p of b.people) if (p.ord && p.ord.kind === 'work' && (!P || p.ord.work !== P.id)) wkSend(R, b, p);
  for (const Q of works(b)) { const here = !b.trek && wkNear(R, Q, b.camp, GW.near); if (here) { if (Q.news) { wkBack(R, b, Q); } if (tick === 0) wkDawn(R, b, Q); Q.seen = R.day; } if (Q.state === 'yes') wkMind(R, b, Q, here); if (R.day % 360 === 90 || R.day % 360 === 270) wkFeast(R, b, Q, here); }
  if (!P) { if (Object.keys(b.wkW || {}).length) wkWish(R, b, {}); return; }
  if (b.fed < .72 && !P.hungry) { P.hungry = 1; msg(R, `Work on "${wkName(P)}" rests: everybody is needed to find food.`, 'warn'); } if (P.hungry && b.fed > .92) P.hungry = 0;
  if (P.hungry) { P.stall = 'hungry'; for (const p of wkCrew(b, P)) wkSend(R, b, p); return; }
  if (R.day % 3 === 0 || P.fresh) { wkGather(R, b, P); P.fresh = 0; } const team = wkCrew(b, P), n = team.length; if (tick >= DUSK_TICK + 2) return; // at night they sleep
  if (!n) { P.stall = 'hands'; return; } if (!wkKnow(b, P).length) return;
  const e = P.cur ? P.els.find(q => q.id === P.cur.id) : wkNext(P); if (!e || e.st === 2) { P.cur = null; return; } const lv = Math.max(0, ...team.map(p => enlLevel(p, 'build'))), sk = team.reduce((a, p) => a + workerSkill(p, 'build', b), 0) / n * (1 + .12 * lv), X = haulX(b); P.stall = '';
  if (!P.cur) { if (elTons(e)) { const L = wkRocks(R, P.tile); if (!L.length) { P.stall = 'rock'; return; } const s = L[Math.floor(hash2(e.id, P.nid, R.seed) * Math.min(L.length, 6))], path = routeTiles(R, s.i, elTile(R, P, e)); if (!path) { P.stall = 'rock'; return; } P.cur = { id: e.id, st: 'haul', path: [s.i].concat(path), k: 0, t: 0 }; }
    else { const need = e.k === 'post' ? { [e.h > 2.6 && matFound(b, 'log') ? 'log' : 'pole']: 1 } : e.k === 'fire' ? { pebble: 6 } : {}; if ((e.k === 'dig' || e.k === 'heap') && !((b.caps || {}).dig >= 10)) { P.stall = 'dig'; return; } const lack = wkLack(R, b, need); if (lack) { P.stall = 'stuff'; P.lack = lack; return; }
      let C = 0; for (const k in need) C += itemC(b, k) * useItem(b, k, need[k]); b.C += C; P.C += C; e.C = C; if (e.k === 'post') e.m = Object.keys(need)[0]; P.cur = { id: e.id, st: 'do', t: 0 }; } // the wood goes into the work and stays counted
    e.st = 1; }
  const c = P.cur, by = v => { for (const p of team) { xp(p, 'build', v * xpMult(p, 'build')); const teach = team.some(q => q !== p && planOf(q, P) >= GW.know); if (teach) wkLearn(p, P, .0009 * (p.age < 25 ? 1.4 : 1)); const H = P.hands[p.id]; if (!H) wkHand(R, b, P, p); } };
  if (c.st === 'do') { c.t += n * sk / wkEasy(b, P, e); e.t = Math.min(1, c.t); by(.35); if (c.t >= 1) wkDone(R, b, P, e, team); return; }
  const mode = c.st === 'haul' ? 'drag' : e.k === 'slab' ? 'lift' : 'raise', flat = e.k === 'slab' && !(workJudge(R, wkBuilt(P).concat([e])).z[e.id] > 0), m = elTons(e), way = haulWay(b, mode); let T = flat && mode === 'lift' ? { ok: true, margin: 1 } : haulTry(mode, way, m, n, X); c.guests = null;
  if (!T.ok && T.why === 'heavy') { const G = wkGuests(R, b, P), add = G.reduce((a, g) => a + g.n, 0); if (add) { const T2 = haulTry(mode, way, m, n + add, X); if (T2.ok) { T = T2; c.guests = G.map(g => ({ o: g.o.id, n: g.n, col: g.o.col })); if (!c.said) { c.said = 1; for (const g of G) { tribeFeel(R, g.o, .03, 'They helped to move a great stone.'); g.o.words = clamp(g.o.words + .04, 0, 1); } msg(R, `The stone is too heavy for your people alone. ${G.map(g => `${g.n} of ${theirs(g.o)}`).join(', ')} come to pull with them.`, 'good'); wkSay(R, P, `${Theirs(G[0].o)} came to help with a great stone.`); } } } }
  if (!T.ok) { P.stall = 'heavy'; if (T.why === 'heavy' && !P.want && !P.team && R.day % 3 === 0) P.more = Math.min(Math.max(P.more || 0, n) + 1, Math.floor(adults(b) * .65)); /* they call for more hands */ P.T = { mode, why: T.why, m, max: haulMax(mode, way, n, X), n }; return; }
  const need = haulNeeds(way), lack = wkLack(R, b, need); if (lack) { P.stall = 'stuff'; P.lack = lack; return; }
  by(.4); if (hasWise(b, 'music') && n) for (const p of team) if (enl(p, 'music')) xp(p, 'music', .3);
  if (c.st === 'haul') { c.k = Math.min(c.path.length - 1, c.k + .045 * clamp(T.margin, 1, 2.5) * (.8 + .2 * sk)); if (c.k >= c.path.length - 1) { c.st = 'raise'; c.t = 0; wkWear(R, b, P, way); } }
  else { c.t += clamp(T.margin, 1, 2.5) * sk / (20 + m * 25); e.t = Math.min(1, c.t); if (c.t >= 1) { wkWear(R, b, P, way); wkDone(R, b, P, e, team); } } }
function wkWear(R, b, P, way) { const lose = k => { if (!((b.items[k] || 0) >= 1)) return; const c = itemC(b, k) * useItem(b, k, 1); R.litC[P.tile] += c; }; if (way.rope) { const t = shTieItem(b); if (t) lose(t); } if (way.log || way.sled || way.crib) { P.wear = (P.wear || 0) + .5; if (P.wear >= 1) { P.wear = 0; lose('log'); } } else if (way.pole || way.lever) lose('pole'); } // cord frays, logs split
// everybody who ever laid a hand on it: which generation they are, counted from the ones who began
function wkHand(R, b, P, p) { const up = [p.mother, p.father].map(i => P.hands[i]).filter(Boolean), g = up.length ? Math.max(...up.map(h => h.g)) + 1 : p.age + (P.day - R.day) / 360 >= 13 ? 1 : 2; P.hands[p.id] = { n: nameOf(R, p), g }; if (g > (P.gen || 1)) { P.gen = g; const t = `${nameOf(R, p)} is the first of the ${ORD[g] || 'next'} generation to work on it.`; wkSay(R, P, t); msg(R, `"${wkName(P)}": ${t}`, 'good'); } lifeLog(R, p, `Began to work on "${wkName(P)}".`); }
const ORD = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'];
const wkName = P => P.name || 'The great work';
function wkDone(R, b, P, e, team) { e.st = 2; e.t = 1; e.day = R.day; const names = team.map(p => nameOf(R, p)); e.by = names.slice(0, 8); P.cur = null; P.more = 0; if (P.next === e.id) P.next = null; wkRefresh(R, P); const m = elTons(e), n = wkBuilt(P).filter(q => q.k === 'stone').length;
  if (e.k === 'stone' || e.k === 'slab') { wkSay(R, P, e.k === 'slab' ? P.J.z[e.id] > 0 ? 'A stone was laid on top of the others.' : 'A flat stone was laid on the ground.' : n === 1 ? 'The first stone stands.' : `Stone number ${n} stands.`); if (n === 1 && e.k === 'stone') msg(R, `The first stone of "${wkName(P)}" stands. ${names[0]} keeps a hand on it for a long time.`, 'good'); for (const p of team) moodFx(R, p, .06 + Math.min(.08, m * .02), TICKS_PER_DAY * 2, 'raised a stone'); }
  if (!wkOpen(P).length) wkFinish(R, b, P); }
function wkFinish(R, b, P) { const first = !P.done; P.done = R.day; wkWish(R, b, {}); wkRefresh(R, P); if (first) b.monuments = (b.monuments || 0) + 1; const y = Math.round((R.day - P.day) / 36) / 10, n = Object.keys(P.hands).length; for (const p of wkCrew(b, P)) { lifeLog(R, p, `Saw "${wkName(P)}" finished.`); moodFx(R, p, .2, TICKS_PER_DAY * 5, 'finished the great work'); wkSend(R, b, p); }
  const t = `"${wkName(P)}" stands: ${P.J.what.join(', ')}. ${n} people worked on it, over ${y} years.`; wkSay(R, P, `It stands. ${n} people worked on it, over ${y} years.`); msg(R, t, 'good'); }
// the plan in people's heads: it is told in the evening, fades when nobody is there to tell it, and dies with the last who knows it
function wkMind(R, b, P, here) { const open = wkOpen(P).length; if (R.day % TICKS_PER_DAY !== DUSK_TICK || !open || P.lost) return; const K = wkKnow(b, P), told = b.people.filter(p => p.age >= 8 && planOf(p, P) < .95);
  if (K.length && here) { const pick = P.pupil != null && b.people.find(p => p.id === P.pupil) || told.sort((x, y) => (x.age > 45) - (y.age > 45) || planOf(y, P) - planOf(x, P))[0]; if (pick && planOf(pick, P) < 1) { const was = planOf(pick, P); wkLearn(pick, P, (P.pupil === pick.id ? .06 : .02) * (hasWise(b, 'story') ? 1.8 : 1) * ((pick.traits || []).includes('curious') ? 1.3 : 1)); xp(K[0], 'story', .5); if (was < GW.know && planOf(pick, P) >= GW.know) { wkSay(R, P, `${nameOf(R, pick)} now knows the whole plan.`); lifeLog(R, pick, `Learned the plan of "${wkName(P)}" by heart.`); if (P.pupil === pick.id) P.pupil = null; } } }
  if (!here) for (const p of b.people) if (planOf(p, P)) wkLearn(p, P, -.004);
  if (wkKnow(b, P).length) { P.warn = wkKnow(b, P).length === 1 ? P.warn : 0; const k = wkKnow(b, P)[0]; if (wkKnow(b, P).length === 1 && k.age > 48 && !P.warn) { P.warn = 1; msg(R, `Only ${nameOf(R, k)} still knows the plan of "${wkName(P)}", and ${nameOf(R, k)} is growing old. Somebody has to learn it.`, 'warn'); } return; }
  if (P.marks && R.day - P.marks < 1080) { if (here) { const p = b.people.filter(p => p.age >= 14).sort((x, y) => aptScore(y, 'nature') - aptScore(x, 'nature'))[0]; if (p) { wkLearn(p, P, .6); wkSay(R, P, `${nameOf(R, p)} read the plan again from the sticks in the ground.`); msg(R, `Nobody was left who knew the plan of "${wkName(P)}". But the sticks still stood in the ground, and ${nameOf(R, p)} understood them.`, 'good'); } } return; }
  if (!here && b.people.some(p => planOf(p, P) > .2)) return; wkForget(R, b, P); }
function wkForget(R, b, P) { const n = wkOpen(P).length; if (P.cur) { const e = P.els.find(q => q.id === P.cur.id); if (e && e.C) { b.C -= e.C; P.C -= e.C; R.litC[P.tile] += e.C; } P.cur = null; } P.els = P.els.filter(e => e.st === 2 || e.nw); P.lost = R.day; wkRefresh(R, P); for (const p of wkCrew(b, P)) wkSend(R, b, p); wkSay(R, P, `The last one who knew the plan is gone. ${n} things were never built.`);
  msg(R, `Nobody alive knows how "${wkName(P)}" was meant to go on. What stands, stands. Those who come after can draw their own ending.`, 'bad'); }
function wkMarks(R, b, P) { const n = Math.min(12, wkOpen(P).length); if (!n) return 'There is nothing left to mark.'; if (!wkNear(R, P, b.camp, GW.near)) return 'The band is too far away from it.'; if (!((b.items.stick || 0) >= n)) return `It takes ${n} dry branches.`; const c = itemC(b, 'stick') * useItem(b, 'stick', n); R.litC[P.tile] += c; P.marks = R.day; wkSay(R, P, 'They marked the plan on the ground with sticks.'); return ''; }
// ---- dawn at the site: they put a stick where the sun comes up
function wkDawn(R, b, P) { const d = Math.round((R.day % 360) / TICKS_PER_DAY) % 20, was = Object.keys(TURNS).filter(k => turnSeen(R, b, P, k)).length; if (P.dawns[d]) return; P.dawns[d] = 1; const w = b.people.filter(p => p.age >= 12).sort((x, y) => aptScore(y, 'nature') + enlLevel(y, 'nature') * 3 - aptScore(x, 'nature') - enlLevel(x, 'nature') * 3)[0]; if (!w) return; xp(w, 'nature', 1.5);
  if (Object.keys(TURNS).filter(k => turnSeen(R, b, P, k)).length > was) { const s = turnSeen(R, b, P, 'sr') && d < 10; msg(R, `${nameOf(R, w)} watched the sunrise every morning from the ground of "${wkName(P)}". ${s ? 'For a long time it came up further and further to the north. Now it is turning back.' : 'For a long time it came up further and further to the south. Now it is turning back.'} A stone could mark that place.`, 'good'); wkSay(R, P, s ? 'They saw the summer sun turn back.' : 'They saw the winter sun turn back.'); } }
// ---- the two turning points of the year: people come together there
function wkFeast(R, b, P, here) { if (!here || !(P.pw > .06) || b.fed < .7) return; const doy = R.day % 360, hit = P.J.turns.filter(k => TURNS[k].doy === doy), F = wkGuests(R, b, P).map(g => g.o), sp = hasWise(b, 'spirit') ? 1.4 : 1; if (doy === 270 && !hit.length) return;
  b.feastUntil = R.day + TICKS_PER_DAY * 3; b.lastFeast = R.day; const eat = takeFood(b, Math.min(b.foodC * .25, b.people.length * FOOD_PER_DAY * 6), true); R.co2[airOf(R, b.camp)] += eat; for (const p of b.people) moodFx(R, p, (.08 + .1 * P.pw + (hit.length ? .06 : 0)) * sp, TICKS_PER_DAY * 4, 'the feast at the stones'); workXp(R, b, 'spirit', 2, 5); workXp(R, b, 'story', 2, 4); if (knows(b, 'rhythm')) workXp(R, b, 'music', 2, 4); if (hit.length) workXp(R, b, 'nature', 1, 6);
  for (const o of F) { tribeFeel(R, o, .06 + .06 * P.pw, 'They came to the feast at the stones.'); o.words = clamp(o.words + .08, 0, 1); } P.feasts = (P.feasts || 0) + 1;
  if (hit.length) { b.skyUntil = R.day + 400; const k = hit[0], first = !P.lit; P.lit = P.lit || { k, day: R.day }; P.litNow = { k, day: R.day }; wkSay(R, P, `The sun stood where the stones said it would: ${TURNS[k].name}.`); msg(R, `Everybody stands in "${wkName(P)}" and waits. Then the light comes, exactly where the stones say: ${TURNS[k].name}.${first ? ' From now on your people can count the days until the cold, and until the nuts fall.' : ''}`, 'good'); if (first) b.litWork = P.id; }
  else msg(R, `The longest day. Your people eat and dance at "${wkName(P)}" until the short night is over.`, 'good'); if (F.length) msg(R, `${F.map(Theirs).join(', ')} came to the feast with songs and food of their own.`, 'good'); }
const skyBonus = (R, b) => (b.skyUntil || 0) > R.day ? 1.08 : 1; // who can count the days is at the right place when things ripen
// ---- once a year: posts rot, and other people pass by a work that was left alone
function wkYears(R, b) { for (const P of works(b)) { let fell = 0; for (const e of P.els.slice()) if (e.k === 'post' && e.st === 2 && R.day - e.day > GW.rot && hash2(e.id, R.day, 1401) < .3) { P.els.splice(P.els.indexOf(e), 1); b.C -= e.C || 0; P.C -= e.C || 0; R.litC[P.tile] += e.C || 0; fell++; } if (fell) { wkSay(R, P, `${fell} rotten ${fell === 1 ? 'post' : 'posts'} fell.`); wkRefresh(R, P); }
    if (wkBuilt(P).length < 2 || R.day - (P.seen || 0) < 720 || (P.theirs || 0) >= 4) continue; const o = (R.others || []).filter(o => o.kind === 'folk' && o.pop >= 5 && Math.hypot(P.x - o.camp % R.S, P.y - ((o.camp / R.S) | 0)) <= 24).sort((x, y) => dist(R, x.camp, P.tile) - dist(R, y.camp, P.tile))[0]; if (!o) continue;
    let e = wkOpen(P).find(e => e.k === 'stone' && elTons(e) < 1.5); if (!e) for (let k = 0; k < 24 && !e; k++) { const a = hash2(k, R.day, 1402) * 6.283, r = (P.J.rr || 4) + 1.5 + hash2(k, R.day, 1403) * 2, x = Math.cos(a) * r, y = Math.sin(a) * r; if (!wkCanPut(R, P, 'stone', x, y)) P.els.push(e = { id: P.nid++, k: 'stone', x, y, h: 1 + hash2(k, R.day, 1404) * .5, r: 0 }); } if (!e) continue;
    if (P.cur && P.cur.id === e.id) P.cur = null; Object.assign(e, { st: 2, t: 1, day: R.day, by: [], folk: o.id }); P.theirs = (P.theirs || 0) + 1; P.news = { o: o.id, n: ((P.news || {}).n || 0) + 1 }; if (!wkOpen(P).length && P.state === 'yes' && !P.done) P.done = R.day; wkRefresh(R, P); } }
function wkBack(R, b, P) { const N = P.news, o = tribeById(R, N.o); P.news = null; if (!o) return; tribeMeet(R, b, o); tribeFeel(R, o, .08, 'They raised a stone beside yours.'); wkSay(R, P, `${Theirs(o)} have raised ${N.n === 1 ? 'a stone' : N.n + ' stones'} here while nobody was looking.`); msg(R, `Somebody has been at "${wkName(P)}" while your people were away. ${N.n === 1 ? 'A new stone stands' : N.n + ' new stones stand'} there, painted by ${theirs(o)}. They did not break anything. They went on with it.`, 'good'); }
// ---- the dead can be laid to rest there
function wkBury(R, b, name) { const P = works(b).find(P => wkBuilt(P).length && wkNear(R, P, b.camp, GW.near)); if (!P) return; P.graves.push(name); wkSay(R, P, P.J.tomb ? `${name} was laid in the stone chamber.` : `${name} was buried beside the stones.`); }
// what finished and growing works give: a place that draws people together (strongest near camp)
function monumentPower(R, b) { let v = 0; for (const P of works(b)) v += (P.pw || 0) * (!R || wkNear(R, P, b.camp, GW.near) ? 1 : .4); return Math.min(1.5, v); }
function wkGiveUp(R, b, P) { if (P.state === 'yes' && wkBuilt(P).length) { P.rest = P.rest ? 0 : 1; for (const p of wkCrew(b, P)) wkSend(R, b, p); wkWish(R, b, {}); return; } for (const p of wkCrew(b, P)) wkSend(R, b, p); wkWish(R, b, {}); b.C -= P.C; R.litC[P.tile] += P.C; b.projects = works(b).filter(q => q !== P); }
// the thinker's idea that makes all this possible
function propositionStep(R, b) {
  if (projOn(b) || typeof hasWise !== 'function') return;
  const t = b.people.filter(p => enlLevel(p, 'thought') > 0)[0]; if (!t) return;
  if (R.rnd() < .3 * ((b.needs || { m: 1 }).m)) { (b.know.misc = b.know.misc || {}).proposition = 1; const nm = nameOf(R, t); b.know.who.proposition = nm; b.know.from.proposition = [];
    const text = `${nm} stood up at the council and said: "What if we did not each make our own small things, but planned one great thing together, each of us doing what they know best?" The band can now take on great works (Buildings, Culture).`;
    b.tried = b.tried || []; b.tried.unshift({ who: nm, v: 'share', a: null, c: null, k: 'proposition', day: R.day, text }); msg(R, text, 'good'); }
}
// ---------------------------------------------------------------- at the council
function wkTopics(R, b) { const out = []; for (const P of works(b)) if (P.ask === 'talk') out.push({ id: 'g' + P.id + P.els.length, kind: 'work', P, who: P.who, title: P.state === 'yes' ? `What comes next at "${wkName(P)}"` : P.name || 'A great work', sub: `Drawn on the ground, with ${P.who}` });
  for (const x of b.haulIdeas || []) if (!x.aside) out.push({ id: x.id, kind: 'haul', x, who: x.who, title: x.mode === 'drag' ? 'A way to move great stones' : x.mode === 'raise' ? 'A way to stand great stones up' : 'A way to lay one stone on others', sub: `Tried out by ${x.who}` }); return out; }
function wkLean(R, b, p, T) { if (T.kind === 'haul') return .52 + (cWiseIn(p, 'build') || cWiseIn(p, 'craft') ? .12 : 0) + ((p.xp || {}).build > 20 ? .06 : 0); const J = T.J || (T.J = workJudge(R, wkPlan(T.P))), L = T.L || (T.L = wkLabour(R, b, T.P, T.P.els.filter(e => e.nw))); return .5 + .25 * J.power + clamp((((b.needs || {}).m || .5) - .6) * .3, -.1, .08) - Math.min(.07, L.days / 20 * .005) + (cWiseIn(p, 'spirit') || cWiseIn(p, 'thought') ? .16 : 0) + (cWiseIn(p, 'nature') && J.turns.length ? .15 : 0) + (T.P.graves.length ? .06 : 0) + (planOf(p, T.P) > .3 ? .12 : 0); }
function wkSpeak(R, b, T, say, me, fan, doubt) {
  if (T.kind === 'haul') { const S = T.x.set; say(me, T.x.mode === 'drag' ? S.log || S.pole ? 'We laid round wood under it, and it rolled. I walked beside it with one hand on it, and it rolled.' : S.sled ? 'We tied it on two logs, and it slid. Not easily, but it slid.' : 'All together, at the same moment. That is the whole secret.' : T.x.mode === 'raise' ? S.pit ? 'Dig the hole first, with one side sloping. The foot slips in by itself, and then it wants to stand.' : 'We pushed it up, and it stood.' : S.crib ? 'Lift one side a hand high, push a log under. Then the other side. By evening it lay higher than my head.' : 'Heap up earth until the ground is as high as the stones, and then just walk it there.', 'yes');
    if (fan) say(fan, 'I felt it move under my hands. A thing that heavy!', 'yes'); const D = ['And if it slips, who lies under it?', 'So many of us, for one stone.']; doubt.forEach((p, i) => say(p, D[i], 'doubt')); return; }
  const P = T.P, J = T.J || (T.J = workJudge(R, wkPlan(P))), L = T.L, y = Math.round(L.days / 2) / 10; say(me, P.state === 'yes' ? 'The old ones left it like this. I have walked round it many times, and I think it is not finished.' : J.turns.length ? 'Come and stand here with me. The sun comes back to the same place every year. I want our stones to say so.' : J.tomb ? 'We leave our dead behind, one here, one there. I want one place for all of them, that will still be there when nobody knows our names.' : 'I walked it out with my feet and drew it in the earth. I want us to make something that is still there when we are not.', 'yes');
  if (fan) say(fan, P.graves.length ? `${P.graves[P.graves.length - 1]} lies there. Of course we go on.` : y > 12 ? 'I will not see it finished. My daughter will. That is a good reason to begin.' : 'Then people will say: those were the ones who made it.', 'yes');
  const D = [L.heavy ? 'Have you tried to move such a stone? We cannot even lift a corner.' : y > 3 ? `That takes ${Math.round(y)} winters. Who finds our food in the meantime?` : 'Stones do not fill any belly.', 'And when we have to move on, we leave it all behind.']; doubt.forEach((p, i) => say(p, D[i], 'doubt')); }
function cDecideWork(R, b, T, v) { const A = cAgree(R, b, T); if (v === 'yes' && A.yes * 2 < A.n) return { why: `Only ${A.yes} of ${A.n} agree. Most of the circle must agree.` };
  if (T.kind === 'haul') { const x = T.x; b.haulIdeas = b.haulIdeas.filter(q => q !== x); if (v === 'yes') { (b.stoneWays = b.stoneWays || {})[x.mode] = Object.assign({}, x.set); msg(R, `The council took up ${x.who}'s way with great stones.`, 'good'); } else msg(R, `The council set aside ${x.who}'s way with great stones.`, 'info'); }
  else { const P = T.P; if (v === 'yes') { const first = P.state !== 'yes', me = b.people.find(p => p.id === P.pid); for (const e of P.els) delete e.nw; P.ask = null; P.state = 'yes'; P.lost = 0; P.marks = 0; P.rest = 0; P.fresh = 1; if (first) { P.day = R.day; P.gen = 1; } if (me) wkLearn(me, P, 1); for (const p of cAdults(b)) if (A.st[p.id] === 'yes') wkLearn(p, P, .1); wkSay(R, P, first ? `Begun. ${P.who} carries the plan.` : `The plan was changed. ${P.who} carries it now.`); msg(R, `The council agreed: ${A.yes} of ${A.n} want to build "${wkName(P)}". ${P.who} carries the plan. Teach it to the young, or it dies with ${P.who}.`, 'good'); }
    else { P.ask = 'draft'; msg(R, `The council does not want "${wkName(P)}" this way. The drawing stays in the dust.`, 'info'); } }
  cEnd(R, b, T, v); return { ok: true }; }
if (typeof module !== 'undefined') module.exports = { workJudge, haulTry, haulMax, workStep, wkNew, wkPut };
