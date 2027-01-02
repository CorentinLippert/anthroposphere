// ---------------------------------------------------------------- what stands in front of what
// Everything that stands on the land goes into one list with the depth of its foot (x + y on the map) and is drawn from the back to the front:
// people, animals, trees, heaps, the fire, shelters. So whoever walks behind a heap is hidden by it, and whoever walks before it hides it.
// The landscape picture (stepCache) is painted this way once; every frame only what lies around the moving and the camp's things is painted again.
let SCN = null; // the list being filled; without one, things are drawn at once
const FLAT = -1e5, OVER = 1e5; // added to the depth of what lies flat on the ground, and of marks that belong on top
const footAt = (x, y) => { const z = cam.z; return [(x - y) * z - cam.x, (x + y) * z * .5 - hAt(x, y) - cam.y]; };
// d: depth; f(g) draws it; (px, py) its foot on screen; w, h: half its width and its height, generously
function stand(g, d, f, px, py, w, h) {
  if (!SCN) return f(g); if (SCN.still) { const B = sceneHits(px - w, py - h, px + w, py + h * .12 + w * .4); if (B) SCN.L.push({ d, f, g, B, x0: px - w, x1: px + w, y0: py - h, y1: py }); return; }
  if (SCN.boxes && w) SCN.boxes.push([px - w, py - h, px + w, py + h * .12 + w * .4]); SCN.L.push({ d, f, g }); }
const byDepth = (a, b) => a.d - b.d;
// ---- the landscape, tile by tile from the back: a thing may be painted once no later tile can hold anything behind it
function sceneFlush(L, upTo) { L.sort(byDepth); let n = 0; while (n < L.length && L[n].d < upTo) { const e = L[n++]; e.f(e.g); } L.splice(0, n); }
// ---- every frame
const CELL = 64;
function sceneBoxes(boxes) { // boxes that nearly cover each other become one, then a coarse grid finds them quickly
  const M = []; for (let b of boxes) { b = [Math.floor(b[0]), Math.floor(b[1]), Math.ceil(b[2]), Math.ceil(b[3])]; for (let k = 0; k < M.length; k++) { const m = M[k], u = [Math.min(m[0], b[0]), Math.min(m[1], b[1]), Math.max(m[2], b[2]), Math.max(m[3], b[3])], A = q => (q[2] - q[0]) * (q[3] - q[1]); if (A(u) <= (A(m) + A(b)) * 1.05) { b = u; M.splice(k, 1); k = -1; } } M.push(b); }
  const G = new Map(); M.forEach(m => { for (let y = Math.floor(m[1] / CELL); y <= Math.floor(m[3] / CELL); y++) for (let x = Math.floor(m[0] / CELL); x <= Math.floor(m[2] / CELL); x++) { const k = y * 4096 + x; if (!G.has(k)) G.set(k, []); G.get(k).push(m); } }); return G; }
function sceneHits(x0, y0, x1, y1) { let out = null; for (let y = Math.floor(y0 / CELL); y <= Math.floor(y1 / CELL); y++) for (let x = Math.floor(x0 / CELL); x <= Math.floor(x1 / CELL); x++) { const c = SCN.grid.get(y * 4096 + x); if (c) for (const m of c) if (m[0] < x1 && m[2] > x0 && m[1] < y1 && m[3] > y0 && !(out && out.includes(m))) (out = out || []).push(m); } return out; }
function drawStanding(g, vis, z, t) {
  const S = R.S, L = [], boxes = [], b = R.band; SCN = { L, boxes };
  try {
    for (const i of vis) { const x = i % S, y = (i / S) | 0, [cx, cy] = iso(x + .5, y + .5, i); if (R.type[i] === 0) drawTileDyn(g, i, x, y, cx, cy, z, t); else pcHuts(g, i, z); drawPeopleOn(g, i, t); } // people wading a river are drawn too
    treesMoving(g, z, t); // a tree being cut, or coming down (forest.js)
    drawShots(g, z); drawSpray(g, cam.vw || 1e5, cam.vh || 1e5, z, t);
    if (z > 9 && boxes.length) { SCN = { L, still: true, grid: sceneBoxes(boxes) }; // the trees and plants of the landscape that reach into those places
      for (const i of vis) { if (R.type[i] !== 0 || behindWall(i)) continue; const x = i % S, y = (i / S) | 0, [cx, cy] = iso(x + .5, y + .5, i); if (sceneHits(cx - z * 2, cy - z * 3.2, cx + z * 2, cy + z)) drawTileThings(g, i, x, y, cx, cy, z, t); } }
  } finally { SCN = null; }
  L.sort(byDepth); cam.noShade = true; WIND.live = true;
  try { for (const e of L) { if (!e.B) { cam.noShade = false; e.f(g); cam.noShade = true; continue; } for (const m of e.B) { g.save(); g.beginPath(); g.rect(m[0], m[1], m[2] - m[0], m[3] - m[1]); g.clip(); e.f(g); g.restore(); } } }
  finally { cam.noShade = false; WIND.live = false; }
  return L; }
