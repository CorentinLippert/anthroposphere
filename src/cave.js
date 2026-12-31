// ---------------------------------------------------------------- living in a cave
// The rock stands at the back of its tile with its opening towards the viewer; the fire burns just outside. Whatever rain would
// spoil, and everybody's bed, is inside and out of sight: rest the pointer on the cave to read what is in there, tap it to look inside (caveui.js).
// Stones and clay stay outside. People walk round the rock, never through it, and carry their loads in at the opening.
const CAVE = { at: .2, half: .97, back: -.75, front: .36, gap: .09 }; // foot of the rock on the tile (u = v); its reach in x - y and x + y, counted from the tile's corner
const inCave = b => !!(R.cave && b && !b.trek && R.cave[b.camp]);
const caveKeeps = k => k === 'food' || !(RAW[k] && (RAW[k].cls === 'stone' || RAW[k].cls === 'clay'));
const caveDoor = b => [b.camp % R.S + CAVE.at, ((b.camp / R.S) | 0) + CAVE.at];
const caveBlocks = (u, v) => u + v < CAVE.front + CAVE.gap && Math.abs(u - v) < CAVE.half + CAVE.gap && u + v > CAVE.back; // a spot on the tile that the rock covers
function drawCaveRock(g, cx, cy, z) { const [px, py] = tp(cx, cy, z, CAVE.at, CAVE.at); stampRes(g, 'cave', px, py, z); }
function drawCaveGlow(g, px, py, z, t) { // firelight on the first metres of the floor and walls
  const f = .85 + .15 * Math.sin(t * 6), y = py - z * .16, r = z * .3, q = g.createRadialGradient(px, y, 0, px, y, r); q.addColorStop(0, `rgba(255,150,64,${.34 * f})`); q.addColorStop(1, 'rgba(255,130,50,0)'); g.fillStyle = q; g.beginPath(); g.ellipse(px, y, z * .27, z * .2, 0, 0, 7); g.fill(); }
// somewhere to stroll or play that is not under the rock, nor in the water
function caveOff(b, x, y) { if (wetSpot(x, y)) return [b.camp % R.S + .8, ((b.camp / R.S) | 0) + .8]; if (!inCave(b)) return [x, y]; const u = x - b.camp % R.S, v = y - ((b.camp / R.S) | 0); if (!caveBlocks(u, v)) return [x, y]; const d = (CAVE.front + CAVE.gap * 2 - u - v) / 2; return [x + d, y + d]; }
// the next point on the way from (x, y) to (tx, ty), round the corners of the rock when it stands between them
function caveRound(b, x, y, tx, ty) {
  if (!inCave(b)) return [tx, ty]; const cx = b.camp % R.S, cy = (b.camp / R.S) | 0, C = CAVE, to = (x, y) => [x - cx - y + cy, x - cx + y - cy], un = ([s, q]) => [cx + (s + q) / 2, cy + (q - s) / 2], a = to(x, y), t = to(tx, ty);
  const far = 4; if (Math.abs(a[0]) > far || Math.abs(a[1]) > far) return [tx, ty];
  const inn = ([s, q]) => Math.abs(s) < C.half && q > C.back && q < C.front; if (inn(t)) return [tx, ty]; if (inn(a)) return un([a[0], C.front + C.gap]);
  const hits = (p, r) => { let lo = 0, hi = 1; for (const [o, d, m, M] of [[p[0], r[0] - p[0], -C.half, C.half], [p[1], r[1] - p[1], C.back, C.front]]) { if (Math.abs(d) < 1e-9) { if (o <= m || o >= M) return false; continue; } const i = (m - o) / d, j = (M - o) / d; lo = Math.max(lo, Math.min(i, j)); hi = Math.min(hi, Math.max(i, j)); } return lo < hi; };
  if (!hits(a, t)) return [tx, ty]; const h = C.half + C.gap, K = [[-h, C.front + C.gap], [h, C.front + C.gap], [-h, C.back - C.gap], [h, C.back - C.gap]], len = (p, r) => Math.hypot(p[0] - r[0], p[1] - r[1]);
  const on = (p, n) => !hits(p, t) ? len(p, t) : n ? Math.min(...K.filter(c => len(c, p) > .06 && !hits(p, c)).map(c => len(p, c) + on(c, n - 1))) : 1e9;
  let best = null, bd = 1e8; for (const c of K) { const d = len(a, c); if (d < .06 || hits(a, c)) continue; const w = d + on(c, 2); if (w < bd) { bd = w; best = c; } } return best ? un(best) : [tx, ty]; }
// what lies inside, in words
function caveList(b) { return heapList(b).filter(h => caveKeeps(h.k)).map(h => ({ k: h.k, n: Math.floor(h.n - keptOf(b, h.k) + 1e-6) })).filter(h => h.n >= 1); }
// which cave's rock is under a point of the screen (-1: none), lived in or not. The rock is taller than its tile and hides the tiles behind it,
// so whoever points at the rock means the cave, not the wet ground or the sea at its back
function caveAtScreen(mx, my) { if (!R || !R.cave || cam.z < 22) return -1; const z = cam.z, S = R.S, F = ui.noFog ? null : fog().explored; let best = -1;
  for (let i = 0; i < R.N; i++) { if (!R.cave[i] || F && !F[i]) continue; const x = i % S + CAVE.at, y = ((i / S) | 0) + CAVE.at, px = (x - y) * z - cam.x, py = (x + y) * z * .5 - hAt(x, y) - cam.y; if (Math.pow((mx - px) / (z * .85), 2) + Math.pow((my - py + z * .55) / (z * .68), 2) < 1) best = i; } return best; }
const spotAt = e => { const c = caveAtScreen(...mapXY(e)); return c >= 0 ? c : tileAt(e); }; // the tile the player means
const caveTaken = i => (R.others || []).some(o => o.camp === i && o.pop > 0 && !o.trek); // other people live in it
function caveTip(mx, my, i) { const b = R.band, el = $('srcTip'), home = inCave(b) && b.camp === i, n = home ? sleepersOut(b).length : 0, L = home ? caveList(b).sort((x, y) => y.n - x.n) : [];
  el.innerHTML = !home ? `<b>A cave</b><small>${caveTaken(i) ? 'Other people live in it.' : 'Nobody lives in it. Click to look inside.'}</small>` : `<b>In the cave</b><small>${n === 1 ? '1 person sleeps here' : `${n} people sleep here`}</small>${L.map(h => { const [w, c] = heapWord(b, h); return `<br><small>${esc(w)}: ${h.k === 'food' ? esc(c) : h.n}</small>`; }).join('')}`;
  el.style.borderColor = '#d9b46a'; el.style.left = Math.min(mx + 14, map.clientWidth - 190) + 'px'; el.style.top = (my + 10) + 'px'; el.style.display = 'block'; }
