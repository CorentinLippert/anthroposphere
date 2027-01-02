// Shelters, designed on the workbench from real parts and judged by simple physics.
// A design is a list of parts laid out on the ground (metres, x east, y south, z up):
//   pole/log {x,y,tx,ty}: base and where the top leans to; its length sets how high the top is. With ap [x,y,z] it reaches just that point (cut: sawn off there)
//   hoop {x,y,x2,y2}: a sapling bent over and planted at both ends. With lean it lies in a side of the building, as a doorway (shLean in areas.js):
//     how far it leans over for every metre up, to the left of the way from its first end to its second (0: upright)
//   ridge {a:[x,y,z], b:[x,y,z], m}: a pole or log from one support to another, or to the ground: a beam, a rafter, an upper post
//   tie {x,y,z}: lashing where tops meet
// Covers are laid on the faces the frame makes, in layers: d.cov[faceKey] = ['hide', 'grass', ...].
// The judge says whether it stands, keeps rain out, how many sleep in it, how warm it is and what the west wind does.
const SH_LEN = { pole: 2.4, log: 3.4 };
const SH_COVER = { // need: layers to keep rain out on a steep face; ins: warmth per layer; area: m² one item covers; dur: how long it lasts
  hide: { need: 1, ins: .8, area: 1.4, dur: .8 }, bark: { need: 2, ins: .5, area: .6, dur: .55 }, grass: { need: 3, ins: .6, area: .9, dur: .3 },
  reed: { need: 3, ins: .55, area: 1, dur: .35 }, stick: { need: 3, ins: .3, area: .8, dur: .2 }, pole: { need: 4, ins: .3, area: .7, dur: .9 } }; // poles laid side by side: a floor that carries people (perch.js)
