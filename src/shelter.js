// Shelters, designed on the workbench from real parts and judged by simple physics.
// A design is a list of parts laid out on the ground (metres, x east, y south, z up):
//   pole/log {x,y,tx,ty}: base and where the top leans to; its length sets how high the top is
//   hoop {x,y,x2,y2}: a sapling bent over and planted at both ends
//   ridge {a:[x,y,z], b:[x,y,z], m}: a pole or log laid from one support to another (or to the ground)
//   tie {x,y,z}: lashing where tops meet
// Covers are laid on the faces the frame makes, in layers: d.cov[faceKey] = ['hide', 'grass', ...].
// The judge says whether it stands, keeps rain out, how many sleep in it, how warm it is and what the west wind does.
const SH_LEN = { pole: 2.4, log: 3.4 };
const SH_COVER = { // need: layers to keep rain out on a steep face; ins: warmth per layer; area: m² one item covers; dur: how long it lasts
  hide: { need: 1, ins: .8, area: 1.4, dur: .8 }, bark: { need: 2, ins: .5, area: .6, dur: .55 }, grass: { need: 3, ins: .6, area: .9, dur: .3 },
  reed: { need: 3, ins: .55, area: 1, dur: .35 }, stick: { need: 3, ins: .3, area: .8, dur: .2 } };
