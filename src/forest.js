// ------------------------------------------------------------- how the trees look
// Every tree on the map is one of the living trees of trees.js: its kind, its size, its season and its fate are what you see.
// The pictures come from baked.js (grown in 3D by tools/bake-trees): the wood, and the leaves as light only. Here the leaves get
// their colour, so one picture gives fresh spring green, summer, the turning of autumn, bare winter wood, snow and dead trees.
// ramp: from the deepest shade to the leaf in full sun. aut: the same in autumn. h: how tall this kind grows next to the others
const TREE_LOOK = {
  oak:     { h: .92, ramp: ['#17302a', '#27502f', '#467a35', '#86a846', '#d2d271'], aut: ['#3a2418', '#7a4422', '#b06a2c', '#d99a48', '#f0cf84'], pace: .8 },
  lime:    { h: 1.0, ramp: ['#1c3a2a', '#2f6132', '#5a8f3a', '#9cbf52', '#e0df86'], aut: ['#4a3a18', '#8f7420', '#cda52e', '#efcf54', '#fbeea0'], pace: .35 },
  ash:     { h: 1.02, ramp: ['#23412f', '#3d6d3a', '#6c9a47', '#aac763', '#e6e596'], aut: ['#3c4420', '#7c8230', '#b9b443', '#ded669', '#f6f2ae'], pace: .2 },
  birch:   { h: .92, ramp: ['#2c4a2c', '#4d7c35', '#80ac45', '#bdd263', '#f0ea9a'], aut: ['#57421a', '#a87b1e', '#e0ad2f', '#f6d55a', '#fdf0a8'], pace: .1 },
  willow:  { h: .84, ramp: ['#2c4638', '#4c7046', '#7f9d5a', '#b9c980', '#ecebb4'], aut: ['#44482a', '#8a8638', '#bfb24c', '#dfd57c', '#f3efb9'], pace: .7 },
  holmoak: { h: .84, ever: 1, ramp: ['#16291f', '#26432c', '#456538', '#7c8c4e', '#bdbd7c'] },
  fig:     { h: .92, ever: 1, ramp: ['#143325', '#1f5230', '#3a7d3a', '#7cab4c', '#cbd57c'] },
  stonepine: { h: 1.0, ever: 1, ramp: ['#132b26', '#1f4a34', '#3c7040', '#7a9a4e', '#c4c878'] },
  pine:    { h: 1.1, ever: 1, ramp: ['#14302c', '#22503c', '#417547', '#7f9d54', '#c8cb80'] },
  spruce:  { h: 1.16, ever: 1, ramp: ['#0f2628', '#1a4038', '#336048', '#648758', '#a9b87c'] },
  palm:    { h: 1.0, ever: 1, ramp: ['#1d3a22', '#346a2c', '#639638', '#a6c050', '#e8e08a'] },
  hazel:   { h: .5, shrub: 1, ramp: ['#1f3d22', '#37672d', '#659639', '#a5c053', '#e4e088'], aut: ['#4a3c1a', '#8a7426', '#c2a136', '#e2c85c', '#f4e9a4'], pace: .3 },
  elder:   { h: .48, shrub: 1, ramp: ['#1d3b27', '#336434', '#5c9042', '#99b95c', '#dcdc90'], aut: ['#3c2c2c', '#74504a', '#a67a58', '#cfa978', '#eed8ae'], pace: .5 },
};
const TREE_TALL = 1.84; // tiles high on the map: a full-grown one stands about six people tall
const FRESH = ['#4f7434', '#86b04a', '#b7da6c', '#dbee94', '#f4fac8'], WITHER = ['#3a2c1c', '#6b5230', '#94764a', '#b89c6c', '#d8c49a'];
const FOREST = { m: new Map(), img: {}, left: 1, px: 0 };
const hexRGBf = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
if (typeof BAKED_TREES !== 'undefined') { const done = () => { if (--FOREST.left === 0) ui.staticV = (ui.staticV || 0) + 1; }; for (const k in BAKED_TREES) for (const c of 'wl') { FOREST.left++; const im = FOREST.img[k + c] = new Image(); im.onload = im.onerror = done; im.src = BAKED_TREES[k][c]; } done(); } // decode them all at the start, draw again once they are ready
// ---- what a tree wears today: s summer, p first leaves, a b c turning, full and falling, w bare, d dead, x burnt, v withered; + for snow
const mildWinter = () => { const c = R.climate; return !!c && c.baseT - (c.amp || 10) > 9; }; // where it never gets cold the leaves stay on
function treeWear(sp, h) { const L = TREE_LOOK[sp], snow = R.T < 0 ? '+' : ''; if (L.ever || mildWinter()) return 's' + snow; if (R.T < 0 && R.climate && R.climate.baseT < 4) return 'w+';
  const d = R.day % 360, a = d - 184 - (L.pace || 0) * 26 - h * 18, p = d + 14 - (L.pace || 0) * 18 - h * 14; return (d < 100 ? p < 0 ? 'w' : p < 22 ? 'q' : p < 44 ? 'p' : 's' : a < 0 ? 's' : a < 14 ? 'a' : a < 34 ? 'b' : a < 52 ? 'c' : 'w') + snow; }
