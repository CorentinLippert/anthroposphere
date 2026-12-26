// The camp as a lived-in place: a trampled clearing that grows the longer the band stays, a hearth with ash and
// seats around it, sleeping beds, a woodpile, a knapping corner, a drying rack and a worn path down to the water.
// When the band moves on, the old camp stays as a fading scar: a black ring, a few stones, a patch of bare earth.
const OLD_CAMP_T = 720; // ticks (two years) until an abandoned camp is grass again
function campLife(b) { return clamp((b.daysHere || 0) / TICKS_PER_DAY / 12, 0, 1); } // 0 = just arrived, 1 = settled in (about 12 days)
function campTileOf(ux, uy) { const S = R.S; return clamp(Math.floor(uy), 0, S - 1) * S + clamp(Math.floor(ux), 0, S - 1); }
// trees step back from the hearth: the clearings (hearth position and radius, in tiles) that reach this tile
function campClear(i) {
  const b = R.band; if (!b) return null; const S = R.S, x = i % S, y = (i / S) | 0, out = [];
  const near = (j, r) => { const jx = j % S + .55, jy = ((j / S) | 0) + .45; if (Math.abs(jx - x - .5) < r * 3 + .7 && Math.abs(jy - y - .5) < r * 3 + .7) out.push([jx - x, jy - y, r]); };
  near(b.camp, 1.35 + .35 * campLife(b)); // wide enough for the heaps round the hearth to be seen
  for (const s of b.shelters || []) if (Math.abs(s.x - x - .5) < 2.5 && Math.abs(s.y - y - .5) < 2.5) out.push([s.x - x, s.y - y, .5]); // room for the shelters
  if (b.oldCamps) for (const o of b.oldCamps) { const a = (R.day - o.left) / OLD_CAMP_T; if (a < .7 && o.i !== b.camp) near(o.i, (.75 + .55 * o.life) * (1 - a / .7)); }
  if (R.cave) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const cx = x + dx, cy = y + dy; if (cx >= 0 && cy >= 0 && cx < S && cy < S && R.cave[cy * S + cx]) out.push([dx + .05, dy + .05, .95]); } // nothing grows through the rock of a cave
  for (const o of R.others || []) if (o.pop > 0 && !o.trek) near(o.camp, 1.2); // the other peoples clear their ground too
  return out.length ? out : null;
}
// pass 1b (static, after the ground): bare earth, the path to water, the scars of old camps
function campGround(g, z) {
  const b = R.band; if (!b || z < 9) return; const S = R.S;
  const spots = [[b.camp, .2 + .8 * campLife(b), null]];
  for (const o of b.oldCamps || []) { const a = (R.day - o.left) / OLD_CAMP_T; if (a < 1 && o.i !== b.camp) spots.push([o.i, o.life * (1 - a), o]); }
  for (const o of R.others || []) if (o.pop > 0 && !o.trek) spots.push([o.camp, .9, null]);
  for (const [i, life, old] of spots) {
    const x = i % S, y = (i / S) | 0, fx = x + .55, fy = y + .45, rad = .3 + .5 * life;
    // trampled earth: soft blobs scattered around the hearth, more and wider the longer people stayed
    const nb = 6 + Math.round(life * 10);
    for (let k = 0; k < nb; k++) {
      const a = hash2(x, y, k + 900) * 6.283, d = Math.sqrt(hash2(y, x, k + 901)) * rad * .75, ux = fx + Math.cos(a) * d, uy = fy + Math.sin(a) * d, j = campTileOf(ux, uy);
      if (R.type[j] !== 0 || wetSpot(ux, uy, .25)) continue; const [px, py] = iso(ux, uy, j), r = z * (.2 + hash2(x, k, 902) * .18) * (.6 + .5 * life);
      softPatch(g, px, py, r, r * .5, old ? '120,100,72' : '138,110,76', (old ? .3 : .38) * (.4 + .6 * life), x * 31 + y + k);
    }
    { const [px, py] = iso(fx, fy, i); softPatch(g, px, py, z * .34, z * .17, '112,88,60', .35 * life + .1, x + y * 7); } // the most worn: round the fire
    if (old) { // a cold hearth: a black ring of charcoal, and the stones that ringed it, kicked about
      const [px, py] = iso(fx, fy, i), al = clamp(life * 1.4, 0, 1);
      g.fillStyle = `rgba(30,24,20,${.55 * al})`; g.beginPath(); g.ellipse(px, py, z * .15, z * .07, 0, 0, 7); g.fill();
      g.fillStyle = `rgba(90,86,80,${.5 * al})`; g.beginPath(); g.ellipse(px, py, z * .08, z * .035, 0, 0, 7); g.fill();
      const ns = old.pebble >= 6 ? 7 : 2;
      for (let k = 0; k < ns; k++) { const a = k / ns * 6.283 + hash2(x, k, 910), d = .2 + hash2(y, k, 911) * .12 * (1 - life), [sx, sy] = iso(fx + Math.cos(a) * d, fy + Math.sin(a) * d, i);
        g.fillStyle = `rgba(120,116,106,${al})`; g.beginPath(); g.ellipse(sx, sy, z * .045, z * .03, 0, 0, 7); g.fill(); g.fillStyle = `rgba(160,156,146,${al})`; g.beginPath(); g.ellipse(sx - z * .008, sy - z * .008, z * .03, z * .018, 0, 0, 7); g.fill(); }
      continue;
    }
    // the path people wear going for water, once they have stayed a few days
    if (life > .12) { const w = campWater(b.camp); if (w) {
      const [wx, wy] = w, L = Math.hypot(wx - fx, wy - fy), n = Math.max(4, Math.round(L * 6)), nx = -(wy - fy) / L, ny = (wx - fx) / L;
      g.lineCap = 'round'; g.lineJoin = 'round';
      for (const [lw, col] of [[.16, `rgba(140,112,78,${.3 * life})`], [.07, `rgba(120,96,64,${.35 * life})`]]) {
        g.strokeStyle = col; g.lineWidth = z * lw; g.beginPath();
        for (let k = 0; k <= n; k++) { const s = k / n, wob = Math.sin(s * 6.283 * 1.3 + x) * .12 * Math.sin(s * Math.PI), ux = fx + (wx - fx) * s + nx * wob, uy = fy + (wy - fy) * s + ny * wob, j = campTileOf(ux, uy), [px, py] = iso(ux, uy, j); if (k && wetSpot(ux, uy, 0)) break; if (k) g.lineTo(px, py); else g.moveTo(px, py); }
        g.stroke(); }
    } }
  }
}
// the nearest water the band walks to: a brook, river, lake or the shore (within five tiles), as tile coords on its edge
function campWater(i) {
  const S = R.S, x = i % S, y = (i / S) | 0; let best = null, bd = 26;
  for (let dy = -5; dy <= 5; dy++) for (let dx = -5; dx <= 5; dx++) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= S || yy >= S) continue; const j = yy * S + xx;
    const wet = R.type[j] === 2 || R.type[j] === 1 || (typeof isBrook === 'function' && isBrook(j)); if (!wet || !(dx || dy)) continue; const d = dx * dx + dy * dy; if (d < bd) { bd = d; best = [xx + .5 - dx / Math.hypot(dx, dy) * .35, yy + .5 - dy / Math.hypot(dx, dy) * .35]; } }
  return best;
}
// the camp itself, drawn every frame (the fire flickers, the woodpile shrinks): everything sorted back to front
function drawCamp(g, cx, cy, z, t) {
  const b = R.band, site = b.tiles[b.camp] || {}, life = campLife(b), n = b.people.length, it = b.items, x = b.camp % R.S, y = (b.camp / R.S) | 0;
  const P = (u, v) => footAt(x + u, y + v), FU = .55, FV = .45;
  const add = (u, v, f, w = .3, h = .5) => { const [px, py] = P(u, v); stand(g, x + u + y + v, f, px, py, z * w, z * h); }, flat = (u, v, f) => stand(g, FLAT + x + u + y + v, f, ...P(u, v), 0, 0); // flat: people step on it, never behind it
  const dry1 = (u, v) => !wetSpot(x + u, y + v); // ground.js: the water as it is drawn
  const land = (u, v) => dry1(u, v) && dry1(u + .3, v) && dry1(u - .3, v) && dry1(u, v + .3) && dry1(u, v - .3); // shores are drawn rounded: keep clear of them
  const spot = (...c) => c.find(([u, v]) => land(u, v)); // the first of these places that is dry ground
  // hearth: ash bed, charred wood, a stone ring if there are stones, the flame
  flat(FU, FV, g => {
    const [fx, fy] = P(FU, FV);
    if (b.fire.lit) { const gl = g.createRadialGradient(fx, fy, 0, fx, fy, z * .7); gl.addColorStop(0, 'rgba(255,170,80,.28)'); gl.addColorStop(1, 'rgba(255,170,80,0)'); g.fillStyle = gl; g.beginPath(); g.ellipse(fx, fy, z * .7, z * .35, 0, 0, 7); g.fill(); }
    const ash = .14 + .05 * life;
    g.fillStyle = '#5a554e'; g.beginPath(); g.ellipse(fx, fy, z * ash, z * ash * .48, 0, 0, 7); g.fill();
    g.fillStyle = '#8c877e'; g.beginPath(); g.ellipse(fx - z * .02, fy - z * .01, z * ash * .7, z * ash * .3, 0, 0, 7); g.fill();
    g.fillStyle = '#231a14'; g.beginPath(); g.ellipse(fx, fy, z * .08, z * .035, 0, 0, 7); g.fill();
    g.strokeStyle = '#2e2018'; g.lineWidth = Math.max(1.5, z * .03); g.lineCap = 'round'; // charred sticks laid in a star
    for (let k = 0; k < 4; k++) { const a = k * 1.57 + .4; g.beginPath(); g.moveTo(fx + Math.cos(a) * z * .13, fy + Math.sin(a) * z * .06); g.lineTo(fx + Math.cos(a) * z * .02, fy + Math.sin(a) * z * .01 - z * .02); g.stroke(); }
    if (b.fire.lit) for (let k = 0; k < 5; k++) { const a = k * 1.3, f = .5 + .5 * Math.sin(t * 5 + k * 2); g.fillStyle = `rgba(255,${120 + 60 * f | 0},40,${.6 + .4 * f})`; g.beginPath(); g.arc(fx + Math.cos(a) * z * .05, fy + Math.sin(a) * z * .022, Math.max(1, z * .012), 0, 7); g.fill(); }
    if ((site.pebble || 0) >= 6) for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283, sx = fx + Math.cos(a) * z * .2, sy = fy + Math.sin(a) * z * .095, r = z * (.04 + hash2(x, k, 920) * .015);
      g.fillStyle = '#6f6a60'; g.beginPath(); g.ellipse(sx, sy + r * .25, r * 1.15, r * .75, 0, 0, 7); g.fill(); g.fillStyle = '#a7a194'; g.beginPath(); g.ellipse(sx - r * .15, sy, r, r * .6, 0, 0, 7); g.fill(); }
  });
  if (b.fire.lit) add(FU, FV, g => { const [fx, fy] = P(FU, FV); { const sm = b.fire.smoke || 0; flame(g, fx, fy - z * .02, z * .26 * (1 - .45 * sm), t); drawFireSmoke(g, fx, fy, z, t, sm); } }, .3, .7);
  const rock = inCave(b); if (rock && b.fire.lit) add(CAVE.at, CAVE.at + .03, g => { const [px, py] = P(CAVE.at, CAVE.at); drawCaveGlow(g, px, py, z, t); });
  // seats round the fire: logs if they have logs, else flat stones; one per person sitting, more as the camp settles
  const nSeat = Math.min(n, 2 + Math.floor(life * 6));
  for (let k = 0; k < nSeat; k++) { const a = k / Math.max(1, n) * 6.283 + .4, u = FU + Math.cos(a) * .34, v = FV + Math.sin(a) * .34; if (!land(u, v)) continue; const isLog = (it.log || 0) >= 1 ? k % 2 === 0 : (it.stick || 0) > 20 && k % 3 === 0;
    (isLog ? add : flat)(u - .04, v - .04, g => { const [px, py] = P(u, v);
      if (isLog) { const ta = a + 1.57, [ex, ey] = [Math.cos(ta) - Math.sin(ta), (Math.cos(ta) + Math.sin(ta)) * .5], L = z * .1, ll = Math.hypot(ex, ey) || 1, dx = ex / ll * L, dy = ey / ll * L, r = z * .035;
        g.strokeStyle = '#5b3e24'; g.lineWidth = r * 2.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(px - dx, py - dy + r * .3); g.lineTo(px + dx, py + dy + r * .3); g.stroke();
        g.strokeStyle = '#7a5532'; g.lineWidth = r * 1.6; g.beginPath(); g.moveTo(px - dx, py - dy); g.lineTo(px + dx, py + dy); g.stroke();
        g.fillStyle = '#c9a56e'; g.beginPath(); g.ellipse(px + dx, py + dy, r * .75, r * .6, 0, 0, 7); g.fill(); }
      else { const r = z * .05; g.fillStyle = '#716c62'; g.beginPath(); g.ellipse(px, py + r * .2, r * 1.3, r * .7, 0, 0, 7); g.fill(); g.fillStyle = '#9d978a'; g.beginPath(); g.ellipse(px, py - r * .05, r * 1.15, r * .5, 0, 0, 7); g.fill(); } }); }
  // sleeping places at the back, away from the smoke (in a cave they are inside, out of sight): hides if the band has them, else heaped grass and leaves
  if (life > .03 && !rock) { const inside = typeof shPlacesAt === 'function' ? shPlacesAt(R, b, b.camp) : 0, nb = Math.ceil(Math.max(0, n - inside) / 2.2), hides = Math.min(nb, Math.floor((it.hide || 0) / 1.5)), dry = R.day % 360 > 230 || R.T < 0;
    const step = Math.min(.55, 2.6 / Math.max(1, nb)), cand = []; for (let q = 0; q < 24; q++) { const a = 3.93 + (q % 2 ? 1 : -1) * Math.ceil(q / 2) * step + (nb % 2 ? 0 : step / 2), rr = .6 + (q % 2) * .08, u = FU + Math.cos(a) * rr, v = FV + Math.sin(a) * rr; if (land(u, v)) cand.push([a, u, v]); if (cand.length >= nb) break; }
    for (let k = 0; k < cand.length; k++) { const [a, u, v] = cand[k], hide = k < hides;
      flat(u, v, g => { const ta = a + 1.57, tu = Math.cos(ta), tv = Math.sin(ta), ru = Math.cos(a), rv = Math.sin(a), L = .19, W = .1, pts = [];
        for (let q = 0; q < 14; q++) { const s = q / 14 * 6.283, w = W * (1 + .12 * Math.sin(s * 3 + k)); pts.push(P(u + Math.cos(s) * L * tu + Math.sin(s) * w * ru, v + Math.cos(s) * L * tv + Math.sin(s) * w * rv)); }
        const shape = dy => { g.beginPath(); pts.forEach(([px, py], q) => q ? g.lineTo(px, py + dy) : g.moveTo(px, py + dy)); g.closePath(); };
        g.fillStyle = 'rgba(40,30,20,.25)'; shape(z * .02); g.fill();
        g.fillStyle = hide ? '#8a5e3a' : dry ? '#b8a462' : '#9cab5a'; shape(0); g.fill();
        const [mx, my] = P(u, v); g.strokeStyle = hide ? '#b7895c' : dry ? '#d6c486' : '#c3c97a'; g.lineWidth = Math.max(1, z / 80);
        g.beginPath(); for (let q = 0; q < 7; q++) { const [px, py] = pts[(q * 2 + k) % 14]; g.moveTo(px * .55 + mx * .45, py * .55 + my * .45); g.lineTo(px * .3 + mx * .7 + z * .01, py * .3 + my * .7 - z * .02); } g.stroke();
        const [hx, hy] = P(u + tu * L * .7, v + tv * L * .7); g.fillStyle = hide ? '#a77b52' : dry ? '#a08e50' : '#87964c'; g.beginPath(); g.ellipse(hx, hy - z * .015, z * .05, z * .03, 0, 0, 7); g.fill(); }); } } // a rolled-up bundle for a pillow
  // the heaps: branches, stones, straw, food and all the rest (piles.js)
  campHeaps(b, P, z, (u, v, f) => add(u, v, f));
  // the knapping corner: an anvil stone, a hammerstone and a scatter of sharp flakes that grows with every day here
  const knap = (it.flint || 0) + (it.pebble || 0) > 0 || (b.techs && b.techs.length) || (b.caps.cut || 0) > 0;
  const kp = spot([.2, .82], [.85, .15], [.1, .3], [.9, .9]); if (knap && kp) flat(kp[0], kp[1], g => {
    const [px, py] = P(kp[0], kp[1]), r = z * .07;
    const nf = 3 + Math.round(life * 14); for (let k = 0; k < nf; k++) { const a = hash2(x, k, 940) * 6.283, d = (.3 + hash2(y, k, 941)) * z * .14, fx = px + Math.cos(a) * d, fy = py + Math.sin(a) * d * .5, s = z * (.012 + hash2(k, y, 942) * .014), ra = hash2(k, x, 943) * 6.283;
      g.fillStyle = (it.flint || 0) > 0 && k % 2 ? '#4f565c' : '#d3d5d2'; g.beginPath(); g.moveTo(fx + Math.cos(ra) * s * 1.6, fy + Math.sin(ra) * s * .8); g.lineTo(fx + Math.cos(ra + 2.2) * s, fy + Math.sin(ra + 2.2) * s * .5); g.lineTo(fx + Math.cos(ra + 4) * s, fy + Math.sin(ra + 4) * s * .5); g.fill(); }
    g.fillStyle = '#625d54'; g.beginPath(); g.ellipse(px, py + r * .25, r * 1.4, r * .75, 0, 0, 7); g.fill(); g.fillStyle = '#948e82'; g.beginPath(); g.ellipse(px, py, r * 1.25, r * .55, -.1, 0, 7); g.fill();
    g.fillStyle = '#b5ab96'; g.beginPath(); g.ellipse(px + r * 1.5, py + r * .3, r * .45, r * .35, 0, 0, 7); g.fill(); // the hammerstone
  });
  // a drying rack: two forked sticks and a crossbar, with a hide stretched on it, or strips of meat and fish
  const meat = (b.food.meat || 0) + (b.food.fish || 0) > .02, hideUp = (it.hide || 0) > 0;
  const rk = campRack(b); if (rk) add(rk[0], rk[1], g => {
    const [ax, ay] = P(rk[2], rk[3]), [bx, by] = P(rk[4], rk[5]), h = z * .32; g.strokeStyle = '#6b4a2c'; g.lineWidth = Math.max(1.5, z * .02); g.lineCap = 'round';
    g.beginPath(); for (const [qx, qy] of [[ax, ay], [bx, by]]) { g.moveTo(qx, qy); g.lineTo(qx, qy - h); g.moveTo(qx, qy - h * .92); g.lineTo(qx - z * .03, qy - h * 1.05); g.moveTo(qx, qy - h * .92); g.lineTo(qx + z * .03, qy - h * 1.05); } g.stroke();
    g.lineWidth = Math.max(1.2, z * .016); g.beginPath(); g.moveTo(ax, ay - h * .95); g.lineTo(bx, by - h * .95); g.stroke();
    if (hideUp) { g.fillStyle = '#a77b52'; g.beginPath(); g.moveTo(ax + (bx - ax) * .12, ay + (by - ay) * .12 - h * .95); g.lineTo(ax + (bx - ax) * .88, ay + (by - ay) * .88 - h * .95); g.lineTo(ax + (bx - ax) * .82, ay + (by - ay) * .82 - h * .3); g.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 - h * .2, ax + (bx - ax) * .18, ay + (by - ay) * .18 - h * .35); g.closePath(); g.fill(); g.strokeStyle = 'rgba(60,40,20,.4)'; g.lineWidth = 1; g.stroke(); }
    if (meat) { g.strokeStyle = '#8e3b2a'; g.lineWidth = Math.max(1.5, z * .02); g.beginPath(); for (let k = 0; k < 4; k++) { const s = .2 + k * .2, qx = ax + (bx - ax) * s, qy = ay + (by - ay) * s - h * .95; g.moveTo(qx, qy); g.lineTo(qx + z * .005, qy + h * (.3 + .1 * (k % 2))); } g.stroke(); }
  });
}
// where the drying rack stands, clear of the seats and the heaps; null when there is nothing to hang on it
function campRack(b) { const it = b.items; if (!((b.food.meat || 0) + (b.food.fish || 0) > .02 || (it.hide || 0) > 0) || campLife(b) <= .2 || inCave(b)) return null; const x = b.camp % R.S, y = (b.camp / R.S) | 0; return [[.98, -.08, .92, .07, 1.04, -.23], [-.12, .42, -.18, .27, -.06, .57], [.42, 1.02, .27, .96, .57, 1.08]].find(([u, v]) => !wetSpot(x + u, y + v, .15) && !(b.shelters || []).some(s => Math.hypot(s.x - x - u, s.y - y - v) < sbRadius({ parts: s.plan || s.parts }) * SB.m + .2)) || null; }
// shelters the band built, drawn from their own parts (same scale as people: 1.6 m is a person's height)
function shFrameOf(s) { const k = (s.v || 0) + '|' + s.parts.length; if (s._fk !== k) { s._fk = k; s._F = shFrame({ parts: s.parts, cov: s.cov }, R.band.caps); } return s._F; } // worked out again only when something changed
function drawShelterAt(g, s, ox, oy, z, ghost) {
  const F = shFrameOf(s), k = z * SB.m, down = s.down || {}, items = [], hands = (s.todo || []).filter(t => t.st === 1); // a person (about 2.75 s tall, s = .135 z) is 1.6 m
  const P = q => [ox + (q[0] - q[1]) * k, oy + (q[0] + q[1]) * k * .5 - q[2] * k, q[0] + q[1]], fallen = s.frame < .5 ? 1 - s.frame * 2 : 0;
  const poly = pts => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); };
  const line = (a, c, w, col) => { const A = P(a), C = P(c); items.push([(A[2] + C[2]) / 2 - .01, () => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(C[0], C[1]); g.stroke(); }]); };
  const part = (p, up) => { // up: 0 lies on the ground .. 1 stands in its place
    const w = Math.max(1, z * (p.k === 'log' || p.m === 'log' ? .022 : .013)), col = p.k === 'log' || p.m === 'log' ? '#6b4a2c' : '#8a6238';
    if (p.k === 'pole' || p.k === 'log') { const t = shTip(p), L = p.cut ? shD3([p.x, p.y, 0], t) : SH_LEN[p.k], h = Math.hypot(t[0] - p.x, t[1] - p.y), a = h > .05 ? Math.atan2(t[1] - p.y, t[0] - p.x) : .6, e = Math.atan2(t[2], h) * up; line([p.x, p.y, 0], [p.x + Math.cos(a) * Math.cos(e) * L, p.y + Math.sin(a) * Math.cos(e) * L, Math.sin(e) * L + .02], w, col); }
    else if (p.k === 'ridge') line([p.a[0], p.a[1], p.a[2] * up], [p.b[0], p.b[1], p.b[2] * up], w, col);
    else if (p.k === 'hoop') for (let q = 0; q < 6; q++) { const A = shHoopPt(p, q / 6), C = shHoopPt(p, (q + 1) / 6); A[2] *= up; C[2] *= up; line(A, C, w, '#7d8a4e'); }
    else if (p.k === 'tie' && z >= 40) { const A = P([p.x, p.y, p.z]); items.push([A[2] + .02, () => { g.strokeStyle = '#e6c27a'; g.lineWidth = Math.max(1, z * .016); g.beginPath(); g.ellipse(A[0], A[1], z * .03, z * .016, 0, 0, 7); g.stroke(); }]); } };
  { const r = sbRadius({ parts: s.plan || s.parts }); g.fillStyle = s.todo && s.todo.length ? 'rgba(120,92,60,.35)' : 'rgba(40,30,20,.18)'; g.beginPath(); g.ellipse(ox, oy, r * k * 1.35, r * k * .68, 0, 0, 7); g.fill(); }
  // what is still to come, as thin dashes on the ground and in the air
  if (s.todo && s.todo.length && z >= 26) { g.save(); g.setLineDash([z * .04, z * .05]); g.strokeStyle = 'rgba(255,240,205,.42)'; g.lineWidth = Math.max(1, z * .008); g.beginPath();
    for (const t of s.todo) if (t.st === 0 && t.t === 'part' && t.p.k !== 'tie') { const p = t.p; if (p.k === 'hoop') { for (let q = 0; q <= 8; q++) { const A = P(shHoopPt(p, q / 8)); q ? g.lineTo(A[0], A[1]) : g.moveTo(A[0], A[1]); } continue; } const A = P(p.k === 'ridge' ? p.a : [p.x, p.y, 0]), C = P(p.k === 'ridge' ? p.b : shTip(p)); g.moveTo(A[0], A[1]); g.lineTo(C[0], C[1]); }
    g.stroke(); g.restore(); }
  const holes = (f, pts, c) => { poly(pts); g.save(); g.clip(); const n = Math.round((.8 - c) * 9), salt = f.key.length + f.key.charCodeAt(f.key.length - 1); // worn through
    for (let q = 0; q < n; q++) { const u = hash2(q, s.uid || 0, 41 + salt), v = hash2(s.uid || 0, q, 43 + salt), i = q % (pts.length - 1), at = j => pts[0][j] + (pts[i + 1][j] - pts[0][j]) * u * .9 + (pts[(i + 2) % pts.length][j] - pts[0][j]) * v * .4; g.fillStyle = 'rgba(22,14,8,.72)'; g.beginPath(); g.ellipse(at(0), at(1), k * (.1 + .16 * u), k * (.08 + .12 * v), u * 3, 0, 7); g.fill(); } g.restore(); };
  const cover = (f, L, c, grow) => { const pts = f.pts.map(P);
    items.push([pts.reduce((a, q) => a + q[2], 0) / pts.length, () => { g.save(); if (grow < 1) { const y1 = Math.max(...pts.map(q => q[1])), y0 = Math.min(...pts.map(q => q[1])), x0 = Math.min(...pts.map(q => q[0])); g.beginPath(); g.rect(x0 - 2, y1 - (y1 - y0) * grow, 1e4, 1e4); g.clip(); } // a new cover goes on from the bottom up
      coverPaint(g, pts, L, z >= 40); const sh = shShade(f); if (sh) { poly(pts); g.fillStyle = `rgba(20,12,4,${sh})`; g.fill(); }
      if (c < .75) holes(f, pts, c); poly(pts); g.strokeStyle = 'rgba(40,25,10,.35)'; g.lineWidth = 1; g.stroke(); g.restore(); }]); };
  const leaks = []; F.faces.forEach(f => { const L = s.cov[f.key] || []; if (!L.length) return; const c = sbHeld(s, f.key), mend = hands.find(t => t.t === 'patch' && t.key === f.key);
    if (mend) { cover(f, L, 1, sbDoneShare(s, mend)); return; } if (c > .05) cover(f, L, c, 1); if (c < .45 && !ghost) leaks.push(f); });
  for (const t of hands) if (t.t === 'cov') { const f = F.faces.find(f => f.key === t.key); if (f && !(s.cov[t.key] || []).length) cover(f, [t.m], 1, sbDoneShare(s, t)); } else if (t.t === 'part') part(t.p, sbDoneShare(s, t));
  for (const p of s.parts) { const up = down[p.id] || (fallen && hash2(p.id, s.uid || 0, 33) < fallen) ? 0 : 1, rs = !up && hands.find(t => t.t === 'raise' && t.id === p.id); part(p, rs ? sbDoneShare(s, rs) : up); }
  if (z >= 30) if ((s.fits || []).length) { const N = new Map(ghost ? [] : keptSpots(R.band).map(p => [p.x, p.n])); for (const x of s.fits) { const A = P([x.x, x.y, 0]); items.push([A[2] - .3, () => fitDraw(g, P, x, performance.now() / 1000, ghost ? 12 : N.get(x) || 0)]); } } // what is inside, seen through the open side
  items.sort((a, c) => a[0] - c[0]); for (const [, f] of items) f();
  if (z >= 26) for (const f of leaks) { const [x, y] = P(f.mid), q = clamp(z * .05, 3, 8); g.setLineDash([3, 3]); g.strokeStyle = 'rgba(150,205,240,.9)'; g.lineWidth = 1.5; poly(f.pts.map(P)); g.stroke(); g.setLineDash([]); // rain comes in here
    g.fillStyle = '#9fd0f0'; g.beginPath(); g.moveTo(x, y - q * 1.5); g.quadraticCurveTo(x + q * 1.3, y + q * .4, x, y + q * .8); g.quadraticCurveTo(x - q * 1.3, y + q * .4, x, y - q * 1.5); g.fill(); }
}
// how far along a step in someone's hands is, 0..1
function sbDoneShare(s, t) { const B = R.band.shBuild; if (!B || B.uid !== s.uid) return 0; const i = s.todo.indexOf(t); for (const id in B.hand) if (B.hand[id].i === i) return clamp(1 - B.hand[id].left / t.w, 0, 1); return 0; }
// faces turned away from the light (it comes from the upper left of the screen) are darker
function shShade(f) { const p = f.pts, u = [p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]], v = [p[p.length - 1][0] - p[0][0], p[p.length - 1][1] - p[0][1], p[p.length - 1][2] - p[0][2]];
  let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) || 1; n = n.map(x => x / l); if (n[2] < 0) n = n.map(x => -x);
  const L = [-.55, -.25, .8], d = n[0] * L[0] + n[1] * L[1] + n[2] * L[2]; return clamp((.75 - d) * .35, 0, .3); }
