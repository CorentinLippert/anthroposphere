// ---------------------------------------------------------------- how people move: every kind of work as a little film
// A clip is a row of moments [when (0..1), which baked picture, tilt about the feet (radians, forward is plus), dip (in body
// widths)]. The picture changes half way between two moments; tilt and dip glide, so nothing jerks. hit: when the blow lands.
// Pictures: bakedwalkers.js and bakedacts.js (tools/bake-walkers). Everything here is for the eye; what work brings is in band.js.
const CHOP_T = Math.PI * 2 / 5; // as long as one blow on a tree in forest.js, so the trunk shakes when the axe lands
const CLIP = {
  chop: { T: CHOP_T, hit: .54, k: [[0, 'chopa', 0, 0], [.2, 'chopa', -.06, 0], [.38, 'chopa', -.08, -.03], [.45, 'chopc', 0, 0], [.5, 'chopd', .05, .02], [.54, 'chopb', .07, .06], [.68, 'chopb', .03, .02], [.8, 'chopd', 0, 0], [.9, 'chopc', -.02, 0], [1, 'chopa', 0, 0]] },
  dig: { T: 1.9, hit: .42, k: [[0, 'diga', 0, 0], [.28, 'diga', -.05, -.04], [.42, 'digb', .05, .08], [.6, 'digb', .02, .12], [.72, 'digb', -.03, .02], [.86, 'diga', 0, 0], [1, 'diga', 0, 0]] },
  kneel: { T: 2.6, hit: .4, k: [[0, 'kneela', 0, 0], [.2, 'kneelb', .02, 0], [.42, 'kneelb', .05, .04], [.55, 'kneela', 0, 0], [.75, 'kneelc', -.02, 0], [.9, 'kneelc', 0, 0], [1, 'kneela', 0, 0]] },
  reap: { T: 2.3, hit: .45, k: [[0, 'benda', 0, 0], [.2, 'bendb', .02, .02], [.4, 'bendb', .04, .04], [.52, 'bendc', 0, 0], [.7, 'bendc', -.03, -.03], [.84, 'benda', -.02, 0], [1, 'benda', 0, 0]] },
  pick: { T: 2.1, hit: .4, k: [[0, 'pickc', 0, 0], [.18, 'picka', .02, 0], [.4, 'picka', .05, -.05], [.52, 'picka', -.01, 0], [.66, 'pickc', 0, .02], [.85, 'pickc', .01, .03], [1, 'pickc', 0, 0]] },
  bend: { T: 2.2, hit: .45, k: [[0, 'benda', 0, 0], [.3, 'bendb', .02, .03], [.55, 'bendb', .04, .05], [.75, 'benda', 0, 0], [1, 'benda', 0, 0]] },
  knap: { T: 1.15, hit: .4, k: [[0, 'knapa', 0, 0], [.3, 'knapa', -.03, 0], [.4, 'knapb', .03, .02], [.6, 'knapb', 0, 0], [.7, 'knapa', 0, 0], [1, 'knapa', 0, 0]] },
  drill: { T: .9, k: [[0, 'drila', 0, 0], [.35, 'drila', .01, 0], [.8, 'drilb', .03, .04], [1, 'drila', 0, 0]] },
  tend: { T: 9, hit: .3, k: [[0, 'warm', 0, 0], [.2, 'sit', 0, 0], [.27, 'knapa', 0, 0], [.32, 'knapb', .04, 0], [.4, 'knapb', .02, 0], [.47, 'sit', 0, 0], [.6, 'warm', .02, 0], [.85, 'warm', 0, 0], [1, 'warm', 0, 0]] },
  talk: { T: 5, k: [[0, 'sit', 0, 0], [.12, 'talka', .01, 0], [.3, 'talka', -.01, 0], [.38, 'talkb', 0, 0], [.5, 'talka', .02, 0], [.62, 'talkb', -.02, 0], [.72, 'sit', 0, 0], [1, 'sit', 0, 0]] },
  eat: { T: 3.4, k: [[0, 'sit', 0, 0], [.25, 'eat', .01, 0], [.45, 'eat', .02, .01], [.55, 'sit', 0, 0], [.8, 'sit', .01, 0], [1, 'sit', 0, 0]] },
  warm: { T: 6, k: [[0, 'warm', 0, 0], [.5, 'warm', .03, 0], [.8, 'sit', 0, 0], [1, 'warm', 0, 0]] },
  sit: { T: 5, k: [[0, 'sit', 0, 0], [.5, 'sit', .015, 0], [1, 'sit', 0, 0]] },
  stand: { T: 4.6, k: [[0, 'stand', -.008, 0], [.5, 'stand', .012, .012], [1, 'stand', -.008, 0]] },
  look: { T: 5, k: [[0, 'stand', 0, 0], [.2, 'look', .01, 0], [.45, 'look', .04, 0], [.7, 'look', .01, 0], [.85, 'stand', 0, 0], [1, 'stand', 0, 0]] },
  guard: { T: 7, k: [[0, 'guard', 0, 0], [.5, 'guard', .015, .01], [1, 'guard', 0, 0]] },
  aim: { T: 1.4, once: 1, k: [[0, 'throwc', 0, 0], [.2, 'throwa', 0, 0], [.7, 'throwa', -.04, .02], [1, 'throwa', -.06, .03]] },
  hurl: { T: .85, once: 1, hit: .22, k: [[0, 'throwa', -.06, .03], [.12, 'throwc', .02, 0], [.22, 'throwb', .08, 0], [.5, 'throwb', .1, .04], [.8, 'throwb', .03, 0], [1, 'throwb', 0, 0]] },
  loose: { T: .8, once: 1, hit: .1, k: [[0, 'throwa', -.04, 0], [.1, 'throwa', .02, 0], [.5, 'throwa', 0, 0], [1, 'throwa', 0, 0]] }, // an arrow
  throw: { T: 1.1, hit: .6, k: [[0, 'throwb', 0, 0], [.18, 'throwa', 0, 0], [.48, 'throwa', -.05, .02], [.54, 'throwc', .02, 0], [.6, 'throwb', .08, 0], [.85, 'throwb', .03, 0], [1, 'throwb', 0, 0]] },
  spear: { T: 5.2, hit: .7, k: [[0, 'spra', 0, 0], [.3, 'spra', .03, .01], [.62, 'spra', .02, .03], [.68, 'spra', -.05, 0], [.7, 'sprb', .08, .05], [.8, 'sprb', .05, .05], [.88, 'sprb', 0, 0], [.94, 'spra', 0, 0], [1, 'spra', 0, 0]] },
  heave: { T: 1.8, k: [[0, 'pushb', 0, .04], [.35, 'pushb', .05, .02], [.6, 'push', .03, -.04], [.85, 'push', -.01, -.02], [1, 'pushb', 0, .04]] },
  reach: { T: 1.5, k: [[0, 'push', 0, 0], [.4, 'push', .02, -.05], [.7, 'picka', 0, 0], [1, 'push', 0, 0]] },
  jump: { T: .8, k: [[0, 'squat', 0, 0], [.2, 'jump', 0, -.25], [.4, 'jump', 0, -.75], [.62, 'jump', 0, -.25], [.72, 'squat', 0, 0], [1, 'squat', 0, 0]] },
  squat: { T: 3, k: [[0, 'squat', 0, 0], [.5, 'squat', .04, .02], [1, 'squat', 0, 0]] },
  yawn: { T: 2.4, once: 1, k: [[0, 'stand', 0, 0], [.2, 'yawn', -.02, 0], [.7, 'yawn', -.06, -.04], [.88, 'stand', 0, 0], [1, 'stand', 0, 0]] },
};
// the picture to use until the second set has been opened
const FALLBACK = f => f.startsWith('walk') || f.startsWith('hold') ? f.slice(0, 4) + (+f[4] % 4) : f.startsWith('sneak') ? 'bend' + 'ab'[f[5] % 2] : { chopc: 'chopa', chopd: 'chopb', throwc: 'throwa', spra: 'throwa', sprb: 'throwb', picka: 'push', pickc: 'hold0', diga: 'hold0', digb: 'benda', bendc: 'benda', drila: 'knapa', drilb: 'knapb', kneela: 'benda', kneelb: 'bendb', kneelc: 'benda', guard: 'stand', look: 'stand', squat: 'bendb', pushb: 'push', jump: 'chopa', yawn: 'chopa' }[f] || (/^(lie|rug|talk|eat|warm)/.test(f) ? 'sit' : 'stand');
const ease = a => a * a * (3 - 2 * a);
function clipAt(name, sec) { const C = CLIP[name] || CLIP.stand, n = C.once ? 0 : Math.floor(sec / C.T), u = C.once ? Math.min(.9999, sec / C.T) : sec / C.T - n, K = C.k; let i = 0; while (i < K.length - 2 && u >= K[i + 1][0]) i++; const a = K[i], c = K[i + 1], f = clamp((u - a[0]) / (c[0] - a[0] || 1), 0, 1), e = ease(f);
  return { fr: f < .5 ? a[1] : c[1], turn: a[2] + (c[2] - a[2]) * e, dip: a[3] + (c[3] - a[3]) * e, u, n, hit: C.hit }; }
