// ---------------------------------------------------------------- building, piece by piece
// A shelter is raised at a spot the player picks, by people with a name. Every pole, ridge, lashing and cover is one
// step: a builder takes the material from the pile, carries it over and puts it in place. What is missing is waited for
// while the gatherers fetch it. The ground around the spot matters (wind, damp, slope, shade), and so do the hands:
// practised builders work faster and what they make holds better in a storm; beginners learn beside them.
// A built shelter keeps the state of each covered face, so a storm opens one side and only that side has to be mended.
// Randomness here uses hash2, never R.rnd, so the world's dice stay the same.
//
// b.shelters: { uid, sid, name, x, y (where it stands, in tiles), tile, rot, parts, cov, fits, fc {face: how whole 0..1},
//   down {part id: fell over}, q (how well it was made), site, todo [steps still to do], tot, C, frame, places, warm, rain, cond }
// b.shBuild: { uid, own (the player chose the builders), hand {person id: {i, left}}, maker (who makes the missing parts) }: the shelter being worked on now
const SB = { hold: 3, worn: .7, m: .23, reach: 2.6, hearth: .5, near: 3.4, auto: 4, pace: 2.4, storm: [.07, .04, .15, .13], stormT: 9 }; // worn: below this a cover is shown as worn and can be mended; m: a metre in tiles; storm: chance per day by season; pace: how fast a pair of hands works
const sbTile = (R, x, y) => clamp(Math.floor(y), 0, R.S - 1) * R.S + clamp(Math.floor(x), 0, R.S - 1);
const sbById = (b, uid) => (b.shelters || []).find(s => s.uid === uid) || null;
function shNear(R, s, i) { return Math.hypot(s.x - i % R.S - .5, s.y - ((i / R.S) | 0) - .5) <= SB.near; } // close enough to a camp to be used from it
const shHere = (R, b) => (b.shelters || []).filter(s => shNear(R, s, b.camp));
// ------------------------------------------------------------------ turning a design, and the ground it stands on
function sbTurn(d, a) { // the same design, turned on the ground
  const c = Math.cos(a), s = Math.sin(a), T = (x, y) => [x * c - y * s, x * s + y * c], o = JSON.parse(JSON.stringify({ parts: d.parts, cov: d.cov || {}, fits: d.fits || [] })); if (!a) return o;
  for (const p of o.parts) { if (p.x != null) [p.x, p.y] = T(p.x, p.y); if (p.tx != null) [p.tx, p.ty] = T(p.tx, p.ty); if (p.x2 != null) [p.x2, p.y2] = T(p.x2, p.y2); for (const k of ['ap', 'a', 'b']) if (p[k]) [p[k][0], p[k][1]] = T(p[k][0], p[k][1]); }
  for (const f of o.fits) [f.x, f.y] = T(f.x, f.y); return o; }
function sbRadius(d) { let r = .8; for (const p of d.parts) for (const [x, y] of [[p.x, p.y], [p.x2, p.y2], p.a || [], p.b || []]) if (x != null) r = Math.max(r, Math.hypot(x, y)); return r; }
// what the ground is like: shield (from the west wind), damp, slope, shade; all 0..1
function sbSite(R, x, y) {
  const S = R.S, i = sbTile(R, x, y), tx = i % S, ty = (i / S) | 0, at = (dx, dy) => clamp(ty + dy, 0, S - 1) * S + clamp(tx + dx, 0, S - 1), e = R.elev[i], wood = j => R.type[j] === 0 ? clamp(R.bioC[j] / 20, 0, 1) : 0;
  const up = (dx, dy) => { const v = R.elev[at(dx, dy)] - e; return R.tall && Math.abs(v) > CLIFF ? 0 : v; }, g = Math.max(Math.abs(up(1, 0) - up(-1, 0)), Math.abs(up(0, 1) - up(0, -1))) / 2; // a rock wall beside it does not tilt the ground at its foot
  let shield = wood(i) * .25; for (let k = 1; k <= 3; k++) for (const dy of [-1, 0, 1]) { const j = at(-k, dy), w = (dy ? .5 : 1) / k * .28; shield += wood(j) * w + clamp((R.elev[j] - e) * 9, -.4, 1) * w; }
  let water = 0; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const j = at(dx, dy); if (R.type[j] !== 0 || (R.marsh && R.marsh[j]) || R.acc[j] >= CFG.BROOK_ACC) { const d = Math.hypot(tx + dx + .5 - x, ty + dy + .5 - y); water = Math.max(water, clamp(1.75 - d, 0, 1)); } }
  return { shield: clamp(shield, 0, 1), damp: clamp(water * .75 + clamp(R.soilW[i] / CFG.SOIL_CAP - .45, 0, 1) * .7, 0, 1), slope: clamp((g - .012) / .2, 0, 1), shade: clamp(wood(i) * .6 + (wood(at(1, 0)) + wood(at(0, 1)) + wood(at(1, 1)) + wood(at(-1, 0))) * .1, 0, 1) };
}
// why it cannot stand there ('' when it can)
function sbWhyNot(R, b, d, x, y, skip) {
  const S = R.S, i = sbTile(R, x, y), cx = b.camp % S + .55, cy = ((b.camp / S) | 0) + .45, r = sbRadius(d) * SB.m, wet = j => R.type[j] !== 0 || (R.marsh && R.marsh[j]) || R.acc[j] >= CFG.BROOK_ACC;
  if (pcOn(d)) return pcWhyNot(R, b, d, x, y, skip); if (x < 0 || y < 0 || x >= S || y >= S) return 'Outside the valley.';
  if (Math.hypot(x - cx, y - cy) > SB.reach) return 'Too far from the fire.';
  if (Math.hypot(x - cx, y - cy) < SB.hearth + r * .5) return 'Too close to the fire: sparks would set it alight.';
  if (wet(i)) return 'The ground is under water.'; for (let k = 0; k < 8; k++) if (R.type[sbTile(R, x + Math.cos(k * .785) * (r + .4), y + Math.sin(k * .785) * (r + .4))] !== 0) return 'Part of it would stand in the water.';
  for (const s of b.shelters || []) if (s.uid !== skip && Math.hypot(s.x - x, s.y - y) < (r + sbRadius(s) * SB.m) * .85) return 'Another shelter stands there.';
  if (R.tall) for (let k = 0; k < 8; k++) { const q = r + .2, j = sbTile(R, x + Math.cos(k * .785) * q, y + Math.sin(k * .785) * q); if (Math.abs(R.elev[j] - R.elev[i]) > CLIFF) return 'A rock wall runs through there.'; } // the face is drawn a little wider than the step
  if (sbSite(R, x, y).slope > .92) return 'Too steep to build on.'; return ''; }