const mixRamp = (A, B, t) => A.map((c, k) => { const a = hexRGBf(c), b = hexRGBf(B[k]); return a.map((v, j) => v + (b[j] - v) * t); });
const WARM = ['#2a3620', '#53662c', '#8a9a3c', '#c2c456', '#ecdf8c'], COOL = ['#0f2c30', '#1c5040', '#3c7a50', '#78a666', '#c2d08e'];
// one tree picture in the colours of the day. { cv: [full, half, quarter…], sh: its shadow, ox, oy: its foot, ph: its height }
// It is made as large as the zoom needs and no larger (lv: 0 full size, 1 half, 2 a quarter…): far away, a whole forest costs little
const TREE_TOP = [.4, .66, .97, 1.2], treeLevel = (D, sp, stage) => clamp(Math.floor(Math.log2(D.ph * 1.15 / (TREE_TOP[stage] * TREE_LOOK[sp].h * TREE_TALL * cam.z * Math.min(2, window.devicePixelRatio || 1)))), 0, 4);
function treePic(sp, stage, v, wear, hue) {
  if (FOREST.left > 0) return null; if (stage < 2 || wear[0] === 'c') hue = 0; const D = BAKED_TREES[`${sp}${stage}_${v}`]; if (!D) return null; const lv = treeLevel(D, sp, stage), q1 = 1 / (1 << lv), key = `${sp}${stage}_${v}${wear}${hue}/${lv}`; let P = FOREST.m.get(key); if (P) { P.at = FOREST.n = (FOREST.n || 0) + 1; return P; }
  const L = TREE_LOOK[sp], W = FOREST.img[`${sp}${stage}_${v}w`], F = FOREST.img[`${sp}${stage}_${v}l`], snow = wear.endsWith('+'), w = wear[0], leafy = !'wdxy'.includes(w);
  const ox = Math.ceil(Math.max(D.wo[0], D.lo[0]) * q1) + 2, oy = Math.ceil(Math.max(D.wo[1], D.lo[1]) * q1) + 2, cw = ox + Math.ceil(Math.max(W.naturalWidth - D.wo[0], F.naturalWidth - D.lo[0]) * q1) + 2, ch = oy + Math.ceil(Math.max(W.naturalHeight - D.wo[1], F.naturalHeight - D.lo[1]) * q1) + 2, ph = D.ph * q1, put = (g, im, o) => { g.imageSmoothingQuality = 'high'; g.drawImage(im, ox - o[0] * q1, oy - o[1] * q1, im.naturalWidth * q1, im.naturalHeight * q1); };
  const mk = (a, b) => { const c = document.createElement('canvas'); c.width = Math.max(1, a); c.height = Math.max(1, b); return c; }, cv = mk(cw, ch), g = cv.getContext('2d', { willReadFrequently: true });
  put(g, W, D.wo);
  if (w === 'd' || w === 'x' || w === 'y') { const I = g.getImageData(0, 0, cw, ch), a = I.data; for (let k = 0; k < a.length; k += 4) { if (!a[k + 3]) continue; const l = (a[k] * .4 + a[k + 1] * .4 + a[k + 2] * .2) / 255; if (w === 'x') { const e = l * (.45 + l * 1.5); a[k] = 15 + e * 150; a[k + 1] = 14 + e * 138; a[k + 2] = 15 + e * 134; } else if (w === 'y') { a[k] = 34 + l * 118; a[k + 1] = 32 + l * 112; a[k + 2] = 31 + l * 108; } else { a[k] = 52 + l * 170; a[k + 1] = 46 + l * 158; a[k + 2] = 40 + l * 140; } } g.putImageData(I, 0, 0); }
  if (leafy) { const f = mk(cw, ch), q = f.getContext('2d', { willReadFrequently: true }); put(q, F, D.lo); const I = q.getImageData(0, 0, cw, ch), a = I.data;
    let C = L.aut && w === 'a' ? mixRamp(L.ramp, L.aut, .5) : L.aut && (w === 'b' || w === 'c') ? mixRamp(L.ramp, L.aut, w === 'b' ? .92 : 1) : w === 'p' || w === 'q' ? mixRamp(L.ramp, FRESH, w === 'q' ? .8 : .5) : w === 'v' ? mixRamp(L.ramp, WITHER, .85) : mixRamp(L.ramp, L.ramp, 0);
    if (hue) { const T = hue === 1 ? WARM : COOL; C = C.map((c, k) => { const t = hexRGBf(T[k]); return c.map((x, j) => x + (t[j] - x) * (w === 's' ? .2 : .08)); }); }
    const lut = new Uint8Array(768); for (let l = 0; l < 256; l++) { const x = l / 255 * (C.length - 1), k = Math.min(C.length - 2, x | 0), t = x - k; for (let j = 0; j < 3; j++) lut[l * 3 + j] = C[k][j] + (C[k + 1][j] - C[k][j]) * t; }
    const thin = w === 'q' ? .62 : w === 'c' ? .56 : w === 'p' ? .3 : w === 'v' ? .3 : 0, cell = Math.max(1.6, ph / 46); // leaves come out, and fall, in tufts
    for (let y = 0, k = 0; y < ch; y++) for (let x = 0; x < cw; x++, k += 4) { if (!a[k + 3]) continue; if (thin) { const e = (vnoise(x / cell, y / cell, 57 + v) * .75 + vnoise(x / cell * 2.3, y / cell * 2.3, 58) * .25 - thin * .8) * 7 + .5; if (e <= 0) { a[k + 3] = 0; continue; } if (e < 1) a[k + 3] *= e; } const l = a[k] * 3; a[k] = lut[l]; a[k + 1] = lut[l + 1]; a[k + 2] = lut[l + 2]; }
    q.putImageData(I, 0, 0); g.drawImage(f, 0, 0); }
  if (snow) { const I = g.getImageData(0, 0, cw, ch), a = I.data, A = new Uint8Array(cw * ch), up = Math.max(2, Math.round(ph / 60)), S = new Float32Array(cw * ch); for (let k = 0; k < A.length; k++) A[k] = a[k * 4 + 3]; // it lies on whatever looks up to the sky
    for (let y = 0, k = 0; y < ch; y++) for (let x = 0; x < cw; x++, k++) { if (A[k] < 40) continue; const p = k * 4, l = (a[p] + a[p + 1] + a[p + 2]) / 765, top = y < up || A[k - up * cw] < 60; S[k] = leafy ? Math.max(top ? .95 : 0, clamp((l - .30) * 3.4, 0, .92) * (vnoise(x / ph * 60, y / ph * 75, 59) > .34 ? 1 : .15)) : top ? .85 : 0; }
    for (let k = 0; k < S.length; k++) if (S[k] > 0) { const p = k * 4, s = S[k]; a[p] += (240 - a[p]) * s; a[p + 1] += (245 - a[p + 1]) * s; a[p + 2] += (250 - a[p + 2]) * s; } g.putImageData(I, 0, 0); }
  P = { cv: [cv], ox, oy, ph, w: cw, h: ch, sp, key }; for (let a = cw, b = ch, k = 0; k < 1 && a > 24; k++) { a = Math.ceil(a / 2); b = Math.ceil(b / 2); const c = mk(a, b), q = c.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(P.cv[k], 0, 0, a, b); P.cv.push(c); }
  { const k = Math.max(1.5, 6 * q1), c = mk(Math.ceil(cw / k) + 4, Math.ceil(ch / k) + 4), q = c.getContext('2d'); q.imageSmoothingQuality = 'high'; for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1], [-1, 0], [0, -1]]) { q.globalAlpha = .4; q.drawImage(P.cv[P.cv.length - 1], 2 + x * .8, 2 + y * .8, cw / k, ch / k); } q.globalAlpha = 1; q.globalCompositeOperation = 'source-in'; q.fillStyle = '#0c2527'; q.fillRect(0, 0, c.width, c.height); P.sh = c; P.sk = k; }
  P.at = FOREST.n = (FOREST.n || 0) + 1; FOREST.m.set(key, P); FOREST.px += cw * ch; if (FOREST.px > 14e6) for (const o of [...FOREST.m.values()].sort((a, b) => a.at - b.at)) { if (FOREST.px < 9e6 || o === P) break; FOREST.m.delete(o.key); FOREST.px -= o.w * o.h; } return P; }
