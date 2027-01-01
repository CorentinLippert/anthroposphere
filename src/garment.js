// ------------------------------------------------------------- clothes in the player's own cut
// The player cuts pieces out of hides and woven mats, on a body, and sews them together with an eyed needle. Like a pot of
// their own (vessel.js) it is one more motion of the hand in a method (st.g, k 'garment'): somebody has to do it for real, the
// council takes it up, and the people then make and wear exactly that. There is no list of clothes: how warm they are, how long
// they last, what they are called and what can be worn over what all follow from the pieces, the stuff and the stitches.
// Everything is measured on somebody who stands with the arms held out, seen from the front, in cm: [across from the middle, height].
// pcs: pieces in the order they are laid on, { k: the stuff, l: how it looks, s: 0 front and back, 1 front, 2 back, m: the same on
// both sides of the body, cut: 1 for a hole, pts }. ink: painted lines { c, s, m, pts }. st: stitches, 1 wide apart to 3 close.
const GM = { w: 160, h: 150, pcs: 12, pts: 40, inks: 24, inkPts: 40, sheet: 9000, thread: 560, sheets: 8, sinews: 8 }; // the field drawn on (cm), most of everything, cm2 in one hide, cm of seam from one sinew
const GM_BODY = { hip: [0, 88], neck: [0, 138], sh: [19, 137], el: [37.6, 114.8], wr: [54.3, 94.9], leg: [9, 88], knee: [9, 48], ank: [9, 8], toe: [9, 0] }; // the same numbers as REST in tools/bake-walkers/bake.js
const GM_ZONE = { T: .42, A: .16, U: .22, L: .12, F: .08 }; // how much of its warmth a body loses there: trunk, arms, thighs, shins, feet
const GM_LOOK = { fur: { warm: .85, tough: .5 }, skin: { warm: .72, tough: .6 }, smoke: { warm: .74, tough: .85 }, mat: { warm: .45, tough: .3 } }; // a raw hide with its fur, a scraped one, a smoked one, woven stuff
// spots spread over the body, each with its zone
const GM_SPOTS = (() => { const B = GM_BODY, out = [], along = (z, a, b, w0, w1, n) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); for (let i = 0; i < n; i++) { const t = (i + .5) / n; for (const o of [-.7, 0, .7]) { const w = (w0 + (w1 - w0) * t) * o; out.push([z, a[0] + dx * t - dy / l * w, a[1] + dy * t + dx / l * w]); } } };
  for (let y = 91; y < 138; y += 6) for (const x of [-14, -7, 0, 7, 14]) out.push(['T', x, y]); for (const s of [1, -1]) { const m = q => [q[0] * s, q[1]]; along('A', m(B.sh), m(B.el), 6, 6, 4); along('A', m(B.el), m(B.wr), 5, 4, 4); along('U', m(B.leg), m(B.knee), 9, 8, 6); along('L', m(B.knee), m(B.ank), 7, 5, 6); out.push(['F', 9 * s, 5], ['F', 9 * s, 2]); } return out; })();
