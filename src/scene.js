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
    for (const i of vis) { const x = i % S, y = (i / S) | 0, [cx, cy] = iso(x + .5, y + .5, i); if (R.type[i] === 0) drawTileDyn(g, i, x, y, cx, cy, z, t); drawPeopleOn(g, i, t); } // people wading a river are drawn too
    if (z > 9 && boxes.length) { SCN = { L, still: true, grid: sceneBoxes(boxes) }; // the trees and plants of the landscape that reach into those places
      for (const i of vis) { if (R.type[i] !== 0) continue; const x = i % S, y = (i / S) | 0, [cx, cy] = iso(x + .5, y + .5, i); if (sceneHits(cx - z * 2, cy - z * 3.2, cx + z * 2, cy + z)) drawTileThings(g, i, x, y, cx, cy, z, t); } }
  } finally { SCN = null; }
  L.sort(byDepth); cam.noShade = true;
  try { for (const e of L) { if (!e.B) { cam.noShade = false; e.f(g); cam.noShade = true; continue; } for (const m of e.B) { g.save(); g.beginPath(); g.rect(m[0], m[1], m[2] - m[0], m[3] - m[1]); g.clip(); e.f(g); g.restore(); } } }
  finally { cam.noShade = false; }
  return L; }
// ---- people go round what stands in the camp
function campBlocks(b) { const now = performance.now(), M = b._blk; if (M && M.camp === b.camp && now - M.at < 700) return M.L; const x = b.camp % R.S, y = (b.camp / R.S) | 0, L = [[x + .55, y + .45, .17]], at = heapSpots(b);
  for (const k in at) { const [u, v] = HEAP_AT[at[k]], n = k === 'food' ? 8 : heapOf(b, k); L.push([x + u, y + v, n >= 27 ? .32 : n >= 13 ? .27 : n >= 6 ? .22 : .17]); } const rk = campRack(b); if (rk) L.push([x + rk[0], y + rk[1], .2]);
  for (const s of b.shelters || []) L.push([s.x, s.y, sbRadius({ parts: s.plan || s.parts }) * SB.m + .04]);
  Object.defineProperty(b, '_blk', { value: { camp: b.camp, at: now, L }, configurable: true, writable: true, enumerable: false }); return L; }
function goRound(b, v, tx, ty) { // the next point to walk to: straight on, or past the side of the first thing in the way
  const x = v.x, y = v.y, dx = tx - x, dy = ty - y, d = Math.hypot(dx, dy); if (d < .02 || Math.hypot(x - b.camp % R.S - .5, y - ((b.camp / R.S) | 0) - .5) > 4) return [tx, ty];
  if (v._gx !== tx || v._gy !== ty) { v._gx = tx; v._gy = ty; v._best = d; v._tries = 0; v._side = 0; } if (d < v._best - .02) { v._best = d; v._tries = 0; } else if (++v._tries > 240) return [tx, ty]; // no way round: go through rather than stand still
  let hit = null, hd = 1e9; for (const o of campBlocks(b)) { if (Math.hypot(tx - o[0], ty - o[1]) < o[2]) continue; const ox = o[0] - x, oy = o[1] - y, al = (ox * dx + oy * dy) / d; if (al <= 0 || al - o[2] > d) continue; const off = (ox * dy - oy * dx) / d; if (Math.abs(off) < o[2] && al < hd) { hd = al; hit = [o, off]; } }
  if (!hit) { v._side = 0; return [tx, ty]; } const [o, off] = hit, side = v._sideOf === o[0] + o[1] && v._side ? v._side : off > 0 ? 1 : -1; v._side = side; v._sideOf = o[0] + o[1];
  const ox = o[0] - x, oy = o[1] - y, D = Math.hypot(ox, oy) || 1e-6, r = o[2] + .03; if (D < r) return [x - ox / D * .2 - oy / D * side * .2, y - oy / D * .2 + ox / D * side * .2]; // too close: step away and along it
  const a = Math.asin(Math.min(1, r / D)) * side, l = Math.sqrt(Math.max(.01, D * D - r * r)), c = Math.cos(a), s = Math.sin(a); return [x + (ox * c - oy * s) / D * l, y + (ox * s + oy * c) / D * l]; }
