// ------------------------------------------------------------- the little people on the map
// Purely visual: each person walks out to the job the band gave them, works there with a
// pose of their own, carries something home and sits by the fire. Looks follow what the
// band owns (hides, woven covers, ochre, cord), shared out person by person.
const SKINS = ['#a8724a', '#8f5f3d', '#b9845a', '#7d5236'], HAIRS = ['#22170f', '#3a2616', '#2c2420', '#4a3020'];
function hAt(x, y) { // terrain height in pixels at any point, from the four corners around it
  const S = R.S, x0 = clamp(Math.floor(x), 0, S - 1), y0 = clamp(Math.floor(y), 0, S - 1), fx = clamp(x - x0, 0, 1), fy = clamp(y - y0, 0, 1);
  if (WALL.k) return groundH(x, y) * HS(); // rock walls (ui2b.js)
  return (vh(x0, y0) * (1 - fx) + vh(x0 + 1, y0) * fx) * (1 - fy) + (vh(x0, y0 + 1) * (1 - fx) + vh(x0 + 1, y0 + 1) * fx) * fy;
}
const firePos = () => { const b = R.band; return [b.camp % R.S + .55, ((b.camp / R.S) | 0) + .45]; };
function seatOf(p, k, n) { const [fx, fy] = firePos(), a = k / Math.max(1, n) * Math.PI * 2 + .4; return [fx + Math.cos(a) * .32, fy + Math.sin(a) * .32]; }
// who does which job is decided in villagers.js (assignRoles), by aptitude, pins and orders
function workSpot(b, p) {
  const cx = b.camp % R.S, cy = (b.camp / R.S) | 0, rnd = Math.random;
  const near = (tag, d) => { const [i] = nearestSrc(R, b.camp, tag, d); return i >= 0 ? [i % R.S + .2 + rnd() * .6, ((i / R.S) | 0) + .2 + rnd() * .6] : null; };
  const tr = trGo(b, p); if (tr) return tr; // to the trap in the river
  const A = typeof workArea === 'function' ? workArea(b, p) : null, ac = A ? A.c : b.camp; // their own work area, if the player gave one
  if (A && p.role === 'forage') { const sp = (foodSpots(R, A.c, A.r) || []).filter(q => foodSeason(SRC_KINDS[q.k], seasonOf(R)) > 0 && R.picked[q.idx] < .8); const q = sp.length ? sp[Math.floor(rnd() * sp.length)] : null, t = q ? q.idx : A.c; return [t % R.S + .25 + rnd() * .5, ((t / R.S) | 0) + .25 + rnd() * .5]; }
  if (A && p.role === 'gather') { const g = gatherTrip(R, b, p, k => matNear(R, A.c, k, A.r)[0]); if (g) { p.fetch = g[0]; return [g[1] % R.S + .2 + rnd() * .6, ((g[1] / R.S) | 0) + .2 + rnd() * .6]; } return [A.c % R.S + rnd(), ((A.c / R.S) | 0) + rnd()]; }
  if (p.role === 'hunt') { let hb = null, hd = 1e9; for (const h of R.herds) { const d = dist(R, h.idx, ac); if (d < hd && h.C > .02) { hd = d; hb = h; } } if (hb && hd < 30 && (typeof reachable !== 'function' || reachable(R, hb.idx, 40))) return [hb.idx % R.S - .6 + rnd() * .3, ((hb.idx / R.S) | 0) - .6 + rnd() * .3]; }
  if (p.role === 'fish') { const s = near('wet', 10); if (s) return s; }
  if (p.role === 'gather') { const g = gatherTrip(R, b, p, k => gatherBlock(R, b, k, b.caps || {}) ? -1 : matNear(R, b.camp, k, 14)[0]); if (g) { p.fetch = g[0]; return [g[1] % R.S + .2 + rnd() * .6, ((g[1] / R.S) | 0) + .2 + rnd() * .6]; } }
  if (p.role === 'forage' && typeof foodSpots === 'function') { const sp = (foodSpots(R, b.camp, 6) || []).filter(q => foodSeason(SRC_KINDS[q.k], seasonOf(R)) > 0 && R.picked[q.idx] < .8 && (typeof reachable !== 'function' || reachable(R, q.idx, 12)));
    if (sp.length) { const q = sp[Math.floor(rnd() * sp.length)]; return [q.idx % R.S + .25 + rnd() * .5, ((q.idx / R.S) | 0) + .25 + rnd() * .5]; } } // to a berry patch, a nut tree, a tuber bed
  for (let t = 0; t < 20; t++) { // foraging, or wandering when there is nothing else
    const x = cx + Math.round((rnd() - .5) * 10), y = cy + Math.round((rnd() - .5) * 10); if (x < 0 || y < 0 || x >= R.S || y >= R.S) continue;
    const i = y * R.S + x; if (R.type[i] === 0 && (R.herbC[i] > .15 || R.bioC[i] > 5) && (typeof reachable !== 'function' || reachable(R, i, 12))) return [x + .2 + rnd() * .6, y + .2 + rnd() * .6];
  }
  return [cx + .5, cy + .5];
}
// A calm walk covers a bit less than one body height a second. Faster game speeds hurry it along, and the pauses with it.
const SIT_T = .7; // seconds to sit down or get up
const WALK = .32, HURRY = [0, 1, 3, 8], STRIDE = 22; // tiles a second at 1x; how much faster at each speed; leg swing per tile, so feet do not slide
function stepPeople(dt) {
  const b = R.band; if (!b || b.gone) return; actTick(dt); assignRoles(b); fbWatch(b); if (ui.speed > 0 && !ui.skip) R.fireEyes = R.day; if (ui.speed > 0) stepShots(dt * (HURRY[ui.speed] || 0));
  const moving = ui.speed > 0, rush = HURRY[ui.speed] || 0;
  if (b._lastCamp !== b.camp) { b._lastCamp = b.camp; for (const p of b.people) if (p.v) { p.v.st = 'back'; p.v.t = 0; } }
  const n = b.people.length;
  b.people.forEach((p, k) => {
    if (!p.v) p.v = { x: p.x || b.camp % R.S + .5, y: p.y || ((b.camp / R.S) | 0) + .5, st: 'rest', t: Math.random() * 3, ph: Math.random() * 6, dir: 1 };
    const v = p.v, seat = seatOf(p, k, n), sick = (p.health < .4 ? .55 : 1) * (p.smoke > .6 ? .75 : 1);
    const walk = WALK * rush * (.9 + hash2(p.id, 28, 1) * .2); // everybody has a pace of their own
    v.t -= dt * rush; bkTake(b, p);
    if (moving) v.mv = v.up = false; // mv: really walking this moment; up: getting to their feet first
    if (moving && !ui.skip) fhFeel(b, p, v, dt * SPEEDS[ui.speed]); let inFire = false; // scorchui.js
    const goRaw = (gx, gy, sp) => { if (Math.hypot(gx - v.x, gy - v.y) < .05) return true; if (!(sp > 0)) return false; if (v.sitA > 0) { v.sitA -= dt * rush / SIT_T; v.up = true; return false; }
      const [cx, cy] = b.trek || inWay(b, v.x, v.y) && inWay(b, gx, gy) ? [gx, gy] : caveRound(b, v.x, v.y, gx, gy), [tx, ty] = b.trek ? [gx, gy] : goRound(b, v, cx, cy), dx = tx - v.x, dy = ty - v.y, d = Math.hypot(dx, dy) || 1e-6; v.mv = true; const m = Math.min(d, sp * dt * sick); if (!inFire && R.fires.length) { const n = fhTile(v.x + dx / d * m, v.y + dy / d * m); if (R.burn[n] && n !== fhTile(v.x, v.y)) { v.mv = false; return false; } } v.x += dx / d * m; v.y += dy / d * m; v.ph += m * STRIDE; const sx = dx - dy; if (Math.abs(sx) > .01) v.dir = sx > 0 ? 1 : -1; return false; };
    const run = (x, y, sp) => { inFire = true; const r = goRaw(x, y, sp); inFire = false; return r; };
    if (b.trek) { if (moving && fhMove(b, p, v, null, run, walk, moving)) return; if (v.ff) { v.ff = 0; v.opose = null; } if (moving) trekWalk(b, p, k, dt, goRaw); return; } // the whole band is on the move
    const S = R.S, tIdx = (x, y) => clamp(Math.floor(y), 0, S - 1) * S + clamp(Math.floor(x), 0, S - 1);
    const goTo = (tx, ty, sp) => { // walk around water: along a route over land, fords and crossings
      const ti = tIdx(tx, ty), cur = tIdx(v.x, v.y), fw = fhWay(v, cur, ti); if (fw === -1) return false; if (fw != null) { goRaw(fw % S + .5, ((fw / S) | 0) + .5, sp); return false; } if (ti === cur || typeof routeTiles !== 'function' || inWay(b, v.x, v.y) && inWay(b, tx, ty)) return goRaw(tx, ty, sp); // inside the camp the finer way of goRound serves, square by square they would turn back at every border
      if (v._rt !== ti) { v._rt = ti; v._path = routeTiles(R, cur, ti); v._pk = 0; }
      const P = v._path; if (!P || !P.length) return goRaw(tx, ty, sp);
      const k = P.indexOf(cur); if (k >= v._pk) v._pk = k + 1;
      if (v._pk >= P.length) return goRaw(tx, ty, sp);
      let m = v._pk; if (inWay(b, v.x, v.y)) while (m + 1 < P.length && inWay(b, P[m + 1] % S + .5, ((P[m + 1] / S) | 0) + .5)) m++; // out of the camp in one go
      const n = P[m]; goRaw(n % S + .5, ((n / S) | 0) + .5, sp); return false; };
    if (fhMove(b, p, v, goTo, run, walk, moving)) { nlUp(b, v); return; } // too close to the flames (scorchui.js)
    if (fbPeople(b, p, v, goTo, walk, moving)) { nlUp(b, v); return; } // something burns (burnui.js)
    if (v.mt) nlUp(b, v); if (v.mt && meetPerson(b, p, v, goTo, goRaw, walk, moving, dt * rush)) return; // face to face with wolves (wolvesui.js)
    if (nightStep(b, p, v, k, seat, goTo, walk, moving, dt * rush)) return; // the evening and the night (nightui.js)
    if (p.role === 'order' && p.ord) { stepOrder(b, p, v, seat, goTo, walk, moving, dt * rush); return; }
    if (v.carry === 'build' || v.carry === 'trek' || v.carry === 'haul') v.carry = null; v.spear = 0; if (v.st === 'ord' || v.st === 'oret') v.st = 'back';
    if (p.role === 'child') { // play around camp
      if (v.t <= 0 || !v.tx || v.st !== 'play' && v.st !== 'rest') { v.st = 'play'; v.t = 5 + Math.random() * 6; const [fx, fy] = firePos(); [v.tx, v.ty] = caveOff(b, fx + (Math.random() - .5) * 2.4, fy + (Math.random() - .5) * 2.4); const f = b.people.filter(q => q !== p && q.age < 12 && q.v && !q.v.nl); if (f.length && Math.random() < .45) { const q = f[Math.floor(Math.random() * f.length)].v; if (q.tx != null) { v.tx = q.tx + .12; v.ty = q.ty + .1; } } } // often after each other
      if (v.st === 'play' && moving && goTo(v.tx, v.ty, walk * 1.4)) v.st = 'rest'; return;
    }
    if (p.role === 'craft' || p.role === 'fire' || p.role === 'idle') {
      if (v.st === 'stroll') { if (!moving || goTo(v.tx, v.ty, walk * .6)) { if (v.t <= 0) v.st = 'back'; } return; }
      if (goTo(seat[0], seat[1], walk) || !moving) { v.st = p.role === 'idle' ? 'rest' : 'work'; if (p.role === 'idle' && v.t <= 0 && Math.random() < .3) { v.st = 'stroll'; v.t = 3; [v.tx, v.ty] = caveOff(b, seat[0] + (Math.random() - .5) * 2, seat[1] + (Math.random() - .5) * 2); } else if (v.t <= 0) v.t = 3 + Math.random() * 4; }
      return;
    }
    // workers who go out: go → work → back → rest
    if (v.st === 'rest' || v.st === 'work' && !v.tx) { if (v.t <= 0 && dayPhase() < NL.eve - .04) { [v.tx, v.ty] = workSpot(b, p); v.st = 'go'; } else goTo(seat[0], seat[1], walk); return; }
    if (v.st === 'go') { if (moving && goTo(v.tx, v.ty, walk)) { v.st = 'work'; v.t = 7 + Math.random() * 8; v.hunt = v.wk = null; } return; }
    if (v.st === 'work') { if (moving && workHere(b, p, v, goTo, walk, dt * rush)) { v.st = 'back'; v.carry = p.role !== 'hunt' || v.kill || b.haul && b.haul.hunt ? p.role : null; v.kill = false; } return; } // acts.js
    if (v.st === 'back') { const to = v.carry && dropSpot(b, p) || seat; if (moving && goTo(to[0], to[1], walk * .85)) { if (v.carry) carryHome(b, p); v.st = 'rest'; v.carry = null; v.t = 3 + Math.random() * 5; } }
  });
  if (moving) for (const p of b.people) { const v = p.v; if (v.mv || v.up || !v.low) { if (!v.up) v.sitA = 0; continue; } // low: the pose they want is a sitting one (drawPerson)
    v.sitA = Math.min(1, (v.sitA || 0) + dt * rush / SIT_T); const [fx, fy] = firePos(), s = fx - v.x - fy + v.y; if (Math.hypot(fx - v.x, fy - v.y) < .6 && Math.abs(s) > .03) v.dir = s > 0 ? 1 : -1; } // they sit facing the fire
}
function personLook(b, p, k) {
  const c = clothing(b), n = b.people.length, r = hash2(p.id, 21, folkSeed(R));
  const rank = (k + .5) / n; // shares out the band's covers person by person
  const o = c.out[k], cloaks = c.sewn + c.cloak, wear = o && o.keys.length ? 'sewn' : rank < cloaks ? 'cloak' : rank < cloaks + c.mat ? 'mat' : rank < cloaks + c.mat + c.raw ? 'raw' : c.grass ? 'grass' : 'loin';
  return { skin: SKINS[Math.floor(r * SKINS.length)], hair: HAIRS[Math.floor(hash2(p.id, 22, folkSeed(R)) * HAIRS.length)], wear, outfit: o && o.keys, tied: c.cord && hash2(p.id, 23, folkSeed(R)) < .7, ochre: knownFind(b, 'ochre') && hash2(p.id, 24, folkSeed(R)) < .6, bone: c.bone && hash2(p.id, 25, folkSeed(R)) < .5, plume: c.plumes[k] || 0, long: hash2(p.id, 26, folkSeed(R)) < .55 };
}
function drawPeopleOn(g, i, t) {
  const b = R.band; if (!b || !b._buckets) return; const an = b._anis && b._anis.get(i); let list = b._buckets.get(i); if (!list && !an) return; if (an) list = (list || []).concat(an); // people and their animals, back to front
  for (const p of list) { if (p.v.inn) continue; if (p.bird) { const [px, py] = footAt(p.v.x, p.v.y), z = cam.z; stand(g, p.v.x + p.v.y, g => drawBird(g, p, i), px, py, z * .3, z * (.4 + p.v.h * .7)); continue; } if (p.v.st === 'sleep' && p.v.bed) { const [px, py] = footAt(p.v.x, p.v.y), z = cam.z; if (isSel(p)) stand(g, FLAT + p.v.x + p.v.y + 1, g => drawSelRing(g, p), px, py, 0, 0); stand(g, p.v.x + p.v.y, g => drawSleeper(g, p, t, px, py, p.v.bed, z), px, py, z * .35, z * .3); continue; } const [px, py] = footAt(p.v.x, p.v.y), d = p.v.x + p.v.y, z = cam.z, big = p.wild || p.k ? z * .3 * (WILD_SIZE[p.k] || (ANIMALS[p.k] || {}).size || 1) : 0; // the exact place of their feet decides who is in front
    if (isSel(p) && !p.wild && !p.str && !p.k) stand(g, FLAT + d + 1, g => drawSelRing(g, p), px, py, 0, 0);
    stand(g, d, g => { if (p.wild) drawWildOne(g, p, i); else if (p.str) { if (seenAt(p.v.x, p.v.y)) drawPerson(g, p, t); } else if (p.k) drawAnimal(g, p, t); else drawPerson(g, p, t); }, px, py, big ? big * 1.5 : z * .35, big ? big * 2 : z * .6); }
}
function bucketPeople() {
  const b = R.band; if (!b) return; const m = new Map();
  for (const p of b.people) { if (!p.v) continue; const x = clamp(Math.floor(p.v.x), 0, R.S - 1), y = clamp(Math.floor(p.v.y), 0, R.S - 1), i = y * R.S + x; if (!m.has(i)) m.set(i, []); m.get(i).push(p); }
  b._buckets = m; b._anis = bucketAnimals();
}
// Pictures of the band: bakedwalkers.js (tools/bake-walkers), one sheet per body and clothing; each skin tone gets a tinted copy
const WALKS = new Map(), SKIN_LIT = [1.22, 1.06, 1.36, .94];
// set: BAKED_WALK, or BAKED_ACT for the second set of poses
function walkSheet(p, L, set = BAKED_WALK) {
  const old = p.age >= 55, fem = p.sex === 'f', body = p.age < 12 ? 'k1' : old ? (fem ? 'of' : 'om') : (fem ? 'f' : 'm') + (L.tied || !L.long ? 2 : 1), wear = L.wear === 'sewn' ? 'loin' : body === 'k1' ? (L.wear === 'raw' || L.wear === 'cloak' || L.wear === 'mat' ? 'cloak' : 'loin') : L.wear, B = set.s[body + '_' + wear] || set.s[body + '_loin'], sick = p.health < .4, tone = SKINS.indexOf(L.skin), key = `${set === BAKED_WALK ? '' : 'a'}${body}_${wear}_${tone}${sick ? 's' : ''}${L.wear === 'sewn' && L.outfit ? L.outfit.join() : ''}`; let S = WALKS.get(key); if (S) return S;
  if (!B) return null; if (WALKS.size > 90) WALKS.clear(); const lit = `brightness(${SKIN_LIT[tone] || 1})${sick ? ' saturate(.45)' : ''}`, own = L.wear === 'sewn' && L.outfit ? gmWorn(R.band, L.outfit) : []; if (own.length) { S = gmWalk(body, lit, own, () => { ui.dirty = true; }, set); WALKS.set(key, S); return S; } S = { f: B.f, im: null }; WALKS.set(key, S); const im = new Image();
  im.onload = () => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = im.naturalWidth; c.height = im.naturalHeight; if ('filter' in g) g.filter = lit; g.drawImage(im, 0, 0); S.im = c; ui.dirty = true; }; im.src = B.u; return S; }