const treeStage = h => h < .4 ? 0 : h < .66 ? 1 : h < .97 ? 2 : 3;
const TREE_SUN = { reach: .5, opacity: .3 }; // the sun stands where the slopes are lit from in ground.js
let forestContact = null;
function contactShade() { // the dark spot where a trunk meets the ground
  if (forestContact) return forestContact; const cv = document.createElement('canvas'); cv.width = 96; cv.height = 48; const c = cv.getContext('2d'); c.scale(1, .5);
  const s = c.createRadialGradient(48, 48, 0, 48, 48, 48); s.addColorStop(0, '#0a1d1acc'); s.addColorStop(1, '#11251f00'); c.fillStyle = s; c.fillRect(0, 0, 96, 96); return forestContact = cv;
}
// a picture put on the map: H pixels high with its foot at (px, py). o.turn: leaning or lying (radians), o.lean: a slant that is its own
function stampPic(g, P, H, px, py, o = {}) {
  const f = H / P.ph, k = Math.min(P.cv.length - 1, Math.max(0, Math.floor(Math.log2(1 / Math.max(.01, f * (window.devicePixelRatio || 1)))))), c = P.cv[k], x = -P.ox * f, y = -P.oy * f, w = P.w * f, h = P.h * f, shrub = o.shrub;
  g.save(); g.translate(px, py);
  if (!cam.noShade && !o.flat) { const r = H * (shrub ? .34 : .13); g.drawImage(contactShade(), -r, -r * .5, r * 2, r); // the shadow, thrown over the ground away from the sun
    if (H >= 26) { g.save(); g.globalAlpha *= TREE_SUN.opacity * (shrub ? .8 : 1) * (1 - Math.min(1, Math.abs(o.turn || 0))); g.transform(1, 0, -TREE_SUN.reach, -.27, 0, 0); const q = f * P.sk; g.drawImage(P.sh, x - 2 * q, y - 2 * q, P.sh.width * q, P.sh.height * q); g.restore(); } }
  if (o.turn) g.rotate(o.turn); if (o.lean) g.transform(1, 0, o.lean, 1, 0, 0); if (o.sy) g.scale(o.sy, 1); if (o.alpha) g.globalAlpha *= o.alpha; g.drawImage(c, x, y, w, h); g.restore(); }
// a tree that belongs to a resource spot (srcui.js): age 0 sapling .. 3 old
// A spot that burnt: its black trunks stand for some years, and young ones grow up beside them
let srcFire = null; // { a: years since the fire, back: years until it is grown again }, while such a spot is drawn
function stampTree(g, sp, age, vr, px, py, z, sc) {
  if (srcFire) { const { a, back, young } = srcFire, L = TREE_LOOK[sp] || TREE_LOOK.oak, full = L.shrub ? .72 + age * .14 : [.3, .56, .92, 1.12][age], k = young != null ? young : clamp((a - .3) / back, 0, 1), last = young != null ? -1 : L.shrub ? 1 : 3 + 2 * hash2(vr, age, 765);
    if (a < last) { const P = treePic(sp, age, vr & 1, a < 4 ? 'x' : 'y', 0); if (P) stampPic(g, P, full * TREE_TALL * L.h * z * sc * (L.shrub ? .75 : 1), px, py, { lean: swayAt(px, py) }); }
    if (a < .3) return; const H = full * (.16 + .84 * k), st = L.shrub ? age : H < .43 ? 0 : H < .74 ? 1 : H < 1 ? 2 : 3, P = treePic(sp, Math.min(age, st), vr & 1, treeWear(sp, hash2(vr, age, 760)), vr % 3); if (P) stampPic(g, P, H * TREE_TALL * L.h * z * sc, px + (a < last ? z * .15 : 0), py + (a < last ? z * .07 : 0), { shrub: L.shrub, lean: swayAt(px, py) }); return; }
  const L = TREE_LOOK[sp] || TREE_LOOK.oak, h = hash2(vr, age, 760), P = treePic(sp, age, vr & 1, treeWear(sp, h), vr % 3); if (P) stampPic(g, P, (L.shrub ? .72 + age * .14 : [.3, .56, .92, 1.12][age]) * TREE_TALL * L.h * z * sc, px, py, { shrub: L.shrub, lean: swayAt(px, py) }); }