const sbScore = g => g.shield + (1 - g.damp) * 1.1 + (1 - g.slope) * .6 + (1 - g.shade) * .35;
// where the band itself would put it, and which way it would turn it
function sbBest(R, b, d) { if (pcOn(d)) return pcBest(R, b, d);
  const S = R.S, cx = b.camp % S + .55, cy = ((b.camp / S) | 0) + .45; let best = null, bs = -1e9;
  for (const r of [.85, 1.05, 1.35, 1.75, 2.2]) for (let k = 0; k < 12; k++) { const x = cx + Math.cos(k * .5236) * r, y = cy + Math.sin(k * .5236) * r; if (sbWhyNot(R, b, d, x, y)) continue; const v = sbScore(sbSite(R, x, y)) - r * .12; if (v > bs) { bs = v; best = { x, y }; } }
  if (!best) return null; best.rot = sbBestTurn(d, b.caps); return best; }
function sbBestTurn(d, caps) { let br = 0, bw = 1e9; for (let k = 0; k < 8; k++) { const J = shJudge(sbTurn(d, k * Math.PI / 4), caps), v = J.windIn + k * .001; if (v < bw - .02) { bw = v; br = k * Math.PI / 4; } } return br; }
// ------------------------------------------------------------------ the steps
// a step: { t: part|cov|fit|raise|patch|level, need {item: n}, w: person-days, ph: order, st: 0 open, 1 in hand, 2 done, have: material already brought }
// The order in which the poles go up: first what stands on the ground, then what lies on it, then what leans on that. Nothing hangs in the air.
// here: the parts that stand already. Gives each new part its order (1 .. 4) and a group, so that poles that meet at one point go up one after the other
function sbOrder(here, parts) { const site = pcPart({ parts: here.concat(parts) }); here = here.filter(shWood); parts = parts.filter(p => p.k === 'tie' || shWood(p));
  const poleish = p => p.k === 'pole' || p.k === 'log', ends = p => poleish(p) ? [[p.x, p.y, 0], shTop(p)] : p.a[2] <= p.b[2] ? [p.a, p.b] : [p.b, p.a], up = here.filter(p => p.k !== 'tie'), out = new Map(), rises = p => { const [lo, hi] = ends(p); return hi[2] - lo[2] > .3; }, beams = parts.concat(here).filter(p => p.k === 'ridge' && !rises(p)); // a piece that rises stands or leans, a level one lies on two ends
  let wait = parts.filter(p => p.k !== 'tie'), level = 0; const lvl = new Map(), tops = [], group = p => { const q = ends(p)[1]; let i = tops.findIndex(t => shD3(t, q) < .4); if (i < 0) i = tops.push(q) - 1; return i; };
  const carried = q => q[2] < .25 || pcHolds(site, q) || up.some(o => o.k === 'hoop' ? [0, .25, .5, .75, 1].some(f => shD3(shHoopPt(o, f), q) < .4) : ends(o).some(e => shD3(e, q) < .4) || shSegDist(q, ...ends(o))[0] < .35);
  const rafter = p => { const [lo, t] = ends(p); if (Math.hypot(t[0] - lo[0], t[1] - lo[1]) < .3) return null; const on = beams.filter(r => shSegDist(t, r.a, r.b)[0] < .4); return on.length && !on.some(r => shD3(t, r.a) < .4 || shD3(t, r.b) < .4) ? on : null; }; // it leans on the middle of a beam, so the beam has to be there first
  const can = p => { if (p.k === 'hoop') return true; const [lo, hi] = ends(p); if (!carried(lo)) return false; if (!rises(p)) return carried(hi); const on = rafter(p); return !on || on.some(r => up.includes(r)); };
  while (wait.length) { let now = wait.filter(can); if (!now.length) now = wait.filter(poleish); if (!now.length) now = [wait.slice().sort((x, y) => Math.min(x.a[2], x.b[2]) - Math.min(y.a[2], y.b[2]))[0]]; // a frame nobody would build like this: the poles first, then the lowest beam
    for (const p of now) { lvl.set(p, level); up.push(p); } wait = wait.filter(p => !now.includes(p)); level++; }
  for (const [p, l] of lvl) out.set(p.id, { ph: 1 + 2.9 * l / Math.max(1, level), g: p.k === 'hoop' ? 0 : group(p) }); return out; }
// a pole that leans on nothing yet: someone holds it until the piece that meets it is up. Gives its id, or null
function sbLoose(s) { const T = (s.todo || []).filter(t => t.t === 'part' && t.st !== 2 && t.p.k !== 'tie').map(t => t.p); if (!T.length) return null;
  const seg = p => p.k === 'ridge' ? p.a[2] <= p.b[2] ? [p.a, p.b] : [p.b, p.a] : [[p.x, p.y, 0], shTop(p)], meets = (q, o) => o.k === 'hoop' ? [.25, .5, .75].some(f => shD3(shHoopPt(o, f), q) < .4) : shSegDist(q, ...seg(o))[0] < .4;
  for (let i = s.parts.length - 1; i >= 0; i--) { const p = s.parts[i]; if (!shWood(p) || p.k === 'hoop' || (s.down || {})[p.id]) continue; const [lo, hi] = seg(p); if (hi[2] < .3 || Math.hypot(hi[0] - lo[0], hi[1] - lo[1]) < .3) continue; // a straight post stands in its hole
    if (!pcHolds(pcPart(s), hi) && !s.parts.some(o => o !== p && shWood(o) && meets(hi, o)) && T.some(o => meets(hi, o))) return p.id; } return null; }
// beams that hang in the air: nothing that stands carries them. They come down again and wait their turn
function sbFloating(parts) { const site = pcPart({ parts }), up = parts.filter(p => p.k !== 'ridge' && shWood(p)), left = parts.filter(p => p.k === 'ridge'), on = q => q[2] < .25 || pcHolds(site, q) || up.some(o => o.k === 'hoop' ? [0, .25, .5, .75, 1].some(f => shD3(shHoopPt(o, f), q) < .4) : shSegDist(q, ...(o.k === 'ridge' ? [o.a, o.b] : [[o.x, o.y, 0], shTop(o)]))[0] < .4);
  const under = p => up.filter(o => { const t = o.k === 'hoop' ? shHoopPt(o, .5) : o.k === 'ridge' ? null : shTop(o); return t && shSegDist(t, p.a, p.b)[0] < .4 && shD3(t, p.a) >= .4 && shD3(t, p.b) >= .4; }).length; // it may also lie over the tops with its ends sticking out
  for (let go = true; go;) { go = false; for (const p of left.slice()) { const [lo, hi] = p.a[2] <= p.b[2] ? [p.a, p.b] : [p.b, p.a]; if (on(lo) && (hi[2] - lo[2] > .3 || on(hi)) || under(p) + (on(lo) || on(hi) ? 1 : 0) > 1) { up.push(p); left.splice(left.indexOf(p), 1); go = true; } } } return left; }
