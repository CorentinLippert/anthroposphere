// ------------------------------------------------------------- pots and baskets in the player's own shape
// The player draws one side of a pot or a basket, as a potter would sketch it; turned round, that line is the thing itself.
// The drawing is one more motion of the hand in a method (st.g, k 'shape'), so everything else stays as it is: somebody has to
// do it for real, the council takes it up, and the people then make exactly that shape. There is no list of pots to choose from:
// the name, what it holds, how well it keeps food, how easily one eats from it and whether it survives the fire all follow
// from the line, the stuff and how much of it goes in.
// prof: the line from the foot to the rim, [radius, height] in cm. ink: what is painted, scratched or woven in, [{ c, n, pts }],
// with pts [how far round 0..1, how far up the line 0..1] and n the number of times it comes back round the pot.
const VS = { r: 18, h: 36, n: 20, px: 2.2, gap: .25, clay: 12, weave: 16, dens: 1.8, tight: .25, thin: .45, thick: 1.5, inks: 24, pts: 40 }; // largest radius and height (cm), points in a line, bench px per cm, most lumps or strands, g/cm3 of clay, g/cm2 of a close weave, walls that crack (cm)
const VS_INK = { cut: 1, 'f:ochre': 1, charcoal: 1 }; // scratched in, painted red, painted black
// what can be woven into a wall: strands and strips, not cord or sinew
const vsWeaves = p => { const M = TQ_MAT[p.mat] || {}; return !!(M.weave || M.plant || p.mat === 'grass' || p.mat === 'bark') && !p.vs && !p.powder; };
const vsStuff = k => k === 'clay' ? 'clay' : vsWeaves({ mat: tqMatOf(k) }) ? 'weave' : null;
const vsMax = m => m === 'clay' ? VS.clay : VS.weave;
// a line as the hand drew it ([[x from the middle, height]] in cm, either side, either way) made into one that can be built up from the ground
function vsLine(raw) {
  let L = raw.filter((q, i) => !i || Math.hypot(q[0] - raw[i - 1][0], q[1] - raw[i - 1][1]) > .15); if (L.length < 3) return null;
  // drawn right round, both sides at once: the longer side counts
  const runs = []; for (const q of L) { const s = q[0] < -.4 ? -1 : q[0] > .4 ? 1 : 0, r = runs[runs.length - 1]; if (r && (!s || !r.s || r.s === s)) { r.p.push(q); r.s = r.s || s; } else runs.push({ s, p: [q] }); }
  const len = p => { let l = 0; for (let i = 1; i < p.length; i++) l += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return l; }; L = runs.sort((a, b) => len(b.p) - len(a.p))[0].p.map(([x, h]) => [Math.abs(x), h]); if (L.length < 3) return null;
  if (L[0][1] > L[L.length - 1][1]) L.reverse(); const h0 = Math.min(...L.map(q => q[1])); let top = 0; L = L.map(([x, h]) => [clamp(x, .5, VS.r), top = clamp(h - h0, top, VS.h)]); // walls are built upwards, never down again
  const R = vsEven(L); if (R[R.length - 1][1] < 1.5 || Math.max(...R.map(q => q[0])) < 2) return null; return R; }
// evenly spaced points along the line, smoothed a little: hands leave no corners
function vsEven(L) { const d = [0]; for (let i = 1; i < L.length; i++) d.push(d[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])); const T = d[d.length - 1] || 1, at = s => { let i = 1; while (i < L.length - 1 && d[i] < s) i++; const k = clamp((s - d[i - 1]) / ((d[i] - d[i - 1]) || 1), 0, 1); return [0, 1].map(c => L[i - 1][c] + (L[i][c] - L[i - 1][c]) * k); };
  let P = Array.from({ length: VS.n }, (_, i) => at(T * i / (VS.n - 1))); for (let k = 0; k < 2; k++) P = P.map((q, i) => i && i < P.length - 1 ? [0, 1].map(c => q[c] * .5 + (P[i - 1][c] + P[i + 1][c]) * .25) : q);
  let top = 0; return P.map(([r, h]) => [+clamp(r, .5, VS.r).toFixed(1), top = Math.max(top, +h.toFixed(1))]); }
