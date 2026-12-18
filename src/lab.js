
// ------------------------------------------------------------- the council: the band's combination screen
// Every thing the band holds is drawn as an icon. Only what has been talked over can be used.
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function blob(g, x, y, rx, ry, col, rot) { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, rot || 0, 0, 7); g.fill(); }
function strokeL(g, pts, col, w) { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }
// draw the icon for any key into a box of size s at (0,0)
function drawIcon(g, k, s) {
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
  else if (raw === 'charcoal') { for (const [x, y, r] of [[18, 30, 7], [30, 31, 6], [24, 22, 6]]) { blob(g, x * u, y * u, r * u, r * .8 * u, '#1d1d1f'); blob(g, (x - 2) * u, (y - 2) * u, r * .35 * u, r * .2 * u, 'rgba(255,255,255,.18)'); } }
  else if (raw === 'copper') { g.fillStyle = '#b8642e'; g.beginPath(); g.moveTo(10 * u, 32 * u); g.lineTo(16 * u, 20 * u); g.lineTo(36 * u, 20 * u); g.lineTo(40 * u, 32 * u); g.closePath(); g.fill(); g.fillStyle = '#e0925a'; g.beginPath(); g.moveTo(16 * u, 20 * u); g.lineTo(36 * u, 20 * u); g.lineTo(33 * u, 24 * u); g.lineTo(19 * u, 24 * u); g.fill(); }
  else if (food === 'meat') { blob(g, 24 * u, 26 * u, 14 * u, 10 * u, '#a8443a', -.3); blob(g, 22 * u, 25 * u, 8 * u, 5 * u, '#c8645a', -.3); strokeL(g, [[34 * u, 20 * u], [42 * u, 14 * u]], '#efe6d0', 3 * u); }
  else if (food === 'fish') { blob(g, 22 * u, 26 * u, 14 * u, 7 * u, '#7aa6b8'); g.fillStyle = '#5a8698'; g.beginPath(); g.moveTo(34 * u, 26 * u); g.lineTo(44 * u, 18 * u); g.lineTo(44 * u, 34 * u); g.fill(); blob(g, 13 * u, 24 * u, 1.5 * u, 1.5 * u, '#10181c'); }
  else if (food === 'greens') { for (let i = 0; i < 4; i++) blob(g, (16 + i * 5) * u, (28 - (i % 2) * 6) * u, 5 * u, 10 * u, ['#6fa84a', '#5a9a3a', '#7cba56', '#4f8a34'][i], (i - 1.5) * .4); }
  else if (food === 'berries') { for (const [x, y] of [[18, 26], [26, 24], [22, 32], [30, 31], [34, 24], [14, 33]]) { blob(g, x * u, y * u, 4.5 * u, 4.5 * u, '#8a3a6a'); blob(g, (x - 1.3) * u, (y - 1.5) * u, 1.2 * u, 1.2 * u, 'rgba(255,255,255,.5)'); } strokeL(g, [[26 * u, 20 * u], [30 * u, 12 * u]], '#5a7a3a', 1.5 * u); }
  else if (food === 'roots') { blob(g, 22 * u, 28 * u, 9 * u, 13 * u, '#a07a4a', .5); strokeL(g, [[28 * u, 38 * u], [36 * u, 42 * u]], '#a07a4a', 1.5 * u); for (let i = 0; i < 3; i++) strokeL(g, [[16 * u, 18 * u], [(10 + i * 4) * u, 8 * u]], '#6fa84a', 2 * u); }
  else if (food === 'nuts') { for (const [x, y] of [[18, 28], [30, 30], [24, 22]]) { blob(g, x * u, (y + 2) * u, 6 * u, 7 * u, '#9a6a36'); g.fillStyle = '#5a3a1e'; rr(g, (x - 6.5) * u, (y - 5) * u, 13 * u, 5 * u, 2 * u); g.fill(); } }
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
function openLab() { if (!R) return; if (!$('lab').classList.contains('on')) { ui.wasSpeedL = ui.speed; setSpeed(0); } ui.lab = ui.lab || { a: null, v: null, c: null }; $('lab').classList.add('on'); renderLab(); }
function closeLab() { $('lab').classList.remove('on'); setSpeed(ui.wasSpeedL || 1); refreshPanels(true); }
$('lClose').onclick = closeLab;
function renderLab() {
  const b = R.band, L = ui.lab, inv = labInventory(b);
  drawHero($('lHero'), b);
  const meetIn = Math.max(0, (b.nextMeet || 0) - R.day);
  $('lTries').innerHTML = `<b>${b.tries || 0}</b> of ${b.triesMax || b.tries || 0} topics left tonight · next council ${meetWhen(R, b)}`;
  // after a discovery, the band first wants to see it work
  const ps = pendingState(R, b), P = null; // no more "put the idea to use first": trying happens on the bench
  $('lCombo').style.display = 'none'; // trying things now happens on the bench $('lPend').style.display = L.talk ? 'none' : ''; renderTalk(b, L);
  if (P) {
    const name = techName(P.k).toLowerCase();
    let h = `<div class="pend"><h3>Put ${esc(P.who)}'s idea to use first</h3><p>The band found <b>${esc(name)}</b>. Before they talk about anything new, they want to see it work.</p>`;
    if (ps.kiln) {
      h += `<p class="note">Design a fire pit or kiln that uses ${esc(name)} and let the makers build it. New samples can still be talked over meanwhile.</p>${opensFor(b, 'kiln').length ? `<button class="primary" id="lGoKiln" style="margin-top:6px">Design it with ${esc(nameOf(R, opensFor(b, 'kiln')[0]))}</button>` : '<p class="note">Only someone the band sees as its builder can design fire pits. Nobody has become one yet.</p>'}`;
      if (R.day - P.day >= ASIDE_DAYS) h += ` <button id="lAside" style="margin-top:6px">Put the idea aside</button>`;
    } else if (ps.build) {
      h += `<p class="note">Design something on the workbench that uses ${esc(name)}, agree on it, and let the makers build one. New samples can still be talked over meanwhile.</p>`;
      h += ps.ds.length ? ps.ds.map(([k, d]) => { const inQ = b.queue.some(q => q.key === k), talk = b.talks.some(t => t.key === k); return `<div class="st"><span class="pi" data-ic="${k}"></span><span><b>${esc(d.name)}</b>: ${d.made ? '<span class="ok">built</span>' : talk ? 'still being talked over' : inQ ? (b.jobs.craft ? 'the makers are working on it' : '<span style="color:var(--bad)">waiting: nobody is making things</span>') : d.agreed ? 'agreed, waiting for materials' : 'not agreed yet'}</span></div>`; }).join('') : '';
      if (opensFor(b, 'bench').length) h += `<button class="primary" id="lGoBench" style="margin-top:6px">Design something else with ${esc(nameOf(R, opensFor(b, 'bench')[0]))}</button>`;
      if (R.day - P.day >= ASIDE_DAYS) h += ` <button id="lAside" style="margin-top:6px">Put the idea aside</button><p class="note">If it cannot be built yet, the band can set it aside and talk about other things; they will not forget it.</p>`; else h += `<p class="note">If it cannot be built, it can be set aside in ${dur(ASIDE_DAYS - (R.day - P.day))}.</p>`;
    } else h += `<p class="note">They are putting it into practice: ${dur(ps.left)} more.</p>`;
    $('lPend').innerHTML = h + '</div>';
    $('lPend').querySelectorAll('[data-ic]').forEach(x => x.appendChild(iconCanvas(x.dataset.ic, 30)));
    if ($('lGoBench')) $('lGoBench').onclick = () => { ui.designer = nameOf(R, opensFor(b, 'bench')[0]); ui.designerId = opensFor(b, 'bench')[0].id; closeLab(); openMake(); };
    if ($('lGoKiln')) $('lGoKiln').onclick = () => { ui.designer = nameOf(R, opensFor(b, 'kiln')[0]); closeLab(); openKiln(null); };
    if ($('lAside')) $('lAside').onclick = () => { b.pending = null; renderLab(); refreshTalk(true); };
  } else $('lPend').innerHTML = (b.tries || 0) <= 0 ? `<div class="pend"><h3>The council has ended for tonight</h3><p>They have talked well and will sleep on it. They meet again ${meetWhen(R, b)}.</p><p class="note">How many things one council can talk over depends on how well their basic needs are met: ${b.triesMax || 0} last time. A fire and more adults help too.</p></div>` : '';
  if (typeof tqCouncilBox === 'function') tqCouncilBox($('lPend'), b); // methods worked out at the bench wait here to be talked over
  // inventory, by group
  const box = $('lInv'); box.innerHTML = '';
  for (const grp of ['Materials', 'Finds', 'Food', 'Things you made']) {
    const items = inv.filter(x => x.group === grp); if (!items.length) continue;
    const h = document.createElement('h3'); h.textContent = grp; box.appendChild(h);
    const grid = document.createElement('div'); grid.className = 'inv'; box.appendChild(grid);
    for (const it of items) {
      const el = document.createElement('button'); el.className = 'ic' + (it.sample ? ' isnew' : '') + (L.a === it.k || L.c === it.k ? ' sel' : '');
      el.appendChild(iconCanvas(it.k, 46, it.sample));
      const nm = it.sample ? 'New: talk it over' : itemName(it.k);
      el.insertAdjacentHTML('beforeend', `<span>${esc(nm)}</span><b>${labCount(b, it.k)}</b>`); el.title = it.sample ? `${SAMPLE[it.k].look}: talk it over first` : itemName(it.k);
      if (!it.sample) makeDraggable(el, it.k);
      el.onclick = () => {
        if (it.sample) return labDiscuss(it.k);
        if (L.talk === it.k) { L.talk = null; return renderLab(); }
        labDiscuss(it.k); };
      grid.appendChild(el);
    }
  }
  if (!inv.length) box.innerHTML = '<p class="note">The band holds nothing. Send people to gather and forage.</p>';
  // the combination
  const slot = (id, k, label) => { const el = $(id); el.innerHTML = ''; if (k && (k.startsWith('food:') ? (b.food[k.slice(5)] || 0) > 1e-6 : expHas(b, k))) { el.appendChild(iconCanvas(k, 64)); el.insertAdjacentHTML('beforeend', `<span>${esc(itemName(k))}</span>`); el.classList.add('full'); } else { el.innerHTML = `<span>${label}</span>`; el.classList.remove('full'); } };
  slot('lA', L.a, 'Pick something'); const two = L.v && VERBS[L.v].two;
  slot('lC', two ? L.c : null, two ? 'Pick what with' : '—'); $('lC').classList.toggle('off', !two);
  $('lA').onclick = () => { L.a = null; renderLab(); }; $('lC').onclick = () => { L.c = null; renderLab(); };
  if (!$('lA').dataset.dt) { $('lA').dataset.dt = 1; dropTarget($('lA'), k => { ui.lab.a = k; renderLab(); }); dropTarget($('lC'), k => { const L2 = ui.lab; if (!L2.v || !VERBS[L2.v].two) { const v2 = Object.keys(VERBS).find(v => VERBS[v].two); if (!L2.v) L2.v = v2; } L2.c = k; renderLab(); }); }
  const chip = ([k, v]) => `<button data-v="${k}" data-sym="${k}" class="${L.v === k ? 'on' : ''} ${v.use && knowsUse(b, USE_OF_VERB[k]) ? 'known' : ''}"><span>${esc(v.name)}${v.two ? ' …' : ''}</span></button>`;
  $('lVerbs').innerHTML = `<p class="vh">What could it be good for? <button class="tk" id="lTalkA" ${L.a ? '' : 'disabled'}>Talk ${L.a ? 'the ' + esc(itemName(L.a).toLowerCase()) : 'it'} over at the council</button></p><p class="vh">Work it</p>` + Object.entries(VERBS).filter(([k, v]) => !v.use && !LAB_GONE.has(k)).map(chip).join(''); addSyms($('lVerbs'), 22);
  $('lTalkA').onclick = () => labDiscuss(L.a);
  $('lVerbs').querySelectorAll('button[data-v]').forEach(x => x.onclick = () => { L.v = x.dataset.v; renderLab(); });
  const ready = L.a && L.v && (!two || L.c) && (b.tries || 0) > 0 && !b.pending;
  $('lSay').textContent = L.a && L.v ? `${itemName(L.a)}: ${VERBS[L.v].name.toLowerCase()}${two ? ' ' + (L.c ? itemName(L.c).toLowerCase() : '…') : ''}` : 'Drag a thing from the left into the first box (or click it), then pick what to do with it.';
  $('lTry').disabled = !ready;
  $('lTry').onclick = () => { const r = experiment(R, b, L.v, L.a, two ? L.c : null); L.last = r; L.hint = ''; renderLab(); refreshTalk(true); };
  if (!$('lHint').dataset.on) { $('lHint').dataset.on = 1; $('lHint').onclick = () => { const r = hintNext(R, R.band); ui.lab.hint = r ? r.text : 'Nobody has an idea right now. Bring back new things to look at (gatherers and foragers find them), or make something new on the workbench.'; renderLab(); }; }
  $('lHint').disabled = !!b.pending; $('lHintT').textContent = L.hint || '';
  const last = L.last;
  $('lRes').innerHTML = last ? `<div class="res ${last.ok ? 'hit' : ''}">${last.ok ? '<b>Discovery!</b> ' : ''}${esc(last.text)}</div>` : '';
  $('lHist').innerHTML = (b.tried || []).slice(last ? 1 : 0, 6).map(t => `<p class="try ${t.k ? 'hit' : ''}">${t.k ? '<b>Found:</b> ' : `<b>${esc(t.who)}</b>: `}${esc(itemName(t.a).toLowerCase())}, ${esc(VERBS[t.v].name.toLowerCase())}${t.c ? ' ' + esc(itemName(t.c).toLowerCase()) : ''}. <span class="note">${esc(t.text || '')}</span></p>`).join('');
  const wl = (b.wiseLog || []).filter(w => R.day - w.day < 30).slice(0, 2); if (wl.length) $('lHist').insertAdjacentHTML('afterbegin', wl.map(w => `<p class="try hit"><b>${esc(w.who)} speaks:</b> ${esc(w.text)}</p>`).join(''));
  // samples to talk over
  const sm = (b.samples || []).filter(x => matState(b, x.k) === 1);
  $('lSamp').innerHTML = sm.length ? '' : '<p class="note">Nothing new. Curious foragers and gatherers bring back things nobody knows yet; they show up here.</p>';
  for (const x of sm) { const d = document.createElement('div'); d.className = 'samp'; d.appendChild(iconCanvas(x.k, 46, true)); d.insertAdjacentHTML('beforeend', `<span>${esc(x.who || 'Someone')} brought back ${esc(SAMPLE[x.k].look)}.</span><button class="primary">Talk it over</button>`); d.querySelector('button').onclick = () => labDiscuss(x.k); d.querySelector('button').disabled = !(b.tries > 0); $('lSamp').appendChild(d); }
  // projects: what has been invented, how many to keep, who works on it
  const ad = adults(b), used = Object.values(b.jobs).reduce((a, v) => a + v, 0), made = Object.entries(b.designs).filter(([, d]) => !d.bench); // bench things are single objects, not kept in numbers
  let h = `<div class="job"><span><b>People making things</b><small>${ad - used} adults free</small></span><button data-j="craft" data-d="-1" aria-label="fewer">−</button><output>${b.jobs.craft}</output><button data-j="craft" data-d="1" aria-label="more">+</button></div>
    <div class="job"><span><b>People gathering materials</b><small>fetch what is on the wish list</small></span><button data-j="gather" data-d="-1" aria-label="fewer">−</button><output>${b.jobs.gather}</output><button data-j="gather" data-d="1" aria-label="more">+</button></div>`;
  h += made.length ? made.map(([k, d]) => { const need = {}; for (const p of d.design.parts) need[p.src] = (need[p.src] || 0) + Math.max(1, ...p.ops.map(o => (OPS[o] && OPS[o].qty) || 1)); const miss = Object.entries(need).filter(([m, n]) => (b.items[m] || 0) < n).map(([m]) => itemName(m).toLowerCase());
      return `<div class="proj"><span class="pi" data-ic="${k}"></span><span><b>${esc(d.name)}</b><small>${d.agreed ? `have ${fmt(b.items[k] || 0)}` : b.talks.some(t => t.key === k) ? 'still being talked over' : 'not agreed yet'}${miss.length ? ` · short of ${esc(miss.join(', '))}` : ''}</small></span><button data-k="${k}" data-d="-1" aria-label="fewer">−</button><output>${d.keep || 0}</output><button data-k="${k}" data-d="1" aria-label="more">+</button></div>`; }).join('') : '<p class="note">Nothing invented yet. Once a technique is found, design something with it.</p>';
  $('lProj').innerHTML = h;
  $('lProj').querySelectorAll('[data-ic]').forEach(x => x.appendChild(iconCanvas(x.dataset.ic, 36)));
  $('lProj').querySelectorAll('[data-j]').forEach(x => x.onclick = () => { const k = x.dataset.j, d = +x.dataset.d; if (d > 0 && used >= ad) return toast('Everyone already has a job. Take someone off foraging in the People window.'); b.jobs[k] = Math.max(0, b.jobs[k] + d); renderLab(); });
  $('lProj').querySelectorAll('[data-k]').forEach(x => x.onclick = () => { const d = b.designs[x.dataset.k]; d.keep = Math.max(0, Math.min(30, (d.keep || 0) + +x.dataset.d));
    for (const p of d.design.parts) if (GATHER[p.src] && matState(b, p.src) >= 3) b.wish[p.src] = Math.max(b.wish[p.src] || 0, (d.keep || 0) * 3); // ask the gatherers for what it needs
    if (!d.agreed && d.keep > 0 && !b.talks.some(t => t.key === x.dataset.k)) b.talks.push({ key: x.dataset.k, left: talkDays(d.design) }); renderLab(); });
  
}
const LAB_GONE = new Set(['glance', 'scrape', 'press', 'push', 'across', 'bend', 'twist', 'weave', 'pinch']); // tool work moved to the making bench
function labDiscuss(k) { const b = R.band, r = examineThing(R, b, k); if (!r.ok) { toast(r.text); return; } ui.lab.talk = k; ui.lab.a = k; renderLab(); refreshTalk(true); }
// the council talk: what they see in it, then your suggestions one at a time
function renderTalk(b, L) {
  const el = $('lTalk'); if (!L.talk || !talkOf(b, L.talk)) { el.innerHTML = ''; el.style.display = 'none'; return; }
  el.style.display = ''; const k = L.talk, D = talkOf(b, k);
  let h = `<div class="tkh"><span class="pi" id="lTalkIc"></span><span><b>The council talks over the ${esc(itemName(k).toLowerCase())}</b><small>${b.tries || 0} of ${b.triesMax || b.tries || 0} topics left tonight · each suggestion is one topic</small></span><button id="lTalkX">Leave it for now</button></div><div class="tlog" id="lTlog">`;
  h += D.lines.map(l => `<p class="tl ${l.kind}"><b>${l.kind === 'you' ? esc(l.who) + ' (your idea)' : esc(l.who)}</b>${esc(l.t)}</p>`).join('') + '</div>';
  h += `<p class="vh">Suggest a use</p><div class="verbs">` + Object.entries(USES).map(([cap, u]) => { const st = D.tried[cap]; return `<button data-cap="${cap}" data-sym="${SYM_OF[u.verb]}" class="${st === 'new' || st === 'yes' ? 'known' : ''} ${st === 'no' ? 'nope' : ''}" ${(b.tries || 0) <= 0 || st === 'new' || st === 'yes' ? 'disabled' : ''} title="${st === 'no' ? 'They thought it would not work. You can raise it again.' : knowsUse(b, cap) ? 'The band already knows this use; does this thing do it too?' : ''}"><span>${esc(USE_ASK[cap].replace(/^could (we |it )?/, '').replace('?', ''))}${st === 'new' || st === 'yes' ? ' ✓' : st === 'no' ? ' ✗' : ''}</span></button>`; }).join('') + '</div>';
  if ((b.tries || 0) <= 0) h += `<p class="note">The talk goes on at the next council, ${meetWhen(R, b)}. Uses nobody thought of yet can be raised then.</p>`;
  el.innerHTML = h; $('lTalkIc').appendChild(iconCanvas(k, 52)); addSyms(el, 20);
  const lg = $('lTlog'); lg.scrollTop = lg.scrollHeight;
  $('lTalkX').onclick = () => { L.talk = null; renderLab(); };
  el.querySelectorAll('[data-cap]').forEach(x => x.onclick = () => { const r = suggestUse(R, b, k, x.dataset.cap); L.last = r.k ? { ok: true, text: r.text } : null; renderLab(); refreshTalk(true); });
}

// ------------------------------------------------------------- little symbols for every action, shaping step and joint
const SYM_OF = { hollow: 'fire', bore: 'point', useHit: 'strike', useThrow: 'throw', useDig: 'dig', useCut: 'flake', useStab: 'point', useChop: 'chop', useCarry: 'carry', useCover: 'cover', useTie: 'wrap', useBuild: 'build', strike: 'strike', glance: 'glance', rub: 'rub', scrape: 'scrape', press: 'press', push: 'push', wrap: 'wrap', across: 'across', bend: 'bend', twist: 'twist', weave: 'weave', pinch: 'pinch', fire: 'fire', sun: 'sun', thread: 'thread', smear: 'smear', soak: 'soak',
  knapThin: 'flake', knapHeavy: 'strike', grind: 'grind', point: 'point', harden: 'harden', split: 'split', string: 'bend', scrapeHide: 'scrape', shapePot: 'pinch', fireClay: 'kiln',
  blow: 'blow', bury: 'bury', hammerOut: 'strike', tubeClay: 'pipe',
  none: 'apart', lash: 'wrap', wedge: 'press', glue: 'smear', wedgeLash: 'wedgelash', rubJ: 'rub' };
function drawSym(g, k, s) {
  const u = s / 24, L = (pts, col, w) => strokeL(g, pts.map(([x, y]) => [x * u, y * u]), col, (w || 2) * u), B = (x, y, rx, ry, col, r) => blob(g, x * u, y * u, rx * u, ry * u, col, r);
  const wood = '#c08a50', stone = '#b8b4aa', cord = '#e6d08a', ink = '#efe6d0', fire = '#f2a43a';
  switch (k) {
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