// a building begun before the order was right: what is still to be done gets the right one, and what hung in the air goes back to the pile beside it
function sbReorder(b, s) { const T = s.todo.filter(t => t.t === 'part'), air = sbFloating(s.parts).filter(p => T.some(t => t.st === 2 && t.p.id === p.id));
  if (air.length) { s.parts = s.parts.filter(p => !air.includes(p)); for (const t of T) if (air.some(p => p.id === t.p.id)) { t.st = 0; t.have = true; delete t.left; } s.v = (s.v || 0) + 1; sbRefresh(b, s); }
  const O = sbOrder(s.parts, T.filter(t => t.st !== 2).map(t => t.p)); for (const t of T) if (t.st !== 2 && O.has(t.p.id)) t.ph = O.get(t.p.id).ph; }
function sbSteps(from, d, caps, site) { // what has to be done to turn what stands (from) into d
  const F = shFrame(d, caps), out = [], has = new Set((from.parts || []).map(p => p.id)), add = o => out.push(Object.assign({ st: 0, need: {} }, o)), order = sbOrder(d.parts.filter(p => has.has(p.id)), d.parts.filter(p => !has.has(p.id))); let ties = d.parts.filter(p => p.k === 'tie' && has.has(p.id)).length;
  if (site && site.slope > .3) add({ t: 'level', w: .25 + site.slope * .7, ph: 0 }); // dig the floor flat first
  pcDigSteps(d, has, add); for (const p of d.parts) { if (has.has(p.id) || p.k === 'site' || p.k === 'dig') continue; const w = SH_WORK[p.k] || .3;
    if (p.k === 'tie') { add({ t: 'part', p, w, ph: 4, need: ties++ % 3 ? {} : { tie: 1 } }); continue; } // one length of cord lashes three joints
    add({ t: 'part', p, w, ph: order.get(p.id).ph, g: order.get(p.id).g, need: { [p.k === 'log' ? 'log' : p.k === 'ridge' ? p.m || 'pole' : 'pole']: 1 } }); }
  const laid = Object.assign({}, from.cov); if (has.size) shCarry(shParted(from.parts, d.parts, caps), laid);
  F.faces.slice().sort((a, c) => a.mid[2] - c.mid[2]).forEach(f => { const L = (d.cov || {})[f.key] || [], n0 = (laid[f.key] || []).length; for (let k = n0; k < L.length; k++) { const n = Math.max(1, Math.ceil(f.area / coverOf(L[k]).area)); add({ t: 'cov', key: f.key, m: L[k], n, w: .2 * n, ph: 5 + k, need: { [L[k]]: n } }); } });
  (d.fits || []).slice((from.fits || []).length).forEach(f => { const T = fitOf(f.f); if (T) add({ t: 'fit', f, w: T.work, ph: 10, need: Object.assign({}, T.need) }); });
  return out.sort((a, c) => a.ph - c.ph || (a.g || 0) - (c.g || 0)); }
// what mending takes: only the open or worn faces (all of them, or the ones asked for), and poles that fell
function sbMendSteps(s, caps, keys) {
  const out = [], add = o => out.push(Object.assign({ st: 0, need: {} }, o));
  if (!keys) { const down = s.parts.filter(p => (s.down || {})[p.id]), O = sbOrder(s.parts.filter(p => !down.includes(p)), down); for (const p of down) add({ t: 'raise', id: p.id, w: .3, ph: O.has(p.id) ? O.get(p.id).ph : 4, need: s.down[p.id] === 2 ? { [p.k === 'log' ? 'log' : p.k === 'ridge' ? p.m || 'pole' : 'pole']: 1 } : {} }); } // 2: burnt, so a new one is needed
  for (const f of shFrame({ parts: s.parts, cov: s.cov }, caps).faces) { const L = s.cov[f.key] || [], c = sbHeld(s, f.key); if (!L.length || c >= SB.worn || (keys && !keys.includes(f.key))) continue; const need = {}; let w = 0;
    for (const m of L) { const n = Math.max(1, Math.ceil(f.area / coverOf(m).area * (1 - c) * (c > 0 ? .6 : 1))); need[m] = (need[m] || 0) + n; w += .15 * n; }
    add({ t: 'patch', key: f.key, need, w, ph: 5 }); }
  if (!keys) (s.fits || []).forEach((x, i) => { const T = x.out && fitOf(x.f); if (T) add({ t: 'refit', id: 'fit' + i, x, w: T.work, ph: 10, need: Object.assign({}, T.need) }); }); // a fire pit that cracked is built up again
  return out; }
const sbHeld = (s, k) => s.fc && s.fc[k] != null ? s.fc[k] : 1;
function sbNeed(todo) { const n = {}; for (const t of todo || []) if (t.st !== 2 && !t.have) for (const k in t.need) n[k] = (n[k] || 0) + t.need[k]; return n; }
function sbHave(b, k) { if (k === 'tie') { return supHeld(b, k); } return b.items[k] || 0; }
function sbLack(b, todo) { const n = sbNeed(todo), out = {}; for (const k in n) if (sbHave(b, k) < n[k]) out[k] = Math.ceil(n[k] - sbHave(b, k)); return out; }
const sbItemWord = (b, k) => k === 'tie' ? 'lashing' : itemName0(b, k).toLowerCase();
const sbCount = (b, k, n) => k === 'pole' ? `${n} ${n === 1 ? 'pole' : 'poles'}` : `${n} ${sbItemWord(b, k)}`;
const sbName = s => s.name || 'the shelter';
// ------------------------------------------------------------------ starting, adding on, mending
function shStartBuild(R, b, d, at) {
  if (shState(d) !== 'yes') return 'The council has to accept this shelter first.';
  if (b.trek) return 'They are still walking. Wait until they have made camp.';
  if (d.ext) return sbExtend(R, b, d);
  at = at || sbBest(R, b, d); if (!at) return PC_NONE[pcOn(d)] || 'There is no good ground for it near the fire.';
  const why = sbWhyNot(R, b, d, at.x, at.y); if (why) return why;
  const plan = sbTurn(d, at.rot || 0), site = pcOn(d) ? pcSite(R, pcOn(d), at.x, at.y) : sbSite(R, at.x, at.y), s = sbFound(R, b, d, plan, at, site); if (!s) return 'There is nothing to build yet.';
  const todo = s.todo, lack = sbLack(b, todo); msg(R, `Your people start raising ${sbName(s)}, ${todo.length} pieces in all.${Object.keys(lack).length ? ' The gatherers fetch what is missing.' : ''}`, 'info'); return ''; }
