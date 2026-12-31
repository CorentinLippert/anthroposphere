// Rounded limbs melted together into one smooth surface, with colours that run into each other. Used for the animals and the people.
import * as THREE from 'three';
export const V = (x, y, z) => new THREE.Vector3(x, y, z), C = c => new THREE.Color(c);
const h3 = (x, y, z) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647 ^ 0x5bd1e995); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
export function noise(x, y, z) { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = t => t * t * (3 - 2 * t), u = f(x - X), v = f(y - Y), w = f(z - Z), L = (a, b, t) => a + (b - a) * t; const g = (i, j, k) => h3(X + i, Y + j, Z + k);
  return L(L(L(g(0, 0, 0), g(1, 0, 0), u), L(g(0, 1, 0), g(1, 1, 0), u), v), L(L(g(0, 0, 1), g(1, 0, 1), u), L(g(0, 1, 1), g(1, 1, 1), u), v), w); }
// ---- limbs: a cone with round ends from a to b
export let P = [], extra = []; export const reset = () => { P = []; extra = []; };
export const limb = (a, b, ra, rb, col, k = .05, flat = 1) => { const p = { a, b, ra, rb, c: C(col), k, ab: b.clone().sub(a), l2: Math.max(1e-9, b.distanceToSquared(a)), flat }; P.push(p); return p; };
export const chain = (pts, r0, r1, col, k) => { for (let i = 0; i < pts.length - 1; i++) { const t = i / (pts.length - 1), u = (i + 1) / (pts.length - 1); limb(pts[i], pts[i + 1], r0 + (r1 - r0) * t, r0 + (r1 - r0) * u, col, k); } };
export const dot = (p, r, col, s) => extra.push([p, r, col, s]);
export function dist(p, q) { const t = Math.max(0, Math.min(1, ((q.x - p.a.x) * p.ab.x + (q.y - p.a.y) * p.ab.y + (q.z - p.a.z) * p.ab.z) / p.l2)); const dx = q.x - p.a.x - p.ab.x * t, dy = q.y - p.a.y - p.ab.y * t, dz = (q.z - p.a.z - p.ab.z * t) / p.flat; return Math.sqrt(dx * dx + dy * dy + dz * dz) - (p.ra + (p.rb - p.ra) * t); }
function field(q) { let d = 9; for (const p of P) { const e = dist(p, q), k = p.k, h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k * .25; } return d; }
export function mesh(paint, fur, N0 = 150, sharp = 70) { // surface nets
  const lo = V(9, 9, 9), hi = V(-9, -9, -9); for (const p of P) for (const e of [p.a, p.b]) { const r = Math.max(p.ra, p.rb) + .06; lo.min(V(e.x - r, e.y - r, e.z - r)); hi.max(V(e.x + r, e.y + r, e.z + r)); }
  const s = Math.max(hi.x - lo.x, hi.y - lo.y) / N0, n = [0, 1, 2].map(i => Math.ceil((hi.getComponent(i) - lo.getComponent(i)) / s) + 1), [nx, ny, nz] = n, D = new Float32Array(nx * ny * nz), id = (x, y, z) => x + nx * (y + ny * z), q = V();
  const B = 5, far = s * B * .9 + .13; for (let Z = 0; Z < nz; Z += B) for (let Y = 0; Y < ny; Y += B) for (let X = 0; X < nx; X += B) { q.set(lo.x + (X + 2) * s, lo.y + (Y + 2) * s, lo.z + (Z + 2) * s); const m = field(q), empty = m > far; // blocks with nothing near are left empty
    for (let z = Z; z < Math.min(nz, Z + B); z++) for (let y = Y; y < Math.min(ny, Y + B); y++) for (let x = X; x < Math.min(nx, X + B); x++) { if (empty) { D[id(x, y, z)] = m; continue; } q.set(lo.x + x * s, lo.y + y * s, lo.z + z * s); let d = field(q); if (fur && Math.abs(d) < .06) d += (noise(q.x * 26, q.y * 13, q.z * 26) - .5) * fur; D[id(x, y, z)] = d; } }
  const at = new Int32Array(nx * ny * nz).fill(-1), pos = [], ix = [], ED = []; for (let i = 0; i < 8; i++) for (let j = 1; j < 8; j <<= 1) if (!(i & j)) ED.push([i, i | j]);
  for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) { const g = []; let m = 0; for (let i = 0; i < 8; i++) { g[i] = D[id(x + (i & 1), y + (i >> 1 & 1), z + (i >> 2))]; if (g[i] < 0) m++; } if (!m || m === 8) continue;
    let X = 0, Y = 0, Z = 0, c = 0; for (const [a, b] of ED) if ((g[a] < 0) !== (g[b] < 0)) { const t = g[a] / (g[a] - g[b]); X += (a & 1) + ((b & 1) - (a & 1)) * t; Y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; Z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; c++; }
    at[id(x, y, z)] = pos.length / 3; pos.push(lo.x + (x + X / c) * s, lo.y + (y + Y / c) * s, lo.z + (z + Z / c) * s); }
  const quad = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; f ? ix.push(a, b, c, a, c, d) : ix.push(a, c, b, a, d, c); };
  for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) { const a = D[id(x, y, z)] < 0;
    if (a !== D[id(x + 1, y, z)] < 0) quad(at[id(x, y - 1, z - 1)], at[id(x, y, z - 1)], at[id(x, y, z)], at[id(x, y - 1, z)], a); if (a !== D[id(x, y + 1, z)] < 0) quad(at[id(x - 1, y, z - 1)], at[id(x - 1, y, z)], at[id(x, y, z)], at[id(x, y, z - 1)], a); if (a !== D[id(x, y, z + 1)] < 0) quad(at[id(x - 1, y - 1, z)], at[id(x, y - 1, z)], at[id(x, y, z)], at[id(x - 1, y, z)], a); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); const N = g.attributes.normal, col = new Float32Array(pos.length), c = C('#000');
  for (let i = 0; i < pos.length; i += 3) { q.set(pos[i], pos[i + 1], pos[i + 2]); let w = 0, r = 0, G = 0, b = 0; for (const p of P) { const e = Math.exp(-Math.max(0, dist(p, q) + .004) * sharp); w += e; r += p.c.r * e; G += p.c.g * e; b += p.c.b * e; } c.setRGB(r / w, G / w, b / w); paint(c, q, V(N.getX(i / 3), N.getY(i / 3), N.getZ(i / 3))); const f = 1 + (noise(q.x * 30, q.y * 14, q.z * 30) - .5) * .26 + (noise(q.x * 70, q.y * 26, q.z * 70) - .5) * .18; col[i] = c.r * f; col[i + 1] = c.g * f; col[i + 2] = c.b * f; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g; }
