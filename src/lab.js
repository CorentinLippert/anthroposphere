
// ------------------------------------------------------------- the council: the band's combination screen
// Every thing the band holds is drawn as an icon. Only what has been talked over can be used.
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function blob(g, x, y, rx, ry, col, rot) { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, rot || 0, 0, 7); g.fill(); }
function strokeL(g, pts, col, w) { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }
// draw the icon for any key into a box of size s at (0,0)
const CLS_COL = { metal: '#c87533', charcoal: '#2a2a2c', wood: '#8a5c33', stone: '#8f8c84', fiber: '#c9b27a', reed: '#9fb070', clay: '#b8693f', resin: '#d9a441', hide: '#a77b52', bone: '#e6dcc4', seed: '#d8c27a', tool: '#7a6a5a' }; // colour of a made thing, by what its head is made of
// a made thing by its shape alone, when nobody in this band has made one yet
function partDraw(g, p, s) { if (p.vs) return vsIcon(g, p, s); const P = tqShape(p), xs = P.map(q => q[0]), ys = P.map(q => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), k = s * .8 / Math.max(x1 - x0, y1 - y0, 20); g.save(); g.translate(s / 2, s / 2); g.scale(k, k); tqBody(g, p, -(x0 + x1) / 2, -(y0 + y1) / 2, 0); g.restore(); }
function partIcon(p, s) { const cv = document.createElement('canvas'), dpr = devicePixelRatio || 1; cv.width = cv.height = s * dpr; cv.style.width = cv.style.height = s + 'px'; const g = cv.getContext('2d'); g.scale(dpr, dpr); partDraw(g, p, s); return cv; }
function drawIcon(g, k, s) {
  const part = !R.band.designs[k] && (R.band.tqPcs || {})[k]; if (part) return partDraw(g, part, s);
  if (k.startsWith('sd:')) return partDraw(g, tqFresh(k, true, () => .5), s);
  const own = vsOf(k); if (own) return vsIcon(g, own, s); // a pot or basket the player drew
  if (((R.band.designs[k] || {}).piece || {}).mat === 'net') return netIcon(g, s);
  if (madeIcon(g, k, s)) return; // what a method makes to cover with
  const c = s / 2, u = s / 48; g.save(); g.lineJoin = 'round';
  const raw = RAW[k] ? k : null, food = k.startsWith('food:') ? k.slice(5) : null, find = k.startsWith('f:') ? k.slice(2) : null, des = R.band.designs[k];
  const shade = (x, y, rx, ry) => blob(g, x, y, rx, ry, 'rgba(0,0,0,.25)');
  shade(c, s * .82, s * .32, s * .07);
  if (raw && typeof FIBRE_PLANTS !== 'undefined' && FIBRE_PLANTS[raw]) { const F = FIBRE_PLANTS[raw]; for (let i = 0; i < 7; i++) strokeL(g, [[18 * u + i * 2 * u, 42 * u], [12 * u + i * 4.5 * u, 8 * u + Math.abs(i - 3) * 2.5 * u]], F.col, (F.weave ? 2.6 : 1.8) * u); if (raw === 'flax') for (let i = 0; i < 3; i++) blob(g, 14 * u + i * 10 * u, 9 * u, 2.5 * u, 2.5 * u, '#7a9ae0'); if (raw === 'nettle' || raw === 'hemp') for (let i = 0; i < 4; i++) blob(g, 16 * u + i * 6 * u, 20 * u + (i % 2) * 6 * u, 4 * u, 2 * u, '#5a7a3a', .6); }
  else if (raw === 'stick') { strokeL(g, [[10 * u, 38 * u], [38 * u, 12 * u]], '#7b5232', 4 * u); strokeL(g, [[26 * u, 24 * u], [34 * u, 26 * u]], '#7b5232', 2.5 * u); strokeL(g, [[18 * u, 31 * u], [16 * u, 22 * u]], '#7b5232', 2 * u); }
  else if (raw === 'pole') { strokeL(g, [[6 * u, 40 * u], [42 * u, 8 * u]], '#a07a48', 4 * u); strokeL(g, [[38 * u, 11 * u], [44 * u, 10 * u]], '#6fa84a', 2.5 * u); }
  else if (raw === 'log') { g.fillStyle = '#6b4a2e'; rr(g, 8 * u, 18 * u, 30 * u, 16 * u, 3 * u); g.fill(); blob(g, 38 * u, 26 * u, 6 * u, 8 * u, '#c9a070'); g.strokeStyle = '#8a6440'; g.lineWidth = u; g.beginPath(); g.ellipse(38 * u, 26 * u, 3 * u, 4.5 * u, 0, 0, 7); g.stroke(); }
  else if (raw === 'pebble') { blob(g, 20 * u, 28 * u, 10 * u, 8 * u, '#8f8c84'); blob(g, 32 * u, 31 * u, 8 * u, 6 * u, '#a9a59a'); blob(g, 18 * u, 25 * u, 4 * u, 2 * u, 'rgba(255,255,255,.25)'); }
  else if (raw === 'flint') { g.fillStyle = '#e9e4d6'; g.beginPath(); g.moveTo(12 * u, 30 * u); g.lineTo(20 * u, 14 * u); g.lineTo(34 * u, 12 * u); g.lineTo(40 * u, 26 * u); g.lineTo(28 * u, 38 * u); g.closePath(); g.fill(); g.fillStyle = '#2c2f36'; g.beginPath(); g.moveTo(18 * u, 28 * u); g.lineTo(23 * u, 18 * u); g.lineTo(33 * u, 17 * u); g.lineTo(36 * u, 26 * u); g.lineTo(27 * u, 33 * u); g.closePath(); g.fill(); blob(g, 26 * u, 21 * u, 4 * u, 1.5 * u, 'rgba(255,255,255,.35)', -.4); }
  else if (raw === 'grass' || raw === 'seeds') { for (let i = 0; i < 9; i++) strokeL(g, [[24 * u + (i - 4) * 1.2 * u, 40 * u], [24 * u + (i - 4) * 3 * u, 10 * u + Math.abs(i - 4) * 2 * u]], raw === 'grass' ? '#cbb26a' : '#b89a50', 1.6 * u); strokeL(g, [[17 * u, 32 * u], [31 * u, 32 * u]], '#8a6a3a', 2 * u); if (raw === 'seeds') for (let i = 0; i < 9; i++) blob(g, 24 * u + (i - 4) * 3 * u, 10 * u + Math.abs(i - 4) * 2 * u, 1.8 * u, 3 * u, '#e0c66a'); }
  else if (raw === 'bark') { for (let i = 0; i < 3; i++) { g.fillStyle = ['#8a6a4a', '#7a5a3a', '#9a7a52'][i]; g.beginPath(); g.moveTo(12 * u + i * 8 * u, 40 * u); g.quadraticCurveTo(8 * u + i * 8 * u, 24 * u, 16 * u + i * 8 * u, 8 * u); g.lineTo(21 * u + i * 8 * u, 9 * u); g.quadraticCurveTo(14 * u + i * 8 * u, 24 * u, 18 * u + i * 8 * u, 40 * u); g.fill(); } }
  else if (raw === 'reed') { for (let i = 0; i < 5; i++) { strokeL(g, [[14 * u + i * 5 * u, 42 * u], [12 * u + i * 6 * u, 8 * u]], '#9fb070', 2.2 * u); blob(g, 12 * u + i * 6 * u, 9 * u, 1.8 * u, 4 * u, '#7a5a3a'); } }
  else if (raw === 'clay') { blob(g, 24 * u, 28 * u, 15 * u, 10 * u, '#9a7a68'); blob(g, 20 * u, 24 * u, 7 * u, 4 * u, '#b8988a'); blob(g, 30 * u, 29 * u, 2.5 * u, 2 * u, '#7a5a4a'); }
  else if (raw === 'resin') { for (const [x, y, r] of [[18, 26, 6], [30, 22, 5], [26, 34, 4]]) { blob(g, x * u, y * u, r * u, r * 1.2 * u, '#d9a441'); blob(g, (x - 1.5) * u, (y - 2) * u, r * .35 * u, r * .4 * u, 'rgba(255,255,220,.7)'); } }
  else if (raw === 'hide') { g.fillStyle = '#a77b52'; g.beginPath(); g.moveTo(10 * u, 14 * u); g.lineTo(18 * u, 18 * u); g.lineTo(30 * u, 18 * u); g.lineTo(38 * u, 12 * u); g.lineTo(36 * u, 26 * u); g.lineTo(40 * u, 38 * u); g.lineTo(28 * u, 34 * u); g.lineTo(20 * u, 34 * u); g.lineTo(8 * u, 38 * u); g.lineTo(13 * u, 26 * u); g.closePath(); g.fill(); blob(g, 24 * u, 26 * u, 7 * u, 5 * u, '#b88d62'); }
  else if (raw === 'sinew') { for (let i = 0; i < 4; i++) strokeL(g, [[10 * u, (18 + i * 4) * u], [20 * u, (14 + i * 5) * u], [30 * u, (22 + i * 3) * u], [40 * u, (18 + i * 4) * u]], '#e6d8b8', 1.5 * u); }
  else if (raw === 'bone') { strokeL(g, [[14 * u, 34 * u], [34 * u, 14 * u]], '#e6dcc4', 5 * u); for (const [x, y] of [[12, 32], [16, 36], [32, 12], [36, 16]]) blob(g, x * u, y * u, 3.5 * u, 3.5 * u, '#e6dcc4'); }
  else if (raw === 'feather') { for (const [x, y, a, t] of [[14, 41, -1.75, 1], [20, 42, -1.35, 0], [23, 42, -.95, 2]]) drawPlume(g, x * u, y * u, a, 34 * u, t); }
  else if (raw === 'charcoal') { for (const [x, y, r] of [[18, 30, 7], [30, 31, 6], [24, 22, 6]]) { blob(g, x * u, y * u, r * u, r * .8 * u, '#1d1d1f'); blob(g, (x - 2) * u, (y - 2) * u, r * .35 * u, r * .2 * u, 'rgba(255,255,255,.18)'); } }
  else if (raw === 'birchbark') { g.fillStyle = '#e6dfcd'; rr(g, 8 * u, 16 * u, 30 * u, 16 * u, 4 * u); g.fill(); blob(g, 38 * u, 24 * u, 4 * u, 8 * u, '#b98a5c'); blob(g, 38 * u, 24 * u, 2 * u, 4.5 * u, '#7a5636'); for (const [x, y, l] of [[12, 20, 6], [22, 19, 4], [16, 25, 8], [28, 24, 4], [13, 29, 4], [23, 29, 7]]) strokeL(g, [[x * u, y * u], [(x + l) * u, y * u]], '#3a322a', 1.4 * u); }
  else if (raw === 'copper') { g.fillStyle = '#b8642e'; g.beginPath(); g.moveTo(10 * u, 32 * u); g.lineTo(16 * u, 20 * u); g.lineTo(36 * u, 20 * u); g.lineTo(40 * u, 32 * u); g.closePath(); g.fill(); g.fillStyle = '#e0925a'; g.beginPath(); g.moveTo(16 * u, 20 * u); g.lineTo(36 * u, 20 * u); g.lineTo(33 * u, 24 * u); g.lineTo(19 * u, 24 * u); g.fill(); }
  else if (food === 'meat') { blob(g, 24 * u, 26 * u, 14 * u, 10 * u, '#a8443a', -.3); blob(g, 22 * u, 25 * u, 8 * u, 5 * u, '#c8645a', -.3); strokeL(g, [[34 * u, 20 * u], [42 * u, 14 * u]], '#efe6d0', 3 * u); }
  else if (food === 'fat') { blob(g, 24 * u, 31 * u, 15 * u, 8 * u, '#cdbd92'); blob(g, 24 * u, 27 * u, 14 * u, 9 * u, '#f3ead0'); blob(g, 19 * u, 23 * u, 5 * u, 2.6 * u, '#fffbee'); }
  else if (food === 'milk') { g.fillStyle = '#8a5a38'; g.beginPath(); g.moveTo(8 * u, 22 * u); g.quadraticCurveTo(10 * u, 41 * u, 24 * u, 41 * u); g.quadraticCurveTo(38 * u, 41 * u, 40 * u, 22 * u); g.fill(); blob(g, 24 * u, 22 * u, 16 * u, 6 * u, '#6d4527'); blob(g, 24 * u, 22.5 * u, 13.5 * u, 4.6 * u, '#f4efe0'); }
  else if (food === 'fish') { blob(g, 22 * u, 26 * u, 14 * u, 7 * u, '#7aa6b8'); g.fillStyle = '#5a8698'; g.beginPath(); g.moveTo(34 * u, 26 * u); g.lineTo(44 * u, 18 * u); g.lineTo(44 * u, 34 * u); g.fill(); blob(g, 13 * u, 24 * u, 1.5 * u, 1.5 * u, '#10181c'); }
  else if (food === 'greens') { for (let i = 0; i < 4; i++) blob(g, (16 + i * 5) * u, (28 - (i % 2) * 6) * u, 5 * u, 10 * u, ['#6fa84a', '#5a9a3a', '#7cba56', '#4f8a34'][i], (i - 1.5) * .4); }
  else if (food === 'berries') { for (const [x, y] of [[18, 26], [26, 24], [22, 32], [30, 31], [34, 24], [14, 33]]) { blob(g, x * u, y * u, 4.5 * u, 4.5 * u, '#8a3a6a'); blob(g, (x - 1.3) * u, (y - 1.5) * u, 1.2 * u, 1.2 * u, 'rgba(255,255,255,.5)'); } strokeL(g, [[26 * u, 20 * u], [30 * u, 12 * u]], '#5a7a3a', 1.5 * u); }
  else if (food === 'roots') { blob(g, 22 * u, 28 * u, 9 * u, 13 * u, '#a07a4a', .5); strokeL(g, [[28 * u, 38 * u], [36 * u, 42 * u]], '#a07a4a', 1.5 * u); for (let i = 0; i < 3; i++) strokeL(g, [[16 * u, 18 * u], [(10 + i * 4) * u, 8 * u]], '#6fa84a', 2 * u); }
  else if (food === 'nuts') { for (const [x, y] of [[18, 28], [30, 30], [24, 22]]) { blob(g, x * u, (y + 2) * u, 6 * u, 7 * u, '#9a6a36'); g.fillStyle = '#5a3a1e'; rr(g, (x - 6.5) * u, (y - 5) * u, 13 * u, 5 * u, 2 * u); g.fill(); } }
  else if (food === 'beans') { for (const [x, y, a] of [[17, 30, .4], [29, 32, -.3], [24, 23, .1], [34, 25, .7]]) { blob(g, x * u, y * u, 6 * u, 4 * u, '#9a5a3a', a); blob(g, (x - 1) * u, (y - 1.4) * u, 2.2 * u, 1.1 * u, 'rgba(255,240,210,.45)', a); } }
  else if (food === 'squash') { blob(g, 24 * u, 28 * u, 14 * u, 11 * u, '#d98a3a'); for (const [x, r] of [[24, 4], [24, 9.5]]) { g.strokeStyle = 'rgba(140,70,20,.6)'; g.lineWidth = 1.4 * u; g.beginPath(); g.ellipse(x * u, 28 * u, r * u, 11 * u, 0, 0, 7); g.stroke(); } strokeL(g, [[24 * u, 17 * u], [27 * u, 11 * u]], '#6f8a40', 3 * u); }
  else if (food === 'grain' || food === 'seedmeal') { if (food === 'seedmeal') { blob(g, 24 * u, 32 * u, 15 * u, 7 * u, '#c8b48a'); blob(g, 24 * u, 28 * u, 10 * u, 6 * u, '#ddcca4'); } else for (let i = 0; i < 3; i++) { strokeL(g, [[(18 + i * 6) * u, 42 * u], [(16 + i * 8) * u, 12 * u]], '#b89a50', 1.5 * u); for (let j = 0; j < 4; j++) blob(g, (16 + i * 8) * u, (14 + j * 4) * u, 2 * u, 3 * u, '#d8b45a'); } }
  else if (find) {
    const F = FINDS[find], col = F.col;
    if (find === 'redberry' || find === 'blueberry') { for (const [x, y] of [[18, 28], [26, 25], [22, 33], [31, 31], [33, 23]]) { blob(g, x * u, y * u, 4.5 * u, 4.5 * u, col); blob(g, (x - 1.3) * u, (y - 1.5) * u, 1.2 * u, 1.2 * u, 'rgba(255,255,255,.55)'); } }
    else if (find === 'palecap' || find === 'browncap') { g.fillStyle = '#e8e0cc'; rr(g, 20 * u, 22 * u, 8 * u, 16 * u, 3 * u); g.fill(); g.fillStyle = col; g.beginPath(); g.ellipse(24 * u, 22 * u, 14 * u, 9 * u, 0, Math.PI, 0); g.fill(); }
    else if (find === 'fungus') { g.fillStyle = col; g.beginPath(); g.moveTo(10 * u, 30 * u); g.quadraticCurveTo(24 * u, 6 * u, 40 * u, 30 * u); g.closePath(); g.fill(); for (let i = 0; i < 3; i++) strokeL(g, [[(14 + i * 2) * u, (28 - i * 4) * u], [(34 - i * 2) * u, (28 - i * 4) * u]], 'rgba(0,0,0,.2)', u); }
    else if (find === 'willow') { for (let i = 0; i < 3; i++) strokeL(g, [[(14 + i * 8) * u, 40 * u], [(12 + i * 8) * u, 12 * u]], col, 5 * u); }
    else if (find === 'malachite') { blob(g, 24 * u, 28 * u, 14 * u, 10 * u, '#2f7a52'); g.strokeStyle = '#6fcf9a'; g.lineWidth = 1.4 * u; for (const r of [4, 7, 10]) { g.beginPath(); g.ellipse(22 * u, 28 * u, r * u, r * .6 * u, .3, 0, 7); g.stroke(); } }
    else if (find === 'salt') { for (const [x, y] of [[18, 30], [28, 28], [24, 22], [32, 33]]) { g.fillStyle = col; g.beginPath(); g.moveTo(x * u, (y - 6) * u); g.lineTo((x + 5) * u, y * u); g.lineTo(x * u, (y + 5) * u); g.lineTo((x - 5) * u, y * u); g.fill(); } }
    else { blob(g, 24 * u, 28 * u, 13 * u, 10 * u, col); blob(g, 20 * u, 24 * u, 5 * u, 3 * u, 'rgba(255,255,255,.25)'); }
  } else if (des && des.piece && (des.piece.parts || []).some(q => q.set)) { g.save(); g.translate(24 * u, 24 * u); tqHeadIcon(g, des.piece, 22 * u); g.restore();
  } else if (des && des.piece && (des.piece.kind || des.piece.shape === 'tube' || des.piece.shape === 'splinter' || des.piece.mat === 'tar' || des.piece.tar || des.piece.fl || (TQ_MAT[des.piece.mat] || {}).stone && des.piece.mat !== 'bone' && des.piece.shape !== 'whole' || tqAxed(des.piece) || tqShot(des.piece) && des.piece.mat === 'tool')) { g.save(); g.translate(24 * u, 25 * u); g.scale(.72 * u, .72 * u); const pc = des.piece, big = pc.kind === 'plumes' ? .78 : pc.fl ? 28 / Math.max(...tqShape(pc).map(q => q[0])) : pc.shape === 'flake' ? 2.5 : tqAxed(pc) ? .55 : (TQ_MAT[pc.mat] || {}).stone && pc.mat !== 'bone' ? 1 : pc.kind === 'bow' || pc.kind === 'travois' ? 44 / Math.max(...tqShape(pc).map(q => q[0])) * .62 : pc.mat === 'tool' && !pc.kind ? .5 : pc.gm ? 44 / Math.max(gmBox(pc.gm).x * 2, gmBox(pc.gm).y1 - gmBox(pc.gm).y0) / GM_PX : 1; g.scale(big, big); tqBody(g, pc, pc.kind === 'bellows' ? -4 : 0, 0, pc.kind === 'bow' ? -1.2 : pc.kind ? 0 : -.5); g.restore();
  } else if (des) {
    const p = des.props || {}, caps = p.caps || {}, parts = des.design.parts, head = parts[parts.length - 1], hc = head && RAW[head.src] ? CLS_COL[RAW[head.src].cls] : '#8f8c84';
    if ((caps.music || 0) >= 45 && parts.some(q => q.ops.includes('scrape')) && !p.holes) { g.fillStyle = '#7a4a2a'; g.beginPath(); g.moveTo(13 * u, 18 * u); g.lineTo(35 * u, 18 * u); g.quadraticCurveTo(30 * u, 30 * u, 33 * u, 42 * u); g.lineTo(15 * u, 42 * u); g.quadraticCurveTo(18 * u, 30 * u, 13 * u, 18 * u); g.fill(); g.fillStyle = '#e8d6b0'; g.beginPath(); g.ellipse(24 * u, 18 * u, 11 * u, 4 * u, 0, 0, 7); g.fill(); g.strokeStyle = '#d9c38a'; g.lineWidth = u; for (let i = 0; i < 4; i++) strokeL(g, [[(15 + i * 6) * u, 19 * u], [(17 + i * 5) * u, 40 * u]], '#d9c38a', u); }
    else if (p.holes || parts.some(q => q.ops.includes('bore'))) { g.fillStyle = '#e8e0cc'; rr(g, 6 * u, 20 * u, 36 * u, 8 * u, 4 * u); g.fill(); for (let i = 0; i < 4; i++) blob(g, (16 + i * 6) * u, 24 * u, 1.6 * u, 1.6 * u, '#3a2a1a'); }
    else if (p.isTube) { g.fillStyle = '#b8693f'; rr(g, 8 * u, 20 * u, 32 * u, 10 * u, 5 * u); g.fill(); blob(g, 39 * u, 25 * u, 3 * u, 4.5 * u, '#5a2a18'); }
    else if (p.isCord) { g.strokeStyle = '#d9c38a'; g.lineWidth = 2.5 * u; for (let r = 4; r < 16; r += 3.5) { g.beginPath(); g.arc(24 * u, 26 * u, r * u, 0, 6); g.stroke(); } }
    else if (p.bow || caps.launch) { g.strokeStyle = '#8a5c33'; g.lineWidth = 3.5 * u; g.beginPath(); g.arc(34 * u, 24 * u, 18 * u, Math.PI * .6, Math.PI * 1.4); g.stroke(); strokeL(g, [[28 * u, 8 * u], [28 * u, 40 * u]], '#d9c38a', u); }
    else if (p.contain && head && RAW[head.src] && RAW[head.src].cls === 'clay') { g.fillStyle = '#b8693f'; g.beginPath(); g.moveTo(14 * u, 16 * u); g.lineTo(34 * u, 16 * u); g.quadraticCurveTo(42 * u, 38 * u, 24 * u, 40 * u); g.quadraticCurveTo(6 * u, 38 * u, 14 * u, 16 * u); g.fill(); blob(g, 24 * u, 16 * u, 10 * u, 2.5 * u, '#6a3a20'); }
    else if (p.contain) { g.fillStyle = '#b89a5a'; g.beginPath(); g.moveTo(10 * u, 18 * u); g.lineTo(38 * u, 18 * u); g.lineTo(34 * u, 40 * u); g.lineTo(14 * u, 40 * u); g.fill(); g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = u; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo((12 + i * 6) * u, 18 * u); g.lineTo((15 + i * 4) * u, 40 * u); g.stroke(); } }
    else if (parts.length > 1 || (p.len || 0) > 1.1) { // something on a handle
      strokeL(g, [[8 * u, 40 * u], [36 * u, 12 * u]], '#8a5c33', 3 * u);
      if (des.design.cross) { g.fillStyle = hc; g.beginPath(); g.moveTo(30 * u, 6 * u); g.lineTo(42 * u, 18 * u); g.lineTo(38 * u, 22 * u); g.lineTo(26 * u, 10 * u); g.fill(); }
      else if (head && RAW[head.src] && RAW[head.src].cls !== 'wood') { g.fillStyle = hc; g.beginPath(); g.moveTo(33 * u, 15 * u); g.lineTo(44 * u, 4 * u); g.lineTo(37 * u, 17 * u); g.closePath(); g.fill(); g.beginPath(); g.moveTo(32 * u, 12 * u); g.lineTo(44 * u, 4 * u); g.lineTo(36 * u, 16 * u); g.fill(); }
      else { g.fillStyle = '#8a5c33'; g.beginPath(); g.moveTo(34 * u, 10 * u); g.lineTo(42 * u, 5 * u); g.lineTo(38 * u, 14 * u); g.fill(); }
      if (des.design.joints.some(j => j === 'lash' || j === 'wedgeLash')) strokeL(g, [[29 * u, 17 * u], [33 * u, 21 * u]], '#d9c38a', 2.5 * u);
    } else if (p.edge) { g.fillStyle = hc; g.beginPath(); g.moveTo(24 * u, 6 * u); g.quadraticCurveTo(40 * u, 22 * u, 30 * u, 40 * u); g.lineTo(18 * u, 40 * u); g.quadraticCurveTo(8 * u, 22 * u, 24 * u, 6 * u); g.fill(); g.strokeStyle = '#f4f1e8'; g.lineWidth = 1.2 * u; g.beginPath(); g.moveTo(24 * u, 6 * u); g.quadraticCurveTo(40 * u, 22 * u, 30 * u, 40 * u); g.stroke(); }
    else { blob(g, 24 * u, 26 * u, 13 * u, 10 * u, hc); }
  } else { g.fillStyle = '#777'; g.font = `${20 * u}px sans-serif`; g.textAlign = 'center'; g.fillText('?', c, c + 7 * u); }
  g.restore();
}
function iconCanvas(k, s, dim) { const cv = document.createElement('canvas'), dpr = devicePixelRatio || 1; cv.width = s * dpr; cv.height = s * dpr; cv.style.width = cv.style.height = s + 'px'; const g = cv.getContext('2d'); g.scale(dpr, dpr); if (dim) g.globalAlpha = .45; drawIcon(g, k, s); if (dim) { g.globalAlpha = 1; g.fillStyle = '#f2b24a'; g.font = `bold ${s * .42}px sans-serif`; g.textAlign = 'center'; g.fillText('?', s * .72, s * .42); } return cv; }
function labCount(b, k) { if (k.startsWith('food:')) return fmt(b.food[k.slice(5)] * 1000, 1) + ' kgC'; if (k.startsWith('f:')) return fmt(b.finds[k.slice(2)].n); return fmt(b.items[k] || 0); }
function labInventory(b) {
  const out = [];
  for (const k in RAW) if ((b.items[k] || 0) >= 1 && matState(b, k) >= 1) out.push({ k, sample: matState(b, k) === 1, group: 'Materials' });
  for (const k in b.finds) if (b.finds[k].n >= 1) out.push({ k: 'f:' + k, group: 'Finds', untested: !b.finds[k].known });
  for (const k in FOODS) if ((b.food[k] || 0) > 1e-6) out.push({ k: 'food:' + k, group: 'Food' });
  for (const k in b.designs) if ((b.items[k] || 0) >= 1) out.push({ k, group: 'Things you made' });
  return out;
}
function openLab() { if (!R) return; if (!$('lab').classList.contains('on')) { ui.wasSpeedL = ui.speed; setSpeed(0); } ui.lab = ui.lab || { a: null, v: null, c: null }; $('lab').classList.add('on'); cxState().seen = 1e9; renderLab(); }
function closeLab() { const T = R && R.band && cSettle(R, R.band); if (T) { if (T.kind !== 'shelter') toast(T.kind === 'method' ? 'The council agreed. The makers take it up.' : 'The council agreed. They do it this way from now on.'); } $('lab').classList.remove('on'); setSpeed(ui.wasSpeedL || 1); refreshPanels(true); }
$('lClose').onclick = closeLab;
function renderLab() { renderCircle(); } // the council is a scene around the fire now (circleui.js)
const LAB_GONE = new Set(['glance', 'scrape', 'press', 'push', 'across', 'bend', 'twist', 'weave', 'pinch']); // tool work moved to the making bench
function labDiscuss(k) { const b = R.band, T = cTopics(R, b).find(t => t.kind === 'find' && t.k === k), r = T ? cRaise(R, b, T) : cRaiseThing(R, b, k); if (!r.ok) { toast(r.text); return; } cxState().T = T || null; renderCircle(); refreshTalk(true); }

