// ------------------------------------------------------------- techniques: methods kept in people's heads
// A technique is a strip of steps drawn by the player: which thing, struck or worked with which other thing, where, how hard,
// and what lies under it. Nobody crafts one object at a time: once someone has done it, makers repeat the method,
// and how well it comes out depends on their skill in it, the place and the materials. Skills live in people (p.skills['tq:'+id]):
// they spread at gatherings and die with the last person who knows them.
const TQ_MAT = { // what each heap or find is, as stuff
  cobble: { hard: 6, tough: .75, knap: .35, stone: 1 }, flint: { hard: 7, tough: .4, knap: .95, stone: 1 }, pyrite: { hard: 6.5, tough: .5, knap: .15, stone: 1, spark: 1 },
  find: { hard: 3, tough: .3, knap: .1, stone: 1 }, air: {}, stick: { hard: 3, wood: 1 }, pole: { hard: 3.5, wood: 1 }, root: { hard: 1 }, fungus: { hard: 1, tinder: .9 }, grass: { hard: 0, tinder: .7 }, bark: { hard: 1, tinder: .45 },
};
const TQ_HEAPS = ['pebble', 'flint', 'stick', 'pole', 'grass', 'bark'];
const TQ_ROOT_C = .0003;
const TQ_TRIES = 3; // tries one person can make in a day
function tqInit(b) { b.techs = b.techs || []; b.tqSeq = b.tqSeq || 1; }
function tqMatOf(k) { if (k === 'pebble') return 'cobble'; if (k === 'food:roots') return 'root'; if (k.startsWith('f:')) { const f = k.slice(2); return f === 'pyrite' ? 'pyrite' : f === 'fungus' ? 'fungus' : 'find'; } return TQ_MAT[k] ? k : 'find'; }
function tqHave(b, k) { if (k.startsWith('f:')) return Math.floor((b.finds[k.slice(2)] || { n: 0 }).n); if (k === 'food:roots') return Math.floor((b.food.roots || 0) / TQ_ROOT_C); return Math.floor(b.items[k] || 0); }
function tqShelf(b) { const out = []; for (const k of TQ_HEAPS) if ((b.items[k] || 0) >= 1 || k === 'pebble' || k === 'stick') out.push(k);
  for (const f in b.finds) if (b.finds[f].n >= 1) out.push('f:' + f); if ((b.food.roots || 0) > TQ_ROOT_C) out.push('food:roots'); return out; }
const tqPlaceOk = (R, b, place) => place !== 'stone' || (typeof flatNear === 'function' && flatNear(R, b.camp, 3) >= 0);
// where people can work: a flat stone in a cave or among rocks, or the bare ground
function flatNear(R, t, d) { if (!R.flat) return -1; let best = -1, bd = 1e9; const S = R.S, x0 = t % S, y0 = (t / S) | 0;
  for (let dy = -d; dy <= d; dy++) for (let dx = -d; dx <= d; dx++) { const x = x0 + dx, y = y0 + dy; if (x < 0 || y < 0 || x >= S || y >= S) continue; const i = y * S + x; if (R.flat[i] && Math.hypot(dx, dy) < bd) { bd = Math.hypot(dx, dy); best = i; } } return best; }
function workPlace(R, b, t) { t = t == null ? b.camp : t; return flatNear(R, t, R.cave[t] ? 0 : 1) >= 0 ? 'stone' : 'ground'; }
function newTech(b, steps, extra) { tqInit(b); const t = Object.assign({ id: b.tqSeq++, steps: steps || [], keep: 0, place: 'ground', day: 0 }, extra || {}); b.techs.push(t); return t; }
// ---------------------------------------------------------------- one run of the method: a little scene, seen from the side
// Every picture is a free scene: things lie where the player put them, at the angle they chose, and rest on what is under them.
// Three motions can be drawn on any thing: move (an arrow: direction and speed), turn (loops: how many turns) and press (a thick arrow: how hard).
// What happens is worked out from the contacts: where things touch, how fast, how hard, and whether they slide. Then the stuff decides.
const TQ_PW = 320, TQ_PH = 230, TQ_GY = 206, TQ_SLAB = { x0: 24, x1: 296, y: 188 }, TQ_N = 40;
const tqStep = () => ({ objs: [] });
const tqBase = ref => ref.split('#')[0];
function tqSeedOf(s) { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return h >>> 0; }
// the outline of a thing, in its own frame (px; +y is down)
function tqShape(p) {
  const m = p.mat, sc = Math.cbrt(Math.max(.002, p.mass) / ({ cobble: .7, flint: .8, pyrite: .5, find: .2 }[m] || 1)), seed = tqSeedOf(p.id);
  const ell = (rx, ry, n, rough) => { const o = []; for (let i = 0; i < n; i++) { const a = i / n * 6.283, k = 1 + (hash2(seed, i, 3) - .5) * rough; o.push([Math.cos(a) * rx * k, Math.sin(a) * ry * k]); } return o; };
  if (m === 'air') return ell(10, 10, 10, 0);
  if (TQ_MAT[m] && TQ_MAT[m].stone) {
    if (p.shape === 'flake') return [[-11, 2], [-4, -3], [9, -2], [11, 1], [2, 3]];
    const R0 = { cobble: [28, 18], flint: [32, 21], pyrite: [18, 14], find: [14, 11] }[m] || [14, 11], rx = R0[0] * (p.shape === 'flake' ? 1 : sc), ry = R0[1] * sc;
    if (p.shape === 'half' || p.shape === 'chunk') return ell(rx * .6, ry, 12, .08).map(([x, y]) => [Math.max(-rx * .1, x), y]);
    return ell(rx, ry, 16, m === 'flint' ? .14 : .06); }
  if (m === 'stick' || m === 'pole') { const L = Math.min(220, p.len * 145) / 2, r = m === 'pole' ? 4.5 : 3.5, pt = p.point || 0;
    return pt > .1 ? [[-L, -r], [L - 24 * pt, -r], [L + 4, 0], [L - 24 * pt, r], [-L, r]] : [[-L, -r], [L, -r], [L, r], [-L, r]]; }
  if (m === 'root') { const s = [1, .75, .55, .4][p.smash || 0]; return ell(37 / s * .9 + 3, 6.5 * s, 12, .05); }
  if (m === 'fungus' && p.powder) return [[-26, 12], [-16, 5], [-4, 2], [8, 3], [18, 6], [26, 12]];
  if (m === 'fungus') return [[-22, 0], [-20, -12], [-10, -22], [0, -24], [10, -22], [20, -12], [22, 0]].map(([x, y]) => [x, y + 12]);
  if (m === 'grass') return [[-32, -6], [32, -6], [34, 0], [32, 6], [-32, 6], [-34, 0]];
  if (m === 'bark') return [[-28, -3.5], [28, -3.5], [28, 3.5], [-28, 3.5]];
  return ell(12, 10, 10, .1);
}
const tqRot = (pts, a, x, y) => { const c = Math.cos(a), s = Math.sin(a); return pts.map(([px, py]) => [x + px * c - py * s, y + px * s + py * c]); };
function tqAxes(P) { const out = []; for (let i = 0; i < P.length; i++) { const [x1, y1] = P[i], [x2, y2] = P[(i + 1) % P.length], dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy) || 1; out.push([-dy / l, dx / l]); } return out; }
function tqSAT(A, B) { let best = 1e9, nb = null; for (const ax of tqAxes(A).concat(tqAxes(B))) { let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const [x, y] of A) { const d = x * ax[0] + y * ax[1]; a0 = Math.min(a0, d); a1 = Math.max(a1, d); } for (const [x, y] of B) { const d = x * ax[0] + y * ax[1]; b0 = Math.min(b0, d); b1 = Math.max(b1, d); }
    const o = Math.min(a1, b1) - Math.max(a0, b0); if (o <= 0) return null; if (o < best) { best = o; nb = ax; } }
  const ca = A.reduce((s, p) => [s[0] + p[0] / A.length, s[1] + p[1] / A.length], [0, 0]), cb = B.reduce((s, p) => [s[0] + p[0] / B.length, s[1] + p[1] / B.length], [0, 0]);
  if ((cb[0] - ca[0]) * nb[0] + (cb[1] - ca[1]) * nb[1] < 0) nb = [-nb[0], -nb[1]]; return { d: best, n: nb }; } // n points from A to B
