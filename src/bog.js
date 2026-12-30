// ---------------------------------------------------------------- bogs: winding pools of dark water between moss, sedge and reedmace
// The pools are painted with the ground (GND_FS in ground.js, "pool"). bogPool works out the same shape here, so plants stand on their banks and not in them.
const BOG = { R: null }, bogHere = i => !!(R.marsh && R.marsh[i]);
function bogNz(x, y, s, oct) { let t = 0, a = .5, n = 0; const S = R.seed % 9973; for (let k = 0; k < oct; k++) { const ix = Math.floor(x), iy = Math.floor(y), h = (p, q) => hash2(ix + p, iy + q, s + k * 17 + S); let u = x - ix, v = y - iy; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); t += a * ((h(0, 0) * (1 - u) + h(1, 0) * u) * (1 - v) + (h(0, 1) * (1 - u) + h(1, 1) * u) * v); n += a; a *= .5; x = x * 2 + 3.7; y = y * 2 + 3.7; } return t / n - .5; }
function bogShare(x, y) { // how far inside the bog a place lies: 1 in the middle of a wide one
  const S = R.S, a = Math.floor(x), b = Math.floor(y), s = x - a - .5, t = y - b - .5, wx = [.5 * (.5 - s) ** 2, .75 - s * s, .5 * (.5 + s) ** 2], wy = [.5 * (.5 - t) ** 2, .75 - t * t, .5 * (.5 + t) ** 2]; let w = 0; for (let q = 0; q < 3; q++) for (let p = 0; p < 3; p++) { const i = clamp(b + q - 1, 0, S - 1) * S + clamp(a + p - 1, 0, S - 1); w += wx[p] * wy[q] * (R.marsh[i] ? 1 : R.type[i] === 1 || isLake(i) ? -1.5 : 0); } return w; }
function bogPool(x, y) { // above 0: open water, deeper as it grows; below 0: how far from the bank
  const K = (a, b, q) => clamp((q - a) / (b - a), 0, 1), bg = bogShare(x, y), u = x + bogNz(x * 1.1, y * 1.1, 92, 2) * .9, v = y + bogNz(x * 1.1, y * 1.1, 93, 2) * .9; return bogNz(u * 1.5, v * 1.5, 90, 2) * 1.5 + bogNz(x * 5, y * 5, 91, 2) * .2 - .05 - (1 - K(.16, .5, bg)) * .7 + .3 * K(.34, .54, bg) * (1 - K(.6, .85, bg)); }
const bogWet = (x, y) => (u, v) => bogPool(x + u, y + v) > -.03;
function bogNear(i) { // can something on this tile stand before a pool? (the moving water is painted round it, see byWater)
  if (BOG.nR !== R) { const S = R.S, F = new Uint8Array(R.N); for (let k = 0; k < R.N; k++) if (bogHere(k)) { const x = k % S, y = (k / S) | 0; for (let b = -1; b <= 4; b++) for (let a = -1; a <= 4; a++) if (Math.abs(a - b) < 3 && x + a >= 0 && y + b >= 0 && x + a < S && y + b < S) F[(y + b) * S + x + a] = 1; } BOG.near = F; BOG.nR = R; } return BOG.near[i]; }
function bogPlants(i) { // what grows on this tile, always the same: [kind, u, v, size, seed]
  if (BOG.R !== R) { BOG.R = R; BOG.at = new Map(); } let L = BOG.at.get(i); if (L) return L; L = []; const x = i % R.S, y = (i / R.S) | 0, T = R.climate ? R.climate.baseT : 10, N = 6;
  for (let k = 0; k < N * N; k++) { const h = s => hash2(x * 37 + k, y * 41 + k * 3, 860 + s), u = (k % N + .1 + .8 * h(0)) / N, v = (((k / N) | 0) + .1 + .8 * h(1)) / N, p = bogPool(x + u, y + v), c = h(2); if (p < -.6 || wetSpot(x + u, y + v, 0) || wallSpot(x + u, y + v)) continue; // a river, lake or the sea runs here
    const kind = p > .1 ? (c < .3 && T > 4 ? 'lily' : '') : p > .03 ? (c < .2 ? 'mace' : '') : p > -.16 ? (c < .38 ? 'sedge' : c < .56 ? 'mace' : c < .72 && T < 19 ? 'bogmoss' : '') : c < .2 ? 'sedge' : c < .46 && T < 19 ? 'bogmoss' : c < .55 && T < 14 ? 'cotton' : ''; if (kind) L.push([kind, u, v, .82 + .4 * h(3), k * 7 + x * 3 + y]); }
  BOG.at.set(i, L); return L; }
function drawBogPlants(g, i, x, y, z, clear) {
  if (z < 10 || !RESIM.ready) return; const d = R.day % 360, cold = Math.min(R.T, R.woodK ? tileT(R, i, R.T) : R.T), dry = d > 235 || cold < 0, open = !frozen() && cold > 2 && d > 25 && d < 265;
  for (const [kind, u, v, sc, seed] of bogPlants(i)) { if (z < 18 && seed % 3 || kind === 'lily' && !open || kind === 'cotton' && dry || kind === 'bogmoss' && cold < 0) continue; if (clear && clear.some(([cu, cv, r]) => Math.hypot(u - cu, v - cv) < r * .55)) continue;
    const [px, py] = footAt(x + u, y + v), flat = kind === 'lily' || kind === 'bogmoss', name = (kind === 'sedge' || kind === 'mace') && dry ? kind + 'dry' : kind, n = kind === 'sedge' || kind === 'bogmoss' ? 3 : 2;
    stand(g, x + u + y + v, g => stampVar(g, name, n, seed, px, py, z, sc), px, py, z * .24, z * (flat ? .1 : .6)); } }