// the work on a new building begins: plan is the design d as it is turned on the ground
function sbFound(R, b, d, plan, at, site = sbSite(R, at.x, at.y)) { const todo = sbSteps({}, plan, b.caps, site); if (!todo.length) return null;
  const s = { uid: (b.shUid = (b.shUid || 0) + 1), sid: d.id, name: d.name || '', x: at.x, y: at.y, tile: sbTile(R, at.x, at.y), rot: at.rot || 0, day: R.day, parts: [], cov: {}, fits: [], fc: {}, down: {}, q: 0, qn: 0, site, todo, tot: todo.length, areas: 1, plan: plan.parts, bring: plan.fits.filter(x => !fitOf(x.f)), want: JSON.parse(JSON.stringify({ parts: plan.parts, cov: plan.cov, fits: plan.fits })), C: 0, frame: 1, cond: 1, places: 0, warm: 0, rain: 0, isNew: true, here: true, fw: 1 };
  pcStart(R, b, s, todo); if (d.parts.some(p => p.k === 'tie')) s.loose = shJudge({ parts: plan.parts.filter(p => p.k !== 'tie'), cov: plan.cov }, b.caps).stands;
  (b.shelters = b.shelters || []).push(s); sbQueue(R, b, s); return s; }
function sbExtend(R, b, d) { const s = sbById(b, d.ext); if (!s) return 'That shelter is gone.'; if (!shNear(R, s, b.camp)) return 'That shelter stands at another camp.'; if (s.todo && s.todo.length) return 'They have to finish the work on it first.';
  if (s.burn) return 'It is burning!'; if (!shJudge(d, b.caps).stands) return 'It would not stand like this.'; const todo = sbSteps(s, d, b.caps, null); if (!todo.length) return 'There is nothing new to build on it.';
  s.todo = todo; s.tot = todo.length; s.isNew = false; s.ext = true; if (d.name) s.name = d.name; b.shDesigns = shDesigns(b).filter(x => x !== d); sbQueue(R, b, s); msg(R, `Your people start adding on to ${sbName(s)}.`, 'info'); return ''; }
// a copy of a standing shelter to draw on: what stands stays, the rest can be added
function sbExtendDesign(R, b, s, who) { const old = shDesigns(b).find(x => x.ext === s.uid); if (old) return old; const c = JSON.parse(JSON.stringify({ parts: s.parts, cov: s.cov, fits: s.fits }));
  const d = { id: (b.shN = (b.shN || 0) + 1), parts: c.parts, cov: c.cov, fits: c.fits, nid: Math.max(0, ...c.parts.map(p => p.id)), who, made: R.day, areas: 1, ext: s.uid, name: s.name, base: { parts: c.parts.map(p => p.id), cov: Object.fromEntries(Object.entries(c.cov).map(([k, L]) => [k, L.length])), fits: c.fits.length } }; shDesigns(b).push(d); return d; } // things to put in or take out go straight into the building (fitSync)
function shMend(R, b, s, keys) { if (s.strip) return 'They are taking it down.'; if (!shNear(R, s, b.camp)) return 'That shelter stands at another camp.'; if (s.burn) return 'It is burning!'; const st = sbMendSteps(s, b.caps, keys).filter(n => !(s.todo || []).some(o => o.t === n.t && o.st !== 2 && (n.key ? o.key === n.key : o.id === n.id))); if (!st.length) return 'Nothing on it needs mending.';
  const going = s.todo && s.todo.length; s.todo = (s.todo || []).concat(st); s.tot = going ? s.tot + st.length : st.length; if (!going) { s.isNew = false; s.ext = false; } sbQueue(R, b, s); return ''; }
function sbQueue(R, b, s) { if (!b.shBuild) sbTake(R, b, s); }
function sbTake(R, b, s) { sbStop(R, b); b.shBuild = { uid: s.uid, own: false, hand: {}, day: R.day }; }
// the work stops for now: hands are freed, what was brought stays there, the wish list goes back to what it was
function sbStop(R, b) { const B = b.shBuild; if (!B) return; const s = sbById(b, B.uid); if (s) for (const t of s.todo || []) if (t.st === 1) t.st = 0; if (!b.trek) for (const id in B.get) sbBring(R, b, id); b.shBuild = null;
  supWish(b, {}); b.sup = null;
  for (const p of b.people) if (p.ord && p.ord.kind === 'build') endOrder(R, b, p, true); }
// ------------------------------------------------------------------ the builders
const sbBuilders = b => b.people.filter(p => p.ord && p.ord.kind === 'build');
const sbXp = p => (p.xp || {}).build || 0;
const sbSkill = p => clamp(sbXp(p) / WISE_XP, 0, 1); // 0 has never built .. 1 a lifetime of it
function sbQuality(p, team) { const m = sbMaster(p, team); return clamp(.36 + .5 * Math.sqrt(sbSkill(p)) + (enl(p, 'build') ? .14 : 0) + (m ? .1 * sbSkill(m) + .05 : 0), .3, 1); }
function sbMaster(p, team) { let m = null; for (const q of team) if (q !== p && sbXp(q) > sbXp(p) + 4 && (!m || sbXp(q) > sbXp(m))) m = q; return m; } // who they learn from here
function sbAdd(R, b, p, auto) { const B = b.shBuild; if (!B) return 'Nothing is being built.'; if (p.ord && p.ord.kind === 'build') return ''; const why = giveOrder(R, b, p, { kind: 'build', idx: -1, auto: !!auto }); if (why) return why; if (!auto) B.own = true; return ''; }
function sbDrop(R, b, p) { const B = b.shBuild; if (B) { B.own = true; sbLetGo(R, b, p); } if (p.ord && p.ord.kind === 'build') endOrder(R, b, p, true); }
function sbLetGo(R, b, p) { sbBring(R, b, p.id); const B = b.shBuild, h = B && B.hand[p.id]; if (!h) return; const s = sbById(b, B.uid), t = s && s.todo[h.i]; if (t && t.st === 1) { t.st = 0; t.left = h.left; } delete B.hand[p.id]; }
// left to themselves, whoever has nothing else to do comes to help; if nobody is free, the best builder among the gatherers does it
function sbAutoCrew(R, b, s) {
  const B = b.shBuild; if (B.own) return; if (b.hutPack && s.strip) return hutCrew(R, b); if (s.moved && s.isNew && b.fed > .5 && sbCanWork(b, s)) return hutCrew(R, b, .5); /* a roof first: half the camp helps to put up what they brought */ const team = sbBuilders(b), open = s.todo.filter(t => t.st !== 2).length, making = !!supReady(b) && B.maker != null, can = sbCanWork(b, s), out = Object.keys(sbGets(b)).length > 0, want = !can && !out && !sbWanted(R, b, s).length ? (making ? 1 : 0) : b.fed < .8 ? 1 : Math.min(SB.auto, 1 + Math.ceil(open / 5)); // nothing to put up and nothing to fetch: they go back to their day
  if (making) team.sort((x, y) => (y.id === B.maker) - (x.id === B.maker)); while (team.length > want) { const p = team.pop(); sbLetGo(R, b, p); endOrder(R, b, p, true); }
  if (team.length >= want) return; assignRoles(b); const fit = p => p.age >= 12 && p.health > .4 && p.mode !== 'order' && p.mode !== 'pin', by = (x, y) => sbXp(y) + aptScore(y, 'build') * 3 - sbXp(x) - aptScore(x, 'build') * 3;
  for (const p of b.people.filter(p => fit(p) && p.role === 'idle').sort(by).slice(0, want - team.length)) { sbAdd(R, b, p, true); team.push(p); }
  while (team.length < Math.min(2, want)) { assignRoles(b); const spare = b.jobs.gather > 1 || !team.length || !can, p = b.people.filter(p => fit(p) && ((p.role === 'gather' && spare) || (p.role === 'craft' && !b.queue.length))).sort(by)[0] || (can && b.jobs.forage > 2 && b.fed > .85 ? b.people.filter(p => fit(p) && p.role === 'forage').sort(by)[0] : null); if (!p) break; sbAdd(R, b, p, true); team.push(p); } }