// ------------------------------------------------------------- little symbols for every action, shaping step and joint
const SYM_OF = { hollow: 'fire', bore: 'point', useHit: 'strike', useThrow: 'throw', useDig: 'dig', useCut: 'flake', useStab: 'point', useChop: 'chop', useCarry: 'carry', useCover: 'cover', useTie: 'wrap', useBuild: 'build', strike: 'strike', glance: 'glance', rub: 'rub', scrape: 'scrape', press: 'press', push: 'push', wrap: 'wrap', across: 'across', bend: 'bend', twist: 'twist', weave: 'weave', pinch: 'pinch', fire: 'fire', sun: 'sun', thread: 'thread', smear: 'smear', soak: 'soak',
  knapThin: 'flake', knapHeavy: 'strike', grind: 'grind', point: 'point', harden: 'harden', split: 'split', string: 'bend', scrapeHide: 'scrape', shapePot: 'pinch', fireClay: 'kiln',
  blow: 'blow', bury: 'bury', hammerOut: 'strike', tubeClay: 'pipe',
  none: 'apart', lash: 'wrap', wedge: 'press', glue: 'smear', wedgeLash: 'wedgelash', rubJ: 'rub' };
function drawSym(g, k, s) {
  const u = s / 24, L = (pts, col, w) => strokeL(g, pts.map(([x, y]) => [x * u, y * u]), col, (w || 2) * u), B = (x, y, rx, ry, col, r) => blob(g, x * u, y * u, rx * u, ry * u, col, r);
  const wood = '#c08a50', stone = '#b8b4aa', cord = '#e6d08a', ink = '#efe6d0', fire = '#f2a43a';
  switch (k) {
    case 'arrow': L([[3, 20], [18, 6]], wood, 1.8); g.fillStyle = stone; g.beginPath(); g.moveTo(22 * u, 2 * u); g.lineTo(19 * u, 9 * u); g.lineTo(15 * u, 5 * u); g.fill(); L([[3, 20], [3, 15]], cord, 1.2); L([[3, 20], [8, 20]], cord, 1.2); break;
    case 'fishtrap': g.fillStyle = '#b89a5a'; g.beginPath(); g.moveTo(3 * u, 5 * u); g.lineTo(21 * u, 10 * u); g.lineTo(21 * u, 14 * u); g.lineTo(3 * u, 19 * u); g.fill(); B(3.6, 12, 1.8, 7, '#2a1c10'); for (const x of [8, 12, 16]) L([[x, 6.4 + (x - 3) * .28], [x, 17.6 - (x - 3) * .28]], '#6e5a30', 1); break;
    case 'fatBoil': g.fillStyle = '#4f86ac'; g.beginPath(); g.moveTo(3 * u, 11 * u); g.lineTo(21 * u, 11 * u); g.quadraticCurveTo(19 * u, 21 * u, 12 * u, 21 * u); g.quadraticCurveTo(5 * u, 21 * u, 3 * u, 11 * u); g.fill(); B(12, 11, 7, 2, '#f3ead0'); for (const x of [8, 12, 16]) L([[x, 8], [x - 1.2, 5.5], [x, 3]], ink, 1.2); break;
    case 'tar': g.fillStyle = '#17110d'; g.strokeStyle = cord; g.lineWidth = u; g.beginPath(); g.moveTo(12 * u, 3 * u); g.quadraticCurveTo(21 * u, 15 * u, 12 * u, 21 * u); g.quadraticCurveTo(3 * u, 15 * u, 12 * u, 3 * u); g.fill(); g.stroke(); B(10, 14, 1.4, 2.4, 'rgba(255,255,255,.4)'); break;
    case 'needle': L([[5, 19], [20, 4]], ink, 2.4); B(6.5, 17.5, 1, 1, '#2a1c10'); g.strokeStyle = cord; g.lineWidth = 1.3 * u; g.beginPath(); g.moveTo(6.5 * u, 17.5 * u); g.bezierCurveTo(2 * u, 8 * u, 12 * u, 24 * u, 20 * u, 17 * u); g.stroke(); break;
    case 'clothes': g.fillStyle = '#a77b52'; g.beginPath(); for (const [x, y] of [[8, 3], [16, 3], [22, 9], [19, 12], [16, 10], [17, 21], [7, 21], [8, 10], [5, 12], [2, 9]]) g.lineTo(x * u, y * u); g.fill(); for (let i = 0; i < 4; i++) L([[11, 6 + i * 4], [13, 7 + i * 4]], cord, 1.1); break;
    case 'keep': g.fillStyle = '#b8693f'; g.beginPath(); g.moveTo(9 * u, 7 * u); g.quadraticCurveTo(10 * u, 10 * u, 5 * u, 13 * u); g.quadraticCurveTo(4 * u, 21 * u, 9 * u, 22 * u); g.lineTo(15 * u, 22 * u); g.quadraticCurveTo(20 * u, 21 * u, 19 * u, 13 * u); g.quadraticCurveTo(14 * u, 10 * u, 15 * u, 7 * u); g.closePath(); g.fill(); L([[7, 5], [17, 5]], wood, 2.6); L([[12, 4], [12, 2]], wood, 2); break;
    case 'serve': g.fillStyle = '#b8693f'; g.beginPath(); g.moveTo(3 * u, 12 * u); g.quadraticCurveTo(5 * u, 21 * u, 12 * u, 21 * u); g.quadraticCurveTo(19 * u, 21 * u, 21 * u, 12 * u); g.closePath(); g.fill(); B(12, 12, 9, 2.4, '#e8c878'); L([[14, 11], [21, 3]], wood, 2); for (const x of [7, 11]) L([[x, 8], [x + 1, 6], [x, 4]], ink, 1.1); break;
    case 'music': L([[4, 21], [14, 11]], wood, 2.5); L([[20, 21], [10, 11]], wood, 2.5); for (const r of [4, 7]) { g.strokeStyle = fire; g.lineWidth = 1.4 * u; g.beginPath(); g.arc(12 * u, 11 * u, r * u, -2.2, -.95); g.stroke(); } break;
    case 'strike': B(8, 15, 5, 4, stone); B(16, 9, 5, 4, stone); L([[11, 6], [9, 3]], fire, 1.5); L([[13, 5], [14, 2]], fire, 1.5); L([[7, 9], [4, 7]], fire, 1.5); break;
    case 'glance': B(9, 15, 6, 4, stone, -.4); L([[22, 3], [12, 11]], ink, 1.5); L([[12, 11], [15, 11]], ink, 1.5); L([[12, 11], [13, 8]], ink, 1.5); B(18, 18, 2.5, 1.2, '#2c2f36', .5); break;
    case 'rub': L([[4, 19], [20, 5]], wood, 2.5); L([[4, 5], [20, 19]], wood, 2.5); L([[10, 3], [11, 1]], fire, 1); L([[14, 3], [13, 1]], fire, 1); break;
    case 'scrape': L([[3, 18], [21, 18]], wood, 3); g.fillStyle = stone; g.beginPath(); g.moveTo(9 * u, 15 * u); g.lineTo(17 * u, 7 * u); g.lineTo(19 * u, 10 * u); g.lineTo(12 * u, 16 * u); g.fill(); L([[6, 14], [5, 11]], wood, 1); L([[8, 13], [8, 10]], wood, 1); break;
    case 'press': L([[3, 12], [16, 12]], wood, 4); g.fillStyle = stone; g.beginPath(); g.moveTo(16 * u, 12 * u); g.lineTo(22 * u, 7 * u); g.lineTo(22 * u, 17 * u); g.fill(); L([[14, 10], [17, 12], [14, 14]], '#1b2721', 1); break;
    case 'push': L([[2, 12], [12, 12]], stone, 3); L([[10, 9], [13, 12], [10, 15]], ink, 1.5); L([[14, 6], [22, 6]], wood, 3); L([[14, 18], [22, 18]], wood, 3); L([[22, 6], [22, 18]], wood, 3); break;
    case 'wrap': L([[3, 12], [21, 12]], wood, 4); for (let i = 0; i < 4; i++) L([[9 + i * 2.2, 7], [11 + i * 2.2, 17]], cord, 1.3); break;
    case 'across': L([[12, 22], [12, 7]], wood, 3); B(12, 6, 8, 2.5, stone); L([[10, 9], [14, 4]], cord, 1.2); L([[14, 9], [10, 4]], cord, 1.2); break;
    case 'bend': g.strokeStyle = wood; g.lineWidth = 2.5 * u; g.beginPath(); g.arc(20 * u, 12 * u, 13 * u, Math.PI * .68, Math.PI * 1.32); g.stroke(); L([[10, 4], [10, 20]], cord, 1); break;
    case 'twist': g.strokeStyle = cord; g.lineWidth = 1.6 * u; for (const ph of [0, Math.PI]) { g.beginPath(); for (let x = 3; x <= 21; x += .5) { const y = 12 + Math.sin(x * .7 + ph) * 4; x === 3 ? g.moveTo(x * u, y * u) : g.lineTo(x * u, y * u); } g.stroke(); } break;
    case 'weave': for (let i = 0; i < 4; i++) { L([[4 + i * 5, 4], [4 + i * 5, 20]], i % 2 ? '#9fb070' : '#c9b27a', 2.5); L([[3, 5 + i * 5], [21, 5 + i * 5]], i % 2 ? '#c9b27a' : '#9fb070', 2.5); } break;
    case 'pinch': g.fillStyle = '#b8693f'; g.beginPath(); g.moveTo(5 * u, 10 * u); g.lineTo(19 * u, 10 * u); g.quadraticCurveTo(19 * u, 20 * u, 12 * u, 20 * u); g.quadraticCurveTo(5 * u, 20 * u, 5 * u, 10 * u); g.fill(); B(12, 10, 7, 2, '#6a3a20'); L([[8, 6], [10, 3]], ink, 1.3); L([[16, 6], [14, 3]], ink, 1.3); break;
    case 'fire': case 'kiln': case 'harden': {
      if (k === 'kiln') { g.fillStyle = '#b8693f'; g.beginPath(); g.moveTo(7 * u, 5 * u); g.lineTo(17 * u, 5 * u); g.lineTo(15 * u, 13 * u); g.lineTo(9 * u, 13 * u); g.fill(); }
      if (k === 'harden') { L([[4, 6], [18, 6]], wood, 3); g.fillStyle = wood; g.beginPath(); g.moveTo(18 * u, 4 * u); g.lineTo(22 * u, 6 * u); g.lineTo(18 * u, 8 * u); g.fill(); }
      g.fillStyle = fire; g.beginPath(); g.moveTo(12 * u, (k === 'fire' ? 3 : 9) * u); g.quadraticCurveTo(19 * u, 15 * u, 12 * u, 22 * u); g.quadraticCurveTo(5 * u, 15 * u, 12 * u, (k === 'fire' ? 3 : 9) * u); g.fill();
      g.fillStyle = '#ffe08a'; g.beginPath(); g.ellipse(12 * u, 18 * u, 2.5 * u, 3.5 * u, 0, 0, 7); g.fill(); break; }
    case 'sun': B(12, 12, 5, 5, '#f2c84a'); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; L([[12 + Math.cos(a) * 7, 12 + Math.sin(a) * 7], [12 + Math.cos(a) * 10, 12 + Math.sin(a) * 10]], '#f2c84a', 1.5); } break;
    case 'thread': g.strokeStyle = cord; g.lineWidth = 1.3 * u; g.beginPath(); g.arc(12 * u, 8 * u, 9 * u, .3, Math.PI - .3); g.stroke(); B(12, 17, 2.5, 2.5, '#e6dcc4'); B(7, 15, 2, 2, '#e6dcc4'); B(17, 15, 2, 2, '#e6dcc4'); break;
    case 'smear': L([[4, 18], [20, 18]], '#c8906a', 4); L([[9, 18], [15, 18]], '#8a2a20', 1.5); g.fillStyle = '#d9a441'; g.beginPath(); g.moveTo(12 * u, 3 * u); g.quadraticCurveTo(17 * u, 10 * u, 12 * u, 13 * u); g.quadraticCurveTo(7 * u, 10 * u, 12 * u, 3 * u); g.fill(); break;
    case 'soak': g.fillStyle = '#8a6a4a'; g.beginPath(); g.moveTo(5 * u, 10 * u); g.lineTo(19 * u, 10 * u); g.lineTo(16 * u, 21 * u); g.lineTo(8 * u, 21 * u); g.fill(); B(12, 10, 7, 2, '#5aa6d0'); B(9, 5, 1.3, 2, '#5aa6d0'); B(15, 4, 1.3, 2, '#5aa6d0'); break;
    case 'flake': g.fillStyle = '#2c2f36'; g.beginPath(); g.moveTo(5 * u, 18 * u); g.lineTo(12 * u, 4 * u); g.lineTo(19 * u, 18 * u); g.closePath(); g.fill(); L([[12, 4], [19, 18]], '#f4f1e8', 1.2); L([[12, 4], [5, 18]], '#f4f1e8', 1.2); break;
    case 'grind': B(12, 17, 9, 4, '#a08a6a'); B(12, 11, 4, 3, stone); g.strokeStyle = ink; g.lineWidth = 1.2 * u; g.beginPath(); g.arc(12 * u, 11 * u, 7 * u, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); L([[18, 6], [19, 8], [17, 8]], ink, 1.2); break;
    case 'point': L([[3, 18], [16, 8]], wood, 3.5); g.fillStyle = wood; g.beginPath(); g.moveTo(14 * u, 6 * u); g.lineTo(22 * u, 3 * u); g.lineTo(18 * u, 10 * u); g.fill(); break;
    case 'split': L([[3, 12], [13, 12]], wood, 4); L([[13, 11], [21, 6]], wood, 2.5); L([[13, 13], [21, 18]], wood, 2.5); break;
    case 'apart': L([[3, 12], [10, 12]], wood, 4); B(17, 12, 4, 3, stone); break;
    case 'wedgelash': L([[3, 12], [14, 12]], wood, 4); g.fillStyle = stone; g.beginPath(); g.moveTo(13 * u, 12 * u); g.lineTo(22 * u, 7 * u); g.lineTo(22 * u, 17 * u); g.fill(); for (let i = 0; i < 3; i++) L([[9 + i * 2, 8], [10 + i * 2, 16]], cord, 1.2); break;
    case 'throw': B(5, 18, 3, 3, stone); g.strokeStyle = ink; g.lineWidth = 1.3 * u; g.setLineDash([2 * u, 2 * u]); g.beginPath(); g.moveTo(5 * u, 15 * u); g.quadraticCurveTo(12 * u, 0, 21 * u, 12 * u); g.stroke(); g.setLineDash([]); L([[18, 11], [21, 12], [21, 9]], ink, 1.3); break;
    case 'dig': L([[6, 3], [16, 17]], wood, 3); B(16, 20, 8, 3, '#7a5a3a'); B(12, 19, 2, 1.5, '#a07a4a'); break;
    case 'chop': L([[5, 21], [16, 6]], wood, 3); g.fillStyle = stone; g.beginPath(); g.moveTo(13 * u, 3 * u); g.lineTo(22 * u, 8 * u); g.lineTo(19 * u, 13 * u); g.lineTo(12 * u, 8 * u); g.fill(); break;
    case 'carry': g.fillStyle = '#b89a5a'; g.beginPath(); g.moveTo(4 * u, 10 * u); g.lineTo(20 * u, 10 * u); g.lineTo(17 * u, 21 * u); g.lineTo(7 * u, 21 * u); g.fill(); g.strokeStyle = '#8a6a3a'; g.lineWidth = 1.5 * u; g.beginPath(); g.arc(12 * u, 10 * u, 6 * u, Math.PI, 0); g.stroke(); B(10, 9, 2, 2, '#8a3a6a'); B(14, 9, 2, 2, '#8a3a6a'); break;
    case 'cover': g.fillStyle = '#a77b52'; g.beginPath(); g.moveTo(12 * u, 3 * u); g.lineTo(22 * u, 20 * u); g.lineTo(2 * u, 20 * u); g.fill(); L([[12, 3], [12, 20]], '#7a5532', 1.2); break;
    case 'build': for (const [x, y] of [[7, 19], [13, 19], [19, 19], [10, 14], [16, 14], [13, 9]]) B(x, y, 3.2, 2.6, stone); break;
    case 'blow': B(5, 12, 3.5, 4, '#c99a74'); L([[8, 12], [17, 14]], '#9fb070', 1.6); B(19, 17, 4, 2, '#c8401a'); B(19, 15, 2.5, 2.5, fire); L([[10, 8], [15, 9]], '#9fd0ff', 1); break;
    case 'bury': B(12, 15, 10, 6, '#5a4632'); B(12, 19, 6, 2, '#c8401a'); L([[8, 6], [9, 3]], 'rgba(200,200,200,.6)', 1.2); L([[14, 6], [15, 2]], 'rgba(200,200,200,.6)', 1.2); break;
    case 'kOpen': L([[2, 20], [22, 20]], '#5a4632', 2); for (let i = 0; i < 3; i++) L([[7 + i * 5, 19], [9 + i * 3, 15]], wood, 2); g.fillStyle = fire; g.beginPath(); g.moveTo(8 * u, 17 * u); g.quadraticCurveTo(12 * u, 4 * u, 16 * u, 17 * u); g.fill(); break;
    case 'kDome': case 'kChim': g.strokeStyle = '#b8693f'; g.lineWidth = 3 * u; g.beginPath(); g.arc(12 * u, 20 * u, 9 * u, Math.PI, 0); g.stroke(); if (k === 'kChim') { g.fillStyle = '#b8693f'; g.fillRect(10 * u, 3 * u, 4 * u, 8 * u); } B(12, 18, 3, 2.5, fire); break;
    case 'tunnel': L([[2, 8], [22, 8]], '#5a4632', 1.5); g.fillStyle = '#5a4632'; g.fillRect(2 * u, 8 * u, 20 * u, 14 * u); L([[3, 18], [18, 13]], '#1a140e', 3.5); L([[5, 18], [14, 15]], '#9fd0ff', 1); B(19, 12, 2.5, 2, fire); break;
    case 'blower': B(6, 7, 3, 3, '#c99a74'); g.fillStyle = '#7a5532'; g.fillRect(3 * u, 10 * u, 6 * u, 10 * u); L([[8, 8], [19, 16]], '#9fb070', 1.4); B(20, 18, 3, 2.5, fire); break;
    case 'pipe': g.fillStyle = '#b8693f'; rr(g, 2 * u, 9 * u, 18 * u, 6 * u, 3 * u); g.fill(); B(20, 12, 2, 3, '#5a2a18'); L([[4, 6], [10, 6]], '#9fd0ff', 1); break;
    case 'bellows': B(9, 13, 7, 5, '#a77b52'); L([[2, 13], [4, 13]], '#7a5532', 2); g.fillStyle = '#b8693f'; g.fillRect(15 * u, 12 * u, 8 * u, 2.5 * u); break;
    case 'seal': B(12, 16, 10, 6, '#5a4632'); L([[6, 9], [7, 5]], 'rgba(200,200,200,.6)', 1.2); L([[12, 9], [13, 4]], 'rgba(200,200,200,.6)', 1.2); L([[18, 9], [19, 5]], 'rgba(200,200,200,.6)', 1.2); break;
    default: B(12, 12, 4, 4, ink);
  }
}
function symCanvas(k, s) { const cv = document.createElement('canvas'), dpr = devicePixelRatio || 1; cv.width = cv.height = s * dpr; cv.style.width = cv.style.height = s + 'px'; cv.className = 'sym'; const g = cv.getContext('2d'); g.scale(dpr, dpr); g.lineCap = 'round'; drawSym(g, SYM_OF[k] || k, s); return cv; }
// put a symbol in front of every element marked data-sym
function addSyms(root, s) { root.querySelectorAll('[data-sym]').forEach(x => { if (!x.querySelector('canvas.sym')) x.prepend(symCanvas(x.dataset.sym, s || 22)); }); }
// drag and drop: inventory tiles carry their key, drop targets get it
function makeDraggable(el, k) { el.draggable = true; el.addEventListener('dragstart', e => { e.dataTransfer.setData('text/plain', k); e.dataTransfer.effectAllowed = 'copy'; document.body.classList.add('dragging'); }); el.addEventListener('dragend', () => document.body.classList.remove('dragging')); }
function dropTarget(el, f) {
  el.addEventListener('dragover', e => { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; el.classList.add('over'); });
  el.addEventListener('dragleave', () => el.classList.remove('over'));
  el.addEventListener('drop', e => { e.preventDefault(); el.classList.remove('over'); const k = e.dataTransfer.getData('text/plain'); if (k) f(k); });
}