const SH_WORK = { pole: .3, log: .7, hoop: .4, ridge: .3, tie: .25 }; // person-days per part; covers .2 per item
const SH_WEST = [-1, 0]; // the wind mostly blows from the west (see the water cycle in sim.js)
function shDesigns(b) { return b.shDesigns || (b.shDesigns = []); }
function shNew(b, who, day) { const d = { id: (b.shN = (b.shN || 0) + 1), parts: [], cov: {}, nid: 0, who: who || null, made: day || 0 }; shDesigns(b).push(d); return d; }
function shTop(p) { // where a pole's top rests: the point it was leaned against (p.ap), or as high as its length allows where the player aimed it
  if (p.k === 'ridge') return null; const L = SH_LEN[p.k] || 2.4;
  if (p.ap) { const r = shD3([p.x, p.y, 0], p.ap); return r <= L + .05 ? p.ap.slice() : [p.x + (p.ap[0] - p.x) * L / r, p.y + (p.ap[1] - p.y) * L / r, 0]; }
  const h = Math.hypot(p.tx - p.x, p.ty - p.y);
  if (h >= L) { const f = L / h; return [p.x + (p.tx - p.x) * f, p.y + (p.ty - p.y) * f, 0]; }
  return [p.tx, p.ty, Math.sqrt(L * L - h * h)];
}
function shTip(p) { const t = shTop(p), r = shD3([p.x, p.y, 0], t) || 1, L = SH_LEN[p.k] || 2.4; return t[2] < .05 ? t : [p.x + (t[0] - p.x) * L / r, p.y + (t[1] - p.y) * L / r, t[2] * L / r]; } // poles stick out past where they meet
function shHoopH(p) { const s = Math.hypot(p.x2 - p.x, p.y2 - p.y); return Math.min(s * .55, 1.5); }
function shHoopPt(p, f) { const h = shHoopH(p); return [p.x + (p.x2 - p.x) * f, p.y + (p.y2 - p.y) * f, h * Math.sin(Math.PI * f)]; }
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
function shFrame(d, caps) {
  const P = d.parts, stand = new Map(), why = new Map(), dig = (caps && caps.dig || 0) >= 15;
  const poles = P.filter(p => p.k === 'pole' || p.k === 'log'), ridges = P.filter(p => p.k === 'ridge'), hoops = P.filter(p => p.k === 'hoop'), ties = P.filter(p => p.k === 'tie');
  const top = new Map(poles.map(p => [p, shTop(p)]));
  // tops that meet: clusters (a tripod, a cone)
  const cl = []; for (const p of poles) { const t = top.get(p); if (t[2] < .3) continue; let c = cl.find(c => shD3(c.at, t) < .45); if (!c) cl.push(c = { at: t.slice(), m: [] }); c.m.push(p); c.at = [0, 1, 2].map(k => c.m.reduce((a, q) => a + top.get(q)[k], 0) / c.m.length); }
  for (const c of cl) { c.tied = ties.some(t => shD3([t.x, t.y, t.z], c.at) < .6); c.hull = shHull(c.m.map(p => [p.x, p.y])); c.inside = shInside(c.at, c.hull); }
  for (const h of hoops) { const s = Math.hypot(h.x2 - h.x, h.y2 - h.y); stand.set(h, s <= 3); if (s > 3) why.set(h, 'too wide to bend'); }
  for (let it = 0; it < 6; it++) {
    for (const c of cl) { const ok = c.inside && c.m.length >= 3 && (c.tied || c.m.length >= 5); if (ok) for (const p of c.m) { stand.set(p, true); p._wob = !c.tied; } }
    for (const p of poles) { if (stand.get(p)) continue; const t = top.get(p), lean = Math.hypot(t[0] - p.x, t[1] - p.y);
      if (t[2] < .3) { why.set(p, p.ap ? 'too short to reach' : 'lies flat'); continue; }
      if (lean < .3) { if (dig) { stand.set(p, true); p._post = 1; } else why.set(p, 'an upright post needs a hole dug'); continue; }
      // a pole leaning on a ridge, or on the top of a post that stands
      const rest = ridges.find(r => stand.get(r) && shSegDist(t, r.a, r.b)[0] < .4) || poles.find(q => q !== p && stand.get(q) && q._post && shD3(top.get(q), t) < .45);
      if (rest) stand.set(p, true); else why.set(p, 'nothing holds its top'); }
    for (const r of ridges) { if (stand.get(r)) continue; const held = e => e[2] < .25 || poles.some(q => stand.get(q) && shD3(top.get(q), e) < .5) || hoops.some(h => stand.get(h) && shD3(shHoopPt(h, .5), e) < .4);
      if (held(r.a) && held(r.b)) stand.set(r, true); else why.set(r, 'an end hangs in the air'); }
  }
  for (const p of stand.keys()) if (stand.get(p)) why.delete(p);
  // faces: between neighbouring poles of a cone, between rafters along a ridge, between neighbouring hoops
  const faces = [];
  for (const c of cl) { const m = c.m.filter(p => stand.get(p)); if (m.length < 2) continue; const ang = p => Math.atan2(p.y - c.at[1], p.x - c.at[0]); m.sort((a, b) => ang(a) - ang(b));
    for (let i = 0; i < m.length; i++) { const a = m[i], b = m[(i + 1) % m.length]; if (m.length === 2 && i === 1) break; let gap = ang(b) - ang(a); if (gap <= 0) gap += 6.283; if (gap > 2) continue;
      faces.push({ key: 'c' + Math.min(a.id, b.id) + '-' + Math.max(a.id, b.id), pts: [[a.x, a.y, 0], [b.x, b.y, 0], c.at.slice()] }); } }
  for (const r of ridges) { if (!stand.get(r)) continue; const raf = poles.filter(p => stand.get(p) && shSegDist(top.get(p), r.a, r.b)[0] < .4);
    const side = p => Math.sign((r.b[0] - r.a[0]) * (p.y - r.a[1]) - (r.b[1] - r.a[1]) * (p.x - r.a[0])) || 1;
    for (const sd of [1, -1]) { const s = raf.filter(p => side(p) === sd).map(p => [p, shSegDist(top.get(p), r.a, r.b)[1]]).sort((a, b) => a[1] - b[1]);
      for (let i = 0; i + 1 < s.length; i++) { const a = s[i][0], b = s[i + 1][0]; if (Math.hypot(a.x - b.x, a.y - b.y) > 1.6) continue; faces.push({ key: 'r' + r.id + ':' + a.id + '-' + b.id, pts: [[a.x, a.y, 0], [b.x, b.y, 0], top.get(b), top.get(a)] }); }
      // the ridge's own ground end closes a lean-to's side: rafter to the ridge foot makes a triangle
      for (const e of [r.a, r.b]) if (e[2] < .25 && s.length) { const n = s.reduce((m, q) => Math.hypot(q[0].x - e[0], q[0].y - e[1]) < Math.hypot(m[0].x - e[0], m[0].y - e[1]) ? q : m); if (Math.hypot(n[0].x - e[0], n[0].y - e[1]) < 2.2) faces.push({ key: 'e' + r.id + ':' + n[0].id + (e === r.a ? 'a' : 'b'), pts: [[n[0].x, n[0].y, 0], e.slice(), top.get(n[0])] }); } } }
  const hs = hoops.filter(h => stand.get(h)), hdir = h => Math.atan2(h.y2 - h.y, h.x2 - h.x), hmid = h => [(h.x + h.x2) / 2, (h.y + h.y2) / 2];
  for (let i = 0; i < hs.length; i++) for (let j = i + 1; j < hs.length; j++) { const a = hs[i], b = hs[j]; let da = Math.abs(hdir(a) - hdir(b)) % Math.PI; da = Math.min(da, Math.PI - da);
    const ma = hmid(a), mb = hmid(b); if (da > .5 || Math.hypot(ma[0] - mb[0], ma[1] - mb[1]) > 1.5) continue;
    if (hs.some(c => c !== a && c !== b && (() => { const mc = hmid(c), t = ((mc[0] - ma[0]) * (mb[0] - ma[0]) + (mc[1] - ma[1]) * (mb[1] - ma[1])) / ((mb[0] - ma[0]) ** 2 + (mb[1] - ma[1]) ** 2 || 1); return t > .05 && t < .95 && Math.abs(hdir(c) - hdir(a)) % Math.PI < .5; })())) continue; // only next neighbours
    const flip = Math.cos(hdir(a) - hdir(b)) < 0, B = f => shHoopPt(b, flip ? 1 - f : f);
    for (let s = 0; s < 4; s++) { const f0 = s / 4, f1 = (s + 1) / 4; faces.push({ key: 'h' + Math.min(a.id, b.id) + '-' + Math.max(a.id, b.id) + ':' + s, pts: [shHoopPt(a, f0), shHoopPt(a, f1), B(f1), B(f0)] }); } }
  for (const f of faces) { const p = f.pts, u = [p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]], v = [p[p.length - 1][0] - p[0][0], p[p.length - 1][1] - p[0][1], p[p.length - 1][2] - p[0][2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const nl = Math.hypot(...n) || 1; n = n.map(x => x / nl);
    f.area = nl / 2 * (p.length === 4 ? 2 : 1); f.slope = Math.acos(Math.min(1, Math.abs(n[2]))); // 0 flat, π/2 a wall
    f.proj = shArea(p.map(q => [q[0], q[1]])); f.base = p.filter(q => q[2] < .2).map(q => [q[0], q[1]]);
    f.mid = [0, 1, 2].map(k => p.reduce((a, q) => a + q[k], 0) / p.length); f.hmax = Math.max(...p.map(q => q[2])); }
  return { stand, why, faces, cl, top };
}
// how well a face keeps rain out, 0..1: layers against what the material needs (flat faces need more)
function shTight(layers, slope) { let s = 0; for (const m of layers || []) s += 1 / ((SH_COVER[m] || SH_COVER.stick).need * (slope < .45 ? 1.6 : 1)); return Math.min(1, s); }
function shJudge(d, caps) {
  const F = shFrame(d, caps), standing = d.parts.filter(p => p.k !== 'tie' && F.stand.get(p)), frameN = d.parts.filter(p => p.k !== 'tie').length;
  const pts = []; for (const p of standing) { if (p.k === 'hoop') pts.push([p.x, p.y], [p.x2, p.y2]); else if (p.k === 'ridge') { for (const e of [p.a, p.b]) if (e[2] < .25) pts.push([e[0], e[1]]); } else pts.push([p.x, p.y]); }
  for (const f of F.faces) for (const q of f.pts) pts.push([q[0], q[1]]);
  const hull = shHull(pts), foot = hull.length >= 3 ? shArea(hull) : 0, perim = shPerim(hull);
  let roof = 0, wall = 0, ins = 0, insW = 0, H = 0; const cov = d.cov || {};
  for (const f of F.faces) { const L = cov[f.key] || [], t = shTight(L, f.slope); roof += f.proj * t; H = Math.max(H, f.hmax);
    const bl = f.base.length >= 2 ? Math.hypot(f.base[1][0] - f.base[0][0], f.base[1][1] - f.base[0][1]) : 0; wall += bl * Math.min(1, L.length);
    if (L.length) { ins += Math.min(1, L.reduce((a, m) => a + (SH_COVER[m] || SH_COVER.stick).ins, 0)) * f.area; insW += f.area; } }
  const rain = foot > .3 ? clamp(roof / foot, 0, 1) : 0, encl = perim > 0 ? clamp(wall / perim, 0, 1) : 0;
  const head = clamp((H - .5) / 1.1, 0, 1), sleepers = Math.floor(foot * head * (.35 + .65 * rain) / 1.5 + 1e-6);
  // the west wind: open sides facing west let it straight in
  const c = hull.length ? [hull.reduce((a, p) => a + p[0], 0) / hull.length, hull.reduce((a, p) => a + p[1], 0) / hull.length] : [0, 0];
  let openW = 0; for (let i = 0; i < hull.length; i++) { const p = hull[i], q = hull[(i + 1) % hull.length], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const covered = F.faces.some(f => (cov[f.key] || []).length && f.base.length >= 2 && Math.hypot((f.base[0][0] + f.base[1][0]) / 2 - m[0], (f.base[0][1] + f.base[1][1]) / 2 - m[1]) < .5); if (covered) continue;
    const out = [m[0] - c[0], m[1] - c[1]], ol = Math.hypot(...out) || 1; openW += len * Math.max(0, (out[0] * SH_WEST[0] + out[1] * SH_WEST[1]) / ol); }
  const windIn = perim > 0 ? clamp(openW / perim * 2, 0, 1) : 0, wob = standing.some(p => p._wob);
  const roomy = sleepers > 0 ? clamp(1.2 - (foot / sleepers - 2) * .15, .5, 1) : 0;
  const warm = clamp((insW ? ins / insW : 0) * (.3 + .7 * encl) * roomy * (1 - .5 * windIn) * (wob ? .9 : 1), 0, 1);
  const stands = frameN > 0 && standing.length === frameN, places = stands && rain >= .3 ? Math.max(0, Math.round(sleepers * Math.min(1, rain / .8))) : 0;
  return { F, stands, fallen: frameN - standing.length, foot, H, rain, encl, sleepers, places, warm, windIn, wob, hull };
}
// what building it takes: items by kind and person-days
function shCost(d, caps) {
  const F = shFrame(d, caps), need = {}; let work = 0; const add = (k, n) => { need[k] = (need[k] || 0) + n; };
  for (const p of d.parts) { if (p.k === 'pole' || p.k === 'hoop') add('pole', 1); else if (p.k === 'log') add('log', 1); else if (p.k === 'ridge') add(p.m || 'pole', 1); else if (p.k === 'tie') add('tie', 1); work += SH_WORK[p.k] || .3; }
  for (const f of F.faces) for (const m of (d.cov || {})[f.key] || []) { const n = Math.max(1, Math.ceil(f.area / (SH_COVER[m] || SH_COVER.stick).area)); add(m, n); work += .2 * n; }
  if (typeof FITS !== 'undefined') for (const x of d.fits || []) { const T = FITS[x.f]; if (!T) continue; for (const k in T.need) add(k, T.need[k]); work += T.work; } // what is put inside
  return { need, work };
}
function shTieItem(b) { const c = typeof bestCord === 'function' && bestCord(b); return c || ((b.items.sinew || 0) >= 1 ? 'sinew' : (b.items.bark || 0) >= 1 ? 'bark' : null); }
function shMissing(b, d) { const { need } = shCost(d, b.caps), out = {};
  for (const k in need) { if (k === 'tie') { const t = shTieItem(b), have = t ? b.items[t] || 0 : 0, n = Math.ceil(need.tie / 3) + (t === 'bark' ? need.bark || 0 : 0); if (have < n) out.tie = n - have; continue; } const have = b.items[k] || 0; if (have < need[k]) out[k] = need[k] - have; }
  return out; }
function shCanEdit(d) { return !d.council || d.council === 'better' || JSON.stringify([d.parts, d.cov]) !== d.councilV; } // fittings can be changed any time
function shState(d) { if (!d.who || !d.parts.length) return 'draft'; if (d.council === 'aside') return 'aside'; const same = d.councilV === JSON.stringify([d.parts, d.cov]); if (d.council === 'yes' && same) return 'yes'; if (d.council === 'better' && same) return 'better'; return 'new'; }
// ------------------------------------------------------------------ building at camp, and living in it
function shStartBuild(R, b, d) {
  if (shState(d) !== 'yes') return 'The council has to accept this shelter first.';
  if (b.shBuild) return 'They are already building one.';
  const miss = shMissing(b, d); if (Object.keys(miss).length) return 'Not enough: ' + Object.entries(miss).map(([k, n]) => `${Math.ceil(n)} more ${k === 'tie' ? 'lashing' : itemName0(b, k).toLowerCase()}`).join(', ') + '.';
  const { need, work } = shCost(d, b.caps); let C = 0;
  for (const k in need) { if (k === 'tie') { const t = shTieItem(b), n = Math.ceil(need.tie / 3); C += itemC(b, t) * useItem(b, t, n); continue; } C += itemC(b, k) * useItem(b, k, need[k]); }
  b.C += C; // still the band's matter, now standing on the ground
  b.shBuild = { sid: d.id, tile: b.camp, work, done: 0, C, day: R.day }; msg(R, `Your people start raising ${d.name || 'the shelter'} at camp. It takes about ${Math.ceil(work)} person-days.`, 'info'); return '';
}
function shStep(R, b) {
  if (b.shBuild) { const B = b.shBuild; if (B.tile !== b.camp) { const d0 = shDesigns(b).find(x => x.id === B.sid); b.shelters = b.shelters || []; // left half-built: what was carried there stays and rots
      R.litC[B.tile] += B.C; b.C -= B.C; b.shBuild = null; msg(R, `The half-built ${d0 && d0.name || 'shelter'} was left behind.`, 'warn'); }
    else { const ad = b.people.filter(p => p.age >= 12), idle = ad.filter(p => p.role === 'idle' || p.role === 'craft').length; B.done += Math.max(1, idle) / TICKS_PER_DAY;
      if (typeof workXp === 'function') workXp(R, b, 'build', Math.max(1, idle), .05);
      if (B.done >= B.work) { const d = shDesigns(b).find(x => x.id === B.sid); b.shBuild = null; if (d) { const J = shJudge(d, b.caps);
        (b.shelters = b.shelters || []).push({ sid: d.id, tile: B.tile, day: R.day, cond: 1, frame: 1, C: B.C, parts: JSON.parse(JSON.stringify(d.parts)), cov: JSON.parse(JSON.stringify(d.cov)), places: Math.max(0, J.places - (d.fits || []).length), warm: J.warm, rain: J.rain, dur: shDur(d), fits: JSON.parse(JSON.stringify(d.fits || [])) });
        const shop = typeof shopName === 'function' ? shopName(d.fits) : ''; msg(R, `${d.name || 'The shelter'} stands at camp${shop ? `: a ${shop.toLowerCase()}. Those who work at it there work faster and better, and learn more` : `: room for ${J.places} to sleep dry`}.`, 'good'); } } } }
  // covers wear with every night slept under them; shelters left behind fall apart and return to the soil
  if (!b.shelters) return; const night = R.day % TICKS_PER_DAY === DUSK_TICK;
  if (night && typeof shopEvening === 'function') shopEvening(R, b);
  for (const s of b.shelters) { if (s.tile === b.camp) { if (night) { const sl = Math.min(b.people.length, s.places); s.cond = Math.max(0, s.cond - sl / (s.places * 90 * s.dur + 1)); } }
    else { s.cond = Math.max(0, s.cond - 1 / 400); s.frame -= 1 / 1500; } }
  for (const s of b.shelters.filter(s => s.frame <= 0)) { R.litC[s.tile] += s.C; b.C -= s.C; }
  b.shelters = b.shelters.filter(s => s.frame > 0);
}
function shDur(d) { const L = Object.values(d.cov || {}).flat(); return L.length ? L.reduce((a, m) => a + (SH_COVER[m] || SH_COVER.stick).dur, 0) / L.length : .3; }
function shPlacesAt(b, i) { let n = 0; for (const s of b.shelters || []) if (s.tile === i) n += Math.round(s.places * (s.cond >= .6 ? 1 : s.cond / .6)); return n; }
// mending: new covers over the worn ones (about half of what it took)
function shMend(R, b, s) { const d = shDesigns(b).find(x => x.id === s.sid); if (!d) return 'Nobody remembers how it was made.'; const { need } = shCost(d, b.caps), miss = [];
  for (const m in SH_COVER) if (need[m]) { const n = Math.ceil(need[m] * (1 - s.cond) * .6); if ((b.items[m] || 0) < n) miss.push(`${Math.ceil(n - (b.items[m] || 0))} ${itemName0(b, m).toLowerCase()}`); }
  if (miss.length) return 'Not enough for new covers: ' + miss.join(', ') + '.';
  for (const m in SH_COVER) if (need[m]) { const n = Math.ceil(need[m] * (1 - s.cond) * .6); const c = itemC(b, m) * useItem(b, m, n); R.litC[s.tile] += c; } // the new covers go on, the worn ones rot into the ground (the shelter's matter stays the same)
  s.cond = 1; return ''; }