// ---- which wood goes where: the springiest saplings are bent into arches, the stiffest stand straight. Stiff wood takes longer to bend and may snap;
// a springy arch gives with the wind. A part remembers its tree (p.sp); without one the wood is an ordinary sapling
const ARCH = { flex: .6, snap: .58, tries: 2 }; // flex: when the tree is not known; snap: stiffer than this may break; tries: how many break at most before one holds
const archFlex = sp => WOODS[sp] ? WOODS[sp].flex : ARCH.flex;
function archPick(b, bend) { let best = null; for (const o of lotList(b, 'pole')) if (o.n >= .99 && WOODS[o.sp] && (!best || (archFlex(o.sp) - archFlex(best)) * (bend ? 1 : -1) > 0)) best = o.sp; return best; }
function archTake(b, s, t) { const p = t.p || (t.t === 'raise' && s.parts.find(q => q.id === t.id)); if (!p || !t.need.pole) return; const sp = archPick(b, p.k === 'hoop'); if (sp) { p.sp = sp; const L = b.lots.pole[sp]; L.n = Math.max(0, L.n - 1); } else delete p.sp; if (p.k === 'hoop') t.w = SH_WORK.hoop * (1 + Math.max(0, .8 - archFlex(p.sp))); }
const archRisk = (sp, p, skill) => clamp((ARCH.snap - archFlex(sp)) * 1.3 * clamp(1.4 / (Math.hypot(p.x2 - p.x, p.y2 - p.y) || 1), .8, 1.5) * (1 - .5 * skill), 0, .5); // a narrow arch bends it further
function archSnaps(R, b, s, t, w) { const p = t.p; if (t.t !== 'part' || p.k !== 'hoop' || (t.broke || 0) >= ARCH.tries || hash2(R.day + p.id * 7, s.uid + (t.broke || 0), 531) >= archRisk(p.sp, p, sbSkill(w))) return false;
  t.broke = (t.broke || 0) + 1; R.litC[s.tile] += t.C; s.C -= t.C; b.C -= t.C; t.C = 0; t.have = false; delete t.left; t.st = 0; msg(R, `The sapling snapped while ${nameOf(R, w)} was bending it: ${archName(p.sp)} is too stiff for arches. They look for another one.`, 'warn'); return true; }
const archName = sp => WOODS[sp] ? WOODS[sp].name.replace(/\s*\(.*\)/, '').toLowerCase() : 'this wood';
// what an arch would be made of today: the springiest sapling in the pile, or else of the trees around the camp
function archWood(R, b) { return archPick(b, true) || woodMix(R, b.camp).filter(([, f]) => f > .12).map(([k]) => k).sort((x, y) => archFlex(y) - archFlex(x))[0] || null; }
const archSays = sp => archFlex(sp) >= .7 ? 'bends easily and gives with the wind' : archFlex(sp) >= ARCH.snap ? 'bends well enough' : 'stiff, it may snap while they bend it';
// is there a step that can be done with what lies in the pile (or one already in hand)
function sbCanWork(b, s) { if (s.todo.some(t => t.st === 1)) return true; const open = s.todo.filter(t => t.st !== 2), ph = Math.min(...open.map(t => sbPh(b, s, t))); return open.some(t => sbPh(b, s, t) === ph && sbReady(b, t)); }
// older designs are made through the makers' queue: the builder who makes the missing part lends the hands
function sbMaking(b) { const B = b.shBuild, m = B && B.wait === 'stuff' && supReady(b); return m && m.w.d ? Math.max(1, sbBuilders(b).filter(p => p.id === B.maker).length) : 0; }
// ---- nobody stands about while something is missing: builders with nothing to put up go and get it, load by load
// B.get[id] = { k: material, i: the spot, n: picked so far, day: when they left, far: ticks the walk takes } or { job: 'hunt' or 'food', day }
const SB_GET = { walk: 1.25, stay: 3, max: 14 }; // walk: ticks per tile there and back; stay: ticks at the spot at least; max: then they come home with what they have
const sbGets = b => (b.shBuild && b.shBuild.get) || {};
// what the building lacks and hands can fetch: [{ k, n, w: how much work it is, i, d }], what is needed first at the front
function sbWanted(R, b, s) {
  const S = b.sup, G = sbGets(b), out = []; if (!S || !S.gather) return out; const open = s.todo.filter(t => t.st !== 2), ph = Math.min(...open.map(t => sbPh(b, s, t))), now = sbLack(b, open.filter(t => sbPh(b, s, t) === ph));
  for (const k in S.gather) { let n = S.gather[k] - (b.items[k] || 0); for (const id in G) if (G[id].k === k) n -= Math.max(G[id].n, armful(b, k) * .5); if (n <= 0 || !GATHER[k] || gatherBlock(R, b, k, b.caps || {})) continue;
    const [i, d] = matNear(R, b.camp, k, 14); if (i >= 0) out.push({ k, n, i, d, w: n / Math.max(.01, sbGetRate(b, k, d)) * (now[k] ? 5 : 1) }); }
  return out.sort((x, y) => y.w - x.w); }
