
function startRegion(ci) {
  const c = planet.cells[ci]; if (!c.land || c.ice) return;
  $('pinfo').innerHTML = '<p>The land settles: rain, rivers and growth run for a quiet year before your people arrive…</p>';
  setTimeout(() => {
    R = makeRegion(planet, ci, { prehistory: true, path: 'visionary' }); selCell = ci; GAME = { id: mfNewId(), base: sgBase(R) }; SG.last = performance.now() - SG.every + 4000; /* kept for the first time after a few seconds */
    $('planet').classList.remove('on'); $('hRegion').textContent = regionName();
    cam.z = 72; centerOn(R.band.camp); ui.z0 = cam.z; ui.dirty = true; $('vMoment').classList.remove('on');
    toast(R.band.path === 'clan' ? 'The clan has a fire, a few tools of stone and wood, and elders who remember. Watch your people for a while, then gather the council when you are ready. Keep an eye on the rain: the old valley is drying.' : 'The valley of the vision, and no fire. Watch your people for a while. Research, below, is where you work out how to make fire.');
  }, 30);
}

// ------------------------------------------------------------- exploration fog
// explored: tiles anyone in the band has ever seen. seen: what they can see right now (camp and where people are)
function fog() {
  const now = performance.now(); if (R._fog && R._fog.band === R.band && now - R._fog.t < 250) return R._fog;
  const F = R._fog && R._fog.band === R.band ? R._fog : { explored: new Uint8Array(R.N), seen: new Uint8Array(R.N), band: R.band };
  F.seen.fill(0); F.t = now; const S = R.S;
  const look = (cx, cy, r) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (dx * dx + dy * dy > r * r) continue; const x = Math.floor(cx) + dx, y = Math.floor(cy) + dy; if (x < 0 || y < 0 || x >= S || y >= S) continue; const i = y * S + x; F.seen[i] = 1; F.explored[i] = 1; } };
  const b = R.band; if (b && !b.gone) { const c = trekTile(R, b); look(c % S + .5, ((c / S) | 0) + .5, b.trek ? 5 : 8); for (const p of b.people) if (p.v) look(p.v.x, p.v.y, p.age >= 12 ? 3 : 2); }
  if (b && b.seen && b.seen.length === R.N) for (let i = 0; i < R.N; i++) { if (b.seen[i]) F.explored[i] = 1; else if (F.explored[i]) b.seen[i] = 1; } // what the band knows and what the player has seen are one map
  R._fog = F; return F;
}
// ------------------------------------------------------------- isometric view
const map = $('map'); let mg = map.getContext('2d');
// Giving a canvas a new size empties it, and the browser shows it like that before the next picture is due: a flash.
// So the size is only touched when it really changes, and the picture is drawn again at once.
function resizeMap() {
  const r = map.getBoundingClientRect(), dpr = devicePixelRatio || 1, w = Math.max(1, Math.floor(r.width * dpr)), h = Math.max(1, Math.floor(r.height * dpr)); if (map.width === w && map.height === h) return;
  map.width = w; map.height = h; mg = map.getContext('2d'); mg.setTransform(dpr, 0, 0, dpr, 0, 0); ui.dirty = true;
  if (R && ui.cache) try { drawIso(performance.now()); } catch (e) { showErr('map', e); }
}
new ResizeObserver(resizeMap).observe(map);
// A phone short of graphics memory can wipe a canvas at any moment and hand it back empty, with its scaling forgotten.
// Every picture kept in a canvas may be gone then, so all of them are drawn again.
const MAPQ = { dpr: 2, t: -1e9 }; // how sharp the landscape picture is: sharper than 2 costs a phone too much memory
function canvasWiped() {
  for (const c of [ui.cache && ui.cache.cv, ui.job && ui.job.cv, ui.spare]) if (c) c.width = c.height = 0; // give the room back now, not when the browser gets round to it: otherwise the next picture is one too many again
  const now = performance.now(); if (now - MAPQ.t > 3000) MAPQ.dpr = Math.max(1, MAPQ.dpr - .35); MAPQ.t = now; // and ask for a little less each time (one shortage reports several canvases)
  ui.cache = ui.job = ui.spare = ui.maskSpare = GND.fog = GND.wave = WAVE.pic = WAVE.mask = null; WIND.spare = WIND.C = null; if (++WIND.wiped > 0) WIND.on = false; /* short of memory: the forest stands still */ forestContact = null; FOREST.m.clear(); FOREST.px = 0; HID.dots = null; ui.dirty = true;
  for (const k in WETIM) delete WETIM[k]; for (const k in LOAD_PIC) delete LOAD_PIC[k];
}
map.addEventListener('contextrestored', canvasWiped);
// called before every picture: false while the canvas is gone, otherwise the scaling is as it should be
function mapReady(g, W) {
  if (g.isContextLost && g.isContextLost()) return false; const s = map.width / W, T = g.getTransform();
  if (Math.abs(T.a - s) > .01 || T.e || T.f) { if (T.a === 1 && s !== 1) canvasWiped(); g.setTransform(s, 0, 0, s, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.setLineDash([]); }
  return true;
}
cam.z = 22; const ZOOM_MAX = 300; // people are baked for about 250, plants for 200: any closer and they blur
// Smooth rolling terrain: heights live on tile corners, averaged from the tiles around them
let VH = null, VHseed = -1;
function vertexHeights() {
  const S = R.S; if (VH && VHseed === R.seed) return VH;
  VH = new Float32Array((S + 1) * (S + 1));
  for (let vy = 0; vy <= S; vy++) for (let vx = 0; vx <= S; vx++) {
    let s = 0, n = 0, sea = false;
    for (const [dx, dy] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) { const x = vx + dx, y = vy + dy; if (x < 0 || y < 0 || x >= S || y >= S) continue; const i = y * S + x; if (R.type[i] === 1) sea = true; s += R.elev[i]; n++; }
    const e = s / n; VH[vy * (S + 1) + vx] = sea ? 0 : vShown(e); // ground.js
  }
  VHseed = R.seed; wallHeights(); return VH;
}
// Walls of rock: between the corners the height does not slope evenly but drops at once, along a ragged edge.
// For every corner: the lowest and highest ground around it, and how much of a wall it is part of (0 for ordinary slopes).
const WALL = { lo: null, hi: null, k: null };
function wallHeights() {
  WALL.k = null; if (!R.tall) return; const n = R.S + 1, lo = new Float32Array(n * n), hi = new Float32Array(n * n), k = new Float32Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let a = 1e9, b = -1e9; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const u = x + dx, v = y + dy; if (u < 0 || v < 0 || u >= n || v >= n) continue; const h = VH[v * n + u]; a = Math.min(a, h); b = Math.max(b, h); }
    const i = y * n + x, t = clamp((b - a - .42) / .3, 0, 1); lo[i] = a; hi[i] = b; k[i] = t * t * (3 - 2 * t); }
  const r = new Float32Array(n * n).fill(1); for (const [i, d] of fallsOf(R)) for (const t of [i, d]) { const v = ((t / R.S) | 0) * n + t % R.S; r[v] = r[v + 1] = r[v + n] = r[v + n + 1] = .1; } // running water has worn the rock smooth
  Object.assign(WALL, { lo, hi, k, r, hid: null });
}
// high ground in front hides the low ground behind it: 1 for tiles nobody can see from where the player looks
function behindWall(i) {
  vertexHeights(); if (!WALL.k) return 0; const S = R.S; if (!WALL.hid) { const H = WALL.hid = new Uint8Array(R.N); for (let k = 0; k < R.N; k++) { const x = k % S + .5, y = ((k / S) | 0) + .5, h = groundH(x, y); for (let s = .5; s < 12 && x + s < S && y + s < S; s += .5) if ((groundH(x + s, y + s) - h) * 2.4 > s + .45) { H[k] = 1; break; } } }
  return WALL.hid[i]; }
const nearWall = i => { const K = WALL.k; if (!K) return false; const n = R.S + 1, v = ((i / R.S) | 0) * n + i % R.S; return !!(K[v] || K[v + 1] || K[v + n] || K[v + n + 1]); }; // a tile with a piece of rock wall on it
const highLand = i => !!R.tall && (R.elev[i] > (R.climate.coastal ? 1 : 1.25) || cliffAt(R, i) > .8 && R.elev[i] > .55);
function groundH(x, y) { // height at any point, in the units of VH
  const S = R.S, n = S + 1, x0 = clamp(Math.floor(x), 0, S - 1), y0 = clamp(Math.floor(y), 0, S - 1), fx = clamp(x - x0, 0, 1), fy = clamp(y - y0, 0, 1), i = y0 * n + x0;
  const at = A => (A[i] * (1 - fx) + A[i + 1] * fx) * (1 - fy) + (A[i + n] * (1 - fx) + A[i + n + 1] * fx) * fy, h = at(VH), K = WALL.k; if (!K || !(K[i] || K[i + 1] || K[i + n] || K[i + n + 1])) return h;
  const k = at(K), lo = at(WALL.lo), hi = at(WALL.hi), t = clamp((h - lo) / (hi - lo), 0, 1), r = t + ((vnoise(x * 2.3, y * 2.3, 1501) - .5) * .34 + (vnoise(x * 6.1, y * 6.1, 1502) - .5) * .08) * at(WALL.r) * Math.min(1, 5 * t * (1 - t)), s = clamp((r - .37) / .26, 0, 1);
  return lo + (hi - lo) * (t + (s * s * (3 - 2 * s) - t) * k);
}
const HS = () => cam.z * 2.4; // pixels per unit of elevation
const vh = (vx, vy) => VH[vy * (R.S + 1) + vx] * HS();
const hPx = i => { const x = i % R.S, y = (i / R.S) | 0; return (vh(x, y) + vh(x + 1, y) + vh(x, y + 1) + vh(x + 1, y + 1)) / 4; };
function iso(x, y, i) { return [(x - y) * cam.z - cam.x, (x + y) * cam.z * .5 - (i >= 0 ? hPx(i) : 0) - cam.y]; }
function vpt(vx, vy) { return [(vx - vy) * cam.z - cam.x, (vx + vy) * cam.z * .5 - vh(vx, vy) - cam.y]; }
function centerOn(i) { vertexHeights(); const r = map.getBoundingClientRect(), x = i % R.S + .5, y = ((i / R.S) | 0) + .5; cam.x = (x - y) * cam.z - r.width / 2; cam.y = (x + y) * cam.z * .5 - hPx(i) - r.height / 2; }
function shadeRGB(c, k) { return `rgb(${clamp(c[0] * k, 0, 255) | 0},${clamp(c[1] * k, 0, 255) | 0},${clamp(c[2] * k, 0, 255) | 0})`; }
function nearSea(i) { for (const j of nbrs8(R, i)) if (R.type[j] === 1) return true; return false; }
function groundCol(i, noShore) {
  if (R.field[i]) return [138, 102, 64];
  const m = clamp(R.soilW[i] / CFG.SOIL_CAP, 0, 1), herb = clamp(R.herbC[i] / 1.2, 0, 1), forest = clamp(R.bioC[i] / CFG.FOREST_K, 0, 1);
  let c = mix([176, 164, 102], [104, 146, 62], Math.max(herb, m * .75));
  const cl = R.climate || {}, lush = R.lush ? R.lush[i] : 1;
  if (R.arid) c = mix(c, mix([216, 190, 130], [190, 150, 102], clamp((fbm(i % R.S / 6, ((i / R.S) | 0) / 6, R.seed + 61, 2) - .4) * 3, 0, 1)), clamp((R.arid ? R.arid[i] : 0) * 1.2 - .1, 0, 1)); // sand and stony ground
  if (R.chill) c = mix(c, [146, 142, 104], R.chill[i] * .65); // moss and lichen
  c = mix(c, [66, 96, 44], forest * .55);
  if (R.type[i] === 2) c = mix(c, [86, 128, 66], .5);
  if (R.marsh && R.marsh[i]) c = mix(c, [78, 104, 72], .6); // a bog: dark, sodden, sedge and moss
  if (isStony(R, i)) c = mix(c, [142, 134, 116], .45);
  if (R.tall) c = mix(c, [128, 122, 112], Math.max(cliffAt(R, i) * .8, clamp((R.elev[i] - 1.6) * 2, 0, .8))); // walls and high rock
  else if (R.elev[i] > 1) c = mix(c, [128, 120, 108], clamp((R.elev[i] - 1) * 2.5, 0, .7)); // bare mountain rock
  const snowLine = 1.25 + (R.climate ? R.climate.baseT - 8 : 0) * .03 + (R.T > 8 ? .15 : R.T < 2 ? -.2 : 0);
  if (R.woodK) { const t = tileT(R, i, R.T); if (R.T >= 0 && t < 1) c = mix(c, [236, 240, 242], clamp((1 - t) * .3, 0, .9)); } // snow lies as low as the cold reaches
  else if (R.elev[i] > snowLine) c = mix(c, [236, 240, 242], clamp((R.elev[i] - snowLine) * 6, 0, .85)); // snow on the peaks feeds the springs
  if (!noShore && nearSea(i)) c = mix(c, [214, 198, 146], .65);
  if (R.dug[i]) c = mix(c, [110, 80, 52], .5);
  const doy = R.day % 360; if (R.T < 0) c = mix(c, [226, 230, 232], .55 + .3 * (cl.tundra || 0)); else if (doy > 240 && doy < 300) c = mix(c, [176, 146, 82], .18);
  return c;
}
// ------------------------------------------------------------- water: sea, lakes, rivers, brooks and springs
// Rain falls hardest on the eastern heights; what the soil cannot hold runs downhill. Where enough of it gathers
// a spring wells up and a brook begins; brooks join into rivers, rivers rest in lakes and end in the sea.
const BROOK_ACC = CFG.BROOK_ACC; // upstream tiles a brook needs (drawn only: brooks can be walked through)
// a bog: little pools of dark water with sky in them, ringed by sedge tussocks
function marshPools(g, i, x, y, cx, cy, z) {
  const n = 3 + (hash2(x, y, 801) * 3 | 0), ice = frozen();
  for (let k = 0; k < n; k++) { const [px, py] = tp(cx, cy, z, .15 + .7 * hash2(x, y, 810 + k), .15 + .7 * hash2(y, x, 820 + k)), rx = z * (.12 + .14 * hash2(x, k, 830)), ry = rx * .5;
    g.fillStyle = ice ? 'rgba(214,230,238,.85)' : 'rgba(52,84,92,.75)'; g.beginPath(); g.ellipse(px, py, rx, ry, 0, 0, 7); g.fill();
    g.fillStyle = ice ? 'rgba(255,255,255,.5)' : 'rgba(150,190,200,.45)'; g.beginPath(); g.ellipse(px - rx * .2, py - ry * .25, rx * .55, ry * .35, 0, 0, 7); g.fill();
    if (z > 22) { g.strokeStyle = '#5d7a3e'; g.lineWidth = Math.max(1, z * .015); for (let q = 0; q < 4; q++) { const a = q / 4 * 6.28 + hash2(k, q, 840), bx = px + Math.cos(a) * rx, by = py + Math.sin(a) * ry; g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + (q - 1.5) * z * .02, by - z * .1); g.stroke(); } } }
}
function isBrook(i) { return R.type[i] === 0 && R.acc[i] >= BROOK_ACC && !(R.lake && R.lake[i]); }
function isLake(i) { return !!(R.lake && R.lake[i]); }
function waterDist(key, isW) { // steps from the shore for every tile of one kind of water
  if (R[key] && R[key + 'Seed'] === R.seed) return R[key];
  const S = R.S, D = new Uint8Array(R.N).fill(255), q = [];
  for (let i = 0; i < R.N; i++) if (isW(i)) { for (const j of nbrs8(R, i)) if (!isW(j)) { D[i] = 1; q.push(i); break; } }
  for (let h = 0; h < q.length; h++) { const i = q[h]; for (const j of nbrs8(R, i)) if (isW(j) && D[j] > D[i] + 1) { D[j] = D[i] + 1; q.push(j); } }
  R[key] = D; R[key + 'Seed'] = R.seed; return D;
}
const frozen = () => R.T < -3;
function waterCol(d) { const c = mix([96, 172, 178], [36, 98, 140], clamp((d - 1) / 3, 0, 1)); return frozen() ? mix(c, [214, 230, 238], .7) : c; }
function lakeDepth(i) { return waterDist('_lakeD', isLake)[i]; }
function seaCol(i, x, y) { // shallow and pale by the shore, deep blue further out; depth is smoothed so it shades softly
  if (!R._seaS || R._seaSSeed !== R.seed) { const D = waterDist('_seaD', j => R.type[j] === 1), S = R.S, out = new Float32Array(R.N);
    for (let k = 0; k < R.N; k++) { if (R.type[k] !== 1) continue; const kx = k % S, ky = (k / S) | 0; let t = 0, n = 0;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const nx = kx + dx, ny = ky + dy; if (nx < 0 || ny < 0 || nx >= S || ny >= S) continue; const j = ny * S + nx; t += R.type[j] === 1 ? Math.min(D[j], 12) : 0; n++; }
      out[k] = t / n; }
    R._seaS = out; R._seaSSeed = R.seed; }
  return mix(mix([104, 182, 184], [28, 74, 120], clamp((R._seaS[i] - .6) / 7, 0, 1)), [24, 64, 104], hash2(x, y, 77) * .05); }
