// ---------------------------------------------------------------- the evening, the night and the morning, for the eye
// In the last light everybody comes home, puts down what they carry and sits by the fire. After the talk they go to their own
// beds: in the building where they live (its covers turn see-through from close by), beside the fire, or in the cave. The
// watchers (watch.js) walk round the camp, stand and look out; one of them carries a torch, once the band has made one. v.nl says what somebody
// does: 'eve', 'bed' (walking there), 'sleep', 'watch'; v.inn: they lie inside, a building's uid or 'cave'.
const NL = { eve: .59, bed: .752, up: .925, torchR: 1.5 };
const nlDark = () => ui.speed < 3 ? darkness(dayPhase()) : 0; // at the fastest speed there are no nights to see
const nlHome = (b, p) => { const s = homeOf(b, p); return s && s.here && !s.strip && !s.burn ? s : null; };
// where the beds outside lie: at the back, away from the smoke. [u, v on the camp's tile, which way]
function campBeds(b) {
  const nb = Math.ceil(sleepersOut(b).length / BED_FOR), x = b.camp % R.S, y = (b.camp / R.S) | 0, key = [b.camp, nb, riverFlow().toFixed(2)].join(), K = b._beds; if (K && K.key === key) return K.L;
  const dry1 = (u, v) => !wetSpot(x + u, y + v) && campLevel(b, x + u, y + v), land = (u, v) => dry1(u, v) && dry1(u + .3, v) && dry1(u - .3, v) && dry1(u, v + .3) && dry1(u, v - .3), step = Math.min(.55, 2.6 / Math.max(1, nb)), L = [];
  for (let q = 0; q < 24; q++) { const a = 3.93 + (q % 2 ? 1 : -1) * Math.ceil(q / 2) * step + (nb % 2 ? 0 : step / 2), rr = .6 + (q % 2) * .08, u = .55 + Math.cos(a) * rr, v = .45 + Math.sin(a) * rr; if (L.length >= nb) break; if (land(u, v)) L.push([u, v, a]); }
  Object.defineProperty(b, '_beds', { value: { key, L }, configurable: true, writable: true, enumerable: false }); return L; }
// the bed of one person: { x, y on the map, hx, hy: which way the head lies, hide, inn, door }
function bedOf(b, p) {
  const s = nlHome(b, p), side = (i, hx, hy, w) => [-hy * (i % 2 ? w : -w), hx * (i % 2 ? w : -w)];
  if (s) { const L = sleepersIn(b, s), i = L.indexOf(p), n = bedsIn(b, s), B = bedPlaces(s, n)[i >> 1], k = SB.m; if (!B) return { x: s.x, y: s.y, hx: 1, hy: 0, inn: s.uid, door: nlDoor(b, s) }; const a = B[2] + 1.57, hx = Math.cos(a), hy = Math.sin(a), one = i === L.length - 1 && !(i % 2), [ox, oy] = one ? [0, 0] : side(i, hx, hy, .21); return { x: s.x + (B[0] + ox) * k, y: s.y + (B[1] + oy) * k, hx, hy, hide: i >> 1 < bedHidesFor(b, s), inn: s.uid, door: nlDoor(b, s) }; }
  if (inCave(b)) { const d = caveDoor(b); return { x: d[0], y: d[1], hx: 1, hy: 0, inn: 'cave', door: d }; }
  const L = caveBeds(b), i = L.indexOf(p), B = campBeds(b), c = B[i >> 1], X = b.camp % R.S, Y = (b.camp / R.S) | 0;
  if (!c) { const [x, y] = seatOf(p, b.people.indexOf(p), b.people.length), [fx, fy] = firePos(), q = Math.atan2(y - fy, x - fx); return { x: fx + Math.cos(q) * .5, y: fy + Math.sin(q) * .5, hx: -Math.sin(q), hy: Math.cos(q) }; } // no room for a bed: on the ground by the fire
  const a = c[2] + 1.57, hx = Math.cos(a), hy = Math.sin(a), [ox, oy] = i === L.length - 1 && !(i % 2) ? [0, 0] : side(i, hx, hy, .055); return { x: X + c[0] + ox, y: Y + c[1] + oy, hx, hy, hide: i >> 1 < bedHidesFor(b, null) }; }
