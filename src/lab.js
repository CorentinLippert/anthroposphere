
// ------------------------------------------------------------- the concept lab: the band's combination screen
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
  if (raw === 'stick') { strokeL(g, [[10 * u, 38 * u], [38 * u, 12 * u]], '#7b5232', 4 * u); strokeL(g, [[26 * u, 24 * u], [34 * u, 26 * u]], '#7b5232', 2.5 * u); strokeL(g, [[18 * u, 31 * u], [16 * u, 22 * u]], '#7b5232', 2 * u); }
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
    else if (find === 'salt') { for (const [x, y] of [[18, 30], [28, 28], [24, 22], [32, 33]]) { g.fillStyle = col; g.beginPath(); g.moveTo(x * u, (y - 6) * u); g.lineTo((x + 5) * u, y * u); g.lineTo(x * u, (y + 5) * u); g.lineTo((x - 5) * u, y * u); g.fill(); } }
    else { blob(g, 24 * u, 28 * u, 13 * u, 10 * u, col); blob(g, 20 * u, 24 * u, 5 * u, 3 * u, 'rgba(255,255,255,.25)'); }
  } else if (des) {
    const p = des.props || {}, caps = p.caps || {}, parts = des.design.parts, head = parts[parts.length - 1], hc = head && RAW[head.src] ? CLS_COL[RAW[head.src].cls] : '#8f8c84';
    if (p.isCord) { g.strokeStyle = '#d9c38a'; g.lineWidth = 2.5 * u; for (let r = 4; r < 16; r += 3.5) { g.beginPath(); g.arc(24 * u, 26 * u, r * u, 0, 6); g.stroke(); } }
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
  $('lTries').innerHTML = `<b>${b.tries || 0}</b> ${(b.tries || 0) === 1 ? 'try' : 'tries'} left this evening`;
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
      el.onclick = () => {
        if (it.sample) return labDiscuss(it.k);
        if (L.a === it.k) L.a = null; else if (L.c === it.k) L.c = null;
        else if (!L.a) L.a = it.k; else if (L.v && VERBS[L.v].two && !L.c) L.c = it.k; else if (!L.v || !VERBS[L.v].two) L.a = it.k; else L.c = it.k;
        renderLab(); };
      grid.appendChild(el);
    }
  }
  if (!inv.length) box.innerHTML = '<p class="note">The band holds nothing. Send people to gather and forage.</p>';
  // the combination
  const slot = (id, k, label) => { const el = $(id); el.innerHTML = ''; if (k && (k.startsWith('food:') ? (b.food[k.slice(5)] || 0) > 1e-6 : expHas(b, k))) { el.appendChild(iconCanvas(k, 64)); el.insertAdjacentHTML('beforeend', `<span>${esc(itemName(k))}</span>`); el.classList.add('full'); } else { el.innerHTML = `<span>${label}</span>`; el.classList.remove('full'); } };
  slot('lA', L.a, 'Pick something'); const two = L.v && VERBS[L.v].two;
  slot('lC', two ? L.c : null, two ? 'Pick what with' : '—'); $('lC').classList.toggle('off', !two);
  $('lA').onclick = () => { L.a = null; renderLab(); }; $('lC').onclick = () => { L.c = null; renderLab(); };
  $('lVerbs').innerHTML = Object.entries(VERBS).map(([k, v]) => `<button data-v="${k}" class="${L.v === k ? 'on' : ''}">${esc(v.name)}${v.two ? ' …' : ''}</button>`).join('');
  $('lVerbs').querySelectorAll('button').forEach(x => x.onclick = () => { L.v = x.dataset.v; renderLab(); });
  const ready = L.a && L.v && (!two || L.c) && (b.tries || 0) > 0;
  $('lSay').textContent = L.a && L.v ? `${itemName(L.a)}: ${VERBS[L.v].name.toLowerCase()}${two ? ' ' + (L.c ? itemName(L.c).toLowerCase() : '…') : ''}` : 'Pick a thing on the left, then what to do with it.';
  $('lTry').disabled = !ready;
  $('lTry').onclick = () => { const r = experiment(R, b, L.v, L.a, two ? L.c : null); L.last = r; renderLab(); refreshTalk(true); };
  const last = L.last;
  $('lRes').innerHTML = last ? `<div class="res ${last.ok ? 'hit' : ''}">${last.ok ? '<b>Discovery!</b> ' : ''}${esc(last.text)}${last.ok ? `<div class="resb"><button id="lBuild" class="primary">Design something with it</button></div>` : ''}</div>` : '';
  if ($('lBuild')) $('lBuild').onclick = () => { closeLab(); openBench(); };
  $('lHist').innerHTML = (b.tried || []).slice(last ? 1 : 0, 6).map(t => `<p class="try ${t.k ? 'hit' : ''}">${t.k ? '<b>Found:</b> ' : `<b>${esc(t.who)}</b>: `}${esc(itemName(t.a).toLowerCase())}, ${esc(VERBS[t.v].name.toLowerCase())}${t.c ? ' ' + esc(itemName(t.c).toLowerCase()) : ''}. <span class="note">${esc(t.text || '')}</span></p>`).join('');
  // samples to talk over
  const sm = (b.samples || []).filter(x => matState(b, x.k) === 1);
  $('lSamp').innerHTML = sm.length ? '' : '<p class="note">Nothing new. Curious foragers and gatherers bring back things nobody knows yet; they show up here.</p>';
  for (const x of sm) { const d = document.createElement('div'); d.className = 'samp'; d.appendChild(iconCanvas(x.k, 46, true)); d.insertAdjacentHTML('beforeend', `<span>${esc(x.who || 'Someone')} brought back ${esc(SAMPLE[x.k].look)}.</span><button class="primary">Talk it over</button>`); d.querySelector('button').onclick = () => labDiscuss(x.k); d.querySelector('button').disabled = !(b.tries > 0); $('lSamp').appendChild(d); }
  // projects: what has been invented, how many to keep, who works on it
  const ad = adults(b), used = Object.values(b.jobs).reduce((a, v) => a + v, 0), made = Object.entries(b.designs);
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
  $('lDesign').onclick = () => { closeLab(); openBench(); };
}
function labDiscuss(k) { const b = R.band, r = discussSample(R, b, k); ui.lab.last = r; if (r.ok) { ui.lab.a = k; } renderLab(); refreshTalk(true); }