// the clock of all movement: it stands still with the game, and runs a little faster when time does
const ACT_RATE = [0, 1, 1.5, 2.1]; let ACT_T = 0; const actTick = dt => { ACT_T += dt * (ACT_RATE[ui.speed] || 0); };
// how far somebody is in what they do: a new thing starts at its beginning, blows on a tree keep time with the tree
function actPhase(p, name) { const v = p.v; if (v.clip !== name) { v.clip = name; v.clip0 = ACT_T - (CLIP[name] && CLIP[name].once ? 0 : hash2(p.id, name.length, 41) * CLIP[name].T * .3); } return name === 'chop' && p.ord && p.ord.kind === 'fell' ? ACT_T + CHOP_T * CLIP.chop.hit : Math.max(0, ACT_T - v.clip0); }
// ---- which movement belongs to which work
const FOOD_ACT = { berries: 'pick', nuts: 'kneel', greens: 'kneel', roots: 'dig', grain: 'reap', beans: 'pick', squash: 'kneel' };
const MAT_ACT = { stick: 'kneel', pebble: 'kneel', flint: 'kneel', clay: 'dig', pole: 'chop', log: 'chop', bark: 'pick', birchbark: 'pick', resin: 'pick', linden: 'pick', willow: 'reap', palm: 'pick', seeds: 'reap', grass: 'reap', reed: 'reap', cattail: 'reap' };
const matAct = k => MAT_ACT[k] || 'reap', AT_TREE = new Set(['pole', 'log', 'bark', 'birchbark', 'resin', 'linden']);
const tileUnder = v => clamp(Math.floor(v.y), 0, R.S - 1) * R.S + clamp(Math.floor(v.x), 0, R.S - 1);
function foodAct(i) { const s = srcOf(R, i), F = s && SRC_KINDS[s.k].food; if (!F) return 'kneel'; if (/cap$/.test(s.k)) return 'kneel'; const se = seasonOf(R); let best = null; for (const f in F) if (F[f][se] > 0 && (!best || F[f][se] > F[best][se])) best = f; return FOOD_ACT[best || Object.keys(F)[0]] || 'kneel'; }
const foodCol = i => { const s = srcOf(R, i), F = s && SRC_KINDS[s.k].food; if (!F) return '#6fa84a'; const f = Object.keys(F)[0]; return s.k === 'redberry' ? '#c4202a' : s.k === 'blueberry' ? '#4a4f8f' : (FOODS[f] || FOODS.greens).col; };
// the tree to work on: the nearest one standing on this tile or beside it
// how much of somebody standing there the trees and bushes before them would hide (0: nothing), so that work is done where it can be seen
function hiddenAt(x, y) { const S = R.S, X = Math.floor(x), Y = Math.floor(y); let c = 0; for (let ty = Y - 1; ty <= Y + 2; ty++) for (let tx = X - 1; tx <= X + 2; tx++) { if (tx < 0 || ty < 0 || tx >= S || ty >= S) continue; const i = ty * S + tx; if (R.type[i] !== 0) continue;
    if (srcOf(R, i)) { const fx = tx + .5 - x, fy = ty + .5 - y, dd = fx + fy; if (dd > .05 && dd < 1.1 && Math.abs(fx - fy) < .6) c += .55 * (1 - dd / 1.4); } // reeds, bushes and the like
    for (const t of standOf(i, R.cave && R.cave[i] ? Math.min(R.bioC[i], 6) : R.bioC[i], R.srcs && srcOf(R, i), campClear(i))) { if (t.st === 3 || t.st === 4) continue; const fx = tx + t.u - x, fy = ty + t.v - y, dd = fx + fy; if (dd <= .01 || dd > 3.5) continue; const H = t.h * TREE_LOOK[t.sp].h * TREE_TALL * (t.bush ? .74 : 1); if (Math.abs(fx - fy) > H * (t.bush ? .55 : .36) + .08) continue; c += Math.max(0, Math.min(.54, H - dd / 2) - Math.max(0, (t.bush || t.h < .5 ? 0 : H * .3) - dd / 2)) / .54; } } return c; }
