// ---------------------------------------------------------------- trees: every one of them lives, dies and falls
// The world model keeps the carbon of all the wood on a tile (R.bioC). Here that wood stands in up to eight trees, each with a kind,
// a weight and an age. The two always agree: what the model lets a tile grow is shared out among its trees (the tall ones take the
// light), seedlings come up where there is light, and a tree that dies takes its weight out of the living wood and lays it in the
// litter, where it rots, feeds the soil and gives its carbon back to the air. So the forest follows rain, warmth and use by itself.
// R.tr: { sp, st, m, t, b, dir } with TREE_N places per tile. st: 0 free, 1 alive, 2 dead but standing, 3 lying, 4 a stump.
// m: tonnes of carbon (for the dead: what it weighed), t: the day it got into this state, b: the day it sprouted.
// dir: which way a lying one points, 0..3; 8 more when fire has burnt it black (burnTree in regrow.js).
// R.tr.down: the lying trees there is still something to take from; R.tr.job: how far people have got with a tree.
const TREE_N = 8, TREE_KINDS = ['pine', 'birch', 'oak', 'lime', 'ash', 'willow', 'spruce', 'holmoak', 'stonepine', 'fig', 'palm']; // only ever add at the end: saved games count on the order
const TREE_FULL = { pine: 6, birch: 4, oak: 8, lime: 7, ash: 6, willow: 5.5, spruce: 6, holmoak: 6.5, stonepine: 5.5, fig: 8, palm: 3.5 }; // tC of a fully grown one
const TREE_LIFE = { free: 0, live: 1, dead: 2, down: 3, stump: 4 }, TREE_DAY = 18; // every tile is looked at once a day
const treeAt = (i, s) => i * TREE_N + s;
const treeKind = (R, q) => TREE_KINDS[R.tr.sp[q]] || 'oak';
// how tall it is, 1 = fully grown; a tree twice as heavy is only a quarter taller
const treeH = (R, q) => clamp(Math.cbrt(R.tr.m[q] / TREE_FULL[treeKind(R, q)]), .14, 1.2);
const treeAgeYears = (R, q) => Math.max(1, Math.round((R.day - R.tr.b[q]) / 360));
// where in its tile it stands: a jittered 4 x 4 grid, so trees spread evenly
function treeUV(R, i, s) { const x = i % R.S, y = (i / R.S) | 0, W = R._trC || (Object.defineProperty(R, '_trC', { value: new Map(), configurable: true, writable: true, enumerable: false }), R._trC); let c = W.get(i);
  if (!c) { c = []; for (let k = 0; k < 16; k++) c.push([hash2(x, y, k + 700), k]); c.sort((a, b) => a[0] - b[0]); c = c.map(q => q[1]); W.set(i, c); }
  const k = c[s]; return [((k & 3) + .15 + hash2(x, y, s * 5 + 710) * .7) / 4 * .9 + .05, (((k >> 2) & 3) + .15 + hash2(y, x, s * 5 + 711) * .7) / 4 * .9 + .05]; }
const treeSpots = (R, i) => { treeUV(R, i, 0); return R._trC.get(i); }; // the grid cells in the order they are used; the last eight are left for bushes
const treeBurnt = (R, q) => R.tr.dir[q] >= 8, treeGrow = k => (WOODS[k] || WOODS.oak).grow;
// a kind for a new tree. The climate and the ground say which kinds can live here at all (woodMix). Among those it is a race for the light:
// where the sky is open, after a fire, a storm or an axe, birch and willow come first, for their seed flies far and their seedlings love
// the sun; under a closed roof only kinds that bear shade come up, and they take over as the first ones grow old. Heavy seeds, acorns and
// hazelnuts, need a parent close by. Roots that outlived a fire shoot again, and the heat opens the cones of pines.
function treePick(R, i, dice) { const T = R.tr, S = R.S, x = i % S, y = (i / S) | 0, mix = woodMix(R, i).filter(([k]) => TREE_KINDS.includes(k)); if (!mix.length) return TREE_KINDS.indexOf('willow'); const near = {}, home = {}, shade = clamp(R.bioC[i] / Math.max(.5, woodRoomC(R, i)) * 1.4, 0, 1);
  for (let v = Math.max(0, y - 2); v <= Math.min(S - 1, y + 2); v++) for (let u = Math.max(0, x - 2); u <= Math.min(S - 1, x + 2); u++) { const j = v * S + u, w = Math.abs(u - x) < 2 && Math.abs(v - y) < 2 ? 1 : .35; for (let s = 0; s < TREE_N; s++) { const q = treeAt(j, s), k = TREE_KINDS[T.sp[q]]; if (T.st[q] === 1 && T.m[q] > 1) near[k] = (near[k] || 0) + w; else if (j === i && T.st[q] === 2 && treeBurnt(R, q) && R.day - T.t[q] < 1440) home[k] = 1; } }
  let tot = 0; const L = mix.map(([k, f]) => { const g = treeGrow(k), v = f * ((1 - shade) * (.05 + .95 * g.light * g.light) + shade * Math.pow(g.shade, 1.5)) * (.04 + g.far * 1.1 + Math.min(1.6, (near[k] || 0) * .35) + (home[k] ? g.sprout * 1.6 + g.cones * .7 : 0)); tot += v; return [k, v]; });
  let r = dice(3) * tot; for (const [k, v] of L) { r -= v; if (r <= 0) return TREE_KINDS.indexOf(k); } return TREE_KINDS.indexOf(L[0][0]); }