// the way in: through the open side if there is one, else the side nearest to the fire
function nlDoor(b, s) { const at = pcDoor(s); if (at) return at; const r = sbRadius({ parts: s.plan || s.parts }) * SB.m + .1, [fx, fy] = firePos(); let q = Math.atan2(fy - s.y, fx - s.x); const O = shFrameOf(s).faces.filter(f => !(s.cov[f.key] || []).length && f.mid && Math.hypot(f.mid[0], f.mid[1]) > .2).sort((f, h) => f.mid[2] - h.mid[2])[0]; if (O) q = Math.atan2(O.mid[1], O.mid[0]); const x = s.x + Math.cos(q) * r, y = s.y + Math.sin(q) * r; return wetSpot(x, y, 0) ? [s.x, s.y] : [x, y]; }
function nlUp(b, v) { if (!v.nl) return; if (v.inn && v.door) { v.x = v.door[0]; v.y = v.door[1]; } v.nl = v.inn = v.bed = v.door = null; v.lay = 0; if (v.st === 'sleep' || v.st === 'watch' || v.st === 'ord') { v.st = 'rest'; v.t = 1; } v._cp = null; v.torch = 0; }
// one person in the evening and the night; false when it is day for them
const NL_RUN = Date.now() % 1e9; // a saved game opened again: nobody goes on with half a movement of last time
function nlFresh(v) { if (v.run === NL_RUN) return; v.run = NL_RUN; for (const k of ['hunt', 'tree', 'look', 'clip', 'clip0', 'yawn', 'wk', 'wp', 'nl', 'inn', 'bed', 'door', 'lay', 'torch', 'tip', 'sneak', 'bare', 'kill', 'fl', 'lit', '_fw', 'late']) if (k in v) delete v[k]; if (v.st === 'sleep' || v.st === 'watch' || v.st === 'work') { v.st = 'rest'; v.t = 0; } }
function nightStep(b, p, v, k, seat, goTo, walk, moving, dt) {
  nlFresh(v);
  const ph = dayPhase(), o = p.role === 'order' && p.ord, late = hash2(p.id, 12, 81); if (ui.speed >= 3 || b.trek || ph < NL.eve || o && !['build', 'kiln', 'rest', 'work'].includes(o.kind)) { if (!v.nl) return false; const slept = v.nl === 'sleep'; nlUp(b, v); if (slept && !o && ui.speed < 3) { v.st = 'rest'; v.t = 2.5 + late * 4; v.yawn = ACT_T; } return false; }
  if (!moving) return !!v.nl; const guard = ph > NL.bed - .03 && watchers(R, b).includes(p.id);
  if (ph >= NL.up + late * .05 && !guard) { if (v.nl === 'sleep') { v.lay = (v.lay || 0) - dt / .9; if (v.lay > 0) return true; nlUp(b, v); v.nl = 'dawn'; v.yawn = ACT_T; } if (v.nl === 'bed') nlUp(b, v); v.nl = 'dawn'; if (v.yawn && ACT_T - v.yawn < 2.4) { v.st = 'rest'; return true; } v.st = 'back'; if (goTo(seat[0], seat[1], walk)) v.st = 'rest'; return true; }
  if (!v.nl || v.nl === 'dawn') { v.nl = 'eve'; v.wk = v.tree = v.hunt = null; v.bare = v.sneak = false; if (v.st === 'work' && p.role !== 'order' && p.role !== 'craft' && p.role !== 'fire' && p.role !== 'idle' && v.tx != null && (p.role !== 'hunt' || b.haul && b.haul.hunt)) v.carry = p.role; v.t = 0; }
  const far = Math.hypot(v.x - seat[0], v.y - seat[1]), hurry = walk * (far > 3 ? 1.7 : far > 1.5 ? 1.25 : 1);
  if (guard) { nlWatch(b, p, v, seat, goTo, walk, dt); return true; }
  if (ph < NL.bed + late * .045 - (p.age < 12 ? .03 : 0)) { // the evening by the fire
    if (v.st === 'rest') { if (far > .1) v.st = 'back'; else return true; } v.st = 'back'; const to = v.carry && ['forage', 'gather', 'hunt', 'fish'].includes(v.carry) ? dropSpot(b, p) || seat : (v.carry = null, seat);
    if (goTo(to[0], to[1], hurry)) { if (v.carry) { carryHome(b, p); v.carry = null; } else v.st = 'rest'; } return true; }
  if (v.nl === 'sleep') { v.lay = Math.min(1, (v.lay || 0) + dt / 1.1); return true; }
  if (v.nl !== 'bed') { v.nl = 'bed'; v.carry = null; } const B = v.bed = bedOf(b, p), to = B.door || [B.x, B.y]; v.st = 'back';
  if (goTo(to[0], to[1], hurry)) { v.nl = 'sleep'; v.st = 'sleep'; v.lay = 0; v.inn = B.inn || null; v.door = B.door || null; v.x = B.x; v.y = B.y; } return true; }