function openSpot(x, y, r) { let best = [x, y], bc = hiddenAt(x, y); if (bc < .1) return best; for (let k = 0; k < 18; k++) { const a = k * 2.4, d = r * Math.sqrt((k + 1) / 18), X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d; if (X < .1 || Y < .1 || X > R.S - .1 || Y > R.S - .1 || R.type[tileUnder({ x: X, y: Y })] !== 0 || wetSpot(X, Y, .04)) continue; const c = hiddenAt(X, Y) + d * .35; if (c < bc) { bc = c; best = [X, Y]; } } return best; }
function treeBy(i, x, y) { if (!R.tr) return null; const S = R.S; let best = null, bd = 1e9; for (const j of [i, i - 1, i + 1, i - S, i + S]) { if (j < 0 || j >= R.N) continue; for (let s = 0; s < TREE_N; s++) { const q = treeAt(j, s); if (R.tr.st[q] !== 1 || treeH(R, q) < .45) continue; const [fx, fy] = treeFoot(j, s), far = Math.hypot(fx - x, fy - y); if (far > 1.4) continue; const d = far * .4 + hiddenAt(fx - .05, fy + .09); if (d < bd) { bd = d; best = { q, i: j, s, x: fx, y: fy }; } } } return best; }
const canChop = b => { const s = (b.caps || {}).src || {}; return !!(s.chop || s.cut); }; // without an edge they pull and break the branches off
const faceTo = (v, x, y) => { const s = x - v.x - y + v.y; if (Math.abs(s) > .02) v.dir = s > 0 ? 1 : -1; };
// ------------------------------------------------------------------ people who went out, at the place of their work
// called every moment while they are there; true: done, they go home. v.wp is what they do, for the picture
function workHere(b, p, v, goTo, walk, dt) {
  if (p.role === 'hunt') return huntHere(b, p, v, goTo, walk, dt); const i = tileUnder(v);
  if (v.wk !== p.role + (p.fetch || '')) { v.wk = p.role + (p.fetch || ''); v.sx = null; v.wt = 3; v.tree = null; v.look = null;
    if (p.role === 'fish') { v.wp = 'spear'; let best = null, bc = 1e9; for (let a = 0; a < 16; a++) for (const r of [0, .25, .5, .8]) { const e = a / 8 * Math.PI, x = v.x + Math.cos(e) * r, y = v.y + Math.sin(e) * r; if (x < .1 || y < .1 || x > R.S - .1 || y > R.S - .1 || R.type[tileUnder({ x, y })] !== 0 || wetSpot(x, y, 0)) continue; // on the bank, the water before their feet, and nothing between them and us
        for (let q = 0; q < 8; q++) { const f = q / 4 * Math.PI, wx = x + Math.cos(f) * .2, wy = y + Math.sin(f) * .2; if (!wetSpot(wx, wy, 0)) continue; const c = hiddenAt(x, y) + r * .3 - Math.abs(wx - x - wy + y) * 1.2 + Math.max(0, x + y - wx - wy) * 2; if (c < bc) { bc = c; best = [x, y, wx, wy]; } } }
      if (best) { v.sx = best[0]; v.sy = best[1]; v.look = [best[2], best[3]]; } else v.look = null; }
    else if (p.role === 'gather') { v.wp = p.fetch ? matAct(p.fetch) : 'kneel'; if (AT_TREE.has(p.fetch)) v.tree = treeBy(i, v.x, v.y); if (v.wp === 'chop' && !v.tree) v.wp = 'reap'; if (v.wp === 'chop' && !canChop(b)) v.wp = 'pick'; }
    else { v.wp = foodAct(i); v.fcol = foodCol(i); }
    if (!v.tree && p.role !== 'fish') { [v.sx, v.sy] = openSpot(v.x, v.y, .75); v.hx = v.sx; v.hy = v.sy; } }
  if (v.t <= 0) { v.tree = null; v.wk = null; return true; }
  if (v.tree) { const T = v.tree; if (R.tr.st[T.q] !== 1) { v.tree = null; return false; } if (!goTo(T.x - .05, T.y + .09, walk * .8)) return false; v.dir = 1; return false; }
  if (v.look) { if (Math.hypot(v.sx - v.x, v.sy - v.y) > .04 && !goTo(v.sx, v.sy, walk * .7)) return false; faceTo(v, v.look[0], v.look[1]); return false; }
  // now and then a step on, to the next plant or stone
  v.wt -= dt; if (v.wt <= 0) { v.wt = 3.5 + Math.random() * 3; for (let n = 0; n < 6; n++) { const a = Math.random() * 6.283, r = .1 + Math.random() * .14, x = v.hx + Math.cos(a) * r, y = v.hy + Math.sin(a) * r; if (R.type[tileUnder({ x, y })] === 0 && !wetSpot(x, y, 0) && hiddenAt(x, y) < .25 + hiddenAt(v.hx, v.hy)) { v.sx = x; v.sy = y; break; } } }
  if (v.sx != null && Math.hypot(v.sx - v.x, v.sy - v.y) > .05) goTo(v.sx, v.sy, walk * .5); return false; }