function tqInside(pt, P) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi) c = !c; } return c; }
function tqContactPt(A, B) { const pts = A.filter(p => tqInside(p, B)).concat(B.filter(p => tqInside(p, A))); if (pts.length) return pts.reduce((s, p) => [s[0] + p[0] / pts.length, s[1] + p[1] / pts.length], [0, 0]);
  let bd = 1e9, bp = A[0]; for (const p of A) for (const q of B) { const d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < bd) { bd = d; bp = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; } } return bp; }
const tqStatics = place => { const g = [[-50, TQ_GY], [TQ_PW + 50, TQ_GY], [TQ_PW + 50, TQ_GY + 80], [-50, TQ_GY + 80]], out = [{ id: 'ground', mat: 'soil', poly: g, fixed: 1 }];
  if (place === 'stone') out.push({ id: 'slab', mat: 'slab', poly: [[TQ_SLAB.x0, TQ_SLAB.y + 6], [TQ_SLAB.x0 + 14, TQ_SLAB.y], [TQ_SLAB.x1 - 14, TQ_SLAB.y], [TQ_SLAB.x1, TQ_SLAB.y + 6], [TQ_SLAB.x1, TQ_GY + 2], [TQ_SLAB.x0, TQ_GY + 2]], fixed: 1 }); return out; };
// let a thing fall until it rests on something (things that are held, with a motion drawn on them, stay where they are)
function tqSettle(o, poly0, others) { if (o.ref === 'air' || o.mv || o.tn || o.pr || o.hold) return o; let y = o.y; const hit = yy => { const P = tqRot(poly0, o.a, o.x, yy); return others.some(B => tqSAT(P, B)); };
  for (let k = 0; k < 80 && hit(y); k++) y -= 2; for (let k = 0; k < 400 && !hit(y + 1); k++) y += 1; o.y = y; return o; }
function tqFresh(ref, ideal, dice) { const k = tqBase(ref), m = k === 'air' ? 'air' : tqMatOf(k), j = ideal ? 1 : .9 + .2 * dice();
  return { id: ref, src: k, mat: m, mass: ({ cobble: .7, flint: .8, pyrite: .5, find: .2, stick: .4, pole: 1.5, root: .12, fungus: .1, grass: .05, bark: .1, air: 0 }[m] || .2) * j, len: m === 'pole' ? 1.5 : m === 'stick' ? .9 : .1, edge: 0, point: 0, notch: 0, scars: [], smash: 0, shape: 'whole' }; }
