// ------------------------------------------------------------- what comes along: the packing screen, and the things left at old camps
// Everybody stands there with their load. Below, two heaps: what comes along and what stays here. A tap moves a thing to the
// other heap. Weights are shown as the people feel them (full arms, a full basket); the numbers are in the Observatory.
const WAY_WORD = { hands: 'bare hands', bundle: 'a tied bundle', basket: 'a basket', bag: 'a hide bag', sack: 'a bag with straps', pole: 'a pole for two', travois: 'a dragged frame', pack: 'on its back', dogdrag: 'a small dragged frame', none: 'too small to carry' };
const heftWord = kg => kg >= HEAVY.two ? 'very heavy' : kg >= HEAVY.hand ? 'heavy' : 'light';
const loadWord = c => c.way === 'none' ? WAY_WORD.none : c.cap <= 0 || c.kg < c.cap * .1 ? 'free hands' : c.kg < c.cap * .6 ? 'light load' : c.kg < c.cap * .95 ? 'heavy load' : 'cannot take more';
const packN = n => n >= 1 ? fmt(Math.round(n)) : '<1';
function openPack(to) { const b = R && R.band; if (!b || b.gone) return; if (b.trek) return toast('They are still walking. Wait until they have made camp.');
  ui.pack = { to, speed: $('pack').classList.contains('on') ? ui.pack.speed : ui.speed }; setSpeed(0); $('pack').classList.add('on'); renderPack(); $('packDone').focus(); }
function closePack() { if (!$('pack').classList.contains('on')) return; $('pack').classList.remove('on'); setSpeed(ui.pack.speed || 1); $('roam').dataset.sig = ''; roamBox(); }
function packSwap(k, side) { const b = R.band, q = k.startsWith('food:') ? 'food' : k, w = b.pack || (b.pack = {}); w[q] = side === 'take' ? -1 : 1; renderPack(); }
function renderPack() {
  const b = R.band, P = packPlan(R, b), full = P.cap > 0 ? P.kg / P.cap : 1, el = $('packBody'), keep = el.scrollTop;
  const L = P.W.filter(c => c.way !== 'none').concat(P.W.filter(c => c.way === 'none'));
  const card = (k, n, side) => { const food = k.startsWith('food:'), pin = (b.pack || {})[food ? 'food' : k] || 0, mark = side === 'take' ? pin > 0 : pin < 0;
    return `<button class="pkc${mark ? ' pin' : ''}" data-k="${esc(k)}" data-s="${side}"><i data-ic="${esc(k)}" data-s="40"></i><span><b>${esc(itemName(k))}</b><small>${heftWord(kgOf(b, k))}</small></span><em>${packN(n)}</em></button>`; };
  const order = o => Object.keys(o).sort((x, y) => (y.startsWith('food:') - x.startsWith('food:')) || o[y] * kgOf(b, y) - o[x] * kgOf(b, x)), T = order(P.take).filter(k => P.take[k] > (k.startsWith('food:') ? .05 : .5)), S = order(P.stay);
  $('packNote').textContent = S.length ? 'They cannot carry everything, or you asked them to leave something. Tap a thing to change its place.' : 'Everything fits. Tap a thing if it should stay here.';
  el.innerHTML = `${hutRow(b, false)}<div class="pkbar" role="img" aria-label="How full their arms are"><i style="width:${pct(full)}%;background:${full > .95 ? 'var(--fire)' : 'var(--good)'}"></i></div><div class="pkfolk">${L.map(c => { const it = Object.keys(c.it).sort((x, y) => c.it[y] * kgOf(b, y) - c.it[x] * kgOf(b, x)).slice(0, 3); return `<div class="pkp"><i ${c.p.ani ? 'data-beast' : 'data-face'}="${c.p.id}"></i><b>${esc(nameOf(R, c.p))}</b><div class="pkl">${it.map(k => `<i data-ic="${esc(k)}" data-s="24"></i>`).join('')}</div>${c.way === 'none' ? '' : `<div class="pkbar"><i style="width:${pct(c.cap ? c.kg / c.cap : 0)}%;background:${c.kg > c.cap * .95 ? 'var(--fire)' : 'var(--good)'}"></i></div>`}<small>${loadWord(c)}</small>${c.way === 'none' ? '' : `<small>${WAY_WORD[c.way]}</small>`}</div>`; }).join('')}</div>
  <div class="pkcols"><section><h3>Comes along</h3>${T.map(k => card(k, P.take[k], 'take')).join('') || '<p class="note">Nothing yet.</p>'}</section><section><h3>Stays here</h3>${S.map(k => card(k, P.stay[k], 'stay')).join('') || '<p class="note">Nothing stays behind.</p>'}${S.length ? '<p class="note">It waits at the old camp. Stones last; straw and food do not. If the band comes back, they find what is left.</p>' : ''}</section></div>`;
  hutWire(b, el, renderPack); icons(el); el.querySelectorAll('[data-face]').forEach(x => { const p = b.people.find(q => q.id == x.dataset.face); if (p) x.appendChild(faceCanvas(p, 44)); }); el.querySelectorAll('[data-beast]').forEach(x => { const c = L.find(q => q.p.id == x.dataset.beast); if (c) x.appendChild(aniCanvas(c.p.ani, 44)); });
  el.querySelectorAll('.pkc').forEach(x => x.onclick = () => packSwap(x.dataset.k, x.dataset.s)); el.scrollTop = keep;
  $('packAuto').style.display = Object.values(b.pack || {}).some(v => v) ? '' : 'none'; $('packGo').textContent = 'Set off'; $('packDone').textContent = 'Done';
}
$('packAuto').onclick = () => { R.band.pack = {}; renderPack(); };
$('packClose').onclick = $('packDone').onclick = closePack;
$('packGo').onclick = () => { const to = ui.pack.to; closePack(); setOff(to); };
$('pack').addEventListener('pointerdown', e => { if (e.target === $('pack')) closePack(); });
addEventListener('keydown', e => { if (e.key === 'Escape') closePack(); });
$('roamPack').onclick = () => { const i = moveTarget(R.band); if (i >= 0) openPack(i); };
// the little row in the notice: what would stay behind if they left now
function packLine(b) { const P = packPlan(R, b), S = Object.keys(P.stay).sort((x, y) => P.stay[y] * kgOf(b, y) - P.stay[x] * kgOf(b, x)); return { sig: S.slice(0, 6).join(), S }; }
function renderPackLine(b, S) { const el = $('roamLeft'); el.style.display = S.length ? '' : 'none'; if (!S.length) return; el.innerHTML = `<span>Too much to carry. This stays:</span>${S.slice(0, 6).map(k => `<i data-ic="${esc(k)}" data-s="24" title="${esc(itemName(k))}"></i>`).join('')}`; icons(el); }
// ---- a cache on the map: the heaps they left, seen from afar as long as something is there
const CACHE_AT = [[.95, .3], [.35, .95], [.9, .85], [.2, .3]];
function drawCache(g, i, cx, cy, z) { const b = R.band, c = z >= 14 && cacheAt(b, i); if (!c) return; 
  const by = {}; for (const k in c.it) { const q = k.startsWith('food:') ? 'food' : k; by[q] = (by[q] || 0) + c.it[k]; } const L = Object.keys(by).filter(k => by[k] >= .3 && k !== 'food' || by[k] > .5).sort((x, y) => (y === 'food' ? 2 : by[y] * kgOf(b, y)) - (x === 'food' ? 2 : by[x] * kgOf(b, x))).slice(0, 4);
  L.forEach((k, n) => { const X = i % R.S + CACHE_AT[n][0], Y = ((i / R.S) | 0) + CACHE_AT[n][1], [px, py] = footAt(X, Y); stand(g, X + Y, g => { if (k === 'food') { stampRes(g, 'h_mat_0', px, py, z, 1.05); for (const [q, f] of Object.entries(FOOD_RES)) if (c.it['food:' + q] > .3) stampRes(g, 'f_' + f, px, py, z, 1.15); } else drawHeap(g, k, Math.max(1, Math.round(by[k])), px, py, z, i + n * 13); }, px, py, z * .3, z * .4); ui.cacheHeaps.push({ c, x: px, y: py, r: z * .3 }); }); }