// ------------------------------------------------------------- a tile's stand
// everything that stands or lies on a tile, back to front: { q, s, sp, st, u, v, h } for the trees, { bush } for the undergrowth
function standOf(i, bio, spot, clear) {
  const x = i % R.S, y = (i / R.S) | 0, T = R.tr, out = [], held = spot || sowIn(R, i), room = held ? .5 : 1, dry = byWater(i), wall = nearWall(i), add = o => { if (!(dry && wetSpot(x + o.u, y + o.v, 0)) && !(wall && wallSpot(x + o.u, y + o.v))) out.push(o); }; // no trunk stands in the river or on a rock wall
  if (T) for (let s = 0; s < TREE_N; s++) { const q = treeAt(i, s), st = T.st[q]; if (!st || pcHeld(R.band, q)) continue; const [u, v] = treeUV(R, i, s); add({ q, s, st, sp: treeKind(R, q), u: u * room, v: v * room, h: treeH(R, q) }); }
  if (held && out.length > 4) { out.sort((a, b) => b.h - a.h); out.length = 4; } // room for what the spot offers
  // hazel and elder under the trees, most where the wood is half open, few where it is dry
  const cover = clamp(bio / CFG.FOREST_K, 0, 1), n = bio < 3 ? 0 : spot ? 1 : Math.round((cover * (1 - cover) * 7 + cover * 1.4) * (R.woodK ? clamp(R.rainY[i] / 500 - .1, 0, 1) : 1)), mix = n ? woodMix(R, i).filter(([k]) => TREE_LOOK[k] && TREE_LOOK[k].shrub) : [];
  if (mix.length) { const cells = treeSpots(R, i); for (let k = 0; k < Math.min(6, n); k++) { const c = cells[15 - k], hh = hash2(x + k, y, 722); add({ bush: 1, sp: mix[hash2(x, y, k + 760) < mix[0][1] / mix.reduce((a, m) => a + m[1], 0) ? 0 : mix.length - 1][0], u: (((c & 3) + .2 + hash2(x, y, k * 5 + 712) * .6) / 4 * .9 + .05) * room, v: (((c >> 2) + .2 + hash2(y, x, k * 5 + 713) * .6) / 4 * .9 + .05) * room, h: .55 + hh * .5, vr: (hash2(x, y, k + 770) * 6) | 0 }); } }
  if (clear) { const near = (t, k, f) => clear.some(([cu, cv, r]) => Math.hypot(t.u - cu, t.v - cv) < r * k * (t.u + t.v > cu + cv ? f : 1)), all = pcChoosing(), keep = t => all && !t.bush && all.has(t.q); // a camp clearing: the trees step back from the hearth, further in front, so the camp can be seen
    return out.filter(t => keep(t) || (t.st === 3 ? !near(t, .8, 1) : !near(t, .8 + .4 * hash2(Math.round(t.u * 50), Math.round(t.v * 50), 990), 2))).map(t => near(t, 1.6, 1.9) && !keep(t) && !t.bush && t.st < 3 ? Object.assign(t, { h: Math.min(t.h, .5) }) : t).sort((a, b) => a.u + a.v - b.u - b.v); }
  return out.sort((a, b) => a.u + a.v - b.u - b.v);
}
// what a tree looks like now, as a picture and its height in pixels
function treeShown(t, z) { const L = TREE_LOOK[t.sp], q = t.q, H = t.h * TREE_TALL * L.h * z, v = hash2(q, 1, 761) < .5 ? 0 : 1, hue = (hash2(q, 2, 762) * 3) | 0, T = R.tr; let wear;
  if (t.st === 1) wear = treeWear(t.sp, hash2(q, 3, 763)); else { const snow = R.T < 0 ? '+' : '', D = t.st === 3 && T.down.find(d => treeAt(d.i, d.s) === q); wear = (treeBurnt(R, q) ? R.day - T.t[q] < 1500 ? 'x' : 'y' : D && D.green && D.raw ? (R.day - D.green < 60 ? treeWear(t.sp, hash2(q, 3, 763))[0] : 'v') : 'd') + snow; if (L.ever && t.st === 2 && R.day - T.t[q] < 120 && !treeBurnt(R, q)) wear = 'v' + snow; }
  return { P: treePic(t.sp, treeStage(t.h), v, wear, 'dxyw'.includes(wear[0]) ? 0 : hue), H, lean: (hash2(q, 4, 764) - .5) * .09 }; }
const TREE_TURN = [116.6, -116.6, -63.4, 63.4].map(d => d * Math.PI / 180), TREE_WAY = [[1, 0], [0, 1], [-1, 0], [0, -1]]; // the four ways a tree can lie, along the sides of its tile
function drawStump(g, t, px, py, z) { const L = R.tr, H = t.h * z, r = Math.max(1.2, H * .062 + z * .008), hh = r * 1.1; g.drawImage(contactShade(), px - r * 2.4, py - r * 1.2, r * 4.8, r * 2.4); const old = clamp((R.day - L.t[t.q]) / 720, 0, 1);
  g.fillStyle = old > .5 ? '#5a5038' : '#54402c'; g.beginPath(); g.moveTo(px - r * 1.35, py); g.quadraticCurveTo(px - r, py - hh * .3, px - r, py - hh); g.lineTo(px + r, py - hh); g.quadraticCurveTo(px + r, py - hh * .3, px + r * 1.35, py); g.quadraticCurveTo(px, py + r * .8, px - r * 1.35, py); g.fill(); g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.moveTo(px + r * .1, py - hh); g.lineTo(px + r, py - hh); g.quadraticCurveTo(px + r, py - hh * .3, px + r * 1.35, py); g.quadraticCurveTo(px + r * .7, py + r * .4, px + r * .1, py + r * .38); g.fill();
  const c = R.T < 0 ? '#eef3f5' : old > .6 ? '#8d8562' : old > .25 ? '#b39a74' : '#dcbd8c'; g.fillStyle = c; g.beginPath(); g.ellipse(px, py - hh, r, r * .5, 0, 0, 7); g.fill(); if (r > 3 && R.T >= 0) { g.strokeStyle = 'rgba(90,60,30,.45)'; g.lineWidth = Math.max(.6, r * .07); for (const k of [.7, .42, .16]) { g.beginPath(); g.ellipse(px - r * .06, py - hh, r * k, r * .5 * k, 0, 0, 7); g.stroke(); } } }