function sbGetRate(b, k, d) { return GATHER[k].rate * GATHER_PACE * handSlow(b, k) / (1 + d / 4) * (b.waterF || 1) * (!bkFits(k) && bkTied(b) ? 1.25 : 1); }
function sbSend(R, b, s, p) { const B = b.shBuild, w = sbWanted(R, b, s)[0]; B.get = B.get || {};
  if (w) { B.get[p.id] = { k: w.k, i: w.i, n: 0, day: R.day, far: w.d * SB_GET.walk, d: w.d }; return true; }
  if (!B.own) return false; // left to themselves they go back to their day instead (sbAutoCrew, supHunters)
  if (b.sup && Object.keys(b.sup.hunt || {}).length && R.herds.some(h => h.kind !== 'mammoth' && h.C > .02 && dist(R, h.idx, b.camp) <= 30)) { B.get[p.id] = { job: 'hunt', day: R.day }; return true; }
  if (sbCanWork(b, s)) return false;
  for (const k in b.wish) { if (b.wish[k] <= (b.items[k] || 0) || !GATHER[k] || gatherBlock(R, b, k, b.caps || {})) continue; const [i, d] = matNear(R, b.camp, k, 14); if (i >= 0) { B.get[p.id] = { k, i, n: 0, day: R.day, far: d * SB_GET.walk, d }; return true; } } // nothing for the building can be had now: whatever else the camp is short of
  B.get[p.id] = { job: 'food', day: R.day }; return true; } // or they look for food meanwhile
// they put down what they have: only now it leaves the land and lies at camp
function sbBring(R, b, id) { const B = b.shBuild, g = B && B.get && B.get[id]; if (!g) return; delete B.get[id]; if (g.job || !(g.n > 0)) return;
  const n = takeFromWorld(R, g.k, g.i, g.n) || takeFromWorld(R, g.k, g.i, g.n / 4); if (!(n > 0)) return; addItem(b, g.k, n); b.known[g.k] = 1; haulAdd(R, b, 'build' + id, g.k, n); if (typeof lotAdd === 'function') lotAdd(R, b, g.k, g.i, n); }
// one tick out there (called with the other gatherers in band.js)
function sbGetStep(R, b, wear) { const G = sbGets(b);
  for (const id in G) { const g = G[id], p = b.people.find(p => p.id === +id); if (g.job || !p) continue; if (nightTick(R)) { g.slept = (g.slept || 0) + 1; continue; } const t = R.day - g.day - (g.slept || 0), lack = Math.max(((b.sup && b.sup.gather) || {})[g.k] || 0, b.wish[g.k] || 0) - (b.items[g.k] || 0);
    g.n += WORK_DAY * sbGetRate(b, g.k, g.d) * workerSkill(p, g.k === 'log' || g.k === 'pole' ? 'wood' : 'gather', b); xp(p, 'gather', .02 * xpMult(p, 'gather')); for (const c in GATHER[g.k].need || {}) wear(c);
    const full = Math.min(armful(b, g.k, p), srcRoom(R, g.i, g.k)); if (g.n >= full) g.n = full;
    if (t >= g.far + SB_GET.stay && (g.n >= full || !(lack > g.n)) || t >= g.far + SB_GET.max) sbBring(R, b, id); } }
const sbOutFor = (b, job) => { const G = sbGets(b); return b.people.filter(p => G[p.id] && G[p.id].job === job); };
// a frame of many poles holds itself up: with no cord to be had it is covered first, and lashed when there is some
const sbPh = (b, s, t) => s.loose && t.t === 'part' && t.p.k === 'tie' && !sbReady(b, t) ? 99 : t.ph;
function sbReady(b, t) { if (t.have) return true; for (const k in t.need) if (sbHave(b, k) < t.need[k]) return false; return true; }
// one tick of work on the shelter in hand
function sbWork(R, b) {
  let B = b.shBuild, s = B && sbById(b, B.uid);
  if (b.trek) { if (B) { const left = s && s.todo.length && s.isNew; sbStop(R, b); if (left) msg(R, `The half-built ${s.name || 'shelter'} was left behind. If the band comes back in time, they can finish it.`, 'warn'); } return; }
  if (B && (!s || !shNear(R, s, b.camp))) { sbStop(R, b); B = null; }
  if (!B) { const n = shHere(R, b).find(s => s.todo && s.todo.length); if (!n) return; sbTake(R, b, n); B = b.shBuild; s = n; } // the next one that waits, or one left unfinished here before
  if (s.burn) return; // first the fire has to go out
  if (nightTick(R)) return; // it is dark: they sleep (watch.js)
  if (s.ordV !== 1) { s.ordV = 1; for (const id in B.hand) { const h = B.hand[id], t = s.todo[h.i]; if (t && t.st === 1 && t.t === 'part') { t.st = 0; t.left = h.left; delete B.hand[id]; } } sbReorder(b, s); } // whoever was putting up a beam lets go of it, the posts come first
  if (R.day % 3 === 0 || R.day === B.day) { sbAutoCrew(R, b, s); }
  const crew = sbBuilders(b); for (const id in B.get) if (!crew.some(p => p.id === +id)) sbBring(R, b, id); else if (B.get[id].job && (R.day - B.get[id].day > (B.get[id].job === 'food' ? 9 : TICKS_PER_DAY) || sbCanWork(b, s) || (B.get[id].job === 'hunt' && !Object.keys((b.sup || {}).hunt || {}).length))) delete B.get[id];
  const team = crew.filter(p => !sbGets(b)[p.id]); // who is here; the others are out for material
  for (const id in B.hand) if (!team.some(p => p.id === +id)) { const h = B.hand[id], t = s.todo[h.i]; if (t && t.st === 1) { t.st = 0; t.left = h.left; } delete B.hand[id]; } // someone was called away
  const loose = sbLoose(s), was = B.hold; B.hold = null; if (loose != null && team.length > 1) { const q = was && team.find(p => p.id === was.pid) || team.find(p => p.id === B.lastBy && !B.hand[p.id]) || team.find(p => !B.hand[p.id]); if (q) { B.hold = { id: loose, pid: q.id, t: was && was.id === loose ? was.t : R.day }; team.splice(team.indexOf(q), 1); team.push(q); } }
  B.wait = ''; let busy = 0;
  for (const p of team) { if (B.hold && B.hold.pid === p.id) { if (busy) continue; B.hold = null; } // the one who holds the pole keeps holding while the others work; with nobody else at it they prop it up and go on
    let left = (loose != null && team.length === 1 ? .75 : 1) * workerSkill(p, 'build', b) * (p.health < .5 ? .6 : 1) * (.85 + .05 * aptScore(p, 'build')) * SB.pace * WORK_DAY / TICKS_PER_DAY * pcCraft(s, team); const m = sbMaster(p, team);
    for (let guard = 0; guard < 6 && left > 0; guard++) { let h = B.hand[p.id];
      if (!h) { const ph = Math.min(...s.todo.filter(t => t.st !== 2).map(t => sbPh(b, s, t))), i = s.todo.findIndex(t => t.st === 0 && sbPh(b, s, t) === ph && sbReady(b, t)); if (i < 0) break; const t = s.todo[i]; t.st = 1;
        if (!t.have) { let C = 0; for (const k in t.need) { const it = k === 'tie' ? shTieItem(b) : k; C += itemC(b, it) * useItem(b, it, t.need[k]); } b.C += C; t.C = C; archTake(b, s, t); if (t.t === 'patch') sbSwap(R, b, s, t); else s.C += C; t.have = true; } // still the band's matter, now standing on the ground
        h = B.hand[p.id] = { i, left: t.left != null ? t.left : t.w }; }
      const d = Math.min(left, h.left); h.left -= d; left -= d; busy++;
      xp(p, 'build', d * 1.1 * xpMult(p, 'build') * (B.own ? 1.4 : 1) * (m ? 1.8 : 1)); // learning beside someone who knows goes much faster
      if (h.left <= 1e-6 && B.hold && R.day - B.hold.t < SB.hold) { h.left = 1e-5; break; } // it takes a moment to bring the next pole to the one that is held
      if (h.left <= 1e-6) { const t = s.todo[h.i]; delete B.hand[p.id]; if (archSnaps(R, b, s, t, p)) continue; t.st = 2; B.last = R.day; B.lastBy = p.id; sbDone(R, b, s, t, sbQuality(p, team) * (.5 + .5 * pcCraft(s, team)), p); if (t.t === 'part' && team.length > 1 && !B.hold && sbLoose(s) === t.p.id) { B.hold = { id: t.p.id, pid: p.id, t: R.day }; break; } } } }
  { const T = s.todo.filter(t => t.st === 0), ph = Math.min(...T.map(t => sbPh(b, s, t))), more = T.some(t => sbPh(b, s, t) === ph && sbReady(b, t)), m = supReady(b); if (!more) for (const p of team) if (!B.hand[p.id] && !(B.hold && B.hold.pid === p.id) && !(m && B.maker === p.id)) sbSend(R, b, s, p); }
  if (!busy) { const open = s.todo.filter(t => t.st !== 2), l = sbLack(b, open), k = Object.keys(l)[0]; B.wait = k && !sbCanWork(b, s) ? 'stuff' : !crew.length ? 'hands' : ''; }
  const left = s.todo.filter(t => t.st !== 2); if (left.length && left.every(t => sbPh(b, s, t) === 99) && b.sup && b.sup.top.tie && b.sup.top.tie.how === 'no') { s.todo = s.todo.filter(t => t.st === 2); msg(R, `There is no cord to lash the tops of ${sbName(s)}. It stands, but it will sway in a storm.`, 'warn'); }
  if (s.todo.every(t => t.st === 2)) return sbFinish(R, b, s, crew);
  if (s.moved && B.wait === 'stuff' && !B.own) { const n = shHere(R, b).find(x => x !== s && x.moved && !x.strip && x.todo && x.todo.length && sbCanWork(b, x)); if (n) sbTake(R, b, n); } } // huts they brought along: first the one they have everything for