function cacheTip(q) { const el = $('srcTip'), c = q.c, b = R.band, L = Object.keys(c.it).filter(k => c.it[k] >= .5).sort((x, y) => c.it[y] * kgOf(b, y) - c.it[x] * kgOf(b, x)); el.innerHTML = `<b>Left at the old camp</b><small>${esc(dur(Math.max(1, R.day - c.day)))} ago</small><br>${L.slice(0, 6).map(k => `<small>${esc(itemName(k))}: ${fmt(Math.round(c.it[k]))}</small>`).join('<br>')}`; el.style.borderColor = '#d9b46a'; el.style.left = (q.x + 14) + 'px'; el.style.top = (q.y + 10) + 'px'; el.style.display = 'block'; }
function loadsCard(b) { const P = packPlan(R, b), C = b.caches || [], row = (n, v) => `<tr><td>${n}</td><td class="n">${fmt(v)} kg</td></tr>`; return `<div class="hcard"><b>What they own and can carry</b><table>${row('All they own', P.total)}${row('What they can carry', P.cap)}${row('Waiting at old camps', C.reduce((a, c) => a + cacheKg(b, c), 0))}</table></div>`; }
// ---- the two ways to carry that the council can take up: a small sketch for the council, and the real thing on the walk
function drawCarryWay(g, w, u) { const body = (x, y) => { g.fillStyle = '#c98f63'; g.beginPath(); g.arc(x * u, (y - 9) * u, 3 * u, 0, 7); g.fill(); strokeL(g, [[x * u, (y - 5) * u], [x * u, (y + 5) * u]], '#a8724a', 4 * u); strokeL(g, [[(x - 3) * u, (y + 13) * u], [x * u, (y + 5) * u], [(x + 3) * u, (y + 13) * u]], '#a8724a', 2.4 * u); };
  const load = (x, y) => { g.fillStyle = '#8a6040'; g.beginPath(); g.ellipse(x * u, y * u, 6 * u, 5 * u, 0, 0, 7); g.fill(); g.strokeStyle = '#d9c38a'; g.lineWidth = 1.2 * u; g.beginPath(); g.moveTo((x - 6) * u, y * u); g.lineTo((x + 6) * u, y * u); g.stroke(); };
  if (w === 'pole') { body(7, 20); body(33, 20); strokeL(g, [[3 * u, 15 * u], [37 * u, 15 * u]], '#d0a468', 2.4 * u); strokeL(g, [[20 * u, 15 * u], [20 * u, 22 * u]], '#d9c38a', 1.2 * u); load(20, 25); }
  else { body(31, 20); strokeL(g, [[33 * u, 14 * u], [4 * u, 33 * u]], '#d0a468', 2.2 * u); strokeL(g, [[34 * u, 17 * u], [10 * u, 34 * u]], '#a8834f', 2.2 * u); load(15, 24); } }