// a trunk cleared of its branches, cut into lengths; it gets shorter with every log that is carried off
function drawTrunk(g, t, D, px, py, z, dir) { const [du, dv] = TREE_WAY[dir % 4], ax = (du - dv), ay = (du + dv) * .5, all = Math.max(1, Math.round(10 * t.h * t.h * t.h)), n = Math.min(all, Math.ceil(D.log - .3)), L = t.h * z * 1.0, r = Math.max(1.3, t.h * z * .05), birch = t.sp === 'birch', bark = treeBurnt(R, t.q) ? '#2b2725' : birch ? '#e4dfd2' : { pine: '#96694a', stonepine: '#96694a', ash: '#918a7a', fig: '#918a7a' }[t.sp] || '#6a523a', seg = Math.max(1, Math.min(6, Math.round(all / 2))), have = Math.ceil(seg * n / all);
  const line = (a, b, w, c, oy) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(px + ax * L * a, py + ay * L * a + oy); g.lineTo(px + ax * L * b, py + ay * L * b + oy); g.stroke(); }; g.lineCap = 'butt';
  if (have) { line(.1, .1 + .8 * have / seg, r * 2.6, 'rgba(10,25,20,.28)', r * .5); const order = [...Array(have).keys()]; if (ay < 0) order.reverse(); for (const k of order) { const a = .1 + .8 * k / seg, b = a + .8 / seg - .014, w = r * 2 * (1 - .35 * k / seg); line(a, b, w, bark, -w * .5); line(a, b, w * .34, 'rgba(0,0,0,.28)', -w * .2); line(a, b, w * .22, 'rgba(255,240,210,.28)', -w * .78); if (birch) for (let m = 0; m < 7; m++) { const f = hash2(k, m, t.q), q = a + (b - a) * (.08 + .13 * m + .05 * f); line(q, q + .005 + .012 * f, w * (.12 + .2 * hash2(m, k, 5)), '#3a332d', -w * (.22 + .55 * hash2(k * 7 + m, 3, 5))); }
      const e = ay > 0 ? b : a, ex = px + ax * L * e, ey = py + ay * L * e - w * .5; g.fillStyle = D.green && R.day - D.green < 200 ? '#e2c08c' : '#bfa57c'; g.beginPath(); g.ellipse(ex, ey, w * .26, w * .5, ax * ay > 0 ? -.35 : .35, 0, 7); g.fill(); if (R.T < 0) line(a, b, w * .3, 'rgba(240,246,250,.9)', -w * .95); } }
  if (D.stick >= 1 || D.pole >= 1) { const m = Math.min(16, 4 + Math.round(D.stick)), bx = px + ax * L * .75 - ay * L * .35, by = py + ay * L * .75 + z * .1; for (let k = 0; k < m; k++) { const a = -2.7 + hash2(t.q, k, 6) * 2.3, l = z * (.1 + .13 * hash2(k, t.q, 7)); g.strokeStyle = k % 3 ? '#5d452c' : '#7d6242'; g.lineWidth = Math.max(.8, z * .012); g.beginPath(); const qx = bx + (hash2(k, 8, t.q) - .5) * z * .26, qy = by + (hash2(9, k, t.q) - .5) * z * .1; g.moveTo(qx, qy); g.lineTo(qx + Math.cos(a) * l, qy + Math.sin(a) * l * .5); g.stroke(); } } }
function drawTreeThing(g, t, i, px, py, z, k) { // k: a little larger when seen from far away
  if (t.bush) { const P = treePic(t.sp, t.h < .7 ? 1 : t.h < .95 ? 2 : 3, t.vr & 1, treeWear(t.sp, t.vr / 6), t.vr % 3); if (P) stampPic(g, P, t.h * TREE_TALL * TREE_LOOK[t.sp].h * z * k * .74, px, py, { shrub: 1, lean: swayAt(px, py) }); return; }
  if (t.st === 4) return drawStump(g, t, px, py, z); const D = t.st === 3 && R.tr.down.find(d => d.i === i && d.s === t.s);
  if (D && D.cut) { drawStump(g, t, px, py, z); if (!D.raw) return drawTrunk(g, t, D, px, py, z, R.tr.dir[t.q]); }
  const { P, H, lean } = treeShown(t, z); if (!P) return; if (t.st === 3) return stampLying(g, P, H * k, px, py, t, D ? 0 : clamp((R.day - R.tr.t[t.q]) / 1500 - .1, 0, .45)); const J = R.tr.job[t.q];
  stampPic(g, P, H * k, px, py, { lean: t.sp === 'palm' ? 0 : lean + (t.st === 1 ? swayAt(px, py) : 0) }); if (J && J.cut > 0) drawNotch(g, t, J.cut, px, py, z); }
