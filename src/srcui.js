// ---------------------------------------------------------------- sources on the map (sources.js): drawn in the landscape
// Each spot is drawn as what it is, and thins out as people take from it: a stripped bush, a thinned gravel bar.
const SRC_CAT_COL = { food: '#7fc35a', plant: '#d8c060', stone: '#b8b4aa', find: '#e0603a' };
function srcPts(x, y, n, salt, lo = .18, hi = .82) { const out = []; for (let k = 0; k < n; k++) out.push([lo + hash2(x * 13 + k, y, salt) * (hi - lo), lo + hash2(y * 13 + k, x, salt + 1) * (hi - lo), k]); return out.sort((a, b) => (a[0] + a[1]) - (b[0] + b[1])); }
function dot(g, x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
function ell(g, x, y, rx, ry, c, rot) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, rot || 0, 0, 7); g.fill(); }
function stems(g, px, py, z, n, h, col, salt, lean = .25) { g.strokeStyle = col; g.lineCap = 'round'; g.beginPath(); for (let k = 0; k < n; k++) { const a = (hash2(k, salt, 3) - .5) * lean * 2, hh = z * h * (.7 + hash2(salt, k, 4) * .5); g.moveTo(px + (k - n / 2) * z * .02, py); g.lineTo(px + (k - n / 2) * z * .02 + a * hh, py - hh); } g.stroke(); }
function bush(g, px, py, z, r, leaf, fruit, nf, salt) {
  ell(g, px + z * .03, py + z * .01, r * 1.1, r * .45, 'rgba(0,0,0,.2)');
  for (const [ox, oy, rf] of [[-.5, -.4, .7], [.5, -.4, .7], [0, -.8, .75], [0, -.45, .85]]) dot(g, px + ox * r, py + oy * r, r * rf, leaf);
  dot(g, px - r * .3, py - r * .95, r * .35, 'rgba(190,220,120,.25)');
  for (let k = 0; k < nf; k++) dot(g, px + (hash2(k, salt, 7) - .5) * r * 1.6, py - r * (.2 + hash2(salt, k, 8) * .9), Math.max(1.1, r * .13), fruit);
}
// a patch of bare earth, stone or crust that fades into the ground around it: overlapping soft lobes, no hard rim
function softPatch(g, px, py, rx, ry, rgb, a, salt) {
  for (let k = 0; k < 6; k++) { const ox = (hash2(salt, k, 401) - .5) * rx * .9, oy = (hash2(k, salt, 402) - .5) * ry * .9, r = .55 + hash2(salt + k, k, 403) * .45;
    const gr = g.createRadialGradient(px + ox, py + oy, 0, px + ox, py + oy, rx * r); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(.6, `rgba(${rgb},${a * .6})`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr; g.beginPath(); g.ellipse(px + ox, py + oy, rx * r, ry * r, 0, 0, 7); g.fill(); }
}
function rimTufts(g, px, py, rx, ry, z, salt) { // grass reaching over the edge, so the patch sits in the meadow instead of on it
  if (z < 18) return; const dry = R.day % 360 > 230 || R.T < 0; g.strokeStyle = dry ? '#a8935a' : '#5f8e3c'; g.lineWidth = Math.max(1, z / 60); g.beginPath();
  for (let k = 0; k < 10; k++) { const a = hash2(salt, k, 404) * 6.283, qx = px + Math.cos(a) * rx * .9, qy = py + Math.sin(a) * ry * .9, h = z * (.04 + hash2(k, salt, 405) * .04); g.moveTo(qx, qy); g.lineTo(qx - h * .3, qy - h); g.moveTo(qx, qy); g.lineTo(qx + h * .3, qy - h * .9); }
  g.stroke();
}
// the flat part of a spot (earth, crust, stones), drawn with the ground so trees and people stand on it, not under it
// a spot whose tile is partly under the winding river is drawn on its dry side
function roostShift(i) { const M = R._roSh || (R._roSh = new Map()), c = M.get(i); if (c) return c; const S = R.S, x = i % S + .5, y = ((i / S) | 0) + .5; let best = [0, 0], bn = 1e9; // feathers lie together on the nearest dry, open bank
  for (let q = 0; q < 90; q++) { const r = q * .021, a = q * 2.4, X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r; let n = r * .5; for (const [u, v] of [[0, 0], [.3, 0], [-.3, 0], [0, .3], [0, -.3]]) { const A = X + u, B = Y + v, j = Math.floor(B) * S + Math.floor(A); if (A < 0 || B < 0 || A >= S || B >= S || R.type[j] || wetSpot(A, B, .04) || wallSpot(A, B)) n += 1; else if (R.bioC[j] > 4) n += .3; } if (n < bn) { bn = n; best = [X - x, Y - y]; } } M.set(i, best); return best; }
function srcShift(i, k) { if (k === 'roost') return roostShift(i); if (!byWater(i) || ['gravel', 'reeds', 'willows'].includes(k)) return [0, 0]; const M = R._srcSh || (R._srcSh = new Map()), c = M.get(i); if (c) return c; const x = i % R.S + .5, y = ((i / R.S) | 0) + .5; let best = [0, 0], bn = 1e9;
  for (let q = 0; q < 33; q++) { const r = Math.ceil(q / 8) * .2, a = q * .785, u = Math.cos(a) * r, v = Math.sin(a) * r; let n = r * .1; for (let e = 0; e < 9; e++) n += wetSpot(x + u + (e % 3 - 1) * .3, y + v + (Math.floor(e / 3) - 1) * .3, .05); if (n < bn) { bn = n; best = [u, v]; } } M.set(i, best); return best; }
function srcGround(g, i, x, y, cx, cy, z) {
  if (R.open) fmEarth(g, i, x, y, cx, cy, z);
  if (R.sown && R.sown.length) { const w = sowIn(R, i); if (w) sowPatch(g, w, x, y, cx, cy, z); }
  const s = srcOf(R, i); if (!s || z < 9) return; if (s.planted && srcGrowing(R, s)) { const [qx, qy] = tp(cx, cy, z, .5, .5), k = 1 - (R.day - s.planted) / srcGrowTime(s); softPatch(g, qx, qy, z * .6, z * .3, '112,82,52', .12 + .28 * k, x * 31 + y); } // worked earth, until the plants cover it
  const f = clamp(srcFull(R, s), 0, 1), [du, dv] = srcShift(i, s.k), P = (u, v) => tp(cx, cy, z, u + du, v + dv), Z = z * 1.6, sl = x * 31 + y;
  const lie = (name, n, salt, sc, lo, hi) => { for (const [u, v, k] of srcPts(x, y, n, salt, lo, hi)) { if (wallSpot(x + u + du, y + v + dv) || (s.k !== 'gravel' && byWater(i) && wetSpot(x + u + du, y + v + dv, .05))) continue; const [qx, qy] = P(u, v); stampVar(g, name, 3, sl + k * 7, qx, qy, z, sc); } }; // loose pieces scattered over the patch
  if (s.k === 'roost') return; // feathers: drawn with the things that stand up
  if (RESIM.ready) { const [px, py] = P(.5, .5); switch (s.k) {
    case 'flintbed': softPatch(g, px, py, Z * .45, Z * .2, '222,216,198', .7, sl); lie('stone', 3, 60, .7, .2, .8); lie('flint', 2 + Math.round(8 * f), 61, 1.15, .24, .76); rimTufts(g, px, py, Z * .42, Z * .19, z, sl); return;
    case 'claybank': softPatch(g, px, py, Z * .46, Z * .2, '132,100,70', .6, sl); softPatch(g, px, py, Z * .3 * (.5 + .5 * f), Z * .12 * (.5 + .5 * f), '170,122,88', .7, sl + 7); lie('clod', 2 + Math.round(9 * f), 62, 1.6, .2, .8); rimTufts(g, px, py, Z * .44, Z * .19, z, sl); return;
    case 'ochre': softPatch(g, px, py, Z * .44, Z * .2, '150,70,42', .65, sl); softPatch(g, px, py, Z * .3 * (.35 + .65 * f), Z * .13 * (.35 + .65 * f), '200,92,52', .8, sl + 3); lie('ochre', 2 + Math.round(8 * f), 63, 1.4, .24, .76); rimTufts(g, px, py, Z * .42, Z * .19, z, sl); return;
    case 'salt': for (const [u, v, k] of srcPts(x, y, 3, 66, .28, .72)) { const [qx, qy] = P(u, v); softPatch(g, qx, qy, Z * .16, Z * .07, '246,244,236', .8, sl + k); } lie('saltrock', 1 + Math.round(5 * f), 68, 1.3, .28, .72); return;
    case 'gravel': softPatch(g, px, py, Z * .5, Z * .22, '196,186,160', .6, sl); lie('stone', 5 + Math.round(16 * f), 67, 1.05, .1, .9); return;
  } }
  switch (s.k) {
    case 'flintbed': { const [px, py] = P(.5, .5); softPatch(g, px, py, Z * .45, Z * .2, '226,222,206', .75, sl); for (const [u, v, k] of srcPts(x, y, 2 + Math.round(6 * f), 61, .28, .72)) { const [qx, qy] = P(u, v), r = Z * (.03 + hash2(k, x, 62) * .03); ell(g, qx + r * .2, qy + r * .3, r * 1.2, r * .6, 'rgba(40,40,35,.25)'); ell(g, qx, qy, r * 1.15, r * .7, '#3c4150', hash2(k, x, 2)); ell(g, qx - r * .3, qy - r * .25, r * .5, r * .25, '#8a93a8'); ell(g, qx + r * .4, qy + r * .1, r * .4, r * .25, '#e8e4d8'); } rimTufts(g, px, py, Z * .42, Z * .19, z, sl); break; }
    case 'claybank': { const [px, py] = P(.5, .55), w = .5 + .5 * f; softPatch(g, px, py, Z * .46, Z * .2, '132,100,70', .6, sl); softPatch(g, px, py - Z * .01, Z * .3 * w, Z * .12 * w, '170,122,88', .7, sl + 7);
      ell(g, px + Z * .08, py + Z * .04, Z * .1 * w, Z * .035 * w, 'rgba(70,90,100,.35)'); // a little water in a dug hollow
      g.strokeStyle = 'rgba(90,60,38,.5)'; g.lineWidth = Math.max(.7, z / 80); g.beginPath(); for (let k = 0; k < 4; k++) { const qx = px + (hash2(k, sl, 406) - .5) * Z * .4, qy = py + (hash2(sl, k, 407) - .5) * Z * .14; g.moveTo(qx, qy); g.lineTo(qx + Z * .05, qy + Z * .015); g.lineTo(qx + Z * .08, qy - Z * .01); } g.stroke(); // drying cracks
      rimTufts(g, px, py, Z * .44, Z * .19, z, sl); break; }
    case 'ochre': { const [px, py] = P(.5, .5), w = .35 + .65 * f; softPatch(g, px, py, Z * .44, Z * .2, '150,70,42', .7, sl); softPatch(g, px, py, Z * .3 * w, Z * .13 * w, '200,92,52', .85, sl + 3); for (const [u, v, k] of srcPts(x, y, 6, 63, .3, .7)) { const [qx, qy] = P(u, v); ell(g, qx, qy, Z * .025, Z * .016, k % 2 ? '#e07a48' : '#9a3a22'); } rimTufts(g, px, py, Z * .42, Z * .19, z, sl); break; }
    case 'salt': { for (const [u, v, k] of srcPts(x, y, 2 + Math.round(3 * f), 66, .28, .72)) { const [qx, qy] = P(u, v); softPatch(g, qx, qy, Z * .14, Z * .065, '246,244,236', .85, sl + k); } const [tx, ty] = P(.2, .8); g.fillStyle = 'rgba(80,60,40,.45)'; for (let k = 0; k < 4; k++) { ell(g, tx + k * Z * .08, ty - k * Z * .03, Z * .014, Z * .01, 'rgba(80,60,40,.45)'); ell(g, tx + k * Z * .08 + Z * .02, ty - k * Z * .03, Z * .014, Z * .01, 'rgba(80,60,40,.45)'); } break; } // salt crust and hoof prints
    case 'gravel': { const [px, py] = P(.5, .5); softPatch(g, px, py, Z * .5, Z * .22, '196,186,160', .6, sl); for (const [u, v, k] of srcPts(x, y, 4 + Math.round(14 * f), 67, .12, .88)) { const [qx, qy] = P(u, v), r = Z * (.022 + hash2(k, x, 68) * .03); ell(g, qx + r * .2, qy + r * .35, r * 1.1, r * .55, 'rgba(60,55,45,.35)'); ell(g, qx, qy, r, r * .62, ['#b9b2a2', '#a89f8c', '#c8c0ae', '#9c9688', '#8f8a7e'][k % 5]); ell(g, qx - r * .3, qy - r * .2, r * .4, r * .2, 'rgba(255,255,245,.35)'); } break; }
  }
}
// the spots that stand up from the ground, from the 3D models; false = this kind has none and is drawn below
const K0 = s => SRC_KINDS[s.k], seasonFull = (K, q) => foodSeason(K, q) >= .6 || (q === 2 && foodSeason(K, 1) >= .6);
function drawSourceBaked(g, s, x, y, P, z, f, sh, { se, d, winter, grow }) { const big = grow < 1 ? .3 + .65 * grow : 1; // what was planted starts small
  const cx0 = R.band.camp % R.S, cy0 = (R.band.camp / R.S) | 0, near = Math.hypot(x - cx0, y - cy0) < 4, taken = (u, v) => near && (Math.hypot(x + u - cx0 - .5, y + v - cy0 - .5) < .7 || HEAP_AT.concat(heapOwn(R.band)).some(([a, c]) => Math.hypot(x + u - cx0 - a, y + v - cy0 - c) < .34)); // the hearth and the heaps keep their place free
  const many = (name, vars, n, salt, sc, lo, hi) => { for (const [u, v, k] of srcPts(x, y, n, salt, lo, hi)) { const X = x + u + sh[0], Y = y + v + sh[1]; if (n > 1 && (taken(u + sh[0], v + sh[1]) || (!['reeds', 'willows'].includes(s.k) && byWater(y * R.S + x) && wetSpot(X, Y, .05)))) continue; const [qx, qy] = footAt(X, Y); stand(g, X + Y, g => stampVar(g, name, vars, x * 7 + y * 3 + k, qx, qy, z, sc * big), qx, qy, z * .3, z * .7); } return true; };
  const one = (name, u = .5, v = .5, sc = 1) => { const [px, py] = P(u, v); stand(g, x + y + u + v + sh[0] + sh[1], g => stampRes(g, name, px, py, z, sc), px, py, z * .6, z * 1.2); return true; };
  switch (s.k) {
    case 'roost': { for (const [u, v, k] of srcPts(x, y, 2 + Math.round(12 * f), 83, .1, .9)) { let X = x + u + sh[0], Y = y + v + sh[1], ok = false; for (let q = 0; q < 28 && !ok; q++) { const r = q ? .15 + q * .045 : 0, a = q * 2.4 + k, X1 = X + Math.cos(a) * r, Y1 = Y + Math.sin(a) * r; if (X1 > 0 && Y1 > 0 && X1 < R.S && Y1 < R.S && !wetSpot(X1, Y1, .04) && !wallSpot(X1, Y1) && R.type[Math.floor(Y1) * R.S + Math.floor(X1)] === 0) { X = X1; Y = Y1; ok = true; } } if (!ok) continue; // on the dry bank
      const [qx, qy] = footAt(X, Y), a = hash2(k, x * 7 + y, 84) * 6.28; stand(g, X + Y, g => { drawPlume(g, qx + z * .006, qy + z * .008, a, z * .13, 3); drawPlume(g, qx, qy, a, z * .13, k); }, qx, qy, z * .16, z * .16); } return true; }
    case 'pyrite': case 'malachite': return one(s.k, .5, .5, .85 + .4 * f);
    case 'reeds': return many(winter ? 'reedsdry' : 'reeds', 2, 3 + Math.round(4 * f), 69, .82);
    case 'nettles': case 'hemp': case 'flax': case 'dogbane': return many(winter ? 'stalksdry' : s.k, 2, 2 + Math.round(4 * f), 71, 1);
    case 'yucca': return many('yucca', 2, 1 + Math.round(2 * f), 72, 1.05, .25, .75);
    case 'meadow': return many(winter || (d > 150 && d < 270) ? 'meadowripe' : 'meadow', 2, 4 + Math.round(6 * f), 73, .62);
    case 'snag': if (f > .2) many('twigs', 2, Math.round(3 * f), 88, .9, .25, .75); return one('snag', .5, .5, .9);
    case 'deadwood': if (f > .25) one('fallen', .5, .5, 1.1); return many('twigs', 2, 1 + Math.round(3 * f), 74, .95);
    case 'browncap': case 'palecap': return winter || many(s.k, 2, se === 2 ? 2 + Math.round(4 * f) : 1 + Math.round(f), 85, 1.25, .28, .72);
    case 'tubers': return many(winter ? 'tubersdry' : 'tubers', 2, 2 + Math.round(3 * f), 86, 1);
    case 'wheat': case 'millet': case 'rice': case 'sorghum': case 'quinoa': case 'maize': case 'sunflower': case 'lentil': case 'soybean': case 'beans': case 'cowpea': case 'squash': case 'potato':
      return many(winter ? 'stalksdry' : s.k + (grow >= 1 && seasonFull(K0(s), se) ? 'ripe' : ''), 2, 2 + Math.round((s.gen ? 6 : 4) * f), 90, 1 + .06 * Math.min(6, s.gen || 0));
    case 'taro': case 'banana': return many(s.k, 2, 1 + Math.round((s.k === 'taro' ? 3 : 1) * f), 90, 1, .25, .75);
    case 'greens': return winter || many(se === 0 ? 'greens' : 'greenslate', 2, 2 + Math.round(4 * f), 87, 1);
  } return false;
}
function drawSource(g, i, x, y, cx, cy, z) {
  const s = srcOf(R, i); if (!s || z < 9) return; const K = SRC_KINDS[s.k], grow = srcGrowing(R, s) ? clamp((R.day - s.planted) / srcGrowTime(s), 0, 1) : 1, f = clamp(srcFull(R, s), 0, 1), se = seasonOf(R), d = R.day % 360, autumn = d > 200 && d < 270, winter = se === 3;
  const [du, dv] = srcShift(i, s.k), P = (u, v) => tp(cx, cy, z, u + du, v + dv), Z = z * 1.6, lw = Math.max(1, Z / 40); // drawn a bit larger than life so they read at the usual zoom
  const living = K.cat === 'plant' || K.cat === 'food', since = living ? srcSince(R, s) : 99, back = SRC_BACK[s.k], burnt = back && since < back * 1.6; if (since < .3 && !back) return; // fire took it, new shoots come within a season
  if (RESIM.ready && drawSourceBaked(g, s, x, y, P, z, grow < 1 ? .75 : f, [du, dv], { se, d, winter, grow })) return;
  { const [px, py] = P(.5, .5); stand(g, x + y + 1 + du + dv, g => {
  g.lineWidth = lw; srcFire = burnt ? { a: since, back: back * 1.5 } : grow < 1 ? { young: grow } : null;
  switch (s.k) {
    case 'flintbed': break; // drawn with the ground (srcGround)
    case 'claybank': break; // drawn with the ground (srcGround)
    case 'ochre': break; // drawn with the ground (srcGround)
    case 'pyrite': case 'malachite': { const [px, py] = P(.5, .5), c = s.k === 'pyrite' ? '#e8c860' : '#3fae74'; ell(g, px + Z * .04, py + Z * .03, Z * .3, Z * .12, 'rgba(0,0,0,.25)'); g.fillStyle = '#7d786e'; g.beginPath(); g.moveTo(px - Z * .3, py); g.lineTo(px - Z * .15, py - Z * .28); g.lineTo(px + Z * .18, py - Z * .32); g.lineTo(px + Z * .3, py - Z * .02); g.closePath(); g.fill(); g.fillStyle = '#968f82'; g.beginPath(); g.moveTo(px - Z * .15, py - Z * .28); g.lineTo(px + Z * .18, py - Z * .32); g.lineTo(px + Z * .06, py - Z * .12); g.closePath(); g.fill();
      for (let k = 0; k < 1 + Math.round(4 * f); k++) { const qx = px + (hash2(k, x, 64) - .5) * Z * .4, qy = py - Z * (.05 + hash2(y, k, 65) * .22); if (s.k === 'pyrite') { dot(g, qx, qy, Z * .025, c); dot(g, qx - Z * .008, qy - Z * .008, Z * .01, '#fff6c8'); } else { g.strokeStyle = c; g.lineWidth = Z * .03; g.beginPath(); g.moveTo(qx - Z * .06, qy); g.lineTo(qx + Z * .06, qy - Z * .03); g.stroke(); } } break; }
    case 'salt': break; // drawn with the ground (srcGround)
    case 'gravel': break; // drawn with the ground (srcGround)
    case 'reeds': { const n = 2 + Math.round(4 * f); for (const [u, v, k] of srcPts(x, y, n, 69)) { const [qx, qy] = P(u, v); stems(g, qx, qy, Z, 5, .32, winter ? '#a08a58' : '#6f8e3e', x + k, .15); if (k % 2 && !winter) { g.fillStyle = '#5a3a20'; g.fillRect(qx - Z * .015, qy - Z * .3, Z * .03, Z * .08); } } break; }
    case 'willows': { for (const [u, v, k] of srcPts(x, y, 1 + Math.round(3 * f), 70)) { const [qx, qy] = P(u, v); stampTree(g, 'willow', k % 2, k + y, qx, qy, z, .8); } break; } // osier stools by the water
    case 'nettles': case 'hemp': case 'flax': case 'dogbane': { const F = FIBRE_PLANTS[{ nettles: 'nettle' }[s.k] || s.k], n = 1 + Math.round(3 * f); for (const [u, v, k] of srcPts(x, y, n, 71)) { const [qx, qy] = P(u, v); stems(g, qx, qy, Z, 6, s.k === 'flax' ? .22 : .34, winter ? '#8a7a50' : F.col, x * 7 + k, .2);
        if (!winter && s.k === 'flax') for (let j = 0; j < 3; j++) dot(g, qx + (j - 1) * Z * .04, qy - Z * .22, Z * .022, '#7a9ae0'); if (!winter && (s.k === 'nettles' || s.k === 'hemp')) for (let j = 0; j < 3; j++) ell(g, qx + (j - 1) * Z * .04, qy - Z * (.14 + j * .06), Z * .04, Z * .018, '#4d6e30'); } break; }
    case 'yucca': { for (const [u, v] of srcPts(x, y, 1 + Math.round(2 * f), 72)) { const [qx, qy] = P(u, v); g.strokeStyle = '#7a9a6a'; g.lineWidth = Math.max(1.4, Z * .025); g.beginPath(); for (let j = 0; j < 9; j++) { const a = (j / 8 - .5) * 2.4; g.moveTo(qx, qy); g.lineTo(qx + Math.sin(a) * Z * .2, qy - Math.cos(a) * Z * .22); } g.stroke(); } break; }
    case 'meadow': { const ripe = d > 150 && d < 260, n = 3 + Math.round(5 * f); for (const [u, v, k] of srcPts(x, y, n, 73)) { const [qx, qy] = P(u, v); stems(g, qx, qy, Z, 4, .26, ripe || winter ? '#c8a858' : '#7aa848', y * 5 + k, .3); if (ripe) { dot(g, qx - Z * .02, qy - Z * .25, Z * .022, '#e0c070'); dot(g, qx + Z * .03, qy - Z * .23, Z * .022, '#e0c070'); } } break; }
    case 'snag': { const [px, py] = P(.5, .5); g.strokeStyle = '#7b6a58'; g.lineCap = 'round'; g.lineWidth = Z * .06; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Z * .03, py - Z * .75); g.stroke(); g.lineWidth = Z * .025; g.beginPath(); for (const [a, l, h] of [[-1, .22, .4], [1, .26, .52], [-1, .15, .62], [1, .12, .3]]) { g.moveTo(px + Z * .02, py - Z * h); g.lineTo(px + a * Z * l, py - Z * (h + .16)); } g.stroke(); const m = Math.round(7 * f); g.strokeStyle = '#6b4a2c'; g.lineWidth = Math.max(1, Z * .018); g.beginPath(); for (let j = 0; j < m; j++) { const ox = (hash2(x, j, 88) - .5) * Z * .5, oy = (hash2(j, y, 89) - .3) * Z * .16; g.moveTo(px + ox - Z * .07, py + oy); g.lineTo(px + ox + Z * .07, py + oy - Z * .03 * (j % 3 - 1)); } g.stroke(); break; }
    case 'deadwood': { const [px, py] = P(.5, .55); if (f > .25) { g.strokeStyle = '#5a3e26'; g.lineWidth = Z * .07; g.beginPath(); g.moveTo(px - Z * .3, py + Z * .02); g.lineTo(px + Z * .22, py - Z * .1); g.stroke(); dot(g, px + Z * .22, py - Z * .1, Z * .035, '#8a6a46'); }
      g.strokeStyle = '#7b5a36'; g.lineWidth = Math.max(1, Z * .02); g.beginPath(); for (const [u, v, k] of srcPts(x, y, 1 + Math.round(5 * f), 74)) { const [qx, qy] = P(u, v), a = hash2(k, y, 75) * 3; g.moveTo(qx - Math.cos(a) * Z * .1, qy - Math.sin(a) * Z * .04); g.lineTo(qx + Math.cos(a) * Z * .1, qy + Math.sin(a) * Z * .04); } g.stroke(); break; }
    case 'saplings': { for (const [u, v, k] of srcPts(x, y, 1 + Math.round(5 * f), 76)) { const [qx, qy] = P(u, v); stampTree(g, k % 2 ? 'ash' : 'hazel', 0, k + x, qx, qy, z, .9); } break; }
    case 'birches': { for (const [u, v, k] of srcPts(x, y, 2, 78, .25, .75)) { const [qx, qy] = P(u, v); stampTree(g, 'birch', 2 + (k & 1), k + x, qx, qy, z, 1); if (k === 0 && f > .2) ell(g, qx + z * .02, qy - z * .3, z * .025, z * .04, '#8a6a4a'); } break; } // a strip of bark taken
    case 'pines': { const [px, py] = P(.45, .55); stampTree(g, 'pine', 3, x, px, py, z, 1); if (!burnt || f > .1) for (let k = 0; k < 1 + Math.round(4 * f); k++) dot(g, px + (hash2(k, x, 79) - .5) * z * .04, py - z * (.05 + hash2(y, k, 80) * .3), Math.max(1.1, z * .014), 'rgba(232,160,40,.95)'); break; } // resin weeping from wounds
    case 'limes': { const [px, py] = P(.6, .62); stampTree(g, 'lime', 3, y, px, py, z, 1); if (f > .3) { g.fillStyle = '#e0d0a8'; g.fillRect(px - z * .012, py - z * .32, z * .024, z * .18); } break; } // pale stripe: where the bast was peeled
    case 'palms': { for (const [u, v, k] of srcPts(x, y, 2, 81, .3, .7)) { const [qx, qy] = P(u, v); stampTree(g, 'palm', 2 + (k & 1), k, qx, qy, z, .9 + .2 * f); } break; }
    // food
    case 'hazel': { const [px, py] = P(.5, .6); stampTree(g, 'hazel', 2, x + y, px, py, z, 1.1); if (se >= 2 && !winter) for (let k = 0; k < Math.round(7 * f); k++) dot(g, px + (hash2(k, x, 82) - .5) * z * .4, py - z * (.1 + hash2(y, k, 83) * .3), Math.max(1, z * .018), '#7a5428'); if (se >= 2) for (let k = 0; k < Math.round(5 * f); k++) { const [qx, qy] = P(.3 + hash2(k, x, 82) * .4, .55 + hash2(y, k, 83) * .3); ell(g, qx, qy, z * .015, z * .01, '#6a4a24'); } break; }
    case 'blueberry': case 'redberry': { const fr = s.k === 'blueberry' ? '#3a4a9a' : '#d02030', ripe = se === 1 || se === 2; for (const [u, v, k] of srcPts(x, y, s.k === 'blueberry' ? 4 : 2, 84, .25, .75)) { const [qx, qy] = P(u, v), sc = s.k === 'blueberry' ? .45 : .75; stampTree(g, 'elder', 1, k + x, qx, qy, z, sc); if (ripe) for (let j = 0; j < Math.round(6 * f); j++) dot(g, qx + (hash2(j, k + x, 7) - .5) * z * .45 * sc, qy - z * sc * (.1 + hash2(k + x, j, 8) * .35), Math.max(1.1, z * .016), fr); } break; }
    case 'browncap': case 'palecap': { if (se === 3) break; const cap = s.k === 'browncap' ? '#8a5a32' : '#ece6d6', n = se === 2 ? 3 + Math.round(5 * f) : 1 + Math.round(f); for (let k = 0; k < n; k++) { const a = k / n * 6.28 + hash2(x, y, 85), [qx, qy] = P(.5 + Math.cos(a) * .2, .5 + Math.sin(a) * .2); g.fillStyle = '#e8e0cc'; g.fillRect(qx - Z * .01, qy - Z * .05, Z * .02, Z * .05); ell(g, qx, qy - Z * .055, Z * .05, Z * .028, cap); ell(g, qx - Z * .015, qy - Z * .065, Z * .015, Z * .008, 'rgba(255,255,255,.35)'); } break; }
    case 'tubers': { for (const [u, v, k] of srcPts(x, y, 1 + Math.round(3 * f), 86)) { const [qx, qy] = P(u, v); g.strokeStyle = winter ? '#8a7a4a' : '#6a9a3a'; g.lineWidth = Math.max(1, Z * .015); g.beginPath(); for (let j = 0; j < 6; j++) { const a = j / 6 * 6.28; g.moveTo(qx, qy); g.lineTo(qx + Math.cos(a) * Z * .09, qy - Z * .05 + Math.sin(a) * Z * .03); } g.stroke(); if (!winter) dot(g, qx, qy - Z * .1, Z * .02, '#f0ecd8'); } break; } // feathery rosettes with a white umbel
    case 'greens': { if (winter) break; for (const [u, v, k] of srcPts(x, y, 1 + Math.round(4 * f), 87)) { const [qx, qy] = P(u, v); for (let j = 0; j < 3; j++) ell(g, qx + (j - 1) * Z * .035, qy - Z * .03, Z * .035, Z * .018, se === 0 ? '#9ad05a' : '#78b048', (j - 1) * .6); } break; }
  }
  srcFire = null; }, px, py + z * .4, z * (back ? 1.9 : 1.1), z * (back ? 3 : 2)); }
}
// what the people call a spot, shown when the pointer rests on it
function srcTipAt(e, t) {
  const el = $('srcTip'); if (!el) return; if (t >= 0 && R) { const q = heapAtScreen(...mapXY(e)); if (q) return q.c ? cacheTip(q) : heapTip(q); const cv = caveAtScreen(...mapXY(e)); if (cv >= 0 && !personAtScreen(...mapXY(e))) return caveTip(...mapXY(e), cv); const pt = pitAtScreen(...mapXY(e)); if (pt && !personAtScreen(...mapXY(e))) return pitTip(pt); } const s = t >= 0 && R && R.srcs ? srcOf(R, t) : null; if (t >= 0 && R && (ui.noFog || fog().explored[t])) { const T = treeAtScreen(...mapXY(e)); if (T && !personAtScreen(...mapXY(e)) && !(s && T.i !== t && T.st < 3)) return treeTip(e, T); }
  { const w = t >= 0 && R && !s && sowIn(R, t); if (w) { el.innerHTML = `<b>Fresh earth</b><small>${esc(sowSay(R, w))}</small>`; el.style.borderColor = '#a9834f'; const r = map.getBoundingClientRect(); el.style.left = (e.clientX - r.left + 14) + 'px'; el.style.top = (e.clientY - r.top + 12) + 'px'; el.style.display = 'block'; return; } }
  if (!s || !(ui.noFog || fog().explored[t])) { el.style.display = 'none'; return; }
  const b = R.band, K = SRC_KINDS[s.k], known = srcKnown(b, s);
  el.innerHTML = `<b>${esc(srcLabel(R, b, s))}</b><small>${esc(srcState(R, s))}${known ? '' : ' · nobody knows what it is yet'}</small>`;
  el.style.borderColor = SRC_CAT_COL[K.cat]; const r = map.getBoundingClientRect(); el.style.left = (e.clientX - r.left + 14) + 'px'; el.style.top = (e.clientY - r.top + 12) + 'px'; el.style.display = 'block';
}
// the Land window: what this spot is and what can be taken from it
function srcTileHtml(i) {
  const s = srcOf(R, i), b = R.band; if (!s && sowIn(R, i)) return sowHtml(i); if (!s) return `<h3>What could be taken here</h3><p class="note">Nothing in particular. ${R.herbC[i] > .2 ? 'Grass and weeds, like everywhere.' : ''}</p>`;
  const K = SRC_KINDS[s.k], known = srcKnown(b, s); let h = `<h3>${esc(srcLabel(R, b, s))}</h3><p class="note">${known ? esc(K.look[0].toUpperCase() + K.look.slice(1)) + '. ' : 'Nobody knows what it is yet. Someone has to bring a piece back and look at it with the others. '}${esc(srcState(R, s))[0].toUpperCase() + esc(srcState(R, s)).slice(1)}.</p>`;
  const items = [];
  if (K.food) { const names = { roots: 'roots', greens: 'greens', berries: 'berries', nuts: 'nuts', grain: 'grain', beans: 'beans', squash: 'squash' }, SE = ['spring', 'summer', 'autumn', 'winter']; for (const t in K.food) { const when = SE.filter((_, q) => K.food[t][q] > 0); if (known || K.known) items.push(`<li><b>${FOODS[t].name}</b> <small>${when.join(', ')}</small></li>`); } }
  for (const k of srcGives(K)) { if (k.startsWith('f:')) { const e = b.finds && b.finds[k.slice(2)]; if (e && e.known) items.push(`<li><b>${esc(FIND_NAME[k.slice(2)] || k.slice(2))}</b></li>`); continue; }
    if (!growsHere(R, k) || matState(b, k) < 1) continue; const g2 = GATHER[k], need = g2 && g2.need ? Object.entries(g2.need).map(([c, v]) => `${CAPS[c].toLowerCase()} ${v}+`).join(', ') : '';
    items.push(`<li><b>${RAW[k].name}</b>${need ? ` <small>needs ${need}${g2.slow ? ' (slow by hand)' : ''}</small>` : ''}${matState(b, k) < 3 ? ' <small>nobody has found a use for it yet</small>' : ''}</li>`); }
  h += items.length ? `<ul class="takes">${items.join('')}</ul>` : '';
  return h;
}
// the "What can be taken" overlay: a small marker on every spot people have seen
function drawSrcPin(g, i, cx, cy, z) {
  const s = srcOf(R, i); if (!s) return; const K = SRC_KINDS[s.k], f = clamp(srcFull(R, s), 0, 1), r = Math.max(3, z * .1), y = cy - z * .55;
  g.fillStyle = 'rgba(10,14,12,.75)'; g.beginPath(); g.arc(cx, y, r + 2, 0, 7); g.fill();
  g.strokeStyle = SRC_CAT_COL[K.cat]; g.lineWidth = Math.max(1.5, r * .45); g.beginPath(); g.arc(cx, y, r, -Math.PI / 2, -Math.PI / 2 + f * 6.283); g.stroke();
  if (z > 58) { g.fillStyle = "#e8e4d8"; g.font = `${Math.round(Math.min(13, z * .24))}px system-ui,sans-serif`; g.textAlign = 'center'; g.fillText(srcLabel(R, R.band, s).split(' ').slice(0, 3).join(' '), cx, y - r - 4); }
}