const gmIn = (c, x, y) => tqInside([x, y], c.pts) || (c.m && tqInside([-x, y], c.pts));
// the pieces that cover a spot, the lowest first
function gmAt(v, side, x, y) { let L = []; for (const c of v.pcs) { if (c.s && c.s !== side || !gmIn(c, x, y)) continue; if (c.cut) L = []; else L.push(c); } return L; }
const gmLook = p => p.mat === 'mat' ? 'mat' : p.mat !== 'hide' ? null : (p.smoked || 0) > .3 ? 'smoke' : p.id === 'raw' || p.raw ? 'fur' : 'skin';
// how a sheet on the shelf looks: k is a heap or something made
function gmStuff(b, k) { if (k === 'hide') return 'fur'; const p = tqMadePiece(b, k); return p && (p.mat === 'hide' || p.mat === 'mat') && !p.kind ? gmLook(p) : null; }
// feathers sewn on along a line, side by side: how many it takes
const GM_PLUMES = 24, gmPlumeN = k => Math.max(1, Math.round(k.pts.reduce((a, q, i) => a + (i ? Math.hypot(q[0] - k.pts[i - 1][0], q[1] - k.pts[i - 1][1]) : 0), 0) / 9)) * (k.m ? 2 : 1) * (k.s ? 1 : 2);
const gmPlumeL = v => (v.ink || []).filter(k => k.c === 'feather');
function gmFacts(v) { const PL = gmPlumeL(v), key = JSON.stringify([v.pcs, v.st, v.bag, v.sl, PL]), was = GM_FACTS.get(key); if (was) return was; if (GM_FACTS.size > 200) GM_FACTS.clear();
  // how much goes into it: every piece is cut whole, also where another lies over it
  const area = {}; let seam = 0; for (const c of v.pcs) { const xs = c.pts.map(q => q[0]), ys = c.pts.map(q => q[1]), sides = c.s ? 1 : 2; let n = 0, per = 0; const x0 = c.m ? -Math.max(...xs.map(Math.abs)) : Math.min(...xs), x1 = c.m ? -x0 : Math.max(...xs); for (let y = Math.min(...ys) + 1.5; y < Math.max(...ys); y += 3) for (let x = x0 + 1.5; x < x1; x += 3) if (gmIn(c, x, y)) n++;
    c.pts.forEach((q, i) => { const w = c.pts[(i + 1) % c.pts.length]; if (!c.m || Math.abs(q[0]) > 1 || Math.abs(w[0]) > 1) per += Math.hypot(w[0] - q[0], w[1] - q[1]); }); if (!c.cut) { area[c.k] = (area[c.k] || 0) + n * 9 * sides * 1.1; seam += per * (c.m ? 2 : 1); } }
  for (const l of v.sl || []) { area[l.k] = (area[l.k] || 0) + gbLen(l) * GB.wide * 1.2 * (l.m ? 2 : 1); seam += 30 * (l.m ? 2 : 1); }
  const need = {}; for (const k in area) need[k] = Math.max(1, Math.ceil(area[k] / GM.sheet)); const thread = Math.max(1, Math.ceil(seam * [.6, 1, 1.5][v.st - 1] / GM.thread));
  const plumes = PL.reduce((a, k) => a + gmPlumeN(k), 0), downy = (s, x, y) => PL.some(k => (!k.s || k.s === s) && k.pts.some(q => (Math.abs(q[0] - x) < 8 || k.m && Math.abs(q[0] + x) < 8) && y < q[1] + 4 && y > q[1] - 16)); // they hang down from the line and keep the wind off
  if (v.bag) { const F = Object.assign({ plumes, need, thread, sheets: Object.values(need).reduce((a, n) => a + n, 0), seam, warm: 0, zones: '' }, gbFacts(v)); GM_FACTS.set(key, F); return F; }
  const Z = {}; for (const z in GM_ZONE) Z[z] = { n: 0, on: 0, warm: 0 }; let tough = 0, tn = 0; for (const [z, x, y] of GM_SPOTS) for (const s of [1, 2]) { const L = gmAt(v, s, x, y), q = Z[z]; q.n++; if (!L.length) continue; q.on++; q.warm += 1 - L.reduce((a, c) => a * (1 - GM_LOOK[c.l].warm), downy(s, x, y) ? .75 : 1); tough += Math.max(...L.map(c => GM_LOOK[c.l].tough)); tn++; } // two layers hold more air than one
  let warm = 0; const zones = []; for (const z in GM_ZONE) { warm += GM_ZONE[z] * Z[z].warm / Z[z].n; if (Z[z].on / Z[z].n > .4) zones.push(z); }
  const back = [92, 104, 116, 128], fr = back.filter(y => gmAt(v, 1, 5, y).length || gmAt(v, 1, -5, y).length).length, bk = back.filter(y => gmAt(v, 2, 5, y).length || gmAt(v, 2, -5, y).length).length;
  const F = { plumes, need, thread, sheets: Object.values(need).reduce((a, n) => a + n, 0), seam, warm, zones: zones.join(''), some: tn > 0, tough: tn ? tough / tn : 0, robe: [1, 2].some(s => gmAt(v, s, 0, 56).length > 0), cape: bk >= 3 && fr <= 1 }; GM_FACTS.set(key, F); return F; }