const TQ_FRIC = (a, b) => { const w = m => TQ_MAT[m] && TQ_MAT[m].wood || m === 'bark', s = m => (TQ_MAT[m] && TQ_MAT[m].stone) || m === 'slab'; return w(a) && w(b) ? 1 : (w(a) || w(b)) && (s(a) || s(b)) ? .45 : s(a) && s(b) ? .3 : .2; };
// soft dry things (fungus, grass, bark) fall apart when ground, pressed or struck
const tqSoft = q => !!q && (q.mat === 'fungus' || q.mat === 'grass' || q.mat === 'bark') && !q.ember && !q.flame;
function tqCrumble(r, q, f, cp) { if (!q.powder) { q.powder = 1; if (q.mat === 'fungus') q.shape = 'powder'; } r.res = r.res || 'powder'; r.ev.push({ f, k: 'dust', x: cp ? cp[0] : null, y: cp ? cp[1] : null, on: q.id }); }
function tqSim(b, t, ctx) {
  const ideal = !!ctx.ideal, dice = ideal ? () => .5 : ctx.dice, sk = ideal ? 1 : ctx.skill, place = ctx.place || t.place, inPlay = {}, born = {}, uses = {}, log = [];
  const get = ref => { if (ref === 'air') return { id: 'air', src: 'air', mat: 'air', mass: 0, shape: 'whole' }; if (ref.startsWith('o:')) { const p = born[ref]; return p && !p.gone ? p : null; }
    if (inPlay[ref]) return inPlay[ref].gone ? null : inPlay[ref]; const k = tqBase(ref); uses[k] = (uses[k] || 0) + 1; return (inPlay[ref] = tqFresh(ref, ideal, dice)); };
  const wetF = ctx.wet ? .45 : 1, steady = ideal ? 1 : .6 + .6 * sk;
  t.steps.forEach((st, i) => {
    const r = { i, ev: [], frames: [], end: [], born: [] }; log.push(r);
    const snapP = () => { const m = {}; for (const o of st.objs) { const p = get(o.ref); if (p) m[o.ref] = Object.assign({}, p, { scars: (p.scars || []).slice() }); } return m; };
    for (const k in inPlay) { const p = inPlay[k]; if (p && p.heat && !p.ember) p.heat *= .6; }
    r.pre = snapP();
    const statics = tqStatics(place), bodies = [];
    for (const o of st.objs) { const p = get(o.ref); if (!p) continue; let mv = o.mv, pr = o.pr, tn = o.tn;
      if (!ideal) { const wob = (1 - sk) * (place === 'stone' ? .55 : 1), rot = (v, a, s) => v && { dx: (v.dx * Math.cos(a) - v.dy * Math.sin(a)) * s, dy: (v.dx * Math.sin(a) + v.dy * Math.cos(a)) * s };
        mv = rot(mv, (dice() - .5) * .5 * wob, 1 + (dice() - .5) * .45 * wob); pr = rot(pr, (dice() - .5) * .4 * wob, 1 + (dice() - .5) * .4 * wob); if (tn) tn = tn * (1 + (dice() - .5) * .4 * wob); }
      bodies.push({ o, p, x: o.x, y: o.y, a: o.a || 0, mv, pr, tn, shape: tqShape(p), held: !!(mv || pr || tn), air: p.mat === 'air', slide: {}, heat: {}, hit: false }); }
    const polyOf = B => tqRot(B.shape, B.a, B.x, B.y), solid = bodies.filter(B => !B.air);
    const others = B => statics.map(s => ({ id: s.id, mat: s.mat, P: s.poly, fixed: 1 })).concat(solid.filter(C => C !== B).map(C => ({ id: C.p.id, mat: C.p.mat, P: polyOf(C), B: C })));
    const touching = (B, P) => { let res = null; for (const O of others(B)) { const c = tqSAT(P, O.P); if (c && (!res || c.d > res.c.d)) res = { O, c }; } return res; };
    // presses first bring the thing against whatever lies in that direction
    for (const B of solid) if (B.pr) { const L = Math.hypot(B.pr.dx, B.pr.dy) || 1, ux = B.pr.dx / L, uy = B.pr.dy / L; for (let k = 0; k < 220; k++) { const P = tqRot(B.shape, B.a, B.x + ux, B.y + uy); if (touching(B, P)) break; B.x += ux; B.y += uy; } B.P = Math.min(3, L / 30); }
    const snap = () => r.frames.push(bodies.map(B => [B.x, B.y, B.a]));
    snap();
    for (let f = 1; f <= TQ_N; f++) {
      for (const B of solid) { if (B.stop) continue;
        if (B.pr) { // held down: turning and moving slide against whatever it is pressed on
          const L = Math.hypot(B.pr.dx, B.pr.dy) || 1, ux = B.pr.dx / L, uy = B.pr.dy / L, da = B.tn ? B.tn * 6.283 / TQ_N : 0, dx = B.mv ? B.mv.dx / TQ_N : 0, dy = B.mv ? B.mv.dy / TQ_N : 0;
          B.a += da; B.x += dx; B.y += dy;
          for (let k = 0; k < 40 && touching(B, polyOf(B)); k++) { B.x -= ux; B.y -= uy; }
          for (let k = 0; k < 8; k++) { const P = tqRot(B.shape, B.a, B.x + ux, B.y + uy); if (touching(B, P)) break; B.x += ux; B.y += uy; }
          const P1 = tqRot(B.shape, B.a, B.x + ux * 1.5, B.y + uy * 1.5), T = touching(B, P1);
          if (T) { const cp = tqContactPt(P1, T.O.P), wood = B.p.mat === 'stick' || B.p.mat === 'pole', rr = wood && B.tn ? 3.5 : Math.max(2, Math.hypot(cp[0] - B.x, cp[1] - B.y));
            B.slide[T.O.id] = (B.slide[T.O.id] || 0) + Math.hypot(dx, dy) + Math.abs(da) * rr * 6; B.cp = cp; B.on = T.O; }
          continue; }
        if (B.tn) { const da = B.tn * 6.283 / TQ_N, P = tqRot(B.shape, B.a + da, B.x, B.y), T = touching(B, P);
          if (T && !B.pr) { /* blocked */ } else { B.a += da; if (T) { const cp = tqContactPt(P, T.O.P), rr = Math.max(2, Math.hypot(cp[0] - B.x, cp[1] - B.y) * (B.p.mat === 'stick' || B.p.mat === 'pole' ? .06 : 1)); B.slide[T.O.id] = (B.slide[T.O.id] || 0) + Math.abs(da) * rr * 6; B.cp = cp; B.on = T.O; } } }
        if (B.mv) { const dx = B.mv.dx / TQ_N, dy = B.mv.dy / TQ_N, P = tqRot(B.shape, B.a, B.x + dx, B.y + dy), T = touching(B, P);
          if (!T) { B.x += dx; B.y += dy; if (B.pr) { const L = Math.hypot(B.pr.dx, B.pr.dy) || 1; for (let k = 0; k < 4; k++) { const P2 = tqRot(B.shape, B.a, B.x + B.pr.dx / L, B.y + B.pr.dy / L); if (touching(B, P2)) break; B.x += B.pr.dx / L; B.y += B.pr.dy / L; } } }
          else if (B.pr) { const n = T.c.n, d = dx * n[0] + dy * n[1], tx = dx - d * n[0], ty = dy - d * n[1], P2 = tqRot(B.shape, B.a, B.x + tx, B.y + ty);
            if (!touching(B, P2) || tqSAT(P2, T.O.P) && tqSAT(P2, T.O.P).d < T.c.d + .5) { B.x += tx; B.y += ty; B.slide[T.O.id] = (B.slide[T.O.id] || 0) + Math.hypot(tx, ty); B.cp = tqContactPt(P2, T.O.P); B.on = T.O; } }
          else if (!B.hit) { B.hit = true; B.stop = true; const v = Math.hypot(B.mv.dx, B.mv.dy) / 16, n = T.c.n, cosA = Math.abs((B.mv.dx * n[0] + B.mv.dy * n[1]) / (Math.hypot(B.mv.dx, B.mv.dy) || 1));
            impact(B, T.O, tqContactPt(P, T.O.P), v * (.35 + .65 * cosA), cosA, f, [B.mv.dx / (Math.hypot(B.mv.dx, B.mv.dy) || 1), B.mv.dy / (Math.hypot(B.mv.dx, B.mv.dy) || 1)]); } } }
      snap(); }
    function impact(B, O, cp, v, cosA, f, dir) {
      const A = B.p, T = O.B ? O.B.p : { mat: O.mat, mass: 1e3, fixed: 1 }, MA = TQ_MAT[A.mat] || {}, MT = TQ_MAT[T.mat] || (O.mat === 'slab' ? TQ_MAT.cobble : {}), E = .5 * Math.min(A.mass, 1.5) * v * v * (O.mat === 'soil' ? .5 : 1);
      r.ev.push({ f, k: 'hit', x: cp[0], y: cp[1], v });
      // stone on the yellow stone: sparks fly on along the blow and fall
      if ((MA.spark && (MT.stone || O.mat === 'slab')) || (MT.spark && MA.stone)) { const other = MA.spark ? T : A, S = (other.mat === 'flint' ? 1 : .35) * clamp(v / 4, .2, 1);
        if (A.src && A.src.startsWith('f:')) r.reveal = A.src.slice(2); if (T.src && T.src.startsWith('f:')) r.reveal = T.src.slice(2);
        const land = []; let hitN = 0; for (const e of r.ev) if (e.k === 'spark') hitN++; for (let k = 0; k < 14; k++) { let x = cp[0], y = cp[1], vx = dir[0] * 3 + (hash2(k, i, 31) - .5) * 5, vy = dir[1] * 2 - 2 - hash2(k, i, 37) * 2; const path = [[x, y]];
          for (let s = 0; s < 40; s++) { x += vx; y += vy; vy += .35; path.push([x, y]); const on = solid.find(C => C.p !== A && C.p !== T && tqInside([x, y], polyOf(C))); if (on || y >= TQ_GY || (place === 'stone' && y >= TQ_SLAB.y && x > TQ_SLAB.x0 && x < TQ_SLAB.x1)) { land.push({ C: on || null, f: f + Math.ceil(path.length / 1.6) }); break; } }
          r.ev.push({ f, k: 'spark', path, s: S }); }
        // each spark that lands on tinder warms it a little; enough of them and it smoulders. It is the spark that does it, when it lands
        land.sort((x, y) => x.f - y.f); for (const L0 of land) { const C = L0.C; if (!C || !C.p.mat || !TQ_MAT[C.p.mat] || !TQ_MAT[C.p.mat].tinder || C.p.flame) continue;
          const q = TQ_MAT[C.p.mat].tinder * (C.p.mat === 'fungus' ? (C.p.powder ? 2 : 1.1) : C.p.powder ? .8 : .5), was = C.p.heat || 0; // crumbled fungus and shredded grass take sparks far better
          C.p.heat = Math.min(3, was + S * q * .2 * steady * wetF * (.6 + .8 * dice())); r.ev.push({ f: L0.f, k: 'heat', on: C.p.id, h: C.p.heat });
          if (was < 1 && C.p.heat >= 1) { C.p.ember = 1; r.ev.push({ f: L0.f, k: 'ember', on: C.p.id }); } }
        r.res = r.res || (S > .5 ? 'sparks' : 'fewSparks'); return; }
      if (!O.B) { if (MA.stone && E > 8) { const z = { lp: tqRot([[cp[0] - B.x, cp[1] - B.y]], -B.a, 0, 0)[0] }; brk(A, B, z, E * (O.mat === 'slab' ? 1 : .6), .5, f, cp, [-dir[0], -dir[1]], 1); } else r.res = r.res || 'tock'; return; }
      if (tqSoft(T) && MA.stone && E > .8) { tqCrumble(r, T, f, cp); return; }
      if (T.mat === 'root') { if (E > 1.5) { T.smash = Math.min(3, (T.smash || 0) + (E > 12 ? 2 : 1)); T.shape = 'smashed'; r.res = 'smash'; r.ev.push({ f, k: 'smash', x: cp[0], y: cp[1] }); } return; }
      if (MT.wood) { const lp = tqRot([[cp[0] - O.B.x, cp[1] - O.B.y]], -O.B.a, 0, 0)[0], half = Math.min(220, T.len * 145) / 2, need = T.mat === 'pole' ? 30 : 8;
        if (Math.abs(lp[0]) < half * .7 && E > need) { const fr = (lp[0] + half) / (2 * half), h = Object.assign({}, T, { id: 'o:' + i, len: T.len * (1 - fr), mass: T.mass * (1 - fr), shape: 'snapped', point: 0 }); T.len *= fr; T.mass *= fr; T.shape = 'snapped';
          born[h.id] = h; r.born.push({ p: h, x: cp[0] + 40, y: cp[1], a: O.B.a }); O.B.x -= (1 - fr) * half; r.res = 'snap'; r.ev.push({ f, k: 'snap', x: cp[0], y: cp[1] }); } else r.res = r.res || 'bounce'; return; }
      if (!MT.stone) { r.res = r.res || 'squash'; return; }
      if (T.src && T.src.startsWith('f:')) { r.reveal = T.src.slice(2); r.res = 'crumble'; r.ev.push({ f, k: 'grit', x: cp[0], y: cp[1] }); return; }
      if (!MA.stone || (MA.hard || 0) < MT.hard - 2.5) { r.res = r.res || 'bounce'; return; }
      const lp = tqRot([[cp[0] - O.B.x, cp[1] - O.B.y]], -O.B.a, 0, 0)[0]; brk(T, O.B, { lp }, E * clamp(MA.hard / MT.hard, .2, 1.15), cosA, f, cp, dir, 0);
    }
    function brk(T, TB, z, Ee, cosA, f, cp, dir, self) {
      const MT = TQ_MAT[T.mat]; // where the blow lands: a blow whose line runs through the middle of the stone splits it, one that lands off towards a rim knocks off a flake
      const dl = Math.hypot(dir[0], dir[1]) || 1, ux = dir[0] / dl, uy = dir[1] / dl, cross = (px, py) => Math.abs((px - TB.x) * uy - (py - TB.y) * ux), W = Math.max(...tqRot(TB.shape, TB.a, TB.x, TB.y).map(q => cross(q[0], q[1]))) || 1;
      const ev = clamp((cross(cp[0], cp[1]) / W - .2) / .55, 0, 1);
      const flakeNeed = (.6 + 12 * (1 - ev) ** 2) * MT.tough * 2 * (.6 + .4 * cosA), splitNeed = 3 + 40 * T.mass * MT.tough;
      if (ev > .3 && Ee > flakeNeed && !(ev < .55 && Ee > splitNeed)) {
        const thin = clamp(1.3 - .15 * Math.log2(Math.max(1, Ee / flakeNeed)), .3, 1) * (.75 + .25 * cosA); T.scars = (T.scars || []).concat([z.lp]); T.shape = T.shape === 'whole' ? 'core' : T.shape;
        T.edge = Math.max(T.edge, Math.min(T.mat === 'flint' ? .75 : .5, MT.knap * (.3 + .06 * T.scars.length)));
        if (MT.knap < .5 && dice() < .35) { r.res = 'grit'; T.mass *= .96; r.ev.push({ f, k: 'grit', x: cp[0], y: cp[1] }); return; }
        const id = 'o:' + i + (r.born.length ? '.' + r.born.length : ''), fl = { id, src: T.src, mat: T.mat, mass: T.mass * (.04 + .08 * (1 - thin)), len: .06, edge: MT.knap * (.45 + .55 * thin), point: 0, scars: [], shape: 'flake', thin };
        T.mass -= fl.mass; born[id] = fl; r.born.push({ p: fl, x: cp[0] + dir[0] * 30, y: cp[1] - 10, a: 0 }); r.res = 'flake'; r.ev.push({ f, k: 'flake', x: cp[0], y: cp[1], dx: dir[0], dy: dir[1], mat: T.mat }); return; }
      if (Ee > splitNeed) { const id = 'o:' + i + (r.born.length ? '.' + r.born.length : ''), half = Object.assign({}, T, { id, mass: T.mass / 2, shape: 'half', edge: MT.knap * .35, scars: [] }); T.mass /= 2; T.shape = 'half'; T.edge = Math.max(T.edge, MT.knap * .35);
        if (T.mat === 'flint' && Ee > 2.5 * splitNeed) { half.shape = T.shape = 'chunk'; half.edge = T.edge = .5; r.res = 'shatter'; } else r.res = 'split';
        born[id] = half; r.born.push({ p: half, x: TB.x + 26, y: TB.y, a: TB.a + Math.PI }); TB.x -= 6; r.ev.push({ f, k: 'split', x: cp[0], y: cp[1], mat: T.mat }); return; }
      r.res = r.res || (Ee > splitNeed * .4 ? 'bruise' : 'tock'); if (Ee > splitNeed * .4) r.ev.push({ f, k: 'bruise', x: cp[0], y: cp[1] });
    }
    // rubbing, drilling and grinding: what slides under pressure wears, shapes, and heats
    for (const B of solid) { if (!B.pr) continue; for (const id in B.slide) { const S = B.slide[id], O = others(B).find(x => x.id === id); if (!O || S < 4) continue;
      const T = O.B ? O.B.p : { mat: O.mat }, A = B.p, MA = TQ_MAT[A.mat] || {}, MT = TQ_MAT[T.mat] || {}, cp = B.cp || [B.x, B.y], P = B.P || 1;
      if (A.edge > .15 && (MT.wood || T.mat === 'bark') && O.B) { const lp = tqRot([[cp[0] - O.B.x, cp[1] - O.B.y]], -O.B.a, 0, 0)[0], half = Math.min(220, T.len * 145) / 2, amt = A.edge * (.2 + .3 * sk) * Math.min(2, S / 60) * Math.min(1.5, P);
        if (Math.abs(lp[0]) > half * .7) { T.point = clamp((T.point || 0) + amt, 0, 1); T.shape = 'pointed'; if (lp[0] < 0) T.flip = 1; r.res = 'point'; } else { T.notch = clamp((T.notch || 0) + amt, 0, 1); T.notchAt = lp[0] / half; r.res = 'notch'; } r.ev.push({ f: TQ_N / 2, k: 'shave', x: cp[0], y: cp[1] }); continue; }
      if (MA.edge > .15 || (TQ_MAT[A.mat] && TQ_MAT[A.mat].stone && (MT.stone || O.mat === 'slab'))) { if (S > 30) { const g = A.edge > .1 ? A : T; if (g.edge != null) { g.ground = 1; g.edge = Math.min(1, (g.edge || 0) * 1.08 + .02); } r.res = r.res || 'smooth'; r.ev.push({ f: TQ_N / 2, k: 'grit', x: cp[0], y: cp[1] }); } continue; }
      const soft = tqSoft(T) ? T : tqSoft(A) ? A : null; if (soft) { tqCrumble(r, soft, TQ_N / 2, cp); continue; } // fungus, grass and bark rubbed or ground fall apart: they do not get hot
      if (T.mat === 'root' || A.mat === 'root') { const R2 = T.mat === 'root' ? T : A; R2.smash = Math.min(3, (R2.smash || 0) + 1); if (R2.smash >= 2) { R2.juice = 1; r.res = 'juice'; } else r.res = 'smash'; continue; }
      if (TQ_FRIC(A.mat, T.mat) < 1) continue; // only wood on wood gets hot enough to smoke
      const H = S * P * TQ_FRIC(A.mat, T.mat) / 40 * steady * wetF; if (H < .8) continue; r.ev.push({ f: TQ_N * .4, k: 'smoke', x: cp[0], y: cp[1] }); r.res = r.res || (H > 2 ? 'smoke' : 'warm');
      if (dice() < clamp((H - 4) / 6, 0, 1)) { // the hot dust smoulders: an ember, which drops onto whatever lies below
        const below = solid.filter(C => C !== B && C.p.mat && TQ_MAT[C.p.mat] && TQ_MAT[C.p.mat].tinder).find(C => { const P2 = polyOf(C), xs = P2.map(q => q[0]), ys = P2.map(q => q[1]); return cp[0] > Math.min(...xs) - 10 && cp[0] < Math.max(...xs) + 10 && Math.min(...ys) > cp[1] - 14 && Math.min(...ys) < cp[1] + 70; });
        const holder = below ? below.p : (O.B && TQ_MAT[T.mat] && TQ_MAT[T.mat].wood ? T : A); holder.ember = 1; holder.heat = Math.max(holder.heat || 0, 1.2); r.res = 'ember'; r.ev.push({ f: TQ_N * .7, k: 'ember', on: holder.id, x: cp[0], y: cp[1] }); r.ev.push({ f: TQ_N * .7, k: 'heat', on: holder.id, h: holder.heat }); } } }
    // pressing down without sliding crushes soft things
    for (const B of solid) if (B.pr && !Object.keys(B.slide).length) { const T = touching(B, tqRot(B.shape, B.a, B.x + B.pr.dx / 40, B.y + B.pr.dy / 40)); if (!T || !T.O.B) continue; const S = T.O.B.p;
      if (tqSoft(S) && (B.P || 1) * B.p.mass > .4) { tqCrumble(r, S, TQ_N / 2, [B.x, B.y + 16]); continue; }
      if (S.mat === 'root' && (B.P || 1) * B.p.mass > .5) { S.smash = Math.min(3, (S.smash || 0) + 1); S.shape = 'smashed'; if (S.smash >= 2 && (place === 'stone')) S.juice = 1; r.res = S.juice ? 'juice' : 'smash'; } }
    // moving air: a puff on an ember that touches dry grass or bark makes flame; too hard a blow kills it
    for (const B of bodies) { if (!B.air || !B.mv) continue; const L = Math.hypot(B.mv.dx, B.mv.dy), ux = B.mv.dx / (L || 1), uy = B.mv.dy / (L || 1); r.ev.push({ f: 2, k: 'puff', x: B.x, y: B.y, dx: B.mv.dx, dy: B.mv.dy });
      for (const C of solid) { if (!C.p.ember) continue; const P = polyOf(C), c = P.reduce((s, q) => [s[0] + q[0] / P.length, s[1] + q[1] / P.length], [0, 0]), along = (c[0] - B.x) * ux + (c[1] - B.y) * uy, side = Math.abs((c[0] - B.x) * uy - (c[1] - B.y) * ux);
        if (along < -10 || along > L + 60 || side > 34) continue;
        const fa = Math.round(2 + Math.min(26, 20 * Math.max(0, along) / (L || 1))), caught = r.ev.filter(e => e.k === 'ember' && e.on === C.p.id).map(e => e.f); if (caught.length && Math.min(...caught) > fa) continue; // the breath went by before it caught
        if (L > 140) { C.p.ember = 0; C.p.heat = 0; r.res = 'out'; r.ev.push({ f: fa, k: 'heat', on: C.p.id, h: 0 }); continue; }
        C.p.heat = Math.min(3, (C.p.heat || 1) + (L < 40 ? .4 : .9) * (ctx.wet ? .6 : 1)); r.ev.push({ f: fa, k: 'heat', on: C.p.id, h: C.p.heat });
        const tin = (TQ_MAT[C.p.mat] && TQ_MAT[C.p.mat].tinder && C.p.mat !== 'fungus') ? C : solid.find(D => D !== C && D.p.mat && (D.p.mat === 'grass' || D.p.mat === 'bark') && [[0, 6], [0, -6], [6, 0], [-6, 0]].some(([ox, oy]) => tqSAT(tqRot(D.shape, D.a, D.x + ox, D.y + oy), P)));
        if (!tin || C.p.heat < 2) { r.res = r.res === 'flame' ? 'flame' : 'glow'; continue; }
        if (dice() < (.5 + .45 * sk) * TQ_MAT[tin.p.mat].tinder / .7) { tin.p.flame = 1; C.p.burnt = 1; r.res = 'flame'; r.ev.push({ f: fa + 4, k: 'flame', on: tin.p.id }); } else r.res = r.res === 'flame' ? 'flame' : 'glow'; } }
    // where everything ends up (loose things settle again)
    const fin = r.frames[r.frames.length - 1];
    r.end = bodies.map((B, k) => ({ ref: B.o.ref, x: fin[k][0], y: fin[k][1], a: fin[k][2] }));
    r.post = {}; for (const B of bodies) r.post[B.o.ref] = Object.assign({}, B.p, { scars: (B.p.scars || []).slice() });
    const endPolys = statics.map(x => x.poly).concat(bodies.filter(B => !B.air).map((B, k) => tqRot(tqShape(B.p), fin[bodies.indexOf(B)][2], fin[bodies.indexOf(B)][0], fin[bodies.indexOf(B)][1])));
    for (const nb of r.born) { const o = { ref: nb.p.id, x: clamp(nb.x, 20, TQ_PW - 20), y: Math.min(nb.y, TQ_GY - 30), a: nb.a }; tqSettle(o, tqShape(nb.p), endPolys); nb.x = o.x; nb.y = o.y; r.post[nb.p.id] = Object.assign({}, nb.p, { scars: [] }); r.end.push(o); endPolys.push(tqRot(tqShape(nb.p), o.a, o.x, o.y)); }
    r.res = r.res || (bodies.some(B => B.held) ? 'none' : 'empty');
  });
  const pieces = Object.values(inPlay).concat(Object.values(born)), prods = [];
  for (const p of pieces) { if (p.gone) continue; const M = TQ_MAT[p.mat] || {};
    if (M.stone && p.mat !== 'find' && p.mat !== 'pyrite' && p.shape !== 'whole' && p.edge >= .2) prods.push(p); else if (M.wood && p.point >= .3) prods.push(p); }
  const fire = pieces.some(p => p.flame);
  return { log, pieces, prods, fire, uses, ok: fire || prods.length > 0 };
}
// what a made thing is good for, from its shape and stuff (the same rules as the hands-on bench)
function tqGood(p) { const out = {}, M = TQ_MAT[p.mat] || {};
  if (M.stone) { const hand = clamp(1 - Math.abs(p.mass - .45) / .6, 0, 1), round = p.shape === 'whole' ? 1 : .4;
    out.cut = Math.round(100 * p.edge * clamp(p.mass / .03, .3, 1)); out.scrape = Math.round(85 * p.edge); out.pound = Math.round(100 * hand * round * M.tough);
    out.chop = Math.round(100 * p.edge * clamp(p.mass / .5, 0, 1) * .8); out.throw = Math.round(60 * clamp(1 - Math.abs(p.mass - .3) / .5, 0, 1)); }
  if (M.wood) { out.dig = Math.round(30 + 50 * p.point); out.pierce = Math.round(60 * p.point * clamp(p.len / .3, 0, 1)); out.throw = Math.round(20 * clamp(p.len / .3, 0, 1)); }
  return out; }