const SH_WORK = { pole: .3, log: .7, hoop: .4, ridge: .3, tie: .25 }; // person-days per part; covers .2 per item
const SH_WEST = [-1, 0]; // the wind mostly blows from the west (see the water cycle in sim.js)
function shDesigns(b) { return b.shDesigns || (b.shDesigns = []); }
function shNew(b, who, day) { const d = { id: (b.shN = (b.shN || 0) + 1), parts: [], cov: {}, nid: 0, areas: 1, who: who || null, made: day || 0 }; shDesigns(b).push(d); return d; }
function shTop(p) { // where a pole's top rests: the point it was leaned against (p.ap), or as high as its length allows where the player aimed it
  if (p.k === 'ridge') return null; const L = SH_LEN[p.k] || 2.4;
  if (p.ap) { const r = shD3([p.x, p.y, 0], p.ap); return r <= L + .05 ? p.ap.slice() : [p.x + (p.ap[0] - p.x) * L / r, p.y + (p.ap[1] - p.y) * L / r, 0]; }
  const h = Math.hypot(p.tx - p.x, p.ty - p.y);
  if (h >= L) { const f = L / h; return [p.x + (p.tx - p.x) * f, p.y + (p.ty - p.y) * f, 0]; }
  return [p.tx, p.ty, Math.sqrt(L * L - h * h)];
}
function shTip(p) { if (p.cut) return shTop(p); const t = shTop(p), r = shD3([p.x, p.y, 0], t) || 1, L = SH_LEN[p.k] || 2.4; return t[2] < .05 ? t : [p.x + (t[0] - p.x) * L / r, p.y + (t[1] - p.y) * L / r, t[2] * L / r]; } // poles stick out past where they meet
function shHoopH(p) { const s = Math.hypot(p.x2 - p.x, p.y2 - p.y); return Math.min(s * .55, 1.5); }
function shHoopPt(p, f) { const h = shHoopH(p) * Math.sin(Math.PI * f), x = p.x2 - p.x, y = p.y2 - p.y, l = p.lean ? Math.hypot(x, y) || 1 : 1, z = p.lean ? h / Math.hypot(1, p.lean) : h, o = (p.lean || 0) * z / l; return [p.x + x * f - y * o, p.y + y * f + x * o, z]; }
const shD3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
function shSegDist(p, a, b) { const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L2 = ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2 || 1, t = clamp(((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1] + (p[2] - a[2]) * ab[2]) / L2, 0, 1); return [shD3(p, [a[0] + ab[0] * t, a[1] + ab[1] * t, a[2] + ab[2] * t]), t]; }
function shHull(pts) { // convex hull (x,y), counter-clockwise
  const P = pts.map(p => [p[0], p[1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (P.length < 3) return P;
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
  for (const p of P) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (const p of P.slice().reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
function shArea(poly) { let a = 0; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length]; a += p[0] * q[1] - q[0] * p[1]; } return Math.abs(a) / 2; }
function shPerim(poly) { let s = 0; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length]; s += Math.hypot(q[0] - p[0], q[1] - p[1]); } return poly.length > 1 ? s : 0; }
function shInside(pt, poly) { if (poly.length < 3) return false; let s = 0; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length], c = (q[0] - p[0]) * (pt[1] - p[1]) - (q[1] - p[1]) * (pt[0] - p[0]); if (c < -1e-6) return false; } return true; }
// ------------------------------------------------------------------ the frame: what stands, and the faces it makes
// Every pole, post and beam is a line between two ends. Ends that meet make a joint; an end may also rest on the middle of
// another piece. A joint holds when what comes up to it cannot tip over: a post in the ground, three legs around it, or two
// legs against each other with a beam that keeps them from falling sideways. The search starts with everything standing and
// takes away what nothing holds, until no more falls.
function shFrame(d, caps, whole) { // whole: without dividing the sides into areas (areas.js)
  const site = pcPart(d), P = site ? d.parts.slice().sort((a, b) => a.id - b.id) : d.parts, // a square floor lies on four equal beams: read in one order, it keeps its name while they build
    stand = new Map(), why = new Map(), hz = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const poles = P.filter(p => p.k === 'pole' || p.k === 'log'), ridges = P.filter(p => p.k === 'ridge'), hoops = P.filter(p => p.k === 'hoop'), ties = P.filter(p => p.k === 'tie');
  const top = new Map(poles.map(p => [p, shTop(p)])), segs = [];
  for (const h of hoops) { const s = Math.hypot(h.x2 - h.x, h.y2 - h.y); stand.set(h, s <= 3); if (s > 3) why.set(h, 'too wide to bend'); }
  for (const p of poles) { const t = top.get(p); p._wob = false; if (t[2] < .3) why.set(p, p.ap ? 'too short to reach' : 'lies flat'); else segs.push({ p, lo: [p.x, p.y, 0], hi: t }); }
  for (const p of ridges) { p._wob = false; const f = p.a[2] <= p.b[2]; segs.push({ p, lo: f ? p.a : p.b, hi: f ? p.b : p.a }); }
  const J = []; for (const s of segs) for (const e of ['lo', 'hi']) { const q = s[e]; if (q[2] < .25) continue; let j = J.find(j => shD3(j.at, q) < .4); if (!j) J.push(j = { at: q.slice(), m: [], ok: true, wob: false }); j.m.push([s, e]); s[e + 'J'] = j; j.at = [0, 1, 2].map(k => j.m.reduce((a, [t, f]) => a + t[f][k], 0) / j.m.length); }
  for (const j of J) { j.fix = site && pcHolds(site, j.at); j.tied = ties.some(t => shD3([t.x, t.y, t.z], j.at) < .6); j.on = segs.filter(s => !j.m.some(m => m[0] === s) && shSegDist(j.at, s.lo, s.hi)[0] < .35); j.hoop = hoops.some(h => stand.get(h) && [0, .25, .5, .75].some(f => shD3(shHoopPt(h, f || .5), j.at) < .4)); }
  const up = new Set(segs), held = (s, e) => s[e][2] < .25 || s[e + 'J'].ok, across = (u, v) => Math.abs(u[0] * v[1] - u[1] * v[0]) > .45, dir = (j, s, e) => { const o = s[e === 'lo' ? 'hi' : 'lo'], l = hz(o, j.at) || 1; return [(o[0] - j.at[0]) / l, (o[1] - j.at[1]) / l]; };
  const holds = j => { j.wob = false; if (j.hoop || j.fix || j.on.some(s => up.has(s))) return true;
    const m = j.m.filter(([s, e]) => up.has(s) && held(s, e === 'lo' ? 'hi' : 'lo')), below = m.filter(([s, e]) => e === 'hi' && s.lo[2] < j.at[2] - .3), posts = below.filter(([s]) => hz(s.lo, s.hi) < .3), legs = below.filter(x => !posts.includes(x)), links = m.filter(x => !below.includes(x) && Math.abs(x[0].hi[2] - x[0].lo[2]) <= .5);
    if (posts.some(([s]) => s.lo[2] < .25)) return true; // set in a hole in the ground
    if (legs.length >= 3 && shInside(j.at, shHull(legs.map(([s]) => s.lo)))) { j.wob = !j.tied && legs.length < 5; return true; }
    const L = legs.map(([s, e]) => dir(j, s, e)), K = links.map(([s, e]) => dir(j, s, e)), all = L.concat(K), firm = all.some((u, i) => all.some((v, k) => k > i && across(u, v))); if (!below.length || !firm) return false;
    if (!posts.length && !L.some(u => all.some(v => v !== u && u[0] * v[0] + u[1] * v[1] < -.6))) return false; // legs all on one side: it tips over
    j.wob = !j.tied; return true; };
  for (let it = 0; it < 40; it++) { let ch = false; for (const j of J) { const ok = j.ok && holds(j); if (ok !== j.ok) { j.ok = ok; ch = true; } } for (const s of segs) if (up.has(s) && !(held(s, 'lo') && held(s, 'hi'))) { up.delete(s); ch = true; } if (!ch) break; }
  for (const s of segs) { stand.set(s.p, up.has(s)); if (!up.has(s)) why.set(s.p, s.lo[2] < .25 ? 'nothing holds its top' : 'an end hangs in the air'); }
  for (const j of J) if (j.ok && j.wob) for (const [s] of j.m) if (up.has(s)) s.p._wob = true;
  const cl = J.map(j => { const m = j.m.filter(([s, e]) => e === 'hi' && s.p.k !== 'ridge' && hz(s.lo, s.hi) >= .3).map(([s]) => s.p); return { at: j.at, m, tied: j.tied, ok: j.ok, n: j.m.length }; });
  // faces: between neighbouring poles of a cone, between rafters along a ridge, between posts under a beam, between neighbouring hoops
  const faces = [];
  for (const c of cl) { const m = c.m.filter(p => stand.get(p)); if (m.length < 2) continue; const ang = p => Math.atan2(p.y - c.at[1], p.x - c.at[0]); m.sort((a, b) => ang(a) - ang(b));
    for (let i = 0; i < m.length; i++) { const a = m[i], b = m[(i + 1) % m.length]; if (m.length === 2 && i === 1) break; let gap = ang(b) - ang(a); if (gap <= 0) gap += 6.283; if (gap > 3.3 && m.length > 2) continue; // three poles make three sides
      faces.push({ key: 'c' + Math.min(a.id, b.id) + '-' + Math.max(a.id, b.id), pts: [[a.x, a.y, 0], [b.x, b.y, 0], c.at.slice()] }); } }
  // the end of a lean-to: one slanting pole against a post
  for (const j of J) { const m = j.m.filter(([s, e]) => e === 'hi' && s.p.k !== 'ridge' && up.has(s)).map(([s]) => s), post = m.filter(s => hz(s.lo, s.hi) < .3), leg = m.filter(s => hz(s.lo, s.hi) >= .5); if (post.length === 1 && leg.length === 1 && m.length === 2) faces.push({ key: 'c' + Math.min(post[0].p.id, leg[0].p.id) + '-' + Math.max(post[0].p.id, leg[0].p.id), pts: [post[0].lo.slice(), leg[0].lo.slice(), j.at.slice()] }); }
  for (const r of ridges) { if (!stand.get(r)) continue; const len = hz(r.a, r.b) || 1, raf = poles.filter(p => stand.get(p) && shSegDist(top.get(p), r.a, r.b)[0] < .4);
    const side = p => { const v = ((r.b[0] - r.a[0]) * (p.y - r.a[1]) - (r.b[1] - r.a[1]) * (p.x - r.a[0])) / len; return Math.abs(v) < .3 ? 0 : Math.sign(v); }; // 0: posts right under the beam, they make a wall
    for (const sd of [0, 1, -1]) { const s = raf.filter(p => side(p) === sd).map(p => [p, shSegDist(top.get(p), r.a, r.b)[1]]).sort((a, b) => a[1] - b[1]);
      for (let i = 0; i + 1 < s.length; i++) { const a = s[i][0], b = s[i + 1][0]; if (Math.hypot(a.x - b.x, a.y - b.y) > (sd ? 2.6 : 3.5) || shD3(top.get(a), top.get(b)) < .3) continue; faces.push({ key: 'r' + r.id + ':' + a.id + '-' + b.id, pts: [[a.x, a.y, 0], [b.x, b.y, 0], top.get(b), top.get(a)] }); }
      // the ridge's own ground end closes a lean-to's side: rafter to the ridge foot makes a triangle
      if (sd) for (const e of [r.a, r.b]) if (e[2] < .25 && s.length) { const n = s.reduce((m, q) => Math.hypot(q[0].x - e[0], q[0].y - e[1]) < Math.hypot(m[0].x - e[0], m[0].y - e[1]) ? q : m); if (Math.hypot(n[0].x - e[0], n[0].y - e[1]) < 2.2) faces.push({ key: 'e' + r.id + ':' + n[0].id + (e === r.a ? 'a' : 'b'), pts: [[n[0].x, n[0].y, 0], e.slice(), top.get(n[0])] }); } } }
  // higher up: pieces side by side that lie on the same two beams carry a roof (or a wall of an upper floor), and three that close a triangle make a gable
  const air = segs.filter(s => s.p.k === 'ridge' && up.has(s) && s.lo[2] >= .25), beams = air, touch = (q, s) => shSegDist(q, s.lo, s.hi), seen = new Set();
  const addFace = (key, pts) => { const mid = [0, 1, 2].map(k => pts.reduce((a, q) => a + q[k], 0) / pts.length); if (faces.some(f => f.pts.length === pts.length && shD3(mid, [0, 1, 2].map(k => f.pts.reduce((a, q) => a + q[k], 0) / f.pts.length)) < .15)) return; faces.push({ key, pts }); };
  for (const A of beams) for (const B of beams) { if (A === B) continue; const r = []; for (const s of air) { if (s === A || s === B) continue; const l = touch(s.lo, A), h = touch(s.hi, B); if (l[0] < .35 && h[0] < .35) r.push([s, l[1]]); else if (s.hi[2] - s.lo[2] < .2) { const l2 = touch(s.hi, A), h2 = touch(s.lo, B); if (l2[0] < .35 && h2[0] < .35) r.push([{ p: s.p, lo: s.hi, hi: s.lo }, l2[1]]); } }
    r.sort((a, b) => a[1] - b[1]); for (let i = 0; i + 1 < r.length; i++) { const a = r[i][0], b = r[i + 1][0], k = 'q' + Math.min(a.p.id, b.p.id) + '-' + Math.max(a.p.id, b.p.id), gl = shD3(a.lo, b.lo), gh = shD3(a.hi, b.hi); if (site && pcWarped([a.lo, b.lo, b.hi, a.hi])) continue; if (seen.has(k) || gl > 3.5 || gh > 3.5 || gl < .3 || gh < .3) continue; seen.add(k); addFace(k, [a.lo.slice(), b.lo.slice(), b.hi.slice(), a.hi.slice()]); } }
  for (const c of air) for (let i = 0; i < air.length; i++) for (let k = i + 1; k < air.length; k++) { const a = air[i], b = air[k]; if (a === c || b === c || !a.hiJ || a.hiJ !== b.hiJ || a.hiJ === c.hiJ || a.hiJ === c.loJ || !((a.loJ === c.loJ && b.loJ === c.hiJ) || (a.loJ === c.hiJ && b.loJ === c.loJ))) continue; if (shArea([[0, 0], [shD3(a.lo, b.lo), 0], [shD3(a.lo, b.lo) / 2, a.hi[2] - a.lo[2]]]) < .1) continue; addFace('t' + [a.p.id, b.p.id, c.p.id].sort((x, y) => x - y).join('-'), [a.lo.slice(), b.lo.slice(), a.hi.slice()]); }
  const hs = hoops.filter(h => stand.get(h)), hdir = h => Math.atan2(h.y2 - h.y, h.x2 - h.x), hmid = h => [(h.x + h.x2) / 2, (h.y + h.y2) / 2];
  for (let i = 0; i < hs.length; i++) for (let j = i + 1; j < hs.length; j++) { const a = hs[i], b = hs[j]; let da = Math.abs(hdir(a) - hdir(b)) % Math.PI; da = Math.min(da, Math.PI - da);
    const ma = hmid(a), mb = hmid(b); if (da > .5 || Math.hypot(ma[0] - mb[0], ma[1] - mb[1]) > 1.5) continue;
    if (a.lean != null && b.lean != null && (a.lean || b.lean || Math.abs((mb[0] - ma[0]) * (a.y2 - a.y) - (mb[1] - ma[1]) * (a.x2 - a.x)) < .3 * Math.hypot(a.x2 - a.x, a.y2 - a.y))) continue; // two doorways, each in a wall, make no tunnel; a doorway and a bent sapling in front of it do
    if (hs.some(c => c !== a && c !== b && (() => { const mc = hmid(c), t = ((mc[0] - ma[0]) * (mb[0] - ma[0]) + (mc[1] - ma[1]) * (mb[1] - ma[1])) / ((mb[0] - ma[0]) ** 2 + (mb[1] - ma[1]) ** 2 || 1); return t > .05 && t < .95 && Math.abs(hdir(c) - hdir(a)) % Math.PI < .5; })())) continue; // only next neighbours
    const flip = Math.cos(hdir(a) - hdir(b)) < 0, B = f => shHoopPt(b, flip ? 1 - f : f);
    for (let s = 0; s < 4; s++) { const f0 = s / 4, f1 = (s + 1) / 4; faces.push({ key: 'h' + Math.min(a.id, b.id) + '-' + Math.max(a.id, b.id) + ':' + s, pts: [shHoopPt(a, f0), shHoopPt(a, f1), B(f1), B(f0)] }); } }
  shPorch(faces, segs.filter(s => up.has(s)), hs);
  shSplit(faces, air); if (!whole) shAreas(faces, segs.filter(s => up.has(s)), hoops.filter(h => stand.get(h) && h.lean != null));
  for (const f of faces) { if (f.cell) { const p = f.pts, n = arNormal(p); f.slope = Math.acos(Math.min(1, Math.abs(n[2]) / (arLen(n) || 1))); f.proj = shArea(p.map(q => [q[0], q[1]])); f.bases = p.map((q, i) => [q, p[(i + 1) % p.length]]).filter(e => e[0][2] < .2 && e[1][2] < .2); f.base = []; f.hmax = Math.max(...p.map(q => q[2])); continue; }
    const p = f.pts, u = [p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]], v = [p[p.length - 1][0] - p[0][0], p[p.length - 1][1] - p[0][1], p[p.length - 1][2] - p[0][2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const nl = Math.hypot(...n) || 1; n = n.map(x => x / nl);
    f.area = p.length === 4 ? nl / 2 + shTri(p[1], p[2], p[3]) : nl / 2; f.slope = Math.acos(Math.min(1, Math.abs(n[2]))); // 0 flat, π/2 a wall
    f.proj = shArea(p.map(q => [q[0], q[1]])); f.base = p.filter(q => q[2] < .2).map(q => [q[0], q[1]]);
    f.mid = [0, 1, 2].map(k => p.reduce((a, q) => a + q[k], 0) / p.length); f.hmax = Math.max(...p.map(q => q[2])); }
  for (const f of faces) f.over = faces.filter(g => g !== f && !(g.cell && (f.cell ? f.root === g.root : f.key[0] === 'h')) && g.mid[2] > f.mid[2] + .15 && f.slope < 1.2 && g.proj > .1 && f.proj > .1 && shInside([f.mid[0], f.mid[1]], shHull(g.pts))); // a ceiling: what lies under another roof
  return { stand, why, faces, cl, top };
}
const shTri = (a, b, c) => { const u = [0, 1, 2].map(k => b[k] - a[k]), v = [0, 1, 2].map(k => c[k] - a[k]); return Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2; };
// sides that lean poles, beams and a bent sapling close in together, as in a porch: three pieces that meet two by two make a triangle, and half an
// arch makes a side with the pole beside it when their tops meet or a beam joins them. What then lies inside the porch stays the way in (door)
function shPorch(faces, segs, hoops) { const node = (s, e) => s[e][2] < .25 ? s[e] : s[e + 'J'] || null, same = (a, b) => a && b && (a === b || (Array.isArray(a) && Array.isArray(b) && shD3(a, b) < .25)), at = n => Array.isArray(n) ? n.slice() : n.at.slice(), ends = s => [node(s, 'lo'), node(s, 'hi')], link = new Map();
  const poles = segs.filter(s => s.p.k !== 'ridge' && s.lo[2] < .25 && s.hiJ), beams = segs.filter(s => s.p.k === 'ridge' && s.loJ && s.hiJ && s.loJ !== s.hiJ);
  const lies = pts => { const pl = arPlane(pts), m = [0, 1, 2].map(k => pts.reduce((a, q) => a + q[k], 0) / pts.length); return faces.find(f => f.key[0] !== 'h' && arFlat(pl, { pts: f.pts }) && (o => arHas(f.pts.map(q => o.to(q)), o.to(m)))(arPlane(f.pts))); }; // that ground is a side already, or part of one
  for (const r of beams) for (let i = 0; i < poles.length; i++) for (let k = 0; k < poles.length; k++) { const a = poles[i], b = poles[k]; if (i === k || a.hiJ !== r.loJ || b.hiJ !== r.hiJ || !same(a.lo, b.lo)) continue; const pts = [a.lo.slice(), at(a.hiJ), at(b.hiJ)]; link.set(a.p.id + '>' + r.p.id, b.p.id); link.set(b.p.id + '>' + r.p.id, a.p.id); if (arLen(arNormal(pts)) < .1) continue; let f = lies(pts); if (!f) faces.push(f = { key: 't' + [a.p.id, b.p.id, r.p.id].sort((x, y) => x - y).join('-'), pts }); f.tri = [a.p.id, b.p.id, r.p.id]; }
  const inner = (a, b) => { const f = faces.find(f => f.key === 'c' + Math.min(a, b) + '-' + Math.max(a, b)); if (f) f.door = f.inner = true; };
  for (const h of hoops) { if (h.lean != null) continue; const T = shHoopPt(h, .5), l = Math.hypot(h.x2 - h.x, h.y2 - h.y) || 1, off = q => Math.abs((q[0] - h.x) * (h.y2 - h.y) - (q[1] - h.y) * (h.x2 - h.x)) / l, top = beams.flatMap(r => [[r, r.lo, r.hiJ], [r, r.hi, r.loJ]]).filter(([, q]) => shD3(q, T) < .4);
    const near = poles.filter(s => off(s.lo) > .3 && shD3(s.hi, T) < .4), far = poles.filter(s => off(s.lo) > .3 && top.some(([, , j]) => j === s.hiJ)), got = [];
    for (const e of [0, 1]) { const H = shHoopPt(h, e), O = shHoopPt(h, 1 - e), pick = L => L.filter(s => !got.includes(s) && shD3(s.lo, H) < 2.6 && shD3(s.lo, H) < shD3(s.lo, O)).sort((a, b) => shD3(a.lo, H) - shD3(b.lo, H))[0], s = pick(near) || pick(far); if (!s) continue; got.push(s); const A = t => shHoopPt(h, e ? 1 - t / 2 : t / 2), Q = t => [0, 1, 2].map(k => s.lo[k] + (s.hi[k] - s.lo[k]) * t);
      for (const n of [0, 1]) faces.push({ key: 'h' + h.id + '-' + s.p.id + ':a' + n, porch: true, pts: [A(n / 2), A((n + 1) / 2), Q((n + 1) / 2), Q(n / 2)] }); }
    if (got.length === 2) { inner(got[0].p.id, got[1].p.id); for (const [r] of top) { const [a, b] = got.map(s => link.get(s.p.id + '>' + r.p.id)); if (a != null && b != null) { inner(a, b); for (const f of faces) if (f.tri && f.tri.includes(r.p.id) && got.some(s => f.tri.includes(s.p.id))) f.porch = true; } } } } }
// a bar that runs across a side, from one of its edges to the other, cuts it in two: each part is covered or left open by itself, so a
// doorway can stay open under a covered top. The lowest part keeps the key of the whole side; the part above a bar is called key+bar
function shSplit(faces, bars) { const mid = q => [0, 1, 2].map(k => q.reduce((a, v) => a + v[k], 0) / q.length);
  const big = f => shTri(...f.pts) + (f.pts[3] ? shTri(f.pts[0], f.pts[2], f.pts[3]) : 0);
  for (const f of faces.slice().sort((a, b) => big(b) - big(a))) { if (f.key[0] === 'h' || !faces.includes(f)) continue; const p = f.pts, L = [p[0], p[p.length - 1]], Q = [p[1], p[2]], at = ([a, b], t) => [0, 1, 2].map(k => a[k] + (b[k] - a[k]) * t), cuts = [];
    for (const s of bars) { let c = null; for (const [u, v] of [[s.lo, s.hi], [s.hi, s.lo]]) { const l = shSegDist(u, ...L), r = shSegDist(v, ...Q); if (l[0] < .15 && r[0] < .15 && (!c || l[0] + r[0] < c.d)) c = { id: s.p.id, l: l[1], r: r[1], d: l[0] + r[0] }; } if (c && Math.min(c.l, c.r) > .08 && Math.max(c.l, c.r) < .92) cuts.push(c); }
    cuts.sort((a, b) => a.l + a.r - b.l - b.r); const use = []; for (const c of cuts) { const q = use[use.length - 1]; if (!q || (c.l > q.l + .06 && c.r > q.r + .06)) use.push(c); }
    if (!use.length) continue; f.pts = [p[0], p[1], at(Q, use[0].r), at(L, use[0].l)];
    const twin = pts => { const m = mid(pts), i = faces.findIndex(g => g !== f && g.pts.length === pts.length && shD3(mid(g.pts), m) < .15); return i < 0 ? null : faces.splice(i, 1)[0].key; }; twin(f.pts); // between two rafters the same piece may have been found already
    const mine = [f];    let under = f.key; use.forEach((c, i) => { const n = use[i + 1], low = [at(L, c.l), at(Q, c.r)], pts = n ? [...low, at(Q, n.r), at(L, n.l)] : p.length === 4 ? [...low, p[2], p[3]] : [...low, p[2]], key = twin(pts) || f.key + '+' + c.id; mine.push({ key, under, root: f.key, pts }); under = key; });
    for (let i = faces.length - 1; i >= 0; i--) if (faces[i] === f || (faces[i].key[0] === 'q' && faces[i].pts.every(q => shSegDist(q, ...L)[0] < .12 || shSegDist(q, ...Q)[0] < .12))) faces.splice(i, 1); // odd pieces across the same side would lie double
    faces.push(...mine); } }
// how well a face keeps rain out, 0..1: layers against what the material needs (flat faces need more)
function shTight(layers, slope) { let s = 0; for (const m of layers || []) s += 1 / (coverOf(m).need * (slope < .45 ? 1.6 : 1)); return Math.min(1, s); }
const SH_LAYERS = 5; // the most layers one side takes: enough for thatch on a nearly flat roof
// covering a side goes on until it keeps the rain out, however many layers that takes; on a side that is tight already it adds one more, for warmth. Gives the layers laid
function shLay(L, m, slope, more) { let n = 0; const net = coverOf(m).kind === 'net'; while (L.length < SH_LAYERS && !(net && (n || !L.length)) && (shTight(L, slope) < .999 || net || (more && !n))) { L.push(m); n++; if (more && shTight(L, slope) >= .999) break; } return n; }
function shWrap(d, faces, m) { if (['water', 'tree'].includes(pcOn(d))) return pcWrap(d, faces, m); const open = faces.filter(f => !f.over.length && !f.door), /* the opening under a bent sapling stays the way in */ done = open.every(f => shTight(d.cov[f.key], f.slope) >= .999); let n = 0; for (const f of open) n += shLay(d.cov[f.key] || (d.cov[f.key] = []), m, f.slope, done); return n; }
function shJudge(d, caps, site) { // d.fc: how whole each covered face still is (1 when new); site: the ground it stands on
  if (pcOn(d)) return pcJudge(d, caps, site); const F = shFrame(d, caps), standing = d.parts.filter(p => p.k !== 'tie' && F.stand.get(p)), frameN = d.parts.filter(p => p.k !== 'tie').length;
  const pts = []; for (const p of standing) { if (p.k === 'hoop') pts.push([p.x, p.y], [p.x2, p.y2]); else if (p.k === 'ridge') { for (const e of [p.a, p.b]) if (e[2] < .25) pts.push([e[0], e[1]]); } else pts.push([p.x, p.y]); }
  for (const f of F.faces) for (const q of f.pts) pts.push([q[0], q[1]]);
  const hull = shHull(pts), foot = hull.length >= 3 ? shArea(hull) : 0, perim = shPerim(hull);
  let roof = 0, wall = 0, ins = 0, insW = 0, H = 0; const cov = d.cov || {};
  for (const f of F.faces) { const L = cov[f.key] || [], held = d.fc && d.fc[f.key] != null ? d.fc[f.key] : 1, t = shTight(L, f.slope) * Math.min(1, held / .6); if (!f.over.some(g => (cov[g.key] || []).length)) roof += f.proj * t; H = Math.max(H, f.hmax);
    const bl = f.cell ? f.bases.reduce((a, [p, q]) => a + Math.hypot(q[0] - p[0], q[1] - p[1]), 0) : f.base.length >= 2 ? Math.hypot(f.base[1][0] - f.base[0][0], f.base[1][1] - f.base[0][1]) : 0; wall += held > .05 ? bl * Math.min(1, L.length) : 0;
    if (L.length) { ins += Math.min(1, held / .6) * Math.min(1, L.reduce((a, m) => a + coverOf(m).ins, 0)) * f.area; insW += f.area; } }
  const rain = foot > .3 ? clamp(roof / foot, 0, 1) : 0, encl = perim > 0 ? clamp(wall / perim, 0, 1) : 0;
  const head = clamp((H - .5) / 1.1, 0, 1), upper = F.faces.reduce((a, f) => a + (f.slope < .3 && (cov[f.key] || []).length && f.over.some(g => (cov[g.key] || []).length && g.hmax - f.mid[2] > .7) ? f.proj : 0), 0), // a covered floor under another roof is one more place to sleep
    sleepers = Math.floor((foot * head + upper * .8) * (.35 + .65 * rain) / 1.5 + 1e-6);
  // the west wind: open sides facing west let it straight in
  const c = hull.length ? [hull.reduce((a, p) => a + p[0], 0) / hull.length, hull.reduce((a, p) => a + p[1], 0) / hull.length] : [0, 0];
  let openW = 0; for (let i = 0; i < hull.length; i++) { const p = hull[i], q = hull[(i + 1) % hull.length], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const covered = F.faces.some(f => (cov[f.key] || []).length && !(d.fc && d.fc[f.key] <= .05) && f.base.length >= 2 && Math.hypot((f.base[0][0] + f.base[1][0]) / 2 - m[0], (f.base[0][1] + f.base[1][1]) / 2 - m[1]) < .5); if (covered) continue;
    let shut = 0; for (const f of F.faces) if (f.cell && (cov[f.key] || []).length && !(d.fc && d.fc[f.key] <= .05)) for (const [u, v] of f.bases) if ([u, v].every(e => shSegDist([e[0], e[1], 0], [p[0], p[1], 0], [q[0], q[1], 0])[0] < .3)) shut += Math.hypot(v[0] - u[0], v[1] - u[1]); const open = 1 - Math.min(1, shut / (len || 1)); // only the areas left open let it in
    const out = [m[0] - c[0], m[1] - c[1]], ol = Math.hypot(...out) || 1; openW += len * open * Math.max(0, (out[0] * SH_WEST[0] + out[1] * SH_WEST[1]) / ol); }
  const windIn = perim > 0 ? clamp(openW / perim * 2, 0, 1) * (1 - .8 * (site ? site.shield : 0)) : 0, wob = standing.some(p => p._wob);
  const roomy = sleepers > 0 ? clamp(1.2 - (foot / sleepers - 2) * .15, .5, 1) : 0;
  const warm = clamp((insW ? ins / insW : 0) * (.3 + .7 * encl) * roomy * (1 - .5 * windIn) * (wob ? .9 : 1), 0, 1);
  const stands = frameN > 0 && standing.length === frameN, places = stands && rain >= .3 ? Math.max(0, Math.round(sleepers * Math.min(1, rain / .8))) : 0;
  return { F, stands, fallen: frameN - standing.length, foot, H, rain, encl, sleepers, places, warm, windIn, wob, hull };
}
// what building it takes: items by kind and person-days
function shCost(d, caps) {
  const F = shFrame(d, caps), need = {}; let work = 0; const add = (k, n) => { need[k] = (need[k] || 0) + n; };
  for (const p of d.parts) { if (p.k === 'site') continue; if (p.k === 'dig') { work += pcVolume(p) / PC.day; continue; } if (p.k === 'pole' || p.k === 'hoop') add('pole', 1); else if (p.k === 'log') add('log', 1); else if (p.k === 'ridge') add(p.m || 'pole', 1); else if (p.k === 'tie') add('tie', 1); work += SH_WORK[p.k] || .3; }
  for (const f of F.faces) for (const m of (d.cov || {})[f.key] || []) { const n = Math.max(1, Math.ceil(f.area / coverOf(m).area)); add(m, n); work += .2 * n; }
  for (const x of d.fits || []) { const T = fitOf(x.f); if (!T) continue; for (const k in T.need) add(k, T.need[k]); work += T.work; } // what is put inside
  return { need, work };
}
function shTieItem(b) { const c = typeof bestCord === 'function' && bestCord(b); return c || ((b.items.sinew || 0) >= 1 ? 'sinew' : (b.items.bark || 0) >= 1 ? 'bark' : null); }
function shMissing(b, d) { const { need } = shCost(d, b.caps), out = {};
  for (const k in need) { if (k === 'tie') { const t = shTieItem(b), have = t ? b.items[t] || 0 : 0, n = Math.ceil(need.tie / 3) + (t === 'bark' ? need.bark || 0 : 0); if (have < n) out.tie = n - have; continue; } const have = b.items[k] || 0; if (have < need[k]) out[k] = need[k] - have; }
  return out; }
function shCanEdit(d) { return !d.council || d.council === 'better' || JSON.stringify([d.parts, d.cov]) !== d.councilV; } // fittings can be changed any time
function shState(d) { if (d.ext) return 'yes'; /* adding on to what already stands needs no new council */ if (!d.who || !shBare(d).length) return 'draft'; if (d.council === 'aside') return 'aside'; const same = d.councilV === JSON.stringify([d.parts, d.cov]); if (d.council === 'yes' && same) return 'yes'; if (d.council === 'better' && same) return 'better'; return 'new'; }
// building it, piece by piece, and living in it: see build.js
function shDur(d) { const L = Object.values(d.cov || {}).flat(); return L.length ? L.reduce((a, m) => a + coverOf(m).dur, 0) / L.length : .3; }