const GM_FACTS = new Map();
const gmFits = F => F.some && F.sheets <= GM.sheets && F.thread <= GM.sinews && F.plumes <= GM_PLUMES;
const gmGood = p => p.gm.bag ? gbGood(p) : ({ wear: Math.round(100 * clamp(gmFacts(p.gm).warm * [.8, .92, 1][p.gm.st - 1] * (.72 + .28 * (p.q || .5)) / .78, 0, 1)) }); // through wide stitches the wind comes in
const gmLasts = (v, q) => clamp(.08 + .14 * v.st + .22 * q + .35 * gmFacts(v).tough, .1, 1);
// in plain words, from what it covers
function gmName(p) { if (p.gm.bag) return ['Sewn bag', 'Shoulder bag', 'Backpack'][gmFacts(p.gm).straps]; const F = gmFacts(p.gm), has = z => F.zones.includes(z), T = has('T'), legs = has('U') || has('L');
  if (T && has('L') && !F.robe) return has('A') ? 'Full suit' : 'Sleeveless suit'; if (F.cape && !has('A')) return 'Cape'; if (T && has('L')) return 'Long robe'; if (T) return has('A') ? 'Sleeved tunic' : has('U') ? 'Long tunic' : 'Tunic';
  if (legs) return F.robe && has('U') ? 'Skirt' : has('U') ? 'Trousers' : 'Leggings'; if (has('F')) return 'Boots'; if (has('A')) return 'Sleeves'; return 'Small clothes'; }
// two hides or mats closed front and back, as they come out of a plain seam on the bench: no sleeves, no legs
const gmPlain = (k, l) => ({ st: 2, ink: [], pcs: [{ k, l, s: 0, m: 1, pts: [[0, 131], [7, 137], [14, 141], [21, 137], [20, 122], [18, 104], [22, 74], [25, 52], [12, 49], [0, 48]] }] });
// clothes sewn before there was a sewing window have no cut yet: they get the plain one
function gmOld(b) { const seen = new Set(), walk = o => { if (!o || typeof o !== 'object' || seen.has(o)) return; seen.add(o); if (o.kind === 'clothes' && !o.gm) { const m = o.over === 'mat'; o.gm = gmPlain(m ? 'mat' : 'hide', m ? 'mat' : (o.smoked || 0) > .3 ? 'smoke' : 'skin'); } for (const k in o) walk(o[k]); }; walk(b.techs); walk(b.designs);
  for (const k in b.designs) { const d = b.designs[k]; if (d.piece && d.piece.gm && d.props && !d.props.zones) d.props.zones = gmFacts(d.piece.gm).zones || 'T'; } }