function stampLying(g, P, H, px, py, t, gone) { const a = TREE_TURN[R.tr.dir[t.q] % 4]; g.save(); g.globalAlpha *= .28; if (!cam.noShade) { g.translate(px, py + H * .02); g.rotate(a); g.scale(.62, .87); const f = H / P.ph, q = f * P.sk; g.drawImage(P.sh, -P.ox * f - 2 * q, -P.oy * f - 2 * q, P.sh.width * q, P.sh.height * q); } g.restore(); stampPic(g, P, H * .87, px, py - H * .015, { turn: a, sy: .7, flat: 1, alpha: 1 - gone }); }
function drawNotch(g, t, c, px, py, z) { const r = t.h * z * .05 + 1; g.fillStyle = '#e6c793'; g.beginPath(); g.moveTo(px - r, py - r * 2.6); g.lineTo(px - r + r * 1.7 * Math.min(1, c), py - r * 1.9); g.lineTo(px - r, py - r * 1.1); g.fill(); }
function drawForest(g, i, x, y, cx, cy, z, bio, spot, clear) {
  let st = standOf(i, bio, spot, clear); if (z < 16) st = st.filter(t => t.bush ? 0 : t.h > .4 || t.q % 2);
  const M = ui.trees; for (const t of st) { if (M && !t.bush && M.has(t.q)) continue; const [px, py] = footAt(x + t.u, y + t.v), k = z < 16 ? 1.12 : 1, L = TREE_LOOK[t.sp], hh = t.h * L.h * TREE_TALL * z * k * 1.12; let d = x + t.u + y + t.v; if (t.st === 3) { const w = TREE_WAY[R.tr.dir[t.q] % 4]; d += (w[0] + w[1]) * .35 * t.h; }
    stand(g, d, c => { drawTreeThing(c, t, i, px, py, z, k); if (ui.job && c === ui.job.g && t.st !== 3 && t.st !== 4) windTree(px, py, hh / 1.12 * (t.bush ? .74 : 1)); }, px, py + (t.st === 3 ? hh * .5 : 0), hh * (t.st === 3 ? 1.1 : .62) + z * .1, hh * (t.st === 3 ? 1.3 : 1)); }
}
// ------------------------------------------------------------- trees that move: being cut, and coming down
// While that lasts a tree is left out of the landscape picture and drawn every frame (ui.trees: which, and since when)
const FALL_T = 1.7;
function treesMoving(g, z, t) {
  const b = R.band, M = ui.trees || (ui.trees = new Map()), E = R._trEv; if (M.R !== R) { M.clear(); M.R = R; }
  if (E && E.length) { for (const e of E.splice(0)) { const q = treeAt(e.i, e.s), [px, py] = iso(e.i % R.S + .5, ((e.i / R.S) | 0) + .5, e.i); if (px < -z * 3 || py < -z || px > g.canvas.width + z * 3 || py > g.canvas.height + z * 4 || !(ui.noFog || fog().seen[e.i])) continue; M.set(q, { k: 'fall', i: e.i, s: e.s, t0: M.has(q) ? t : null }); } ui.staticV = (ui.staticV || 0) + 1; }
  for (const p of b ? b.people : []) { const o = p.ord; const w = !o && p.v && p.v.tree && p.v.wp === 'chop' && p.v.st === 'work' && !p.v.nl && !p.v.mv ? p.v.tree : null; if (!w && (!o || p.v && p.v.nl || o.kind !== 'fell' || o.st !== 'cut')) continue; const i = w ? w.i : o.idx, s = w ? w.s : o.s, q = treeAt(i, s); if (!M.has(q)) { M.set(q, { k: 'cut', i, s, t0: t, by: p }); ui.staticV = (ui.staticV || 0) + 1; } M.get(q).hold = t; }
  const key = cacheKey(), fresh = ui.cache && ui.cache.key === key; for (const [q, m] of M) { if (m.k === 'cut' && m.hold < t - .5 || m.k === 'fall' && m.t0 != null && t - m.t0 > FALL_T + 1.1) { if (!m.end) { m.end = 1; M.delete(q); M.gone = (M.gone || []).concat([[q, m]]); ui.staticV = (ui.staticV || 0) + 1; } continue; }
    if (m.k === 'fall' && m.t0 == null) { if (!fresh) continue; m.t0 = t; }
    if (m.k === 'fall' && !m.heard) { m.heard = 1; treeSound(m.i); } drawMoving(g, q, m, z, t); }
  if (M.gone) { if (fresh && ui.cache.key === cacheKey()) M.gone = null; else for (const [q, m] of M.gone) if (!M.has(q)) drawMoving(g, q, m, z, t); } // until the landscape picture shows it again
}
function treeSound(i) { if (typeof sfx !== 'function') return; const [px, py] = iso(i % R.S + .5, ((i / R.S) | 0) + .5, i), W = map.clientWidth || 1; if (px < 0 || px > W) return; sfx('treefall', px / W * 2 - 1, .8); }
function drawMoving(g, q, m, z, t) { const T = R.tr, i = m.i, x = i % R.S, y = (i / R.S) | 0, [u0, v0] = treeUV(R, i, m.s), room = srcOf(R, i) ? .5 : 1, u = u0 * room, v = v0 * room, [px, py] = footAt(x + u, y + v), th = { q, s: m.s, st: T.st[q], sp: treeKind(R, q), u, v, h: treeH(R, q) }, H0 = th.h * TREE_LOOK[th.sp].h * TREE_TALL * z;
  if (m.k === 'fall') { const n = m.t0 == null ? 0 : (t - m.t0) / FALL_T, way = TREE_TURN[T.dir[q] % 4], w = TREE_WAY[T.dir[q] % 4];
    const e = n < 1 ? Math.pow(n, 3.2) : 1 - .045 * Math.exp(-(n - 1) * 7) * Math.abs(Math.sin((n - 1) * 16)), D = T.down.find(d => d.i === i && d.s === m.s), was = Object.assign({}, th, { st: D && D.green ? 1 : 2 }), S = treeShown(was, z); stand(g, x + u + y + v + (w[0] + w[1]) * .35 * th.h * Math.min(1, n), g => { if (!S.P) return; if (D && D.cut) drawStump(g, th, px, py, z); stampPic(g, S.P, S.H * (1 - .13 * e), px, py, { turn: way * e, sy: 1 - .3 * e, lean: S.lean * (1 - e) });
      if (n > .97 && n < 1.75) { const a = (n - .97) / .78, dx = w[0] - w[1], dy = (w[0] + w[1]) * .5; for (let k = 0; k < 26; k++) { const f = .25 + .75 * hash2(k, 1, q), r = z * (.03 + .16 * a) * (.6 + hash2(k, 2, q)), gx = px + dx * H0 * .72 * f + (hash2(k, 3, q) - .5) * z * (.3 + a), gy = py + dy * H0 * .72 * f + (hash2(k, 4, q) - .5) * z * .3 - a * z * .12; g.fillStyle = `rgba(186,170,136,${(.26 * (1 - a)).toFixed(3)})`; g.beginPath(); g.ellipse(gx, gy, r, r * .6, 0, 0, 7); g.fill(); }
        if (was.st === 1) { const C = TREE_LOOK[th.sp].ramp; for (let k = 0; k < 30; k++) { const f = .45 + .55 * hash2(k, 5, q), up = Math.sin(Math.min(1, a * 1.1) * Math.PI) * z * (.15 + .3 * hash2(k, 6, q)); g.fillStyle = C[1 + k % 3]; g.beginPath(); g.ellipse(px + dx * H0 * .75 * f + (hash2(k, 7, q) - .5) * z * (.4 + a * .9), py + dy * H0 * .75 * f - up, Math.max(1, z * .014), Math.max(.7, z * .008), k, 0, 7); g.fill(); } } } }, px, py + H0 * .5, H0 * 1.1, H0 * 1.6); return; }
  const T0 = ACT_T - (m.by && !m.by.ord && m.by.v.clip === 'chop' ? m.by.v.clip0 + CHOP_T * CLIP.chop.hit : 0), beat = ((T0 * 5) / (Math.PI * 2) % 1 + 1) % 1 * Math.PI * 2 / 5, J = T.job[q]; if (m.k === 'cut' && !m.end) { const n = Math.floor(T0 * 5 / (Math.PI * 2)); m.n = n; }
  stand(g, x + u + y + v, g => { if (th.st !== 1 && th.st !== 2) return drawTreeThing(g, th, i, px, py, z, 1); const S = treeShown(th, z); if (!S.P) return; const live = !m.end && ui.speed > 0, sh = live ? .012 * Math.exp(-beat * 5) * Math.sin(beat * 42) : 0; stampPic(g, S.P, S.H, px, py, { lean: S.lean + swayAt(px, py), turn: sh }); if (J) drawNotch(g, th, J.cut, px, py, z);
    if (live && beat < .5) for (let k = 0; k < 6; k++) { const a = -2.6 + hash2(k, m.n || 0, 8) * 1.6, d = beat * z * (.5 + hash2(m.n || 0, k, 9)); g.fillStyle = '#ecd3a2'; g.fillRect(px - z * .05 + Math.cos(a) * d, py - z * .12 + Math.sin(a) * d + beat * beat * z * 1.6, Math.max(1.2, z * .018), Math.max(1, z * .01)); } }, px, py, H0 * .66 + z * .1, H0 * 1.15); }
