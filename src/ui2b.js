
function startRegion(ci) {
  const c = planet.cells[ci]; if (!c.land || c.ice) return;
  $('pinfo').innerHTML = '<p>The land settles: rain, rivers and growth run for a quiet year before your people arrive…</p>';
  setTimeout(() => {
    R = makeRegion(planet, ci, { prehistory: true, path: ui.path || 'visionary' }); selCell = ci;
    $('planet').classList.remove('on'); $('hRegion').textContent = regionName();
    cam.z = 46; centerOn(R.band.camp); ui.z0 = cam.z; ui.dirty = true; openWin('wPeople', true);
    toast(R.band.path === 'clan' ? 'The clan has a fire, a few tools of stone and wood, and elders who remember. Watch your people for a while, then gather the council when you are ready. Keep an eye on the rain: the old valley is drying.' : 'Eight people, no fire, almost nothing in their arms. Watch them for a while, then gather the council when you are ready. The visionary\'s dreams will point the way to the better place.');
  }, 30);
}

// ------------------------------------------------------------- exploration fog
// explored: tiles anyone in the band has ever seen. seen: what they can see right now (camp and where people are)
function fog() {
  const now = performance.now(); if (R._fog && R._fog.band === R.band && now - R._fog.t < 250) return R._fog;
  const F = R._fog && R._fog.band === R.band ? R._fog : { explored: new Uint8Array(R.N), seen: new Uint8Array(R.N), band: R.band };
  F.seen.fill(0); F.t = now; const S = R.S;
  const look = (cx, cy, r) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (dx * dx + dy * dy > r * r) continue; const x = Math.floor(cx) + dx, y = Math.floor(cy) + dy; if (x < 0 || y < 0 || x >= S || y >= S) continue; const i = y * S + x; F.seen[i] = 1; F.explored[i] = 1; } };
  const b = R.band; if (b && !b.gone) { look(b.camp % S + .5, ((b.camp / S) | 0) + .5, 8); for (const p of b.people) if (p.v) look(p.v.x, p.v.y, p.age >= 12 ? 3 : 2); }
  R._fog = F; return F;
}
// ------------------------------------------------------------- isometric view
const map = $('map'); let mg = map.getContext('2d');
function resizeMap() { const r = map.getBoundingClientRect(), dpr = devicePixelRatio || 1; map.width = Math.max(1, r.width * dpr); map.height = Math.max(1, r.height * dpr); mg = map.getContext('2d'); mg.setTransform(dpr, 0, 0, dpr, 0, 0); ui.dirty = true; }
new ResizeObserver(resizeMap).observe(map);
cam.z = 22;
// Smooth rolling terrain: heights live on tile corners, averaged from the tiles around them
let VH = null, VHseed = -1;
function vertexHeights() {
  const S = R.S; if (VH && VHseed === R.seed) return VH;
  VH = new Float32Array((S + 1) * (S + 1));
  for (let vy = 0; vy <= S; vy++) for (let vx = 0; vx <= S; vx++) {
    let s = 0, n = 0, sea = false;
    for (const [dx, dy] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) { const x = vx + dx, y = vy + dy; if (x < 0 || y < 0 || x >= S || y >= S) continue; const i = y * S + x; if (R.type[i] === 1) sea = true; s += R.elev[i]; n++; }
    VH[vy * (S + 1) + vx] = sea ? 0 : Math.max(.015, s / n - .12);
  }
  VHseed = R.seed; return VH;
}
const HS = () => cam.z * 2.4; // pixels per unit of elevation
const vh = (vx, vy) => VH[vy * (R.S + 1) + vx] * HS();
const hPx = i => { const x = i % R.S, y = (i / R.S) | 0; return (vh(x, y) + vh(x + 1, y) + vh(x, y + 1) + vh(x + 1, y + 1)) / 4; };
function iso(x, y, i) { return [(x - y) * cam.z - cam.x, (x + y) * cam.z * .5 - (i >= 0 ? hPx(i) : 0) - cam.y]; }
function vpt(vx, vy) { return [(vx - vy) * cam.z - cam.x, (vx + vy) * cam.z * .5 - vh(vx, vy) - cam.y]; }
function centerOn(i) { vertexHeights(); const r = map.getBoundingClientRect(), x = i % R.S + .5, y = ((i / R.S) | 0) + .5; cam.x = (x - y) * cam.z - r.width / 2; cam.y = (x + y) * cam.z * .5 - hPx(i) - r.height / 2; }
function shadeRGB(c, k) { return `rgb(${clamp(c[0] * k, 0, 255) | 0},${clamp(c[1] * k, 0, 255) | 0},${clamp(c[2] * k, 0, 255) | 0})`; }
function nearSea(i) { for (const j of nbrs8(R, i)) if (R.type[j] === 1) return true; return false; }
function groundCol(i) {
  if (R.field[i]) return [138, 102, 64];
  const m = clamp(R.soilW[i] / CFG.SOIL_CAP, 0, 1), herb = clamp(R.herbC[i] / 1.2, 0, 1), forest = clamp(R.bioC[i] / CFG.FOREST_K, 0, 1);
  let c = mix([176, 164, 102], [104, 146, 62], Math.max(herb, m * .75));
  c = mix(c, [66, 96, 44], forest * .55);
  if (R.type[i] === 2) c = mix(c, [86, 128, 66], .5);
  if (R.stone[i] || R.elev[i] > .74) c = mix(c, [142, 134, 116], .45);
  if (nearSea(i)) c = mix(c, [214, 198, 146], .65);
  if (R.dug[i]) c = mix(c, [110, 80, 52], .5);
  const doy = R.day % 360; if (R.T < 0) c = mix(c, [226, 230, 232], .55); else if (doy > 240 && doy < 300) c = mix(c, [176, 146, 82], .18);
  return c;
}
// The landscape (ground, rivers, trees, rocks) is drawn once into a cache canvas twice the size of the view,
// then only moved or scaled while you pan and zoom. It is redrawn when the view leaves it, when zooming stops,
// or every couple of game days. Animals, people, fire and fog are drawn on top every frame.
function drawStatic(g, r, t) {
  const z = cam.z, S = R.S;
  g.fillStyle = '#0c1410'; g.fillRect(0, 0, r.width, r.height);
  const vis = [];
  // ground colour per tile corner, so neighbouring tiles blend instead of making a chessboard
  const VC = new Array((S + 1) * (S + 1)); const TC = new Array(R.N);
  const vcol = (vx, vy) => { const k = vy * (S + 1) + vx; if (VC[k]) return VC[k]; let c = [0, 0, 0], n = 0; for (const [dx, dy] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) { const xx = vx + dx, yy = vy + dy; if (xx < 0 || yy < 0 || xx >= S || yy >= S) continue; const j = yy * S + xx; if (R.type[j] === 1) continue; const cc = TC[j] || (TC[j] = groundCol(j)); c[0] += cc[0]; c[1] += cc[1]; c[2] += cc[2]; n++; } return VC[k] = n ? [c[0] / n, c[1] / n, c[2] / n] : [214, 198, 146]; };
  // pass 1: ground and sea, back to front
  for (let s = 0; s <= 2 * S - 2; s++) {
    const xa = Math.max(0, s - S + 1), xb = Math.min(S - 1, s);
    for (let x = xa; x <= xb; x++) {
      const y = s - x, i = y * S + x;
      const p0 = vpt(x, y), p1 = vpt(x + 1, y), p2 = vpt(x + 1, y + 1), p3 = vpt(x, y + 1);
      if (p1[0] < -z || p3[0] > r.width + z || p2[1] < -z * 2 || p0[1] > r.height + z * 2) continue;
      vis.push(i);
      let fill;
      if (R.type[i] === 1) { const d = clamp((.12 - R.elev[i]) * 3 + hash2(x, y, 77) * .05, 0, 1); fill = shadeRGB(mix([60, 128, 162], [34, 82, 128], d), 1); }
      else {
        const h0 = VH[y * (S + 1) + x], h1 = VH[y * (S + 1) + x + 1], h2 = VH[(y + 1) * (S + 1) + x + 1], h3 = VH[(y + 1) * (S + 1) + x];
        const light = clamp(1 + ((h0 + h3) - (h1 + h2)) * 9 + ((h0 + h1) - (h2 + h3)) * 3, .72, 1.28);
        const ov = ui.overlay !== 'none' ? overlayVal(i) : null;
        if (ov) fill = shadeRGB(ramp(ov[0], ov[1]), light);
        else {
          const cL = vcol(x, y + 1), cR = vcol(x + 1, y), cT = vcol(x, y), cB = vcol(x + 1, y + 1);
          const gr = g.createLinearGradient(p3[0], (p0[1] + p2[1]) / 2, p1[0], (p0[1] + p2[1]) / 2);
          gr.addColorStop(0, shadeRGB(mix(cL, mix(cT, cB, .5), .3), light)); gr.addColorStop(1, shadeRGB(mix(cR, mix(cT, cB, .5), .3), light));
          fill = gr;
        }
      }
      g.fillStyle = fill; g.strokeStyle = fill; g.lineWidth = 1;
      g.beginPath(); g.moveTo(p0[0], p0[1]); g.lineTo(p1[0], p1[1]); g.lineTo(p2[0], p2[1]); g.lineTo(p3[0], p3[1]); g.closePath(); g.fill(); g.stroke();
      if (z > 14 && R.type[i] !== 1) { // ground texture: tufts and soil flecks
        const [cx, cy] = iso(x + .5, y + .5, i);
        for (let k = 0; k < 5; k++) { const [px, py] = tp(cx, cy, z, hash2(x, y, k + 60), hash2(y, x, k + 61)); g.fillStyle = k % 2 ? 'rgba(0,0,0,.08)' : 'rgba(255,255,220,.07)'; g.fillRect(px, py, z * .12, z * .05); }
        if (z >= 60) closeGround(g, i, x, y, cx, cy, z); // the camp close-up: grass blades, pebbles, flowers, soil
      }
      if (R.type[i] === 1 && z > 10 && hash2(x, y, 4) > .82) { const [cx, cy] = iso(x + .5, y + .5, i); g.strokeStyle = 'rgba(230,245,255,.3)'; g.beginPath(); g.moveTo(cx - z * .3, cy); g.quadraticCurveTo(cx, cy - 2, cx + z * .3, cy); g.stroke(); }
    }
  }
  // pass 2: rivers as smooth ribbons, curving through each tile centre between midpoints
  g.lineCap = 'round'; g.lineJoin = 'round';
  const C = j => iso(j % S + .5, ((j / S) | 0) + .5, j);
  for (const pass of [0, 1]) for (const i of vis) {
    if (R.type[i] !== 2) continue; const d = R.down[i]; const x = i % S, y = (i / S) | 0;
    const [ax, ay] = C(i); let bx, by; if (d >= 0) [bx, by] = C(d); else { bx = ax - z; by = ay - z * .5; }
    const m1 = [(ax + bx) / 2, (ay + by) / 2];
    let hasUp = false; for (const j of nbrs8(R, i)) if (R.down[j] === i && R.type[j] === 2) hasUp = true;
    const w = clamp(z * .12 + Math.log1p(R.sw[i]) * z * .04, z * .1, z * .5);
    g.strokeStyle = pass ? '#5aa6d0' : '#2f6b8f'; g.lineWidth = pass ? w : w + z * .1;
    g.beginPath();
    if (!hasUp) { g.moveTo(ax, ay); g.lineTo(m1[0], m1[1]); }
    if (d >= 0 && R.type[d] === 2) { const dd = R.down[d]; let cx2, cy2; if (dd >= 0) [cx2, cy2] = C(dd); else { cx2 = bx - z; cy2 = by - z * .5; } g.moveTo(m1[0], m1[1]); g.quadraticCurveTo(bx, by, (bx + cx2) / 2, (by + cy2) / 2); }
    else { g.moveTo(m1[0], m1[1]); g.lineTo(bx, by); }
    g.stroke();
    if (pass && z > 14 && hash2(x, y, 2) > .7) { g.strokeStyle = 'rgba(230,245,255,.45)'; g.lineWidth = 1; g.beginPath(); g.moveTo(ax, ay); g.lineTo(ax + (bx - ax) * .2, ay + (by - ay) * .2); g.stroke(); }
  }
  // fords and crossings: stepping stones where a stream is shallow, logs where the band built a crossing
  if (z > 12 && typeof isFord === 'function') for (const i of vis) { if (R.type[i] !== 2) continue; const x = i % S, y = (i / S) | 0, [cx, cy] = C(i);
    if (R.cross && R.cross[i]) { const d = R.down[i], [dx2, dy2] = d >= 0 ? C(d) : [cx - z, cy - z * .5], ang = Math.atan2(dy2 - cy, dx2 - cx) + Math.PI / 2, L = z * .55;
      for (const o of [-1, 1]) { const ox = Math.cos(ang - Math.PI / 2) * z * .06 * o, oy = Math.sin(ang - Math.PI / 2) * z * .06 * o; g.strokeStyle = '#3d2a18'; g.lineWidth = z * .1; g.beginPath(); g.moveTo(cx - Math.cos(ang) * L + ox, cy - Math.sin(ang) * L * .5 + oy); g.lineTo(cx + Math.cos(ang) * L + ox, cy + Math.sin(ang) * L * .5 + oy); g.stroke(); g.strokeStyle = '#8a6440'; g.lineWidth = z * .07; g.stroke(); } }
    else if (isFord(R, i)) { const d = R.down[i], [dx2, dy2] = d >= 0 ? C(d) : [cx - z, cy - z * .5], fl = Math.atan2(dy2 - cy, dx2 - cx), px0 = Math.cos(fl + Math.PI / 2), py0 = Math.sin(fl + Math.PI / 2) * .5;
      g.fillStyle = 'rgba(214,200,150,.55)'; g.beginPath(); g.ellipse(cx, cy, z * .32, z * .16, 0, 0, 7); g.fill(); // shallow, sandy water
      for (let k = -2; k <= 2; k++) { const sx = cx + px0 * z * .13 * k + (hash2(x, k, 31) - .5) * z * .05, sy = cy + py0 * z * .13 * k * 2 + (hash2(y, k, 32) - .5) * z * .03;
        g.fillStyle = '#6f6a5e'; g.beginPath(); g.ellipse(sx, sy + z * .015, z * .065, z * .04, 0, 0, 7); g.fill(); g.fillStyle = '#c4bdaa'; g.beginPath(); g.ellipse(sx - z * .01, sy, z * .05, z * .03, 0, 0, 7); g.fill(); } } }
  return vis.filter(i => R.type[i] === 0); // pass 3 (trees, rocks, fields) is drawn bit by bit, see stepCache
}
// The landscape is redrawn into a fresh cache a slice at a time (about 10 ms per frame), so the map never freezes;
// the old cache stays on screen until the new one is complete.
const CACHE_M = 1.6; // the cache covers this many view widths, so short pans need no redraw
function startCache(now, W, H) {
  const dpr = devicePixelRatio || 1, M = CACHE_M, old = ui.job;
  const cv = (old && old.cv) || ui.spare || document.createElement('canvas'); ui.spare = null;
  if (cv.width !== Math.round(W * M * dpr) || cv.height !== Math.round(H * M * dpr)) { cv.width = Math.round(W * M * dpr); cv.height = Math.round(H * M * dpr); }
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const J = { cv, g, cx: cam.x - W * (M - 1) / 2, cy: cam.y - H * (M - 1) / 2, cz: cam.z, W, H, day: R.day, key: cacheKey(), pos: 0, t: now };
  withCam(J, () => { J.list = drawStatic(g, { width: W * M, height: H * M }, now / 1000); });
  ui.job = J; return J;
}
function withCam(J, f) { const o = [cam.x, cam.y, cam.z]; cam.x = J.cx; cam.y = J.cy; cam.z = J.cz; try { f(); } finally { [cam.x, cam.y, cam.z] = o; } }
function stepCache(now, budget) {
  const J = ui.job; if (!J) return; const t0 = performance.now(), S = R.S;
  withCam(J, () => { const z = J.cz; while (J.pos < J.list.length) { const i = J.list[J.pos++], x = i % S, y = (i / S) | 0, [cx, cy] = iso(x + .5, y + .5, i); drawTileThings(J.g, i, x, y, cx, cy, z, now / 1000); if ((J.pos & 15) === 0 && performance.now() - t0 > budget) break; } });
  if (J.pos >= J.list.length) { if (ui.cache) ui.spare = ui.cache.cv; ui.cache = J; ui.job = null; }
}
const cacheKey = () => [ui.overlay, R.crossN || 0, VHseed, R.band ? R.band.camp : 0, ui.staticV || 0, R.seed].join('|');
function drawIso(now) {
  if (!R) return;
  vertexHeights(); if (typeof villFollow === 'function') villFollow();
  const r = map.getBoundingClientRect(), W = r.width, H = r.height, g = mg, z = cam.z, S = R.S, t = now / 1000;
  let C = ui.cache;
  const settled = now - (ui.zoomT || 0) > 160, key = cacheKey();
  const covers = A => A && A.cz === z && A.W === W && A.H === H && A.key === key && cam.x >= A.cx && cam.y >= A.cy && cam.x + W <= A.cx + A.W * CACHE_M && cam.y + H <= A.cy + A.H * CACHE_M;
  const stale = !C || !covers(C) || (R.day !== C.day && now - C.t > 1500);
  if (stale && (settled || !C) && !(ui.job && covers(ui.job) && (R.day === ui.job.day || now - ui.job.t < 1500))) startCache(now, W, H);
  if (ui.job) { stepCache(now, C ? 10 : 1e9); C = ui.cache; }
  g.fillStyle = '#0c1410'; g.fillRect(0, 0, W, H);
  const k = z / C.cz; // while zooming, stretch the cached picture until zooming stops
  g.drawImage(C.cv, C.cx * k - cam.x, C.cy * k - cam.y, C.W * CACHE_M * k, C.H * CACHE_M * k);
  // what is on screen now
  const vis = [];
  for (let i = 0; i < R.N; i++) { if (R.type[i] === 1) continue; const [cx, cy] = iso(i % S + .5, ((i / S) | 0) + .5, i); if (cx < -z * 2 || cx > W + z * 2 || cy < -z * 3 || cy > H + z * 2) continue; vis.push(i); }
  vis.sort((a, b) => (a % S + ((a / S) | 0)) - (b % S + ((b / S) | 0)));
  bucketPeople();
  for (const i of vis) { const x = i % S, y = (i / S) | 0, [cx, cy] = iso(x + .5, y + .5, i); if (R.type[i] === 0) drawTileDyn(g, i, x, y, cx, cy, z, t); drawPeopleOn(g, i, t); } // people wading a river are drawn too
  drawNight(g, W, H, z, t);
  // pass 4: exploration fog. Black where nobody has been; dimmed where you have been but nobody is now
  if (!ui.noFog) { const F = fog(), dim = new Path2D(), dark = new Path2D();
    for (let i = 0; i < R.N; i++) { if (F.seen[i]) continue; const x = i % S, y = (i / S) | 0, p0 = vpt(x, y), p1 = vpt(x + 1, y), p2 = vpt(x + 1, y + 1), p3 = vpt(x, y + 1); if (p1[0] < -z || p3[0] > W + z || p2[1] < -z * 2 || p0[1] - z * 2 > H) continue;
      if (F.explored[i]) { dim.moveTo(p0[0], p0[1]); dim.lineTo(p1[0], p1[1]); dim.lineTo(p2[0], p2[1]); dim.lineTo(p3[0], p3[1]); dim.closePath(); }
      else { const L = z * 1.6; dark.moveTo(p0[0], p0[1] - L); dark.lineTo(p1[0] + .5, p1[1] - L); dark.lineTo(p1[0] + .5, p1[1]); dark.lineTo(p2[0], p2[1] + .5); dark.lineTo(p3[0] - .5, p3[1]); dark.lineTo(p3[0] - .5, p3[1] - L); dark.closePath(); } }
    g.fillStyle = 'rgba(8,12,10,.5)'; g.fill(dim); g.fillStyle = '#0b100d'; g.fill(dark); }
  if (ui.sel >= 0) outline(ui.sel, '#ffffff');
  if (typeof drawVillOverlay === 'function') drawVillOverlay(g);
  if (typeof drawThoughts === 'function') drawThoughts(g);
  if (ui.hoverTile >= 0 && ui.tool !== 'inspect') outline(ui.hoverTile, '#f2a43a');
}
// extra ground detail when the view is close enough to see single blades and stones
function closeGround(g, i, x, y, cx, cy, z) {
  const herb = clamp(R.herbC[i] / 1.2, 0, 1), dry = R.day % 360 > 230 || R.T < 0, stony = R.stone[i] || R.elev[i] > .72, n = Math.round(10 + herb * 40);
  g.lineWidth = Math.max(1, z / 90); g.lineCap = 'round';
  for (let k = 0; k < n; k++) { const u = hash2(x * 7 + k, y, 91), v = hash2(y * 7 + k, x, 92), [px, py] = tp(cx, cy, z, u, v), hh = z * (.03 + hash2(k, x + y, 93) * .05) * (.5 + herb);
    g.strokeStyle = dry ? (k % 3 ? '#b39a58' : '#9c8648') : (k % 3 ? 'rgba(70,110,40,.85)' : 'rgba(120,160,70,.85)'); g.beginPath(); g.moveTo(px, py); g.lineTo(px - hh * .35, py - hh); g.moveTo(px, py); g.lineTo(px + hh * .3, py - hh * .9); g.stroke(); }
  for (let k = 0; k < (stony ? 9 : 3); k++) { const [px, py] = tp(cx, cy, z, hash2(x, y * 3 + k, 94), hash2(y, x * 3 + k, 95)), r = z * (.015 + hash2(k, x, 96) * .025);
    g.fillStyle = '#6f6a5e'; g.beginPath(); g.ellipse(px, py + r * .3, r * 1.2, r * .7, 0, 0, 7); g.fill(); g.fillStyle = '#a9a394'; g.beginPath(); g.ellipse(px - r * .2, py, r, r * .6, 0, 0, 7); g.fill(); }
  if (!dry && herb > .4) for (let k = 0; k < 4; k++) { if (hash2(x, y, 97 + k) > .5) continue; const [px, py] = tp(cx, cy, z, hash2(x, k, 98), hash2(y, k, 99)); g.fillStyle = ['#e8d36a', '#f1efe6', '#b98fd0', '#e89a5a'][k]; g.beginPath(); g.arc(px, py - z * .03, Math.max(1.2, z * .012), 0, 7); g.fill(); }
}
function outline(i, c) { const g = mg, z = cam.z, [cx, cy] = iso(i % R.S + .5, ((i / R.S) | 0) + .5, i); g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); g.moveTo(cx, cy - z * .5); g.lineTo(cx + z, cy); g.lineTo(cx, cy + z * .5); g.lineTo(cx - z, cy); g.closePath(); g.stroke(); }
// local tile coords (u,v in 0..1) → screen
function tp(cx, cy, z, u, v) { return [cx + (u - v) * z, cy + (u + v - 1) * z * .5]; }
// Trees are drawn once per zoom level into small sprites, then stamped: this keeps panning and zooming smooth
const TREES = { z: 0, dpr: 0, m: new Map() };
function treeSprite(zIgnored, conifer, size, hfac, hueB, autumn) {
  const z = zIgnored >= 60 ? 160 : 64, dpr = Math.min(2, devicePixelRatio || 1); // drawn once at a fixed size and scaled when stamped
  if (TREES.dpr !== dpr) { TREES.dpr = dpr; TREES.m.clear(); }
  const key = z + '|' + (conifer ? 1 : 0) + '|' + size.toFixed(3) + '|' + hfac.toFixed(2) + '|' + hueB + '|' + (autumn ? 1 : 0); let cv = TREES.m.get(key); if (cv) return cv;
  cv = document.createElement('canvas'); cv.width = Math.ceil(z * 1.2 * dpr); cv.height = Math.ceil(z * 2 * dpr); const g = cv.getContext('2d'); g.scale(cv.width / (z * 1.2), cv.height / (z * 2));
  const px = z * .6, py = z * 1.8, hgt = z * 1.1 * size * hfac;
      g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(px + z * .12, py, z * .28 * size, z * .12 * size, 0, 0, 7); g.fill();
      g.fillStyle = '#5c3d22'; g.fillRect(px - z * .04, py - hgt * .45, z * .08, hgt * .45);
      if (conifer) { for (let l = 0; l < 3; l++) { const w = z * .3 * size * (1 - l * .25), yy = py - hgt * (.3 + l * .25); g.fillStyle = l % 2 ? '#2c6436' : '#235a2f'; g.beginPath(); g.moveTo(px, yy - hgt * .35); g.lineTo(px + w, yy); g.lineTo(px - w, yy); g.fill(); } }
      else { const rr = z * .32 * size, cy2 = py - hgt * .62, hue = hueB; g.fillStyle = hue ? '#2d5a26' : '#33622a'; for (const [ox, oy, rf] of [[-.45, .15, .7], [.45, .15, .7], [0, -.3, .75], [0, .1, .85]]) { g.beginPath(); g.arc(px + ox * rr, cy2 + oy * rr, rr * rf, 0, 7); g.fill(); } g.fillStyle = hue ? '#4f8a3a' : '#5a9440'; g.beginPath(); g.arc(px - rr * .25, cy2 - rr * .35, rr * .45, 0, 7); g.fill(); g.fillStyle = 'rgba(190,220,120,.35)'; g.beginPath(); g.arc(px - rr * .35, cy2 - rr * .5, rr * .2, 0, 7); g.fill(); if (autumn) { g.fillStyle = 'rgba(214,140,50,.55)'; g.beginPath(); g.arc(px + rr * .3, py - hgt * .6, rr * .5, 0, 7); g.fill(); } }
  TREES.m.set(key, cv); return cv;
}
function drawTileThings(g, i, x, y, cx, cy, z, t) {
  const b = R.band;
  if (R.herbC[i] > .35 && z > 12 && !R.field[i]) { g.strokeStyle = R.day % 360 > 230 ? '#b9a45e' : '#5f9a3e'; g.lineWidth = 1; g.beginPath(); for (let k = 0; k < 4; k++) { const [px, py] = tp(cx, cy, z, hash2(x, y, k + 40), hash2(y, x, k + 41)); g.moveTo(px, py); g.lineTo(px - 2, py - z * .18); g.moveTo(px, py); g.lineTo(px + 2, py - z * .16); } g.stroke(); }
  if (R.flint[i]) { for (let k = 0; k < 4; k++) { const [px, py] = tp(cx, cy, z, .2 + hash2(x, k, 5) * .6, .2 + hash2(y, k, 6) * .6); g.fillStyle = '#e9e6dc'; g.beginPath(); g.ellipse(px, py, z * .09, z * .05, 0, 0, 7); g.fill(); g.fillStyle = '#4a4e5a'; g.fillRect(px - 1, py - 1, 2, 2); } }
  if (R.clay[i]) { const [px, py] = tp(cx, cy, z, .35, .6); g.fillStyle = 'rgba(176,112,70,.45)'; g.beginPath(); g.ellipse(px, py, z * .22, z * .08, 0, 0, 7); g.fill(); }
  if ((R.stone[i] || R.elev[i] > .72) && z > 10) { g.fillStyle = '#b5b1a5'; for (let k = 0; k < 3; k++) { const [px, py] = tp(cx, cy, z, hash2(x, k, 7), hash2(y, k, 8)); g.beginPath(); g.ellipse(px, py, z * .07, z * .045, 0, 0, 7); g.fill(); } }
  if (R.dug[i]) { const [px, py] = tp(cx, cy, z, .5, .5); g.fillStyle = '#3a2717'; g.beginPath(); g.ellipse(px, py, z * .38, z * .17, 0, 0, 7); g.fill(); g.fillStyle = '#5d4128'; g.beginPath(); g.ellipse(px, py - 2, z * .38, z * .12, 0, Math.PI, 0); g.fill(); }
  if (R.field[i]) { const cr = clamp(R.cropC[i] / .7, 0, 1), cc = R.day % 360 > 170 ? mix([150, 120, 60], [226, 192, 80], cr) : mix([110, 90, 55], [116, 176, 66], cr); g.strokeStyle = shadeRGB(cc, 1); g.lineWidth = Math.max(1, z * .08); for (let k = 1; k < 5; k++) { const [a1, a2] = tp(cx, cy, z, k / 5, .08), [b1, b2] = tp(cx, cy, z, k / 5, .92); g.beginPath(); g.moveTo(a1, a2); g.lineTo(b1, b2); g.stroke(); } }
  if (R.stump[i] && R.bioC[i] < 5 && z > 10) { g.fillStyle = '#6b4a2e'; for (let k = 0; k < 3; k++) { const [px, py] = tp(cx, cy, z, hash2(x, y, k + 20), hash2(y, x, k + 30)); g.fillRect(px - 2, py - 3, 4, 3); } }
  // trees, drawn back to front inside the tile
  const bio = R.cave && R.cave[i] ? Math.min(R.bioC[i], 6) : R.bioC[i];
  if (bio > 3) {
    const n = Math.min(6, Math.ceil(bio / 7)), size = .6 + .45 * clamp(bio / CFG.FOREST_K, 0, 1), conifer = R.elev[i] > .55;
    const pts = []; for (let k = 0; k < n; k++) pts.push([.1 + hash2(x, y, k * 3 + 1) * .8, .1 + hash2(x, y, k * 3 + 2) * .8, k]);
    pts.sort((a, b2) => (a[0] + a[1]) - (b2[0] + b2[1]));
    for (const [u, v, k] of pts) {
      const [px, py] = tp(cx, cy, z, u, v), hf = Math.round((hash2(x, y, k + 9)) * 4) / 4, hue = hash2(x, y, k + 50) > .5 ? 1 : 0;
      const sp = treeSprite(z, conifer, Math.round((size - .6) / .45 * 8) / 8 * .45 + .6, .8 + .4 * hf, hue, R.day % 360 > 200 && R.day % 360 < 270);
      const tf = 1;
      g.drawImage(sp, px - z * .6 * tf, py - z * 1.8 * tf, z * 1.2 * tf, z * 2 * tf);
    }
  }
  if (R.cave && R.cave[i]) { const [px, py] = tp(cx, cy, z, .45, .45); g.fillStyle = '#7d786c'; g.beginPath(); g.moveTo(px - z * .7, py + z * .1); g.quadraticCurveTo(px - z * .5, py - z * 1.1, px + z * .1, py - z * 1.0); g.quadraticCurveTo(px + z * .7, py - z * .8, px + z * .75, py + z * .15); g.closePath(); g.fill(); g.fillStyle = '#9a9488'; g.beginPath(); g.moveTo(px - z * .45, py - z * .55); g.quadraticCurveTo(px - z * .1, py - z * 1.0, px + z * .35, py - z * .75); g.lineTo(px + z * .1, py - z * .6); g.closePath(); g.fill(); g.fillStyle = '#17110c'; g.beginPath(); g.moveTo(px - z * .25, py + z * .08); g.quadraticCurveTo(px - z * .2, py - z * .55, px + z * .08, py - z * .5); g.quadraticCurveTo(px + z * .3, py - z * .45, px + z * .32, py + z * .1); g.closePath(); g.fill(); }
}
// things that move or flicker: drawn every frame on top of the cached landscape
function drawTileDyn(g, i, x, y, cx, cy, z, t) {
  const b = R.band;
  if (R.burn[i]) for (let k = 0; k < 4; k++) { const [px, py] = tp(cx, cy, z, .2 + hash2(x, k, 12) * .6, .2 + hash2(y, k, 13) * .6); flame(g, px, py, z * .5, t + k); }
  const seenHere = ui.noFog || fog().seen[i];
  // herds (only where your people can see)
  if (seenHere) for (const h of R.herds) if (h.idx === i && h.C > .01) { const n = clamp(Math.round(h.C / .06), 1, 6); for (let k = 0; k < n; k++) { const [px, py] = tp(cx, cy, z, .2 + hash2(k, h.idx, 14) * .6, .2 + hash2(h.idx, k, 15) * .6); animal(g, px, py, z, h.kind, k); } }
  if (seenHere) for (const p of R.preds) if (p.idx === i) { const K = PREDS[p.kind]; for (let k = 0; k < Math.min(K.n, 5); k++) { const [px, py] = tp(cx, cy, z, .2 + hash2(k, p.idx, 16) * .6, .25 + hash2(p.idx, k, 17) * .55); predator(g, px, py, z, p.kind, k, t); } }
  // the band's things on the ground
  if (b && b.tiles[i]) drawPlaced(g, b.tiles[i], cx, cy, z, i);
  if (b && i === b.camp) drawCamp(g, cx, cy, z, t);
  if (R.others) for (const o of R.others) if (o.camp === i && o.pop > 0 && fog().explored[i]) drawOtherCamp(g, o, cx, cy, z, t);
  if (b && b.kilns) for (const k of b.kilns) if (k.tile === i) drawKilnMap(g, k, cx, cy, z, t);
  if (b && b.projects) for (const P of b.projects) if (P.tile === i && typeof drawProjMap === 'function') drawProjMap(g, P, cx, cy, z);
}
function drawKilnMap(g, k, cx, cy, z, t) { // a small structure off to the side of the hearth; it glows for a day after a firing
  const [px, py] = tp(cx, cy, z, .78, .3), s = z * .16, S = k.spec, col = S.wall === 'clay' || S.top !== 'none' ? '#9a6a48' : '#8f8c84';
  g.globalAlpha = k.built ? 1 : .55;
  if (S.seal) { g.fillStyle = '#5a4632'; g.beginPath(); g.ellipse(px, py, s * 1.4, s * .8, 0, Math.PI, 0); g.fill(); }
  else if (S.top !== 'none') { g.fillStyle = col; g.beginPath(); g.ellipse(px, py, s * 1.1, s * 1.3, 0, Math.PI, 0); g.fill(); if (S.top === 'chimney') g.fillRect(px - s * .2, py - s * 1.9, s * .4, s * .7); g.fillStyle = '#1a120c'; g.fillRect(px - s * .3, py - s * .45, s * .6, s * .45); }
  else if (S.wall !== 'none') { g.fillStyle = col; g.fillRect(px - s, py - s * .8, s * 2, s * .8); g.fillStyle = '#1a120c'; g.beginPath(); g.ellipse(px, py - s * .8, s, s * .3, 0, 0, 7); g.fill(); }
  else { g.fillStyle = '#2a2018'; g.beginPath(); g.ellipse(px, py, s * 1.1, s * .45, 0, 0, 7); g.fill(); if (S.base === 'ring') for (let a = 0; a < 6; a++) { g.fillStyle = '#8f8c84'; g.beginPath(); g.ellipse(px + Math.cos(a) * s * 1.1, py + Math.sin(a) * s * .45, s * .25, s * .17, 0, 0, 7); g.fill(); } }
  g.globalAlpha = 1;
  if (k.built && k.last && R.day - k.last.day < 1) flame(g, px, py - s * .4, z * .35, t);
}
function flame(g, px, py, s, t) { const f = 1 + .2 * Math.sin(t * 9); g.fillStyle = '#f28c28'; g.beginPath(); g.moveTo(px - s * .25, py); g.quadraticCurveTo(px, py - s * f, px + s * .25, py); g.fill(); g.fillStyle = '#ffd36b'; g.beginPath(); g.moveTo(px - s * .12, py); g.quadraticCurveTo(px, py - s * .55 * f, px + s * .12, py); g.fill(); g.fillStyle = 'rgba(120,120,120,.35)'; g.beginPath(); g.arc(px + Math.sin(t) * 4, py - s * 1.4 - (t * 12 % 20), s * .3, 0, 7); g.fill(); }
function animal(g, px, py, z, kind, k) { const s = z * .16; g.fillStyle = kind === 'boar' ? '#4a3a30' : '#9a6a3c'; g.beginPath(); g.ellipse(px, py - s, s * 1.2, s * .6, 0, 0, 7); g.fill(); g.fillRect(px - s, py - s, 2, s); g.fillRect(px + s * .8, py - s, 2, s); g.beginPath(); g.arc(px + s * 1.2, py - s * 1.6, s * .45, 0, 7); g.fill(); if (kind === 'deer') { g.strokeStyle = '#d8c7a0'; g.lineWidth = 1; g.beginPath(); g.moveTo(px + s * 1.2, py - s * 2); g.lineTo(px + s * 1.5, py - s * 2.6); g.moveTo(px + s * 1.1, py - s * 2); g.lineTo(px + s * .9, py - s * 2.6); g.stroke(); } }
// predators: low, long bodies with a tail; bears big and round; sabre cats with fangs
function predator(g, px, py, z, kind, k, t) {
  const K = PREDS[kind], big = kind === 'bear' ? 1.5 : kind === 'wolf' || kind === 'hyena' ? .9 : 1.15, s = z * .15 * big, step = Math.sin((t || 0) / 180 + k * 1.7) * s * .25;
  g.fillStyle = 'rgba(190,40,30,.35)'; g.beginPath(); g.ellipse(px, py, s * 1.8, s * .6, 0, 0, 7); g.fill(); // a red ground mark: danger
  g.fillStyle = K.col; g.strokeStyle = K.col;
  g.beginPath(); g.ellipse(px, py - s * 1.1, s * 1.35, s * (kind === 'bear' ? .75 : .5), 0, 0, 7); g.fill();
  g.fillRect(px - s, py - s, 2, s + step * .3); g.fillRect(px - s * .6, py - s, 2, s - step * .3); g.fillRect(px + s * .6, py - s, 2, s + step * .3); g.fillRect(px + s * .9, py - s, 2, s - step * .3);
  g.beginPath(); g.ellipse(px + s * 1.4, py - s * 1.5, s * .48, s * .4, 0, 0, 7); g.fill(); // head
  if (kind !== 'bear') { g.lineWidth = 1.5; g.beginPath(); g.moveTo(px - s * 1.3, py - s * 1.2); g.quadraticCurveTo(px - s * 1.9, py - s * (kind === 'wolf' ? 1.3 : .9), px - s * 2.1, py - s * .7); g.stroke(); }
  if (kind === 'wolf') { g.beginPath(); g.moveTo(px + s * 1.2, py - s * 1.8); g.lineTo(px + s * 1.3, py - s * 2.25); g.lineTo(px + s * 1.5, py - s * 1.85); g.fill(); }
  if (kind === 'hyena') { g.fillStyle = '#4a3e2a'; for (let q = 0; q < 3; q++) { g.beginPath(); g.arc(px - s * .6 + q * s * .5, py - s * 1.15, s * .12, 0, 7); g.fill(); } }
  if (kind === 'sabre') { g.strokeStyle = '#f4efe0'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(px + s * 1.55, py - s * 1.3); g.lineTo(px + s * 1.6, py - s * .85); g.stroke(); }
  if (kind === 'lion') { g.fillStyle = '#8a6430'; g.beginPath(); g.arc(px + s * 1.25, py - s * 1.55, s * .3, 0, 7); g.fill(); }
}
function drawPlaced(g, t, cx, cy, z, i) {
  const poles = t.pole || 0, cover = (t.hide || 0) + (t.mat || 0) + (t.bark || 0) * .3 + (t.reed || 0) * .3;
  if ((t.stones || t.pebble) && i === R.band.camp) {} // drawn with the camp
  else if (t.pebble) { g.fillStyle = '#a9a59a'; for (let k = 0; k < Math.min(t.pebble, 10); k++) { const a = k / 10 * 6.28; g.beginPath(); g.ellipse(cx + Math.cos(a) * z * .3, cy + Math.sin(a) * z * .15, z * .06, z * .04, 0, 0, 7); g.fill(); } }
  if (poles >= 3) { // a frame of poles, covered if there is something to cover it
    const top = [cx - z * .1, cy - z * 1.1];
    g.strokeStyle = '#7a5532'; g.lineWidth = 2; for (const [u, v] of [[.2, .7], [.75, .75], [.45, .25]]) { const [px, py] = tp(cx, cy, z, u, v); g.beginPath(); g.moveTo(px, py); g.lineTo(top[0], top[1]); g.stroke(); }
    if (cover > 0) { const [a1, a2] = tp(cx, cy, z, .2, .7), [b1, b2] = tp(cx, cy, z, .75, .75); g.fillStyle = t.hide ? '#a77b52' : '#9b8a4e'; g.beginPath(); g.moveTo(a1, a2); g.lineTo(top[0], top[1]); g.lineTo(b1, b2); g.closePath(); g.fill(); g.strokeStyle = 'rgba(0,0,0,.25)'; g.stroke(); }
  } else if (poles > 0) { g.strokeStyle = '#7a5532'; g.lineWidth = 2; for (let k = 0; k < poles; k++) { const [px, py] = tp(cx, cy, z, .2 + k * .2, .8); g.beginPath(); g.moveTo(px, py); g.lineTo(px + z * .5, py - z * .2); g.stroke(); } }
  if (t.log) { g.fillStyle = '#6b4a2e'; for (let k = 0; k < Math.min(t.log, 4); k++) { const [px, py] = tp(cx, cy, z, .7, .3 + k * .1); g.fillRect(px - z * .3, py - 4 - k * 3, z * .6, 4); } }
}
function drawCamp(g, cx, cy, z, t) {
  const b = R.band, site = b.tiles[b.camp] || {};
  const [fx, fy] = tp(cx, cy, z, .55, .45);
  if ((site.pebble || 0) >= 6) { g.fillStyle = '#9d988c'; for (let k = 0; k < 9; k++) { const a = k / 9 * 6.28; g.beginPath(); g.ellipse(fx + Math.cos(a) * z * .22, fy + Math.sin(a) * z * .11, z * .06, z * .04, 0, 0, 7); g.fill(); } }
  g.fillStyle = '#3a2a1c'; g.beginPath(); g.ellipse(fx, fy, z * .16, z * .07, 0, 0, 7); g.fill();
  if (b.fire.lit) flame(g, fx, fy, z * .55, t);
  // stick pile and bundles
  const [sx, sy] = tp(cx, cy, z, .2, .25); g.strokeStyle = '#7b5a36'; g.lineWidth = 2; for (let k = 0; k < Math.min(6, Math.ceil((b.items.stick || 0) / 5)); k++) { g.beginPath(); g.moveTo(sx - 6, sy - k * 2); g.lineTo(sx + 8, sy - 3 - k * 2); g.stroke(); }
}
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
function ramp(t, kind) { t = clamp(t, 0, 1); if (kind === 'water') return mix([150, 110, 60], [40, 120, 200], t); if (kind === 'n') return mix([120, 70, 50], [110, 210, 90], t); return mix([170, 150, 90], [20, 110, 40], t); }
function overlayVal(i) {
  switch (ui.overlay) {
    case 'soilW': return [R.soilW[i] / CFG.SOIL_CAP, 'water']; case 'gw': return [R.gw[i] / 1600, 'water'];
    case 'bioC': return [R.bioC[i] / CFG.FOREST_K, 'f']; case 'herbC': return [R.herbC[i] / 1.2, 'f'];
    case 'picked': return [(1 - R.picked[i]) * Math.min(1, R.herbC[i] / .6 + R.bioC[i] / 20), 'f'];
    case 'minN': return [R.minN[i] / 120, 'n']; case 'rain': return [R.fRain[i] / 12, 'water'];
  }
  return null;
}
// picking: test the diamonds front to back
function tileAt(e) {
  if (!R) return -1; const r = map.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top, z = cam.z, S = R.S;
  for (let s = 2 * S - 2; s >= 0; s--) {
    const xa = Math.max(0, s - S + 1), xb = Math.min(S - 1, s);
    for (let x = xa; x <= xb; x++) { const y = s - x, i = y * S + x, [cx, cy] = iso(x + .5, y + .5, i); if (Math.abs(mx - cx) / z + Math.abs(my - cy) / (z * .5) <= 1) return i; }
  }
  return -1;
}
let drag = null;
map.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y, moved: false }; map.setPointerCapture(e.pointerId); });
map.addEventListener('pointermove', e => {
  if (!R) return;
  if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true; if (drag.moved) { cam.x = drag.cx - dx; cam.y = drag.cy - dy; ui.dirty = true; } }
  else if (ui.tool !== 'inspect') { const t = tileAt(e); if (t !== ui.hoverTile) { ui.hoverTile = t; ui.dirty = true; } }
});
map.addEventListener('pointerup', e => { const d = drag; drag = null; if (!R || (d && d.moved) || e.button === 2) return; const t = tileAt(e); if (typeof villClick === 'function' && villClick(e, t)) return; if (t >= 0) clickTile(t); });
map.addEventListener('wheel', e => { if (!R) return; e.preventDefault(); const r = map.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top; const k = e.deltaY < 0 ? 1.15 : 1 / 1.15, nz = clamp(cam.z * k, 8, 160), f = nz / cam.z; cam.x = (cam.x + mx) * f - mx; cam.y = (cam.y + my) * f - my; cam.z = nz; ui.zoomT = performance.now(); ui.dirty = true; }, { passive: false });
function clickTile(i) {
  const b = R.band; ui.staticV = (ui.staticV || 0) + 1;
  if (ui.tool === 'move') { const m = moveCamp(R, b, i); setTool('inspect'); toast(m || 'Camp moved.'); ui.sel = i; }
  else if (ui.tool === 'dig') { if ((b.caps.dig || 0) < 15) toast('You have nothing that digs well enough (15+).'); else { b.orders.push({ kind: 'dig', idx: i }); toast('Gatherers will dig here.'); } }
  else if (ui.tool === 'cross') { const m = planCrossing(R, b, i); toast(m || 'Your gatherers will build a crossing here.'); if (!m) setTool('inspect'); }
  else if (ui.tool === 'plant') { const m = plantField(R, b, i); toast(m || 'Seeds planted.'); }
  else { ui.sel = i; openWin('wTile', true); }
  ui.dirty = true; refreshPanels(true);
}
function setTool(t) { ui.tool = t; document.querySelectorAll('#tools [data-t]').forEach(x => x.classList.toggle('on', x.dataset.t === t)); setLegend(); ui.dirty = true; }
document.querySelectorAll('#tools [data-t]').forEach(b => b.onclick = () => setTool(b.dataset.t));
$('overlay').onchange = e => { ui.overlay = e.target.value; setLegend(); ui.dirty = true; };
function setLegend() {
  const tl = { inspect: 'Left-click a person to open their card, or a place to see what it holds. Right-click a person or a place for what you can do there. Drag to pan, scroll to zoom.', move: 'Click dry land to move camp there. A fire is left behind unless you can carry embers.', dig: 'Click a tile to have your gatherers dig a pit there.', cross: 'Click a stretch of river to lay a crossing (2 logs, or 6 poles and cord). Small streams can be waded without one.', plant: 'Click open land near camp to plant seed.' };
  $('legend').textContent = tl[ui.tool] || '';
}
document.querySelectorAll('#speed button').forEach(b => b.onclick = () => setSpeed(+b.dataset.s));
function setSpeed(k) { ui.speed = k; if (k > 0 && $('dusk')) $('dusk').classList.remove('on'); document.querySelectorAll('#speed button').forEach(x => x.classList.toggle('on', +x.dataset.s === k)); }
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return; if (e.code === 'Space') { e.preventDefault(); setSpeed(ui.speed ? 0 : 1); } if (e.key === 'Escape') { if ($('bench').classList.contains('on')) closeBench(); else setTool('inspect'); } });
let toastT = 0; function toast(t) { const el = $('toast'); el.textContent = t; el.style.display = 'block'; clearTimeout(toastT); toastT = setTimeout(() => el.style.display = 'none', 4200); }