// ------------------------------------------------------------------ the hunt: creep up, take aim, throw, fetch what was thrown
const SHOTS = []; // spears, arrows and stones in the air or lying in the grass, and game that has fallen
const HUNT_KILL = b => b.lastKill && R.day - b.lastKill.day < 14 ? b.lastKill.day : null; // the simulation brought something down: whoever throws next is seen doing it
function prey(v) { let best = null, bd = 5; for (const o of R.herds || []) { const W = WILD.get(o); if (W) for (const a of W.L) { if (a.k === 'mammoth' || a.gone) continue; const d = Math.hypot(a.v.x - v.x, a.v.y - v.y); if (d < bd) { bd = d; best = a; } } } return best && { a: best, d: bd }; }
function scareWild(x, y, r) { for (const o of R.herds || []) { const W = WILD.get(o); if (W) for (const a of W.L) { if (a.k === 'mammoth') continue; const dx = a.v.x - x, dy = a.v.y - y, d = Math.hypot(dx, dy); if (d < r) { const q = Math.atan2(dy, dx) + (Math.random() - .5) * .8; a.bolt = { t: 1 + Math.random() * .7, x: Math.cos(q), y: Math.sin(q), w: Math.random() * .15 }; } } } }
function boltWild(a, dt) { const B = a.bolt; if (!B) return false; if ((B.w -= dt) > 0) return false; B.t -= dt; if (B.t <= 0) { a.bolt = null; return false; } const v = a.v, m = 1.15 * dt * Math.min(1, B.t * 2.5), x = v.x + B.x * m, y = v.y + B.y * m; if (x < .2 || y < .2 || x > R.S - .2 || y > R.S - .2 || R.type[tileUnder({ x, y })] !== 0 || wetSpot(x, y, 0)) { a.bolt = null; return false; } v.x = x; v.y = y; v.ph += m / .42; v.on = 1; const s = B.x - B.y; if (Math.abs(s) > .1) v.dir = s > 0 ? 1 : -1; return true; }
function huntHere(b, p, v, goTo, walk, dt) {
  const caps = b.caps || {}, bow = (caps.launch || 0) > 5, H = v.hunt || (v.hunt = { st: 'stalk', t: 0, n: 0 }), end = () => { v.hunt = null; v.wp = null; return true; }; H.t += dt; // v.wp: what is seen
  if (H.st === 'stalk') { const P = prey(v), range = bow ? 1.7 : 1.05; if (!P || H.t > 14 || v.t <= -12) return end(); H.a = P.a;
    if (P.d <= range) { H.st = 'aim'; H.t = 0; v.wp = 'aim'; faceTo(v, P.a.v.x, P.a.v.y); return false; } v.wp = 'stand'; v.sneak = P.d < 3.2; if (H.side == null || H.t > (H.ts || 0) + 2) { H.ts = H.t; let bc = 1e9; const q0 = Math.atan2(v.y - P.a.v.y, v.x - P.a.v.x); for (const e of [0, .5, -.5, 1, -1]) { const c = hiddenAt(P.a.v.x + Math.cos(q0 + e) * range * .9, P.a.v.y + Math.sin(q0 + e) * range * .9) + Math.abs(e - (hash2(p.id, 5, 7) - .5)) * .4; if (c < bc) { bc = c; H.side = e; } } } const side = H.side, dx = v.x - P.a.v.x, dy = v.y - P.a.v.y, d = P.d || 1, c = Math.cos(side), s = Math.sin(side); // each comes from a side of their own
    goTo(P.a.v.x + (dx * c - dy * s) / d * range * .9, P.a.v.y + (dx * s + dy * c) / d * range * .9, walk * (v.sneak ? .5 : 1)); return false; }
  v.sneak = false;
  if (H.st === 'aim') { if (H.a) faceTo(v, H.a.v.x, H.a.v.y); if (H.t < 1.3) return false; H.st = 'throw'; H.t = 0; v.wp = bow ? 'loose' : 'hurl'; H.shot = null; return false; }
  if (H.st === 'throw') { const hitT = CLIP[v.wp].hit * CLIP[v.wp].T; if (!H.shot && H.t >= hitT) { const a = H.a, kd = HUNT_KILL(b), kill = kd != null && b._seenKill !== kd && a; if (kill) Object.defineProperty(b, '_seenKill', { value: kd, writable: true, configurable: true, enumerable: false });
        const off = kill ? 0 : .22 + Math.random() * .25, q = Math.random() * 6.283, tx = a ? a.v.x + Math.cos(q) * off : v.x + v.dir * .7, ty = a ? a.v.y + Math.sin(q) * off : v.y - v.dir * .7, d = Math.hypot(tx - v.x, ty - v.y);
        H.shot = { k: bow ? 'arrow' : (caps.throw || caps.pierce) ? 'spear' : 'stone', x0: v.x, y0: v.y, x: tx, y: ty, t: 0, T: .22 + d * .22, a: kill ? a : null, life: 14 }; SHOTS.push(H.shot); v.bare = !bow; if (typeof sfx === 'function') sfx('throwit', 0, .5); }
      if (H.t < 1.5) return false; H.n++; H.t = 0; if (H.shot && H.shot.k === 'arrow' && !H.shot.fell) { H.st = 'stalk'; return v.t <= 0 ? end() : false; } H.st = 'fetch'; return false; }
  if (H.st === 'fetch') { const s = H.shot; if (!s || H.t > 9) { v.bare = false; H.st = 'stalk'; H.t = 0; return v.t <= 0 ? end() : false; } v.wp = 'stand'; if (!goTo(s.x - .12, s.y + .12, walk * 1.25)) return false; v.dir = 1; H.st = s.fell ? 'dress' : 'take'; H.t = 0; v.wp = 'kneel'; return false; }
  if (H.st === 'take') { if (H.t < 1.1) return false; v.bare = false; if (H.shot) H.shot.life = 0; H.t = 0; H.st = 'stalk'; return v.t <= 0 ? end() : false; }
  if (H.st === 'dress') { v.wp = 'kneel'; if (H.t < 5.2) return false; v.bare = false; v.kill = true; if (H.shot) H.shot.life = 0; return end(); }
  return end(); }