// ---- somebody cuts a tree down, clears it of its branches, cuts it up, and carries it home armful by armful for a day
function treeFoot(i, s) { const [u, v] = treeUV(R, i, s), room = srcOf(R, i) ? .5 : 1; return [i % R.S + u * room, ((i / R.S) | 0) + v * room]; }
function stepFeller(b, p, v, seat, goTo, sp, dt) {
  const o = p.ord, T = R.tr, q = treeAt(o.idx, o.s), st = T.st[q], D = T.down.find(d => d.i === o.idx && d.s === o.s), [fx, fy] = treeFoot(o.idx, o.s), late = o.last || R.day - o.day > TICKS_PER_DAY * 1.5;
  const leave = text => { if (text) { msg(R, text, 'info'); moment(R, b, p, 'news', `${nameOf(R, p)} is back`, text); } if (o.n > 0) lifeLog(R, p, `Cut down a tree: ${treeName(R, q)}.`); endOrder(R, b, p, true); v.st = 'rest'; v.t = 2; v.opose = null; v.carry = null; };
  if (o.st === 'home') { v.st = 'oret'; v.opose = 'walk'; const L = o.load; v.carry = L ? 'gather' : null; if (L) p.fetch = L.k; const to = L && dropSpot(b, p, L.k) || seat; if (!goTo(to[0], to[1], sp * .85)) return;
    if (L) { const n = fellHome(R, b, p, L, o.idx); o.load = null; if (n > 0) { floatOver(b, L.k, `+${Math.round(n)}`); o.n = (o.n || 0) + 1; ui.staticV = (ui.staticV || 0) + 1; } }
    v.carry = null; if (!late && fellLoad(R, b, p, o.idx, o.s)) { o.st = 'walk'; v.wait = 1; return; } return leave(fellLoad(R, b, p, o.idx, o.s) ? `${nameOf(R, p)} is tired. The rest of the tree still lies there for the gatherers.` : `${nameOf(R, p)} has carried the whole tree home.`); }
  if (st !== 1 && st !== 2 && !D) return leave(''); // somebody was quicker, or it rotted away
  if (o.st === 'start' || o.st === 'walk') { o.st = 'walk'; v.st = 'ord'; v.opose = 'walk'; if (goTo(fx - .07, fy + .07, sp)) { o.st = 'cut'; v.dir = 1; } return; }
  if (o.st === 'cut') { v.st = 'work'; const at = st === 1 || st === 2 ? 0 : 1; if (at && D.raw) { const [wu, wv] = TREE_WAY[T.dir[q] % 4], k = .2 + .55 * Math.min(1, ((T.job[q] || {}).limb || 0)), h = treeH(R, q) * .9; if (!goTo(fx + wu * h * k - .06, fy + wv * h * k + .06, sp * .5)) { v.opose = 'walk'; return; } }
    v.opose = 'chop'; if (at && p.v.fallT > 0) { p.v.fallT -= dt; v.opose = 'stand'; return; } // stepping back to watch it come down
    const now = fellBit(R, b, p, o.idx, o.s, dt); if (!at && now === 'limb') { p.v.fallT = 3; p.v.mood = null; ui.dirty = true; } if (now === 'done') { ui.staticV = (ui.staticV || 0) + 1; const L = fellLoad(R, b, p, o.idx, o.s); if (!L) return leave(''); o.load = L; o.st = 'home'; } } }
// the order from the player: whoever is selected, else the best at it who is free
function fellOrder(i, s) { const b = R.band, sel = selPerson(), p = sel && sel.age >= 12 ? sel : b.people.filter(p => p.age >= 12 && p.health > .5 && !p.ord).sort((x, y) => aptScore(y, 'wood') - aptScore(x, 'wood'))[0]; if (!p) return toast('Nobody has their hands free.'); orderTo(p, { kind: 'fell', idx: i, s }); }
const fellSay = (i, s) => { const q = treeAt(i, s), st = R.tr.st[q]; return st === 3 ? `Cut up this ${treeName(R, q)}` : st === 2 ? `Cut down this dead ${treeName(R, q)}` : `Cut down this ${treeName(R, q)}`; };
function fellCan(T) { return T && (T.st === 1 || T.st === 2 || T.st === 3 && R.tr.down.some(d => d.i === T.i && d.s === T.s && (d.raw || d.log >= 1 || d.pole >= 1))); }
const fellNo = T => R.band.trek ? 'the band is on the move' : T.st === 3 ? '' : fellWhy(R, R.band, T.i, T.s);
// ---- which tree is under the pointer: the nearest one whose trunk or crown is there
function treeAtScreen(mx, my) { if (!R || !R.tr || cam.z < 18) return null; const z = cam.z, S = R.S; let best = null, bd = -1; const t0 = tileAt({ clientX: mx + map.getBoundingClientRect().left, clientY: my + map.getBoundingClientRect().top }); if (t0 < 0) return null; const X = t0 % S, Y = (t0 / S) | 0;
  for (let a = -1; a <= 3; a++) for (let b = -1; b <= 3; b++) { if (Math.abs(a - b) > 2 || X + a < 0 || Y + b < 0 || X + a >= S || Y + b >= S) continue; const i = (Y + b) * S + X + a; if (R.type[i] !== 0 || behindWall(i) || !(ui.noFog || fog().explored[i])) continue; const bio = R.cave && R.cave[i] ? Math.min(R.bioC[i], 6) : R.bioC[i];
    for (const t of standOf(i, bio, R.srcs && srcOf(R, i), campClear(i))) { if (t.bush) continue; const [px, py] = footAt(X + a + t.u, Y + b + t.v), H = t.h * TREE_LOOK[t.sp].h * TREE_TALL * z, dx = mx - px, dy = py - my, d = X + a + t.u + Y + b + t.v; let hit;
      if (t.st === 3) { const [du, dv] = TREE_WAY[R.tr.dir[t.q] % 4], ax = du - dv, ay = (du + dv) * .5, L = H * .75, n = Math.hypot(ax, ay), s = (dx * ax - dy * ay) / n, w = Math.abs(dx * ay + dy * ax) / n; hit = s > -4 && s < L && w < Math.max(7, H * .1); } else if (t.st === 4) hit = Math.abs(dx) < Math.max(8, z * .1) && dy > -6 && dy < Math.max(10, z * .14); else hit = dy > -5 && dy < H && (Math.abs(dx) < Math.max(5, H * .05) || (((dx) / (H * .33)) ** 2 + ((dy - H * .64) / (H * .33)) ** 2 < 1));
      if (hit && d > bd) { bd = d; best = { q: t.q, i, s: t.s, px, py, H, st: t.st }; } } } return best; }