// the sheet and the frame for a pose; until the second set is there, the nearest pose of the first
function poseSheet(p, L, fr) { let S = walkSheet(p, L); if (S.f[fr]) return { S, F: S.f[fr], fr }; const A = walkSheet(p, L, BAKED_ACT); if (A && A.im && A.f[fr]) return { S: A, F: A.f[fr], fr }; fr = FALLBACK(fr); return { S, F: S.f[fr] || S.f.stand, fr }; }
function drawPerson(g, p, t) {
  const b = R.band, v = p.v, z = cam.z, k = b.people.indexOf(p), L = p._look && p._lookT > t - 2 ? p._look : (p._look = personLook(b, p, k), p._lookT = t, p._look);
  const px = (v.x - v.y) * z - cam.x, py = (v.x + v.y) * z * .5 - hAt(v.x, v.y) - cam.y;
  const s = z * (p.age < 12 ? .095 : .135) * (p.age < 12 ? 1 : .95 + hash2(p.id, 27, 1) * .12), d = v.dir || 1;
  const caps = b.caps || {}, src = caps.src || {};
  // choose a pose
  let st = v.st, pose = 'stand', ph = v.ph;
  const walking = st === 'go' || st === 'back' || st === 'play' || st === 'stroll';
  if (walking && ui.speed > 0) pose = p.age < 12 ? 'run' : 'walk';
  else if (st === 'work') pose = v.wp && ['forage', 'hunt', 'fish', 'gather'].includes(p.role) ? v.wp : { forage: 'kneel', hunt: 'stand', fish: 'spear', gather: 'bend', craft: 'knap', fire: b.fire.lit ? 'tend' : 'drill' }[p.role] || 'stand';
  else if (st === 'rest') pose = v.yawn && ACT_T - v.yawn < 2.4 ? 'yawn' : p.age < 12 && v.nl !== 'eve' ? kidPose(p) : seatPose(b, p); else if (st === 'watch') pose = hash2(chatSlot(p, 5), p.id, 86) < .4 ? 'look' : 'guard'; else if (st === 'ord' && v.nl) pose = 'walk';
  if ((p.role === 'order' && !v.nl || v.mt || v.ff) && v.opose) { pose = ui.speed > 0 || v.opose !== 'walk' ? v.opose : 'stand'; if (pose === 'bend' && p.ord && p.ord.kind === 'gather' && p.ord.mat) { pose = matAct(p.ord.mat); if (pose === 'chop' && !canChop(b)) pose = 'pick'; } else if (pose === 'bend' && p.ord && (p.ord.kind === 'kiln' || p.ord.kind === 'build')) pose = 'dig'; else if (pose === 'sit' && p.ord && p.ord.kind === 'learn') pose = 'talk'; }
  // nobody slides along the ground: whoever moves walks, and sitting down or getting up takes a moment
  if (!p.str && !b.trek) { const LOW = ['sit', 'knap', 'tend', 'talk', 'eat', 'warm']; if (v.mv && pose !== 'walk' && pose !== 'run') pose = ui.speed > 0 ? p.age < 12 ? 'run' : 'walk' : 'stand'; else if (!v.mv && (pose === 'walk' || pose === 'run')) pose = v.up && v.sitA > .4 ? 'crouch' : 'stand'; if (v.sneak && pose === 'walk') pose = 'sneak'; v.low = LOW.includes(pose); if (v.low && v.sitA < 1) pose = v.sitA > .4 ? 'crouch' : 'stand'; }
  const tt = t * (ui.speed > 0 ? 1 : .25) + p.id;
  // the picture for this moment, and where its hands, shoulders and head are
  const way = v.carry && v.carry !== 'build' && v.carry !== 'haul' && (v.st === 'back' || v.st === 'oret' || b.trek) ? v.carry === 'trek' ? v.tway : carryWay(b, p) : null, hasBk = way === 'basket' || !way && !b.trek && v.bk && bkWay(b, v.bk) === 'basket', bkK = v.carry === 'trek' ? v.tbk : v.bk, sack = bkK && b.designs[bkK] && (way === 'sack' || way === 'bag' || !way && !b.trek) && (b.designs[bkK].piece || {}).gm, hold = way === 'basket' ? bkHold(bkK) : null, what = v.carry === 'gather' && p.fetch, ccol = v.carry === 'trek' ? v.tcol : v.carry === 'hunt' ? '#7a4a30' : v.carry === 'fish' ? '#9fb3bf' : v.carry === 'gather' ? (p.fetch === 'pebble' || p.fetch === 'flint' ? '#9d988c' : '#8a6a3c') : bkFood(b);
  const full = way === 'hands' || way === 'bundle' || way === 'bag' || hold === 'arms' || hold === 'hip' || v.carry === 'build' || v.carry === 'haul'; let fr = 'stand', bob = 0, C = { u: 0, n: 0, turn: 0, dip: 0 };
  const eight = n => 'walk' === n.slice(0, 4) || n === 'hold' ? (q => n + (q % 2 ? 4 + (q - 1) / 2 : q / 2))((Math.round(ph / (Math.PI / 4)) % 8 + 8) % 8) : n;
  if (pose === 'walk' || pose === 'run') { fr = eight(full ? 'hold' : 'walk'); C.turn = pose === 'run' ? .07 : .02; C.dip = -Math.abs(Math.cos(ph)) * (pose === 'run' ? .16 : .035); }
  else if (pose === 'sneak') { fr = 'sneak' + (Math.round(ph / (Math.PI / 2)) % 4 + 4) % 4; } else if (pose === 'crouch') fr = 'squat';
  else if (full && pose === 'stand') fr = 'hold0'; else if (p.str && !p.v.clip0 && pose === 'stand') fr = 'stand';
  else { C = clipAt(pose, actPhase(p, pose)); fr = C.fr; }
  if (pose === 'walk' || pose === 'run' || pose === 'sneak' || pose === 'crouch') v.clip = null;
  bob = C.dip * s; const Q = poseSheet(p, L, fr); fr = Q.fr;
  const sit = ['sit', 'knap', 'tend', 'talk', 'eat', 'warm'].includes(pose), thr = ['throw', 'aim', 'hurl', 'loose'].includes(pose);
  g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(px + (sit ? s * .4 * d : 0), py, s * (sit ? 1 : .7), s * (sit ? .36 : .26), 0, 0, 7); g.fill();
  g.lineCap = 'round'; g.lineJoin = 'round'; const limb = (x1, y1, x2, y2, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
  const tilt = C.turn && !sit ? C.turn * d : C.turn * .6 * d; if (tilt) { g.save(); g.translate(px, py); g.rotate(tilt); g.translate(-px, -py); } // the whole figure leans, with all it holds
  const S = Q.S, F = Q.F, q = s * 1.98 / BAKED_WALK.u, X = n => px + F[n] * q * d, Y = n => py + bob + F[n + 1] * q, fx2 = X(6), fy2 = Y(6), bx2 = X(8), by2 = Y(8), shX = X(10), shY = Y(10), hx = X(12), hy = Y(12);
  const pack = pass => { if (sack && !sit && v.st !== 'work') gbWear(g, sack, shX, shY, s * .0121, 1.25, d, way ? 1 : .35, pass, 1.6); }; pack(0); // larger than life, as the baskets are
  if (S.im) { g.save(); g.translate(px, py + bob); g.scale(d * q, q); g.drawImage(S.im, F[0], F[1], F[2], F[3], F[4], F[5], F[2], F[3]); g.restore(); }
  pack(1); if (sack && v.st === 'work') gmPut(g, Object.assign({}, sack, { sl: [] }), px + s * 1.25 * d, py - s * .3, s * .016);
  if (L.ochre && z > 40) limb(hx + s * .02 * d, hy + s * .1, hx + s * .15 * d, hy + s * .12, Math.max(.8, s * .06), '#b3402a');
  if (p.str && z > 26) limb(hx - s * .12 * d, hy - s * .02, hx + s * .15 * d, hy - s * .02, Math.max(1, s * .09), p.col); // the paint of their people
  if (v.spear) strSpear(g, s, fx2, fy2, d, thr);
  if (L.bone && z > 40) { g.fillStyle = '#efe6cf'; for (let n = -1; n <= 1; n++) { g.beginPath(); g.arc(shX + (n * s * .1 + s * .08) * d, shY + s * (.1 - Math.abs(n) * .05), Math.max(.8, s * .05), 0, 7); g.fill(); } }
  if (L.plume && z > 34) { const n = Math.min(L.plume, 5); for (let k = 0; k < n; k++) { const t = n < 2 ? .2 : k / (n - 1) * 2 - 1; drawPlume(g, hx - s * (.14 + t * .06) * d, hy - s * .16, -Math.PI / 2 - d * (.35 + t * .42), s * .62, plumeTint(p.id) + k); } } // feathers they made to wear, in the hair
  if (v.carry === 'build') drawCarried(g, v, shX, shY, s, d);
  if (v.carry === 'trek' && CARRY_WAYS[way]) drawCarryGear(g, p, v, shX, shY, s);
  else if (v.carry === 'haul' || v.carry === 'trek' && way === 'hands') { const c = loadPic(v.tk), w = s * 2.3; g.drawImage(c, (fx2 + bx2) / 2 - w / 2, (fy2 + by2) / 2 - w * .62, w, w); }
  else if (way === 'hands' || way === 'bundle') { const x = (fx2 + bx2) / 2, y = (fy2 + by2) / 2 - s * .05, w = s * 1.9; // an armful held against the chest, tied round once there is cord
    if (what) g.drawImage(loadPic(what), x - w / 2, y - w * .55, w, w); else { g.fillStyle = ccol; g.beginPath(); g.ellipse(x, y, s * (way === 'bundle' ? .42 : .3), s * (way === 'bundle' ? .28 : .22), 0, 0, 7); g.fill(); }
    if (way === 'bundle') limb(x, y - s * .26, x + s * .04 * d, y + s * .24, Math.max(.8, s * .07), '#d9c38a'); }
  else if (way === 'bag' && !sack) bkPouch(g, (fx2 + bx2) / 2, (fy2 + by2) / 2, s, ccol);
  else if (hold) { const H = bkPiece(bkK).vs.prof[VS.n - 1][1] * s * BK_CM * .94; // the very basket they own, full: nothing hangs on their back
    if (hold === 'head') bkDraw(g, bkK, X(12) - s * .04 * d, py + bob + F[5] * q + s * .2, s, 1, ccol); else if (hold === 'arms') bkDraw(g, bkK, (fx2 + bx2) / 2, (fy2 + by2) / 2 + H * .45, s, 1, ccol); else bkDraw(g, bkK, px + s * .52 * d, Y(8) + H * .7, s, 1, ccol, .1 * d); }
  else if (hasBk) { if (v.st === 'work') bkDraw(g, bkK, px + s * 1.25 * d, py + s * .12, s, .5, p.role === 'forage' ? bkFood(b) : '#8a6a3c'); else if (!sit) { const H = bkPiece(bkK).vs.prof[VS.n - 1][1] * s * BK_CM * .94; bkDraw(g, bkK, bx2 + s * .05 * d, by2 + H * .9, s, 0, null, .16 * d); } } // empty in one hand on the way out, on the ground beside them at work
  const tw = Math.max(1.4, s * .1), bow = p.role === 'hunt' && (caps.launch || 0) > 5 && !p.str ? src.launch : null, toolK = p.role === 'hunt' ? (bow || src.throw || src.pierce) : p.role === 'fish' ? (src.pierce || src.net) : p.role === 'gather' ? (src.chop || src.cut || src.dig) : p.role === 'forage' ? src.dig : p.role === 'craft' ? null : null;
  if (toolK && p.age >= 12 && !sit && !v.nl && !v.bare && pose !== 'yawn') {
    const dd = b.designs[toolK], ld = Math.hypot(fx2 - shX, fy2 - shY) || 1, ux = thr ? d * .97 : (fx2 - shX) / ld * .7 + .3 * d, uy = thr ? (fr === 'throwa' ? -.25 : .25) : (fy2 - shY) / ld, TA = { chopa: [-.5, -.85], chopc: [.6, -.8], chopd: [1, -.1], chopb: [.85, .5], diga: [.12, 1], digb: [.3, .95], benda: [.6, .5], bendb: [.9, .2], bendc: [1, -.1], picka: [.8, -.4], pickc: [.6, .3], kneela: [.5, .75], kneelb: [.6, .7], kneelc: [.7, -.2] }[fr];
    if (bow) { // held upright in front; when they shoot, an arrow lies on the string
      const aim = thr && fr === 'throwa' && (bx2 - fx2) * d > 0, X0 = aim ? bx2 : fx2 + .06 * s * d, Y0 = aim ? by2 : fy2, th = aim ? Math.atan2(by2 - fy2, Math.abs(bx2 - fx2)) * .7 : 0, bl = s * (thr ? 1.15 : .95), cv = s * .42, pull = aim ? Math.hypot(bx2 - fx2, by2 - fy2) : cv * .7;
      g.save(); g.translate(X0, Y0); g.scale(d, 1); g.rotate(th); g.lineCap = 'round'; g.strokeStyle = '#7b5230'; g.lineWidth = tw; g.beginPath(); g.moveTo(-cv * .7, -bl); g.quadraticCurveTo(cv * .8, 0, -cv * .7, bl); g.stroke();
      g.strokeStyle = '#eadfbd'; g.lineWidth = Math.max(.7, s * .035); g.beginPath(); g.moveTo(-cv * .7, -bl); g.lineTo(-pull, 0); g.lineTo(-cv * .7, bl); g.stroke();
      if (aim) { limb(-pull, 0, s * .6, 0, Math.max(.9, s * .05), '#d8bd84'); g.fillStyle = '#a9a59a'; g.beginPath(); g.arc(s * .65, 0, Math.max(1, s * .07), 0, 7); g.fill(); } g.restore(); }
    else if (p.role === 'hunt' || p.role === 'fish') { const w = pose === 'sneak' ? [d, -.06] : pose === 'spear' ? [(fr === 'spra' ? .5 : .75) * d, fr === 'spra' ? .85 : .65] : thr ? [ux, uy] : [.2 * d, -1], ex = fx2 + w[0] * s * 2.6, ey = fy2 + w[1] * s * 2.6; limb(fx2 - (ex - fx2) * .35, fy2 - (ey - fy2) * .35, ex, ey, tw, '#8a5c33'); g.fillStyle = dd && dd.design.parts.some(q => q.src === 'flint' || q.src === 'pebble') ? '#a9a59a' : '#5a3a20'; g.beginPath(); g.arc(ex, ey, tw, 0, 7); g.fill(); }
    else { const l = s * (pose === 'dig' ? 1.35 : pose === 'chop' ? 1 : .8), ex = fx2 + (TA ? TA[0] * d : ux) * l, ey = fy2 + (TA ? TA[1] : uy) * l; limb(fx2 - (ex - fx2) * (pose === 'dig' ? .7 : .12), fy2 - (ey - fy2) * (pose === 'dig' ? .7 : .12), ex, ey, tw, '#8a5c33'); if (dd && dd.design.cross) { g.save(); g.translate(ex, ey); g.rotate(Math.atan2(ey - fy2, ex - fx2)); g.scale(1, d); g.beginPath(); g.moveTo(-tw * .9, -tw * 1.3); g.lineTo(tw * 1.1, -tw * 1.1); g.lineTo(tw * 1.5, tw * 2.3); g.quadraticCurveTo(0, tw * 3.1, -tw * 1.5, tw * 2.2); g.closePath(); g.fillStyle = '#8f8b80'; g.fill(); g.fillStyle = '#c9c5b8'; g.beginPath(); g.moveTo(tw * 1.5, tw * 2.3); g.quadraticCurveTo(0, tw * 3.1, -tw * 1.5, tw * 2.2); g.lineTo(-tw * .9, tw * 1.5); g.lineTo(tw, tw * 1.5); g.fill(); g.restore(); } }
  }
  if (pose === 'dig' && !toolK) limb(fx2 - (fr === 'diga' ? .1 : .2) * s * d, fy2 - s * .9, fx2 + (fr === 'diga' ? .15 : .35) * s * d, fy2 + s * 1.3, tw, '#8a5c33');
  if (pose === 'drill') { const x = (fx2 + bx2) / 2, y0 = py - s * .1; limb(x, y0 - s * 1.5, x, y0, Math.max(1.2, s * .07), '#a8794a'); limb(x - s * .5, y0 + s * .04, x + s * .5, y0 - s * .04, Math.max(1.6, s * .14), '#6b4a2c'); if (z > 34) for (let n = 0; n < 4; n++) { const u = (ACT_T * .5 + n / 4) % 1; g.fillStyle = `rgba(200,196,186,${(.3 * (1 - u)).toFixed(2)})`; g.beginPath(); g.arc(x + Math.sin(u * 5 + n) * s * .15, y0 - u * s * 1.6, s * (.06 + u * .22), 0, 7); g.fill(); } }
  if (pose === 'eat' && fr !== 'sit') { g.fillStyle = '#a8643a'; g.beginPath(); g.arc(fx2, fy2 - s * .05, Math.max(1, s * .12), 0, 7); g.fill(); }
  if (pose === 'tend' && C.u > .2 && C.u < .3) limb(fx2 - s * .2 * d, fy2 + s * .05, fx2 + s * .7 * d, fy2 - s * .12, Math.max(1.2, s * .09), '#6b4a2c'); // another branch for the fire
  if (v.nl === 'watch' && pose !== 'walk' || v.torch && v.nl) { const X1 = fr === 'look' ? bx2 : fx2, Y1 = fr === 'look' ? by2 : fy2; // a burning branch, or a spear or staff to lean on
    if (v.torch) { const x = X1 + s * .3 * d, y = Y1 - s * .95; limb(X1 - s * .08 * d, Y1 + s * .3, x, y, Math.max(1.4, s * .11), '#6b4a2c'); v.tip = [x, y]; g.fillStyle = '#2a1a10'; g.beginPath(); g.arc(x, y, Math.max(1.4, s * .13), 0, 7); g.fill(); if (z > 14) flame(g, x, y + z * .02, z * .16, t + p.id, {}); }
    else { limb(X1, py + s * .05, X1 + s * .06 * d, Math.min(Y1 - s * .8, py - s * 3.3), tw, '#8a5c33'); if (src.throw || src.pierce) { g.fillStyle = '#a9a59a'; g.beginPath(); g.arc(X1 + s * .06 * d, Math.min(Y1 - s * .8, py - s * 3.3), tw, 0, 7); g.fill(); } } }
  if (tilt) g.restore(); if (!p.str) fhMarks(g, p, px, py, hx, hy, s, z, t); if (!p.str && ui.speed > 0) workBits(g, p, C, pose, px, py, fx2, fy2, s, d, z);
}
function hexRGB(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }

// ---- walking out a direct order (villagers.js gives it and settles what it brings)
function stepOrder(b, p, v, seat, goTo, walk, moving, dt) {
  const o = p.ord, S = R.S; if (!moving) return;
  if (v.wait > 0) { v.wait -= dt; v.opose = 'stand'; return; } // stubborn: a moment's grumbling first
  if (o.kind === 'visit') { stepEnvoy(b, p, v, walk, dt / (HURRY[ui.speed] || 1)); return; }
  if (o.kind === 'work') { stepHauler(b, p, v, seat, goTo, walk * (p.age >= 55 ? .85 : 1)); return; }
  if (o.kind === 'build') { stepBuilder(b, p, v, seat, goTo, walk * (p.age >= 55 ? .85 : 1)); return; }
  if (o.kind === 'kiln') { stepDigger(b, p, v, goTo, walk * (p.age >= 55 ? .85 : 1)); return; } // digging a fire pit (kilnui.js)
  if (o.kind === 'haul') { stepHaul(b, p, v, seat, goTo, walk * (p.age >= 55 ? .8 : 1), dt); return; } // moving a heap (heapsui.js)
  const sp = walk * ((p.traits || []).includes('cautious') && o.kind === 'scout' ? .85 : 1) * (p.age >= 55 ? .8 : 1);
  const centre = i => [i % S + .5 + (hash2(p.id, i, 3) - .5) * .5, ((i / S) | 0) + .5 + (hash2(p.id, i, 4) - .5) * .5];
  const home = () => { v.opose = 'walk'; v.carry = o.kind === 'gather' && o.got ? 'gather' : null; p.fetch = o.mat; const to = v.carry && dropSpot(b, p, o.mat) || seat; if (goTo(to[0], to[1], sp * .9)) {
    const L = orderLoad(R, b, p); if (L && L.n > 0) floatOver(b, L.k, `+${Math.round(L.n)}`); if (L && L.again) { o.st = 'start'; v.st = 'ord'; v.carry = null; v.wait = 1; return; } // and off again for the next armful
    const t = deliverOrder(R, b, p); if (t) { msg(R, t, 'info'); moment(R, b, p, 'news', `${nameOf(R, p)} is back`, t); } v.st = 'rest'; v.t = 2; v.opose = null; v.carry = null; } };
  if (o.kind === 'go' || o.kind === 'gather') {
    if (o.st === 'start' || o.st === 'walk') { o.st = 'walk'; v.opose = 'walk'; const [tx, ty] = centre(o.idx); if (goTo(tx, ty, sp)) { o.st = 'work'; o.t = o.kind === 'go' ? 4 : (4 + 10 / (1 + aptScore(p, 'gather'))) / Math.max(.2, handSlow(b, o.mat)); } return; }
    if (o.st === 'work') { o.t -= dt; const forest = o.mat && GATHER[o.mat] && (GATHER[o.mat].src === 'forest' || GATHER[o.mat].src === 'conifer');
      v.opose = o.kind === 'go' ? 'stand' : forest && o.mat !== 'stick' ? 'chop' : 'bend'; v.st = 'work';
      if (o.t <= 0) { if (o.kind === 'go') { o.st = 'stay'; const t = deliverOrderLook(p); if (t && !(o.mute && t.includes('looking around'))) moment(R, b, p, 'news', `News from ${nameOf(R, p)}`, t); } else { o.st = 'home'; o.got = true; } } return; }
    if (o.st === 'stay') { v.opose = 'stand'; if (R.day - o.day > TICKS_PER_DAY * 2) o.st = 'home'; return; } // they wait there until you call them back or give a new order
    if (o.st === 'home') { v.st = 'oret'; home(); }
    return;
  }
  if (o.kind === 'fell') { stepFeller(b, p, v, seat, goTo, sp, dt); return; } // cutting down a tree (forest.js)
  if (o.kind === 'plant') { stepPlanter(b, p, v, seat, goTo, sp, dt); return; } // putting seed into the ground (sowui.js)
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