// fresh covers go on a worn face: the worn ones rot into the ground (after a storm there is nothing left to take off)
function sbSwap(R, b, s, t) { const c = sbHeld(s, t.key); if (c > 0) { const out = Math.min(t.C, s.C); s.C += t.C - out; R.litC[s.tile] += out; b.C -= out; } else s.C += t.C; }
function sbDone(R, b, s, t, q, p) {
  if (TD_STEP[t.t]) return tdDone(R, b, s, t); // taking it down (homes.js)
  if (t.t === 'part') { const was = s.parts.slice(); s.parts.push(t.p); if (t.p.k !== 'tie' && Object.keys(s.cov).length) shCarry(shParted(was, s.parts, b.caps), s.cov, s.fc); } else if (t.t === 'walk') s.walk = 1; else if (t.t === 'dig') pcDug(s, t); else if (t.t === 'cov') { (s.cov[t.key] = s.cov[t.key] || []).push(t.m); if (s.cov[t.key].length === 1) s.fc[t.key] = 1; } else if (t.t === 'fit') { s.fits.push(t.f); madeLight(R, b, s, t.f, t.C); } else if (t.t === 'refit') { t.x.out = 0; madeLight(R, b, s, t.x, t.C); }
  else if (t.t === 'raise') delete s.down[t.id]; else if (t.t === 'patch') s.fc[t.key] = 1;
  s.q = (s.q * s.qn + q) / (s.qn + 1); s.qn++; s.v = (s.v || 0) + 1; s.by = s.by || {}; s.by[p.id] = (s.by[p.id] || 0) + 1; if (t.t !== 'level') sbRefresh(b, s); }
function sbFinish(R, b, s, team) {
  if (s.strip) return tdFinish(R, b, s);
  const wasNew = s.isNew, ext = s.ext; s.todo = []; s.tot = 0; s.isNew = s.ext = false; s.plan = null; delete s.want; if (s.bring) { s.fits.push(...s.bring); s.bring = null; } sbRefresh(b, s); sbStop(R, b); const names = team.map(p => nameOf(R, p)), who = names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0] || 'Your people';
  const role = shopRole(b, s), shop = role === 'house' ? '' : ROLES[role].name; if (!wasNew && !ext) { msg(R, `${who} mended ${sbName(s)}.`, 'good'); return; }
  msg(R, `${who} finished ${sbName(s)}${shop ? `: a ${shop.toLowerCase()}. Those who work at it there work faster and better, and learn more` : `: room for ${s.places} to sleep dry`}.`, 'good');
  if (wasNew) pcLearn(R, b, s, team); if (wasNew) for (const p of team) { lifeLog(R, p, `Helped to build ${sbName(s)}.`); moodFx(R, p, .12, TICKS_PER_DAY * 3, 'built'); } }
// ------------------------------------------------------------------ living in it: how it does now, wear, storms
function sbAlive(s) { return { parts: s.parts.filter(p => !(s.down || {})[p.id]), cov: s.cov, fits: s.fits, fc: s.fc }; }
function sbRefresh(b, s) { const J = shJudge(sbAlive(s), b.caps, s.site), g = s.site || { damp: 0, shade: 0 }; let a = 0, c = 0; for (const f of J.F.faces) if ((s.cov[f.key] || []).length) { a += f.area; c += f.area * sbHeld(s, f.key); }
  s.cond = a ? c / a : 1; s.rain = J.rain; s.windIn = J.windIn; s.wob = J.wob; s.warm = clamp(J.warm * (1 - .25 * g.damp) * (1.08 - .16 * g.shade), 0, 1); s.stands = J.stands;
  s.places = J.rain >= .3 ? Math.max(0, Math.round(J.sleepers * Math.min(1, J.rain / .8)) - Math.floor((s.fits || []).length / 2)) : 0; if (s.burn || s.strip) s.places = 0; s.dur = shDur(s); }