// keeping watch: from post to post round the camp, standing still to listen in between
function nlWatch(b, p, v, seat, goTo, walk, dt) {
  const ids = watchers(R, b), k = ids.indexOf(p.id), next = d => { for (let n = 0; n < 12; n++) { v.post += d; d = .55; if (nlPost(b, v.post)) return; } }; if (v.nl !== 'watch') { v.nl = 'watch'; v.carry = null; v.post = k / ids.length * 6.283 + .6; if (!nlPost(b, v.post)) next(.55); v.pt = 0; v.wd = 0; v.st = 'ord'; v.sitA = 0; } v.torch = k === 0 && torchLit(R, b) ? 1 : 0;
  if (v.pt > 0) { v.st = 'watch'; v.pt -= dt; const c = Math.cos(v.post) - Math.sin(v.post); if (Math.abs(c) > .1) v.dir = c > 0 ? 1 : -1; if (v.pt <= 0) { next(.75 + hash2(p.id, Math.floor(ACT_T), 83) * .5); v.wd = 0; } return; }
  v.st = 'ord'; v.wd += dt; const P = nlPost(b, v.post) || seat; if (goTo(P[0], P[1], walk * .8) || v.wd > 9) { v.pt = 3 + hash2(p.id, Math.floor(ACT_T), 84) * 3; v.st = 'watch'; } } // 9 seconds on the way: something is in it, they stand here