// ---- a line as the hand drew it round a piece ([[x, y]] in cm), made into an outline that can be cut; both: the same on the other side
function gmLine(raw, both) { let L = raw.filter((q, i) => !i || Math.hypot(q[0] - raw[i - 1][0], q[1] - raw[i - 1][1]) > .8); if (L.length < 4) return null; const near = both && Math.min(...L.map(q => Math.abs(q[0]))) < 4; if (near) { const s = L.reduce((a, q) => a + q[0], 0) < 0 ? -1 : 1; L = L.map(q => [q[0] * s < 1.6 ? 0 : q[0], q[1]]); } // halves that meet in the middle become one
  const P = L.concat([L[0]]), d = [0]; for (let i = 1; i < P.length; i++) d.push(d[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const T = d[d.length - 1], n = Math.round(clamp(T / 6, 8, GM.pts)); let i = 1; const out = []; for (let k = 0; k < n; k++) { const s = T * k / n; while (d[i] < s) i++; const u = (s - d[i - 1]) / ((d[i] - d[i - 1]) || 1); out.push([0, 1].map(c => P[i - 1][c] + (P[i][c] - P[i - 1][c]) * u)); }
  const S = out.map((q, i) => [0, 1].map(c => (c === 0 && q[0] === 0 && near) ? 0 : q[c] * .6 + (out[(i + 1) % n][c] + out[(i + n - 1) % n][c]) * .2)).map(q => [+clamp(q[0], -79, 79).toFixed(1), +clamp(q[1], 0, GM.h).toFixed(1)]); let a = 0; S.forEach((q, i) => { const w = S[(i + 1) % n]; a += q[0] * w[1] - w[0] * q[1]; }); return Math.abs(a) / 2 < 25 ? null : S; }
// ---- on the bench
const GM_PX = .74; // bench px per cm
const gmBox = v => { let x = 5, y0 = GM.h, y1 = 0; for (const c of v.pcs) if (!c.cut) for (const q of c.pts) { x = Math.max(x, Math.abs(q[0])); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); } for (const l of v.sl || []) for (const q of l.pts) { x = Math.max(x, Math.abs(q[0]) + 3); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1] + 3); } return { x, y0, y1 }; };
function gmShape(v) { const B = gmBox(v), m = (B.y0 + B.y1) / 2, R = []; for (let i = 0; i <= 8; i++) { const y = B.y1 - 1 - (B.y1 - B.y0 - 2) * i / 8; let x = B.x; while (x > 3 && ![1, 2].some(s => gmAt(v, s, x, y).length || gmAt(v, s, -x, y).length)) x -= 2; R.push([x * GM_PX, (m - y) * GM_PX]); } return R.concat(R.slice().reverse().map(([x, y]) => [-x, y])); } // the outline, row by row
const gmGesture = (v, x, y) => Object.assign(v.bag ? { bag: 1, sl: v.sl || [] } : {}, { k: 'garment', pcs: v.pcs, ink: v.ink || [], st: v.st, x, y, pts: gmShape(v).map(q => [Math.round(q[0] + x), Math.round(q[1] + y)]) });
// read back from a saved method: every field checked, or null
function gmCheck(q) { const num = (v, lo, hi) => typeof v === 'number' && isFinite(v) && v >= lo && v <= hi, has = (o, k) => Object.prototype.hasOwnProperty.call(o, k), line = (L, lo, hi) => Array.isArray(L) && L.length >= lo && L.length <= hi && L.every(p => Array.isArray(p) && num(p[0], -90, 90) && num(p[1], -10, GM.h + 10)) ? L.map(p => [p[0], p[1]]) : null, stuff = k => typeof k === 'string' && (k === 'hide' || MF_MADE.test(k));
  if (!q || !Array.isArray(q.pcs) || !q.pcs.length || q.pcs.length > GM.pcs || ![1, 2, 3].includes(q.st) || !num(q.x, -50, TQ_PW + 50) || !num(q.y, -150, TQ_PH + 50)) return null; const pcs = [], ink = [], sl = [];
  for (const c of q.pcs) { const pts = c && line(c.pts, 3, GM.pts); if (!pts || ![0, 1, 2].includes(c.s || 0) || !c.cut && (!stuff(c.k) || !has(GM_LOOK, c.l))) return null; pcs.push(Object.assign(c.cut ? { cut: 1 } : { k: c.k, l: c.l }, { s: c.s || 0, m: c.m ? 1 : 0, pts })); }
  for (const c of Array.isArray(q.ink) ? q.ink.slice(0, GM.inks) : []) { const pts = c && line(c.pts, 1, GM.inkPts); if (!pts || !['f:ochre', 'charcoal', 'feather'].includes(c.c) || ![0, 1, 2].includes(c.s || 0)) return null; ink.push({ c: c.c, s: c.s || 0, m: c.m ? 1 : 0, pts }); }
  for (const c of q.bag && Array.isArray(q.sl) ? q.sl.slice(0, GB.sl) : []) { const pts = c && line(c.pts, 2, 200); if (!pts || !stuff(c.k) || !has(GM_LOOK, c.l)) return null; sl.push({ k: c.k, l: c.l, m: c.m ? 1 : 0, pts }); }
  return pcs.some(c => !c.cut) ? gmGesture(Object.assign(q.bag ? { bag: 1, sl } : {}, { pcs, ink, st: q.st }), q.x, q.y) : null; }