// what the line amounts to: how much wall, how much it holds, how open it is; and with so much stuff (kg), how thick or how close the wall is
function vsFacts(v, kg) {
  const P = v.prof, foot = P[0][0]; let area = Math.PI * foot * foot, vol = 0; for (let i = 1; i < P.length; i++) { const [a, h] = P[i - 1], [c, k] = P[i]; area += Math.PI * (a + c) * Math.hypot(c - a, k - h); vol += Math.PI * (a * a + a * c + c * c) / 3 * (k - h); }
  let iw = 0; P.forEach((q, i) => { if (q[0] > P[iw][0]) iw = i; }); const wide = P[iw][0], mouth = Math.min(...P.slice(iw).map(q => q[0])), tall = P[P.length - 1][1], g = (kg || 0) * 1000;
  const wall = v.m === 'clay' ? g / VS.dens / area : .5, tight = v.m === 'clay' ? 1 : clamp(g / area / VS.tight, 0, 1), inner = Math.pow(clamp(1 - wall / wide, .1, 1), 2);
  return { area, L: vol * inner / 1000, wide, mouth, tall, foot, open: mouth / wide, wall, tight }; }
// too little clay cannot be built up at all, and a few strands do not close
const vsHolds = (v, F, n) => v.m === 'clay' ? F.wall >= .2 : n >= 3 && F.tight >= .25;
// in the fire: thin walls crack, thick ones burst unless they were dried first
const vsCracks = (p, F) => F.wall * (.75 + .25 * (p.q || 1)) < VS.thin || (F.wall > VS.thick && !p.dried);
const vsFull = L => L / (L + 1.2); // how much of its use its size gives
function vsGood(p) {
  const F = vsFacts(p.vs, p.mass), clay = p.vs.m === 'clay', M = TQ_MAT[tqMatOf(p.vs.src)] || {}, q = p.q || .5, z = vsFull(F.L);
  const sound = clay ? (p.fired ? 1 : .3) * (.55 + .45 * q) * clamp(F.wall / .6, .5, 1) : F.tight * (.55 + .25 * (M.tough || .3) + .25 * (M.weave || 0)) * (.55 + .45 * q);
  const shut = clamp((1.2 - F.open) / .8, 0, 1), close = clay ? p.fired ? 1 : .35 : .35 * F.tight; // a narrow mouth keeps air and mice out, if the wall does too
  const shallow = clamp(1.6 - .8 * F.tall / F.mouth, 0, 1) * clamp((F.open - .7) / .2, 0, 1), one = F.L < .15 ? .4 : F.L > 5 ? .4 : 1; // low and open: hands and spoons reach the bottom
  return { contain: Math.round(100 * z * sound), keep: Math.round(100 * z * shut * close * (.6 + .4 * q)), serve: Math.round(100 * shallow * one * (clay ? p.fired ? 1 : .3 : .45 * F.tight) * (.6 + .4 * q)) }; }
// in plain words, from the shape alone
function vsName(p) { const F = vsFacts(p.vs, p.mass), low = F.tall / F.wide;
  if (p.vs.m === 'clay') { const w = low < .45 && F.open > .8 ? 'plate' : F.open > .8 && low < 1.5 ? 'bowl' : F.open < .5 ? 'narrow-necked jar' : F.open < .8 ? 'jar' : low > 3 ? 'tall pot' : 'pot'; return p.fired ? 'Fired ' + w : w === 'pot' ? 'Clay pot' : 'Unfired ' + w; }
  return low < .45 && F.open > .8 ? 'Woven tray' : F.open > .8 && low < 1.5 ? 'Woven bowl' : F.open < .65 ? 'Narrow basket' : low > 3 ? 'Tall basket' : 'Basket'; }