function tqProdName(p) { const S = p.mat === 'flint' ? 'Flint' : p.mat === 'cobble' ? 'Cobble' : 'Stone';
  if (p.shape === 'flake') return p.thin > .7 ? `Thin ${S.toLowerCase()} flake` : `${S} flake`; if (p.shape === 'core') return p.mat === 'cobble' ? 'Cobble chopper' : 'Flint core';
  if (p.shape === 'half' || p.shape === 'chunk') return `Sharp ${S.toLowerCase()} chunk`; if (p.shape === 'pointed') return p.mat === 'pole' ? 'Pointed pole' : 'Pointed stick'; return S; }
const TQ_NAMES = {}; // skill key -> what the method does, for messages
function tqName(k) { return TQ_NAMES[k] || 'work a method'; }
function tqLabel(b, t) { const ideal = tqSim(b, t, { ideal: true }); return ideal.fire ? 'make fire' : ideal.prods.length ? 'make ' + tqProdName(ideal.prods[ideal.prods.length - 1]).toLowerCase().replace(/^(thin |sharp )/, '') + 's' : 'a method'; }
const tqKey = (t, p) => 'tq' + t.id + '_' + String(p.id).replace(/[^a-z0-9]/gi, '');
// ---------------------------------------------------------------- doing it for real: pieces are taken from the heaps, things come out
function tqMissing(b, t) { const u = tqSim(b, t, { ideal: true }).uses; return Object.keys(u).filter(k => tqHave(b, k) < u[k]); }
function tqApply(R, b, t, out, who) {
  // tinder that caught, and roots that were crushed, are used up; their carbon goes back to the air
  for (const p of out.pieces) { const k = p.src; if (!k || k.startsWith('o')) continue;
    if ((p.ember || p.flame || p.burnt) && TQ_MAT[p.mat] && TQ_MAT[p.mat].tinder) { if (k.startsWith('f:')) useFind(R, b, k.slice(2), 1); else { const c = itemC(b, k); if (useItem(b, k, 1)) R.co2[airOf(R, b.camp)] += c; } }
    if (p.mat === 'root' && p.smash) { const c = Math.min(TQ_ROOT_C, b.food.roots || 0); b.food.roots -= c; b.foodC -= c; R.co2[airOf(R, b.camp)] += c; } }
  // shaped things become the band's tools; the heap piece they came from is used up (its carbon goes into them)
  const fromSrc = {}; for (const p of out.prods) (fromSrc[p.src] = fromSrc[p.src] || []).push(p);
  const made = [];
  for (const src in fromSrc) { const ps = fromSrc[src], C = RAW[src] ? RAW[src].C : 0; if (RAW[src]) useItem(b, src, 1);
    ps.forEach((p, j) => { const key = tqKey(t, p), c = j === 0 ? C : 0, g = tqGood(p), caps = {}; for (const cap in g) if (g[cap] > 0) caps[cap] = Math.round(g[cap] * .7);
      const d = b.designs[key]; const props = { cls: TQ_MAT[p.mat].stone ? 'stone' : 'wood', mass: p.mass, len: p.len, edge: p.edge, point: p.point, caps, dur: TQ_MAT[p.mat].stone ? clamp((TQ_MAT[p.mat].tough || .5) * (.55 + .45 * Math.min(1, p.mass / .25)), .15, 1) : .45, C: c, tq: t.id };
      if (!d) b.designs[key] = { name: tqProdName(p), design: { parts: [{ src: RAW[src] ? src : 'pebble', ops: [] }], joints: [], cross: false }, props, agreed: true, made: true, bench: true, keep: 0, by: who, tq: t.id, n: 1 };
      else { const n = Math.min(8, d.n || 1); for (const cap in props.caps) d.props.caps[cap] = Math.round(((d.props.caps[cap] || 0) * n + props.caps[cap]) / (n + 1)); d.n = n + 1; props.C = d.props.C; d.props.edge = props.edge; d.props.mass = props.mass; }
      addItem(b, key, 1); made.push(key);
      // seeing a thing work is how a use is found
      const top = Math.max(0, ...Object.values(caps)); for (const [c2, v] of Object.entries(caps)) if (v >= 15 && v >= top * .7 && typeof USES !== 'undefined' && USES[c2] && !USE_VIA[c2] && !(b.uses && b.uses[c2])) { (b.uses = b.uses || {})[c2] = { who, from: key, day: R.day }; msg(R, `${who} sees that the ${tqProdName(p).toLowerCase()} could be used for ${USES[c2].name.toLowerCase()}. The band can now put such things to work.`, 'good'); } }); }
  // a find struck on stone gives away what it is
  for (const r of out.log) if (r.reveal) { const e = b.finds[r.reveal], F = FINDS[r.reveal]; if (e && !e.tests.strike) { e.tests.strike = F.tests.strike; if (F.key === 'strike' && !e.known) { e.known = true; e.who = who; msg(R, `${who} struck ${F.look.toLowerCase()} on stone. ${F.use}`, 'good'); } } }
  if (out.fire) { const first = !b.known.fireMade; b.fire.lit = true; b.fire.fuel = Math.max(b.fire.fuel || 0, 1); b.known.fireMade = 1; b.known.fireMadeBy = 'tq' + t.id; if (first) msg(R, `${who} blew on the glowing tinder and it burst into flame. Fire, made by their own hands, and they know how they did it!`, 'good'); }
  return made;
}
function tqDice(R, b) { b.tqDice = (b.tqDice || 0) + 1; return hash2(R.day, b.tqDice, 5150 + (typeof regionSeed === 'function' ? regionSeed(R) % 100000 : 0)); }
const tqDay = R => Math.floor(R.day / TICKS_PER_DAY);
function tqTriesLeft(R, b, p) { const k = (b.tqTries = b.tqTries || {})[p.id]; return k && k.day === tqDay(R) ? Math.max(0, TQ_TRIES - k.n) : TQ_TRIES; }
// the player has someone try the method; their skill shows in how close each blow lands
function tqTry(R, b, t, pid) {
  const p = b.people.find(q => q.id === pid); if (!p) return { why: 'nobody' }; if (!t.steps.length) return { why: 'empty' };
  if (!tqPlaceOk(R, b, t.place)) return { why: 'place' }; const miss = tqMissing(b, t); if (miss.length) return { why: 'miss', miss };
  if (!tqTriesLeft(R, b, p)) return { why: 'tired' };
  t.touch = tqDay(R); const k = b.tqTries[p.id] && b.tqTries[p.id].day === tqDay(R) ? b.tqTries[p.id] : (b.tqTries[p.id] = { day: tqDay(R), n: 0 }); k.n++;
  const key = 'tq:' + t.id, s = skillOf(p, key), hands = p.apt ? (p.apt.hands - 1) / 4 : .3, roof = R.cave && R.cave[b.camp];
  const out = tqSim(b, t, { skill: clamp(.15 + .6 * s + .25 * hands, .05, .97), dice: () => tqDice(R, b), wet: R.rainToday > 2 && !roof, place: t.place });
  const who = nameOf(R, p); out.made = tqApply(R, b, t, out, who);
  if (out.ok) { if (!t.who) { t.who = who; t.day = R.day; t.name = tqLabel(b, t); TQ_NAMES['tq:' + t.id] = t.name; lifeLog(R, p, `Worked out how to ${t.name}.`); } giveSkill(p, key, Math.max(s + .04 * (1 - s), t.who === who && s < .55 ? .55 : 0)); }
  else giveSkill(p, key, Math.min(.5, s + .015));
  if (out.fire) giveSkill(p, 'fire', Math.max(skillOf(p, 'fire'), skillOf(p, key)));
  t.tries = (t.tries || 0) + 1; return out;
}
// ---------------------------------------------------------------- makers repeat known methods; the fire-maker relights at dusk
function tqKnowers(b, t) { return b.people.filter(p => p.age >= 12 && skillOf(p, 'tq:' + t.id) >= .15).sort((x, y) => skillOf(y, 'tq:' + t.id) - skillOf(x, 'tq:' + t.id)); }
function tqHas(b, t) { let n = 0; for (const k in b.designs) if (b.designs[k].tq === t.id) n += b.items[k] || 0; return n; }
function tqRun(R, b, t, p) { t.touch = tqDay(R); const key = 'tq:' + t.id, s = skillOf(p, key), hands = p.apt ? (p.apt.hands - 1) / 4 : .3, roof = R.cave && R.cave[b.camp];
  const out = tqSim(b, t, { skill: clamp(.15 + .6 * s + .25 * hands, .05, .97), dice: () => tqDice(R, b), wet: R.rainToday > 2 && !roof, place: t.place });
  tqApply(R, b, t, out, nameOf(R, p)); giveSkill(p, key, Math.min(1, s + (out.ok ? .02 : .008) * (1 - s))); return out; }