function stepShots(dt) { for (let n = SHOTS.length - 1; n >= 0; n--) { const s = SHOTS[n]; s.t += dt; if (s.t >= s.T && !s.down) { s.down = 1; scareWild(s.x, s.y, 1.9); if (s.a) { const v = s.a.v; s.fell = { k: s.a.k, x: v.x, y: v.y, dir: v.dir }; s.x = v.x; s.y = v.y; s.a.gone = 1; } } if (s.down) s.life -= dt; if (s.life <= 0) SHOTS.splice(n, 1); } }
function drawShots(g, z) { for (const s of SHOTS) { const f = clamp(s.t / s.T, 0, 1), x = s.x0 + (s.x - s.x0) * f, y = s.y0 + (s.y - s.y0) * f, [px, py] = footAt(x, y), up = z * (.24 * (1 - f) + .5 * f * (1 - f) + (s.fell ? .1 * f : 0)), sx = (s.x - s.x0 - s.y + s.y0), sy = (s.x - s.x0 + s.y - s.y0) * .5, L = Math.hypot(sx, sy) || 1;
    stand(g, x + y + (s.fell ? .03 : 0), g => { if (s.fell) { const F = s.fell, q = clamp((s.t - s.T) / .5, 0, 1); drawFallen(g, F, z, q); }
      if (s.k === 'stone') { if (s.fell) return; g.fillStyle = '#8d887c'; g.beginPath(); g.arc(px, py - up, Math.max(1.5, z * .022), 0, 7); g.fill(); return; }
      const rise = f < 1 ? (.5 * (1 - 2 * f) - .24) * z / (L * z) : -.9, ang = Math.atan2(sy / L - rise * .6, sx / L), l = z * (s.k === 'arrow' ? .15 : .3), ex = Math.cos(ang) * l, ey = Math.sin(ang) * l; g.lineCap = 'round'; g.strokeStyle = s.k === 'arrow' ? '#d8bd84' : '#8a5c33'; g.lineWidth = Math.max(1, z * (s.k === 'arrow' ? .008 : .014)); g.beginPath(); g.moveTo(px, py - up); g.lineTo(px - ex, py - up - ey); g.stroke();
      if (f < 1) { g.fillStyle = '#a9a59a'; g.beginPath(); g.arc(px, py - up, Math.max(1.1, z * .014), 0, 7); g.fill(); } else if (s.t - s.T < .4) puffs(g, px, py, z, (s.t - s.T) / .4, 5, s.x * 9, 'rgba(178,160,122,'); }, px, py, z * .5, z * .8); } }