// done on the bench: enough of every stuff, enough thread, and a needle with an eye. Returns what came out, or null
function gmMake(gs, live, steady) {
  const F = gmFacts(gs), M = C => TQ_MAT[C.p.mat] || {}, eye = live.find(C => C.p.shape === 'splinter' && C.p.holes > 0 && C.p.point >= .4), thread = live.filter(C => M(C).fibre && M(C).soft && !M(C).sheet).slice(0, F.thread); if (!eye || !gmFits(F) || thread.length < F.thread) return null;
  const used = [], look = {}; for (const k in F.need) { const L = live.filter(C => M(C).sheet && !used.includes(C) && tqBase(C.o.ref) === k).slice(0, F.need[k]); if (L.length < F.need[k]) return null; used.push(...L); look[k] = gmLook(Object.assign({}, L[0].p, { raw: k === 'hide' && !(L[0].p.sewn > 1) })) || 'skin'; }
  const paint = [], ink = []; for (const k of gs.ink || []) { if (k.c === 'feather') { const L = live.filter(C => C.p.mat === 'feather' && !paint.includes(C)).slice(0, gmPlumeN(k)); if (L.length < gmPlumeN(k)) continue; paint.push(...L); ink.push(k); continue; } const C = live.find(C => C.p.src === k.c); if (!C) continue; if (!paint.includes(C)) paint.push(C); ink.push(k); }
  const all = used.concat(thread, paint), bs = thread.reduce((a, C) => a + (C.p.mat === 'cord' ? .5 + .5 * (C.p.strength || .4) : clamp(tqFibre(C.p) * (M(C).tough || .5) * 1.3, .1, 1)), 0) / thread.length, q = clamp(steady * (.4 + .6 * bs) * 1.15, .1, 1), v = { pcs: gs.pcs.map(c => c.cut ? c : Object.assign({}, c, { l: look[c.k] })), ink, st: gs.st }; if (gs.bag) { v.bag = 1; v.sl = (gs.sl || []).map(c => Object.assign({}, c, { l: look[c.k] })); }
  return { used: all, p: { src: 'tool', mat: 'tool', kind: v.bag ? 'bag' : 'clothes', gm: v, over: used.some(C => C.p.mat === 'hide') ? 'hide' : 'mat', q, bind: gmLasts(v, q), binder: thread[0].p.mat, refs: [].concat(...all.map(C => tqRefs(C.p))), mass: +used.reduce((a, C) => a + C.p.mass, 0).toFixed(3), n: used.length, shape: 'whole', scars: [] } }; }