function treeInit(R) {
  const n = R.N * TREE_N; R.tr = { sp: new Uint8Array(n), st: new Uint8Array(n), m: new Float32Array(n), t: new Float32Array(n), b: new Float32Array(n), dir: new Uint8Array(n), down: [], job: {} };
  for (let i = 0; i < R.N; i++) { if (R.type[i] !== 0 || !(R.bioC[i] > .05)) continue; const x = i % R.S, y = (i / R.S) | 0, bio = R.bioC[i], k = clamp(Math.round(bio / 6 + hash2(x, y, 701) * 1.6), 1, TREE_N), w = []; let tot = 0;
    for (let s = 0; s < k; s++) { const v = .06 + Math.pow(hash2(x + s * 3, y, 720), 1.4); w.push(v); tot += v; }
    for (let s = 0; s < k; s++) { const q = treeAt(i, s); R.tr.sp[q] = treePick0(R, i, s); R.tr.st[q] = 1; R.tr.m[q] = bio * w[s] / tot; R.tr.b[q] = R.day - 360 * (2 + 60 * Math.pow(treeH(R, q), 2.4) * (.8 + .5 * hash2(q, 5, 702))); }
    for (let s = k; s < TREE_N; s++) if (bio > 18 && hash2(q0(i, s), 6, 703) < .06) { const q = treeAt(i, s); R.tr.sp[q] = treePick0(R, i, s); R.tr.m[q] = 2 + 4 * hash2(q, 7, 704); const lies = hash2(q, 8, 705) < .5; R.tr.t[q] = R.day - 360 * 2 * hash2(q, 9, 706); R.tr.st[q] = 2; if (lies) treeDown(R, i, s, 0, true); } } // an old wood also holds its dead
}
const q0 = (i, s) => i * TREE_N + s;
function treePick0(R, i, s) { const mix = woodMix(R, i).filter(([k]) => TREE_KINDS.includes(k)); if (!mix.length) return TREE_KINDS.indexOf('willow'); let tot = 0; for (const [, f] of mix) tot += f; let r = hash2(i, s, 730) * tot; for (const [k, f] of mix) { r -= f; if (r <= 0) return TREE_KINDS.indexOf(k); } return TREE_KINDS.indexOf(mix[0][0]); }
// something the map should show as it happens (forest.js); never saved
function treeEvent(R, e) { if (!R._trEv) Object.defineProperty(R, '_trEv', { value: [], configurable: true, writable: true, enumerable: false }); if (R._trEv.length < 60) R._trEv.push(e); }
// a living tree dies. Its carbon and nitrogen go from the living wood to the litter; on the map it stands dead for a while
function treeDie(R, i, s, standing) { const T = R.tr, q = treeAt(i, s), m = Math.min(T.m[q], R.bioC[i]); if (m > 0) { const n = R.bioN[i] * m / R.bioC[i]; R.bioC[i] -= m; R.bioN[i] -= n; R.litC[i] += m; R.litN[i] += n; } T.st[q] = 2; T.t[q] = R.day; T.dir[q] = 0; if (!standing) treeDown(R, i, s, 0); }
// it comes down: dir 0..3 = along the four sides of the tile. What can be had from it lies there for the taking
function treeDown(R, i, s, dir, quiet) { const T = R.tr, q = treeAt(i, s), h = treeH(R, q), black = T.st[q] === 2 && treeBurnt(R, q) ? 8 : 0; T.st[q] = 3; T.dir[q] = (dir == null ? Math.floor(hash2(q, R.day, 741) * 4) : dir % 4) + black; if (!quiet) { T.t[q] = R.day; treeEvent(R, { k: 'fall', i, s }); }
  const D = { i, s, log: T.sp[q] === 10 ? 0 : Math.round(9 * h * h * h), pole: 0, stick: Math.round(5 * h), raw: 0 }; if (D.log + D.stick > 0) T.down.push(D); return D; }