function tqSurface(t) { return t.medium === 'wall' ? 'wall' : 'ground'; }
function tqFade(R, b, t) { if (tqSurface(t) === 'wall') return 0; if (t.touch == null) t.touch = tqDay(R); return clamp((tqDay(R) - t.touch - 3) / 12, 0, 1); }
function tqWallOk(R, b) { return !!(R.cave && R.cave[b.camp]) && knows(b, 'paint'); }
function tqFar(R, b, t) { return tqSurface(t) === 'wall' && t.wall != null && dist(R, b.camp, t.wall) > 3; }
// pictures last as long as their surface: scratched in the dirt they fade, and a method nobody holds in their head is gone with them;
// painted on a cave wall they stay, and people who live near the wall slowly pick the method up from it
function tqKeepStep(R, b) { const d = tqDay(R);
  b.techs = b.techs.filter(t => { if (tqSurface(t) === 'wall' || tqFade(R, b, t) < 1) return true; if (tqKnowers(b, t).length) { t.touch = d - 3; return true; } // someone draws it again from memory
    if (t.seenBy && b.people.some(p => p.name === t.seenBy)) return true; msg(R, 'Rain and feet wiped out a drawing in the dirt that nobody remembered.', 'info'); return false; });
  for (const t of b.techs) { if (tqSurface(t) !== 'wall' || t.wall == null || dist(R, b.camp, t.wall) > 3 || !t.who) continue; const key = 'tq:' + t.id;
    const ps = b.people.filter(p => p.age >= 8 && skillOf(p, key) < .3); if (!ps.length) continue; const p = ps[Math.floor(hash2(d, t.id, 31) * ps.length)];
    p.skills = p.skills || {}; p.skills[key] = Math.min(.3, (p.skills[key] || 0) + .04); } }