// ---------------------------------------------------------------- a bag instead of clothes
// Two sheets sewn round their edge hold something, and straps bring it onto the back. bag: 1, and sl: straps { k, l, m, pts }, open
// lines from the bag over a shoulder and back to it. A strap that does not reach both times hangs loose and carries nothing.
const GB = { wide: 5, reach: 10, long: 45, over: 124, kg: [14, 22, 28], sl: 4 }; // strap: cm wide, how near the bag its ends must come, how long and how high at least; kg one person takes with none, one, two straps
const gbLen = l => l.pts.reduce((a, q, i) => a + (i ? Math.hypot(q[0] - l.pts[i - 1][0], q[1] - l.pts[i - 1][1]) : 0), 0);
const gbNear = (v, q) => { for (let r = 0; r <= GB.reach; r += 5) for (let a = 0; a < 8; a++) if (gmAt(v, 2, q[0] + Math.cos(a * .785) * r, q[1] + Math.sin(a * .785) * r).length) return true; return false; };
const gbHolds = (v, l) => gbLen(l) >= GB.long && Math.max(...l.pts.map(q => q[1])) >= GB.over && gbNear(v, l.pts[0]) && gbNear(v, l.pts[l.pts.length - 1]);
function gbFacts(v) { let y0 = null, y1 = 0, area = 0, tough = 0, tn = 0; for (let y = 1; y < GM.h; y += 2) { let n = 0; for (let x = -79; x < 80; x += 2) { const a = gmAt(v, 1, x, y), c = gmAt(v, 2, x, y); if (a.length && c.length) { n++; tough += Math.max(...a.concat(c).map(q => GM_LOOK[q.l].tough)); tn++; } } if (!n) { if (y0 != null) break; continue; }
    if (v.pcs.some(c => c.cut && [...Array(80)].some((_, i) => gmIn(c, i * 2 - 79, y) && [1, 2].some(s => (!c.s || c.s === s) && v.pcs.some(d => !d.cut && (!d.s || d.s === s) && gmIn(d, i * 2 - 79, y)) && !gmAt(v, s, i * 2 - 79, y).length)))) { if (y0 == null) y0 = y; break; } // through a hole everything above it falls out
    if (y0 == null) y0 = y; y1 = y; area += n * 4; }
  const h = y1 - (y0 || 0), w = h > 0 ? area / h : 0, a = Math.min(w, h), t = Math.max(w, h), L = a > 6 ? Math.max(0, a * a * a * (t / (Math.PI * a) - .142 * (1 - Math.pow(10, -t / a)))) / 1000 : 0; // two flat sheets closed at the edge, filled until they are round
  const ok = (v.sl || []).filter(l => gbHolds(v, l)); return { L: +L.toFixed(1), straps: Math.min(2, ok.reduce((n, l) => n + (l.m ? 2 : 1), 0)), some: L >= 1, tough: tn ? tough / tn : 0, y0: y0 || 0, y1, w }; }
const gbKg = (l, straps) => Math.min(GB.kg[straps || 0], LOAD.hands + l * BK.litre);
const gbGood = p => { const F = gmFacts(p.gm); return { contain: Math.round(100 * F.L / (F.L + 6) * [.8, .95, 1][p.gm.st - 1] * (.6 + .4 * (p.q || .5)) * [.7, .9, 1][F.straps]) }; }; // small things slip out between wide stitches
// ---------------------------------------------------------------- who wears what
// the needles there are: a bench method that ends in one, or one that lies at camp
const gmNeedle = b => Object.keys((b && b.designs) || {}).find(k => { const p = b.designs[k].piece; return p && p.shape === 'splinter' && p.holes > 0 && p.point >= .4; }) || null;
const gmClash = (a, b) => [...(a || 'T')].some(z => (b || 'T').includes(z));
// everybody takes the warmest thing left, and then whatever still goes with it: a tunic, trousers and boots make one outfit
function gmOutfits(b) { const L = Object.keys(b.designs).filter(k => b.designs[k].props.wear && (b.items[k] || 0) >= 1).map(k => ({ k, n: Math.floor(b.items[k]), w: b.designs[k].props.wear, z: b.designs[k].props.zones })).sort((x, y) => y.w - x.w), out = b.people.map(() => ({ keys: [], warm: 0, zones: '' })); if (!L.length) return out;
  for (const o of L) for (const p of out) { if (o.n < 1) break; if (p.zones && gmClash(p.zones, o.z)) continue; p.keys.push(o.k); p.warm = Math.min(1, p.warm + o.w); p.zones += o.z || 'T'; o.n--; } return out.sort((x, y) => y.warm - x.warm); }