function shPlacesAt(R, b, i) { let n = 0; for (const s of b.shelters || []) if (shNear(R, s, i)) n += s.places; return n; }
// how much a night inside warms, against sleeping in the open: .6 in an ordinary shelter, more in a tight one out of the wind
function sbWarmth(R, b) { if (R.cave && R.cave[b.camp]) return .6; let n = 0, w = 0; for (const s of shHere(R, b)) { n += s.places; w += s.places * s.warm; } return n ? clamp(.4 + .5 * w / n, .4, .7) : .6; }
// which side of the shelter a face is on, seen from the wind
function sbSide(J, f) { const c = J.hull.length ? [J.hull.reduce((a, p) => a + p[0], 0) / J.hull.length, J.hull.reduce((a, p) => a + p[1], 0) / J.hull.length] : [0, 0], d = [f.mid[0] - c[0], f.mid[1] - c[1]], l = Math.hypot(...d) || 1; return (d[0] * SH_WEST[0] + d[1] * SH_WEST[1]) / l; } // 1 faces the wind, -1 away from it
const sbSideName = v => v > .5 ? 'the windward side' : v < -.5 ? 'the sheltered side' : 'a flank';
const SB_GRIP = { hide: .74, bark: .6, reed: .5, grass: .42, stick: .4, pole: .95 }; // how well a cover holds on in the wind
function sbRip(R, b, s, key) { if (!(sbHeld(s, key) > 0)) return; const f = shFrame({ parts: s.parts, cov: s.cov }, b.caps).faces.find(f => f.key === key); let C = 0; if (f) for (const m of s.cov[key] || []) C += Math.max(1, Math.ceil(f.area / coverOf(m).area)) * itemC(b, m);
  C = Math.min(C, s.C); s.C -= C; b.C -= C; R.litC[s.tile] += C; s.fc[key] = 0; } // blown away: it rots somewhere in the grass
function sbStorm(R, b, W) {
  for (const s of b.shelters || []) { const near = shNear(R, s, b.camp), g = s.site || { shield: 0 }, J = shJudge(sbAlive(s), b.caps, g), wind = W * (1 - .65 * g.shield); let torn = [], worn = 0;
    J.F.faces.forEach((f, n) => { const L = s.cov[f.key] || []; if (!L.length || !(sbHeld(s, f.key) > 0)) return; const v = sbSide(J, f), top = L[L.length - 1], hold = Math.max(...L.map(m => (MADE.cov[m] || {}).kind === 'net' ? MADE.cov[m].grip : 0), SB_GRIP[top] || coverOf(top).grip || .4) + .07 * Math.min(2, L.length - 1) + .45 * ((s.q || .5) - .5) - .25 * (1 - sbHeld(s, f.key));
      const m = wind * (.5 + .6 * Math.max(0, v)) - hold + (hash2(R.day + n, s.uid, 511) - .5) * .3; if (m > .12) { sbRip(R, b, s, f.key); torn.push(v); } else if (m > 0) { s.fc[f.key] = sbHeld(s, f.key) * .6; worn++; } });
    let fell = 0; const hold = .55 + .45 * (s.q || .5) - (J.wob ? .2 : 0); if (wind > hold) for (const p of s.parts) if (shWood(p) && !s.down[p.id] && fell < 2 && hash2(p.id, R.day, 512) < (wind - hold) * 1.6 * (p.k === 'hoop' ? clamp(1.6 - archFlex(p.sp), .6, 1.3) : 1)) { s.down[p.id] = 1; fell++; }
    if (!torn.length && !worn && !fell) continue; s.v = (s.v || 0) + 1; sbRefresh(b, s); if (!near) continue; s.hit = R.day;
    msg(R, torn.length ? `The storm tore ${sbName(s)} open on ${sbSideName(Math.max(...torn))}. The rain comes in there until someone mends it.` : fell ? `The storm knocked down part of the frame of ${sbName(s)}.` : `The storm pulled at the covers of ${sbName(s)}. It still holds, but it is worn.`, 'warn'); } }
function shStep(R, b) {
  madeOf(b); if (R.day % TICKS_PER_DAY === 1) madeLearn(b);
  pcStep(R, b); for (const s of b.shelters || []) s.here = !b.trek && shNear(R, s, b.camp); // can it be used from today's camp
  supStep(R, b); hutStep(R, b); sbWork(R, b); wfBand(R, b); fbStep(R, b); fhStep(R, b); const tick = R.day % TICKS_PER_DAY, W = b.storm;
  // storms come from the west, most often in autumn and winter
  if (tick === 9 && hash2(R.day, 501, R.seed) < SB.storm[seasonOf(R)]) { b.storm = { day: R.day, w: .45 + .6 * hash2(R.day, 502, R.seed) }; msg(R, b.storm.w > .8 ? 'A heavy storm comes in from the west.' : 'The wind picks up: a storm from the west.', 'warn'); }
  if (W && R.day === W.day + 4) sbStorm(R, b, W.w); if (W && R.day > W.day + SB.stormT) b.storm = null;
  if (!b.shelters || !b.shelters.length) return homesStep(R, b); const night = tick === DUSK_TICK; if (night) shopEvening(R, b);
  shWear(R, b); homesStep(R, b); }
// covers wear with every night slept under them, faster on damp ground and where the work was poor; empty shelters fall apart and return to the soil
function shWear(R, b) { const tick = R.day % TICKS_PER_DAY, night = tick === DUSK_TICK;
  for (const s of b.shelters) { const here = s.here, g = s.site || { damp: 0 }, soft = (1 + .7 * g.damp) * (1.35 - .7 * (s.q || .5));
    let w = 0; if (here) { if (night) w = Math.min(b.people.length, s.places) / (s.places * 90 * s.dur + 1) * soft; } else { w = 1 / 400; s.frame -= pcOn(s) === 'rock' ? 0 : 1 / 1500; }
    if (w) { let i = 0; for (const k in s.cov) { const c = sbHeld(s, k); if (c > 0) { s.fc[k] = Math.max(0, c - w * (.6 + .8 * hash2(i, s.uid, 521))); if (!(s.fc[k] > 0)) { s.fc[k] = 1e-9; sbRip(R, b, s, k); s.v = (s.v || 0) + 1; } } i++; } }
    if (night || (!here && tick === 0)) { sbRefresh(b, s); if (here && !s.burn && s.cond < .5 && !s.warned && !(s.todo || []).length) { s.warned = true; msg(R, `The covers of ${sbName(s)} are wearing thin. Click it on the map to see where it leaks.`, 'warn'); } if (s.cond > .8) s.warned = false; } }
  for (const s of b.shelters.filter(s => s.frame <= 0)) { R.litC[s.tile] += s.C; b.C -= s.C; }
  b.shelters = b.shelters.filter(s => s.frame > 0); }
if (typeof module !== 'undefined') module.exports = { shStartBuild, shStep, shMend };