function waterTileDeco(g, i, x, y, P, z) { // foam where the water meets the shore, glints on open water
  const S = R.S, sea = R.type[i] === 1, wet = j => sea ? R.type[j] === 1 : isLake(j) || R.type[j] === 1;
  if (z > 6) { g.lineCap = 'round';
    for (const [dx, dy, a, b] of [[0, -1, 0, 1], [1, 0, 1, 2], [0, 1, 2, 3], [-1, 0, 3, 0]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= S || ny >= S) continue; const j = ny * S + nx; if (wet(j)) continue;
      const mx = (P[a][0] + P[b][0]) / 2, my = (P[a][1] + P[b][1]) / 2, cx = (P[0][0] + P[2][0]) / 2, cy = (P[0][1] + P[2][1]) / 2, k = .14;
      g.strokeStyle = sea ? 'rgba(240,250,250,.55)' : 'rgba(225,240,235,.4)'; g.lineWidth = Math.max(1, z * .06);
      g.beginPath(); g.moveTo(P[a][0] + (cx - mx) * k, P[a][1] + (cy - my) * k); g.lineTo(P[b][0] + (cx - mx) * k, P[b][1] + (cy - my) * k); g.stroke();
      if (sea) { g.strokeStyle = 'rgba(220,240,245,.25)'; g.lineWidth = Math.max(1, z * .035); g.beginPath(); g.moveTo(P[a][0] + (cx - mx) * .4, P[a][1] + (cy - my) * .4); g.lineTo(P[b][0] + (cx - mx) * .4, P[b][1] + (cy - my) * .4); g.stroke(); } } }
  if (z > 10 && !frozen() && hash2(x, y, 4) > (sea ? .7 : .8)) { const [cx, cy] = iso(x + .25 + hash2(x, y, 5) * .5, y + .25 + hash2(y, x, 6) * .5, i), L = z * (.15 + hash2(x, y, 7) * .2);
    g.strokeStyle = 'rgba(230,245,255,.35)'; g.lineWidth = Math.max(1, z * .03); g.beginPath(); g.moveTo(cx - L, cy); g.quadraticCurveTo(cx, cy - z * .06, cx + L, cy); g.stroke(); }
}
// Each brook or river is drawn as one smooth line from its spring (or the point where it joins a bigger one)
// down to the confluence, lake, sea or edge; it widens with the land it drains and swells or shrinks with the flow.
function waterChains() {
  if (R._chains && R._chainsSeed === R.seed) return R._chains;
  const S = R.S, N = R.N, node = i => R.type[i] === 2 || isBrook(i), mainUp = new Int32Array(N).fill(-1);
  for (let i = 0; i < N; i++) { if (!node(i)) continue; const d = R.down[i]; if (d < 0 || !node(d) || isLake(d)) continue; const m = mainUp[d]; if (m < 0 || R.acc[i] > R.acc[m]) mainUp[d] = i; }
  const chains = [];
  for (let i = 0; i < N; i++) {
    if (!node(i) || isLake(i)) continue; const m = mainUp[i]; if (m >= 0 && !isLake(m)) continue; // continues a bigger line
    const tiles = m >= 0 ? [m, i] : [i]; let cur = i, end = 'join';
    for (let n = 0; n < 400; n++) { const d = R.down[cur]; if (d === -1) { end = 'edge'; break; } if (d < 0 || R.type[d] === 1) { end = 'sea'; tiles.push(d); break; } tiles.push(d); if (isLake(d)) { end = 'lake'; break; } if (mainUp[d] !== cur) break; cur = d; }
    let spring = m < 0; if (spring) for (const j of nbrs8(R, i)) if (R.down[j] === i && node(j)) spring = false;
    chains.push({ tiles, end, spring, fromLake: m >= 0 });
  }
  chains.sort((a, b) => R.acc[a.tiles[a.tiles.length - 2] ?? a.tiles[0]] - R.acc[b.tiles[b.tiles.length - 2] ?? b.tiles[0]]);
  R._chains = chains; R._chainsSeed = R.seed; return chains;
}
function waterWidth(i, z, usual) {
  const a = R.acc[i];
  const wob = .85 + .3 * fbm(i % R.S / 3, ((i / R.S) | 0) / 3, 977, 2) * 1.2; // pools and narrows along the course
  if (R.type[i] !== 2) return z * (.06 + .06 * clamp((a - BROOK_ACC) / 200, 0, 1)) * wob;
  if (!R._swRef) { const v = []; for (let j = 0; j < R.N; j++) if (R.type[j] === 2 && !isLake(j)) v.push(R.sw[j] / R.acc[j]); v.sort((p, q) => p - q); R._swRef = v[v.length >> 1] || 1; }
  const flow = usual || clamp(Math.pow(Math.max(R.sw[i] / a, 1e-6) / R._swRef, .3), .6, 1.35); // seasons and droughts
  return z * clamp(.16 + .22 * Math.log2(a / CFG.WIDTH_ACC + 1), .16, 1.3) * flow * wob; // a stream to a broad river, in step with trees and people
}
function waterStory(i) { // where this water comes from, told plainly
  if (overWall(i) && R.acc[i] >= BROOK_ACC) return 'Here the water falls over a wall of rock.';
  let j = i, far = i; for (let n = 0; n < 300; n++) { let best = -1; for (const k of nbrs8(R, j)) if (R.down[k] === j && (best < 0 || R.acc[k] > R.acc[best])) best = k; if (best < 0 || R.acc[best] < BROOK_ACC) break; j = far = best; }
  let o = i; for (let n = 0; n < 400 && isLake(o) && R.down[o] >= 0 && isLake(R.down[o]); n++) o = R.down[o]; // a lake drains all the land around it
  const up = Math.round(R.acc[o]), d = Math.round(dist(R, i, far)), hi = R.elev[far] - R.elev[i];
  const fromSnow = R.elev[far] > 1.1 ? 'snow and rain on the mountains' : 'rain on the hills';
  if (isLake(i)) return `A hollow in the land where the water gathers and lies still before it runs on. It is fed by ${fromSnow}, from ${up} tiles of land around and above it.`;
  if (far === i) return `Here water that fell as ${fromSnow} and sank into the ground comes back out of the earth. From here it runs downhill, joining others until it reaches a lake or the sea.`;
  return `This water fell as ${fromSnow} on ${up} tiles of land upstream. Its farthest spring rises ${d} tiles away${hi > .05 ? `, ${fmt(hi * 400)} m higher up` : ''}. ${R.type[i] === 2 ? 'It runs fuller after rain and in spring, thinner in dry summers.' : 'A brook this small can be stepped across.'}`;
}
// someone behind trees shows as a dotted outline, so you never lose sight of your people
const HID = {};
function drawHiddenOutlines(g, scene, t) {
  const z = cam.z, dpr = 1;
  if (!HID.dots) { const c = document.createElement('canvas'); c.width = c.height = 4; const q = c.getContext('2d'); q.fillStyle = '#fff'; q.fillRect(0, 0, 2, 2); q.fillRect(2, 2, 2, 2); HID.dots = c; HID.a = document.createElement('canvas'); HID.b = document.createElement('canvas'); }
  const trees = scene.filter(e => e.B && !e.low && e.y1 - e.y0 > z * .75); for (const p of (R.band && R.band.people) || []) { if (!p.v || p.v.inn || p.v.st === 'sleep') continue; const v = p.v, s = z * .135, px = (v.x - v.y) * z - cam.x, py = (v.x + v.y) * z * .5 - hAt(v.x, v.y) - cam.y;
    const bw = Math.ceil(s * 5), bh = Math.ceil(s * 5.5), bx = Math.floor(px - bw / 2), by = Math.floor(py - s * 4.2); if (bx > g.canvas.width || by > g.canvas.height || bx + bw < 0 || by + bh < 0) continue;
    const fr = trees.filter(e => e.d > v.x + v.y && e.x0 < bx + bw * .7 && e.x1 > bx + bw * .3 && e.y0 < by + bh * .8 && e.y1 > by + bh * .3); if (!fr.length) continue; // the trees before them
    const A = HID.a, B = HID.b; A.width = B.width = bw; A.height = B.height = bh; const a = A.getContext('2d', { willReadFrequently: true }), b2 = B.getContext('2d', { willReadFrequently: true });
    a.translate(-bx, -by); drawPerson(a, p, t); a.setTransform(1, 0, 0, 1, 0, 0);
    const o = Math.max(1, z / 70); for (const [dx, dy] of [[-o, 0], [o, 0], [0, -o], [0, o], [-o, -o], [o, o], [-o, o], [o, -o]]) b2.drawImage(A, dx, dy); // a ring around the figure
    b2.globalCompositeOperation = 'source-in'; b2.fillStyle = p.id === ui.vsel ? '#f2a43a' : 'rgba(255,246,224,.95)'; b2.fillRect(0, 0, bw, bh);
    b2.globalCompositeOperation = 'destination-out'; b2.drawImage(A, 0, 0);
    b2.globalCompositeOperation = 'destination-in'; b2.fillStyle = b2.createPattern(HID.dots, 'repeat'); b2.fillRect(0, 0, bw, bh);
    // keep the outline only where trees in front actually cover the person
    const C = HID.c || (HID.c = document.createElement('canvas')); C.width = bw; C.height = bh; const c = C.getContext('2d', { willReadFrequently: true }); c.translate(-bx, -by);
    cam.noShade = true; for (const e of fr) e.f(c); cam.noShade = false;
    b2.drawImage(C, 0, 0); b2.globalCompositeOperation = 'source-over';
    let any = false; const px2 = b2.getImageData(0, 0, bw, bh).data; for (let k = 3; k < px2.length; k += 16) if (px2[k] > 40) { any = true; break; } if (!any) continue;
    g.drawImage(B, bx, by); }
}
// the current, drawn every frame over the cached map: light streaks that slide downstream, faster in big rivers.
// They are left out where trees in front would hide the water, since the trees are part of the cached picture.
function drawFlow(g, W, H, t) {
  if (ui.cache && ui.cache.soft) return drawWaves(g, W, H, performance.now()) || drawGlints(g, W, H, t);
  const z = cam.z; if (z < 10 || frozen()) return; const S = R.S, chains = waterChains();
  const pt = i => { const x = i % S, y = (i / S) | 0, j = isLake(i) ? 0 : .34; return iso(x + .5 + (hash2(x, y, 91) - .5) * j, y + .5 + (hash2(x, y, 92) - .5) * j, i); };
  const hidden = i => { const x = i % S, y = (i / S) | 0; for (const [dx, dy] of [[1, 0], [0, 1], [1, 1]]) { const j = (y + dy) * S + x + dx; if (x + dx < S && y + dy < S && R.type[j] === 0 && R.bioC[j] > 9) return true; } return false; };
  g.save(); g.lineCap = 'round';
  for (const c of chains) {
    const T = c.tiles; if (T.length < 2) continue; const P = T.map(pt);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } if (x1 < -z || x0 > W + z || y1 < -z || y0 > H + z) continue;
    const big = R.type[T[0]] === 2 || R.type[T[1]] === 2, lanes = big ? 3 : 1;
    for (let k = 0; k < T.length - 1; k++) {
      const i = T[k], d = T[k + 1]; if (R.type[d] === 1 || isLake(i) || isLake(d) || hidden(i)) continue;
      const a = P[k], b = P[k + 1], w = (R.type[i] === 1 ? 0 : waterWidth(i, z)), dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
      const sp = z * (big ? .5 + .25 * Math.log2(R.acc[i] / CFG.WIDTH_ACC + 1) : .4), ph = (t * sp + k * len) % (z * .7);
      for (let l = 0; l < lanes; l++) { const off = lanes === 1 ? 0 : (l - 1) * w * .28, ox = nx * off, oy = ny * off * .5;
        g.strokeStyle = `rgba(236,248,255,${big ? .42 : .35})`; g.lineWidth = Math.max(1, z * (big ? .022 : .014));
        g.setLineDash([z * (.1 + .05 * l), z * .6]); g.lineDashOffset = -ph - l * z * .23;
        g.beginPath(); g.moveTo(a[0] + ox, a[1] + oy); g.lineTo(b[0] + ox, b[1] + oy); g.stroke(); } }
  }
  g.setLineDash([]); g.restore();
}
function drawWaters(g, r, z, soft) { // soft: ground.js has painted the water already, only the springs are left to draw
  const S = R.S, chains = waterChains(), ice = frozen();
  const pt = (i, jit) => { const x = i % S, y = (i / S) | 0, j = jit && !isLake(i) ? .34 : 0; return iso(x + .5 + (hash2(x, y, 91) - .5) * j, y + .5 + (hash2(x, y, 92) - .5) * j, i); };
  const lines = [];
  for (const c of chains) {
    const T = c.tiles, P = T.map((i, k) => pt(i, true)), W = T.map(i => R.type[i] === 1 || isLake(i) ? 0 : waterWidth(i, z));
    let mouth = null;
    if (c.end === 'sea') { const sI = T[T.length - 1], a = P[P.length - 2], b = iso(sI % S + .5, ((sI / S) | 0) + .5, -1); // the sea point at sea level
      P.pop(); W.pop(); mouth = { a, b, w: W[W.length - 1], sea: seaCol(sI, sI % S, (sI / S) | 0) }; }
    if (c.end === 'edge') { const a = P[P.length - 2] || P[0], b = P[P.length - 1]; P.push([b[0] + (b[0] - a[0]), b[1] + (b[1] - a[1])]); W.push(W[W.length - 1]); }
    if (c.end === 'lake') W[W.length - 1] = W[W.length - 2];
    if (c.fromLake) W[0] = W[1];
    if (c.end === 'join' && T.length > 1) W[W.length - 1] = W[W.length - 2]; // the bigger line covers the join
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    if (x1 < -z * 2 || x0 > r.width + z * 2 || y1 < -z * 2 || y0 > r.height + z * 2 || P.length < (mouth ? 1 : 2)) continue;
    lines.push({ c, P, W, mouth, river: T.some(t => R.type[t] === 2 && !isLake(t)) });
  }
  const seg = (P, k) => { const p0 = P[Math.max(0, k - 1)], p1 = P[k], p2 = P[k + 1], p3 = P[Math.min(P.length - 1, k + 2)];
    return [p1, [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6], p2]; };
  const stroke = (L, col, wf, dy = 0) => { g.strokeStyle = col; for (let k = 0; k < L.P.length - 1; k++) { const w = wf((L.W[k] + L.W[k + 1]) / 2); if (w <= .3) continue; const [a, b, c2, d] = seg(L.P, k); g.lineWidth = w; g.beginPath(); g.moveTo(a[0], a[1] + dy); g.bezierCurveTo(b[0], b[1] + dy, c2[0], c2[1] + dy, d[0], d[1] + dy); g.stroke(); } };
  const strokeOne = (L, col, wf, dy = 0) => { if (L.P.length < 2) return; const wm = L.W.reduce((a, b) => a + b, 0) / L.W.length, w = wf(wm); if (w <= .3) return; g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(L.P[0][0], L.P[0][1] + dy);
    for (let k = 0; k < L.P.length - 1; k++) { const [, b, c2, d] = seg(L.P, k); g.bezierCurveTo(b[0], b[1] + dy, c2[0], c2[1] + dy, d[0], d[1] + dy); } g.stroke(); };
  g.lineCap = 'round'; g.lineJoin = 'round';
  if (!soft) {
  // lakes: soft rounded shapes laid over the hollow, a pale shore, darker where deep
  const lk = []; for (let i = 0; i < R.N; i++) if (isLake(i)) { const [x, y] = pt(i, false); if (x > -z * 3 && x < r.width + z * 3 && y > -z * 3 && y < r.height + z * 3) lk.push([i, x + (hash2(i, 1, 93) - .5) * z * .3, y + (hash2(i, 2, 93) - .5) * z * .15, lakeDepth(i)]); }
  const blob = (col, rf, only) => { g.fillStyle = col; g.beginPath(); for (const [i, x, y, d] of lk) { if (only && d < only) continue; const rr = z * rf * (.9 + hash2(i, 3, 93) * .25); g.moveTo(x + rr, y); g.ellipse(x, y, rr, rr * .5, 0, 0, 7); } g.fill(); };
  if (lk.length) { blob('rgba(150,150,96,.45)', 1.5); blob('rgba(222,210,160,.9)', 1.36); }
  const lakeWater = () => { if (!lk.length) return; blob(ice ? '#c8dbe4' : 'rgb(98,168,176)', 1.24); blob(ice ? '#d6e6ee' : 'rgb(84,154,172)', 1.3, 2); blob(ice ? '#e2eef3' : 'rgb(70,140,164)', 1.3, 3);
    if (z > 10 && !ice) { g.strokeStyle = 'rgba(230,245,255,.4)'; g.lineWidth = Math.max(1, z * .03); for (const [i, x, y, d] of lk) if (d >= 3 && hash2(i, 4, 93) > .8) { const L = z * .25; g.beginPath(); g.moveTo(x - L, y); g.quadraticCurveTo(x, y - z * .06, x + L, y); g.stroke(); } } }
  // river mouths: silt on the shore, then the river opens out and its water fades into the sea
  const mouths = lines.filter(L => L.mouth && L.river);
  for (const L of mouths) { const { a, b, w } = L.mouth, x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, R0 = w * 2 + z * .35;
    const gr = g.createRadialGradient(x, y, 0, x, y, R0); gr.addColorStop(0, 'rgba(206,196,150,.7)'); gr.addColorStop(1, 'rgba(206,196,150,0)');
    g.fillStyle = gr; g.save(); g.translate(x, y); g.scale(1, .5); g.translate(-x, -y); g.beginPath(); g.arc(x, y, R0, 0, 7); g.fill(); g.restore(); }
  const estuary = (L, col0) => { const { a, b, w } = L.mouth, dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len, e = [a[0] + dx * 1.4, a[1] + dy * 1.4], w1 = w * 2.8 + z * .5;
    const gr = g.createLinearGradient(a[0], a[1], e[0], e[1]); gr.addColorStop(0, col0); gr.addColorStop(.6, col0.replace(/rgb\((.*)\)/, 'rgba($1,.85)')); gr.addColorStop(1, col0.replace(/rgb\((.*)\)/, 'rgba($1,0)'));
    g.fillStyle = gr; g.beginPath(); g.moveTo(a[0] + nx * w / 2, a[1] + ny * w / 2); g.quadraticCurveTo(a[0] + dx * .55 + nx * w * .7, a[1] + dy * .55 + ny * w * .7, e[0] + nx * w1 / 2, e[1] + ny * w1 / 4);
    g.lineTo(e[0] - nx * w1 / 2, e[1] - ny * w1 / 4); g.quadraticCurveTo(a[0] + dx * .55 - nx * w * .7, a[1] + dy * .55 - ny * w * .7, a[0] - nx * w / 2, a[1] - ny * w / 2); g.closePath(); g.fill(); };
  // banks: damp earth and reeds fading into the meadow, then wet sand and pebbles at the water's edge
  for (const L of lines) strokeOne(L, 'rgba(88,98,56,.22)', w => w + z * (L.river ? .42 : .16));
  for (const L of lines) stroke(L, 'rgba(120,112,74,.4)', w => w + z * (L.river ? .2 : .07));
  for (const L of lines) stroke(L, ice ? '#b8ccd6' : 'rgb(176,164,122)', w => w + Math.max(1.5, z * (L.river ? .07 : .03)));

  // the water: shallow and greenish at the edges, deeper and darker towards the middle of the current
  for (const L of lines) stroke(L, ice ? '#d8e8ef' : L.river ? '#6aaab4' : '#6aaeb8', w => w);
  if (!ice) { for (const L of lines) stroke(L, L.river ? '#5898b2' : '#5ca0b6', w => w * .7);
    for (const L of lines) if (L.river) stroke(L, '#4a88aa', w => w > z * .22 ? w * .4 : 0);
    for (const L of lines) if (z > 8) strokeOne(L, 'rgba(214,236,246,.32)', w => w * .14, -z * .02); } // the sky in the water
  // the mouth: the river runs on into the sea and fades into the sea's own colour, no rim at the shore
  for (const L of mouths) { const { a, b, w, sea } = L.mouth, sc = ice ? [216, 232, 239] : sea, ext = [b[0] + (b[0] - a[0]) * .3, b[1] + (b[1] - a[1]) * .3];
    const gr = g.createLinearGradient(a[0], a[1], ext[0], ext[1]); gr.addColorStop(0, ice ? '#d8e8ef' : 'rgb(106,170,180)'); gr.addColorStop(1, `rgb(${sc.map(v => v | 0).join(',')})`);
    g.strokeStyle = gr; g.lineCap = 'butt'; for (const [wf, al] of [[2.6, .35], [1.8, .6], [1.1, 1]]) { g.globalAlpha = al; g.lineWidth = w * wf; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(ext[0], ext[1]); g.stroke(); } g.globalAlpha = 1; g.lineCap = 'round';
    const R0 = w * 1.6 + z * .45, rg = g.createRadialGradient(ext[0], ext[1], 0, ext[0], ext[1], R0), c0 = sc.map(v => v | 0).join(','); rg.addColorStop(0, `rgba(${c0},1)`); rg.addColorStop(.55, `rgba(${c0},.7)`); rg.addColorStop(1, `rgba(${c0},0)`);
    g.fillStyle = rg; g.save(); g.translate(ext[0], ext[1]); g.scale(1, .55); g.translate(-ext[0], -ext[1]); g.beginPath(); g.arc(ext[0], ext[1], R0, 0, 7); g.fill(); g.restore(); }
  // ripples where the current runs
  if (z > 14 && !ice) { g.lineWidth = Math.max(1, z * .025); g.strokeStyle = 'rgba(235,248,255,.6)';
    for (const L of lines) if (L.river) for (let k = 0; k < L.P.length - 1; k++) { const i = L.c.tiles[k]; if (hash2(i, 5, 3) < .55) continue; const [a, b] = [L.P[k], L.P[k + 1]], t = .3 + hash2(i, 6, 3) * .4, mx = a[0] + (b[0] - a[0]) * t, my = a[1] + (b[1] - a[1]) * t, dx = (b[0] - a[0]) * .12, dy = (b[1] - a[1]) * .12, o = (hash2(i, 7, 3) - .5) * L.W[k] * .5;
      g.beginPath(); g.moveTo(mx - dx + o * .5, my - dy + o); g.lineTo(mx + dx + o * .5, my + dy + o); g.stroke(); } }
  lakeWater(); // rivers run in under the lake's surface and vanish into it
  }
  // springs: where the hillside gives up its water, a small pool among stones
  if (z > 7) for (const L of lines) { if (!L.c.spring || behindWall(L.c.tiles[0])) continue; const [x, y] = L.P[0], s = z * .17;
    g.fillStyle = ice ? '#cfe0e8' : '#2f6a8a'; g.beginPath(); g.ellipse(x, y, s * 1.3, s * .7, 0, 0, 7); g.fill();
    g.fillStyle = ice ? '#eef6f9' : '#6fb6d8'; g.beginPath(); g.ellipse(x - s * .2, y - s * .15, s * .7, s * .3, 0, 0, 7); g.fill();
    const i = L.c.tiles[0]; for (let k = 0; k < 4; k++) { const a = k * 1.7 + hash2(i, k, 8) * .8, sx = x + Math.cos(a) * s * 1.5, sy = y + Math.sin(a) * s * .8, rr = s * (.28 + hash2(i, k, 9) * .2);
      g.fillStyle = '#6d685c'; g.beginPath(); g.ellipse(sx, sy + rr * .2, rr, rr * .7, 0, 0, 7); g.fill(); g.fillStyle = '#a9a293'; g.beginPath(); g.ellipse(sx - rr * .15, sy, rr * .75, rr * .5, 0, 0, 7); g.fill(); } }
}
// The landscape (ground, rivers, trees, rocks) is drawn once into a cache canvas twice the size of the view,
// then only moved or scaled while you pan and zoom. It is redrawn when the view leaves it, when zooming stops,
// or every couple of game days. Animals, people, fire and fog are drawn on top every frame.
// a ford: the stream spreads over a gravel bar, white riffles run downstream of the stepping stones
function drawFord(g, cx, cy, ux, uy, px0, py0, w, z, x, y) {
  w = w / Math.hypot(px0, py0); const n = Math.max(3, Math.round(w * Math.hypot(px0, py0) / (z * .11)) + 1), half = (n - 1) / 2, ice = frozen();
  const gr = g.createRadialGradient(cx, cy, 0, cx, cy, w * .9 + z * .1); gr.addColorStop(0, 'rgba(206,196,156,.55)'); gr.addColorStop(1, 'rgba(206,196,156,0)');
  g.save(); g.translate(cx, cy); g.scale(1, .6); g.translate(-cx, -cy); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, w * .9 + z * .1, 0, 7); g.fill(); g.restore(); // the shallow gravel shows through
  for (let k = 0; k < n; k++) { const t = (k - half) / Math.max(1, half), j1 = (k % 2 ? 1 : -1) * z * (.05 + hash2(x, k, 31) * .05), sx = cx + px0 * (w * .78) * t + ux * j1, sy = cy + py0 * (w * .78) * t + uy * j1, r = z * (.035 + hash2(y, k, 32) * .02);
    if (!ice) { g.strokeStyle = 'rgba(240,250,255,.7)'; g.lineWidth = Math.max(1, z * .012); g.beginPath(); g.moveTo(sx + px0 * r * 1.1, sy + py0 * r * 1.1); g.quadraticCurveTo(sx + ux * r * 1.6, sy + uy * r * 1.6, sx - px0 * r * 1.1, sy - py0 * r * 1.1); g.stroke(); // water parting around the stone
      g.strokeStyle = 'rgba(240,250,255,.4)'; g.beginPath(); g.moveTo(sx + ux * r * 1.6 + px0 * r * .6, sy + uy * r * 1.6 + py0 * r * .6); g.lineTo(sx + ux * r * 3.2, sy + uy * r * 3.2); g.stroke(); }
    g.fillStyle = 'rgba(30,50,55,.35)'; g.beginPath(); g.ellipse(sx + z * .01, sy + r * .35, r * 1.25, r * .65, 0, 0, 7); g.fill();
    g.fillStyle = '#6a665a'; g.beginPath(); g.ellipse(sx, sy, r * 1.2, r * .6, hash2(x, y, k) - .5, 0, 7); g.fill(); // wet, dark sides
    g.fillStyle = '#b3ac9a'; g.beginPath(); g.ellipse(sx - r * .15, sy - r * .15, r * .85, r * .35, hash2(x, y, k) - .5, 0, 7); g.fill(); // dry top, worn by feet
    if (hash2(k, x + y, 33) > .6) { g.fillStyle = 'rgba(96,130,60,.7)'; g.beginPath(); g.ellipse(sx + r * .35, sy - r * .05, r * .3, r * .16, 0, 0, 7); g.fill(); } } // moss
}
// a crossing the band built: two trunks laid from bank to bank, lashed together, with stakes holding the ends
function drawCrossing(g, cx, cy, px0, py0, ux, uy, w, z, x, y) {
  const pl = Math.hypot(px0, py0), ul = Math.hypot(ux, uy), ax = px0 / pl, ay = py0 / pl, sx = ux / ul, sy = uy / ul, L = w * .62 + z * .26; // ax,ay: along the logs (across the water); sx,sy: along the flow
  for (const o of [-1, 1]) { const ox = sx * z * .075 * o, oy = sy * z * .075 * o, x1 = cx - ax * L + ox, y1 = cy - ay * L + oy, x2 = cx + ax * L + ox, y2 = cy + ay * L + oy, r = z * .062;
    g.strokeStyle = 'rgba(20,30,30,.3)'; g.lineWidth = r * 2.2; g.lineCap = 'butt'; g.beginPath(); g.moveTo(x1 + z * .02, y1 + z * .04); g.lineTo(x2 + z * .02, y2 + z * .04); g.stroke(); // shadow on the water
    g.strokeStyle = '#4a3420'; g.lineWidth = r * 2; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
    g.strokeStyle = '#7a5a38'; g.lineWidth = r * 1.3; g.beginPath(); g.moveTo(x1, y1 - r * .3); g.lineTo(x2, y2 - r * .3); g.stroke();
    g.strokeStyle = 'rgba(40,26,14,.55)'; g.lineWidth = Math.max(.6, z * .006); for (let k = 1; k < 7; k++) { const t = k / 7, bx = x1 + (x2 - x1) * t, by = y1 + (y2 - y1) * t; g.beginPath(); g.moveTo(bx - ax * z * .03, by - ay * z * .03 - r * .5); g.lineTo(bx + ax * z * .03, by + ay * z * .03 - r * .2); g.stroke(); } // bark furrows
    for (const [ex, ey] of [[x1, y1], [x2, y2]]) { g.fillStyle = '#c9a77a'; g.beginPath(); g.ellipse(ex, ey - r * .1, r * .55, r * .85, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(120,85,50,.7)'; g.lineWidth = Math.max(.5, z * .005); g.beginPath(); g.ellipse(ex, ey - r * .1, r * .3, r * .5, 0, 0, 7); g.stroke(); } } // cut ends with rings
  g.strokeStyle = '#b89a62'; g.lineWidth = Math.max(1, z * .014); g.lineCap = 'round';
  for (const t of [-.8, .8]) { const bx = cx + ax * L * t, by = cy + ay * L * t; g.beginPath(); g.moveTo(bx - sx * z * .1, by - sy * z * .1 - z * .03); g.lineTo(bx + sx * z * .1, by + sy * z * .1 - z * .03); g.stroke(); // lashing
    for (const o of [-1, 1]) { const qx = bx + sx * z * .12 * o + ax * z * .06 * Math.sign(t), qy = by + sy * z * .12 * o + ay * z * .06 * Math.sign(t); g.strokeStyle = '#5a4028'; g.lineWidth = Math.max(1, z * .02); g.beginPath(); g.moveTo(qx, qy + z * .02); g.lineTo(qx, qy - z * .09); g.stroke(); g.strokeStyle = '#b89a62'; g.lineWidth = Math.max(1, z * .014); } } // stakes
}
function drawStatic(g, r, t, m) { // m: the mask of what stands before moving water (ground.js)
  const z = cam.z, S = R.S;
  g.fillStyle = '#0c1410'; g.fillRect(0, 0, r.width, r.height);
  const vis = [];
  // ground colour per tile corner, so neighbouring tiles blend instead of making a chessboard
  const VC = new Array((S + 1) * (S + 1)); const TC = new Array(R.N); const SV = new Array((S + 1) * (S + 1));
  const vcol = (vx, vy) => { const k = vy * (S + 1) + vx; if (VC[k]) return VC[k]; let c = [0, 0, 0], n = 0; for (const [dx, dy] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) { const xx = vx + dx, yy = vy + dy; if (xx < 0 || yy < 0 || xx >= S || yy >= S) continue; const j = yy * S + xx; if (R.type[j] === 1) continue; const cc = TC[j] || (TC[j] = groundCol(j)); c[0] += cc[0]; c[1] += cc[1]; c[2] += cc[2]; n++; } return VC[k] = n ? [c[0] / n, c[1] / n, c[2] / n] : [214, 198, 146]; };
  const soft = ui.overlay === 'none' && drawGround(g, r); cam.soft = soft; // ground.js; the coloured maps keep their tiles
  // pass 1: ground and sea, back to front
  for (let s = 0; s <= 2 * S - 2; s++) {
    const xa = Math.max(0, s - S + 1), xb = Math.min(S - 1, s);
    for (let x = xa; x <= xb; x++) {
      const y = s - x, i = y * S + x;
      const p0 = vpt(x, y), p1 = vpt(x + 1, y), p2 = vpt(x + 1, y + 1), p3 = vpt(x, y + 1);
      if (p1[0] < -z || p3[0] > r.width + z || p2[1] < -z * 2 || p0[1] > r.height + z * 2) continue;
      vis.push(i);
      let fill;
      if (soft) { }
      else if (R.type[i] === 1) { // the sea blends from corner to corner like the land, so its depth shades softly with no tile edges
        const sc = (vx, vy) => { const k = vy * (S + 1) + vx; if (SV[k]) return SV[k]; let c = [0, 0, 0], n = 0; for (const [dx, dy] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) { const xx = vx + dx, yy = vy + dy; if (xx < 0 || yy < 0 || xx >= S || yy >= S) continue; const j = yy * S + xx, cc = R.type[j] === 1 ? seaCol(j, xx, yy) : [104, 182, 184]; c[0] += cc[0]; c[1] += cc[1]; c[2] += cc[2]; n++; } return SV[k] = [c[0] / n, c[1] / n, c[2] / n]; };
        const cL = sc(x, y + 1), cR = sc(x + 1, y), cT = sc(x, y), cB = sc(x + 1, y + 1), gr = g.createLinearGradient(p3[0], (p0[1] + p2[1]) / 2, p1[0], (p0[1] + p2[1]) / 2);
        gr.addColorStop(0, shadeRGB(mix(cL, mix(cT, cB, .5), .3), 1)); gr.addColorStop(1, shadeRGB(mix(cR, mix(cT, cB, .5), .3), 1)); fill = gr; }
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
      if (!soft) { g.fillStyle = fill; g.strokeStyle = fill; g.lineWidth = 1;
        g.beginPath(); g.moveTo(p0[0], p0[1]); g.lineTo(p1[0], p1[1]); g.lineTo(p2[0], p2[1]); g.lineTo(p3[0], p3[1]); g.closePath(); g.fill(); g.stroke(); }
      if (z > 14 && R.type[i] !== 1 && !behindWall(i)) { // ground texture: tufts and soil flecks
        const [cx, cy] = iso(x + .5, y + .5, i); for (const G of soft && m && byWater(i) ? [g, m] : [g]) { const g = G;
        if (soft) riverStones(g, i, x, y, cx, cy, z);
        else for (let k = 0; k < 5; k++) { const [px, py] = tp(cx, cy, z, hash2(x, y, k + 60), hash2(y, x, k + 61)); g.fillStyle = k % 2 ? 'rgba(0,0,0,.08)' : 'rgba(255,255,220,.07)'; g.fillRect(px, py, z * .12, z * .05); }
        if (!soft && bogHere(i)) marshPools(g, i, x, y, cx, cy, z); // open water between tussocks
        forestFloor(g, i, x, y, cx, cy, z); // litter, moss, ferns and fallen trunks under the trees
        if (R.srcs) srcGround(g, i, x, y, cx, cy, z); // earth, crust and stones of a resource spot, part of the ground
        if (z >= 60) closeGround(g, i, x, y, cx, cy, z); // the camp close-up: grass blades, pebbles, flowers, soil
        }
      }
      if (R.type[i] === 1 && !soft) waterTileDeco(g, i, x, y, [p0, p1, p2, p3], z);
    }
  }
  fbGround(g, vis, z); // what fire left (burnui.js)
  if (typeof campGround === 'function') campGround(g, z); // the trampled clearing round the camp, the path to water, old camps
  // pass 2: brooks, rivers and lakes (see drawWaters)
  const C = j => iso(j % S + .5, ((j / S) | 0) + .5, j);
  drawWaters(g, r, z, soft); if (soft && m) drawWaters(m, r, z, true);
  // fords and crossings: stepping stones where a stream is shallow, logs where the band built a crossing
  if (z > 12 && typeof isFord === 'function') for (const i of vis) { if (R.type[i] !== 2 || behindWall(i)) continue; const x = i % S, y = (i / S) | 0, rp = soft && riverAt(i), [cx, cy] = rp ? iso(rp.x, rp.y, i) : C(i), d = R.down[i], [dx2, dy2] = d >= 0 ? C(d) : [cx - z, cy - z * .5];
    let up = -1; for (const j of nbrs8(R, i)) if (R.down[j] === i && (up < 0 || R.acc[j] > R.acc[up])) up = j; // the course through this tile: from the main inflow to the outflow, so bends are crossed straight
    const ex = d >= 0 ? d % S : x - 1, ey = d >= 0 ? (d / S) | 0 : y, fx = up >= 0 ? up % S : 2 * x - ex, fy = up >= 0 ? (up / S) | 0 : 2 * y - ey;
    const gx = rp ? rp.tx : ex - fx || ex - x, gy = rp ? rp.ty : ey - fy || (ex - fx ? 0 : ey - y), gl = Math.hypot(gx, gy) || 1, scr = (u, v) => [(u - v), (u + v) * .5]; // directions on the ground, then turned to the screen
    const [ux, uy] = scr(gx / gl, gy / gl), [px0, py0] = scr(-gy / gl, gx / gl), w = rp ? rp.hw * 2 * riverFlow() * z : waterWidth(i, z); // along the flow, and across it (one tile unit = z)
    for (const G of soft && m ? [g, m] : [g]) if (R.cross && R.cross[i]) drawCrossing(G, cx, cy, px0, py0, ux, uy, w, z, x, y);
    else if (isFord(R, i)) drawFord(G, cx, cy, ux, uy, px0, py0, w, z, x, y); }
  return vis.filter(i => R.type[i] === 0 && !behindWall(i)); // pass 3 (trees, rocks, fields) is drawn bit by bit, see stepCache
}
// The landscape is redrawn into a fresh cache a slice at a time (about 10 ms per frame), so the map never freezes;
// the old cache stays on screen until the new one is complete.
const CACHE_M = 1.6; // the cache covers this many view widths, so short pans need no redraw
function startCache(now, W, H) {
  const dpr = Math.min(MAPQ.dpr, devicePixelRatio || 1), M = CACHE_M, old = ui.job;
  let cv = (old && old.cv) || ui.spare; ui.spare = null; if (!cv) { cv = document.createElement('canvas'); cv.addEventListener('contextrestored', canvasWiped); }
  if (cv.width !== Math.round(W * M * dpr) || cv.height !== Math.round(H * M * dpr)) { cv.width = Math.round(W * M * dpr); cv.height = Math.round(H * M * dpr); }
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const J = { cv, g, cx: cam.x - W * (M - 1) / 2, cy: cam.y - H * (M - 1) / 2, cz: cam.z, W, H, day: R.day, key: cacheKey(), pos: 0, t: now };
  withCam(J, () => { J.list = drawStatic(g, { width: W * M, height: H * M }, now / 1000, maskStart(J, W * M, H * M)); windMap(J, W * M, H * M); }); J.soft = cam.soft;
  ui.job = J; return J;
}
function withCam(J, f) { const o = [cam.x, cam.y, cam.z]; cam.x = J.cx; cam.y = J.cy; cam.z = J.cz; try { f(); } finally { [cam.x, cam.y, cam.z] = o; } }
function stepCache(now, budget) {
  const J = ui.job; if (!J) return; const t0 = performance.now(), S = R.S;
  J.q = J.q || []; SCN = { L: J.q };
  try { withCam(J, () => { const z = J.cz; while (J.pos < J.list.length) { const i = J.list[J.pos++], x = i % S, y = (i / S) | 0, [cx, cy] = iso(x + .5, y + .5, i); if (x + y !== J.row) { J.row = x + y; sceneFlush(J.q, J.row); } drawTileThings(J.g, i, x, y, cx, cy, z, now / 1000); if (J.maskG && J.soft && (byWater(i) || bogNear(i))) drawTileThings(J.maskG, i, x, y, cx, cy, z, now / 1000); if ((J.pos & 15) === 0 && performance.now() - t0 > budget) break; } if (J.pos >= J.list.length) sceneFlush(J.q, 1e9); }); } finally { SCN = null; }
  if (J.pos >= J.list.length) { if (ui.cache) { ui.spare = ui.cache.cv; ui.maskSpare = ui.cache.mask; WIND.spare = ui.cache.wind; } ui.cache = J; ui.job = null; }
}
const cacheKey = () => [ui.overlay, R.crossN || 0, VHseed, R.band ? R.band.camp : 0, ui.staticV || 0, R.seed].join('|');
function drawIso(now) {
  if (!R) return;
  vertexHeights(); if (typeof villFollow === 'function') villFollow();
  const r = map.getBoundingClientRect(), W = r.width, H = r.height, g = mg, z = cam.z, S = R.S, t = now / 1000;
  if (!W || !H || !mapReady(g, W)) return;
  let C = ui.cache;
  const settled = now - (ui.zoomT || 0) > 160, key = cacheKey();
  const covers = A => A && A.cz === z && A.W === W && A.H === H && A.key === key && cam.x >= A.cx && cam.y >= A.cy && cam.x + W <= A.cx + A.W * CACHE_M && cam.y + H <= A.cy + A.H * CACHE_M;
  const stale = !C || !covers(C) || (R.day !== C.day && now - C.t > 1500);
  if (stale && (settled || !C) && !(ui.job && covers(ui.job) && (R.day === ui.job.day || now - ui.job.t < 1500))) startCache(now, W, H);
  if (ui.job) { stepCache(now, C ? 10 : 1e9); C = ui.cache; }
  g.fillStyle = '#0c1410'; g.fillRect(0, 0, W, H);
  const k = z / C.cz; // while zooming, stretch the cached picture until zooming stops
  g.drawImage(C.cv, C.cx * k - cam.x, C.cy * k - cam.y, C.W * CACHE_M * k, C.H * CACHE_M * k);
  drawWind(g, W, H, now); // the crowns sway (wind.js)
  // what is on screen now
  const vis = [];
  for (let i = 0; i < R.N; i++) { if (R.type[i] === 1) continue; const [cx, cy] = iso(i % S + .5, ((i / S) | 0) + .5, i); if (cx < -z * 2 || cx > W + z * 2 || cy < -z * 3 || cy > H + z * 2) continue; vis.push(i); }
  vis.sort((a, b) => (a % S + ((a / S) | 0)) - (b % S + ((b / S) | 0)));
  drawFlow(g, W, H, t);
  bucketPeople(); cam.vw = W; cam.vh = H;
  ui.cacheHeaps = []; // filled again by drawCache (packui.js)
  const scene = drawStanding(g, vis, z, t); // people, animals, the camp and the trees among them, back to front (scene.js)
  if (z > 9) drawHiddenOutlines(g, scene, t);
  drawNight(g, W, H, z, t);
  // pass 4: exploration fog. Black where nobody has been; dimmed where you have been but nobody is now
  if (!ui.noFog) { const F = fog(), dim = new Path2D(), dark = new Path2D(), far = new Path2D();
    for (let i = 0; i < R.N; i++) { if (F.seen[i]) continue; const x = i % S, y = (i / S) | 0, p0 = vpt(x, y), p1 = vpt(x + 1, y), p2 = vpt(x + 1, y + 1), p3 = vpt(x, y + 1); if (p1[0] < -z || p3[0] > W + z || p2[1] < -z * 2 || p0[1] - z * 2 > H) continue;
      if (F.explored[i]) { dim.moveTo(p0[0], p0[1]); dim.lineTo(p1[0], p1[1]); dim.lineTo(p2[0], p2[1]); dim.lineTo(p3[0], p3[1]); dim.closePath(); }
      else if (highLand(i)) { far.moveTo(p0[0], p0[1]); far.lineTo(p1[0], p1[1]); far.lineTo(p2[0], p2[1]); far.lineTo(p3[0], p3[1]); far.closePath(); } // mountains are seen from afar, blue with distance, long before anyone has been there
      else { const L = z * (x && y ? 1.6 : 3.2); dark.moveTo(p0[0], p0[1] - L); dark.lineTo(p1[0] + .5, p1[1] - L); dark.lineTo(p1[0] + .5, p1[1]); dark.lineTo(p2[0], p2[1] + .5); dark.lineTo(p3[0] - .5, p3[1]); dark.lineTo(p3[0] - .5, p3[1] - L); dark.closePath(); } }
    softFog(g, W, H, z, c => { c.fillStyle = 'rgba(8,12,10,.5)'; c.fill(dim); c.fillStyle = `rgba(${mix([104, 128, 146], [12, 18, 26], darkness(dayPhase())).map(Math.round)},.62)`; c.fill(far); c.fillStyle = '#0b100d'; c.fill(dark); }); }
  if (typeof drawWorkAreas === 'function') drawWorkAreas(g, t); // work areas lie over the fog: the player planned them
  drawTribeLand(g, z, t); drawRoam(g, z, t);
  drawRain(g, W, H, t); drawStorm(g, W, H, t); drawPlacing(g, z, t); drawHeapPick(g, z); drawWorkPlacing(g, z);
  if (ui.sel >= 0) outline(ui.sel, '#ffffff');
  if (typeof drawVillOverlay === 'function') drawVillOverlay(g);
  if (typeof drawThoughts === 'function') drawThoughts(g);
  drawMeets(g); drawFloats(g, now);
  if (ui.hoverTile >= 0 && ui.tool !== 'inspect' && ui.tool !== 'place') outline(ui.hoverTile, '#f2a43a');
}
// extra ground detail when the view is close enough to see single blades and stones
function closeGround(g, i, x, y, cx, cy, z) {
  if (nearWall(i)) return; const wet = byWater(i) ? (u, v) => wetSpot(x + u, y + v, .05) : bogHere(i) ? bogWet(x, y) : () => false; // nothing of the meadow lies in the river or on a rock wall
  const herb = clamp(R.herbC[i] / 1.2, 0, 1), dry = R.day % 360 > 230 || R.T < 0, stony = isStony(R, i), n = Math.round((10 + herb * 40) * (R.lush ? R.lush[i] : 1));
  g.lineWidth = Math.max(1, z / 90); g.lineCap = 'round';
  for (let k = 0; k < n; k++) { const u = hash2(x * 7 + k, y, 91), v = hash2(y * 7 + k, x, 92); if (wet(u, v)) continue; const [px, py] = tp(cx, cy, z, u, v), hh = z * (.03 + hash2(k, x + y, 93) * .05) * (.5 + herb);
    g.strokeStyle = dry ? (k % 3 ? '#b39a58' : '#9c8648') : (k % 3 ? 'rgba(70,110,40,.85)' : 'rgba(120,160,70,.85)'); g.beginPath(); g.moveTo(px, py); g.lineTo(px - hh * .35, py - hh); g.moveTo(px, py); g.lineTo(px + hh * .3, py - hh * .9); g.stroke(); }
  for (let k = 0; k < (stony ? 9 : 3); k++) { if (wet(hash2(x, y * 3 + k, 94), hash2(y, x * 3 + k, 95))) continue; const [px, py] = tp(cx, cy, z, hash2(x, y * 3 + k, 94), hash2(y, x * 3 + k, 95)), r = z * (.015 + hash2(k, x, 96) * .025);
    g.fillStyle = '#6f6a5e'; g.beginPath(); g.ellipse(px, py + r * .3, r * 1.2, r * .7, 0, 0, 7); g.fill(); g.fillStyle = '#a9a394'; g.beginPath(); g.ellipse(px - r * .2, py, r, r * .6, 0, 0, 7); g.fill(); }
  if (!dry && herb > .4) for (let k = 0; k < 4; k++) { if (hash2(x, y, 97 + k) > .5 || wet(hash2(x, k, 98), hash2(y, k, 99))) continue; const [px, py] = tp(cx, cy, z, hash2(x, k, 98), hash2(y, k, 99)); g.fillStyle = ['#e8d36a', '#f1efe6', '#b98fd0', '#e89a5a'][k]; g.beginPath(); g.arc(px, py - z * .03, Math.max(1.2, z * .012), 0, 7); g.fill(); }
}
function outline(i, c) { const g = mg, x = i % R.S, y = (i / R.S) | 0; g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); for (let k = 0; k < 32; k++) { const f = (k % 8) / 8, s = k >> 3; g.lineTo(...footAt(x + [f, 1, 1 - f, 0][s], y + [0, f, 1, 1 - f][s])); } g.closePath(); g.stroke(); } // follows the ground, also over a wall
// local tile coords (u,v in 0..1) → screen
function tp(cx, cy, z, u, v) { return [cx + (u - v) * z, cy + (u + v - 1) * z * .5]; }
function drawTileThings(g, i, x, y, cx, cy, z, t) {
  const b = R.band;
  const wall = nearWall(i), wet = wall || byWater(i) ? (u, v) => (wall && wallSpot(x + u, y + v)) || wetSpot(x + u, y + v, .05) : bogHere(i) ? bogWet(x, y) : () => false;
  if (R.herbC[i] > .35 && z > 12 && !R.field[i] && !bogHere(i)) { const col = R.day % 360 > 230 ? '#b9a45e' : '#5f9a3e'; for (let k = 0; k < 4; k++) { const u = hash2(x, y, k + 40), v = hash2(y, x, k + 41); if (wet(u, v)) continue; const [px, py] = footAt(x + u, y + v); stand(g, x + u + y + v, g => { g.strokeStyle = col; g.lineWidth = 1; g.beginPath(); g.moveTo(px, py); g.lineTo(px - 2, py - z * .18); g.moveTo(px, py); g.lineTo(px + 2, py - z * .16); g.stroke(); }, px, py, 3, z * .2); if (SCN && SCN.still && SCN.L.length) SCN.L[SCN.L.length - 1].low = true; } }
  if (!(SCN && SCN.still)) stand(g, x + y, g => { // flat on the ground: painted once, with the landscape
  if (R.flint[i] && !R.srcs) { for (let k = 0; k < 4; k++) { const [px, py] = tp(cx, cy, z, .2 + hash2(x, k, 5) * .6, .2 + hash2(y, k, 6) * .6); g.fillStyle = '#e9e6dc'; g.beginPath(); g.ellipse(px, py, z * .09, z * .05, 0, 0, 7); g.fill(); g.fillStyle = '#4a4e5a'; g.fillRect(px - 1, py - 1, 2, 2); } }
  if (R.clay[i] && !R.srcs) { const [px, py] = tp(cx, cy, z, .35, .6); g.fillStyle = 'rgba(176,112,70,.45)'; g.beginPath(); g.ellipse(px, py, z * .22, z * .08, 0, 0, 7); g.fill(); }
  if (isStony(R, i) && !wall && z > 10) { g.fillStyle = '#b5b1a5'; for (let k = 0; k < 3; k++) { if (wet(hash2(x, k, 7), hash2(y, k, 8))) continue; const [px, py] = tp(cx, cy, z, hash2(x, k, 7), hash2(y, k, 8)); const r = z * (.035 + .03 * hash2(x + k, y, 9)), c = hash2(y, x + k, 10); g.fillStyle = 'rgba(20,16,10,.25)'; g.beginPath(); g.ellipse(px + r * .25, py + r * .35, r * 1.15, r * .62, 0, 0, 7); g.fill(); g.fillStyle = '#77736a'; g.beginPath(); g.ellipse(px, py, r, r * .66, c - .5, 0, 7); g.fill(); g.fillStyle = c > .5 ? '#a8a396' : '#9b9789'; g.beginPath(); g.ellipse(px - r * .1, py - r * .16, r * .84, r * .46, c - .5, 0, 7); g.fill(); g.fillStyle = 'rgba(235,230,215,.35)'; g.beginPath(); g.ellipse(px - r * .3, py - r * .3, r * .4, r * .17, c - .5, 0, 7); g.fill(); } }
  if (!wall) landDecor(g, i, x, y, cx, cy, z, wet);
  if (R.dug[i]) { const [px, py] = tp(cx, cy, z, .5, .5); g.fillStyle = '#3a2717'; g.beginPath(); g.ellipse(px, py, z * .38, z * .17, 0, 0, 7); g.fill(); g.fillStyle = '#5d4128'; g.beginPath(); g.ellipse(px, py - 2, z * .38, z * .12, 0, Math.PI, 0); g.fill(); }
  if (R.field[i]) { const cr = clamp(R.cropC[i] / .7, 0, 1), cc = R.day % 360 > 170 ? mix([150, 120, 60], [226, 192, 80], cr) : mix([110, 90, 55], [116, 176, 66], cr); g.strokeStyle = shadeRGB(cc, 1); g.lineWidth = Math.max(1, z * .08); for (let k = 1; k < 5; k++) { const [a1, a2] = tp(cx, cy, z, k / 5, .08), [b1, b2] = tp(cx, cy, z, k / 5, .92); g.beginPath(); g.moveTo(a1, a2); g.lineTo(b1, b2); g.stroke(); } }
  });
  // trees, drawn back to front inside the tile
  const bio = R.cave && R.cave[i] ? Math.min(R.bioC[i], 6) : R.bioC[i];
  drawForest(g, i, x, y, cx, cy, z, bio, R.srcs && srcOf(R, i), typeof campClear === 'function' ? campClear(i) : null); // species, ages and layers: see forest.js
  if (bogHere(i)) drawBogPlants(g, i, x, y, z, campClear(i));
  if (R.srcs) drawSource(g, i, x, y, cx, cy, z); // the spot things come from: a gravel bar, a berry patch, an ochre scar (after the trees: it stands in their clearing)
  if (R.flat && R.flat[i] === 2) { const [px, py] = footAt(x + .55, y + .6); stand(g, FLAT + x + y + 1.15, g => { g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(px + z * .04, py + z * .06, z * .42, z * .17, 0, 0, 7); g.fill(); g.fillStyle = '#8a8478'; g.beginPath(); g.ellipse(px, py, z * .4, z * .15, -.08, 0, 7); g.fill(); g.fillStyle = '#a49e90'; g.beginPath(); g.ellipse(px - z * .03, py - z * .03, z * .33, z * .1, -.08, 0, 7); g.fill(); }, px, py, z * .5, z * .3); }
  if (R.cave && R.cave[i]) { const [px, py] = footAt(x + .2, y + .2); stand(g, x + y + CAVE.front, g => drawCaveRock(g, cx, cy, z), px, py, z * 1.3, z * 1.8); } // cave.js
}
// things that move or flicker: drawn every frame on top of the cached landscape
function drawTileDyn(g, i, x, y, cx, cy, z, t) {
  const b = R.band;
  const mark = (d, f, w, h) => { const [px, py] = footAt(x + .5, y + .5); stand(g, d, f, px, py, z * w, z * h); }; // things that fill their tile
  if (R.burn[i]) fbWild(g, i, x, y, z, t); // burnui.js
  if (ui.overlay === 'sources' && R.srcs && (ui.noFog || fog().explored[i])) stand(g, OVER + x + y, g => drawSrcPin(g, i, cx, cy, z), 0, 0, 0, 0);
  // the band's things on the ground
  if (b && b.tiles[i]) mark(((b.tiles[i].pole || 0) < 3 && !b.tiles[i].log ? FLAT : 0) + x + y + 1.1, g => drawPlaced(g, b.tiles[i], cx, cy, z, i), .6, 1.2);
  if (b && b.shelters) for (const s of b.shelters) if (sbTile(R, s.x, s.y) === i) { const [px, py] = footAt(s.x, s.y); stand(g, FLAT + s.x + s.y, g => drawShelterShadow(g, s, px, py, z), 0, 0, 0, 0); stand(g, s.x + s.y, g => drawShelterAt(g, s, px, py, z), px, py + z * .3, z * .9, z * 1.4); }
  if (b && b.places && fog().explored[i]) drawPlaceMarks(g, i, x, y, z);
  if (b && b.traps && b.traps.length) drawTraps(g, i, z, t);
  if (b && b.caches && b.caches.length && fog().explored[i]) drawCache(g, i, cx, cy, z);
  if (b && i === b.camp && !b.trek) drawCamp(g, cx, cy, z, t);
  if (R.others) for (const o of R.others) if (o.camp === i && o.pop > 0 && fog().explored[i]) drawOtherCamp(g, o, cx, cy, z, t);
  if (b && b.kilns) for (const k of b.kilns) if (k.tile === i && !k.in) { const [px, py] = footAt(x + .78, y + .3), low = specLow(k.spec); // an open fire pit lies flat, only its flame stands
    stand(g, (low ? FLAT : 0) + x + y + 1.08, g => drawKilnMap(g, k, px, py, z, t), px, py, z * .3, z * .55); if (k.built && k.last && R.day - k.last.day < 1) stand(g, x + y + 1.081, g => hearthFire(g, k.spec, px, py, z, t, low ? .85 : .9), px, py, z * .3, z * .6); }
  if (b && b.heapFire) for (const q of b.heapFire) if (sbTile(R, q.x, q.y) === i && R.day - q.day < 4) { const [px, py] = footAt(q.x, q.y), v = 1 - (R.day - q.day) / 5; stand(g, x + y + 1.09, g => { flame(g, px, py, z * .5 * v, t + q.x * 7); flame(g, px - z * .09, py + z * .02, z * .32 * v, t * 1.1 + 3); flame(g, px + z * .1, py + z * .03, z * .36 * v, t * .9 + 5); }, px, py, z * .3, z * .6); }
  if (b && b.projects) for (const P of b.projects) drawProjMap(g, P, i, z, t);
}
function drawKilnMap(g, k, px, py, z, t) { // a fire place or oven off to the side of the hearth (firepits.js); it glows for a day after a firing
  g.globalAlpha = k.built ? 1 : .55; if (specLow(k.spec)) hearthLies(g, k.spec, px, py, z, t, .85, k.built && k.last && R.day - k.last.day < 1); else ovenStands(g, k.spec, px, py, z, .9); g.globalAlpha = 1; }
// The fire on the map, made like the council's: many soft tongues that rise, thin out and cool. By day light alone would be lost on the bright grass,
// so a body of deeper orange lies under the light. The tongues are painted once per shade and then stamped.
const FIRE = { im: null };
function fireTongues() { if (FIRE.im) return FIRE.im; const mk = (c0, c1) => { const c = document.createElement('canvas'); c.width = 32; c.height = 72; const g = c.getContext('2d'); g.scale(1, 2.25); const q = g.createRadialGradient(16, 17, 0, 16, 16, 16); q.addColorStop(0, c0); q.addColorStop(.45, c1); q.addColorStop(1, c1.replace(/[\d.]+\)$/, '0)')); g.fillStyle = q; g.fillRect(0, 0, 32, 32); return c; };
  return FIRE.im = { body: [0, 1, 2, 3, 4, 5].map(k => mk(`rgba(255,${190 - 24 * k},${70 - 11 * k},.95)`, `rgba(${246 - 12 * k},${120 - 17 * k},${24 - 3 * k},.62)`)), light: [0, 1, 2, 3, 4, 5].map(k => mk(`rgba(255,${226 - 26 * k},${150 - 26 * k},.9)`, `rgba(255,${150 - 20 * k},${50 - 9 * k},.4)`)) }; }
function flame(g, x, y, s, t, o) { // s: twice its height, about; o.sparks: a real hearth fire, with sparks and a thread of smoke
  const T = fireTongues(), h = s * .85, n = h < 9 ? 12 : h < 20 ? 20 : 34, sway = Math.sin(t * 1.3 + x * .01) * .05 + Math.sin(t * 3.7) * .025, a0 = g.globalAlpha; g.save();
  for (const [L, m, k0] of [[T.body, n, 0], [T.light, Math.round(n * .7), 50]]) { if (k0) g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < m; i++) { const q = i + k0, sp = .7 + .6 * hash2(q, 3, 41), l = (t * sp + hash2(q, 1, 41)) % 1, side = hash2(q, 2, 41) * 2 - 1, reach = (k0 ? .72 : 1) * (1 - .55 * Math.abs(side));
      const px = x + side * h * .3 * (1 - l * .85) + h * l * (sway * (1 + l) + Math.sin(t * 3.1 + q * 1.7 + l * 5) * .06), py = y - h * .05 - l * h * reach, w = h * (k0 ? .1 : .135) * Math.pow(1 - l, .65) * (.5 + Math.min(1, l * 5) * .5) + .5;
      g.globalAlpha = a0 * Math.min(1, l * 8) * Math.pow(1 - l, .8) * (k0 ? .55 : .8); const a = Math.sin(t * 2.3 + q) * .16 - side * .25, c = Math.cos(a), e = Math.sin(a); g.save(); g.transform(c, e, -e, c, px, py); g.drawImage(L[Math.min(5, Math.floor(l * 6 + Math.abs(side) * 1.2))], -w, -w * 2.25, w * 2, w * 4.5); g.restore(); } }
  if (o && o.sparks && h > 12) for (let k = 0; k < 7; k++) { const sp = .35 + .3 * hash2(k, 5, 43), c = t * sp + hash2(k, 6, 43), l = c % 1, r = Math.floor(c); g.globalAlpha = a0 * (1 - l) * Math.min(1, l * 6) * .9; g.fillStyle = l < .5 ? '#ffd98a' : '#ff9a3c'; g.beginPath(); g.arc(x + (hash2(k, r, 44) - .5) * h * .5 + Math.sin(c * 9 + k) * h * .08 + h * l * .25, y - h * (.3 + l * 1.5), Math.max(.7, h * .014), 0, 7); g.fill(); }
  g.restore(); }