function techStep(R, b) {
  if (!b.techs || !b.techs.length) return; if (R.day % TICKS_PER_DAY === 5) tqKeepStep(R, b);
  if (R.day % TICKS_PER_DAY === DUSK_TICK && !b.fire.lit && b.makeFire !== false) { // fire on demand, by whoever knows a way
    for (const t of b.techs) { if (!tqSim(b, t, { ideal: true }).fire || tqMissing(b, t).length || !tqPlaceOk(R, b, t.place)) continue; const p = tqKnowers(b, t)[0]; if (!p) continue;
      const out = tqRun(R, b, t, p); msg(R, out.fire ? `The fire was out. ${nameOf(R, p)} made a new one before dark.` : `The fire was out. ${nameOf(R, p)} tried to make a new one, but it would not catch tonight.`, out.fire ? 'good' : 'info'); if (out.fire) break; } }
  if (R.day % TICKS_PER_DAY !== 2 || !b.jobs.craft) return; // makers work in the morning
  let hands = b.jobs.craft;
  for (const t of b.techs) { if (hands <= 0) break; if (!(t.keep > 0) || tqHas(b, t) >= t.keep || !tqPlaceOk(R, b, t.place)) continue;
    for (const p of tqKnowers(b, t)) { if (hands <= 0 || tqHas(b, t) >= t.keep || tqMissing(b, t).length) break; hands--; tqRun(R, b, t, p); } }
}
// ---------------------------------------------------------------- an accident at work leaves a picture in someone's head: a first draft of a method
function tqDraft(R, b, k, who) { tqInit(b); if (b.techs.some(t => t.seen === k)) return null; const fung = b.finds.fungus && b.finds.fungus.n >= 1;
  const O = { strike: [{ ref: 'flint', x: 150, y: 188, a: 0 }, { ref: 'f:pyrite', x: 96, y: 120, a: 0, mv: { dx: 50, dy: 52 } }].concat(fung ? [{ ref: 'f:fungus', x: 220, y: 194, a: 0 }] : []),
    handDrill: [{ ref: 'stick', x: 160, y: 202, a: 0 }, { ref: 'stick#2', x: 160, y: 130, a: Math.PI / 2, tn: 3, pr: { dx: 0, dy: 40 } }],
    plough: [{ ref: 'stick', x: 160, y: 202, a: 0 }, { ref: 'stick#2', x: 110, y: 160, a: -.6, pr: { dx: 10, dy: 40 }, mv: { dx: 90, dy: 0 } }] }[k];
  if (!O) return null; return newTech(b, [{ objs: O }], { seen: k, seenBy: who, draft: true }); }