// ---- people go round what stands in the camp
function campBlocks(b) { const now = performance.now(), M = b._blk; if (M && M.camp === b.camp && now - M.at < 700) return M.L; const x = b.camp % R.S, y = (b.camp / R.S) | 0, L = [[x + .55, y + .45, .17]], piles = heapPiles(b);
  for (const { h, at } of piles) L.push([x + at[0], y + at[1], h.k === 'food' ? .22 : heapSize(h.n)]); const rk = campRack(b); if (rk) L.push([x + rk[0], y + rk[1], .2]); if (pitAt(b, b.camp)) L.push([x + PIT_AT[0], y + PIT_AT[1], .13]);
  for (const s of b.shelters || []) L.push([s.x, s.y, sbRadius({ parts: s.plan || s.parts }) * SB.m + .04]);
  Object.defineProperty(b, '_blk', { value: { camp: b.camp, at: now, L }, configurable: true, writable: true, enumerable: false }); return L; }
// the way through the camp, found on a fine grid: things in the way and water are dear, never forbidden, so there is always a way and nobody hangs
const WAY = { c: .1, r: 3.2 }, WAYN = Math.round(WAY.r * 2 / WAY.c);
const inWay = (b, x, y) => Math.abs(x - b.camp % R.S - .5) < WAY.r - .1 && Math.abs(y - ((b.camp / R.S) | 0) - .5) < WAY.r - .1;
function wayGrid(b) { // what each spot costs to cross; made again when the things in the camp change
  const L = campBlocks(b), rock = inCave(b), key = b.camp + '|' + rock + riverFlow().toFixed(2) + '|' + L.map(o => o.map(q => q.toFixed(2)).join()).join(';'), G = b._way; if (G && G.key === key) return G;
  const x0 = b.camp % R.S + .5 - WAY.r, y0 = ((b.camp / R.S) | 0) + .5 - WAY.r, A = new Uint8Array(WAYN * WAYN); for (let j = 0; j < WAYN; j++) for (let i = 0; i < WAYN; i++) { const x = x0 + (i + .5) * WAY.c, y = y0 + (j + .5) * WAY.c; A[j * WAYN + i] = L.some(o => Math.hypot(x - o[0], y - o[1]) < o[2]) ? 15 : wetSpot(x, y, 0) || (rock && caveBlocks(x - b.camp % R.S, y - ((b.camp / R.S) | 0))) ? 40 : 1; }
  const N = { key, x0, y0, A }; Object.defineProperty(b, '_way', { value: N, configurable: true, writable: true, enumerable: false }); return N; }
function wayClear(G, x, y, tx, ty) { const d = Math.hypot(tx - x, ty - y), n = Math.ceil(d / .05); for (let k = 0; k <= n; k++) { const i = Math.floor((x + (tx - x) * k / (n || 1) - G.x0) / WAY.c), j = Math.floor((y + (ty - y) * k / (n || 1) - G.y0) / WAY.c); if (i >= 0 && j >= 0 && i < WAYN && j < WAYN && G.A[j * WAYN + i] > 1) return false; } return true; }
function wayFind(G, x, y, tx, ty) { // cheapest way over the grid, then only its corners
  const at = (x, y) => clamp(Math.floor((y - G.y0) / WAY.c), 0, WAYN - 1) * WAYN + clamp(Math.floor((x - G.x0) / WAY.c), 0, WAYN - 1), s = at(x, y), e = at(tx, ty), D = new Float32Array(WAYN * WAYN).fill(1e9), B = new Int16Array(WAYN * WAYN).fill(-1), Q = [[]]; D[s] = 0; Q[0].push(s); // buckets of rising cost
  const ex = e % WAYN, ey = (e / WAYN) | 0; for (let q = 0; q < Q.length; q++) { const L = Q[q]; if (!L) continue; for (let h = 0; h < L.length; h++) { const c = L[h]; if (Math.floor(D[c]) !== q) continue; if (c === e) { q = Q.length; break; } const i = c % WAYN, j = (c / WAYN) | 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const a = i + dx, o = j + dy; if (!(dx || dy) || a < 0 || o < 0 || a >= WAYN || o >= WAYN) continue; const m = o * WAYN + a, d = D[c] + G.A[m] * (dx && dy ? 1.414 : 1); if (d < D[m] - 1e-4) { D[m] = d; B[m] = c; const f = Math.floor(d); (Q[f] = Q[f] || []).push(m); } } } }
  const P = [[tx, ty]]; for (let c = B[e], g = 0; c >= 0 && c !== s && g < 5000; c = B[c], g++) P.push([G.x0 + (c % WAYN + .5) * WAY.c, G.y0 + (((c / WAYN) | 0) + .5) * WAY.c]); return P.reverse(); }
function goRound(b, v, tx, ty) { // the next point to walk to: straight on, or the next corner of the way round
  if (!inWay(b, v.x, v.y) || !inWay(b, tx, ty)) { v._cp = null; return [tx, ty]; } const G = wayGrid(b);
  if (!v._cp || v._cp.G !== G || Math.hypot(v._cp.x - tx, v._cp.y - ty) > .02) v._cp = { G, x: tx, y: ty, k: 0, P: wayClear(G, v.x, v.y, tx, ty) ? [[tx, ty]] : wayFind(G, v.x, v.y, tx, ty) };
  const C = v._cp, P = C.P; while (C.k < P.length - 1 && (Math.hypot(P[C.k][0] - v.x, P[C.k][1] - v.y) < .06 || wayClear(G, v.x, v.y, ...P[C.k + 1]))) C.k++; return P[C.k]; } // it only ever goes forward along its way