const treeLying = (R, i) => R.tr ? R.tr.down.filter(d => d.i === i) : [];
// how much of k can be taken from the trees lying on tile i, and taking it: it comes out of the litter the tree became
function treeRoom(R, i, k) { if (!R.tr || !(k === 'log' || k === 'pole' || k === 'stick')) return 0; let n = 0; for (const d of R.tr.down) if (d.i === i && !d.raw) n += d[k]; return n; }
function treeTake(R, i, k, n) { let got = 0; for (const d of R.tr.down) { if (d.i !== i || d.raw || !(d[k] > 0)) continue; const c = RAW[k].C, m = Math.min(n - got, d[k], R.litC[i] / c); if (!(m > 0)) break; d[k] -= m; if (d[k] < .02) d[k] = 0; R.litC[i] -= m * c; got += m; d.hit = R.day; if (got >= n) break; }
  R.tr.down = R.tr.down.filter(d => { if (d.log + d.pole + d.stick >= .5 || d.raw) return true; if (d.cut) { R.tr.st[treeAt(d.i, d.s)] = 4; R.tr.t[treeAt(d.i, d.s)] = R.day; } return false; }); return got; }
function treeNear(R, from, k, maxD) { let b = -1, bd = maxD; for (const d of R.tr ? R.tr.down : []) { if (d.raw || d[k] < 1) continue; const e = dist(R, from, d.i); if (e < bd && seenBy(R, d.i) && (typeof reachable !== 'function' || reachable(R, d.i, maxD * 1.6))) { bd = e; b = d.i; } } return [b, b < 0 ? 1e9 : bd]; }
// ---- once a day for every tile
function treeStep(R) {
  if (!R.tr) return; const T = R.tr, warm = R.T > 5, S = R.band && R.band.storm, storm = S && S.w != null && R.day === S.day + 4 ? S.w : 0;
  for (let i = R.day % TREE_DAY; i < R.N; i += storm ? 1 : TREE_DAY) { if (R.type[i] !== 0) continue; const mine = i % TREE_DAY === R.day % TREE_DAY, bio = R.bioC[i]; let sum = 0, tall = 0, n = 0; const L = [];
    for (let s = 0; s < TREE_N; s++) { const q = treeAt(i, s); if (T.st[q] === 1) { sum += T.m[q]; tall = Math.max(tall, treeH(R, q)); n++; L.push(s); } }
    if (storm) { for (const s of L) { const h = treeH(R, treeAt(i, s)); if (h > .7 && hash2(treeAt(i, s), R.day, 742) < .007 * storm * h * (2 - Math.min(1, sum / 30))) treeDie(R, i, s, false); } if (!mine) continue; sum = 0; for (let k = L.length - 1; k >= 0; k--) if (T.st[treeAt(i, L[k])] === 1) sum += T.m[treeAt(i, L[k])]; else { L.splice(k, 1); n--; } }
    const dice = k => hash2(treeAt(i, k), R.day, 743), K = Math.max(.5, woodRoomC(R, i)), now = R.bioC[i];
    if (R.field[i] || R.bld[i] || now <= 0) { for (const s of L) { const q = treeAt(i, s); T.st[q] = 4; T.t[q] = R.day; } if (R.field[i]) for (let s = 0; s < TREE_N; s++) { const q = treeAt(i, s); if (T.st[q] !== 3) T.st[q] = 0; } continue; } // cleared for a field or a house
    let d = now - sum;
    if (d < 0 && sum > 0) { // some of the wood is gone: a fire kills whole trees, small losses thin all alike
      if (now < sum * .85) { const black = R.char && R.day - R.char[i] < 30; for (const s of L.slice().sort((a, b) => treeH(R, treeAt(i, a)) - treeH(R, treeAt(i, b)) + (dice(a) - dice(b)) * .5)) { if (sum - T.m[treeAt(i, s)] < now * .97 || L.length < 2) break; const q = treeAt(i, s); sum -= T.m[q]; T.st[q] = 2; T.t[q] = R.day; T.dir[q] = black ? 8 : 0; L.splice(L.indexOf(s), 1); } }
      const f = now / sum; for (const s of L) T.m[treeAt(i, s)] *= f; d = 0; sum = now; }
    if (d > 0) { // growth goes to those who reach the light
      let w = 0; const W = L.map(s => { const q = treeAt(i, s), h = treeH(R, q), v = Math.pow(T.m[q], .67) * (.15 + .85 * h / (tall || 1)) * Math.max(.02, 1.28 - h) * (h < .65 ? .7 + .9 * treeGrow(treeKind(R, q)).light : 1); w += v; return v; });
      if (w > 0) L.forEach((s, k) => { T.m[treeAt(i, s)] += d * W[k] / w; }); }
    // seedlings where there is light (and all of a clearing's first growth)
    if (warm && n < TREE_N && now > .02 && dice(20) < (n ? (R.scar && R.scar[i] > .25 && R.day - R.char[i] < 1800 ? .3 : .10) * clamp(1.15 - now / K, .04, 1) : 1)) { let s = -1; for (let k = 0; k < TREE_N; k++) if (T.st[treeAt(i, k)] === 0) { s = k; break; }
      if (s >= 0) { const q = treeAt(i, s), give = n ? Math.min(.03, now * .02) : now; T.sp[q] = treePick(R, i, k => dice(20 + k)); for (const o of L) T.m[treeAt(i, o)] *= 1 - give / now; T.m[q] = give; T.st[q] = 1; T.dir[q] = 0; T.t[q] = T.b[q] = R.day; } }
    // death: age, too deep a shade, and a climate that no longer carries so many
    const over = now > K ? 1 - K / now : 0, yr = TREE_DAY / 360;
    for (const s of L) { const q = treeAt(i, s), h = treeH(R, q), g = treeGrow(treeKind(R, q)), old = clamp((h - .72) / .4, 0, 1), dark = clamp(1 - h / (tall || 1) - .25, 0, 1) * clamp(now / 25, 0, 1);
      if (dice(40 + s) < (.004 + .015 * old * old * g.age + .05 * dark * (1.6 - 1.2 * g.shade) + .25 * over) * yr) treeDie(R, i, s, true); }
    // the dead: they stand for a year or three, those a fire killed far longer (the heat has dried and hardened them), then fall; trunks and stumps rot away in the time their carbon needs
    let black = 0; for (let s = 0; s < TREE_N; s++) { const q = treeAt(i, s), a = (R.day - T.t[q]) / 360, h = hash2(q, 11, 744); if (T.st[q] === 2 && a > (treeBurnt(R, q) ? 1.5 + (2.5 + 8 * Math.min(1, treeH(R, q))) * h : .8 + 2 * h)) treeDown(R, i, s, null); else if (T.st[q] === 2 && treeBurnt(R, q)) black += T.m[q];
      else if (T.st[q] === 3 && a > 2.5 + 3 * h * treeH(R, q)) { T.st[q] = 0; T.down = T.down.filter(x => x.i !== i || x.s !== s); }
      else if (T.st[q] === 4) { const k = treeKind(R, q); if (!treeBurnt(R, q) && k !== 'pine' && k !== 'spruce' && k !== 'stonepine' && k !== 'palm' && warm && a > .25 && a < 1.2 && now > .1 && dice(60 + s) < .2) { T.st[q] = 1; T.dir[q] = 0; T.b[q] = T.t[q] = R.day; T.m[q] = Math.min(.06, now * .05); for (const o of L) T.m[treeAt(i, o)] *= 1 - T.m[q] / now; } // new shoots from the old stump
        else if (a > 3 + 2 * h) T.st[q] = 0; } }
    if (R.snag) R.snag[i] = black * .74;
  }
  for (const k in T.job) if (R.day - T.job[k].day > 360) delete T.job[k];
}
// how much living wood this tile can carry (the same rule the model grows by)
const woodRoomC = (R, i) => CFG.FOREST_K * (R.stone[i] ? .6 : 1) * (R.woodK ? R.woodK[i] : treeLine(R.elev[i]));
// ---- people and trees. A tree is cut (T.job[q].cut 0..1), comes down, is cleared of its branches and cut up (.limb 0..1), and carried home in loads
const FELL = { chop: 30, cut: 15 };
const treeOk = (R, i, s) => R.tr && R.tr.st[treeAt(i, s)];
function fellWhy(R, b, i, s) { const q = treeAt(i, s), st = R.tr.st[q], c = b.caps || {}, h = treeH(R, q); if (st !== 1 && st !== 2) return 'it is already down'; if (pcHeld(b, q)) return 'a house hangs in it';
  if ((c.chop || 0) >= FELL.chop || h < .45 && (c.cut || 0) >= FELL.cut) return ''; return h < .45 ? `needs something sharp (cutting ${FELL.cut}+)` : `needs something that chops (${FELL.chop}+)`; }