// ------------------------------------------------------------- panels
// OpenTTD-style windows: several can be open, dragged around, brought to front
let winZ = 6;
function openWin(id, keep) { const w = $(id); const show = keep || !w.classList.contains('on'); w.classList.toggle('on', show); if (show) w.style.zIndex = ++winZ; syncMenu(); refreshPanels(true); }
function syncMenu() { document.querySelectorAll('#menu [data-w]').forEach(b => b.classList.toggle('on', $(b.dataset.w).classList.contains('on'))); }
document.querySelectorAll('#menu [data-w]').forEach(b => b.onclick = () => openWin(b.dataset.w));
document.querySelectorAll('.win').forEach(w => {
  w.querySelector('.wx').onclick = () => { w.classList.remove('on'); syncMenu(); };
  w.addEventListener('pointerdown', () => { w.style.zIndex = ++winZ; });
  const h = w.querySelector('.wh'); let d = null;
  h.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; d = [e.clientX - w.offsetLeft, e.clientY - w.offsetTop]; h.setPointerCapture(e.pointerId); });
  h.addEventListener('pointermove', e => { if (!d) return; const p = w.parentElement; w.style.left = clamp(e.clientX - d[0], -w.offsetWidth + 80, p.clientWidth - 80) + 'px'; w.style.top = clamp(e.clientY - d[1], 0, p.clientHeight - 40) + 'px'; });
  h.addEventListener('pointerup', () => d = null);
});
const JOBS = [['forage', 'Forage', 'roots, berries, nuts, greens'], ['hunt', 'Hunt', 'needs something that reaches an animal'], ['fish', 'Fish', 'needs a point or a mesh'], ['gather', 'Gather materials', 'works through the wish list'], ['craft', 'Make things', 'works through the making queue'], ['fire', 'Keep trying to make fire', 'needs a way to make fire and tinder']];
const FIND_NAME = { ochre: 'Red ochre', pyrite: 'Firestone (pyrite)', fungus: 'Tinder fungus', redberry: 'Red berries (poison)', blueberry: 'Blueberries', palecap: 'Pale mushroom (poison)', browncap: 'Brown mushroom', willow: 'Willow bark', salt: 'Salt' };
// one place that turns any key (material, made thing, find, kind of food) into words
function itemName(k) {
  if (k.startsWith('f:')) { const f = k.slice(2), e = R.band.finds[f]; return e && e.known ? FIND_NAME[f] || FINDS[f].look : FINDS[f] ? FINDS[f].look + ' (untested)' : f; }
  if (k.startsWith('food:')) return FOODS[k.slice(5)] ? FOODS[k.slice(5)].name : k.slice(5);
  return RAW[k] ? RAW[k].name : R.band.designs[k] ? R.band.designs[k].name : k;
}
function refreshPanels(force) {
  if (!R) return;
  const b = R.band, doy = R.day % 360;
  $('hDate').title = 'Each day you play stands for about 18 days of the calendar: what you see is an average of that stretch of the season.'; $('hDate').textContent = `Year ${Math.floor(R.day / 360) + 1} · ${SEASONS[Math.floor(doy / 90)]}, days ${Math.floor((doy % 90) / TICKS_PER_DAY) * TICKS_PER_DAY + 1}–${(Math.floor((doy % 90) / TICKS_PER_DAY) + 1) * TICKS_PER_DAY} · ${(() => { const ph = dayPhase(); return ph < .3 ? 'morning' : ph < .55 ? 'midday' : ph < .7 ? 'evening' : ph < .93 ? 'night' : 'dawn'; })()}`;
  if (b) { const left = b.landLeft == null ? 1 : b.landLeft, el = $('hLife'); el.textContent = b.settled ? 'Settled' : `Nomads · ${Math.floor((b.daysHere || 0) / TICKS_PER_DAY)} days at this camp · ${fmt(left * 100)}% of the food around is left`; el.classList.toggle('warn', !b.settled && left < .5); }
  $('hWeather').textContent = `${fmt(R.T, 0)} °C · rain ${fmt(R.rainToday, 1)} mm${R.climate.drought ? ' · drought' : ''}`;
  const on = id => { const w = $(id).closest('.win'); return w ? w.classList.contains('on') : true; };
  if (on('pBand') || on('pStores')) refreshBand(force);
  if (on('pFinds')) refreshFinds(force);
  if (on('pTree')) refreshTree(force);
  if (on('pTile')) refreshTile();
  if (on('pTalk')) refreshTalk(force);
  if (on('pLedger')) refreshLedger();
  if (on('pNotes')) $('pNotes').innerHTML = `<h3>Notebook</h3>${epochHtml(R.band)}<div class="log">${R.msgs.slice(0, 40).map(m => `<div class="${m.k}">Y${Math.floor(m.day / 360) + 1}: ${esc(m.t)}</div>`).join('')}</div>`;
}
function refreshBand(force) {
  const b = R.band, el = $('pBand');
  if (b.gone) { el.innerHTML = '<h3>The band is gone</h3><p class="note">Nobody survived. Reload the page to try another valley.</p>'; return; }
  const n = adults(b), used = Object.values(b.jobs).reduce((a, v) => a + v, 0), caps = b.caps || bestCaps(b);
  const foodDays = b.foodC / Math.max(b.people.length * FOOD_PER_DAY, 1e-9);
  if (force || !el.dataset.built) {
    el.dataset.built = 1;
    el.innerHTML = `<h3>What your people look like</h3><div class="portrait"><canvas id="bPort"></canvas><p id="bLooks"></p></div><div class="stats" id="bStats"></div>
      <h3>Your people</h3><p class="note">Click a name to open their card.</p><div class="folk" id="bFolk"></div><h3>Who does what</h3><p class="note" id="bIdle"></p><div id="bJobs"></div><h3>The wise</h3><div id="bWise"></div><h3>Who knows what</h3><p class="note">Skills live in people. Whoever found a technique does it best; at each gathering they show up to two others. If the last one who knows it dies, it is lost.</p><div id="bSkills"></div><h3>Dangers in this valley</h3><div id="bDanger"></div>`;
    $('pStores').innerHTML = `<h3>Food</h3><div id="bFood"></div>
      <h3>Gathering wish list</h3><p class="note">Set how much of each material you want kept at camp. Gatherers fetch it from the nearest place it grows or lies. Only things the band has found a use for are listed: new materials come from curious people, are talked over in the council, and are gathered once a use is found.</p><div id="bWish"></div>
      <h3>Things your people made</h3><p class="note">Set how many of each to keep. When one breaks or runs short, the makers make another.</p><div id="bMade"></div>
      <h3>Making queue</h3><div id="bQueue"></div>
      <h3>What you can do best</h3><div id="bCaps"></div>`;
  }
  const keep = b.keep || { r: .5, m: [] };
  const fRows = Object.keys(FOODS).filter(k => (b.food[k] || 0) > 1e-7).map(k => `<tr><td><i class="sw" style="background:${FOODS[k].col}"></i>${esc(FOODS[k].name)}</td><td class="n">${fmt(b.food[k] * 1000, 1)} kgC</td><td class="n">${dur(1 / Math.min(1, keep.r * FOODS[k].rot)).replace('about ', '')}</td></tr>`).join('');
  $('bFood').innerHTML = `<p>Enough for <b>${dur(foodDays)}</b>${keep.m.length ? `. Food is ${esc(keep.m.join(', '))}` : ''}.</p>${fRows ? `<table class="foods"><tr><th>What</th><th class="n">At camp</th><th class="n">Keeps</th></tr>${fRows}</table>` : '<p class="note">Nothing to eat at camp.</p>'}<p class="note">Greens, fish and berries rot fast; roots and nuts keep for weeks. Spring brings shoots, summer berries, autumn nuts, winter only roots. The hungry eat what would rot first. ${keep.r > .3 ? 'With no way to keep food, your people live day by day: what is not eaten soon rots back into the soil. Smoking, drying, salt, pits and containers make food last.' : 'Food now keeps long enough to put some by for hard days.'}</p>`;
  $('bStats').innerHTML = [[b.people.length, `people (${n} adults)`], [fmt(b.fed * 100) + '%', 'fed today'], [dur(1 / ((b.keep && b.keep.r) || .5)).replace('about ', ''), 'food keeps'], [b.fire.lit ? 'Burning' : 'None', 'fire'], [fmt(b.warm * 100) + '%', 'warm'], [b.settled ? 'Settled' : `${b.shelter || 0} places`, b.settled ? 'way of life' : 'shelter'], [fmt((b.clothed || 0) * 100) + '%', 'clothed']].map(([v, t]) => `<div class="stat"><b>${v}</b><span>${t}</span></div>`).join('');
  { const fk = b.people.map(p => p.id + (p.mode || '') + (p.role || '') + Math.floor(p.age) + (p.wish ? 'w' : '')).join(',');
    if (force || $('bFolk').dataset.k !== fk) { $('bFolk').dataset.k = fk; const fe = $('bFolk'); fe.innerHTML = '';
      for (const p of b.people.slice().sort((x, y) => (y.age >= 12) - (x.age >= 12) || x.id - y.id)) { if (typeof initVillager === 'function') initVillager(R, b, p);
        const bt = document.createElement('button'); bt.textContent = nameOf(R, p); bt.onclick = () => selectVillager(p);
        const a1 = document.createElement('small'); a1.textContent = `${Math.floor(p.age)} · ${p.age < 12 ? 'child' : p.role === 'order' ? 'on an order' : p.role === 'idle' ? 'no job' : (JOB_NAME[p.role] || p.role || '').toLowerCase()}${p.wish ? ' · has a wish' : ''}`;
        const a2 = document.createElement('small'); a2.textContent = p.age < 12 ? '' : { auto: 'autopilot', pin: 'assigned', order: 'ordered' }[p.mode || 'auto']; fe.append(bt, a1, a2); } } }
  const lk = looksLine(b) + '|' + seasonOf(R) + '|' + b.fire.lit; if (force || el.dataset.lk !== lk) { el.dataset.lk = lk; $('bLooks').textContent = 'The average person: ' + looksLine(b); drawPortrait($('bPort'), b, seasonOf(R)); }
  const dl = R.predKinds.map(k => `<p class="try"><b>${esc(PREDS[k].name)}</b>${b.seenPred && b.seenPred[k] ? '' : ' (heard of, not yet seen)'}: ${esc(PREDS[k].hint)}</p>`);
  if (R.snakes > 0) dl.push(`<p class="try"><b>${R.snakes > 1.2 ? 'Vipers' : 'Adders'}</b>: bite foragers in the warm months${R.snakes > 1.2 ? ', often deadly' : ''}.</p>`);
  const dk = dl.join(''); if ($('bDanger').dataset.k !== dk) { $('bDanger').dataset.k = dk; $('bDanger').innerHTML = dk + '<p class="note">People out working are at risk. A fire at camp, a cave, working in numbers and good spears or throwing weapons keep predators off; with strong weapons the band may kill one and take its hide. Dressing wounds saves lives.</p>'; }
  { const ks = skillKeys(b), rows = ks.map(k => { const ppl = b.people.filter(p => skillOf(p, k) >= .1).sort((x, y) => skillOf(y, k) - skillOf(x, k));
      const nm = k === 'fire' ? 'Making fire' : techName(k);
      return `<div class="skr"><b>${esc(nm)}</b>${ppl.length ? ppl.slice(0, 6).map(p => `<span title="${fmt(skillOf(p, k) * 100)}%">${esc(nameOf(R, p))} <i>${'●'.repeat(Math.max(1, Math.round(skillOf(p, k) * 3)))}${'○'.repeat(3 - Math.max(1, Math.round(skillOf(p, k) * 3)))}</i></span>`).join('') + (ppl.length > 6 ? `<span>+${ppl.length - 6}</span>` : '') : '<span style="color:var(--bad)">nobody left: find it again</span>'}</div>`; }).join('');
    renderWise(b);
    const sk = rows || '<p class="note">Nobody has found a technique yet.</p>'; if ($('bSkills').dataset.k !== sk) { $('bSkills').dataset.k = sk; $('bSkills').innerHTML = sk; } }
  $('bIdle').textContent = `${n - used} adults are free: they help gather and make things at a slower pace.`;
  $('bJobs').innerHTML = JOBS.map(([k, name, hint]) => `<div class="job"><span><b>${name}</b><small>${hint}</small></span><button data-j="${k}" data-d="-1" aria-label="fewer">−</button><output>${b.jobs[k]}</output><button data-j="${k}" data-d="1" aria-label="more">+</button></div>`).join('');
  $('bJobs').querySelectorAll('button').forEach(x => x.onclick = () => { const k = x.dataset.j, d = +x.dataset.d; if (d > 0 && used >= n) return toast('Everyone already has a job.'); b.jobs[k] = Math.max(0, b.jobs[k] + d); refreshBand(); });
  $('bWish').innerHTML = Object.keys(GATHER).filter(k => matState(b, k) >= 3).map(k => { const why = gatherBlock(R, b, k, caps); const g = GATHER[k]; let slow = ''; if (!why && g.need) for (const c in g.need) if ((caps[c] || 0) < g.need[c]) slow = `slow by hand: ${CAPS[c].toLowerCase()} ${g.need[c]}+ would help`; return `<div class="wish"><span><b>${RAW[k].name}</b> <span class="cnt">${fmt(b.items[k] || 0)}</span><small class="${why ? 'blk' : ''}">${why || slow || RAW[k].note}</small>${typeof lotsText === 'function' && lotsText(b, k) ? `<small class="lots">${lotsText(b, k)}</small>` : ''}</span><button data-w="${k}" data-d="-5" aria-label="less">−</button><output>${b.wish[k] || 0}</output><button data-w="${k}" data-d="5" aria-label="more">+</button></div>`; }).join('');
  $('bWish').querySelectorAll('button').forEach(x => x.onclick = () => { const k = x.dataset.w; b.wish[k] = Math.max(0, (b.wish[k] || 0) + +x.dataset.d); refreshBand(); });
  const made = Object.entries(b.designs).filter(([k]) => (b.items[k] || 0) > 0 || b.designs[k].made);
  $('bMade').innerHTML = made.length ? made.map(([k, d]) => { const st = !d.agreed ? (b.talks.some(t => t.key === k) ? 'still being talked over' : 'not agreed yet') : ''; return `<div class="wish"><span><b>${esc(d.name)}</b> <span class="cnt">${fmt(b.items[k] || 0)}</span><small>${st ? esc(st) + ' · ' : ''}${esc(capLine(d.props.caps))}${` · each survives about ${usesOf(d.props)} uses${d.props.weak ? ' (the ' + esc(d.props.weak) + ' gives way first)' : ''}${b.items[k] > 0 ? `; ${Math.round(Math.max(0, (b.items[k] - (d.wear || 0)) * usesOf(d.props)))} uses left in what you hold${d.rate > .05 ? `, at today's work about ${esc(dur(Math.max(0, (b.items[k] - (d.wear || 0)) * usesOf(d.props)) / d.rate))}` : ''}` : ''}`}</small></span><button data-k="${k}" data-d="-1" aria-label="keep fewer">−</button><output title="How many to keep">${d.keep || 0}</output><button data-k="${k}" data-d="1" aria-label="keep more">+</button></div>`; }).join('') : '<p class="note">Nothing yet. Your people have bare hands, a few stones and sticks.</p>';
  $('bMade').querySelectorAll('[data-k]').forEach(x => x.onclick = () => { const d = b.designs[x.dataset.k]; d.keep = Math.max(0, Math.min(30, (d.keep || 0) + +x.dataset.d)); if (!d.agreed && d.keep > 0 && !b.talks.some(t => t.key === x.dataset.k)) b.talks.push({ key: x.dataset.k, left: talkDays(d.design), repeat: 0 }); refreshBand(true); });
  $('bQueue').innerHTML = b.queue.length ? b.queue.map((q, k) => `<div class="mach"><span>${esc(b.designs[q.key].name)}${q.repeat > 1 ? ' × ' + q.repeat : ''}<br><small class="note">${q.blocked ? 'waiting for materials or a missing skill' : q.started ? fmt(q.left, 1) + ' person-days left' : 'waiting'}${b.jobs.craft ? '' : ' · nobody is assigned to make things'}</small></span><button data-q="${k}">Drop</button></div>`).join('') : '<p class="note">Empty.</p>';
  $('bQueue').querySelectorAll('[data-q]').forEach(x => x.onclick = () => { const q = b.queue.splice(+x.dataset.q, 1)[0]; if (q && q.started) { R.litC[b.camp] += q.Cheld; b.C -= q.Cheld; } refreshBand(true); });
  const cs = Object.entries(CAPS).map(([k, n]) => [k, n, caps[k] || 0]).filter(c => c[2] > 0).sort((a, c) => c[2] - a[2]);
  $('bCaps').innerHTML = cs.length ? cs.map(([k, n, v]) => `<div class="cap"><span>${n}</span><div class="bar"><i style="width:${v}%;background:var(--fire)"></i></div><output>${v}</output></div>`).join('') : '<p class="note">Bare hands only.</p>';
}
function refreshTile() {
  const i = ui.sel, b = R.band; if (i < 0) { $('pTile').innerHTML = '<p class="note">Click any tile on the map.</p>'; return; }
  if (!fog().explored[i]) { $('pTile').innerHTML = `<h3>Unexplored</h3><p class="note">${fmt(dist(R, i, b.camp), 1)} tiles from camp. Nobody in the band has been here yet. Move camp toward it to find out what lies there.</p>`; return; }
  const S = R.S, row = (a, v, u) => `<tr><td>${a}</td><td class="n">${v}</td><td>${u}</td></tr>`;
  const tags = tileTags(R, i), kind = R.type[i] === 1 ? 'Sea' : R.type[i] === 2 ? 'River' : R.cave[i] ? 'A cave in the rock' : R.field[i] ? 'Sown field' : R.bioC[i] > 20 ? 'Woodland' : R.bioC[i] > 5 ? 'Scrub and young trees' : 'Open ground';
  let h = `<h3>${kind}</h3><p class="note">${fmt(dist(R, i, b.camp), 1)} tiles from camp · elevation ${fmt(R.elev[i] * 400)} m${R.burn[i] ? ' · <b style="color:var(--fire)">on fire</b>' : ''}${i === b.camp ? ' · your camp' : ''}</p>`;
  if (R.others) for (const o of R.others) if (o.camp === i && o.pop > 0) h += `<p><b>${esc(o.name)}</b> camp here: ${o.pop} people${o.fire ? ', with a fire' : ''}. ${o.fed < .7 ? 'They look hungry.' : 'They look well fed.'}</p>`;
  if (fog().seen[i]) for (const p of R.preds) if (p.idx === i) h += `<p class="note" style="color:var(--bad)"><b>${esc(PREDS[p.kind].name)}</b> here${p.hunger > .6 ? ', hungry' : ''}. ${esc(PREDS[p.kind].hint)}</p>`;
  { const t = b.tiles && b.tiles[i]; if (t && t.used) h += `<p class="note">Its covers have sheltered ${fmt(t.used)} nights of sleep so far${t.wear ? ` and are ${Math.round(t.wear * 100)}% of the way to the next one wearing through` : ''}. The more people sleep under them, the faster they wear.</p>`; }
  if (R.cave[i]) h += `<p class="note" style="color:var(--ink)">Dry shelter for the whole band, and a fire inside stays lit in the rain. Move camp here to use it.</p>`;
  if (R.type[i] === 0 && !R.field[i]) h += `<p class="note">Wild food left for foragers: ${fmt((1 - R.picked[i]) * 100)}%.</p>`;
  if (R.type[i] === 0) {
    const can = Object.keys(GATHER).filter(k => tags.includes(GATHER[k].src));
    if (R.bioC[i] > 8 && typeof woodsHere === 'function') h += `<p class="note"><b>Trees:</b> ${woodsHere(R, i).join(', ')}</p>`;
    h += `<h3>What could be taken here</h3>` + (can.length ? `<ul class="takes">${can.map(k => { const g = GATHER[k], need = g.need ? Object.entries(g.need).map(([c, v]) => `${CAPS[c].toLowerCase()} ${v}+`).join(', ') : ''; return `<li><b>${RAW[k].name}</b>${need ? ` <small>needs ${need}${g.slow ? ' (slow by hand)' : ''}</small>` : ''}</li>`; }).join('')}${R.herbC[i] > .2 ? '<li><b>Food plants</b> <small>roots, leaves, seeds in season</small></li>' : ''}${R.bioC[i] > 15 ? '<li><b>Nuts and berries</b> <small>in late summer and autumn</small></li>' : ''}</ul>` : '<p class="note">Nothing much.</p>');
    h += `<h3>Stores on this tile</h3><table>${row('Trees and shrubs (carbon)', fmt(R.bioC[i], 1), 'tC')}${row('Grasses and herbs', fmt(R.herbC[i], 2), 'tC')}${row('Dead wood and litter', fmt(R.litC[i], 2), 'tC')}${row('Soil organic carbon', fmt(R.somC[i], 1), 'tC')}${row('Plant-available nitrogen', fmt(R.minN[i], 1), 'kg')}${row('Soil water', fmt(R.soilW[i]), 'mm')}${row('Groundwater', fmt(R.gw[i]), 'mm')}${row('Rain today', fmt(R.fRain[i], 1), 'mm')}</table>`;
    const t = b.tiles[i]; if (t) h += `<h3>Put here by your people</h3><p>${Object.entries(t).filter(([k]) => k !== 'C' && t[k] > 0).map(([k, v]) => `${fmt(v)} ${esc(k === 'mat' ? 'woven or hide covers' : itemName(k))}`).join(', ') || 'nothing'}</p>${i === b.camp ? `<p class="note">Shelter here: ${b.shelter || 0} places. Three or more poles make a frame; hides, mats or bark cover it. Six or more stones around a fire keep it from wind and rain.</p>` : ''}`;
    // actions
    const placeable = Object.keys(b.items).filter(k => (b.items[k] || 0) >= 1 && k !== 'seeds');
    h += `<h3>Do something here</h3><div class="acts">`;
    if (i !== b.camp) h += `<button id="aMove">Move camp here</button>`;
    h += `<button id="aDig" ${(b.caps && b.caps.dig >= 15) ? '' : 'disabled'}>Dig a pit${(b.caps && b.caps.dig >= 15) ? '' : ' (needs digging 15+)'}</button>`;
    h += `<button id="aPlant">Plant seed</button>`;
    if (R.burn[i]) h += `<button id="aTake" class="primary">Carry fire home</button>`;
    h += `</div>`;
    if (placeable.length && dist(R, i, b.camp) <= 3 && !knowsUse(b, 'build')) h += `<h3>Put things down here</h3><p class="note">Nobody has thought of building with things yet. At the council, talk a stone or a branch over and suggest piling it up to build.</p>`;
    else if (placeable.length && dist(R, i, b.camp) <= 3) h += `<h3>Put things down here</h3><div class="place2"><span class="note">How many each time</span><button id="pMinus" aria-label="fewer">−</button><output id="pN">${ui.placeN || 3}</output><button id="pPlus" aria-label="more">+</button></div><div class="dropz" id="pDrop" style="width:100%;min-height:54px;margin:6px 0"><span>Click a thing below, or drag it here</span></div><div class="inv" id="pInv">${placeable.map(k => `<button class="ic" data-pk="${k}" title="Put ${esc(itemName(k))} down here"><span class="pic" data-ic="${k}"></span><span>${esc(itemName(k))}</span><b>${fmt(b.items[k])}</b></button>`).join('')}</div><p class="note">Anything can be placed on the ground. What it adds up to depends on what you put together.</p>`;
  } else if (R.type[i] === 2) h += `<p>Water flowing: ${fmt(R.sw[i])} mm. Fish live in the rivers (whole valley: ${fmt(R.fishC * 1000)} kgC).</p>`;
  // only rebuild when something changed, so buttons and choices stay usable between game ticks
  const sig = i + '|' + h; if ($('pTile').dataset.sig === sig) return; $('pTile').dataset.sig = sig;
  $('pTile').innerHTML = h;
  $('pTile').querySelectorAll('[data-ic]').forEach(x => x.appendChild(iconCanvas(x.dataset.ic, 40)));
  const on = (id, f) => { const e = $(id); if (e) e.onclick = f; };
  const place = k => { const n = ui.placeN || 3, got = placeOnTile(R, b, i, k, n); toast(`Placed ${fmt(got)} ${itemName(k)}.`); ui.dirty = true; ui.staticV = (ui.staticV || 0) + 1; refreshTile(); };
  $('pTile').querySelectorAll('[data-pk]').forEach(x => { makeDraggable(x, x.dataset.pk); x.onclick = () => place(x.dataset.pk); });
  if ($('pDrop')) dropTarget($('pDrop'), place);
  on('pMinus', () => { ui.placeN = Math.max(1, (ui.placeN || 3) - 1); $('pN').textContent = ui.placeN; });
  on('pPlus', () => { ui.placeN = Math.min(99, (ui.placeN || 3) + 1); $('pN').textContent = ui.placeN; });
  on('aMove', () => { toast(moveCamp(R, b, i) || 'Camp moved.'); ui.dirty = true; refreshTile(); });
  on('aDig', () => { b.orders.push({ kind: 'dig', idx: i }); toast('Gatherers will dig here.'); });
  on('aPlant', () => { toast(plantField(R, b, i) || 'Seeds planted.'); ui.dirty = true; refreshTile(); });
  on('aTake', () => { const d = dist(R, i, b.camp); if (d > 20) return toast('Too far to carry a burning brand home (20 tiles).'); if ((b.items.stick || 0) < 1) return toast('You need a stick to carry it.'); useItem(b, 'stick', 1); R.co2[airOf(R, i)] += RAW.stick.C; b.fire.lit = true; if (!b.known.fireFound) { b.known.fireFound = 1; msg(R, 'A burning branch carried home from the wildfire. Now it must never go out.', 'good'); } toast('Fire carried home. Keep it fed with wood.'); refreshTile(); });
}
function refreshLedger() {
  const d = drift(R, planet), L = R.log, o = R.total0;
  const ok = (v, tol) => Math.abs(v) < tol ? '<span style="color:var(--good)">balanced</span>' : `<span style="color:var(--bad)">${v.toExponential(1)}</span>`;
  const row = (n, a, b2, c, e, f) => `<tr><td>${n}</td><td class="n">${a}</td><td class="n">${b2}</td><td class="n">${c}</td><td class="n">${e}</td><td class="n">${f}</td></tr>`;
  let h = `<h3>Conservation check</h3><p class="note">Every stick, root and animal your people take comes out of a store on the map. Eating and burning return the carbon to the air above camp.</p><div class="scroll"><table><tr><th>Element</th><th class="n">Start</th><th class="n">+ In</th><th class="n">− Out</th><th class="n">Now</th><th class="n">Check</th></tr>`;
  h += row('Water', fmt(o.W / 1e6, 2) + 'M', fmt(L.W.in / 1e6, 2) + 'M', fmt(L.W.out / 1e6, 2) + 'M', fmt(d.t.W / 1e6, 2) + 'M', ok(d.W, 1));
  h += row('Carbon', fmt(o.C / 1e3) + 'k', fmt(L.C.in, 1), fmt(L.C.out, 1), fmt(d.t.C / 1e3) + 'k', ok(d.C, .01));
  h += row('Nitrogen', fmt(o.N / 1e6, 2) + 'M', fmt(L.N.in / 1e3, 1) + 'k', fmt(L.N.out / 1e3, 1) + 'k', fmt(d.t.N / 1e6, 2) + 'M', ok(d.N, 1));
  const b = R.band; h += `</table></div><h3>The band's carbon</h3><table><tr><td>Held in food, materials and things made</td><td class="n">${fmt(b.C * 1000, 1)} kgC</td></tr><tr><td>Game animals in the valley</td><td class="n">${fmt(R.herds.reduce((a, h2) => a + h2.C, 0) * 1000)} kgC</td></tr><tr><td>Fish in the rivers</td><td class="n">${fmt(R.fishC * 1000)} kgC</td></tr></table>`;
  $('pLedger').innerHTML = h;
}

// ------------------------------------------------------------- fireside: ideas, know-how, unknown finds
function refreshTalk(force) {
  const b = R.band, el = $('pTalk'); if (!b) return;
  const pw = councilPower(b);
  const sig = JSON.stringify([(b.questions || []).map(q => q.need + (q.answered ? 1 : 0)).join(), (b.samples || []).length, b.tries, b.nextMeet, b.needs && Math.round(b.needs.all * 20), b.pending && b.pending.k, (b.tried || []).length && b.tried[0].day + b.tried[0].v, b.talks.map(t => Math.ceil(t.left * 4)), Object.keys(b.know.who), b.fire.lit, adults(b), expMaterials(b), (b.kilns || []).map(k => k.built), b.people.map(p => p.enl ? Object.keys(p.enl).length : 0).join("")]);
  if (!force && el.dataset.sig === sig) return; el.dataset.sig = sig;
  let h = `<div class="council"><div class="clab"><span>Strength of the council</span><b>${pw > 1.6 ? 'strong' : pw > 1 ? 'lively' : pw > .6 ? 'quiet' : 'weak'}</b></div><div class="bar"><i style="width:${Math.min(100, pw / 2.25 * 100)}%;background:var(--fire)"></i></div><p>${adults(b)} adults sit together ${b.fire.lit ? 'around the fire. The fire keeps them talking late, so ideas come and are agreed faster.' : 'in the dark. A fire would keep them talking longer, so ideas would come and be agreed faster.'}</p></div>`;
  if (typeof proposableConcepts === 'function') { const pc = proposableConcepts(b), ideas = mkIdeas(b);
    if (pc.length || ideas.length) h += `<div class="council${b.known.fireMadeBy ? '' : ' cFire'}"><div class="clab"><span>${b.known.fireMade ? 'Making fire' : 'How could we make fire?'}</span><b>${b.known.fireMade ? 'done' : ideas.length ? ideas.length + (ideas.length === 1 ? ' idea' : ' ideas') : 'no idea yet'}</b></div>${pc.map(k => `<p class="try">${esc(CONCEPTS[k].name)}. <a href="#" data-cc="${k}">Talk it over</a> <small>(${(b.mkIdeas || []).length ? '1 topic' : 'the band talks about it at once'})</small></p>`).join('')}${ideas.length ? `<button id="cMake" class="primary" style="width:100%;margin-top:6px">Open the making bench</button>` : `<p class="note">Pick an idea: the band agrees to try it, and you build it from real pieces on the making bench.</p>`}</div>`; }
  const sm = (b.samples || []).filter(x => matState(b, x.k) === 1);
  const nd = b.needs || needsOf(R, b), nb = (l, v) => `<div class="cap"><span>${l}</span><div class="bar"><i style="width:${fmt(v * 100)}%;background:${v > .75 ? 'var(--good)' : v > .45 ? 'var(--fire)' : 'var(--bad)'}"></i></div><output>${fmt(v * 100)}%</output></div>`;
  h += `<div class="council"><div class="clab"><span>Basic needs</span><b>${nd.m >= 1 ? 'well met' : nd.m >= .6 ? 'partly met' : nd.m >= .3 ? 'poorly met' : 'in danger'}</b></div>${nb('Food', nd.food)}${nb('Warmth', nd.warmth)}${nb('Shelter', nd.shelter)}${nb('Safety', nd.safety)}${nb('Health', nd.health)}${knows(b, 'rhythm') ? nb('Music and song', nd.music || 0) : ''}<p>${nd.m >= 1 ? 'Fed, warm and safe, people have room to think: ideas come and skills spread quickly.' : nd.m >= .6 ? 'Some needs are unmet, so new ideas and learning come more slowly.' : nd.m >= .3 ? 'Hunger, cold or fear take all their thoughts. Little is learned; the band is at risk.' : 'Nobody can think of anything but surviving. No new ideas until things get better.'}</p></div>`;
  const oq = (b.questions || []).filter(q => !q.answered);
  if (oq.length) h += `<div class="council"><div class="clab"><span>On people's minds</span><b>${oq.length === 1 ? 'one question' : oq.length + ' questions'}</b></div>${oq.map(q => `<p class="try"><b>${esc(q.who)}</b> keeps asking: "${esc(needQuestion(q.need))}"</p>`).join('')}<p class="note">An open question makes the band think harder at each gathering. The elders' hints lean toward answers to it.</p></div>`;
  h += `<button class="primary" id="cLab" style="width:100%;min-height:48px;font-size:16.5px">Gather the council</button>${projOn(b) ? `<button id="cProj" style="width:100%;margin-top:6px">${projActive(b) ? 'Shared work: ' + esc(projActive(b).name) : 'Plan a shared work'}</button>` : ''}<p class="note" style="margin:6px 0 0">${b.pending ? `<b style="color:var(--fire)">First put ${esc(b.pending.who)}'s idea (${esc(techName(b.pending.k).toLowerCase())}) to use.</b> ${['op', 'joint', 'cross'].includes(b.pending.t) ? 'Build something with it on the workbench before new ideas.' : b.pending.t === 'kiln' ? 'Build a fire pit or kiln that uses it before new ideas.' : 'They are practising it for a few days.'}` : `${(b.tries || 0) > 0 ? `<b style="color:var(--ink)">${b.tries} of ${b.triesMax || b.tries} topics left</b> for this council.` : '<b style="color:var(--ink)">The council has ended: they talked well and will sleep on it.</b>'} Next council ${meetWhen(R, b)}. The better their basic needs are met, the more they can talk over at once (a fire and more adults help too).`} At the council you pick what your people hold and what to do with it, or talk a thing over; when it reveals something, someone in the band gets the idea.</p>`;
  if (sm.length) h += `<h3 style="margin-top:14px">Brought back to show</h3>` + sm.map(x => `<p class="try"><b>${esc(x.who || 'Someone')}</b> brought back ${esc(SAMPLE[x.k].look)}. <a href="#" data-sm="${x.k}">Talk it over</a></p>`).join('');
  const lt = (b.tried || [])[0]; if (lt) h += `<p class="try ${lt.k ? 'hit' : ''}" style="margin-top:10px">${lt.k ? '<b>Discovery!</b> ' : `<b>${esc(lt.who)}</b>: `}${esc(lt.text || '')}</p>`;
  h += `<h3>Being talked over</h3>` + (b.talks.length ? b.talks.map((t, k) => `<div class="mach"><span>${esc(b.designs[t.key].name)}<br><small class="note">${k ? 'waiting its turn' : `${dur(Math.max(0, t.left / Math.max(.1, pw * .8)))} of talk left`}</small></span><button data-dt="${k}">Drop</button></div>`).join('') : '<p class="note">Nothing.</p>');
  const kn = Object.keys(b.know.who).slice(-3).reverse();
  const wz = b.people.filter(p => p.enl && Object.keys(p.enl).length); h += `<h3>The wise</h3>` + (wz.length ? wz.map(p => `<p class="knowl"><b>${esc(nameOf(R, p))}</b> <span class="note">${Object.keys(p.enl).map(d => DISC[d].who).join(', ')}</span></p>`).join('') + '<p class="note">Their design work opens from the People window.</p>' : '<p class="note">Nobody yet. Experience in a kind of work may make someone see further one day.</p>');
  h += `<h3>Latest discoveries</h3>` + (kn.length ? kn.map(k => `<p class="knowl"><b>${esc(techName(k))}</b> <span class="note">noticed by ${esc(b.know.who[k])}</span></p>`).join('') : '<p class="note">Nothing yet beyond holding things side by side.</p>') + `<button id="cTree" style="margin-top:6px">Open the tech tree</button>`;
  el.innerHTML = h;
  if ($('cMake')) $('cMake').onclick = () => openMake();
  el.querySelectorAll('[data-cc]').forEach(x => x.onclick = e => { e.preventDefault(); const why = agreeConcept(R, b, x.dataset.cc); if (why) toast(why); else openMake(x.dataset.cc); refreshPanels(true); });
  $('cLab').onclick = () => openLab(); if ($('cProj')) $('cProj').onclick = () => openProj(); $('cTree').onclick = () => openWin('wTree', true);
  el.querySelectorAll('[data-sm]').forEach(x => x.onclick = (e) => { e.preventDefault(); openLab(); labDiscuss(x.dataset.sm); });
  el.querySelectorAll('[data-ti]').forEach(x => x.onclick = () => { const i = b.ideas[+x.dataset.ti]; bench = JSON.parse(JSON.stringify(i.design)); bench.name = ''; bench.qty = 1; bench.idea = i; openBench(); });
  el.querySelectorAll('[data-fi]').forEach(x => x.onclick = () => { b.ideas.splice(+x.dataset.fi, 1); refreshTalk(true); });
  el.querySelectorAll('[data-dt]').forEach(x => x.onclick = () => { b.talks.splice(+x.dataset.dt, 1); refreshTalk(true); });
}
function refreshFinds(force) {
  const b = R.band, el = $('pFinds');
  const sig = JSON.stringify([Object.entries(b.finds).map(([k, e]) => [k, e.n, Object.keys(e.tests).length, e.known]), b.fire.lit]);
  if (!force && el.dataset.sig === sig) return; el.dataset.sig = sig;
  const fk = Object.keys(b.finds);
  let h = `<p class="note">Foragers bring back things nobody understands. Test them to learn what they are. Tasting can be dangerous.</p>`;
  h += fk.length ? fk.map(f => { const F = FINDS[f], e = b.finds[f]; const tests = Object.entries(TESTS).filter(([t]) => !e.tests[t]); return `<div class="find"><span class="sw" style="background:${F.col}"></span><b>${esc(F.look)}</b> × ${fmt(e.n)}${e.known ? `<br><span style="color:var(--good)">${esc(F.use)}</span>${e.who ? ` <small class="note">(${esc(e.who)} found out)</small>` : ''}` : ''}${Object.keys(e.tests).length ? `<ul>${Object.entries(e.tests).map(([t, r]) => `<li>${esc(TESTS[t])}: ${esc(r)}</li>`).join('')}</ul>` : ''}${tests.length && e.n >= 1 && !e.known ? `<div class="tests">${tests.map(([t, n]) => `<button data-f="${f}" data-t="${t}" ${(t === 'fire' && !b.fire.lit) ? 'disabled title="needs a fire"' : ''}>${n}</button>`).join('')}</div>` : ''}</div>`; }).join('') : '<p class="note">Nothing strange found yet. Foragers turn up new things now and then.</p>';
  el.innerHTML = h;
  el.querySelectorAll('[data-f]').forEach(x => x.onclick = () => { toast(testFind(R, b, x.dataset.f, x.dataset.t)); refreshFinds(true); });
}
const TECH_EXTRA = { cross: 'Mounting a head crosswise', smoke: 'Smoking food', dry: 'Drying food', seedmeal: 'Grinding seed into meal', poultice: 'Resin on wounds', tea: 'Willow bark tea', bandage: 'Binding wounds', paint: 'Painting with ochre', ornament: 'Bone ornaments', rhythm: 'Rhythm and song', draft: 'Air makes fire hotter', blowpipe: 'Blowpipes', tube: 'Clay pipes', bellows: 'Hide bellows', charcoal: 'Making charcoal', smelt: 'Smelting copper' };
function techName(k) { if (k.startsWith('use:')) return USES[k.slice(4)].name; return TECH_EXTRA[k] || (OPS[k] || JOINTS[k] || { name: k }).name; }
// The tech tree builds itself from what happened: each node sits one column right of everything it grew from
function techGraph(b) {
  const nodes = new Map(), edges = new Set();
  const add = (id, kind, label, sub) => { if (!nodes.has(id)) nodes.set(id, { id, kind, label, sub, ins: [] }); };
  for (const k in RAW) if (matState(b, k) >= 2 && ((b.items[k] || 0) > 0 || b.known[k])) add(k, 'mat', RAW[k].name, RAW[k].cls);
  for (const f in b.finds) if (b.finds[f].known) add('f:' + f, 'find', itemName('f:' + f), FINDS[f].use.split(/[:.]/)[0]);
  for (const ins of INSIGHTS) if (knows(b, ins.k)) add(ins.k, ['food', 'med', 'spirit'].includes(ins.t) ? ins.t : 'tech', techName(ins.k), b.know.who[ins.k] ? 'noticed by ' + b.know.who[ins.k] : '');
  if (b.know.fireFrom) add('fire', 'fire', 'Fire', b.know.fireFrom[0] === 'wildfire' ? 'carried from a wildfire' : 'made by your people');
  for (const cap in (b.uses || {})) add('use:' + cap, 'use', USES[cap].name, `first: ${itemName(b.uses[cap].from).toLowerCase()} as a ${USES[cap].short} · ${b.uses[cap].who}`);
  for (const k in b.designs) { const d = b.designs[k], c = Object.entries(d.props.caps || {}).sort((x, y) => y[1] - x[1])[0]; add(k, 'inv', d.name, c ? `${CAPS[c[0]].toLowerCase()} ${c[1]}${d.by ? ' · idea of ' + d.by : ''}` : 'not much use'); }
  const link = (a, c) => { if (a && c && a !== c && nodes.has(a) && nodes.has(c)) { edges.add(a + '>' + c); } };
  for (const ins of INSIGHTS) if (knows(b, ins.k)) for (const a of (b.know.from[ins.k] || [])) link(a, ins.k);
  for (const cap in (b.uses || {})) link(b.uses[cap].from, 'use:' + cap); // a material becomes a tool once a use is found
  if (b.know.fireFrom) for (const a of b.know.fireFrom) link(a, 'fire');
  for (const k in b.designs) {
    const d = b.designs[k].design;
    for (const p of d.parts) { link(p.src, k); for (const o of p.ops) link(o, k); }
    for (const j of d.joints) if (j !== 'none') link(j, k);
    if (d.cross) link('cross', k);
    for (const u in evaluate(b, d).uses) link(u, k);
    const top = Object.entries(b.designs[k].props.caps || {}).filter(([c, v]) => v >= 15 && b.uses && b.uses[c]).sort((x, y) => y[1] - x[1]).slice(0, 2); for (const [c] of top) link('use:' + c, k); // the lineage of each use
  }
  for (const k of b.kilns || []) if (k.built) { add(k.id, 'inv', k.name, `fire structure · about ${Math.round(kPhysics(b, k.spec).T / 10) * 10} °C`); link('fire', k.id); link(k.spec.base === 'pit' ? 'use:dig' : k.spec.base === 'ring' ? 'use:build' : null, k.id); for (const u of kUses(k.spec)) link(u, k.id); if (k.spec.fuel === 'charcoal') link('charcoal', k.id); if (k.spec.wall === 'clay' || k.spec.top !== 'none') link('clay', k.id); }
  for (const e of edges) { const [a, c] = e.split('>'); nodes.get(c).ins.push(a); }
  const depth = new Map(), busy = new Set();
  const dep = id => { if (depth.has(id)) return depth.get(id); if (busy.has(id)) return 0; busy.add(id); const n = nodes.get(id); const d = n.ins.length ? 1 + Math.max(...n.ins.map(dep)) : 0; busy.delete(id); depth.set(id, d); return d; };
  for (const id of nodes.keys()) nodes.get(id).d = dep(id);
  return { nodes, edges };
}
const TREE_COL = { use: '#7fd1b9', mat: '#a08a5e', find: '#b38ad9', tech: '#5fb2e3', food: '#86bb5c', med: '#e88aa8', spirit: '#e6c75a', fire: '#e8664f', inv: '#f2a43a' };
function refreshTree(force) {
  const b = R.band, el = $('pTree'), { nodes, edges } = techGraph(b);
  const sig = nodes.size + ':' + edges.size + ':' + Object.values(b.designs).map(d => d.name).join(',');
  if (!force && el.dataset.sig === sig) return; el.dataset.sig = sig;
  const cols = []; for (const n of nodes.values()) (cols[n.d] = cols[n.d] || []).push(n);
  const W = 176, H = 42, GX = 58, GY = 12, order = { mat: 0, find: 1, tech: 2, food: 2, med: 2, spirit: 2, fire: 3, inv: 4 };
  cols.forEach((c, ci) => { c.sort((x, y) => ci === 0 ? order[x.kind] - order[y.kind] || x.label.localeCompare(y.label) : (x.py - y.py) || order[x.kind] - order[y.kind]); c.forEach((n, k) => { n.x = 14 + ci * (W + GX); n.y = 34 + k * (H + GY); }); if (cols[ci + 1]) cols[ci + 1].forEach(m => m.py = m.ins.length ? m.ins.reduce((a, id) => a + nodes.get(id).y, 0) / m.ins.length : 1e9); });
  const unk = 1, nc = cols.length, w = 28 + (nc + (unk ? 1 : 0)) * (W + GX), h = 50 + Math.max(...cols.map(c => c ? c.length : 0), 3) * (H + GY);
  let svg = `<svg width="${w}" height="${h}" role="img" aria-label="Tech tree">`;
  const heads = ['Raw materials and finds', 'First steps', 'Built on those', 'More complex', 'Advanced'];
  cols.forEach((c, ci) => { svg += `<text class="colh" x="${14 + ci * (W + GX)}" y="20">${heads[Math.min(ci, heads.length - 1)]}${ci >= heads.length - 1 ? ' ' + (ci - heads.length + 2) : ''}</text>`; });
  for (const e of edges) { const [a, c] = e.split('>'), A = nodes.get(a), C = nodes.get(c); const x1 = A.x + W, y1 = A.y + H / 2, x2 = C.x, y2 = C.y + H / 2, mx = (x1 + x2) / 2; svg += `<path d="M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}" fill="none" stroke="${TREE_COL[A.kind]}" stroke-opacity=".55" stroke-width="1.6"/>`; }
  const cut = (t, n) => t.length > n ? t.slice(0, n - 1) + '…' : t;
  for (const n of nodes.values()) svg += `<g><title>${esc(n.label)}${n.sub ? ' — ' + esc(n.sub) : ''}</title><rect x="${n.x}" y="${n.y}" width="${W}" height="${H}" rx="7" fill="#22312a" stroke="${TREE_COL[n.kind]}" stroke-opacity=".7"/><rect x="${n.x}" y="${n.y}" width="5" height="${H}" rx="2" fill="${TREE_COL[n.kind]}"/><text x="${n.x + 12}" y="${n.y + 17}">${esc(cut(n.label, 22))}</text><text class="sub" x="${n.x + 12}" y="${n.y + 33}">${esc(cut(n.sub || '', 28))}</text></g>`;
  if (unk) { const x = 14 + nc * (W + GX); svg += `<text class="colh" x="${x}" y="20">Still unknown</text><rect x="${x}" y="34" width="${W}" height="${H}" rx="7" fill="none" stroke="#577463" stroke-dasharray="4 4"/><text x="${x + 12}" y="${34 + 26}" fill="#a8b3a2">More waits to be found</text>`; }
  svg += '</svg>';
  el.innerHTML = `<div class="tkey">${[['mat', 'Material'], ['use', 'Use invented'], ['find', 'Understood find'], ['tech', 'Tool-making'], ['food', 'Food'], ['med', 'Medicine'], ['spirit', 'Spirit and belonging'], ['fire', 'Fire'], ['inv', 'Invention']].map(([k, t]) => `<span><i style="background:${TREE_COL[k]}"></i>${t}</span>`).join('')}</div><p class="note" style="margin-top:0">Built automatically from what your people did. Simple things sit on the left; each line shows what something grew from.</p><div class="tree">${svg}</div>`;
}
function describeDesign(b, d) {
  const part = p => (p.ops.length ? p.ops.map(o => OPS[o].name.toLowerCase()).join(', ') + ': ' : '') + itemName(p.src).toLowerCase();
  let s = part(d.parts[0]); d.parts.slice(1).forEach((p, k) => { s += `, then (${JOINTS[d.joints[k]].name.toLowerCase()}) ${part(p)}`; });
  return s + (d.cross ? ', the last one set crosswise.' : '.');
}
function drawPortrait(cv, b, season) {
  const dpr = devicePixelRatio || 1, W = 150, H = 180; cv.width = W * dpr; cv.height = H * dpr; const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const c = clothing(b), thin = b.fed < .85 ? .78 : b.fed < .95 ? .9 : 1, winter = season === 3;
  const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, winter ? '#3b4a5a' : '#34503f'); sky.addColorStop(1, '#1e2a22'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
  if (b.fire.lit) { const gl = g.createRadialGradient(120, 165, 2, 120, 165, 70); gl.addColorStop(0, 'rgba(255,170,70,.55)'); gl.addColorStop(1, 'rgba(255,170,70,0)'); g.fillStyle = gl; g.fillRect(0, 0, W, H); flame(g, 128, 172, 22, performance.now() / 1000); }
  g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(70, 170, 34, 6, 0, 0, 7); g.fill();
  const skin = '#9b6b48', cx = 70, w = 15 * thin;
  // legs and arms
  g.strokeStyle = skin; g.lineCap = 'round'; g.lineWidth = 8 * thin; g.beginPath(); g.moveTo(cx - 7, 112); g.lineTo(cx - 9, 166); g.moveTo(cx + 7, 112); g.lineTo(cx + 9, 166); g.stroke();
  g.lineWidth = 6.5 * thin; g.beginPath(); g.moveTo(cx - w, 62); g.lineTo(cx - w - 8, 108); g.moveTo(cx + w, 62); g.lineTo(cx + w + 10, 96); g.stroke();
  // torso
  g.fillStyle = skin; g.beginPath(); g.moveTo(cx - w - 2, 58); g.lineTo(cx + w + 2, 58); g.lineTo(cx + w * .8, 112); g.lineTo(cx - w * .8, 112); g.closePath(); g.fill();
  if (thin < .9) { g.strokeStyle = 'rgba(60,35,20,.5)'; g.lineWidth = 1; for (let r = 0; r < 4; r++) { g.beginPath(); g.moveTo(cx - 8, 72 + r * 6); g.quadraticCurveTo(cx, 75 + r * 6, cx + 8, 72 + r * 6); g.stroke(); } }
  // head and hair
  g.fillStyle = skin; g.beginPath(); g.arc(cx, 40, 13, 0, 7); g.fill();
  g.fillStyle = '#2a1d14'; g.beginPath(); g.arc(cx, 37, 14, Math.PI * .95, Math.PI * 2.05); g.fill();
  if (c.cord) { g.beginPath(); g.ellipse(cx + 15, 44, 4, 12, .3, 0, 7); g.fill(); g.strokeStyle = '#d9c38a'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx + 11, 38); g.lineTo(cx + 18, 40); g.stroke(); }
  else { g.fillRect(cx - 15, 37, 5, 22); g.fillRect(cx + 10, 37, 5, 22); }
  g.fillStyle = '#1a120c'; g.fillRect(cx - 6, 40, 3, 2); g.fillRect(cx + 3, 40, 3, 2);
  if (knownFind(b, 'ochre')) { g.strokeStyle = '#b3402a'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx - 9, 45); g.lineTo(cx - 3, 46); g.moveTo(cx + 3, 46); g.lineTo(cx + 9, 45); g.moveTo(cx - w - 6, 78); g.lineTo(cx - w - 2, 80); g.moveTo(cx - w - 7, 84); g.lineTo(cx - w - 3, 86); g.stroke(); }
  // what they wear, from what the band has
  const waist = 106;
  if (c.mat > .3) { g.fillStyle = '#b8a26a'; g.fillRect(cx - w - 1, waist, 2 * w + 2, 30); g.strokeStyle = 'rgba(80,60,30,.6)'; g.lineWidth = 1; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(cx - w, waist + k * 5); g.lineTo(cx + w, waist + k * 5); g.stroke(); } }
  else if (c.clothed < .2 && c.grass) { g.strokeStyle = '#c9b27a'; g.lineWidth = 1.6; for (let k = -w; k <= w; k += 2.5) { g.beginPath(); g.moveTo(cx + k, waist); g.lineTo(cx + k * 1.15, waist + 26); g.stroke(); } }
  else { g.fillStyle = '#6a4a30'; g.beginPath(); g.moveTo(cx - w, waist); g.lineTo(cx + w, waist); g.lineTo(cx + 5, waist + 16); g.lineTo(cx - 5, waist + 16); g.fill(); }
  if (c.cord) { g.strokeStyle = '#d9c38a'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(cx - w, waist); g.lineTo(cx + w, waist); g.stroke(); }
  if (c.raw > .3 && c.cloak < .5) { g.fillStyle = '#7a5235'; g.beginPath(); g.moveTo(cx - w - 6, 56); g.lineTo(cx + w + 6, 56); g.lineTo(cx + w + 2, 84); g.lineTo(cx + 4, 78); g.lineTo(cx - w - 3, 90); g.closePath(); g.fill(); g.fillStyle = 'rgba(40,25,15,.5)'; for (let k = 0; k < 14; k++) g.fillRect(cx - w + hash2(k, 1, 9) * 2 * w, 58 + hash2(k, 2, 9) * 24, 2, 2); }
  if (c.cloak > .3) { g.fillStyle = '#c49a6a'; g.beginPath(); g.moveTo(cx - w - 7, 55); g.lineTo(cx + w + 7, 55); g.lineTo(cx + w + 12, 140); g.lineTo(cx + 3, 132); g.lineTo(cx - w - 10, 142); g.closePath(); g.fill(); g.strokeStyle = 'rgba(90,60,30,.7)'; g.setLineDash([2, 3]); g.lineWidth = 1; g.beginPath(); g.moveTo(cx - w - 2, 60); g.lineTo(cx - w - 6, 136); g.stroke(); g.setLineDash([]);
    if (winter) { g.fillStyle = '#5a3f2a'; g.beginPath(); g.ellipse(cx, 57, w + 10, 7, 0, 0, 7); g.fill(); } }
  if (c.bone) { g.fillStyle = '#efe6cf'; for (let k = 0; k < 7; k++) { const a = Math.PI * (.15 + k * .7 / 6); g.beginPath(); g.arc(cx + Math.cos(a) * 11, 52 + Math.sin(a) * 9, 1.8, 0, 7); g.fill(); } }
  // what they carry: the band's best working tool
  const src = (b.caps && b.caps.src) || {}, hx = cx + w + 10, hy = 96;
  if (src.throw || src.pierce) { g.strokeStyle = '#8a5c33'; g.lineWidth = 3; g.beginPath(); g.moveTo(hx - 4, 165); g.lineTo(hx + 6, 14); g.stroke(); const d = b.designs[src.throw || src.pierce]; g.fillStyle = d && d.design.parts.some(p => p.src === 'flint' || p.src === 'pebble') ? '#8f8c84' : '#5a3a20'; g.beginPath(); g.moveTo(hx + 2, 22); g.lineTo(hx + 7, 4); g.lineTo(hx + 10, 22); g.fill(); }
  else if (src.chop || src.dig) { g.strokeStyle = '#8a5c33'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(hx, hy + 8); g.lineTo(hx + 4, hy - 44); g.stroke(); const d = b.designs[src.chop || src.dig]; if (d && d.design.cross) { g.fillStyle = '#8f8c84'; g.beginPath(); g.moveTo(hx - 8, hy - 50); g.lineTo(hx + 16, hy - 46); g.lineTo(hx + 14, hy - 38); g.lineTo(hx - 6, hy - 40); g.fill(); } }
  else if (src.cut || src.scrape) { g.fillStyle = '#8f8c84'; g.beginPath(); g.moveTo(hx - 2, hy); g.lineTo(hx + 9, hy - 10); g.lineTo(hx + 6, hy + 3); g.fill(); }
}