// an animal that was brought down: it sinks to its side
function drawFallen(g, F, z, q) { const N = `${F.k}_wild_stand`, im = HIMG[N], D = BAKED_HERD[N]; if (!im || !im.naturalWidth) return; const [px, py] = footAt(F.x, F.y), h = z * .3 * (WILD_SIZE[F.k] || ANIMALS[F.k].size), f = h / D.p, e = q * q; shadowAt(g, px, py, h * (.6 + .15 * e)); g.save(); g.translate(px, py); if (F.dir < 0) g.scale(-1, 1); g.translate(0, -h * .12 * e); g.rotate(1.35 * e); g.scale(1, 1 - .25 * e); g.drawImage(im, -D.bx * f - h * .15 * e, -D.by * f + h * .35 * e, im.naturalWidth * f, im.naturalHeight * f); g.restore(); }
// ------------------------------------------------------------------ what flies about while they work. a: 0..1, how far; everything follows from a and a seed
function puffs(g, x, y, z, a, n, seed, col) { for (let k = 0; k < n; k++) { const w = hash2(k, 1, seed) * 6.283, d = z * (.02 + .07 * a) * (.4 + hash2(k, 2, seed)); g.fillStyle = col + (.4 * (1 - a)).toFixed(2) + ')'; g.beginPath(); g.ellipse(x + Math.cos(w) * d, y + Math.sin(w) * d * .5 - a * z * .03, z * (.012 + .03 * a), z * (.008 + .018 * a), 0, 0, 7); g.fill(); } }
function bits(g, x, y, z, a, n, seed, cols, o = {}) { const up = o.up || .16, w = o.w || .012, h = o.h || .009; for (let k = 0; k < n; k++) { const c = (hash2(k, 3, seed) - (o.d ? .5 - .32 * o.d : .5)) * z * (o.wide || .3), r = z * up * (.5 + hash2(k, 4, seed) * .8); g.fillStyle = cols[k % cols.length]; g.save(); g.translate(x + c * a, y - r * 4 * a * (1 - a * 1.25)); g.rotate(k + a * 7); g.globalAlpha *= Math.min(1, (1 - a) * 3); g.fillRect(-z * w / 2, -z * h / 2, Math.max(1.2, z * w), Math.max(1, z * h)); g.restore(); } }
function workBits(g, p, C, name, px, py, hx, hy, s, d, z) {
  if (z < 34 || C.hit == null || p.age < 12 && name !== 'kneel') return; const v = p.v, L = CLIP[name].T, a = (C.u - C.hit) * L, seed = p.id * 31 + C.n, k = p.role === 'gather' ? p.fetch : p.ord ? p.ord.mat : null;
  if (name === 'spear') { const wx = hx + d * s * .9, wy = py + s * .15; if (a > 0 && a < .9) { const f = a / .9; g.strokeStyle = `rgba(226,240,246,${(.75 * (1 - f)).toFixed(2)})`; g.lineWidth = Math.max(1, s * .06); for (const m of [1, .55]) { g.beginPath(); g.ellipse(wx, wy, s * 1.5 * f * m + 1, s * .7 * f * m + .5, 0, 0, 7); g.stroke(); } if (a < .5) bits(g, wx, wy, z, a / .5, 8, seed, ['#dcecf2', '#b9d6e2'], { up: .13, w: .012, h: .014 }); }
    if (hash2(C.n, p.id, 6) < .45 && C.u > .86) { const f = (C.u - .86) / .14; g.save(); g.translate(hx + d * s * .5, hy + s * (.5 - f * .7)); g.rotate(Math.sin(C.u * 160) * .35); g.fillStyle = '#9fb3bf'; g.beginPath(); g.ellipse(0, 0, s * .42, s * .15, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(-s * .36, 0); g.lineTo(-s * .62, -s * .16); g.lineTo(-s * .62, s * .16); g.fill(); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(-s * .2, -s * .07, s * .35, Math.max(1, s * .05)); g.restore(); } return; }
  if (a < 0) return;
  if (name === 'chop' && a < .5 && !(p.ord && p.ord.kind === 'fell')) bits(g, hx + d * s * .5, hy, z, a / .5, 7, seed, ['#ecd3a2', '#d6b27c'], { d: -d, up: .1 });
  else if (name === 'dig' && a < .7) bits(g, hx + d * s * .3, py - s * .05, z, a / .7, 9, seed, k === 'clay' ? ['#8e8069', '#a3957c'] : ['#6d5236', '#8a6a45', '#5a432c'], { d, up: .1, w: .016, h: .013 });
  else if (name === 'reap' && a < .9) bits(g, hx, hy, z, a / .9, 7, seed, k === 'reed' || k === 'cattail' ? ['#a9b070', '#8c9a56'] : ['#d6c486', '#b8a462'], { up: .07, w: .03, h: .006 });
  else if (name === 'knap' && a < .4) { bits(g, hx, hy, z, a / .4, 5, seed, ['#d8d8d2', '#6d757b'], { up: .05, w: .01, h: .008 }); if (a < .06) { g.fillStyle = '#ffe9b0'; g.beginPath(); g.arc(hx, hy, s * .12, 0, 7); g.fill(); } }
  else if (name === 'pick' && !AT_TREE.has(k)) { // what was picked goes from the bush into the basket
    if (a < .6) { const f = a / .6, x = hx, y = hy; g.fillStyle = v.fcol || '#8a3a6a'; for (let q = 0; q < 3; q++) { g.beginPath(); g.arc(x + (q - 1) * s * .09, y + (q % 2) * s * .07, Math.max(1, s * .075), 0, 7); g.fill(); } if (f < .7) bits(g, hx + d * s * .2, hy, z, f / .7, 3, seed, ['#6f9a48', '#8fb45e'], { up: .03, w: .016, h: .009 }); } }
  else if (name === 'pick' && a < .8) bits(g, hx, hy, z, a / .8, 5, seed, ['#8a6a45', '#b99a6c'], { up: .03, w: .022, h: .01 });
  else if (name === 'kneel' && C.u > .55 && C.u < .92 && p.role !== 'hunt' && !p.ord) { g.fillStyle = k === 'stick' ? '#7a5a36' : k === 'pebble' || k === 'flint' ? '#9d988c' : v.fcol || '#7a5a32'; g.beginPath(); if (k === 'stick') g.rect(hx - s * .3, hy - s * .05, s * .6, Math.max(1.2, s * .08)); else g.arc(hx, hy, Math.max(1.2, s * .1), 0, 7); g.fill(); }
  else if (name === 'tend' && a < 1.2 && R.band.fire.lit && !v.nl) { const [fx, fy] = firePos(), [x, y] = footAt(fx, fy); for (let q = 0; q < 7; q++) { const f = a / 1.2, o = hash2(q, seed, 8); g.fillStyle = `rgba(255,${190 + 50 * o | 0},120,${(1 - f).toFixed(2)})`; g.fillRect(x + (o - .5) * z * .16 + Math.sin(f * 6 + q) * z * .02, y - z * (.1 + f * (.35 + .4 * hash2(q, seed, 9))), Math.max(1.2, z * .012), Math.max(1.2, z * .012)); } } }
// ------------------------------------------------------------------ sitting together, and children at play
const chatSlot = (p, T) => Math.floor(ACT_T / T + hash2(p.id, 3, 71)); // every few seconds something else
function seatPose(b, p) { const v = p.v, r = hash2(chatSlot(p, 6), p.id, 72), eve = v.nl === 'eve', lit = b.fire.lit; if (Math.hypot(v.x - firePos()[0], v.y - firePos()[1]) > .8) return 'sit';
  if ((b.fed == null || b.fed > .3) && r < (eve ? .3 : .12)) return 'eat'; if (r < (eve ? .6 : .36) && b.people.length > 1) return 'talk'; return lit && r < .85 && (R.T < 18 || eve) ? 'warm' : 'sit'; }
const kidPose = p => ['jump', 'stand', 'squat', 'stand', 'jump', 'look'][Math.floor(hash2(chatSlot(p, 3), p.id, 73) * 6)];
// the second set of pictures comes in its own file, once the game is open; until then, and without it, the nearest pose of the first set is drawn
let BAKED_ACT = { s: {} };
setTimeout(() => { const s = document.createElement('script'); s.async = true; s.src = 'people-moves.js?v=/*MOVES*/'; s.onload = () => { if (window.PEOPLE_MOVES) { BAKED_ACT = window.PEOPLE_MOVES; WALKS.clear(); ui.dirty = true; } }; s.onerror = () => {}; document.head.appendChild(s); }, 1500);
