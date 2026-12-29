// The ground, the sea, lakes and rivers, painted as one picture by the graphics card (WebGL2). Tiles do not show:
// soils melt into each other, slopes are lit softly, shores curve and rivers wind between banks and gravel.
// The simulation keeps its tiles; this only paints. Without WebGL2 the older drawing in ui2b.js is used.
const GND = { gl: null, off: false, seed: -1 }, RIV_K = 12; // RIV_K: river cells along one tile
const vShown = e => Math.max(.015, R.tall ? (Math.min(e, 1.3) - .12) * (R.hs || .85) + Math.max(0, e - 1.3) * .7 : e - .12 + Math.pow(Math.max(0, e - .8), 1.3) * 2.2); // the height a place is drawn at. Low hills are drawn steeper; in mountains the scale is that of the trees, so a rock wall is a little higher than a grown tree
const gNoise = (u, v, k, o) => fbm(u + 40, v + 40, 900 + k, o) - .5;
const overWall = i => { const d = R.down[i]; return !!R.tall && d >= 0 && R.elev[i] - R.elev[d] > CLIFF * .8; }; // here the water falls
// every watercourse as a winding line of close points, in tiles: place, direction, distance run, half width, how hard it bends
function riverLines() {
  if (R._rl && R._rlSeed === R.seed) return R._rl; if (R.tall) vertexHeights(); const S = R.S, lines = [], at = new Map(), caves = []; let id = 0; for (let i = 0; i < R.N; i++) if (R.cave && R.cave[i]) caves.push([i % S + .6, ((i / S) | 0) + .6]);
  for (const c of waterChains()) { id++; const T = c.tiles, P = T.map(i => { const x = i % S, y = (i / S) | 0, j = isLake(i) || overWall(i) ? 0 : .34; return [x + .5 + (hash2(x, y, 91) - .5) * j, y + .5 + (hash2(x, y, 92) - .5) * j]; });
    const W = T.map(i => R.type[i] === 1 || isLake(i) ? -1 : waterWidth(i, 1, 1)); for (let k = 0; k < W.length; k++) if (W[k] < 0) W[k] = Math.max(W[k - 1] || 0, W[k + 1] || 0) * (R.type[T[k]] === 1 ? 1.7 : 1); // a river opens out into the sea
    if (c.end === 'join' && T.length > 1) W[W.length - 1] = W[W.length - 2];
    if (c.end === 'edge' && P.length > 1) { const a = P[P.length - 2], b = P[P.length - 1]; P.push([2 * b[0] - a[0], 2 * b[1] - a[1]]); W.push(W[W.length - 1]); }
    const Q = []; for (let k = 0; k < P.length - 1; k++) { const p0 = P[Math.max(0, k - 1)], p1 = P[k], p2 = P[k + 1], p3 = P[Math.min(P.length - 1, k + 2)];
      for (let q = 0; q < 20; q++) { const t = q / 20, t2 = t * t, t3 = t2 * t, f = d => .5 * (2 * p1[d] + (p2[d] - p0[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 + (3 * p1[d] - p0[d] - 3 * p2[d] + p3[d]) * t3); Q.push([f(0), f(1), W[k] + (W[k + 1] - W[k]) * t, overWall(T[k]) || (t > .4 && overWall(T[k + 1])) ? 1 : 0]); } }
    if (Q.length < 5) continue; let s = 0;
    const M = Q.map((q, k) => { const a = Q[Math.max(0, k - 4)], b = Q[Math.min(Q.length - 1, k + 4)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; if (k) s += Math.hypot(q[0] - Q[k - 1][0], q[1] - Q[k - 1][1]);
      const o = (gNoise(s * .42, id * 7.3, 20, 2) * 1.5 + gNoise(s * 1.3, id * 3.1, 21, 2) * .4) * clamp(q[2] * 3, .35, 1) * Math.min(1, s / 1.2, (Q.length - 1 - k) * .06) * (1 - .9 * q[3]); let x = q[0] - (b[1] - a[1]) / l * o, y = q[1] + (b[0] - a[0]) / l * o;
      for (const [cx, cy] of caves) { const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy) || 1e-6, need = q[2] * .75 + .8; if (d < need) { x = cx + dx / d * need; y = cy + dy / d * need; } } // the river bends round the ground before a cave
      if (WALL.k && !q[3]) for (let n = 0; n < 14; n++) { const e = q[2] * .62 + .2, gx = (groundH(x + e, y) - groundH(x - e, y)) / e / 2, gy = (groundH(x, y + e) - groundH(x, y - e)) / e / 2, l = Math.hypot(gx, gy); if (l < .32) break; x -= gx / l * .07; y -= gy / l * .07; } // and keeps off the foot of a rock wall
      return [x, y, s, q[2]]; });
    const L = M.map((m, k) => { const a = M[Math.max(0, k - 6)], b = M[Math.min(M.length - 1, k + 6)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, tx = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l;
      return { x: m[0], y: m[1], tx, ty, s: m[2], hw: Math.max(.032, m[3] * .43 * (1 + gNoise(m[2] * .8, id * 5.7, 22, 2) * 1.3)), bend: clamp(((m[1] - (a[1] + b[1]) / 2) * tx - (m[0] - (a[0] + b[0]) / 2) * ty) * 9, -1, 1), big: m[3] > .14, fall: Q[k][3] > 0 }; });
    lines.push(L); for (const p of L) { const x = Math.floor(p.x), y = Math.floor(p.y); if (x < 0 || y < 0 || x >= S || y >= S) continue; const k = y * S + x; if (!at.has(k)) at.set(k, []); at.get(k).push(p); } }
  R._rl = { lines, at }; R._rlSeed = R.seed; return R._rl;
}
function riverPts(x, y) { const S = R.S, { at } = riverLines(), out = []; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { if (x + a < 0 || y + b < 0 || x + a >= S || y + b >= S) continue; const l = at.get((y + b) * S + x + a); if (l) out.push(...l); } return out; }
function riverAt(i) { const x = i % R.S + .5, y = ((i / R.S) | 0) + .5; let best = null, bd = 1; for (const p of riverPts(x | 0, y | 0)) { const d = Math.hypot(p.x - x, p.y - y); if (p.big && d < bd) { bd = d; best = p; } } return best; } // the middle of the river by this tile
// is this place under the water as it is drawn, or right at its edge? Camps, beds, heaps and trees keep off it
function wetSpot(x, y, gap = .1) {
  const S = R.S; if (x < 0 || y < 0 || x >= S || y >= S) return true; const fl = riverFlow(), key = gap + '|' + fl.toFixed(2); if (!R._wet || R._wetK !== key) { R._wet = new Map(); R._wetK = key; } const k = Math.round(y * 32) * 4096 + Math.round(x * 32), c = R._wet.get(k); if (c !== undefined) return c;
  const a = Math.floor(x), b = Math.floor(y), s = x - a - .5, t = y - b - .5, wx = [.5 * (.5 - s) ** 2, .75 - s * s, .5 * (.5 + s) ** 2], wy = [.5 * (.5 - t) ** 2, .75 - t * t, .5 * (.5 + t) ** 2]; let sea = 0, lake = 0, wet = false;
  for (let q = 0; q < 3; q++) for (let p = 0; p < 3; p++) { const j = clamp(b + q - 1, 0, S - 1) * S + clamp(a + p - 1, 0, S - 1), w = wx[p] * wy[q]; if (R.type[j] === 1) sea += w; else if (isLake(j)) lake += w; }
  for (const f of R.tall ? fallFeet() : []) if (Math.hypot(x - f.x, y - f.y) < f.r * POOL * .62 + gap) wet = true; // the pool under a waterfall
  if (wet) ; else if (gap && R.marsh && R.marsh[b * S + a]) wet = true; // the pools of a bog
  else if (sea > .4 - gap * .3 || lake > .4 - gap * .3) wet = true; else for (const p of riverPts(a, b)) if (Math.hypot(x - p.x, y - p.y) < p.hw * fl * 1.2 + (p.big ? gap : gap * .4)) { wet = true; break; }
  R._wet.set(k, wet); return wet; }
let _flowK = [null, -1, 1];
function riverFlow() { // how full the rivers run now, 1 = as usual: seasons and droughts
  if (_flowK[0] === R && _flowK[1] === R.day) return _flowK[2]; let t = 0, n = 0; for (let i = 0; i < R.N; i++) if (R.type[i] === 2 && !isLake(i)) { t += waterWidth(i, 1) / waterWidth(i, 1, 1); n++; } _flowK = [R, R.day, n ? t / n : 1]; return _flowK[2]; }
// how far each spot is from a river's middle (negative on one side), its half width, the distance run, and the bend
function riverMap() {
  const S = R.S, n = S * RIV_K, D = new Float32Array(n * n * 4); for (let k = 0; k < n * n; k++) D[k * 4] = 9;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const l = riverPts(x, y); if (!l.length) continue;
    for (let b = 0; b < RIV_K; b++) for (let a = 0; a < RIV_K; a++) { const u = x + (a + .5) / RIV_K, v = y + (b + .5) / RIV_K; let bp = null, bq = 1e9;
      for (const p of l) { const dx = u - p.x, dy = v - p.y; if (dx > 1.2 || dx < -1.2 || dy > 1.2 || dy < -1.2) continue; const q = Math.sqrt(dx * dx + dy * dy) - p.hw; if (q < bq) { bq = q; bp = p; } }
      if (!bp) continue; const k = ((y * RIV_K + b) * n + x * RIV_K + a) * 4, dx = u - bp.x, dy = v - bp.y, side = dy * bp.tx - dx * bp.ty;
      D[k] = (side < 0 ? -1 : 1) * (bq + bp.hw); D[k + 1] = bp.hw; D[k + 2] = bp.s + dx * bp.tx + dy * bp.ty; D[k + 3] = bp.bend + (bp.big ? 10 : 0) + (bp.fall ? 20 : 0); } }
  return D;
}
const GND_VS = `#version 300 es
in vec3 p; in vec2 gr; uniform vec2 cam, size; uniform float z; out vec2 w; out vec3 hg;
void main() { w = p.xy; hg = vec3(p.z, gr); vec2 s = vec2((p.x - p.y) * z, (p.x + p.y) * z * .5 - p.z * z * 2.4) - cam; gl_Position = vec4(s.x / size.x * 2. - 1., 1. - s.y / size.y * 2., 0., 1.); }`;
const GND_FS = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
in vec2 w; in vec3 hg; out vec4 o; uniform vec4 fl[12]; uniform sampler2D tH, tG, tS, tR; uniform sampler2D tM; uniform float z, S, seed, flow, ice, anim, T, arid, cold; uniform vec4 mk; uniform vec2 px2;
float hsh(ivec2 p, int s) { int h = p.x * 374761393 + p.y * 668265263 + (s + int(seed)) * 982451653; h = (h ^ int(uint(h) >> 13)) * 1274126177; return float(uint(h ^ int(uint(h) >> 16)) >> 8) / 16777216.; }
float vn(vec2 p, int s) { vec2 f = floor(p), t = p - f; t = t * t * (3. - 2. * t); ivec2 i = ivec2(f); return mix(mix(hsh(i, s), hsh(i + ivec2(1, 0), s), t.x), mix(hsh(i + ivec2(0, 1), s), hsh(i + ivec2(1, 1), s), t.x), t.y); }
float nz(vec2 p, int s, int oct) { float t = 0., a = .5, n = 0.; for (int k = 0; k < oct; k++) { t += a * vn(p, s + k * 17); n += a; a *= .5; p = p * 2. + 3.7; } return t / n - .5; }
vec3 bw(float s) { return vec3(.5 * (.5 - s) * (.5 - s), .75 - s * s, .5 * (.5 + s) * (.5 + s)); }
ivec2 cl(ivec2 p) { return clamp(p, ivec2(0), ivec2(int(S) - 1)); }
vec3 soft(sampler2D T, vec2 p, vec3 none) { ivec2 a = ivec2(floor(p)); vec2 s = fract(p) - .5; vec3 wx = bw(s.x), wy = bw(s.y); vec4 t = vec4(0.);
  for (int q = 0; q < 3; q++) for (int k = 0; k < 3; k++) { vec4 c = texelFetch(T, cl(a + ivec2(k - 1, q - 1)), 0); t += vec4(c.rgb, 1.) * c.a * (wx[k] * wy[q] + 1e-5); } return t.a > 0. ? t.rgb / t.a * 255. : none; }
vec4 river(vec2 p) { vec2 q = p * ${RIV_K}. - .5; ivec2 a = ivec2(floor(q)), m = ivec2(int(S) * ${RIV_K} - 1); vec2 t = fract(q);
  vec4 A = texelFetch(tR, clamp(a, ivec2(0), m), 0), B = texelFetch(tR, clamp(a + ivec2(1, 0), ivec2(0), m), 0), C = texelFetch(tR, clamp(a + ivec2(0, 1), ivec2(0), m), 0), D = texelFetch(tR, clamp(a + ivec2(1, 1), ivec2(0), m), 0);
  float lo = min(min(A.x, B.x), min(C.x, D.x)), hi = max(max(A.x, B.x), max(C.x, D.x)), la = min(min(A.z, B.z), min(C.z, D.z)), ha = max(max(A.z, B.z), max(C.z, D.z));
  if (hi - lo > .4 || ha - la > .8 || abs(A.w - D.w) > 5. || abs(B.w - C.w) > 5.) return t.x < .5 ? (t.y < .5 ? A : C) : (t.y < .5 ? B : D); // between two streams: no blending
  return mix(mix(A, B, t.x), mix(C, D, t.x), t.y); }
vec2 blocks(vec2 p, int s) { float r = floor(p.y), x = p.x + hsh(ivec2(int(r), 3), s) * 7. , c = floor(x); vec2 f = vec2(fract(x), fract(p.y)); float w = .35 + .5 * hsh(ivec2(int(c), int(r)), s + 1); // tone of the block, and how close to its joints
  float side = f.x < w ? min(f.x, w - f.x) : min(f.x - w, 1. - f.x); return vec2(hsh(ivec2(int(c) * 2 + (f.x < w ? 0 : 1), int(r)), s + 1), min(smoothstep(0., .07, side), smoothstep(0., .22, f.y)) * (.8 + .2 * f.y)); }
#define K(a, b, x) clamp(((x) - (a)) / ((b) - (a)), 0., 1.)
const vec3 ICE = vec3(214., 230., 238.);
// a bog: above 0 is open water (bogPool in bog.js works out the same)
float pool(vec2 p, float bg) { vec2 q = p + vec2(nz(p * 1.1, 92, 2), nz(p * 1.1, 93, 2)) * .9; return nz(q * 1.5, 90, 2) * 1.5 + nz(p * 5., 91, 2) * .2 - .05 - (1. - K(.16, .5, bg)) * .7 + .3 * K(.34, .54, bg) * (1. - K(.6, .85, bg)); } // a small bog always keeps a pool in its middle
void main() {
  float det = K(8., 34., z), px = 1. / z; vec2 u = w; ivec2 a = ivec2(floor(u)); vec2 s = fract(u) - .5; vec3 wx = bw(s.x), wy = bw(s.y), gx = vec3(s.x - .5, -2. * s.x, s.x + .5), gy = vec3(s.y - .5, -2. * s.y, s.y + .5);
  float land = 0., lake = 0., firm = 0., bg = 0.; vec2 sl = vec2(0.);
  for (int q = 0; q < 3; q++) for (int k = 0; k < 3; k++) { vec4 c = texelFetch(tH, cl(a + ivec2(k - 1, q - 1)), 0); land += c.y * wx[k] * wy[q]; float sw = step(1.5, c.w); firm += (c.w - 2. * sw) * wx[k] * wy[q]; bg += sw * wx[k] * wy[q]; lake += c.z * wx[k] * wy[q]; sl += c.x * vec2(gx[k] * wy[q], wx[k] * gy[q]); }
  bg -= 1.5 * (1. - land + lake); // no bog pools at the edge of the sea or a lake
  bool shore = land < .999 && land > .001; float bL = nz(u * .8, 5, 3) * .35 + nz(u * 3.5, 6, 2) * .12, L = shore ? land + bL + firm * .5 : land, W = lake > .001 ? lake + bL * .8 - firm * .5 : 0.;
  float foam = 0.; for (int k = 0; k < 12; k++) if (fl[k].z > 0. && hg.x < fl[k].w) foam = max(foam, 1. - length(u - fl[k].xy) / fl[k].z); // round the foot of a waterfall lies a pool
  foam *= 1. - K(.45, .95, length(hg.yz)); if (foam > 0.) W = max(W, .5 + (foam - .42 + nz(u * 3., 78, 2) * .35) * .9);
  bool mv = anim > .5; float cover = mv ? texture(tM, vec2(gl_FragCoord.x * px2.x, px2.y - gl_FragCoord.y * px2.x) * mk.zw + mk.xy).a : 0.; // what stands before the water
  if (mv && (cover > .97 || (L >= .5 && W < .45 && bg < .02 && abs(river(u).x) > 8.))) { o = vec4(0.); return; }
  vec3 c;
  if (L < .5) {
    c = soft(tS, u, vec3(104., 182., 184.));
    if (shore) { c = mix(c, vec3(128., 196., 186.), K(.12, .46, L) * .75); c = mix(c, vec3(196., 206., 168.), K(.4, .5, L) * .5); }
    c *= 1. + nz(vec2(u.x * 2.2 + u.y - T * .35, u.y * 5. - u.x * 2. + T * .2), 7, 2) * .1 * det; // swell running in from the west, and glints where crests cross
    float cr = nz(vec2((u.x - u.y * .3) * 1.1 - T * .3, (u.y + u.x * .3) * 3.2), 50, 2) + nz(vec2((u.x + u.y * .4) * 1.6 - T * .2, (u.y - u.x * .4) * 4. + T * .1), 51, 2); c = mix(c, vec3(190., 226., 230.), K(.2, .42, cr) * .4 * det * (1. - ice)); c = mix(c, vec3(24., 74., 104.), K(.2, .5, -cr) * .16 * det); c = mix(c, ICE, ice * .7);
    if (shore) { float e = L + nz(u * 5., 8, 2) * .05, br = sin(T * .9 + nz(u * .7, 52, 2) * 9.), ph = fract(T * .11 + nz(u * .45, 53, 2) * 1.6), at = mix(.2, .45, ph); // the wash at the edge breathes; breakers roll in one after the other
      float f = max(smoothstep(.452, .478, e + br * .016) * .85, smoothstep(at - .022, at, e) * smoothstep(at + .02, at + .004, e) * smoothstep(-.1, .02, nz(u * 1.7 + 9., 9, 2)) * .6 * sin(ph * 3.14)); c = mix(c, vec3(240., 249., 247.), f * (1. - ice)); }
    if (mv) { o = vec4(clamp(c, 0., 255.) / 255., 1.) * (1. - cover) * smoothstep(.5, .49, L); return; }
  } else {
    vec2 wa = u + vec2(nz(u * .9, 1, 3), nz(u * .9, 3, 3)) * 1.5 + vec2(nz(u * 4., 2, 2), nz(u * 4., 4, 2)) * .5; c = soft(tG, clamp(wa, vec2(0.), vec2(S - .01)), vec3(214., 198., 146.));
    float big = nz(u * .28, 10, 3); vec3 da = mix(vec3(186., 170., 104.), vec3(206., 172., 112.), arid), lu = mix(vec3(78., 112., 54.), vec3(228., 204., 146.), arid); da = mix(da, vec3(172., 164., 134.), cold); lu = mix(lu, vec3(120., 122., 82.), cold);
    c = mix(c, mix(c, big > 0. ? da : lu, .8), min(.36, abs(big) * 1.6) * (1. - K(150., 215., min(c.r, c.b)))); // dry and lush stretches, but snow stays white
    float sand = arid * K(30., 75., c.r - c.b) * K(0., 16., c.r - c.g); if (sand > 0.) { float rp = sin((u.x * .8 + u.y * .35 + nz(u * .7, 60, 2) * 1.8) * 17.); c *= 1. + rp * .05 * sand * K(16., 40., z) * K(-.1, .15, nz(u * .22, 61, 2)); } // the wind draws ripples in the sand
    float l = tanh((-sl.x * 16. - sl.y * 6.) * 1.25) * .27; c *= 1. + l * (l < 0. ? vec3(1.1, 1., .82) : vec3(1.05, 1., .85));
    c *= 1. + (nz(u * 6., 11, 2) * .17 + nz(u * 23., 12, 2) * .1 * K(30., 70., z)) * det;
    float gl = length(hg.yz), wall = K(.66, .84, gl + nz(u * 5., 70, 3) * .5); vec3 rock = vec3(0.); // a wall of rock: layers of stone, cracks, and green on the ledges
    if (gl > .35) { float al = u.x - u.y, hh = hg.x, tint = hsh(ivec2(3, 9), 71); vec3 A = mix(mix(vec3(178., 170., 156.), vec3(192., 168., 134.), tint), vec3(214., 150., 104.), arid), B = mix(mix(vec3(128., 122., 114.), vec3(142., 122., 100.), tint), vec3(168., 100., 68.), arid);
      float wv = nz(vec2(al * .5, hh * .8), 72, 2) * .5, lay = nz(vec2(al * .22, (hh + wv * .5) * 5.5), 73, 3), thin = nz(vec2(al * .8, (hh + wv * .3) * 26.), 74, 2), cr = nz(vec2(al * 2.6 + wv * 3., hh * 2.6), 75, 4), fine = nz(vec2(al * 22., hh * 16.), 76, 2);
      float jx = nz(vec2(al * 1.7, hh * 3.1), 85, 3), jy = nz(vec2(al * 1.1, hh * 1.3), 86, 3); vec2 b1 = blocks(vec2(al * 1.1 + jx * 1.1, hh * 3.4 + jy * 2.6), 82), b2 = blocks(vec2(al * 3.4 + jx * 3.2, hh * 9. + jy * 6.5), 84); float jo = K(-.16, .2, nz(vec2(al * .9, hh * 2.2), 87, 3)), jp = K(-.1, .24, nz(vec2(al * 1.9 + 9., hh * 4.), 88, 3)); // crooked beds of stone, broken into blocks, and the blocks into smaller ones
      rock = mix(B, A, clamp(.5 + lay * 1.1 + (b1.x - .5) * .55 + (b2.x - .5) * .4 + cr * .5, 0., 1.)); rock *= 1. + thin * .16 + fine * .26 * det; rock *= mix(1., .62 + .38 * b1.y, .25 + .65 * jo) * mix(1., .74 + .26 * b2.y, .9 * jp * det); rock *= 1. + jx * .5; // the joints open in some places and close in others
      vec3 nn = normalize(vec3(-hg.yz, 1.8)); rock *= .7 + .56 * max(0., dot(nn, normalize(vec3(-.5, .62, .5))));
      float led = K(.06, .2, thin * .5 + nz(vec2(al * 2.2, hh * 5.), 77, 3) + .02) * (1. - arid) * (1. - K(1.6, 3.2, hh) * .8); rock = mix(rock, mix(vec3(58., 88., 42.), vec3(96., 128., 58.), K(-.2, .2, fine)) * (.62 + .4 * nn.y), led * .8 * (1. - ice * .6)); rock = mix(rock, vec3(226., 232., 236.), ice * .35 * K(0., .2, lay));
      c = mix(c, rock, wall); }
    if (shore) { float b = clamp(1. - (L - .5) / .33 + nz(u * 2., 14, 2) * .5, 0., 1.); c = mix(c, mix(vec3(226., 208., 156.), vec3(228., 232., 232.), ice), min(.9, b * 1.25)); if (L < .535) c = mix(c, vec3(168., 148., 108.), .6); }
    float wet = 0.;
    if (bg > .02) { float pl = pool(u, bg), sod = K(.04, .5, bg + nz(u * 1.6, 94, 2) * .5) * (1. - K(150., 205., min(c.r, c.b)) * .85); // sodden ground: peat, green moss, and here and there red
      if (!mv) { float m1 = nz(u * 3.1, 95, 3), m2 = nz(u * 13., 96, 2); vec3 sd = mix(vec3(88., 78., 50.), vec3(112., 124., 58.), K(-.12, .1, m1 + m2 * .4)); sd = mix(sd, vec3(136., 88., 58.), K(.1, .24, nz(u * 2.3, 97, 2) + m2 * .35) * .6); sd *= 1. + m2 * .5 * det;
      c = mix(c, sd, sod * .82); c = mix(c, vec3(60., 51., 34.), K(-.16, -.01, pl) * .72 * (1. - ice * .5)); }
      float e = .035; if (!mv && pl < 0.) { c = mix(c, vec3(40., 30., 20.), K(-.02, .05, pool(u + e, bg)) * .85); c = mix(c, vec3(150., 146., 92.), K(-.055, -.005, pl) * K(.0, -.08, pool(u + e, bg)) * .3); } // the far bank shows its cut peat, the near one a lip of light
      float pw = smoothstep(-.012, .012, pl); if (pw > 0.) { float dp = K(0., .3, pl); vec3 q = mix(vec3(98., 92., 58.), vec3(40., 56., 54.), pow(dp, .55)); // water brown as tea, with the sky in it
        float al = u.x - u.y, ac = u.x + u.y, sk = nz(vec2(al * .8 + T * .02, ac * 1.7 - T * .03), 98, 2) + nz(vec2(al * 2.4 - T * .05, ac * 9. + T * .06), 99, 2) * .35; q = mix(q, vec3(138., 172., 178.), K(-.06, .26, sk) * (.25 + .4 * dp));
        q *= 1. - .5 * K(.02, -.1, pool(u - e * 1.5, bg)); // the bank throws its shadow and its likeness on the water
        float dw = nz(u * 21., 100, 2) * .7 + nz(u * 4., 101, 2) + .1 - pl * 1.1; q = mix(q, mix(vec3(98., 126., 48.), vec3(138., 158., 72.), K(-.2, .2, nz(u * 40., 102, 1))), K(.1, .16, dw) * .85 * det * (1. - arid * .6)); // duckweed drifts to the edges
        q = mix(q, ICE - nz(u * 6., 103, 3) * 40., ice * .85); c = mix(c, q, mv ? 1. : pw); wet = pw; } }
    vec4 r = river(u); float d = abs(r.x); bool fall = r.w > 15.; if (fall) r.w -= 20.;
    if (r.x < 8. && d - r.y < .75) { bool B = r.w > 5.; float bend = B ? r.w - 10. : r.w, sg = r.x < 0. ? -1. : 1., al = r.z;
      float drop = K(.8, 2.2, gl), hw = (1. + drop * .35) * max(r.y * flow * (1. + nz(vec2(al * 1.6, sg * 9. + 3.), 23, 2) * .5) + nz(u * 6., 24, 2) * .05 * min(1., r.y * 5.), px * .8); if (fall) hw = max(hw, .1 * drop); float e = d - hw;
      float inn = B ? clamp(-sg * bend + nz(vec2(al * .5, sg * 4.), 25, 2) * .9, 0., 1.) : 0., bar = B ? .03 + inn * .26 : .012, fr = nz(u * 7., 26, 2);
      vec3 g0 = c, g = mix(c, vec3(82., 122., 56.), clamp(1. - (e - bar) / (B ? .42 : .16) + fr * .9, 0., 1.) * .6 * (1. - ice)); // lush strip, gravel inside the bends, dark wet earth
      float gr = clamp((bar - e) / .06 + fr * 1.6, 0., 1.), h = hsh(ivec2(u * 38.), 27); g = mix(g, mix(vec3(174., 162., 126.), h > .72 ? vec3(198., 190., 166.) : h < .2 ? vec3(128., 120., 100.) : vec3(174., 162., 126.), det), gr * .9);
      g = mix(g, vec3(84., 78., 52.), clamp(1. - e / (.03 + (1. - inn) * .03), 0., 1.) * .6);
      float t = clamp(r.x / hw, -1., 1.), th = clamp(bend * .5 + nz(vec2(al * .6, 2.), 28, 2) * .5, -.55, .55), dep = clamp(1. - abs(t - th) / (1. + abs(th)) - inn * .15, 0., 1.);
      float dp = clamp(pow(dep, .8) * (B ? 1.15 : .55) + nz(vec2(al * .9, r.x * 2.2), 29, 3) * .55, 0., 1.);
      vec3 q = dp < .35 ? mix(vec3(148., 166., 128.), vec3(98., 156., 152.), dp / .35) : mix(vec3(98., 156., 152.), vec3(58., 118., 134.), (dp - .35) / .65);
      float run = al - T * (B ? .62 : .4); q *= 1. + nz(vec2(run * 1.5, r.x * 9.), 30, 3) * .32 * det; // run: the pattern slides downstream
      if (B) { float rf = nz(vec2(al * .55, 6.), 31, 2), sp = nz(vec2(run * 4., r.x * 15.), 32, 2); q = mix(q, vec3(222., 238., 236.), K(.16, .3, rf) * .55 * K(.05, .19, sp) * det); q = mix(q, vec3(200., 228., 232.), clamp((sp - .1) * 4., 0., .42) * det); }
      g = mix(g, g0 * (1. - .35 * K(.3, 0., e)), drop); // no gravel on a wall: wet dark rock beside the fall
      float rap = K(.25, .9, gl) * (1. - drop); q = mix(q, vec3(232., 242., 242.), rap * K(-.12, .16, nz(vec2(run * 3., r.x * 11.), 33, 3)) * (B ? .9 : .6)); // rapids
      if (foam > 0.) q = mix(q, vec3(240., 247., 247.), clamp(foam * 1.5 + nz(vec2(run * 2.2, r.x * 6.) + T * .3, 34, 3) * 1.6 * step(.02, foam), 0., .95));
      if (drop > 0.) { float x = r.x / max(hw, .01), v = hg.x * 2.6 + T * 2.4, s1 = nz(vec2(r.x * 34. + 4., v * .9), 35, 3), s2 = nz(vec2(r.x * 15., v * 2.2 + s1), 36, 2); // the water falls in long white threads
        vec3 f = mix(vec3(158., 194., 204.), vec3(252., 254., 254.), K(-.3, .1, s1 * .8 + s2 * .8)); f *= 1. - .12 * K(.4, 1., abs(x)); q = mix(q, f, drop); }
      if (shore) q = mix(q, vec3(118., 188., 182.), K(.8, .5, L) * .8);
      q = mix(mix(q, vec3(196., 206., 178.), K(-.018, 0., e) * .35), ICE, ice * .75);
      float ed = smoothstep(-.6 * px, .6 * px, e); if (gl > .3) { float x = abs(r.x) / max(hw, .01), th = nz(vec2(r.x * 19., 3.), 37, 2) + nz(vec2(r.x * 9., hg.x * .7), 38, 2) * .5; ed = max(ed, fall ? drop * smoothstep(.0, .22, x * .62 - .42 + th * .8) : K(.4, .75, gl)); } /* water runs down a wall only where the river goes over the edge */ wet = mv ? max(1. - ed, wet * ed) : 1. - ed; c = mv && wet <= 1. - ed ? q : mix(q, g, ed); } // a bog pool may lie close by the river
    if (W > .34) { float d2 = K(.5, 1., W) + nz(u * 1.3, 40, 2) * .3; vec3 q = mix(vec3(138., 178., 150.), vec3(84., 150., 160.), K(0., .3, d2)); q = mix(q, vec3(52., 112., 134.), K(.3, 1., d2)); q *= 1. + nz(vec2(u.x + u.y * .4 - T * .2, u.y * 4. - u.x * 2. + T * .12), 41, 2) * .14 * det; float lr = nz(vec2(u.x * 1.4 - T * .16, u.y * 4.), 42, 2) + nz(vec2(u.x * 1.8 + T * .1, u.y * 5. + u.x), 43, 2); q = mix(q, vec3(178., 214., 220.), K(.2, .44, lr) * .32 * det); if (foam > 0.) q = mix(q, vec3(238., 246., 246.), clamp((foam - .55) * 1.6 + (nz(u * 7. - T * .25, 79, 3) + nz(u * 4. + T * .2, 80, 2)) * 1.3 * K(.2, .6, foam), 0., .92)); q = mix(q, ICE, ice * .75);
      c = mix(c, vec3(86., 122., 60.), K(.34, .42, W) * .5 * (1. - ice)); c = mix(c, vec3(182., 170., 130.), K(.43, .47, W) * .8); c = mix(c, vec3(110., 104., 76.), K(.48, .5, W) * .5); float lw = smoothstep(-.6, .6, (W - .5) * z * 1.6); c = mv ? (lw > 0. ? mix(wet > 0. ? c : q, q, lw) : c) : mix(c, q, lw); wet = max(wet, lw); }
    if (mv) { o = vec4(clamp(c, 0., 255.) / 255., 1.) * wet * (1. - cover); return; }
  }
  o = vec4(clamp(c, 0., 255.) / 255., 1.);
}`;
function groundInit() {
  if (GND.off) return null; if (GND.gl) { if (!GND.gl.isContextLost()) return GND.gl; GND.gl = null; GND.lost = (GND.lost || 0) + 1; if (GND.lost > 2) { GND.off = true; return null; } } // a card that keeps losing the picture: back to the older drawing
  try { const cv = document.createElement('canvas'), gl = cv.getContext('webgl2', { alpha: true, antialias: false, depth: false, premultipliedAlpha: true }); if (!gl) throw 0;
    const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, GND_VS)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, GND_FS)); gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(P)); gl.useProgram(P);
    GND.u = {}; for (const n of ['cam', 'size', 'z', 'S', 'seed', 'flow', 'ice', 'anim', 'T', 'mk', 'px2', 'arid', 'cold', 'fl']) GND.u[n] = gl.getUniformLocation(P, n);
    GND.tex = ['tH', 'tG', 'tS', 'tR', 'tM'].map((n, k) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, t); for (const q of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, q, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.uniform1i(gl.getUniformLocation(P, n), k); return t; });
    const loc = gl.getAttribLocation(P, 'p'), lg = gl.getAttribLocation(P, 'gr'); GND.vb = gl.createBuffer(); GND.ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, GND.vb); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 20, 0); gl.enableVertexAttribArray(lg); gl.vertexAttribPointer(lg, 2, gl.FLOAT, false, 20, 12); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, GND.ib);
    GND.max = gl.getParameter(gl.MAX_TEXTURE_SIZE); GND.seed = -1; return GND.gl = gl; } catch (e) { GND.off = true; GND.err = String(e && e.message || e); return null; }
}
function groundTex(gl, k, n, data) { gl.activeTexture(gl.TEXTURE0 + k); if (data instanceof Float32Array) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, n, n, 0, gl.RGBA, gl.FLOAT, data); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, data); }
// the land as triangles, back to front so that hills hide what lies behind; tiles with a rock wall are cut much finer.
// Each point carries its place, its height and how steeply the land rises there towards x and y
const FINE = 8, POOL = 2.3; // POOL: how far the pool under a fall reaches, in widths of the fall
function groundMesh() {
  const S = R.S, n = S + 1, V = [], I = [], K = WALL.k, at = new Int32Array(n * n).fill(-1);
  const put = (x, y) => { const e = .05, x0 = Math.max(0, x - e), x1 = Math.min(S, x + e), y0 = Math.max(0, y - e), y1 = Math.min(S, y + e); V.push(x, y, groundH(x, y), K ? (groundH(x1, y) - groundH(x0, y)) / (x1 - x0) : 0, K ? (groundH(x, y1) - groundH(x, y0)) / (y1 - y0) : 0); return V.length / 5 - 1; };
  const corner = (x, y) => { const k = y * n + x; return at[k] < 0 ? at[k] = put(x, y) : at[k]; };
  const rows = []; let top = 0; for (const h of VH) top = Math.max(top, h);
  for (let s = 0; s <= 2 * S - 2; s++) for (let x = Math.max(0, s - S + 1); x <= Math.min(S - 1, s); x++) { const y = s - x, k = y * n + x; if (rows.length <= s) rows.push(I.length);
    if (!K || !(K[k] || K[k + 1] || K[k + n] || K[k + n + 1])) { const a = corner(x, y), b = corner(x + 1, y), c = corner(x + 1, y + 1), d = corner(x, y + 1); I.push(a, b, c, a, c, d); continue; }
    const m = FINE + 1, o = V.length / 5; for (let b = 0; b < m; b++) for (let a = 0; a < m; a++) put(x + a / FINE, y + b / FINE);
    for (let t = 0; t <= 2 * FINE - 2; t++) for (let a = Math.max(0, t - FINE + 1); a <= Math.min(FINE - 1, t); a++) { const p = o + (t - a) * m + a; I.push(p, p + 1, p + m + 1, p, p + m + 1, p + m); } }
  const falls = new Float32Array(48); fallFeet().slice(0, 12).forEach((f, k) => falls.set([f.x, f.y, f.r * POOL, f.h0 + .3], k * 4));
  return { V: new Float32Array(V), I: new Uint32Array(I), falls, rows: rows.concat(I.length), top }; }
// only the rows of land that can be in view, from the farthest to the nearest (a mountain below the view can still reach up into it)
function drawRows(gl, H) { const z = cam.z, n = GND.rows.length - 1, a = clamp(Math.floor(cam.y / z * 2) - 3, 0, n), b = clamp(Math.ceil((cam.y + H + GND.top * HS()) / z * 2) + 3, a, n), o = GND.rows[a]; if (GND.rows[b] > o) gl.drawElements(gl.TRIANGLES, GND.rows[b] - o, gl.UNSIGNED_INT, o * 4); }
// the foot of every waterfall: where it lands, how high it falls (in units of VH), how wide it is
function fallFeet() {
  if (GND.feet && GND.feet.R === R) return GND.feet.L; vertexHeights(); const L = [], S = R.S; if (R.tall) for (const [i, d, , acc] of fallsOf(R)) { let best = null; const a = [i % S + .5, ((i / S) | 0) + .5], b = [d % S + .5, ((d / S) | 0) + .5], h1 = groundH(...a), dx = b[0] - a[0], dy = b[1] - a[1];
    for (let t = .2; t <= 1.6; t += .05) { const x = a[0] + dx * t, y = a[1] + dy * t, h = groundH(x, y); if (!best || h < best.h0 - .04) best = { x, y, h0: h }; }
    const p = riverPts(best.x | 0, best.y | 0).sort((p, q) => Math.hypot(p.x - best.x, p.y - best.y) - Math.hypot(q.x - best.x, q.y - best.y))[0]; if (!p || h1 - best.h0 < .35) continue; L.push({ i, d, x: p.x, y: p.y, h0: best.h0, drop: h1 - best.h0, r: Math.max(.16, p.hw * 1.35), acc, big: p.big }); }
  GND.feet = { R, L }; return L; }
// spray drifts up from the foot of a fall, and with the sun behind you there is a rainbow in it
let _puff = null;
function puff() { if (_puff) return _puff; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(244,250,252,1)'); r.addColorStop(.45, 'rgba(240,248,251,.45)'); r.addColorStop(1, 'rgba(238,247,250,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return _puff = c; }
function drawSpray(g, W, H, z, t) {
  if (!R.tall || z < 9 || frozen()) return; const F = ui.noFog ? null : fog(), fl = riverFlow();
  // clouds hang about the high walls and drift with the west wind; more of them in rain
  if (z < 70) { const n = rainHere(R) > 1 ? 11 : 6, im = puff(); for (let k = 0; k < n; k++) { const S = R.S, x = ((t * (.05 + .04 * hash2(k, 1, 78)) + hash2(k, 2, 78) * (S + 16)) % (S + 16)) - 8, y = 2 + hash2(k, 3, 78) * S * .3, cx = clamp(x, 0, S - .01), h = groundH(cx, clamp(y + 3, 0, S - .01)); if (h < .7) continue;
    const px = (x - y) * z - cam.x, py = (x + y) * z * .5 - (h + .5) * HS() - cam.y, w = z * (3 + 3 * hash2(k, 4, 78)); if (px < -w * 2 || px > W + w * 2 || py < -w || py > H + w) continue; const near = clamp((x + 8) / 8, 0, 1) * clamp((S + 8 - x) / 8, 0, 1);
    stand(g, x + y + 5, g => { g.save(); for (let q = 0; q < 6; q++) { g.globalAlpha = (.2 + .1 * hash2(k, q, 79)) * near; const u = (q - 2.5) * w * .36 + Math.sin(t * .05 + q + k) * w * .06, s = w * (.5 + .4 * hash2(q, k, 80)) * (1 - Math.abs(q - 2.5) * .13); g.drawImage(im, px + u - s, py + (hash2(k, q, 81) - .5) * w * .16 - s * .3, s * 2, s * .62); } g.restore(); }, px, py, w * 1.6, w * .4); } }
  for (const f of fallFeet()) { if (F && !F.explored[f.d] || behindWall(f.d)) continue; const px = (f.x - f.y) * z - cam.x, py = (f.x + f.y) * z * .5 - f.h0 * HS() - cam.y, hh = f.drop * HS(), r = f.r * z; if (px < -hh || px > W + hh || py < -hh || py - hh * 1.3 > H) continue;
    stand(g, f.x + f.y + .35, g => { g.save(); const n = f.big ? 16 : 6, im = puff();
      for (let k = 0; k < n; k++) { const l = t * (.09 + .05 * hash2(k, f.i, 71)) + hash2(k, f.i, 72), c = Math.floor(l), q = l - c, a = hash2(k, c, 73) - .5, w = r * (1.1 + q * 2.6) * (.8 + .6 * hash2(k, c, 74)); g.globalAlpha = Math.sin(Math.PI * Math.pow(q, .6)) * (f.big ? .34 : .22) * Math.min(1.2, fl); g.drawImage(im, px + a * r * 2.6 + q * r * 1.1 - w, py - q * hh * (.3 + .4 * hash2(k, c, 75)) - w * .7, w * 2, w * 1.5); }
      const sun = 1 - darkness(dayPhase()); if (f.big && z > 13 && sun > .6 && !(rainHere(R) > 1)) { const cx = px + r * 1.4, cy = py + r * .3, R0 = Math.max(r * 2.6, hh * .4), gr = g.createRadialGradient(cx, cy, R0 * .86, cx, cy, R0); ['255,90,90', '255,190,90', '250,240,120', '120,220,140', '110,170,250', '170,120,230'].forEach((c, k) => gr.addColorStop(.12 + .15 * (5 - k), `rgba(${c},.5)`)); gr.addColorStop(0, 'rgba(170,120,230,0)'); gr.addColorStop(1, 'rgba(255,90,90,0)');
        g.globalAlpha = .5 * (sun - .6) / .4 * (.75 + .25 * Math.sin(t * .4 + f.i)); g.strokeStyle = gr; g.lineWidth = R0 * .14; g.beginPath(); g.arc(cx, cy, R0 * .93, Math.PI * 1.08, Math.PI * 1.62); g.stroke(); }
      g.restore(); }, px + r * .5, py, r * 4.6 + hh * .1, hh * .8 + r * 3); } }
// paints what the camera sees into g; false when this device cannot, so the older drawing takes over
function drawGround(g, r) {
  const gl = groundInit(); if (!gl) return false; const S = R.S, z = cam.z, U = GND.u; vertexHeights();
  if (GND.seed !== R.seed || GND.R !== R) { if (S * RIV_K > GND.max) { GND.off = true; return false; }
    const M = groundMesh(), H = new Float32Array(R.N * 4), C = new Uint8Array(R.N * 4);
    for (let i = 0; i < R.N; i++) { const sea = R.type[i] === 1; H[i * 4] = sea ? 0 : vShown(R.elev[i]); H[i * 4 + 1] = sea ? 0 : 1; H[i * 4 + 2] = isLake(i) ? 1 : 0; H[i * 4 + 3] = (R.cave && R.cave[i] ? 1 : 0) + (R.marsh && R.marsh[i] ? 2 : 0); /* the shore does not eat into a cave */ if (sea) { const c = seaCol(i, i % S, (i / S) | 0); C.set([c[0], c[1], c[2], 255], i * 4); } }
    gl.bufferData(gl.ARRAY_BUFFER, M.V, gl.STATIC_DRAW); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, M.I, gl.STATIC_DRAW); GND.rows = M.rows; GND.top = M.top; groundTex(gl, 0, S, H); groundTex(gl, 2, S, C); groundTex(gl, 3, S * RIV_K, riverMap()); gl.uniform4fv(U.fl, M.falls); GND.seed = R.seed; GND.R = R; }
  const G = new Uint8Array(R.N * 4); for (let i = 0; i < R.N; i++) if (R.type[i] !== 1) { const c = groundCol(i, true); G[i * 4] = clamp(c[0], 0, 255); G[i * 4 + 1] = clamp(c[1], 0, 255); G[i * 4 + 2] = clamp(c[2], 0, 255); G[i * 4 + 3] = 255; } groundTex(gl, 1, S, G);
  const cv = gl.canvas, q = Math.min(g.getTransform().a || 1, Math.sqrt((GND.px || 3.5e6) / (r.width * r.height)), GND.max / r.width, GND.max / r.height), w = Math.round(r.width * q), h = Math.round(r.height * q); // soft colours need no more than 3.5 million points, slow cards get fewer
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const t0 = performance.now(); gl.disable(gl.SCISSOR_TEST); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.disable(gl.SCISSOR_TEST); gl.uniform1f(U.anim, 0); gl.uniform1f(U.T, 0);
  gl.uniform2f(U.cam, cam.x, cam.y); gl.uniform2f(U.size, r.width, r.height); gl.uniform1f(U.z, z); gl.uniform1f(U.S, S); gl.uniform1f(U.seed, R.seed % 9973); gl.uniform1f(U.flow, riverFlow()); gl.uniform1f(U.ice, frozen() ? 1 : 0); gl.uniform1f(U.arid, R.climate && R.climate.desert || 0); gl.uniform1f(U.cold, R.climate && R.climate.tundra || 0);
  drawRows(gl, r.height); if (gl.isContextLost()) return false;
  g.drawImage(cv, 0, 0, r.width, r.height); if (performance.now() - t0 > 90) GND.px = Math.max(6e5, (GND.px || 3.5e6) * .6); return true;
}
// boulders in the shallows and on the gravel
function riverStones(g, i, x, y, cx, cy, z) {
  const l = riverLines().at.get(i); if (!l || isLake(i) || nearWall(i)) return; const fl = riverFlow();
  for (let k = 0; k < l.length; k += 3) { const p = l[k], h = hash2(p.s * 40 | 0, i, 33); if (!p.big || h > .3) continue; const o = p.hw * fl * (.85 + hash2(k, i, 35) * .35) * (hash2(k, i, 34) > .5 ? 1 : -1), u = p.x - p.ty * o - x, v = p.y + p.tx * o - y; if (u < 0 || v < 0 || u > 1 || v > 1) continue;
    const [px, py] = tp(cx, cy, z, u, v), rr = z * (.025 + h * .16);
    g.fillStyle = 'rgba(28,44,44,.35)'; g.beginPath(); g.ellipse(px + rr * .15, py + rr * .3, rr * 1.3, rr * .7, 0, 0, 7); g.fill(); g.fillStyle = '#77736a'; g.beginPath(); g.ellipse(px, py, rr * 1.1, rr * .72, h * 2, 0, 7); g.fill(); g.fillStyle = '#aaa597'; g.beginPath(); g.ellipse(px - rr * .15, py - rr * .2, rr * .8, rr * .42, h * 2, 0, 7); g.fill(); }
}
// ---- the water in motion. Several times a second only the water is painted again, a little further on, and laid over the picture.
// A small mask (J.mask) knows what stands before the water: trees, stones, fords. It is drawn along with the landscape.
const MASK_Q = .5, WAVE = { q: 1, gap: 45, slow: 0, on: true, last: 0, n: 0 }; // q: sharpness, gap: ms between two pictures; both give way on slow devices
function maskStart(J, w, h) { if (!WAVE.on || GND.off) return null; let cv = ui.maskSpare; ui.maskSpare = null; if (!cv) cv = document.createElement('canvas'); const mw = Math.ceil(w * MASK_Q), mh = Math.ceil(h * MASK_Q); if (cv.width !== mw || cv.height !== mh) { cv.width = mw; cv.height = mh; } const m = cv.getContext('2d'); m.setTransform(1, 0, 0, 1, 0, 0); m.globalAlpha = 1; m.clearRect(0, 0, mw, mh); m.setTransform(MASK_Q, 0, 0, MASK_Q, 0, 0); J.maskG = m; J.mask = cv; return m; }
const wallSpot = (x, y) => nearWall(clamp(Math.floor(y), 0, R.S - 1) * R.S + clamp(Math.floor(x), 0, R.S - 1)) && Math.hypot(groundH(x + .06, y) - groundH(x - .06, y), groundH(x, y + .06) - groundH(x, y - .06)) > .1; // too steep for anything to lie or grow on
function byWater(i) { // can something on this tile stand before water?
  if (!R._byW || R._byWSeed !== R.seed) { const S = R.S, F = new Uint8Array(R.N), { at } = riverLines(); for (let k = 0; k < R.N; k++) { if (R.type[k] === 0 && !at.has(k)) continue; const x = k % S, y = (k / S) | 0; for (let b = -1; b <= 5; b++) for (let a = -1; a <= 5; a++) if (Math.abs(a - b) < 4 && x + a >= 0 && y + b >= 0 && x + a < S && y + b < S) F[(y + b) * S + x + a] = 1; } R._byW = F; R._byWSeed = R.seed; }
  return R._byW[i]; }
function drawWaves(g, W, H, now) {
  const C = ui.cache, gl = GND.gl; if (!WAVE.on || !gl || !C || !C.soft || !C.mask || frozen() || GND.R !== R || cam.z < 9 || gl.isContextLost()) return false;
  const dt = now - (WAVE.prev || now); WAVE.prev = now; if (dt > 0 && dt < 400) { WAVE.slow = WAVE.slow * .97 + dt * .03; if (++WAVE.n > 90 && WAVE.slow > 55) { WAVE.n = 0; WAVE.slow = 30; if (WAVE.q > .5) WAVE.q = .5; else if (WAVE.gap < 90) WAVE.gap = 120; else { WAVE.on = false; return false; } } }
  const z = cam.z, k = z / C.cz, q = Math.min(WAVE.q * Math.min(1.25, devicePixelRatio || 1), Math.sqrt(1.4e6 / (W * H))), w = Math.round(W * q), h = Math.round(H * q), cv = gl.canvas, U = GND.u;
  if (cv.width < w || cv.height < h) { cv.width = Math.max(cv.width, w); cv.height = Math.max(cv.height, h); }
  const L = WAVE.pic, still = L && L.z === z && L.C === C && L.W === W && L.H === H && L.x === cam.x && L.y === cam.y;
  if (!still || now - WAVE.last > WAVE.gap) {
    if (WAVE.mask !== C) { gl.activeTexture(gl.TEXTURE4); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, C.mask); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); WAVE.mask = C; }
    gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, w, h); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(U.anim, 1); gl.uniform1f(U.T, now / 1000 % 5000); gl.uniform2f(U.cam, cam.x, cam.y); gl.uniform2f(U.size, W, H); gl.uniform1f(U.z, z); gl.uniform1f(U.S, R.S); gl.uniform1f(U.seed, R.seed % 9973); gl.uniform1f(U.flow, riverFlow()); gl.uniform1f(U.ice, 0);
    const mw = C.W * CACHE_M * k, mh = C.H * CACHE_M * k; gl.uniform2f(U.px2, 1 / q, H); gl.uniform4f(U.mk, (cam.x - C.cx * k) / mw, (cam.y - C.cy * k) / mh, 1 / mw, 1 / mh);
    drawRows(gl, H); if (gl.isContextLost()) return false;
    const P = GND.wave || (GND.wave = document.createElement('canvas')); if (P.width !== w || P.height !== h) { P.width = w; P.height = h; } const p = P.getContext('2d'); p.globalCompositeOperation = 'copy'; p.drawImage(cv, 0, cv.height - h, w, h, 0, 0, w, h);
    WAVE.last = now; WAVE.pic = { z, C, W, H, x: cam.x, y: cam.y }; }
  g.drawImage(GND.wave, 0, 0, W, H); return true;
}
// where the water cannot be painted again that often: short glints that drift downstream, light up and fade
function drawGlints(g, W, H, t) {
  const z = cam.z, S = R.S; if (z < 14 || frozen()) return; const fl = riverFlow();
  const hidden = i => { const x = i % S, y = (i / S) | 0; for (const [dx, dy] of [[1, 0], [0, 1], [1, 1]]) { const j = (y + dy) * S + x + dx; if (x + dx < S && y + dy < S && R.type[j] === 0 && R.bioC[j] > 9) return true; } return false; };
  g.save(); g.lineCap = 'round'; g.lineWidth = Math.max(1, z * .018);
  for (const L of riverLines().lines) { if (!L[L.length >> 1].big) continue; const len = L[L.length - 1].s, n = Math.floor(len / .55);
    for (let k = 0; k < n; k++) { const life = t * .3 + hash2(k, n, 61), c = Math.floor(life), f = life - c, s = hash2(k, c, 62) * len + f * .9, q = Math.floor(s / len * (L.length - 1)); if (q < 1 || q + 4 >= L.length) continue;
      const p = L[q], i = Math.floor(p.y) * S + Math.floor(p.x); if (!p.big || p.x < 0 || p.y < 0 || p.x >= S || p.y >= S || R.type[i] !== 2 || isLake(i)) continue; const [cx, cy] = iso(p.x, p.y, i); if (cx < -z || cx > W + z || cy < -z || cy > H + z || hidden(i)) continue;
      const o = (hash2(k, c, 63) - .5) * 1.3 * p.hw * fl, at = m => iso(m.x - m.ty * o, m.y + m.tx * o, i), a = at(L[q - 1]), b = at(L[q + 1]), d = at(L[q + 3]);
      g.strokeStyle = `rgba(236,248,250,${(.5 * Math.sin(Math.PI * f)).toFixed(2)})`; g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(b[0], b[1], d[0], d[1]); g.stroke(); } }
  g.restore();
}
// the edge between land in sight and land out of sight is soft: the shapes are drawn very small, then stretched
function softFog(g, W, H, z, paint) {
  const k = clamp(z * .16, 4, 9), w = Math.ceil(W / k) + 2, h = Math.ceil(H / k) + 2, cv = GND.fog || (GND.fog = document.createElement('canvas')); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h); c.setTransform(1 / k, 0, 0, 1 / k, 1, 1); paint(c); g.imageSmoothingEnabled = true; g.drawImage(cv, -k, -k, w * k, h * k);
}