// drawn over the walker: (sx, sy) their shoulder, s their size
function drawCarryGear(g, p, v, sx, sy, s) {
  const pic = loadPic(v.tk), w = s * 2.3, lash = '#d9c38a';
  if (v.tway === 'travois') { // one end in the hands, the other scraping over the ground; the poles join there, or cross behind the walker and end apart (v.tlay)
    let fx = v.wx || 0, fy = v.wy || 0; const fl = Math.hypot(fx, fy); if (fl < .05) { fx = (v.dir || 1) * .9; fy = .45; } else { fx /= fl; fy /= fl; } const E = 4.3, X = v.tlay === 'crossed', J = !v.tlay || v.tlay === 'joined', nr = fx > 0 ? 1 : -1; // nr: which side is nearer to us
    const half = t => X ? .62 * (1.5 - t) / 1.9 : J ? .62 * (1 - t / (E + .15)) : .5, at = (t, d) => [sx - fx * t * s - 2 * fy * d * s, sy + s * (.72 + 1.2 * clamp(t, 0, 9) / E * (t > E ? E / t : 1)) - fy * t * s + fx * .5 * d * s];
    const ln = (t0, d0, t1, d1, c, w) => strokeL(g, [at(t0, d0), at(t1, d1)], c, w), wd = Math.max(1.4, s * .15), side = (d, t0, t1) => ln(t0, d * half(t0), t1, d * half(t1), d === nr ? '#a8834f' : '#8a6a42', wd);
    for (const d of J ? [0] : [-1, 1]) ln(E, d * half(E), E + 2.2, d * half(E), 'rgba(58,40,24,.28)', Math.max(1.4, s * .16)); // the groove they leave
    side(-nr, .35, E); const b0 = X ? 2.3 : .95, b1 = X ? 3.7 : 2.5; for (let k = 0; k < 5; k++) { const t = b0 + (b1 - b0) * k / 4, h = Math.abs(half(t)) + .14; ln(t, -h, t, h, '#7b5a3a', Math.max(1, s * .1)); }
    side(nr, -.45, E); { const t = X ? 1.5 : E - .5, q = at(t, 0); if (X || J) strokeL(g, [[q[0], q[1] - s * .13], [q[0], q[1] + s * .13]], lash, Math.max(1.2, s * .2)); }
    const [lx, ly] = at((b0 + b1) / 2, 0); g.drawImage(pic, lx - w / 2, ly - w * .72, w, w); g.strokeStyle = 'rgba(50,34,20,.8)'; g.lineWidth = Math.max(.8, s * .06); for (const o of [-.22, .22]) { g.beginPath(); g.moveTo(lx + o * w - s * .1, ly); g.quadraticCurveTo(lx + o * w * .6, ly - w * .62, lx + o * w + s * .1, ly); g.stroke(); } return; }
  const m = R.band.people.find(q => q.id === v.tmate); if (!m || !m.v || p.id > m.id) return; const z = cam.z, dx = m.v.x - v.x, dy = m.v.y - v.y; if (Math.hypot(dx, dy) > 1) return; // one of the two draws the pole
  const ex = sx + (dx - dy) * z, ey = sy + (dx + dy) * z * .5 - (hAt(m.v.x, m.v.y) - hAt(v.x, v.y)), cx = (sx + ex) / 2, cy = (sy + ey) / 2, o = s * .35 / (Math.hypot(ex - sx, ey - sy) || 1);
  strokeL(g, [[sx - (ex - sx) * o, sy - (ey - sy) * o], [ex + (ex - sx) * o, ey + (ey - sy) * o]], '#a8834f', Math.max(1.4, s * .17)); strokeL(g, [[cx, cy], [cx, cy + s * .5]], lash, Math.max(1, s * .08)); g.drawImage(pic, cx - w / 2, cy + s * .1, w, w); }