function treeTip(e, T) { const el = $('srcTip'), nm = treeName(R, T.q); el.innerHTML = `<b>${esc(nm[0].toUpperCase() + nm.slice(1))}</b><small>${esc(treeSays(R, T.q))}</small>`; el.style.borderColor = '#7fa85a'; const r = map.getBoundingClientRect(); el.style.left = (e.clientX - r.left + 14) + 'px'; el.style.top = (e.clientY - r.top + 12) + 'px'; el.style.display = 'block'; }
// what lies on the ground where no forest grows: thorn scrub and pebbles in the desert, cushions of moss and lichen on the tundra
function landDecor(g, i, x, y, cx, cy, z, wet) {
  const cl = R.climate || {}; if (z < 12 || !R.lush || R.arid[i] < .35 && R.chill[i] < .35) return; const cold = R.chill[i] > R.arid[i], snow = R.T < 0;
  for (let k = 0; k < (cold ? 6 : 4); k++) { if (hash2(x, y, k + 950) > (cold ? .6 : .34)) continue; const u = hash2(x, k, 951), v = hash2(y, k, 952); if (wet(u, v)) continue; const [px, py] = tp(cx, cy, z, u, v), r = z * (.03 + .05 * hash2(x + k, y, 953)), c = hash2(y + k, x, 954);
    if (cold) { g.fillStyle = 'rgba(40,40,24,.25)'; g.beginPath(); g.ellipse(px + r * .2, py + r * .25, r * 1.5, r * .75, 0, 0, 7); g.fill(); g.fillStyle = snow ? '#dfe5e6' : c < .3 ? '#a4552f' : c < .65 ? '#7d8246' : '#c3bf9c'; g.beginPath(); g.ellipse(px, py, r * 1.4, r * .65, 0, 0, 7); g.fill(); }
    else if (c < .55) { g.fillStyle = 'rgba(70,48,20,.22)'; g.beginPath(); g.ellipse(px + r * .5, py + r * .15, r * 1.3, r * .5, 0, 0, 7); g.fill(); g.strokeStyle = c < .25 ? '#8a7a48' : '#77803f'; g.lineWidth = Math.max(1, z * .012); g.beginPath(); for (let q = 0; q < 7; q++) { const a = -Math.PI * (.12 + .76 * q / 6), l = r * (1.3 + .7 * hash2(q, x + k, 955)); g.moveTo(px, py); g.quadraticCurveTo(px + Math.cos(a) * l * .7, py + Math.sin(a) * l * .4, px + Math.cos(a) * l, py + Math.sin(a) * l); } g.stroke(); }
    else { g.fillStyle = '#8f7650'; g.beginPath(); g.ellipse(px, py + r * .15, r * .8, r * .45, 0, 0, 7); g.fill(); g.fillStyle = '#c9ae80'; g.beginPath(); g.ellipse(px - r * .1, py, r * .65, r * .32, 0, 0, 7); g.fill(); } }
}
// the forest floor, drawn with the ground: leaf litter, moss, ferns and fallen trunks under the canopy
function forestFloor(g, i, x, y, cx, cy, z) {
  const bio = R.bioC[i], cover = clamp(bio / CFG.FOREST_K, 0, 1); if (cover < .25 || R.field[i] || bogHere(i)) return;
  const season = seasonOf(R), snow = R.T < 0, n = Math.round(cover * (z >= 30 ? 10 : 5));
  for (let k = 0; k < n; k++) { const [px, py] = tp(cx, cy, z, hash2(x, y, k + 800), hash2(y, x, k + 801)), r = z * (.04 + hash2(x, k, 802) * .05);
    g.fillStyle = snow ? 'rgba(255,255,255,.25)' : k % 3 === 0 ? 'rgba(60,90,40,.35)' : season === 2 ? 'rgba(170,100,40,.3)' : 'rgba(95,70,40,.25)'; g.beginPath(); g.ellipse(px, py, r * 1.6, r * .7, 0, 0, 7); g.fill(); }
  if (z >= 22 && !snow) { const nf = Math.round(cover * (z >= 40 ? 6 : 3)), fc = season === 3 ? '#8a6a3e' : season === 2 ? '#b0843a' : '#4f8a3a';
    g.strokeStyle = fc; g.lineWidth = Math.max(1, z / 70);
    for (let k = 0; k < nf; k++) { const [px, py] = tp(cx, cy, z, hash2(x, y, k + 820), hash2(y, x, k + 821)), s = z * (.07 + hash2(k, x, 822) * .05); g.beginPath(); for (let f = 0; f < 5; f++) { const a = -Math.PI / 2 + (f - 2) * .5; g.moveTo(px, py); g.quadraticCurveTo(px + Math.cos(a) * s * .6, py + Math.sin(a) * s * .9, px + Math.cos(a) * s * 1.2, py + Math.sin(a) * s * .5 + s * .2); } g.stroke(); } }
}