// seconds of work at normal speed, before skill: the thicker, the longer, and hard wood is slower
const fellWork = (R, q) => { const h = treeH(R, q), W = WOODS[treeKind(R, q)]; return (2.5 + 20 * h * h * h) * (.55 + .13 * (W ? W.hard : 3.5)); };
function fellPace(R, b, p) { const c = b.caps || {}, k = Math.max((c.chop || 0) / 45, (c.cut || 0) / 90, .15); return clamp(k, .15, 2) * (.6 + .13 * aptScore(p, 'wood')) * (1 + Math.min(1, ((p.xp || {}).wood || 0) / 60)) * (p.health < .4 ? .6 : 1); }
const fellJob = (R, q) => R.tr.job[q] || (R.tr.job[q] = { cut: 0, limb: 0, day: R.day });
// some more work on the tree; returns what it is at now: 'cut', 'limb' or 'done'
function fellBit(R, b, p, i, s, sec) { const q = treeAt(i, s), T = R.tr, J = fellJob(R, q), w = sec * fellPace(R, b, p) / fellWork(R, q); J.day = R.day; xp(p, 'wood', sec * .02 * xpMult(p, 'wood'));
  if (T.st[q] === 1 || T.st[q] === 2) { J.cut += w; if (J.cut < 1) return 'cut'; const h = treeH(R, q), was = T.st[q]; J.dir = J.dir == null ? Math.floor(hash2(q, 12, 745) * 4) : J.dir; if (was === 1) { treeDie(R, i, s, true); } const D = treeDown(R, i, s, J.dir), palm = T.sp[q] === 10;
    if (!T.down.includes(D)) T.down.push(D); Object.assign(D, { raw: 1, cut: 1, green: was === 1 ? R.day : 0, log: palm || h < .4 ? 0 : Math.max(1, Math.round(10 * h * h * h)), pole: palm ? 0 : h < .28 ? 1 : Math.round(3 + 2 * h), stick: Math.round(12 * h) }); T.t[q] = R.day;
    const nm = treeName(R, q); if (!b.know.felled) { b.know.felled = R.day; lifeLog(R, p, 'Brought down the first tree the band ever cut.'); msg(R, `${nameOf(R, p)} cut through a tree and it came down. Its branches can be cleared and its trunk cut up and carried home.`, 'good'); } b.stats.felled = (b.stats.felled || 0) + 1; for (const k of ['log', 'pole']) if ((b.mats || {})[k] < 3 || !(b.mats || {})[k]) b.mats[k] = 3; return 'limb'; }
  const D = T.down.find(d => d.i === i && d.s === s); if (!D) return 'done'; if (!D.raw) return 'done'; J.limb += w * 1.8; if (J.limb < 1) return 'limb'; D.raw = 0; delete T.job[q]; return 'done'; }
