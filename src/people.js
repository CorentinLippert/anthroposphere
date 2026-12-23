// ------------------------------------------------------------- the little people on the map
// Purely visual: each person walks out to the job the band gave them, works there with a
// pose of their own, carries something home and sits by the fire. Looks follow what the
// band owns (hides, woven covers, ochre, cord), shared out person by person.
const SKINS = ['#a8724a', '#8f5f3d', '#b9845a', '#7d5236'], HAIRS = ['#22170f', '#3a2616', '#2c2420', '#4a3020'];
function hAt(x, y) { // terrain height in pixels at any point, from the four corners around it
  const S = R.S, x0 = clamp(Math.floor(x), 0, S - 1), y0 = clamp(Math.floor(y), 0, S - 1), fx = clamp(x - x0, 0, 1), fy = clamp(y - y0, 0, 1);
  return (vh(x0, y0) * (1 - fx) + vh(x0 + 1, y0) * fx) * (1 - fy) + (vh(x0, y0 + 1) * (1 - fx) + vh(x0 + 1, y0 + 1) * fx) * fy;
}
const firePos = () => { const b = R.band; return [b.camp % R.S + .55, ((b.camp / R.S) | 0) + .45]; };
function seatOf(p, k, n) { const [fx, fy] = firePos(), a = k / Math.max(1, n) * Math.PI * 2 + .4; return [fx + Math.cos(a) * .32, fy + Math.sin(a) * .32]; }
// who does which job is decided in villagers.js (assignRoles), by aptitude, pins and orders
function workSpot(b, p) {
  const cx = b.camp % R.S, cy = (b.camp / R.S) | 0, rnd = Math.random;
  const near = (tag, d) => { const [i] = nearestSrc(R, b.camp, tag, d); return i >= 0 ? [i % R.S + .2 + rnd() * .6, ((i / R.S) | 0) + .2 + rnd() * .6] : null; };
  const A = typeof workArea === 'function' ? workArea(b, p) : null, ac = A ? A.c : b.camp; // their own work area, if the player gave one
  if (A && p.role === 'forage') { const sp = (foodSpots(R, A.c, A.r) || []).filter(q => foodSeason(SRC_KINDS[q.k], seasonOf(R)) > 0 && R.picked[q.idx] < .8); const q = sp.length ? sp[Math.floor(rnd() * sp.length)] : null, t = q ? q.idx : A.c; return [t % R.S + .25 + rnd() * .5, ((t / R.S) | 0) + .25 + rnd() * .5]; }
  if (A && p.role === 'gather') { for (const k in b.wish) { if (b.wish[k] <= (b.items[k] || 0) || !GATHER[k]) continue; const [si] = matNear(R, A.c, k, A.r); if (si >= 0) { p.fetch = k; return [si % R.S + .2 + rnd() * .6, ((si / R.S) | 0) + .2 + rnd() * .6]; } } return [A.c % R.S + rnd(), ((A.c / R.S) | 0) + rnd()]; }
  if (p.role === 'hunt') { let hb = null, hd = 1e9; for (const h of R.herds) { const d = dist(R, h.idx, ac); if (d < hd && h.C > .02) { hd = d; hb = h; } } if (hb && hd < 30 && (typeof reachable !== 'function' || reachable(R, hb.idx, 40))) return [hb.idx % R.S - .6 + rnd() * .3, ((hb.idx / R.S) | 0) - .6 + rnd() * .3]; }
  if (p.role === 'fish') { const s = near('wet', 10); if (s) return s; }
  if (p.role === 'gather') { for (const k in b.wish) { if (b.wish[k] <= (b.items[k] || 0) || !GATHER[k] || gatherBlock(R, b, k, b.caps || {})) continue; const [si] = matNear(R, b.camp, k, 14), s = si >= 0 ? [si % R.S + .2 + rnd() * .6, ((si / R.S) | 0) + .2 + rnd() * .6] : null; if (s) { p.fetch = k; return s; } } }
  if (p.role === 'forage' && typeof foodSpots === 'function') { const sp = (foodSpots(R, b.camp, 6) || []).filter(q => foodSeason(SRC_KINDS[q.k], seasonOf(R)) > 0 && R.picked[q.idx] < .8 && (typeof reachable !== 'function' || reachable(R, q.idx, 12)));
    if (sp.length) { const q = sp[Math.floor(rnd() * sp.length)]; return [q.idx % R.S + .25 + rnd() * .5, ((q.idx / R.S) | 0) + .25 + rnd() * .5]; } } // to a berry patch, a nut tree, a tuber bed
  for (let t = 0; t < 20; t++) { // foraging, or wandering when there is nothing else
    const x = cx + Math.round((rnd() - .5) * 10), y = cy + Math.round((rnd() - .5) * 10); if (x < 0 || y < 0 || x >= R.S || y >= R.S) continue;
    const i = y * R.S + x; if (R.type[i] === 0 && (R.herbC[i] > .15 || R.bioC[i] > 5) && (typeof reachable !== 'function' || reachable(R, i, 12))) return [x + .2 + rnd() * .6, y + .2 + rnd() * .6];
  }
  return [cx + .5, cy + .5];
}
// A calm walk covers a bit less than one body height a second. Faster game speeds hurry it along, and the pauses with it.
const WALK = .32, HURRY = [0, 1, 3, 8], STRIDE = 22; // tiles a second at 1x; how much faster at each speed; leg swing per tile, so feet do not slide
function stepPeople(dt) {
  const b = R.band; if (!b || b.gone) return; assignRoles(b);
  const moving = ui.speed > 0, rush = HURRY[ui.speed] || 0;
  if (b._lastCamp !== b.camp) { b._lastCamp = b.camp; for (const p of b.people) if (p.v) { p.v.st = 'back'; p.v.t = 0; } }
  const n = b.people.length;
  b.people.forEach((p, k) => {
    if (!p.v) p.v = { x: p.x || b.camp % R.S + .5, y: p.y || ((b.camp / R.S) | 0) + .5, st: 'rest', t: Math.random() * 3, ph: Math.random() * 6, dir: 1 };
    const v = p.v, seat = seatOf(p, k, n), sick = p.health < .4 ? .55 : 1;
    const walk = WALK * rush * (.9 + hash2(p.id, 28, 1) * .2); // everybody has a pace of their own
    v.t -= dt * rush;
    const goRaw = (tx, ty, sp) => { const dx = tx - v.x, dy = ty - v.y, d = Math.hypot(dx, dy); if (d < .05) return true; const m = Math.min(d, sp * dt * sick); v.x += dx / d * m; v.y += dy / d * m; v.ph += m * STRIDE; const sx = dx - dy; if (Math.abs(sx) > .01) v.dir = sx > 0 ? 1 : -1; return false; };
    if (b.trek) { if (moving) trekWalk(b, p, k, dt, goRaw); return; } // the whole band is on the move
    const S = R.S, tIdx = (x, y) => clamp(Math.floor(y), 0, S - 1) * S + clamp(Math.floor(x), 0, S - 1);
    const goTo = (tx, ty, sp) => { // walk around water: along a route over land, fords and crossings
      const ti = tIdx(tx, ty), cur = tIdx(v.x, v.y); if (ti === cur || typeof routeTiles !== 'function') return goRaw(tx, ty, sp);
      if (v._rt !== ti) { v._rt = ti; v._path = routeTiles(R, cur, ti); v._pk = 0; }
      const P = v._path; if (!P || !P.length) return goRaw(tx, ty, sp);
      const k = P.indexOf(cur); if (k >= v._pk) v._pk = k + 1;
      if (v._pk >= P.length) return goRaw(tx, ty, sp);
      const n = P[v._pk]; goRaw(n % S + .5, ((n / S) | 0) + .5, sp); return false; };
    if (p.role === 'order' && p.ord) { stepOrder(b, p, v, seat, goTo, walk, moving, dt * rush); return; }
    if (v.carry === 'build') v.carry = null; if (v.st === 'ord' || v.st === 'oret') v.st = 'back';
    if (p.role === 'child') { // play around camp
      if (v.st !== 'play' || v.t <= 0 || !v.tx) { v.st = 'play'; v.t = 4 + Math.random() * 6; const [fx, fy] = firePos(); v.tx = fx + (Math.random() - .5) * 2.4; v.ty = fy + (Math.random() - .5) * 2.4; }
      if (moving && goTo(v.tx, v.ty, walk * 1.4)) v.st = 'rest'; return;
    }
    if (p.role === 'craft' || p.role === 'fire' || p.role === 'idle') {
      if (v.st === 'stroll') { if (!moving || goTo(v.tx, v.ty, walk * .6)) { if (v.t <= 0) v.st = 'back'; } return; }
      if (goTo(seat[0], seat[1], walk) || !moving) { v.st = p.role === 'idle' ? 'rest' : 'work'; if (p.role === 'idle' && v.t <= 0 && Math.random() < .3) { v.st = 'stroll'; v.t = 3; v.tx = seat[0] + (Math.random() - .5) * 2; v.ty = seat[1] + (Math.random() - .5) * 2; } else if (v.t <= 0) v.t = 3 + Math.random() * 4; }
      return;
    }
    // workers who go out: go → work → back → rest
    if (v.st === 'rest' || v.st === 'work' && !v.tx) { if (v.t <= 0) { [v.tx, v.ty] = workSpot(b, p); v.st = 'go'; } else goTo(seat[0], seat[1], walk); return; }
    if (v.st === 'go') { if (moving && goTo(v.tx, v.ty, walk)) { v.st = 'work'; v.t = 6 + Math.random() * 8; } return; }
    if (v.st === 'work') { if (v.t <= 0) { v.st = 'back'; v.carry = p.role; } return; }
    if (v.st === 'back') { const to = v.carry && dropSpot(b, p) || seat; if (moving && goTo(to[0], to[1], walk * .85)) { if (v.carry) carryHome(b, p); v.st = 'rest'; v.carry = null; v.t = 3 + Math.random() * 5; } }
  });
}
function personLook(b, p, k) {
  const c = clothing(b), n = b.people.length, r = hash2(p.id, 21, R.seed);
  const rank = (k + .5) / n; // shares out the band's covers person by person
  const wear = rank < c.cloak ? 'cloak' : rank < c.cloak + c.mat ? 'mat' : rank < c.cloak + c.mat + c.raw ? 'raw' : c.grass ? 'grass' : 'loin';
  return { skin: SKINS[Math.floor(r * SKINS.length)], hair: HAIRS[Math.floor(hash2(p.id, 22, R.seed) * HAIRS.length)], wear, tied: c.cord && hash2(p.id, 23, R.seed) < .7, ochre: knownFind(b, 'ochre') && hash2(p.id, 24, R.seed) < .6, bone: c.bone && hash2(p.id, 25, R.seed) < .5, long: hash2(p.id, 26, R.seed) < .55 };
}
function drawPeopleOn(g, i, t) {
  const b = R.band; if (!b || !b._buckets) return; const an = b._anis && b._anis.get(i); let list = b._buckets.get(i); if (!list && !an) return; if (an) list = (list || []).concat(an); // people and their animals, back to front
  list.sort((a, c) => (a.v.x + a.v.y) - (c.v.x + c.v.y));
  for (const p of list) { if (p.k) { drawAnimal(g, p, t); continue; } if (p.id === ui.vsel) drawSelRing(g, p); drawPerson(g, p, t); }
}
function bucketPeople() {
  const b = R.band; if (!b) return; const m = new Map();
  for (const p of b.people) { if (!p.v) continue; const x = clamp(Math.floor(p.v.x), 0, R.S - 1), y = clamp(Math.floor(p.v.y), 0, R.S - 1), i = y * R.S + x; if (!m.has(i)) m.set(i, []); m.get(i).push(p); }
  b._buckets = m; b._anis = bucketAnimals();
}
function carryWay(b) { const c = b.caps || {}; if ((c.contain || 0) >= 30) { const d = b.designs[c.src && c.src.contain]; return d && d.props.scraped ? 'bag' : 'basket'; } return hasCord(b) && knowsFlag(b, 'lash') ? 'bundle' : 'hands'; }
function drawPerson(g, p, t) {
  const b = R.band, v = p.v, z = cam.z, k = b.people.indexOf(p), L = p._look && p._lookT > t - 2 ? p._look : (p._look = personLook(b, p, k), p._lookT = t, p._look);
  const px = (v.x - v.y) * z - cam.x, py = (v.x + v.y) * z * .5 - hAt(v.x, v.y) - cam.y;
  const s = z * (p.age < 12 ? .095 : .135) * (p.age < 12 ? 1 : .95 + hash2(p.id, 27, 1) * .12), d = v.dir || 1;
  const caps = b.caps || {}, src = caps.src || {};
  // choose a pose
  let st = v.st, pose = 'stand', ph = v.ph;
  const walking = st === 'go' || st === 'back' || st === 'play' || st === 'stroll';
  if (walking && ui.speed > 0) pose = p.age < 12 ? 'run' : 'walk';
  else if (st === 'work') pose = { forage: 'bend', hunt: 'throw', fish: 'spear', gather: 'chop', craft: 'knap', fire: b.fire.lit ? 'sit' : 'drill' }[p.role] || 'stand';
  else if (st === 'rest') pose = p.age < 12 ? 'stand' : 'sit';
  if (p.role === 'order' && v.opose) pose = ui.speed > 0 || v.opose !== 'walk' ? v.opose : 'stand';
  const tt = t * (ui.speed > 0 ? 1 : .25) + p.id;
  // skeleton
  let hipY = py - s * 1.05, lean = 0, fA = 0, fB = 0, sit = false, armF = .15, armB = -.15;
  if (pose === 'walk' || pose === 'run') { const w = Math.sin(ph); fA = w * s * .45; fB = -w * s * .45; armF = -w * .6; armB = w * .6; lean = pose === 'run' ? .25 : .06; if (v.carry) { armF = .9; if ((v.carry === 'trek' ? v.tway : carryWay(b)) === 'hands') armB = 1; } }
  if (pose === 'bend') { const c = (Math.sin(tt * 2) + 1) / 2; lean = .5 + c * .7; armF = .3 + c * .5; armB = .1; fA = s * .2; fB = -s * .2; }
  if (pose === 'chop') { const c = Math.sin(tt * 5); lean = .15 + Math.max(0, c) * .3; armF = 2.6 - (c + 1) * 1.1; armB = armF - .2; fA = s * .3; fB = -s * .2; }
  if (pose === 'heave') { const c = (Math.sin(tt * 2.2) + 1) / 2; lean = .1 + c * .25; armF = 2.1 + c * .5; armB = 1.8 + c * .5; fA = s * .35; fB = -s * .3; } // pushing a pole up
  if (pose === 'reach') { const c = Math.sin(tt * 4); lean = .12; armF = 2.2 + c * .35; armB = 2 - c * .35; fA = s * .15; fB = -s * .15; }
  if (v.carry === 'build') { armF = v.cway === 'long' ? 2.5 : 1; armB = v.cway === 'long' ? .3 : 1.1; }
  if (pose === 'throw') { const c = (tt * .7) % 1; lean = c < .7 ? -.1 : .35; armF = c < .7 ? 2.7 : 1.2; armB = .6; fA = s * .4; fB = -s * .35; }
  if (pose === 'spear') { const c = (tt * .8) % 1; lean = .3; armF = c < .8 ? 2.3 : 1.0; armB = armF - .3; fA = s * .3; fB = -s * .3; }
  if (pose === 'sit' || pose === 'knap' || pose === 'drill') { sit = true; hipY = py - s * .3; lean = pose === 'knap' ? .25 : .05; if (pose === 'knap') { armF = 1.0 + Math.abs(Math.sin(tt * 7)) * .9; armB = .9; } else if (pose === 'drill') { const c = Math.sin(tt * 12); armF = .9 + c * .25; armB = .9 - c * .25; lean = .3; } else { armF = .5 + Math.sin(tt * .8) * .1; armB = .4; } }
  const T = s * 1.05, shX = px + Math.sin(lean) * T * d, shY = hipY - Math.cos(lean) * T, hr = s * .4;
  const hx = shX + Math.sin(lean) * hr * 1.1 * d, hy = shY - Math.cos(lean) * hr * 1.15;
  // shadow
  g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(px, py, s * .7, s * .26, 0, 0, 7); g.fill();
  g.lineCap = 'round'; g.lineJoin = 'round';
  const limb = (x1, y1, x2, y2, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
  const skin = p.health < .4 ? '#8c7a6a' : L.skin, dark = shadeRGB(hexRGB(skin), .8);
  const arm = (a, c) => { const la = s * .95; return [shX + Math.sin(a) * la * d, shY + Math.cos(a) * la * (a > 1.6 ? .9 : 1), c]; };
  // back arm, back leg
  const [bx2, by2] = arm(armB);
  limb(shX, shY, bx2, by2, s * .26, dark);
  if (sit) { limb(px, hipY, px + s * .75 * d, hipY - s * .05, s * .3, dark); limb(px + s * .75 * d, hipY - s * .05, px + s * .85 * d, py, s * .28, dark); }
  else limb(px, hipY, px + fB * d, py, s * .3, dark);
  // cloak behind the body
  if (L.wear === 'cloak') { g.fillStyle = '#b88c5c'; g.beginPath(); g.moveTo(shX - s * .45 * d, shY - s * .05); g.lineTo(shX + s * .35 * d, shY - s * .05); g.lineTo(px + s * .3 * d, hipY + s * (sit ? .2 : .6)); g.lineTo(px - s * .6 * d, hipY + s * (sit ? .25 : .7)); g.closePath(); g.fill(); }
  // bundle on the back when bringing things home
  // what they bring home: in their arms at first; a tied bundle once there is cord; a basket or bag once something holds things
  const way = v.carry && v.carry !== 'build' && (v.st === 'back' || v.st === 'oret' || b.trek) ? v.carry === 'trek' ? v.tway : carryWay(b) : null, ccol = v.carry === 'trek' ? v.tcol : v.carry === 'hunt' ? '#7a4a30' : v.carry === 'fish' ? '#9fb3bf' : v.carry === 'gather' ? (p.fetch === 'pebble' || p.fetch === 'flint' ? '#9d988c' : '#8a6a3c') : '#6f8a3a';
  if (way === 'basket' || way === 'bag') { g.fillStyle = way === 'basket' ? '#b89a5a' : '#8a6040'; g.beginPath(); g.moveTo(shX - s * .2 * d, shY - s * .05); g.lineTo(shX - s * .85 * d, shY - s * .05); g.lineTo(shX - s * .75 * d, shY + s * .8); g.lineTo(shX - s * .3 * d, shY + s * .8); g.closePath(); g.fill();
    if (way === 'basket') { g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = .8; for (let q = 1; q < 4; q++) { g.beginPath(); g.moveTo(shX - s * .22 * d, shY + q * s * .2); g.lineTo(shX - s * .82 * d, shY + q * s * .2); g.stroke(); } }
    g.fillStyle = ccol; g.beginPath(); g.ellipse(shX - s * .52 * d, shY - s * .05, s * .3, s * .14, 0, 0, 7); g.fill(); }
  else if (way === 'bundle') { g.fillStyle = ccol; g.beginPath(); g.ellipse(shX - s * .3 * d, shY - s * .1, s * .42, s * .22, -.4 * d, 0, 7); g.fill(); g.strokeStyle = '#d9c38a'; g.lineWidth = .8; g.beginPath(); g.moveTo(shX - s * .3 * d, shY - s * .3); g.lineTo(shX, shY + s * .25); g.stroke(); }
  // torso
  limb(px, hipY, shX, shY, s * .62, skin);
  if (L.ochre && !sit) { g.strokeStyle = '#b3402a'; g.lineWidth = 1; g.beginPath(); g.moveTo(px - s * .15, hipY - T * .55); g.lineTo(px + s * .15, hipY - T * .6); g.stroke(); }
  // what they wear
  if (L.wear === 'raw') { g.fillStyle = '#6e4a30'; g.beginPath(); g.ellipse((shX + px) / 2, shY + T * .25, s * .42, s * .38, lean * d, 0, 7); g.fill(); }
  if (L.wear === 'cloak') { g.fillStyle = '#c49a6a'; g.beginPath(); g.ellipse(shX, shY + s * .12, s * .42, s * .26, 0, 0, 7); g.fill(); }
  const skirt = { mat: '#b8a26a', grass: '#c9b27a', loin: '#6a4a30', raw: '#6a4a30', cloak: '#8a6a44' }[L.wear];
  g.fillStyle = skirt; g.beginPath(); g.moveTo(px - s * .36, hipY - s * .12); g.lineTo(px + s * .36, hipY - s * .12);
  const sl = L.wear === 'loin' ? .35 : L.wear === 'grass' ? .6 : .7; g.lineTo(px + s * .42, hipY + s * sl * (sit ? .4 : 1)); g.lineTo(px - s * .42, hipY + s * sl * (sit ? .4 : 1)); g.closePath(); g.fill();
  if (L.wear === 'grass') { g.strokeStyle = '#a8904e'; g.lineWidth = .8; for (let q = -2; q <= 2; q++) { g.beginPath(); g.moveTo(px + q * s * .15, hipY - s * .1); g.lineTo(px + q * s * .17, hipY + s * .55); g.stroke(); } }
  if (L.tied) limb(px - s * .34, hipY - s * .12, px + s * .34, hipY - s * .12, 1.3, '#d9c38a');
  // front leg
  if (sit) { limb(px, hipY, px + s * .8 * d, hipY - s * .15, s * .3, skin); limb(px + s * .8 * d, hipY - s * .15, px + s * .95 * d, py + s * .05, s * .28, skin); }
  else limb(px, hipY, px + fA * d, py, s * .3, skin);
  // head and hair
  g.fillStyle = skin; g.beginPath(); g.arc(hx, hy, hr, 0, 7); g.fill();
  g.fillStyle = L.hair; g.beginPath(); g.arc(hx, hy - hr * .12, hr * 1.04, Math.PI, Math.PI * 2); g.fill(); g.beginPath(); g.arc(hx - hr * .4 * d, hy, hr * .72, 0, 7); g.fill();
  if (L.tied) { g.beginPath(); g.arc(hx - hr * .95 * d, hy - hr * .3, hr * .38, 0, 7); g.fill(); }
  else if (L.long) g.fillRect(hx - hr * (d > 0 ? 1.0 : .2), hy - hr * .2, hr * 1.2, hr * 1.3);
  g.fillStyle = '#1a120c'; g.fillRect(hx + hr * .45 * d - 1, hy - hr * .1, 1.6, 1.6);
  if (L.ochre) { g.fillStyle = '#b3402a'; g.fillRect(hx + hr * .2 * d - 1, hy + hr * .25, hr * .5, 1.3); }
  if (L.bone) { g.fillStyle = '#efe6cf'; for (let q = -1; q <= 1; q++) { g.beginPath(); g.arc(shX + q * s * .14, shY + s * .14 + Math.abs(q) * -1, 1.1, 0, 7); g.fill(); } }
  // front arm and what the hand holds
  const [fx2, fy2] = arm(armF);
  limb(shX, shY, fx2, fy2, s * .26, skin);
  if (v.carry === 'build') drawCarried(g, v, shX, shY, s, d);
  if (v.carry === 'trek' && CARRY_WAYS[way]) drawCarryGear(g, p, v, shX, shY, s);
  else if (v.carry === 'trek' && way === 'hands') { const c = loadPic(v.tk), w = s * 2.3; g.drawImage(c, (fx2 + bx2) / 2 - w / 2, (fy2 + by2) / 2 - w * .62, w, w); }
  else if (way === 'hands') { g.fillStyle = ccol; g.beginPath(); g.ellipse((fx2 + bx2) / 2, (fy2 + by2) / 2 - s * .05, s * .3, s * .22, 0, 0, 7); g.fill(); } // an armful held against the chest
  const toolK = p.role === 'hunt' ? (src.throw || src.pierce) : p.role === 'fish' ? (src.pierce || src.net) : p.role === 'gather' ? (src.chop || src.cut || src.dig) : p.role === 'forage' ? src.dig : p.role === 'craft' ? null : null;
  if (toolK && p.age >= 12 && !sit) {
    const dd = b.designs[toolK], ang = armF, ux = Math.sin(ang) * d, uy = Math.cos(ang);
    if (p.role === 'hunt' || p.role === 'fish') { const ex = fx2 + (pose === 'throw' || pose === 'spear' ? ux : .35 * d) * s * 2.6, ey = fy2 + (pose === 'throw' || pose === 'spear' ? uy : -1) * s * 2.6; limb(fx2 - (ex - fx2) * .35, fy2 - (ey - fy2) * .35, ex, ey, 1.6, '#8a5c33'); g.fillStyle = dd && dd.design.parts.some(q => q.src === 'flint' || q.src === 'pebble') ? '#a9a59a' : '#5a3a20'; g.beginPath(); g.arc(ex, ey, 1.6, 0, 7); g.fill(); }
    else { const ex = fx2 + ux * s * 1.1, ey = fy2 + uy * s * 1.1; limb(fx2, fy2, ex, ey, 1.6, '#8a5c33'); if (dd && dd.design.cross) { g.fillStyle = '#a9a59a'; g.fillRect(ex - 2, ey - 2, 4, 4); } }
  }
  if (pose === 'knap' && Math.sin(tt * 7) > .9) { g.fillStyle = '#ffe9b0'; g.fillRect(fx2 + 2 * d, fy2 - 2, 1.5, 1.5); }
  if (pose === 'drill') limb(fx2 - s * .1 * d, fy2 - s * .6, fx2 + s * .1 * d, fy2 + s * .5, 1.5, '#8a5c33');
  if (pose === 'bend' && v.st === 'work' && p.role === 'forage' && (caps.contain || 0) >= 20) { g.fillStyle = '#b8a26a'; g.fillRect(px - s * .9 * d - s * .3, py - s * .55, s * .6, s * .5); }
}
function hexRGB(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }

// ---- walking out a direct order (villagers.js gives it and settles what it brings)
function stepOrder(b, p, v, seat, goTo, walk, moving, dt) {
  const o = p.ord, S = R.S; if (!moving) return;
  if (v.wait > 0) { v.wait -= dt; v.opose = 'stand'; return; } // stubborn: a moment's grumbling first
  if (o.kind === 'build') { stepBuilder(b, p, v, seat, goTo, walk * (p.age >= 55 ? .85 : 1)); return; }
  const sp = walk * ((p.traits || []).includes('cautious') && o.kind === 'scout' ? .85 : 1) * (p.age >= 55 ? .8 : 1);
  const centre = i => [i % S + .5 + (hash2(p.id, i, 3) - .5) * .5, ((i / S) | 0) + .5 + (hash2(p.id, i, 4) - .5) * .5];
  const home = () => { v.opose = 'walk'; v.carry = o.kind === 'gather' && o.mat ? 'gather' : null; p.fetch = o.mat; if (goTo(seat[0], seat[1], sp * .9)) { const t = deliverOrder(R, b, p); if (t) { msg(R, t, 'info'); moment(R, b, p, 'news', `${nameOf(R, p)} is back`, t); } v.st = 'rest'; v.t = 2; v.opose = null; v.carry = null; } };
  if (o.kind === 'go' || o.kind === 'gather') {
    if (o.st === 'start' || o.st === 'walk') { o.st = 'walk'; v.opose = 'walk'; const [tx, ty] = centre(o.idx); if (goTo(tx, ty, sp)) { o.st = 'work'; o.t = o.kind === 'go' ? 4 : 3 + 6 / (1 + aptScore(p, 'gather')); } return; }
    if (o.st === 'work') { o.t -= dt; const forest = o.mat && GATHER[o.mat] && (GATHER[o.mat].src === 'forest' || GATHER[o.mat].src === 'conifer');
      v.opose = o.kind === 'go' ? 'stand' : forest && o.mat !== 'stick' ? 'chop' : 'bend'; v.st = 'work';
      if (o.t <= 0) { if (o.kind === 'go') { o.st = 'stay'; const t = deliverOrderLook(p); if (t) moment(R, b, p, 'news', `News from ${nameOf(R, p)}`, t); } else o.st = 'home'; } return; }
    if (o.st === 'stay') { v.opose = 'stand'; if (R.day - o.day > TICKS_PER_DAY * 2) o.st = 'home'; return; } // they wait there until you call them back or give a new order
    if (o.st === 'home') { v.st = 'oret'; home(); }
    return;
  }
  if (o.kind === 'scout') {
    if (!o.path) o.path = scoutPath(b, p);
    if (o.st === 'start') o.st = 0;
    if (typeof o.st === 'number' && o.st < o.path.length) { v.opose = 'walk'; v.st = 'ord'; const [tx, ty] = o.path[o.st]; if (goTo(tx, ty, sp)) o.st++; return; }
    v.st = 'oret'; home(); return;
  }
  if (o.kind === 'learn') {
    const m = b.people.find(q => q.id === o.master); if (!m || !m.v) return;
    const tx = m.v.x + .28 * (m.v.dir || 1), ty = m.v.y + .18;
    if (goTo(tx, ty, sp * 1.1)) { v.st = 'work'; v.dir = -(m.v.dir || 1); const ms = m.v.st; v.opose = ms === 'go' || ms === 'back' || ms === 'ord' || ms === 'oret' ? 'walk' : ms === 'work' ? ({ forage: 'bend', hunt: 'stand', fish: 'spear', gather: 'chop', craft: 'knap', fire: 'drill' }[m.role] || 'sit') : 'sit'; }
    else { v.opose = 'walk'; v.st = 'ord'; }
    return;
  }
  if (o.kind === 'rest') { if (goTo(seat[0], seat[1], sp * .7)) { v.opose = 'sit'; v.st = 'rest'; } else v.opose = 'walk'; }
}
// a "go there" order: they look around where they stand
function deliverOrderLook(p) { const b = R.band, o = p.ord; if (!o || o.looked) return ''; o.looked = true;
  const before = (b.samples || []).length; const nm = nameOf(R, p); xp(p, 'nature', .5 * xpMult(p, 'nature'));
  const curious = (p.traits || []).includes('curious') ? 2 : 1;
  if (R.rnd() < .15 * curious) { const ks = Object.keys(GATHER).filter(m => !matState(b, m) && growsHere(R, m) && matNear(R, o.idx, m, 3)[0] >= 0); if (ks.length) { const m = ks[Math.floor(R.rnd() * ks.length)], [src] = matNear(R, o.idx, m, 3); if (takeFromWorld(R, m, src, 1) >= 1) { addItem(b, m, 1); noticeSample(R, b, m, nm); lifeLog(R, p, `Found ${SAMPLE[m] ? SAMPLE[m].look : m} while looking around.`); } } }
  return (b.samples || []).length > before ? `${nm} picked up something new.` : `${nm} is there, looking around. Give another order, or call ${pronoun(p, 'them')} back.`; }
// a loop out into land nobody has seen, then home
function scoutPath(b, p) {
  const S = R.S, F = fog(), cx = b.camp % S, cy = (b.camp / S) | 0; let best = null, bs = -1;
  for (let t = 0; t < 40; t++) { const a = hash2(p.id + t, R.day, 5) * Math.PI * 2, r = 7 + hash2(t, p.id, R.day) * 7, x = Math.round(cx + Math.cos(a) * r), y = Math.round(cy + Math.sin(a) * r);
    if (x < 1 || y < 1 || x >= S - 1 || y >= S - 1 || R.type[y * S + x] === 1 || !reachable(R, y * S + x, 30)) continue; let un = 0; for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const i = (y + dy) * S + x + dx; if (i >= 0 && i < R.N && !F.explored[i]) un++; } if (un > bs) { bs = un; best = [x, y, a]; } }
  if (!best) return [[cx + .5, cy + .5]];
  const [x, y, a] = best, side = [Math.round(cx + Math.cos(a + .5) * 6), Math.round(cy + Math.sin(a + .5) * 6)];
  return [[(cx + x) / 2 + .5, (cy + y) / 2 + .5], [x + .5, y + .5], [clamp(side[0], 0, S - 1) + .5, clamp(side[1], 0, S - 1) + .5]].filter(([px, py]) => R.type[(py | 0) * S + (px | 0)] !== 1);
}
function drawSelRing(g, p) { const v = p.v, z = cam.z, px = (v.x - v.y) * z - cam.x, py = (v.x + v.y) * z * .5 - hAt(v.x, v.y) - cam.y, s = z * .17;
  g.strokeStyle = '#f3d9a4'; g.lineWidth = Math.max(1.5, z / 40); g.beginPath(); g.ellipse(px, py, s * 1.25, s * .5, 0, 0, 7); g.stroke(); }