// warm light on the ground around a fire, flickering
function fireLight(g, x, y, r, t, a = 1) { const f = 1 + .05 * Math.sin(t * 7) + .03 * Math.sin(t * 13); g.save(); g.translate(x, y); g.scale(1, .5); for (const [m, R0, c] of [['soft-light', r * 1.25, '255,190,90'], ['lighter', r * .7, '255,120,30']]) { g.globalCompositeOperation = m; const q = g.createRadialGradient(0, 0, 0, 0, 0, R0 * f); q.addColorStop(0, `rgba(${c},${(m === 'lighter' ? .3 : .8) * a})`); q.addColorStop(.5, `rgba(${c},${(m === 'lighter' ? .08 : .35) * a})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.beginPath(); g.arc(0, 0, R0 * f, 0, 7); g.fill(); } g.restore(); }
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
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
function ramp(t, kind) { t = clamp(t, 0, 1); if (kind === 'water') return mix([150, 110, 60], [40, 120, 200], t); if (kind === 'n') return mix([120, 70, 50], [110, 210, 90], t); return mix([170, 150, 90], [20, 110, 40], t); }
function overlayVal(i) {
  const obs = ui.overlay.startsWith('x:'), key = obs ? ui.overlay.slice(2) : ui.overlay;
  if (!obs && (key === 'soilW' || key === 'minN') && !(R.band && R.band.land && R.band.land.walk[i])) return null; // only ground they have walked on
  switch (key) {
    case 'soilW': return [R.soilW[i] / CFG.SOIL_CAP, 'water']; case 'gw': return [R.gw[i] / 1600, 'water'];
    case 'bioC': return [R.bioC[i] / CFG.FOREST_K, 'f']; case 'herbC': return [R.herbC[i] / 1.2, 'f'];
    case 'picked': return [(1 - R.picked[i]) * Math.min(1, R.herbC[i] / .6 + R.bioC[i] / 20), 'f'];
    case 'sources': { const sp = R.srcs && srcOf(R, i); return sp ? [srcFull(R, sp), 'f'] : null; }
    case 'minN': return [R.minN[i] / 120, 'n']; case 'rain': return [R.fRain[i] / 12, 'water'];
  }
  return null;
}
// picking: test the diamonds front to back
function groundPick(mx, my, step = .08) { // the spot under a point of the screen: along the line of sight, from the nearest ground back to the farthest, the first that covers it
  const z = cam.z, S = R.S, a = (mx + cam.x) / z, t1 = Math.min(2 * S, (my + cam.y + 6 * HS()) / z * 2); for (let t = t1; t >= 0; t -= step) { const x = (t + a) / 2, y = (t - a) / 2; if (x < 0 || y < 0 || x >= S || y >= S) continue; const sy = t * z * .5 - groundH(x, y) * HS() - cam.y; if (sy <= my) return my - sy > z * 3 ? null : [x, y]; } return null; }
function tileAt(e) {
  if (!R) return -1; const r = map.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top, z = cam.z, S = R.S;
  if (WALL.k) { const p = groundPick(mx, my); return p ? (p[1] | 0) * S + (p[0] | 0) : -1; }
  for (let s = 2 * S - 2; s >= 0; s--) {
    const xa = Math.max(0, s - S + 1), xb = Math.min(S - 1, s);
    for (let x = xa; x <= xb; x++) { const y = s - x, i = y * S + x, [cx, cy] = iso(x + .5, y + .5, i); if (Math.abs(mx - cx) / z + Math.abs(my - cy) / (z * .5) <= 1) return i; }
  }
  return -1;
}
let drag = null;
map.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y, moved: false, t0: performance.now(), touch: e.pointerType !== 'mouse' }; map.setPointerCapture(e.pointerId); });
map.addEventListener('pointermove', e => {
  if (!R) return;
  if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > (drag.touch ? 12 : 4)) drag.moved = true; if (drag.moved) { cam.x = drag.cx - dx; cam.y = drag.cy - dy; ui.dirty = true; } }
  else if (ui.tool !== 'inspect') { const t = spotAt(e); if (t !== ui.hoverTile) { ui.hoverTile = t; ui.dirty = true; } }
  if (!drag || !drag.moved) srcTipAt(e, drag ? -1 : tileAt(e)); else srcTipAt(e, -1);
});
map.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') srcTipAt(e, -1); }); // a finger always leaves: what it tapped stays readable for a while
map.addEventListener('pointerup', e => { const d = drag; drag = null; if (!R || (d && d.moved) || e.button === 2) return; if (d && !ui.place && !ui.wkPlace && ((ui.ctxAt || 0) >= d.t0 || (d.touch && performance.now() - d.t0 > 420))) return; /* a long tap opened the menu: it is not also a tap */ { const x = !ui.place && !ui.wkPlace && exitAtScreen(...mapXY(e)); if (x) return askBeyond(x.side); } const t = spotAt(e); if (typeof villClick === 'function' && villClick(e, t)) return; if (t >= 0) { const T = typeof treeAtScreen === 'function' && !(srcOf(R, t)) ? treeAtScreen(...mapXY(e)) : null; ui.tree = T && [T.i, T.s]; clickTile(t); } });
map.addEventListener('wheel', e => { if (!R) return; e.preventDefault(); const r = map.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top; const k = e.deltaY < 0 ? 1.15 : 1 / 1.15, nz = clamp(cam.z * k, 8, ZOOM_MAX), f = nz / cam.z; cam.x = (cam.x + mx) * f - mx; cam.y = (cam.y + my) * f - my; cam.z = nz; ui.zoomT = performance.now(); ui.dirty = true; }, { passive: false });
function clickTile(i) {
  const b = R.band; ui.staticV = (ui.staticV || 0) + 1;
  if (ui.tool === 'move') { setTool('inspect'); ui.sel = i; askMove(i); }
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
  const tl = { inspect: 'Left-click a person to open their card, or a place to see what it holds. Right-click a person or a place for what you can do there. Drag to pan, scroll to zoom.', move: 'Click dry land to move camp there, or a yellow sign at the edge to walk on into the next land. A fire is left behind unless you can carry embers.', dig: 'Click a tile to have your gatherers dig a pit there.', cross: 'Click a stretch of river to lay a crossing (2 logs, or 6 poles and cord). Small streams can be waded without one.', plant: 'Click open land near camp to plant seed.', place: 'Click the ground near the fire to choose where the shelter goes.' };
  $('legend').textContent = tl[ui.tool] || '';
}
document.querySelectorAll('#speed button').forEach(b => b.onclick = () => setSpeed(+b.dataset.s));
function setSpeed(k) { ui.speed = k; if (k > 0 && $('dusk')) $('dusk').classList.remove('on'); document.querySelectorAll('#speed button').forEach(x => x.classList.toggle('on', +x.dataset.s === k)); }
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return; if (e.code === 'Space') { e.preventDefault(); setSpeed(ui.speed ? 0 : 1); } if (e.key === 'Escape') { if ($('mf').classList.contains('on')) mfClose(); else if ($('sh') && $('sh').classList.contains('on')) closeShelter(); else if ($('tq').classList.contains('on')) closeTech(); else if ($('proj').classList.contains('on')) closeProj(); else if (ui.wkPlace) wkPlaceEnd(); else if (ui.place) endPlacing(); else setTool('inspect'); } });
let toastT = 0; function toast(t) { const el = $('toast'); el.innerHTML = `<span>${esc(t)}</span><button aria-label="Close" title="Close">×</button>`; el.lastChild.onclick = () => { el.style.display = 'none'; }; el.style.display = 'flex'; clearTimeout(toastT); toastT = setTimeout(() => el.style.display = 'none', Math.max(5000, 2500 + t.length * 75)); }

// ------------------------------------------------------------- panels
// OpenTTD-style windows: several can be open, dragged around, brought to front
let winPile = []; // the open windows, the last one touched on top; they stay under the full screens (bench, council) however often they are opened
function winFront(w) { winPile = winPile.filter(x => x !== w && x.classList.contains('on')).concat(w); winPile.forEach((x, i) => { x.style.zIndex = Math.min(8, 6 + i); }); }
const WIN_ALIAS = { wTree: ['wRes', 'found'], wFinds: ['wRes', 'found'] };
function closeWins(but) { document.querySelectorAll('.win.on').forEach(w => { if (w.id !== but) w.classList.remove('on'); }); syncMenu(); }
function soloWin(id) { if (innerWidth <= 900) return closeWins(id); if ($(id).classList.contains('dock')) document.querySelectorAll('.win.dock.on').forEach(w => { if (w.id !== id) w.classList.remove('on'); }); } // one tab at a time; on a phone one window at a time
function openWin(id, keep) { if (WIN_ALIAS[id]) { const [w, s] = WIN_ALIAS[id]; resSub(s); return openWin(w, true); } const w = $(id); const show = keep || !w.classList.contains('on'); if (show) soloWin(id); w.classList.toggle('on', show); if (show) winFront(w); syncMenu(); refreshPanels(true); }
function syncMenu() { document.querySelectorAll('#menu [data-w]').forEach(b => b.classList.toggle('on', $(b.dataset.w).classList.contains('on'))); }
document.querySelectorAll('#menu [data-w]').forEach(b => b.onclick = () => openWin(b.dataset.w));
document.querySelectorAll('.win').forEach(w => {
  w.querySelector('.wx').onclick = () => { w.classList.remove('on'); syncMenu(); };
  w.addEventListener('pointerdown', () => { winFront(w); });
  const h = w.querySelector('.wh'); let d = null;
  h.addEventListener('pointerdown', e => { if (e.target.closest('button') || w.classList.contains('dock') || innerWidth <= 900) return; d = [e.clientX - w.offsetLeft, e.clientY - w.offsetTop]; h.setPointerCapture(e.pointerId); });
  h.addEventListener('pointermove', e => { if (!d) return; const p = w.parentElement; w.style.left = clamp(e.clientX - d[0], -w.offsetWidth + 80, p.clientWidth - 80) + 'px'; w.style.top = clamp(e.clientY - d[1], 0, p.clientHeight - 40) + 'px'; });
  h.addEventListener('pointerup', () => d = null);
});
const JOBS = [['forage', 'Forage', 'roots, berries, nuts, greens'], ['hunt', 'Hunt', 'needs something that reaches an animal'], ['fish', 'Fish', 'needs a point or a mesh'], ['gather', 'Gather materials', 'works through the wish list'], ['craft', 'Make things', 'works through the making queue'], ['fire', 'Keep trying to make fire', 'needs a way to make fire and tinder']];
const FIND_NAME = { ochre: 'Red ochre', pyrite: 'Firestone (pyrite)', fungus: 'Tinder fungus', redberry: 'Red berries (poison)', blueberry: 'Blueberries', palecap: 'Pale mushroom (poison)', browncap: 'Brown mushroom', willow: 'Willow bark', salt: 'Salt' };
// one place that turns any key (material, made thing, find, kind of food) into words
function itemName(k) {
  if (k === 'made') return 'Things your people made';
  if (k.startsWith('f:')) { const f = k.slice(2), e = R.band.finds[f]; return e && e.known ? FIND_NAME[f] || FINDS[f].look : FINDS[f] ? FINDS[f].look + ' (untested)' : f; }
  if (k.startsWith('food:')) return FOODS[k.slice(5)] ? FOODS[k.slice(5)].name : k.slice(5);
  return RAW[k] ? RAW[k].name : R.band.designs[k] ? R.band.designs[k].name : MADE.cov[k] ? MADE.cov[k].name : (MADE.fit[k] || {}).of || k;
}
function refreshPanels(force) {
  if (!R) return;
  const b = R.band, doy = R.day % 360;
  $('hDate').title = 'A season lasts five days, a year twenty.'; $('hDate').textContent = `Year ${Math.floor(R.day / 360) + 1} · ${SEASONS[Math.floor(doy / 90)]}, day ${Math.floor((doy % 90) / TICKS_PER_DAY) + 1} of 5 · ${(() => { const ph = dayPhase(); return ph < .3 ? 'morning' : ph < .55 ? 'midday' : ph < .7 ? 'evening' : ph < .93 ? 'night' : 'dawn'; })()}`;
  if (b) { const left = b.landLeft == null ? 1 : b.landLeft, el = $('hLife'); el.textContent = b.settled ? 'Settled' : b.trek ? 'Nomads · walking to a new camp' : `Nomads · ${((d) => d === 1 ? '1 day' : d + ' days')(Math.floor((b.daysHere || 0) / TICKS_PER_DAY))} at this camp · ${fmt(left * 100)}% of the food around is left`; el.classList.toggle('warn', !b.settled && left < .5); }
  $('hWeather').textContent = weatherWords(R); $('hWeather').title = `Observer instruments: ${fmt(R.T, 0)} °C · rain ${fmt(R.rainToday, 1)} mm${R.climate.drought ? ' · drought' : ''}`; syncOverlays(); if (typeof refreshResBar === 'function') refreshResBar(); roamBox(); refreshBuild();
  const on = id => { const w = $(id).closest('.win'); const s = $(id).closest('.sub'); return (!w || w.classList.contains('on')) && (!s || s.classList.contains('on')); };
  if (on('pBand') || on('pStores')) refreshBand(force);
  if (on('pFinds')) refreshFinds(force);
  if (on('pTree')) refreshTree(force);
  if (on('pTile')) refreshTile();
  if (b && on('pBuild')) refreshBuildTab(); if (b && on('pMeth')) refreshMethods(); refreshFocus();
  if (on('pTalk')) refreshTalk(force);
  if (on('pLedger')) refreshLedger(force);
  if (on('pNotes')) refreshNotes();
}
function refreshBand(force) {
  const b = R.band, el = $('pBand');
  if (b.gone) { if (htmlIf(el, '<h3>The band is gone</h3><p class="note">Nobody survived. Try another valley, or go back to a moment you saved.</p><div class="gr"><button class="primary" id="goneNew">New game</button><button id="goneOld">Saved games</button></div>')) { $('goneNew').onclick = sgNew; $('goneOld').onclick = sgList; } return; }
  const n = adults(b), used = Object.values(b.jobs).reduce((a, v) => a + v, 0), caps = b.caps || bestCaps(b);
  const foodDays = b.foodC / Math.max(b.people.length * FOOD_PER_DAY, 1e-9);
  if (force || !el.dataset.built) {
    el.dataset.built = 1;
    el.innerHTML = `<div class="nds" id="bNow"></div><h3>Who does what</h3><p class="note" id="bIdle"></p><div id="bJobs"></div><h3>Your people</h3><p class="note">Tap someone to follow them, or to give them a place of their own to work.</p><div class="folk" id="bFolk"></div>
      <details><summary>The wise, and who knows what</summary><h3>The wise</h3><div id="bWise"></div><h3>Who knows what</h3><p class="note">Skills live in people. Whoever found a technique does it best; at each gathering they show up to two others. If the last one who knows it dies, it is lost.</p><div id="bSkills"></div></details>
      <details><summary>How they live</summary><div class="portrait"><canvas id="bPort"></canvas><p id="bLooks"></p></div><div class="stats" id="bStats"></div></details>
      <details><summary>Dangers in this valley</summary><div id="bDanger"></div></details>`;
    $('pStores').innerHTML = `<div id="bHay"></div><h3>Things your people made</h3><p class="note">Your people make these when something needs them. Ask for a number only if you always want some at hand.</p><div id="bMade"></div><h3>What they keep at camp</h3><p class="note">Set how much of each you want. Gatherers fetch it from the nearest place they know, without being told where. New materials join the list once the council has found a use for them.</p><div id="bWish"></div><div id="bRes"></div>
      <details><summary>How food keeps</summary><div id="bFood"></div></details>
      <details><summary>Making queue</summary><div id="bQueue"></div><h3>What you can do best</h3><div id="bCaps"></div></details>`;
  }
  const keep = b.keep || { r: .5, m: [] };
  if (typeof refreshResPage === 'function') refreshResPage(b);
  const fRows = Object.keys(FOODS).filter(k => (b.food[k] || 0) > 1e-7).map(k => `<tr><td><i class="sw" style="background:${FOODS[k].col}"></i>${esc(FOODS[k].name)}</td><td class="n" title="Observer instruments: ${fmt(b.food[k] * 1000, 1)} kgC">${esc(dur(b.food[k] / Math.max(b.people.length * FOOD_PER_DAY, 1e-9)))}</td><td class="n">${dur(1 / Math.min(1, keep.r * FOODS[k].rot)).replace('about ', '')}</td></tr>`).join('');
  $('bFood').innerHTML = `<p>Enough for <b>${dur(foodDays)}</b>${keep.m.length ? `. Food is ${esc(keep.m.join(', '))}` : ''}.</p>${fRows ? `<table class="foods"><tr><th>What</th><th class="n">Feeds everyone</th><th class="n">Keeps</th></tr>${fRows}</table>` : '<p class="note">Nothing to eat at camp.</p>'}<p class="note">Greens, fish and berries rot fast; roots and nuts keep for weeks. Spring brings shoots, summer berries, autumn nuts, winter only roots. The hungry eat what would rot first. ${keep.r > .3 ? 'With no way to keep food, your people live day by day: what is not eaten soon rots back into the soil. Smoking, drying, salt, pits and containers make food last.' : 'Food now keeps long enough to put some by for hard days.'}</p>`;
  $('bStats').innerHTML = [[b.people.length, `people (${n} adults)`], [fmt(b.fed * 100) + '%', 'fed today'], [dur(1 / ((b.keep && b.keep.r) || .1)).replace('about ', ''), 'food keeps'], [b.fire.lit ? 'Burning' : 'None', 'fire'], [fmt(b.warm * 100) + '%', 'warm'], [b.settled ? 'Settled' : `${b.shelter || 0} places`, b.settled ? 'way of life' : 'shelter'], [fmt((b.clothed || 0) * 100) + '%', 'clothed']].map(([v, t]) => `<div class="stat"><b>${v}</b><span>${t}</span></div>`).join('');
  refreshPeople(); htmlIf($('bHay'), ((b.woodOut || 0) >= 1 && fuelWet(b) >= 3 ? `<p class="try">${gi('logs')} <b>Rain got into the firewood.</b> Wet wood smokes and gives less than half the heat. It dries slowly in fair weather and beside the fire. A place for it in a building that keeps the rain out, or a cave, keeps it dry.</p>` : '') + ((b.hayOut || 0) >= 1 ? `<p class="try">${gi('hay')} <b>${Math.floor(b.hayOut)} bundles of dry straw lie in the open.</b> Rain makes them rot. A place for them in a building that keeps the rain out, or a cave, keeps them dry.</p>` : ''));
  const lk = looksLine(b) + '|' + seasonOf(R) + '|' + b.fire.lit; if (force || el.dataset.lk !== lk) { el.dataset.lk = lk; $('bLooks').textContent = 'The average person: ' + looksLine(b); drawPortrait($('bPort'), b, seasonOf(R)); }
  const dl = R.predKinds.map(k => `<p class="try"><b>${esc(PREDS[k].name)}</b>${b.seenPred && b.seenPred[k] ? '' : ' (heard of, not yet seen)'}: ${esc(PREDS[k].hint)}</p>`);
  if (R.snakes > 0) dl.push(`<p class="try"><b>${R.snakes > 1.2 ? 'Vipers' : 'Adders'}</b>: bite foragers in the warm months${R.snakes > 1.2 ? ', often deadly' : ''}.</p>`);
  const dk = dl.join(''); if ($('bDanger').dataset.k !== dk) { $('bDanger').dataset.k = dk; $('bDanger').innerHTML = dk + '<p class="note">People out working are at risk. A fire at camp, a cave, working in numbers and good spears or throwing weapons keep predators off; with strong weapons the band may kill one and take its hide. Dressing wounds saves lives.</p>'; }
  { const ks = skillKeys(b), rows = ks.map(k => { const ppl = b.people.filter(p => skillOf(p, k) >= .1).sort((x, y) => skillOf(y, k) - skillOf(x, k));
      const nm = k === 'fire' ? 'Making fire' : techName(k);
      return `<div class="skr"><b>${esc(nm)}</b>${ppl.length ? ppl.slice(0, 6).map(p => `<span title="${fmt(skillOf(p, k) * 100)}%">${esc(nameOf(R, p))} <i>${'●'.repeat(Math.max(1, Math.round(skillOf(p, k) * 3)))}${'○'.repeat(3 - Math.max(1, Math.round(skillOf(p, k) * 3)))}</i></span>`).join('') + (ppl.length > 6 ? `<span>+${ppl.length - 6}</span>` : '') : '<span style="color:var(--bad)">nobody left: find it again</span>'}</div>`; }).join('');
    renderWise(b);
    const sk = rows || '<p class="note">Nobody has found a technique yet.</p>'; if ($('bSkills').dataset.k !== sk) { $('bSkills').dataset.k = sk; $('bSkills').innerHTML = sk; } }
  if (htmlIf($('bWish'), Object.keys(GATHER).filter(k => matState(b, k) >= 3 && growsHere(R, k)).map(k => { const why = gatherBlock(R, b, k, caps); const g = GATHER[k]; let slow = ''; if (!why && g.need) for (const c in g.need) if ((caps[c] || 0) < g.need[c]) slow = `slow by hand: ${CAPS[c].toLowerCase()} ${g.need[c]}+ would help`; return `<div class="wish"><i class="wi" data-ic="${k}" data-s="34"></i><span><b>${RAW[k].name}</b> <span class="cnt">${fmt(Math.floor(b.items[k] || 0))}</span><small class="${why && !(b.items[k] >= b.wish[k]) ? 'blk' : ''}" title="${typeof lotsText === 'function' ? esc(lotsText(b, k) || '') : ''}">${wishNow(b, k, why, slow)}</small></span><button data-w="${k}" data-d="-5" aria-label="less">−</button><output>${b.wish[k] || 0}</output><button data-w="${k}" data-d="5" aria-label="more">+</button></div>`; }).join(''))) { icons($('bWish')); $('bWish').querySelectorAll('button').forEach(x => x.onclick = () => { const k = x.dataset.w; b.wish[k] = Math.max(0, (b.wish[k] || 0) + +x.dataset.d); refreshBand(); }); }
  refreshMade(b);
  $('bQueue').innerHTML = b.queue.length ? b.queue.map((q, k) => `<div class="mach"><span>${esc(b.designs[q.key].name)}${q.repeat > 1 ? ' × ' + q.repeat : ''}<br><small class="note">${q.blocked ? 'waiting for materials or a missing skill' : q.started ? fmt(q.left, 1) + ' person-days left' : 'waiting'}${b.jobs.craft ? '' : ' · nobody is assigned to make things'}</small></span><button data-q="${k}">Drop</button></div>`).join('') : '<p class="note">Empty.</p>';
  $('bQueue').querySelectorAll('[data-q]').forEach(x => x.onclick = () => { const q = b.queue.splice(+x.dataset.q, 1)[0]; if (q && q.started) { R.litC[b.camp] += q.Cheld; b.C -= q.Cheld; } refreshBand(true); });
  const cs = Object.entries(CAPS).map(([k, n]) => [k, n, caps[k] || 0]).filter(c => c[2] > 0).sort((a, c) => c[2] - a[2]);
  $('bCaps').innerHTML = cs.length ? cs.map(([k, n, v]) => `<div class="cap"><span>${n}</span><div class="bar"><i style="width:${v}%;background:var(--fire)"></i></div><output>${v}</output></div>`).join('') : '<p class="note">Bare hands only.</p>';
}
// the things they made, and how many they should keep. What a method gives is asked for from the method itself
function refreshMade(b) {
  const L = Object.entries(b.designs).filter(([k, d]) => (b.items[k] || 0) >= 1 || d.made).map(([k, d]) => { const t = d.tq && (b.techs || []).find(t => t.id === d.tq), on = t && tqAccepted(t), main = t ? tqMain(b, t) : []; return { k, d, t, on, by: t && (!on || !main.includes(k)), dup: t && main.indexOf(k) > 0, n: t && main[0] === k ? tqHas(b, t) : b.items[k] || 0 }; })
    .filter(x => !x.dup && (x.n >= 1 || !x.by)).sort((x, y) => !!x.by - !!y.by || (y.n >= 1) - (x.n >= 1));
  const row = ({ k, d, t, on, by, n }) => { const use = usesOf(d.props), left = Math.round(Math.max(0, (n - (d.wear || 0)) * use)), st = t ? on ? by ? '' : tqWork(R, b, t) : 'The council has not accepted this way of making it yet.' : d.agreed ? '' : b.talks.some(t => t.key === k) ? 'still being talked over' : 'not agreed yet';
    return `<div class="wish"><i class="wi" data-ic="${esc(k)}" data-s="34"></i><span><b>${esc(d.name)}</b> <span class="cnt">${fmt(Math.floor(n))}</span>${st ? `<small>${esc(st)}</small>` : ''}<small title="${esc(`each survives about ${use} uses`)}${n > 0 ? `; ${esc(`${left} uses left in what you hold`)}` : ''}">${esc(capLine(d.props.caps))}</small></span>${by ? '' : `<button data-k="${esc(k)}" data-d="-1" aria-label="keep fewer">−</button><output title="How many to keep"${t ? ' class="kw"' : ''}>${t ? tqKeepWord(t) : d.keep || 0}</output><button data-k="${esc(k)}" data-d="1" aria-label="keep more">+</button>`}</div>`; };
  if (!htmlIf($('bMade'), L.length ? L.map(row).join('') : '<p class="note">Nothing yet. Your people have bare hands, a few stones and sticks.</p>')) return; icons($('bMade'));
  $('bMade').querySelectorAll('[data-k]').forEach(x => x.onclick = () => { const d = b.designs[x.dataset.k], t = d.tq && b.techs.find(t => t.id === d.tq); if (t) { tqAsk(t, +x.dataset.d); return refreshMade(b); }
    d.keep = Math.max(0, Math.min(30, (d.keep || 0) + +x.dataset.d)); if (!d.agreed && d.keep > 0 && !b.talks.some(t => t.key === x.dataset.k)) b.talks.push({ key: x.dataset.k, left: talkDays(d.design), repeat: 0 }); refreshBand(true); }); }
function refreshTile() {
  const i = ui.sel, b = R.band; if (i < 0) { $('pTile').innerHTML = '<p class="note">Click any tile on the map.</p>'; return; }
  if (!fog().explored[i]) { $('pTile').innerHTML = `<h3>Unexplored</h3><p class="note">${fmt(dist(R, i, b.camp), 1)} tiles from camp. Nobody in the band has been here yet. Move camp toward it to find out what lies there.</p>`; return; }
  const S = R.S, row = (a, v, u) => `<tr><td>${a}</td><td class="n">${v}</td><td>${u}</td></tr>`;
  const tags = tileTags(R, i), kind = R.type[i] === 1 ? 'Sea' : isLake(i) ? 'Lake' : R.type[i] === 2 ? 'River' : isBrook(i) ? (waterChains().some(c => c.spring && c.tiles[0] === i) ? 'A spring' : 'A brook') : R.marsh && R.marsh[i] ? 'A bog: sodden ground and dark pools' : R.cave[i] ? 'A cave in the rock' : R.field[i] ? 'Sown field' : R.bioC[i] > 20 ? 'Woodland' : R.bioC[i] > 5 ? 'Scrub and young trees' : 'Open ground';
  let h = `<h3>${kind}</h3><p class="note">${fmt(dist(R, i, b.camp), 1)} tiles from camp · ${R.elev[i] < .2 ? 'low ground' : R.elev[i] < .45 ? 'rolling ground' : R.elev[i] < .7 ? 'up on the hills' : 'high up in the rocks'}${R.burn[i] ? ' · <b style="color:var(--fire)">on fire</b>' : ''}${i === b.camp ? ' · your camp' : ''}</p>`;
  if (R.others) for (const o of R.others) if (o.camp === i && o.pop > 0 && !o.trek) h += `<p>${o.met ? `<b>${esc(o.name)}</b> live here.` : '<b>Strangers</b> live here.'} ${o.fed < .7 ? 'They look hungry.' : 'They look well fed.'}</p>`;
  if (fog().seen[i]) for (const p of R.preds) if (p.idx === i) h += `<p class="note" style="color:var(--bad)"><b>${esc(PREDS[p.kind].name)}</b> here${p.hunger > .6 ? ', hungry' : ''}. ${esc(PREDS[p.kind].hint)}</p>`;
  { const t = b.tiles && b.tiles[i]; if (t && t.used) h += `<p class="note">Its covers have sheltered ${fmt(t.used)} nights of sleep so far${t.wear ? ` and are ${Math.round(t.wear * 100)}% of the way to the next one wearing through` : ''}. The more people sleep under them, the faster they wear.</p>`; }
  if (R.cave[i]) h += `<p class="note" style="color:var(--ink)">${CAVE_MADE[R.cave[i]]}</p>`;
  else if (R.lime && R.lime[i] && R.type[i] === 0) h += `<p class="note">The rock here is pale, and rain slowly eats it away. Ground like this can hide caves.</p>`;
  if (R.cave[i]) h += `<p class="note" style="color:var(--ink)">Dry shelter for the whole band, and a fire inside stays lit in the rain. Move camp here to use it.</p>`;
  if (R.flat && R.flat[i] === 2) h += `<p class="note" style="color:var(--ink)">A big flat stone. A good place to work things with your hands: blows land where they are aimed, and things can be pressed and ground on it.</p>`;
  if (R.type[i] === 2 || isBrook(i)) h += `<p class="note" style="color:var(--ink)">${waterStory(i)}</p>`;
  const tree = ui.tree && dist(R, ui.tree[0], i) < 5 && R.tr.st[treeAt(...ui.tree)] ? { q: treeAt(...ui.tree), i: ui.tree[0], s: ui.tree[1], st: R.tr.st[treeAt(...ui.tree)] } : null; // the tree that was clicked
  if (tree) { const nm = treeName(R, tree.q), can = fellCan(tree), why = can && fellNo(tree); h += `<div class="row" style="border-left:3px solid #7fa85a;padding:2px 0 4px 10px;margin:6px 0;display:block"><b>${esc(nm[0].toUpperCase() + nm.slice(1))}</b><p class="note" style="margin:2px 0 6px">${esc(treeSays(R, tree.q))}</p>${can ? `<button id="aFell" ${why ? 'disabled' : ''}>${esc(fellSay(tree.i, tree.s))}</button>${why ? `<small> (${esc(why)})</small>` : ''}` : ''}</div>`; }
  if (R.type[i] === 0 && !R.field[i]) h += `<p class="note" title="Observer instruments: ${fmt((1 - R.picked[i]) * 100)}% of wild food left">Wild food for foragers: ${esc(plentyWords(1 - R.picked[i], 1))}.</p>`;
  if (R.type[i] === 0) {
    const can = Object.keys(GATHER).filter(k => tags.includes(GATHER[k].src) && growsHere(R, k));
    if (R.bioC[i] > 8 && typeof woodsHere === 'function') h += `<p class="note"><b>Trees:</b> ${woodsHere(R, i).join(', ')}</p>`;
    if (R.srcs) h += srcTileHtml(i); else h += `<h3>What could be taken here</h3>` + (can.length ? `<ul class="takes">${can.map(k => { const g = GATHER[k], need = g.need ? Object.entries(g.need).map(([c, v]) => `${CAPS[c].toLowerCase()} ${v}+`).join(', ') : ''; return `<li><b>${RAW[k].name}</b>${need ? ` <small>needs ${need}${g.slow ? ' (slow by hand)' : ''}</small>` : ''}</li>`; }).join('')}${R.herbC[i] > .2 ? '<li><b>Food plants</b> <small>roots, leaves, seeds in season</small></li>' : ''}${R.bioC[i] > 15 ? '<li><b>Nuts and berries</b> <small>in late summer and autumn</small></li>' : ''}</ul>` : '<p class="note">Nothing much.</p>');
    h += lensTileHtml(R, b, i);
    h += `<details class="obs"><summary>${gi('ufo')} <span>Observer instruments</span></summary><p class="note">Your people know nothing of this.</p><table>${row('Trees and shrubs (carbon)', fmt(R.bioC[i], 1), 'tC')}${row('Grasses and herbs', fmt(R.herbC[i], 2), 'tC')}${row('Dead wood and litter', fmt(R.litC[i], 2), 'tC')}${row('Soil organic carbon', fmt(R.somC[i], 1), 'tC')}${row('Plant-available nitrogen', fmt(R.minN[i], 1), 'kg')}${row('Soil water', fmt(R.soilW[i]), 'mm')}${row('Groundwater', fmt(R.gw[i]), 'mm')}${row('Rain today', fmt(R.fRain[i], 1), 'mm')}</table></details>`;
    const t = b.tiles[i]; if (t) h += `<h3>Put here by your people</h3><p>${Object.entries(t).filter(([k]) => k !== 'C' && t[k] > 0).map(([k, v]) => `${fmt(v)} ${esc(k === 'mat' ? 'woven or hide covers' : itemName(k))}`).join(', ') || 'nothing'}</p>${i === b.camp ? `<p class="note">Shelter here: ${b.shelter || 0} sleeping places. Shelters are designed at the workbench (big work), accepted by the council and then built here. Six or more stones around a fire keep it from wind and rain.</p>` : ''}`;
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
  } else if (R.type[i] === 2) h += `<p>${gi('wave')} ${isLake(i) ? 'Still water here' : 'The river here: ' + esc(riverWords(R, i))}.</p><p>${gi('fish')} Fish: ${esc(plentyWords(R.fishC, R.fish0))}.</p>${trSay(R.band, i)}<details class="obs"><summary>${gi('ufo')} <span>Observer instruments</span></summary><table>${row('Water flowing', fmt(R.sw[i]), 'mm')}${row('Fish in the whole valley', fmt(R.fishC * 1000), 'kgC')}</table></details>`;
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
  on('aMove', () => askMove(i));
  on('aDig', () => { b.orders.push({ kind: 'dig', idx: i }); toast('Gatherers will dig here.'); });
  on('aPlant', () => { toast(plantField(R, b, i) || 'Seeds planted.'); ui.dirty = true; refreshTile(); });
  on('aFell', () => fellOrder(...ui.tree));
  on('aTake', () => { const d = dist(R, i, b.camp); if (d > 20) return toast('Too far to carry a burning brand home (20 tiles).'); if ((b.items.stick || 0) < 1) return toast('You need a stick to carry it.'); useItem(b, 'stick', 1); R.co2[airOf(R, i)] += RAW.stick.C; b.fire.lit = true; if (!b.known.fireFound) { b.known.fireFound = 1; msg(R, 'A burning branch carried home from the wildfire. Now it must never go out.', 'good'); } toast('Fire carried home. Keep it fed with wood.'); refreshTile(); });
}
function refreshLedger(force) { refreshHub(force); }
function ledgerHtml() {
  const d = drift(R, planet), L = R.log, o = R.total0;
  const ok = (v, tol) => Math.abs(v) < tol ? '<span style="color:var(--good)">balanced</span>' : `<span style="color:var(--bad)">${v.toExponential(1)}</span>`;
  const row = (n, a, b2, c, e, f) => `<tr><td>${n}</td><td class="n">${a}</td><td class="n">${b2}</td><td class="n">${c}</td><td class="n">${e}</td><td class="n">${f}</td></tr>`;
  let h = `<h3>Conservation check</h3><p class="note">Every stick, root and animal your people take comes out of a store on the map. Eating and burning return the carbon to the air above camp.</p><div class="scroll"><table><tr><th>Element</th><th class="n">Start</th><th class="n">+ In</th><th class="n">− Out</th><th class="n">Now</th><th class="n">Check</th></tr>`;
  h += row('Water', fmt(o.W / 1e6, 2) + 'M', fmt(L.W.in / 1e6, 2) + 'M', fmt(L.W.out / 1e6, 2) + 'M', fmt(d.t.W / 1e6, 2) + 'M', ok(d.W, 1));
  h += row('Carbon', fmt(o.C / 1e3) + 'k', fmt(L.C.in, 1), fmt(L.C.out, 1), fmt(d.t.C / 1e3) + 'k', ok(d.C, .01));
  h += row('Nitrogen', fmt(o.N / 1e6, 2) + 'M', fmt(L.N.in / 1e3, 1) + 'k', fmt(L.N.out / 1e3, 1) + 'k', fmt(d.t.N / 1e6, 2) + 'M', ok(d.N, 1));
  const b = R.band; h += `</table></div><h3>The band's carbon</h3><table><tr><td>Held in food, materials and things made</td><td class="n">${fmt(b.C * 1000, 1)} kgC</td></tr><tr><td>Game animals in the valley</td><td class="n">${fmt(R.herds.reduce((a, h2) => a + h2.C, 0) * 1000)} kgC</td></tr><tr><td>Birds</td><td class="n">${fmt(birdsC(R) * 1000, 1)} kgC</td></tr><tr><td>Fish in the rivers</td><td class="n">${fmt(R.fishC * 1000)} kgC</td></tr></table>`;
  return h;
}

// ------------------------------------------------------------- fireside: ideas, know-how, unknown finds
function refreshTalk(force) {
  const b = R.band, el = $('pTalk'); if (!b) return;
  const pw = councilPower(b);
  const sig = JSON.stringify([b.camp, (b.questions || []).map(q => q.need + (q.answered ? 1 : 0)).join(), (b.samples || []).length, b.tries, b.nextMeet, b.needs && Math.round(b.needs.all * 20), b.pending && b.pending.k, (b.tried || []).length && b.tried[0].day + b.tried[0].v, b.talks.map(t => Math.ceil(t.left * 4)), Object.keys(b.know.who), b.fire.lit, adults(b), expMaterials(b), (b.kilns || []).map(k => k.built), b.people.map(p => p.enl ? Object.keys(p.enl).length : 0).join(""), R.day - (b.metDay ?? -1e9) < TICKS_PER_DAY / 2]);
  if (!force && el.dataset.sig === sig) return; el.dataset.sig = sig;
  let h = `<button class="cxminib" id="cMiniB" title="Join the council around the fire"><canvas id="cMini"></canvas><span>${(b.tries || 0) > 0 ? (R.day - (b.metDay ?? -1e9) < TICKS_PER_DAY / 2 ? 'The band is gathered: join the council' : `${b.tries} ${b.tries === 1 ? 'topic is' : 'topics are'} still waiting: gather the council`) : 'Next council ' + meetWhen(R, b)}</span></button>`;
  h += `<div class="council"><div class="clab"><span>Strength of the council</span><b>${pw > 1.6 ? 'strong' : pw > 1 ? 'lively' : pw > .6 ? 'quiet' : 'weak'}</b></div><div class="bar"><i style="width:${Math.min(100, pw / 2.25 * 100)}%;background:var(--fire)"></i></div><p>${adults(b)} adults sit together ${b.fire.lit ? 'around the fire. The fire keeps them talking late, so ideas come and are agreed faster.' : 'in the dark. A fire would keep them talking longer, so ideas would come and be agreed faster.'}</p></div>`;
  const sm = (b.samples || []).filter(x => matState(b, x.k) === 1);
  const oq = (b.questions || []).filter(q => !q.answered);
  if (oq.length) h += `<div class="council"><div class="clab"><span>On people's minds</span><b>${oq.length === 1 ? 'one question' : oq.length + ' questions'}</b></div>${oq.map(q => `<p class="try"><b>${esc(q.who)}</b> keeps asking: "${esc(needQuestion(q.need))}"</p>`).join('')}<p class="note">An open question makes the band think harder at each gathering.</p></div>`;
  h += `<button id="cLab" class="primary wide">Gather the council</button><p class="note" style="margin:6px 0 0">${(b.tries || 0) > 0 ? `<b style="color:var(--ink)">${b.tries} of ${b.triesMax || b.tries} topics left</b> for this council.` : '<b style="color:var(--ink)">The council has ended: they talked well and will sleep on it.</b>'} Next council ${meetWhen(R, b)}. At the council the band talks over what was brought back and decides what to keep and who makes it.</p>`;
  if (sm.length) h += `<h3 style="margin-top:14px">Brought back to show</h3>` + sm.map(x => `<p class="try"><b>${esc(x.who || 'Someone')}</b> brought back ${esc(SAMPLE[x.k].look)}. <a href="#" data-sm="${x.k}">Talk it over</a></p>`).join('');
  const lt = (b.tried || [])[0]; if (lt) h += `<p class="try ${lt.k ? 'hit' : ''}" style="margin-top:10px">${lt.k ? '<b>Discovery!</b> ' : `<b>${esc(lt.who)}</b>: `}${esc(lt.text || '')}</p>`;
  h += `<h3>Being talked over</h3>` + (b.talks.length ? b.talks.map((t, k) => `<div class="mach"><span>${esc(b.designs[t.key].name)}<br><small class="note">${k ? 'waiting its turn' : `${dur(Math.max(0, t.left / Math.max(.1, pw * .8)))} of talk left`}</small></span><button data-dt="${k}">Drop</button></div>`).join('') : '<p class="note">Nothing.</p>');
  el.innerHTML = h;
  if ($('cMake')) $('cMake').onclick = () => openMake();
  el.querySelectorAll('[data-cc]').forEach(x => x.onclick = e => { e.preventDefault(); const why = agreeConcept(R, b, x.dataset.cc); if (why) toast(why); else openMake(x.dataset.cc); refreshPanels(true); });
  $('cMiniB').onclick = () => openLab(); requestAnimationFrame(() => $('cMini') && drawCircleScene($('cMini'), b));
  $('cLab').onclick = () => openLab(); el.querySelectorAll('[data-tq]').forEach(x => x.onclick = e => { e.preventDefault(); openTech(+x.dataset.tq); });
  el.querySelectorAll('[data-sm]').forEach(x => x.onclick = (e) => { e.preventDefault(); openLab(); labDiscuss(x.dataset.sm); });
  el.querySelectorAll('[data-fi]').forEach(x => x.onclick = () => { b.ideas.splice(+x.dataset.fi, 1); refreshTalk(true); });
  el.querySelectorAll('[data-dt]').forEach(x => x.onclick = () => { b.talks.splice(+x.dataset.dt, 1); refreshTalk(true); });
}
function refreshFinds(force) {
  const b = R.band, el = $('pFinds'), fk = Object.keys(b.finds).filter(f => FINDS[f]);
  const sig = JSON.stringify([fk.map(k => { const e = b.finds[k]; return [k, e.n, Object.keys(e.tests).length, e.known, e.shun, (e.tried || []).length]; }), (b.tasting || []).length]);
  if (!force && el.dataset.sig === sig) return; el.dataset.sig = sig;
  const row = f => { const F = FINDS[f], e = b.finds[f], run = TASTE[f] && tsRun(b, f), notes = (e.tried || []).slice(-3).map(x => `<li><b>${esc(x.who)}:</b> ${esc(x.t)}</li>`).concat(Object.entries(e.tests).map(([t, r]) => `<li>${esc(TESTS[t])}: ${esc(r)}</li>`));
    return `<div class="find"><div class="fhead"><i data-ic="f:${f}" data-s="34"></i><span><b>${esc(F.look)}</b>${e.n >= 1 ? ` × ${fmt(e.n)}` : ''}${e.known ? `<br><span style="color:var(--good)">${esc(F.use)}</span>${e.who ? ` <small class="note">(${esc(e.who)} found out)</small>` : ''}` : e.shun ? '<br><small class="note">Everyone leaves it alone.</small>' : ''}</span></div>${notes.length ? `<ul>${notes.join('')}</ul>` : ''}${e.known ? '' : run ? `<button data-ts="${f}">${esc(run.who)} is trying it. Wait and see.</button>` : TASTE[f] ? `<button class="primary" data-ts="${f}">${F.food ? 'Find out if it can be eaten' : 'Find out what it does'}</button>` : `<button data-tb="${f}">Try it on the workbench</button>`}</div>`; };
  el.innerHTML = `<p class="note">Foragers bring back things nobody understands. What grows can be tasted, with care. Stones show what they are when they are struck or rubbed on the workbench.</p>${fk.length ? fk.map(row).join('') : '<p class="note">Nothing strange found yet. Foragers turn up new things now and then.</p>'}`;
  icons(el); el.querySelectorAll('[data-ts]').forEach(x => x.onclick = () => openTaste(x.dataset.ts)); el.querySelectorAll('[data-tb]').forEach(x => x.onclick = () => openTech());
}
const TECH_EXTRA = { string: 'The bow', needle: 'Sewing with a needle', haft: 'The axe on a handle', fletch: 'Feathers on the arrow', plumes: 'Wearing feathers', fishtrap: 'Fish traps', fatBoil: 'Boiling fat out of bones', tar: 'Birch tar', cross: 'Mounting a head crosswise', smoke: 'Smoking food', dry: 'Drying food', pit: 'Burying food in pits', sow: 'Planting what they eat', seedmeal: 'Grinding seed into meal', poultice: 'Resin on wounds', tea: 'Willow bark tea', bandage: 'Binding wounds', paint: 'Painting with ochre', ornament: 'Bone ornaments', rhythm: 'Rhythm and song', draft: 'Air makes fire hotter', blowpipe: 'Blowpipes', tube: 'Clay pipes', bellows: 'Hide bellows', charcoal: 'Making charcoal', smelt: 'Smelting copper' };
function techName(k) { if (k.startsWith('f:')) return techName0(k); if (k.startsWith('use:')) return USES[k.slice(4)].name; return TECH_EXTRA[k] || (OPS[k] || JOINTS[k] || { name: k }).name; }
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
  if (src.launch) { g.strokeStyle = '#8a5c33'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(hx - 6, 40); g.quadraticCurveTo(hx + 26, 95, hx - 6, 150); g.stroke(); g.strokeStyle = '#e6d8b0'; g.lineWidth = 1; g.beginPath(); g.moveTo(hx - 6, 40); g.lineTo(hx - 6, 150); g.stroke(); }
  else if (src.throw || src.pierce) { g.strokeStyle = '#8a5c33'; g.lineWidth = 3; g.beginPath(); g.moveTo(hx - 4, 165); g.lineTo(hx + 6, 14); g.stroke(); const d = b.designs[src.throw || src.pierce]; g.fillStyle = d && d.design.parts.some(p => p.src === 'flint' || p.src === 'pebble') ? '#8f8c84' : '#5a3a20'; g.beginPath(); g.moveTo(hx + 2, 22); g.lineTo(hx + 7, 4); g.lineTo(hx + 10, 22); g.fill(); }
  else if (src.chop || src.dig) { g.strokeStyle = '#8a5c33'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(hx, hy + 8); g.lineTo(hx + 4, hy - 44); g.stroke(); const d = b.designs[src.chop || src.dig]; if (d && d.design.cross) { g.fillStyle = '#8f8c84'; g.beginPath(); g.moveTo(hx - 8, hy - 50); g.lineTo(hx + 16, hy - 46); g.lineTo(hx + 14, hy - 38); g.lineTo(hx - 6, hy - 40); g.fill(); } }
  else if (src.cut || src.scrape) { g.fillStyle = '#8f8c84'; g.beginPath(); g.moveTo(hx - 2, hy); g.lineTo(hx + 9, hy - 10); g.lineTo(hx + 6, hy + 3); g.fill(); }
}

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
    const wear = { sewn: '#a9713f', cloak: '#c49a6a', mat: '#b8a26a', raw: '#6e4a30', grass: '#c9b27a', loin: '#6a4a30' }[L.wear];
    if (L.wear === 'cloak' || L.wear === 'raw' || L.wear === 'sewn') { g.fillStyle = wear; g.beginPath(); g.moveTo(x - s * .7, y - s * 2.1); g.lineTo(x + s * .8, y - s * 2.1); g.lineTo(x + s * .9, y - s * .2); g.lineTo(x - s * .9, y - s * .2); g.fill(); }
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
// ------------------------------------------------------------- loop
$('duskGo').onclick = () => { $('dusk').classList.remove('on'); ui.wasSpeedL = ui.duskSpeed || 1; openLab(); ui.wasSpeedL = ui.duskSpeed || 1; };
$('duskNo').onclick = () => { $('dusk').classList.remove('on'); cAmong(R, R.band); refreshPanels(true); setSpeed(ui.duskSpeed || 1); };
function duskShow(n) { ui.duskN = n; $('duskT').textContent = `The band gathers around the ${R.band.fire.lit ? 'fire' : 'cold hearth'}. They can talk over ${n} ${n === 1 ? 'thing' : 'things'} tonight.`; $('dusk').classList.add('on'); }
$('duskAuto').onchange = e => { ui.duskAuto = e.target.checked; };
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.25, (now - (ui.last || now)) / 1000); ui.last = now;
  if (now - (ui.mileT || 0) > 700) { ui.mileT = now; if (typeof mileWatch === 'function') mileWatch(); }
  const busy = !!ui.crossing || $('planet').classList.contains('on') || $('mf').classList.contains('on') || $('gs').classList.contains('on') || $('tq').classList.contains('on') || $('lab').classList.contains('on');
  const guard = (k, f) => { try { f(); } catch (e) { showErr(k, e); } }; // if one part fails, the rest of the game keeps running and the error is shown
  if (R && R.lastErr) { showErr('day', R.lastErr); R.lastErr = null; }
  if (R && ui.speed > 0 && !busy && !(R.band && R.band.gone)) guard('time', () => {
    ui.acc += dt * SPEEDS[ui.speed]; let n = 0; if (ui.skip && R.band) { if (R.day >= (R.band.nextMeet || 0) || R.band.metDay === R.day) ui.skip = false; else ui.acc = Math.max(ui.acc, Math.min(48, R.band.nextMeet - R.day)); } // skipping to the council: whole hours pass each frame
    while (ui.acc >= 1 && n < 64) { const d0 = R.day; try { stepDay(R, planet); } catch (e) { if (R.day === d0) R.day++; showErr('day', e); } ui.acc -= 1; n++; if (landWatch()) break; } // the clock always moves on
    if (n) ui.dirty = true;
    const b = R.band; // at dusk the band sits down at the fire: a calm moment to join the council
    if (b && b.metDay != null && b.metDay !== ui.seenMeet) { ui.seenMeet = b.metDay; const news = cTopics(R, b).filter(x => !(ui.duskSeen = ui.duskSeen || {})[x.id]); for (const x of news) ui.duskSeen[x.id] = 1; if ((b.tries || 0) > 0 && news.length && !ui.duskAuto) { ui.duskSpeed = ui.speed; setSpeed(0); duskShow(news.length); } else cAmong(R, b); }
  });
  if (R && R.band && !busy) guard('people', () => { stepMeets(dt); stepPeople(dt); stepAnimals(dt); stepWild(dt); stepBirds(dt); stepStrangers(dt); });
  if (R && now - (ui.heroT || 0) > 90) { if ($('lab').classList.contains('on')) { ui.heroT = now; guard('council', () => drawCircleScene($('lHero'), R.band)); } }
  if (R && !busy && now - (ui.drawn || 0) > 40) { ui.drawn = now; guard('map', () => drawIso(now)); }
  if (R && now - ui.panelT > 500 && !busy) { ui.panelT = now; guard('panels', () => refreshPanels()); }
}
addEventListener('resize', () => { if ($('planet').classList.contains('on')) drawPlanet(); });
new ResizeObserver(() => { if ($('planet').classList.contains('on')) drawPlanet(); }).observe(pcan);
drawPlanet(); setLegend();
window.__game = { get R() { return R; }, get planet() { return planet; }, get ui() { return ui; }, cam, centerOn, openTech, closeTech, renderTech, tqPlay, setArea, selectVillager, openShelter, renderShelter };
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
  // the dark lies over everything in a small layer of its own; every light takes a piece out of it, so what it falls on keeps its colours
  const S = R.S, b = R.band, L = [], K = 4, w = Math.ceil(W / K), h = Math.ceil(H / K), light = (px, py, r, a, c = '255,150,60') => { if (px > -r && py > -r && px < W + r && py < H + r) L.push([px, py, r, a, c]); }, glow = (i, r, a) => { const [cx, cy] = iso(i % S + .5, ((i / S) | 0) + .5, i); light(cx, cy, r, a); };
  if (b && b.fire.lit && !b.trek) glow(b.camp, z * (2.5 + .12 * Math.sin(t * 7) + .06 * Math.sin(t * 17)), 1);
  if (b) for (const k of b.kilns || []) if (k.built && k.last && R.day - k.last.day < 1) glow(k.tile, z * 1.6, .85);
  for (let i = 0; i < R.N; i++) if (R.burn[i]) glow(i, z * 1.4, .7);
  nlLights(light, z, t); const D = drawNight.c || (drawNight.c = document.createElement('canvas')); if (D.width !== w || D.height !== h) { D.width = w; D.height = h; } const q = D.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, w, h); q.fillStyle = `rgba(8,13,42,${.68 * d})`; q.fillRect(0, 0, w, h); q.globalCompositeOperation = 'destination-out';
  for (const [x, y, r, a] of L) { const X = x / K, Y = y / K, r2 = r / K; q.save(); q.translate(X, Y); q.scale(1, .72); const e = q.createRadialGradient(0, 0, 0, 0, 0, r2); e.addColorStop(0, `rgba(0,0,0,${.95 * a})`); e.addColorStop(.35, `rgba(0,0,0,${.72 * a})`); e.addColorStop(.7, `rgba(0,0,0,${.24 * a})`); e.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = e; q.fillRect(-r2, -r2, r2 * 2, r2 * 2); q.restore(); }
  g.save(); g.imageSmoothingEnabled = true; g.drawImage(D, 0, 0, w * K, h * K); g.globalCompositeOperation = 'lighter';
  for (const [x, y, r, a, c] of L) { const e = g.createRadialGradient(x, y, 1, x, y, r * .8); e.addColorStop(0, `rgba(${c},${.2 * a * d})`); e.addColorStop(.5, `rgba(${c},${.07 * a * d})`); e.addColorStop(1, `rgba(${c},0)`); g.fillStyle = e; g.fillRect(x - r, y - r, r * 2, r * 2); }
  g.restore(); nlTorches(g, z, t, d);
  fbNight(g, z, t, d);
  // fires shine through the dark; not over someone who stands before them
  if (b && b.fire.lit && !b.trek) { const [ux, uy] = firePos(), [px, py] = footAt(ux, uy), sm = b.fire.smoke || 0; if (!b.people.some(p => p.v && p.v.x + p.v.y > ux + uy && p.v.x + p.v.y < ux + uy + .75 && Math.abs(p.v.x - p.v.y - ux + uy) < .28)) { g.save(); g.globalAlpha = Math.min(1, d * 1.1); flame(g, px, py - z * .03, z * .42 * (1 - .45 * sm), t, { sparks: 1 }); if (campRing(b)) fireFront(g, px, py, z, t); g.restore(); } }
}
function epochHtml(b) {
  if (!b || typeof epochOf !== 'function') return '';
  const e = b.epoch || epochOf(R, b), nm = { food: 'Food surplus', materials: 'Materials', movement: 'Movement', knowledge: 'Knowledge', organisation: 'Organisation' };
  return `<p><b>${esc(e.line)}</b></p><div class="council">${Object.keys(nm).map(k => `<div class="cap"><span>${nm[k]}</span><div class="bar"><i style="width:${fmt(e.P[k] / (e.P[k] + 12) * 100)}%;background:var(--fire)"></i></div></div>`).join('')}<p class="note">No single invention starts a new age. Your people are described by how they live and by what they are strong in.</p></div>`;
}
// a small red note at the bottom when something breaks, so it can be reported (each different error once)
function showErr(k, e) { const m = `${k}: ${e && e.message || e} ${(e && e.stack || '').split('\n')[1] || ''}`.trim(); ui.errs = ui.errs || new Set(); if (ui.errs.has(m)) return; ui.errs.add(m); console.error(e);
  let el = $('errBar'); if (!el) { el = document.createElement('div'); el.id = 'errBar'; el.style.cssText = 'position:fixed;left:8px;right:8px;bottom:8px;z-index:99;background:#5a1e16;color:#ffd9cc;border:1px solid #c0563c;border-radius:8px;padding:6px 10px;font:12px/1.35 monospace;max-height:30vh;overflow:auto'; el.onclick = () => el.remove(); document.body.appendChild(el); }
  el.insertAdjacentHTML('beforeend', `<div>⚠ ${esc(m.slice(0, 300))}</div>`); }
}