function nlPost(b, a) { const [fx, fy] = firePos(), S = R.S; let r = 1.25; for (const s of b.shelters || []) if (s.here) r = Math.max(r, Math.min(2, Math.hypot(s.x - fx, s.y - fy) + .35)); for (; r > .7; r -= .15) { const x = fx + Math.cos(a) * r, y = fy + Math.sin(a) * r; if (x < 0 || y < 0 || x >= S || y >= S || R.type[tileUnder({ x, y })] !== 0 || wetSpot(x, y, .08)) continue; if (inCave(b) && caveBlocks(x - b.camp % S, y - ((b.camp / S) | 0))) continue; if ((b.shelters || []).some(s => Math.hypot(s.x - x, s.y - y) < sbRadius({ parts: s.plan || s.parts }) * SB.m + .08)) continue; return [x, y]; } return null; }
// ---- drawing somebody asleep. (px, py): the middle of their bed; hx, hy: the way of the head on the ground
function drawSleeper(g, p, t, px, py, B, z) {
  const b = R.band, k = b.people.indexOf(p), L = p._look && p._lookT > t - 2 ? p._look : (p._look = personLook(b, p, k), p._lookT = t, p._look), lay = p.v.lay == null ? 1 : p.v.lay, X = B.hx - B.hy, Z = B.hx + B.hy, i = Math.round(Math.acos(clamp(-Z / Math.hypot(X, Z), -1, 1)) / (Math.PI / 4)), d = X < -.05 ? -1 : 1, s = z * (p.age < 12 ? .095 : .135) * (p.age < 12 ? 1 : .95 + hash2(p.id, 27, 1) * .12);
  const fr = lay < .35 ? 'squat' : lay < .7 ? 'sit' : (B.hide && (R.T < 19 || p.age < 6) ? 'rug' : 'lie') + i, Q = poseSheet(p, L, fr), F = Q.F, q = s * 1.98 / BAKED_WALK.u; if (!Q.S.im || !F) return; const br = lay >= 1 ? Math.sin(ACT_T * 1.5 + p.id * 1.7) : 0; // they breathe
  g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(px, py, s * 1.35, s * .5, 0, 0, 7); g.fill(); g.save(); g.translate(px, py + s * .12); g.scale(d * q, q * (1 + br * .018)); g.drawImage(Q.S.im, F[0], F[1], F[2], F[3], F[4], F[5], F[2], F[3]); g.restore();
  if (lay >= 1 && R.T < 4 && z > 45) { const u = (ACT_T * .24 + hash2(p.id, 1, 85)) % 1; if (u < .5) { g.fillStyle = `rgba(225,235,245,${(.3 * (1 - u * 2)).toFixed(2)})`; g.beginPath(); g.arc(px + X * s * .75 + u * s, py + Z * s * .37 - s * (.3 + u), s * (.1 + u * .35), 0, 7); g.fill(); } } } // their breath in the cold
// those who sleep in a building, for the list of what is inside (homesui.js)
const innSleepers = (b, s) => b.people.filter(p => p.v && p.v.inn === s.uid && p.v.bed);
let NL_SEE = 0; // how far the near covers are see-through: only from close by, and only while somebody sleeps in there
const nlSee = s => cam.z < 42 || !(s.uid > 0) || !R.band || !R.band.people.some(p => p.v && p.v.inn === s.uid) ? 0 : clamp((cam.z - 42) / 16, 0, 1);
// ---- light in the dark: the burning branch of a watcher, and a glimmer in the buildings where people sleep
function nlLights(light, z, t) { const b = R.band; if (!b || b.trek) return; const at = (x, y, up, r, a, c) => { const [px, py] = footAt(x, y); light(px, py - up, r, a, c); };
  for (const p of b.people) if (p.v && p.v.torch && p.v.nl === 'watch') at(p.v.x, p.v.y, z * .2, z * (NL.torchR + .06 * Math.sin(t * 9 + p.id)), .85);
  for (const s of b.shelters || []) if (s.here && b.people.some(p => p.v && p.v.inn === s.uid)) { const k = nlSee(s); at(s.x, s.y, z * .15, z * (.7 + .5 * k), .3 + .35 * k, '255,190,120'); } }
function nlTorches(g, z, t, d) { const b = R.band; if (!b || b.trek || z < 14) return; for (const p of b.people) { const v = p.v; if (!v || !v.torch || v.nl !== 'watch' || !v.tip) continue; g.save(); g.globalAlpha = Math.min(1, d * 1.2); flame(g, v.tip[0], v.tip[1] + z * .02, z * .16, t + p.id, {}); g.restore(); } }
// ---- words for the card of a person
const nlText = (b, p) => { const v = p.v; if (!v || !v.nl) return ''; const s = nlHome(b, p); return v.nl === 'sleep' ? 'Asleep' : v.nl === 'watch' ? 'Keeping watch over the sleeping camp' : v.nl === 'bed' ? 'Going to bed' : v.nl === 'dawn' ? 'Just woken up' : v.st === 'rest' ? 'Sitting by the fire after the day' : 'Coming home before dark'; };