// the outline on the bench, round the middle of the thing (px; +y is down)
function vsShape(v) { const s = VS.px, H = v.prof[v.prof.length - 1][1], P = v.prof.filter((_, i) => i % 2 === 0 || i === v.prof.length - 1); return P.map(([r, h]) => [r * s, (H / 2 - h) * s]).concat(P.slice().reverse().map(([r, h]) => [-r * s, (H / 2 - h) * s])); }
// the motion as it lies in a picture: the outline where the thing will stand
function vsGesture(v, x, y) { return { k: 'shape', m: v.m, src: v.src, fin: v.fin || 0, prof: v.prof, ink: v.ink || [], x, y, pts: vsShape(v).map(q => [Math.round(q[0] + x), Math.round(q[1] + y)]) }; }
// done on the bench: every lump or strand in the picture goes into it. Returns what came out, or null when there is not enough
function vsMake(gs, live, steady) {
  const clay = gs.m === 'clay', used = live.filter(C => !C.fixed && (clay ? C.p.mat === 'clay' && C.p.shape === 'whole' && !C.p.fired && !C.p.dried : vsWeaves(C.p))), kg = used.reduce((a, C) => a + C.p.mass, 0), v = { m: gs.m, src: used.length ? tqBase(used[0].p.src || gs.src) : gs.src, fin: gs.fin || 0, prof: gs.prof, ink: [] };
  if (!used.length || !vsHolds(v, vsFacts(v, kg), used.length)) return null;
  const paint = []; for (const k of gs.ink || []) { if (k.c === 'cut') { if (clay) v.ink.push(k); continue; } const C = live.find(C => C.p.src === k.c && !used.includes(C)); if (!C) continue; if (!paint.includes(C)) paint.push(C); v.ink.push(k); } // colour has to lie there too
  return { used: used.concat(paint), p: { src: clay ? 'clay' : 'basket', mat: clay ? 'clay' : 'basket', shape: clay ? 'pot' : 'whole', vs: v, refs: [].concat(...used.concat(paint).map(C => tqRefs(C.p))), mass: +kg.toFixed(3), n: used.length, q: clamp(steady, .1, 1), wet: used.reduce((a, C) => a + (C.p.wet || 0), 0) / used.length, scars: [] } }; }
// ---------------------------------------------------------------- what they change in the life of the band
const vsOwned = (b, cap) => Object.keys(b.designs).filter(k => (b.items[k] || 0) >= 1 && ((b.designs[k].props || {}).caps || {})[cap] > 0).map(k => ({ n: Math.floor(b.items[k]), v: b.designs[k].props.caps[cap], L: b.designs[k].props.litres || 1 }));
// how much of the food lies well closed away, 0..1: it takes room for all of it (a portion fills about a litre)
function vsKept(b) { const all = foodPortions(b); if (all < .1) return 0; return Math.min(1, vsOwned(b, 'keep').filter(o => o.v >= 15).reduce((a, o) => a + o.n * o.L * Math.min(1, o.v / 70), 0) / all); }
// how many eat from a bowl of their own or a shared one (three to a bowl): less is spilt
function vsServed(b) { return Math.min(1, vsOwned(b, 'serve').reduce((a, o) => a + 3 * o.n * Math.min(1, o.v / 70), 0) / Math.max(1, b.people.length)); }
// read back from a saved method: every field checked, or null
function vsCheck(q) { const num = (v, lo, hi) => typeof v === 'number' && isFinite(v) && v >= lo && v <= hi; if (!q || !['clay', 'weave'].includes(q.m) || typeof q.src !== 'string' || !TQ_HEAPS.includes(q.src) || vsStuff(q.src) !== q.m || !Array.isArray(q.prof) || q.prof.length !== VS.n || !num(q.x, 0, TQ_PW) || !num(q.y, -20, TQ_PH)) return null;
  let top = 0; const prof = []; for (const p of q.prof) { if (!Array.isArray(p) || !num(p[0], .5, VS.r) || !num(p[1], top, VS.h)) return null; top = p[1]; prof.push([p[0], p[1]]); } if (top < 1.5) return null;
  const ink = []; for (const k of Array.isArray(q.ink) ? q.ink.slice(0, VS.inks) : []) { if (!k || !Object.prototype.hasOwnProperty.call(VS_INK, k.c) || !num(k.n, 1, 12) || !Array.isArray(k.pts) || !k.pts.length || k.pts.length > VS.pts || !k.pts.every(p => Array.isArray(p) && num(p[0], -20, 20) && num(p[1], 0, 1))) return null; ink.push({ c: k.c, n: Math.round(k.n), pts: k.pts.map(p => [p[0], p[1]]) }); }
  return vsGesture({ m: q.m, src: q.src, fin: q.fin === 1 ? 1 : 0, prof, ink }, q.x, q.y); }