// ------------------------------------------------------------- the workbench (free-form design)
let bench = null;
function openBench() { if (!R) return; $('bWho').textContent = ui.designer ? 'with ' + ui.designer : ''; ui.wasSpeed = ui.speed; setSpeed(0); bench = bench || { parts: [], joints: [], cross: false, name: '', qty: 1 }; $('bench').classList.add('on'); renderBench(); }
function closeBench() { $('bench').classList.remove('on'); setSpeed(ui.wasSpeed || 1); refreshPanels(true); }
$('bClose').onclick = closeBench; $('bClear').onclick = () => { bench = { parts: [], joints: [], cross: false, name: '', qty: 1 }; renderBench(); };
const CLS_COL = { metal: '#c87533', charcoal: '#2a2a2c', wood: '#8a5c33', stone: '#8f8c84', fiber: '#c9b27a', reed: '#9fb070', clay: '#b8693f', resin: '#d9a441', hide: '#a77b52', bone: '#e6dcc4', seed: '#d8c27a', tool: '#7a6a5a' };
function renderBench() {
  const b = R.band, caps = b.caps || bestCaps(b);
  const mk = b.people.find(q => q.id == ui.designerId && q.enl) || opensFor(b, 'bench')[0], maker = mk ? nameOf(R, mk) : '';
  drawHero($('bHero'), b);
  const mats = Object.keys(b.items).filter(k => (b.items[k] || 0) >= 1 && ((RAW[k] && matState(b, k) >= 2) || b.designs[k]));
  const addPart = (k, at) => { if (bench.parts.length >= benchMax(b)) return toast(`${benchMax(b)} parts at most on the bench${projOn(b) ? '' : ': one person can only keep so much in mind'}.`); if (at == null || at >= bench.parts.length) { if (bench.parts.length) bench.joints.push('none'); bench.parts.push({ src: k, ops: [] }); } else bench.parts[at] = { src: k, ops: [] }; renderBench(); };
  const tile = (k, n, title) => { const el = document.createElement('button'); el.className = 'ic'; el.title = title || itemName(k); el.appendChild(iconCanvas(k, 46)); el.insertAdjacentHTML('beforeend', `<span>${esc(itemName(k))}</span><b>${n}</b>`); return el; };
  $('bMats').innerHTML = ''; $('bMats').className = 'inv';
  for (const k of mats) { const p = itemProps(b, k), el = tile(k, fmt(b.items[k]), RAW[k] ? RAW[k].note : capLine(p.caps)); makeDraggable(el, k); el.onclick = () => addPart(k); $('bMats').appendChild(el); }
  if (!mats.length) $('bMats').innerHTML = '<p class="note">You hold nothing your people have talked over. Send people to gather.</p>';
  // the bench row: part cards with their shaping steps, joint chips between them, and a drop zone at the end
  let h = '';
  bench.parts.forEach((p, k) => {
    if (k > 0) {
      const js = Object.entries(JOINTS);
      h += `<div class="joint">${js.map(([jk, j]) => { const kn = benchCanUse(b, jk), pv = !knowsFlag(b, jk) && privyOf(b, jk); return `<button class="jc ${bench.joints[k - 1] === jk ? 'on' : ''} ${kn ? '' : 'unk'}" data-j="${k - 1}" data-jk="${jk}" ${kn ? '' : 'data-try="joint"'} data-sym="${jk === 'rub' ? 'rubJ' : jk}" title="${esc(kn ? j.name + (pv ? ` (only ${pv.who} knows this so far)` : '') : `Nobody knows how yet. ${maker ? `Let ${maker} try it.` : ''}`)}"><span>${esc(j.name)}${kn ? (pv ? '<small>only ' + esc(pv.who) + '</small>' : '') : '<small>? try it</small>'}</span></button>`; }).join('')}</div>`;
    }
    const base = itemProps(b, p.src);
    const ops = Object.entries(OPS).filter(([ok, op]) => base && opApplies(op, base));
    h += `<div class="part" data-slot="${k}"><div class="ph"><span class="pic" data-ic="${p.src}"></span><b>${esc(itemName(p.src))}</b><button class="x" data-rm="${k}" aria-label="Remove part">×</button></div>`;
    h += ops.length ? `<div class="ops">${ops.map(([ok, op]) => { const kn = benchCanUse(b, ok), pv = !knowsFlag(b, ok) && privyOf(b, ok); const [can, why] = opOk(b, ok, caps); const onp = p.ops.includes(ok);
      if (!kn) return `<button class="op unk" data-p="${k}" data-o="${ok}" data-try="op" data-sym="${ok === 'scrape' ? 'scrapeHide' : ok}" title="Nobody knows how yet.${maker ? ` Let ${esc(maker)} try it.` : ''}"><span>${op.name}<small>? try it</small></span></button>`;
      return `<button class="op ${onp ? 'on' : ''}" data-p="${k}" data-o="${ok}" data-sym="${ok === 'scrape' ? 'scrapeHide' : ok}" ${!can && !onp ? 'disabled' : ''} title="${esc(why)}"><span>${op.name}${op.qty ? ` (×${op.qty})` : ''}${!can ? `<small>${esc(why)}</small>` : pv ? `<small>only ${esc(pv.who)}</small>` : ''}</span></button>`; }).join('')}</div>` : '<p class="note">Used as it is.</p>';
    h += `</div>`;
  });
  if (bench.parts.length < benchMax(b)) h += `<div class="dropz" id="bDrop"><span>${bench.parts.length ? 'Drag the next part here' : 'Drag a material here to start'}</span></div>`;
  const left = mk ? benchTriesLeft(R, b, mk) : 0, last = (b.benchLog || [])[0], binds = bench.parts.filter(q => isBinder(itemProps(b, q.src))), sol = bench.parts.length - binds.length;
  $('bRow').innerHTML = h + (bench.parts.length ? `<p class="note" style="flex-basis:100%;margin:4px 2px 0">${binds.length && sol ? `The ${esc(itemName(binds[0].src).toLowerCase())} is wrapped round the other parts when they are lashed. ` : ''}Dashed ways are still unknown. ${mk ? `Click one and ${esc(maker)} will try it at the bench (${left} ${left === 1 ? 'try' : 'tries'} left today). A way found alone is shown to the band at the next council, and then the makers can build with it.` : 'Only an enlightened maker can work out new ways alone.'} Drop a material on a part to swap it.</p>${last && R.day - last.day < TICKS_PER_DAY * 2 ? `<p class="flaw" style="flex-basis:100%;margin:2px;color:${last.ok ? 'var(--good)' : 'var(--ink)'}">${esc(last.text)}</p>` : ''}` : '');
  $('bRow').querySelectorAll('[data-ic]').forEach(x => x.appendChild(iconCanvas(x.dataset.ic, 52)));
  addSyms($('bRow'), 22);
  if ($('bDrop')) dropTarget($('bDrop'), k => addPart(k));
  $('bRow').querySelectorAll('[data-slot]').forEach(x => dropTarget(x, k => addPart(k, +x.dataset.slot)));
  $('bRow').querySelectorAll('[data-rm]').forEach(x => x.onclick = () => { const k = +x.dataset.rm; bench.parts.splice(k, 1); bench.joints.splice(Math.max(0, k - 1), 1); renderBench(); });
  $('bRow').querySelectorAll('[data-try]').forEach(x => x.onclick = e => { e.stopImmediatePropagation(); const r = benchTry(R, b, mk && mk.id, bench, x.dataset.try, x.dataset.try === 'op' ? { k: x.dataset.o, part: +x.dataset.p } : { k: x.dataset.jk, j: +x.dataset.j }); toast(r.text); if (r.ok) { if (x.dataset.try === 'op') { const p = bench.parts[+x.dataset.p]; if (!p.ops.includes(x.dataset.o)) p.ops.push(x.dataset.o); } else bench.joints[+x.dataset.j] = x.dataset.jk; } renderBench(); });
  $('bRow').querySelectorAll('[data-o]:not([data-try])').forEach(x => x.onclick = () => { const p = bench.parts[+x.dataset.p], o = x.dataset.o; p.ops = p.ops.includes(o) ? p.ops.filter(q => q !== o) : [...p.ops, o]; renderBench(); });
  $('bRow').querySelectorAll('[data-jk]:not([data-try])').forEach(x => x.onclick = () => { bench.joints[+x.dataset.j] = x.dataset.jk; renderBench(); });
  const crossK = benchCanUse(b, 'cross'); $('bCross').checked = bench.cross; $('bCross').disabled = bench.parts.length < 2 || (!crossK && !mk); $('bCross').parentElement.style.opacity = crossK ? 1 : .6; $('bCross').parentElement.title = crossK ? '' : mk ? `Nobody knows how yet. Tick it and ${maker} will try it.` : 'Nobody has thought of this yet.';
  $('bCross').onchange = e => { if (!crossK && e.target.checked) { const r = benchTry(R, b, mk && mk.id, bench, 'cross', {}); toast(r.text); bench.cross = r.ok; } else bench.cross = e.target.checked; renderBench(); };
  const ev = evaluate(b, bench);
  const cs = Object.entries(ev.caps).sort((a, c) => c[1] - a[1]);
  $('bCaps2').innerHTML = cs.length ? cs.map(([k, v]) => knowsUse(b, k) ? `<div class="cap"><span>${CAPS[k]}</span><div class="bar"><i style="width:${v}%;background:${v > 50 ? 'var(--good)' : 'var(--fire)'}"></i></div><output>${v}</output></div>` : `<div class="cap" style="opacity:.45" title="Nobody has thought of this use yet: find it in the council"><span>${CAPS[k]}?</span><div class="bar"><i style="width:${v}%;background:var(--mute)"></i></div><output>${v}</output></div>`).join('') + (cs.some(([k]) => !knowsUse(b, k)) ? '<p class="note">Greyed uses are possible, but nobody has thought of them yet. Find them in the council first; until then they do nothing.</p>' : '') : '<p class="note">Nothing yet.</p>';
  $('bFlaws').innerHTML = ev.flaws.concat(ev.notes || []).map(f => `<p class="flaw">${esc(f)}</p>`).join('');
  const lack = Object.entries(ev.uses).filter(([k, v]) => (b.items[k] || 0) < v);
  $('bUses').innerHTML = bench.parts.length ? `Uses ${Object.entries(ev.uses).map(([k, v]) => `${fmt(v)} ${esc(itemName(k))}`).join(', ')}. About ${fmt(ev.days, 1)} person-days of work.${lack.length ? ` <span style="color:var(--bad)">Not enough ${lack.map(([k]) => esc(itemName(k))).join(', ')} right now: it will wait in the queue.</span>` : ''} ${ev.life ? `<br>It survives about ${ev.life} uses (one person working with it for a day is one use)${ev.weak ? `; the first thing to give way is the ${esc(ev.weak)}` : ''}. The more people use it, the sooner it breaks.` : ''}` : '';
  $('bName').value = bench.name; $('bName').oninput = e => bench.name = e.target.value;
  $('bMake').disabled = !bench.parts.length;
  const ag = bench.key && b.designs[bench.key] && b.designs[bench.key].agreed && JSON.stringify(b.designs[bench.key].design) === JSON.stringify({ parts: bench.parts, joints: bench.joints, cross: bench.cross });
  $('bMake').textContent = ag ? 'Keep one more' : 'Agree on it'; if (!ag && bench.parts.length) $('bUses').innerHTML += ` Talking it over first takes about ${fmt(talkDays(bench, !!bench.idea), 1)} evenings${b.fire.lit ? '' : ' (longer without a fire to sit around)'}.`;
  drawObject(ev);
  const inv = Object.entries(b.designs);
  $('bKnown').innerHTML = ''; $('bKnown').className = 'inv';
  for (const [k, d] of inv) { const el = tile(k, fmt(b.items[k] || 0), 'Open this design on the bench'); el.onclick = () => { bench = JSON.parse(JSON.stringify(d.design)); bench.name = d.name; bench.qty = 1; bench.key = k; renderBench(); }; $('bKnown').appendChild(el); }
  if (!inv.length) $('bKnown').innerHTML = '<p class="note">None yet.</p>';
}
$('bMake').onclick = () => {
  const b = R.band; if (!bench.parts.length) return;
  const ev = evaluate(b, bench), name = (bench.name || '').trim() || `Invention ${b.nextId}`;
  let key = bench.key && b.designs[bench.key] && JSON.stringify(b.designs[bench.key].design) === JSON.stringify({ parts: bench.parts, joints: bench.joints, cross: bench.cross }) ? bench.key : null;
  if (!key) { key = 'd' + (b.nextId++); b.designs[key] = { name, design: JSON.parse(JSON.stringify({ parts: bench.parts, joints: bench.joints, cross: bench.cross })), props: ev.props }; }
  else b.designs[key].name = name;
  const q = 1;
  if (bench.idea) { b.ideas = b.ideas.filter(i => i !== bench.idea); b.designs[key].by = bench.idea.who; }
  if (b.designs[key].agreed) { b.designs[key].keep = (b.designs[key].keep || 0) + 1; toast(`Your people will now keep ${b.designs[key].keep} of ${name}.${b.jobs.craft ? '' : ' Nobody is assigned to make things yet.'}`); }
  else if (!b.talks.some(t => t.key === key)) { b.talks.push({ key, left: talkDays(b.designs[key].design, !!bench.idea), repeat: q }); b.designs[key].keep = Math.max(1, b.designs[key].keep || 0); toast(`The band will talk "${name}" over in the evenings. Then the makers build one. Set how many to keep in the Stores window.`); }
  else toast('They are already talking that one over.');
  bench.idea = null;
  bench.key = key; renderBench();
};
// the picture at the top of the design screen: your own people, talking it over at the fire
function drawHero(cv, b) {
  const r = cv.getBoundingClientRect(), dpr = devicePixelRatio || 1, W = r.width, H = r.height; if (!W) return; cv.width = W * dpr; cv.height = H * dpr; const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#2a2140'); sky.addColorStop(.55, '#6b3a3a'); sky.addColorStop(.56, '#2a2a1e'); sky.addColorStop(1, '#16140e'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,240,200,.7)'; for (let k = 0; k < 40; k++) g.fillRect(hash2(k, 1, 5) * W, hash2(k, 2, 5) * H * .45, 1.3, 1.3);
  g.fillStyle = '#1d1a12'; g.beginPath(); g.moveTo(0, H * .58); for (let x = 0; x <= W; x += 40) g.lineTo(x, H * .56 - 14 * Math.sin(x / 90) - 8 * hash2(x, 3, 5)); g.lineTo(W, H); g.lineTo(0, H); g.fill();
  const fx = W / 2, fy = H * .86, lit = b.fire.lit;
  if (lit) { const gl = g.createRadialGradient(fx, fy, 4, fx, fy, W * .35); gl.addColorStop(0, 'rgba(255,170,70,.55)'); gl.addColorStop(1, 'rgba(255,170,70,0)'); g.fillStyle = gl; g.fillRect(0, 0, W, H); flame(g, fx, fy, 46, performance.now() / 1000); }
  else { g.fillStyle = '#3a2a1c'; g.beginPath(); g.ellipse(fx, fy, 22, 6, 0, 0, 7); g.fill(); }
  const ad = b.people.filter(p => p.age >= 12).slice(0, 10), n = ad.length, c = clothing(b);
  const icons = ['stone', 'stick', 'cord', 'spark', 'hand', 'bowl'];
  const lines = cv.id === 'lHero' ? heroLines(b) : [], seats = [], speaking = new Set(lines.map(l => l.who));
  ad.forEach((p, k) => {
    const side = k % 2 ? 1 : -1, slot = Math.floor(k / 2), x = fx + side * (70 + slot * 62), y = fy + 4 - slot * 3, s = 13 - slot * .6, d = -side;
    const L = personLook(b, p, k), skin = L.skin;
    g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(x, y + 2, s * 1.3, s * .3, 0, 0, 7); g.fill();
    g.lineCap = 'round'; g.strokeStyle = skin; g.lineWidth = s * .5; g.beginPath(); g.moveTo(x, y - s * .4); g.lineTo(x + s * 1.1 * d, y - s * .3); g.lineTo(x + s * 1.2 * d, y); g.stroke();
    g.lineWidth = s * .85; g.beginPath(); g.moveTo(x, y - s * .4); g.lineTo(x + s * .15 * d, y - s * 2); g.stroke();
    const wear = { cloak: '#c49a6a', mat: '#b8a26a', raw: '#6e4a30', grass: '#c9b27a', loin: '#6a4a30' }[L.wear];
    if (L.wear === 'cloak' || L.wear === 'raw') { g.fillStyle = wear; g.beginPath(); g.moveTo(x - s * .7, y - s * 2.1); g.lineTo(x + s * .8, y - s * 2.1); g.lineTo(x + s * .9, y - s * .2); g.lineTo(x - s * .9, y - s * .2); g.fill(); }
    else { g.fillStyle = wear; g.fillRect(x - s * .5, y - s * .7, s, s * .5); }
    const talk = Math.sin(performance.now() / 400 + k * 1.7) > 0;
    g.strokeStyle = skin; g.lineWidth = s * .32; g.beginPath(); g.moveTo(x + s * .1 * d, y - s * 1.8); g.lineTo(x + s * (talk ? 1.1 : .6) * d, y - s * (talk ? 2.4 : 1.1)); g.stroke();
    g.fillStyle = skin; g.beginPath(); g.arc(x + s * .2 * d, y - s * 2.5, s * .55, 0, 7); g.fill();
    g.fillStyle = L.hair; g.beginPath(); g.arc(x + s * .2 * d, y - s * 2.6, s * .58, Math.PI, Math.PI * 2); g.fill(); g.beginPath(); g.arc(x + s * .2 * d - s * .3 * d, y - s * 2.45, s * .4, 0, 7); g.fill();
    if (L.ochre) { g.fillStyle = '#b3402a'; g.fillRect(x + s * .3 * d - 2, y - s * 2.4, s * .4, 1.5); }
    seats.push({ name: nameOf(R, p), x: x + s * .2 * d, y: y - s * 3.2, d });
    if (!lines.length && talk && k < 6) { // a speech bubble with a sketch of the idea
      const bx = x + s * .9 * d, by = y - s * 4.2; g.fillStyle = 'rgba(239,233,214,.92)'; g.beginPath(); g.ellipse(bx, by, 17, 12, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(bx - 4 * d, by + 9); g.lineTo(x + s * .4 * d, y - s * 3.1); g.lineTo(bx + 2 * d, by + 10); g.fill();
      const ic = icons[(k + Math.floor(R.day / 3)) % icons.length]; g.strokeStyle = '#3a2a1c'; g.fillStyle = '#3a2a1c'; g.lineWidth = 2;
      if (ic === 'stone') { g.beginPath(); g.moveTo(bx - 7, by + 4); g.lineTo(bx - 2, by - 6); g.lineTo(bx + 8, by - 2); g.lineTo(bx + 4, by + 5); g.closePath(); g.fill(); }
      else if (ic === 'stick') { g.beginPath(); g.moveTo(bx - 9, by + 5); g.lineTo(bx + 9, by - 5); g.stroke(); }
      else if (ic === 'cord') { g.beginPath(); for (let t = 0; t <= 12; t++) g.lineTo(bx - 9 + t * 1.5, by + Math.sin(t) * 3); g.stroke(); }
      else if (ic === 'spark') { g.fillStyle = '#d9741c'; g.beginPath(); g.moveTo(bx, by - 8); g.quadraticCurveTo(bx + 7, by + 2, bx, by + 6); g.quadraticCurveTo(bx - 7, by + 2, bx, by - 8); g.fill(); }
      else if (ic === 'hand') { g.fillStyle = '#a8432a'; g.beginPath(); g.arc(bx, by + 1, 5, 0, 7); g.fill(); for (let f = -2; f <= 2; f++) g.fillRect(bx + f * 2.2 - 1, by - 8, 2, 6); }
      else { g.beginPath(); g.arc(bx, by - 2, 7, 0, Math.PI); g.stroke(); }
    }
  });
  if (lines.length) { drawBubbles(g, W, H, lines, seats); return; }
  g.fillStyle = 'rgba(239,233,214,.85)'; g.font = '13px Rubik, sans-serif'; g.fillText(lit ? 'Around the fire, the band talks the idea through.' : 'In the dark, the band talks the idea through. A fire would help.', 14, 22);
}
function drawObject(ev) {
  const cv = $('bObj'), r = cv.getBoundingClientRect(), dpr = devicePixelRatio || 1; cv.width = r.width * dpr; cv.height = r.height * dpr; const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, r.width, r.height); const parts = ev.parts; if (!parts.length) return;
  const total = parts.reduce((a, p, k) => a + (k === parts.length - 1 && bench.cross ? .15 : Math.max(.12, Math.min(p.len, 2.5))), 0);
  const sc = Math.min(110, (r.width - 60) / Math.max(total, .3)); let x = 30; const y = r.height / 2;
  parts.forEach((p, k) => {
    const L = (k === parts.length - 1 && bench.cross ? .15 : Math.max(.12, Math.min(p.len, 2.5))) * sc, col = CLS_COL[p.cls] || '#777';
    if (k > 0) { const j = bench.joints[k - 1]; if (j === 'lash' || j === 'wedgeLash') { g.strokeStyle = '#d9c38a'; g.lineWidth = 2; for (let w = 0; w < 5; w++) { g.beginPath(); g.moveTo(x - 6 + w * 3, y - 9); g.lineTo(x - 3 + w * 3, y + 9); g.stroke(); } } if (j === 'rub') { g.fillStyle = '#f2a43a'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); } if (j === 'none') x += 14; }
    if (p.cls === 'wood' || p.cls === 'bone') {
      if (p.bow) { g.strokeStyle = col; g.lineWidth = 6; g.beginPath(); g.moveTo(x, y + 20); g.quadraticCurveTo(x + L / 2, y - 40, x + L, y + 20); g.stroke(); g.strokeStyle = '#d9c38a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y + 20); g.lineTo(x + L, y + 20); g.stroke(); }
      else { g.fillStyle = col; g.fillRect(x, y - 5, L - (p.point ? 12 : 0), 10); if (p.point) { g.beginPath(); g.moveTo(x + L - 12, y - 5); g.lineTo(x + L, y); g.lineTo(x + L - 12, y + 5); g.fill(); } if (p.slot) { g.fillStyle = '#1b2721'; g.fillRect(x + L - 14, y - 1, 12, 2); } if (p.hard > 4.5) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x + L - 20, y - 5, 18, 10); } }
    } else if (p.cls === 'stone') {
      const cross = k === parts.length - 1 && bench.cross, w = p.shape === 'flake' ? 26 : 36, hgt = cross ? 60 : 24;
      g.fillStyle = col; g.beginPath();
      if (p.edge) { g.moveTo(x, y - hgt / 2); g.lineTo(x + w, y - (cross ? hgt / 2 + 6 : 2)); g.lineTo(x + w + 6, y); g.lineTo(x + w, y + (cross ? hgt / 2 + 6 : 2)); g.lineTo(x, y + hgt / 2); }
      else g.ellipse(x + w / 2, y, w / 2, hgt / 2, 0, 0, 7);
      g.fill(); if (p.edge) { g.strokeStyle = '#f4f1e8'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + w, y - (cross ? hgt / 2 + 6 : 2)); g.lineTo(x + w + 6, y); g.lineTo(x + w, y + (cross ? hgt / 2 + 6 : 2)); g.stroke(); }
    } else if (p.isCord) { g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); for (let s = 0; s <= 40; s++) g.lineTo(x + s * L / 40, y + Math.sin(s * .9) * 4); g.stroke(); }
    else if (p.contain) { g.fillStyle = col; g.beginPath(); g.moveTo(x, y - 20); g.lineTo(x + 60, y - 20); g.lineTo(x + 50, y + 22); g.lineTo(x + 10, y + 22); g.fill(); g.strokeStyle = 'rgba(0,0,0,.3)'; for (let s = 0; s < 5; s++) { g.beginPath(); g.moveTo(x + 4, y - 14 + s * 8); g.lineTo(x + 56, y - 14 + s * 8); g.stroke(); } x += 60 - L; }
    else { g.fillStyle = col; g.beginPath(); g.ellipse(x + L / 2, y, Math.max(8, L / 2), 10, 0, 0, 7); g.fill(); }
    x += L;
  });
}