// one armful off a cut tree, in the order people would take it; null when it is all gone
function fellLoad(R, b, p, i, s) { const D = R.tr.down.find(d => d.i === i && d.s === s); if (!D || D.raw) return null; const k = ['log', 'pole', 'stick'].find(k => D[k] >= 1); return k ? { k, n: Math.min(D[k], armful(b, k, p)), sp: treeKind(R, treeAt(i, s)), green: D.green } : null; }
function fellHome(R, b, p, L, i) { const n = treeTake(R, i, L.k, L.n); if (!(n > 0)) return 0; addItem(b, L.k, n); if (typeof lotAdd === 'function') lotAdd(R, b, L.k, i, n, L.sp); if (L.green && R.day - L.green < 180 && typeof wetOf === 'function' && FUELWOOD[L.k]) { const W = wetOf(b); W[L.k] = (W[L.k] || 0) + n * .8; W.prev[L.k] = b.items[L.k]; } xp(p, 'gather', .1 * xpMult(p, 'gather')); return n; } // green wood is full of sap: it burns badly until it has dried
// the band needs logs and none lie about: a gatherer goes and fells a tree
function fellAuto(R, b) {
  for (const p of b.people) if (p.ord && p.ord.kind === 'fell' && R.day - p.ord.day > TICKS_PER_DAY * 4) endOrder(R, b, p, true); // never stuck at it
  if (!R.tr || b.trek || R.day % 6 !== 3 || (b.caps && b.caps.chop || 0) < FELL.chop) return; const want = (b.wish.log || 0) - (b.items.log || 0); if (want < .5 || matState(b, 'log') < 3 || matNear(R, b.camp, 'log', 9)[0] >= 0 || b.people.some(p => p.ord && p.ord.kind === 'fell')) return;
  const half = Object.keys(R.tr.job).map(Number).find(q => R.tr.st[q] >= 1 && R.tr.st[q] <= 3 && dist(R, (q / TREE_N) | 0, b.camp) < 10); let best = half == null ? -1 : half, bs = 1e9;
  if (best < 0) for (let i = 0; i < R.N; i++) { const d = dist(R, i, b.camp); if (d < 1.8 || d > 9 || R.bioC[i] < 3 || !seenBy(R, i) || !reachable(R, i, 14)) continue; for (let s = 0; s < TREE_N; s++) { const q = treeAt(i, s), st = R.tr.st[q]; if (st !== 1 && st !== 2 || pcHeld(b, q)) continue; const h = treeH(R, q); if (h < .55 || treeKind(R, q) === 'palm') continue; const c = d + Math.abs(h - .8) * 6 - (st === 2 ? 2 : 0); if (c < bs) { bs = c; best = q; } } }
  if (best < 0) return; const p = b.people.filter(p => p.role === 'gather' && p.mode === 'auto' && !p.ord && p.health > .5).sort((x, y) => aptScore(y, 'wood') - aptScore(x, 'wood'))[0]; if (p) giveOrder(R, b, p, { kind: 'fell', idx: (best / TREE_N) | 0, s: best % TREE_N });
}
// ---- in words
const TREE_WORD = { pine: 'pine', birch: 'birch', oak: 'oak', lime: 'lime tree', ash: 'ash', willow: 'willow', spruce: 'spruce', holmoak: 'holm oak', stonepine: 'stone pine', fig: 'fig tree', palm: 'palm' };
const treeName = (R, q) => TREE_WORD[treeKind(R, q)];
function treeSays(R, q) { const st = R.tr.st[q], h = treeH(R, q), i = (q / TREE_N) | 0, J = R.tr.job[q], y = treeAgeYears(R, q);
  if (st === 4) return 'A stump.'; if (st === 3) { const D = R.tr.down.find(d => treeAt(d.i, d.s) === q); if (!D) return 'It is rotting away. The soil takes it back.'; if (D.raw) return 'It lies as it fell, with all its branches.'; const L = [['log', 'logs'], ['pole', 'poles'], ['stick', 'branches']].filter(([k]) => D[k] >= 1).map(([k, w]) => `${Math.round(D[k])} ${D[k] < 1.5 ? itemName(k).toLowerCase() : w}`); return `Lying on the ground. Still to be had: ${L.join(', ')}.`; }
  if (st === 2) return treeBurnt(R, q) ? 'Burnt and dead. It will fall.' : 'Dead, and drying where it stands. It will fall some day.';
  const cut = J && J.cut > 0 ? ' Somebody has begun to cut it.' : ''; return (h < .36 ? `Young, ${y} ${y === 1 ? 'year' : 'years'} old.` : h < .7 ? `Still growing, about ${y} years old.` : h < .97 ? `Full grown, about ${y} years old.` : `Very old, about ${y} years.`) + cut; }
if (typeof module !== 'undefined') module.exports = { treeInit, treeStep, treeRoom, treeTake };