// ------------------------------------------------------------- loop
$('duskGo').onclick = () => { $('dusk').classList.remove('on'); ui.wasSpeedL = ui.duskSpeed || 1; openLab(); ui.wasSpeedL = ui.duskSpeed || 1; };
$('duskNo').onclick = () => { $('dusk').classList.remove('on'); setSpeed(ui.duskSpeed || 1); };
$('duskAuto').onchange = e => { ui.duskAuto = e.target.checked; };
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.25, (now - (ui.last || now)) / 1000); ui.last = now;
  if (now - (ui.mileT || 0) > 700) { ui.mileT = now; if (typeof mileWatch === 'function') mileWatch(); }
  const busy = $('planet').classList.contains('on') || $('bench').classList.contains('on') || $('lab').classList.contains('on');
  if (R && ui.speed > 0 && !busy && !(R.band && R.band.gone)) {
    ui.acc += dt * SPEEDS[ui.speed]; let n = 0;
    while (ui.acc >= 1 && n < 64) { stepDay(R, planet); ui.acc -= 1; n++; }
    if (n) ui.dirty = true;
    const b = R.band; // at dusk the band sits down at the fire: a calm moment to join the council
    if (b && b.metDay != null && b.metDay !== ui.seenMeet) { ui.seenMeet = b.metDay; if ((b.tries || 0) > 0 && !ui.duskAuto) { ui.duskSpeed = ui.speed; setSpeed(0); $('duskT').textContent = `The band gathers around the ${b.fire.lit ? 'fire' : 'cold hearth'}. They can talk over ${b.tries} ${b.tries === 1 ? 'thing' : 'things'} tonight.`; $('dusk').classList.add('on'); } }
  }
  if (R && R.band && !busy) stepPeople(dt);
  if (R && now - (ui.heroT || 0) > 90) { if ($('bench').classList.contains('on')) { ui.heroT = now; drawHero($('bHero'), R.band); } else if ($('lab').classList.contains('on')) { ui.heroT = now; drawHero($('lHero'), R.band); } }
  if (R && !busy && now - (ui.drawn || 0) > 40) { drawIso(now); ui.drawn = now; }
  if (R && now - ui.panelT > 500 && !busy) { ui.panelT = now; refreshPanels(); }
}
addEventListener('resize', () => { if ($('planet').classList.contains('on')) drawPlanet(); });
new ResizeObserver(() => { if ($('planet').classList.contains('on')) drawPlanet(); }).observe(pcan);
drawPlanet(); setLegend();
window.__game = { get R() { return R; }, get planet() { return planet; }, cam, centerOn, get bench() { return bench; } };
requestAnimationFrame(frame);
// the wise: who has become enlightened, and who is getting close; design work is reached through them
function renderWise(b) {
  const wise = b.people.filter(p => p.enl && Object.keys(p.enl).length);
  let h = wise.length ? '' : '<p class="note">Nobody yet. People who do the same work for a long time, and talk about it at the gatherings, may one day see further than the rest: in crafting, weapons, building, hunting, gathering, fishing, wood cutting, music, stories, questions, nature, the spirits or healing.</p>';
  for (const p of wise) for (const d of Object.keys(p.enl)) { const D = DISC[d];
    h += `<div class="wise"><span><b>${esc(nameOf(R, p))}</b>, the band's ${enlLevel(p, d) > 1 ? esc(MASTERY[enlLevel(p, d)]) + ' ' : ''}${esc(D.who)}<small>${esc(D.fx)}</small></span>${D.opens ? `<button class="primary" data-wo="${D.opens}" data-wp="${p.id}">${D.opens === 'bench' ? 'Design tools with them' : 'Design fire pits with them'}</button>` : ''}</div>`; }
  const close = []; for (const d in DISC) { let best = null, v = 0; for (const p of b.people) { if (enl(p, d) || p.age < 12) continue; const x = (p.xp || {})[d] || 0; if (x > v) { v = x; best = p; } } if (best && v >= WISE_XP * .25) close.push([d, best, v]); }
  close.sort((x, y) => y[2] - x[2]);
  if (close.length) h += `<p class="note" style="margin-top:8px">Growing in experience:</p>` + close.slice(0, 5).map(([d, p, v]) => `<div class="cap"><span>${esc(nameOf(R, p))} · ${esc(DISC[d].name.toLowerCase())}</span><div class="bar"><i style="width:${Math.min(100, v / WISE_XP * 100)}%;background:var(--fire)"></i></div><output>${v >= WISE_XP ? 'ready' : fmt(v / WISE_XP * 100) + '%'}</output></div>`).join('');
  const el = $('bWise'); if (el.dataset.k === h) return; el.dataset.k = h; el.innerHTML = h;
  el.querySelectorAll('[data-wo]').forEach(x => x.onclick = () => { ui.designer = nameOf(R, b.people.find(q => q.id == x.dataset.wp)); ui.designerId = x.dataset.wp; if (x.dataset.wo === 'bench') openBench(); else openKiln(); });
}
// The council's words appear one by one as speech bubbles over the people around the fire
function heroLines(b) {
  const L = ui.lab || {}, now = performance.now();
  let src = [];
  if (L.talk && talkOf(b, L.talk)) src = talkOf(b, L.talk).lines.map((l, i) => ({ id: L.talk + ':' + i, who: l.who, t: l.t, kind: l.kind }));
  else { src = (b.tried || []).slice(0, 3).reverse().map(t => ({ id: 'x' + t.day + t.v + t.a + (t.c || ''), who: t.who, t: t.text || '', kind: t.k ? 'found' : 'no' }));
    for (const w of (b.wiseLog || []).filter(w => R.day - w.day < 6).slice(0, 1)) src.push({ id: 'w' + w.day + w.who, who: w.who, t: w.text.split('. ')[0] + '.', kind: 'found' }); }
  const Q = ui.bubbles = ui.bubbles || { seen: {}, next: 0 };
  for (const l of src) if (!Q.seen[l.id]) { Q.next = Math.max(Q.next, now); Q.seen[l.id] = Q.next; Q.next += 1100; } // a new line waits for the one before it
  return src.filter(l => Q.seen[l.id] <= now).slice(-3).map(l => Object.assign({ age: now - Q.seen[l.id] }, l));
}
function drawBubbles(g, W, H, lines, seats) {
  g.font = '12.5px Rubik, sans-serif'; const used = [], placed = [];
  lines.forEach((l, i) => {
    let seat = seats.find(z => z.name === l.who) || (ui.bubbles.seat || {})[l.who]; if (!seat) { let h = 0; for (const ch of l.who) h = (h * 31 + ch.charCodeAt(0)) >>> 0; const free = seats.filter(z => !used.includes(z)); seat = free.length ? free[h % free.length] : seats[0]; } if (!seat) return; used.push(seat); (ui.bubbles.seat = ui.bubbles.seat || {})[l.who] = seat;
    const maxW = Math.min(210, W * .26), words = (l.kind === 'you' ? '' : '') + l.t, out = []; let cur = '';
    for (const w of words.split(' ')) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; } if (cur) out.push(cur);
    const rows = out.slice(0, 4); if (out.length > 4) rows[3] = rows[3].replace(/.{0,2}$/, '…');
    const bw = Math.max(...rows.map(r => g.measureText(r).width), g.measureText(l.who).width) + 18, bh = rows.length * 15 + 24;
    let bx = Math.max(6, Math.min(W - bw - 6, seat.x - bw / 2)), by = seat.y - bh - 14;
    for (let t = 0; t < 4; t++) { const hit = placed.find(q => bx < q.x + q.w + 4 && bx + bw + 4 > q.x && by < q.y + q.h + 4 && by + bh + 4 > q.y); if (!hit) break; by = hit.y - bh - 6; }
    by = Math.max(4, by); placed.push({ x: bx, y: by, w: bw, h: bh });
    const a = Math.min(1, l.age / 300); g.globalAlpha = a;
    const fill = l.kind === 'found' ? '#dff0d4' : l.kind === 'you' ? '#f6e3b0' : l.kind === 'end' ? '#d8d6e4' : 'rgba(239,233,214,.95)';
    const edge = l.kind === 'yes' || l.kind === 'found' ? '#4a9a3a' : l.kind === 'no' ? '#b8402a' : l.kind === 'you' ? '#d9902a' : 'rgba(0,0,0,.25)';
    g.fillStyle = fill; g.strokeStyle = edge; g.lineWidth = 1.5; rr(g, bx, by, bw, bh, 8); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(Math.max(bx + 10, Math.min(bx + bw - 10, seat.x)) - 6, by + bh - 1); g.lineTo(seat.x, seat.y - 4); g.lineTo(Math.max(bx + 10, Math.min(bx + bw - 10, seat.x)) + 6, by + bh - 1); g.fillStyle = fill; g.fill();
    g.fillStyle = '#6a5a40'; g.font = 'bold 11px Rubik, sans-serif'; g.fillText(l.kind === 'you' ? l.who + ' (your idea)' : l.who, bx + 9, by + 13);
    g.fillStyle = '#2a2014'; g.font = (l.kind === 'end' ? 'italic ' : '') + '12.5px Rubik, sans-serif'; rows.forEach((r, k) => g.fillText(r, bx + 9, by + 29 + k * 15));
    g.globalAlpha = 1;
  });
}
// day and night: the fraction of the current day comes from the clock between two simulated days
function dayPhase() { return R ? ((R.day % TICKS_PER_DAY) + Math.min(1, ui.acc || 0)) / TICKS_PER_DAY : 0; }
function darkness(ph) { // 0 full day .. 1 deep night; dusk around .62-.72, dawn around .92-1
  if (ph < .62) return 0; if (ph < .72) return (ph - .62) / .1; if (ph < .92) return 1; return 1 - (ph - .92) / .08; }
function drawNight(g, W, H, z, t) {
  const d = SPEEDS[ui.speed] > 1 ? 0 : darkness(dayPhase()); ui.night = d > .5; if (d <= 0.01) return; // fast-forward skips the flicker
  g.save(); g.fillStyle = `rgba(8,12,38,${.62 * d})`; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'lighter'; const S = R.S, b = R.band;
  const glow = (i, r, a) => { const [cx, cy] = iso(i % S + .5, ((i / S) | 0) + .5, i); const gr = g.createRadialGradient(cx, cy, 2, cx, cy, r); gr.addColorStop(0, `rgba(255,150,60,${a * d})`); gr.addColorStop(1, 'rgba(255,150,60,0)'); g.fillStyle = gr; g.fillRect(cx - r, cy - r, r * 2, r * 2); };
  if (b && b.fire.lit) glow(b.camp, z * (2.2 + .15 * Math.sin(t * 7)), .42);
  if (b) for (const k of b.kilns || []) if (k.built && k.last && R.day - k.last.day < 1) glow(k.tile, z * 1.6, .35);
  for (let i = 0; i < R.N; i++) if (R.burn[i]) glow(i, z * 1.4, .3);
  g.restore();
}
function epochHtml(b) {
  if (!b || typeof epochOf !== 'function') return '';
  const e = b.epoch || epochOf(R, b), nm = { food: 'Food surplus', materials: 'Materials', movement: 'Movement', knowledge: 'Knowledge', organisation: 'Organisation' };
  return `<p><b>${esc(e.line)}</b></p><div class="council">${Object.keys(nm).map(k => `<div class="cap"><span>${nm[k]}</span><div class="bar"><i style="width:${fmt(e.P[k] / (e.P[k] + 12) * 100)}%;background:var(--fire)"></i></div></div>`).join('')}<p class="note">No single invention starts a new age. Your people are described by how they live and by what they are strong in.</p></div>`;
}
// the group the player did not choose: a few shelters, a fire if they keep one, and their name
function drawOtherCamp(g, o, cx, cy, z, t) {
  const n = clamp(Math.ceil(o.pop / 5), 1, 5);
  for (let k = 0; k < n; k++) { const [px, py] = tp(cx, cy, z, .2 + k * .15, .3 + (k % 2) * .25); g.fillStyle = '#8a6a44'; g.beginPath(); g.moveTo(px - z * .14, py); g.lineTo(px, py - z * .26); g.lineTo(px + z * .14, py); g.closePath(); g.fill(); g.strokeStyle = '#5a4630'; g.lineWidth = 1; g.stroke(); }
  if (o.fire) { const [fx, fy] = tp(cx, cy, z, .6, .6); flame(g, fx, fy, z * .4, t); }
  if (z >= 16) { const l = `${o.name} · ${o.pop}`; g.font = `600 ${Math.max(11, Math.min(15, z * .3))}px Inter, system-ui, sans-serif`; const w = g.measureText(l).width; g.fillStyle = 'rgba(10,14,12,.7)'; g.fillRect(cx - w / 2 - 6, cy - z * .95, w + 12, 20); g.fillStyle = '#f3ecd9'; g.textAlign = 'center'; g.fillText(l, cx, cy - z * .95 + 14); g.textAlign = 'start'; }
}
}
