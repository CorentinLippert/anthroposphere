// ------------------------------------------------------------- what comes along: the packing screen, and the things left at old camps
// Everybody stands there with their load. Below, two heaps: what comes along and what stays here. A tap moves a thing to the
// other heap. Weights are shown as the people feel them (full arms, a full basket); the numbers are in the Observatory.
const WAY_WORD = { hands: 'bare hands', bundle: 'a tied bundle', basket: 'a basket', bag: 'a hide bag', none: 'too small to carry' };
const heftWord = kg => kg >= HEAVY.two ? 'very heavy' : kg >= HEAVY.hand ? 'heavy' : 'light';
const loadWord = c => c.way === 'none' ? WAY_WORD.none : c.cap <= 0 || c.kg < c.cap * .1 ? 'free hands' : c.kg < c.cap * .6 ? 'light load' : c.kg < c.cap * .95 ? 'heavy load' : 'cannot take more';
const packN = n => n >= 1 ? fmt(Math.round(n)) : '<1';
function openPack(to) { const b = R && R.band; if (!b || b.gone) return; if (b.trek) return toast('They are still walking. Wait until they have made camp.');
  ui.pack = { to, speed: $('pack').classList.contains('on') ? ui.pack.speed : ui.speed }; setSpeed(0); $('pack').classList.add('on'); renderPack(); $('packDone').focus(); }
function closePack() { if (!$('pack').classList.contains('on')) return; $('pack').classList.remove('on'); setSpeed(ui.pack.speed || 1); $('roam').dataset.sig = ''; roamBox(); }
// the player picked a place: only stop to ask when something would have to stay behind
function askMove(i) { const b = R.band, far = R.type[i] === 0 && i !== b.camp && !b.trek && reachable(R, i) && (routeTiles(R, b.camp, i) || []).length > LOAD.near;
  if (far && Object.keys(packPlan(R, b).stay).length) return openPack(i); toast(moveCamp(R, b, i) || 'Camp moved.'); }
function packSwap(k, side) { const b = R.band, q = k.startsWith('food:') ? 'food' : k, w = b.pack || (b.pack = {}); w[q] = side === 'take' ? -1 : 1; renderPack(); }
function renderPack() {
  const b = R.band, P = packPlan(R, b), full = P.cap > 0 ? P.kg / P.cap : 1, el = $('packBody'), keep = el.scrollTop;
  const L = P.W.filter(c => c.way !== 'none').concat(P.W.filter(c => c.way === 'none'));
  const card = (k, n, side) => { const food = k.startsWith('food:'), pin = (b.pack || {})[food ? 'food' : k] || 0, mark = side === 'take' ? pin > 0 : pin < 0;
    return `<button class="pkc${mark ? ' pin' : ''}" data-k="${esc(k)}" data-s="${side}"><i data-ic="${esc(k)}" data-s="40"></i><span><b>${esc(itemName(k))}</b><small>${heftWord(kgOf(b, k))}</small></span><em>${packN(n)}</em></button>`; };
  const order = o => Object.keys(o).sort((x, y) => (y.startsWith('food:') - x.startsWith('food:')) || o[y] * kgOf(b, y) - o[x] * kgOf(b, x)), T = order(P.take).filter(k => P.take[k] > (k.startsWith('food:') ? .05 : .5)), S = order(P.stay);
  $('packNote').textContent = S.length ? 'They cannot carry everything, or you asked them to leave something. Tap a thing to change its place.' : 'Everything fits. Tap a thing if it should stay here.';
  el.innerHTML = `<div class="pkbar" role="img" aria-label="How full their arms are"><i style="width:${pct(full)}%;background:${full > .95 ? 'var(--fire)' : 'var(--good)'}"></i></div><div class="pkfolk">${L.map(c => { const it = Object.keys(c.it).sort((x, y) => c.it[y] * kgOf(b, y) - c.it[x] * kgOf(b, x)).slice(0, 3); return `<div class="pkp"><i data-face="${c.p.id}"></i><b>${esc(nameOf(R, c.p))}</b><div class="pkl">${it.map(k => `<i data-ic="${esc(k)}" data-s="24"></i>`).join('')}</div>${c.way === 'none' ? '' : `<div class="pkbar"><i style="width:${pct(c.cap ? c.kg / c.cap : 0)}%;background:${c.kg > c.cap * .95 ? 'var(--fire)' : 'var(--good)'}"></i></div>`}<small>${loadWord(c)}</small>${c.way === 'none' ? '' : `<small>${WAY_WORD[c.way]}</small>`}</div>`; }).join('')}</div>
  <div class="pkcols"><section><h3>Comes along</h3>${T.map(k => card(k, P.take[k], 'take')).join('') || '<p class="note">Nothing yet.</p>'}</section><section><h3>Stays here</h3>${S.map(k => card(k, P.stay[k], 'stay')).join('') || '<p class="note">Nothing stays behind.</p>'}${S.length ? '<p class="note">It waits at the old camp. Stones last; straw and food do not. If the band comes back, they find what is left.</p>' : ''}</section></div>`;
  icons(el); el.querySelectorAll('[data-face]').forEach(x => { const p = b.people.find(q => q.id == x.dataset.face); if (p) x.appendChild(faceCanvas(p, 44)); });
  el.querySelectorAll('.pkc').forEach(x => x.onclick = () => packSwap(x.dataset.k, x.dataset.s)); el.scrollTop = keep;
  $('packAuto').style.display = Object.values(b.pack || {}).some(v => v) ? '' : 'none'; $('packGo').textContent = b.leave && ui.pack.to === b.leave.to ? 'Leave now' : 'Set off'; $('packDone').textContent = b.leave && ui.pack.to === b.leave.to ? 'Done, leave when planned' : 'Not yet';
}
$('packAuto').onclick = () => { R.band.pack = {}; renderPack(); };
$('packClose').onclick = $('packDone').onclick = closePack;
$('packGo').onclick = () => { const to = ui.pack.to; closePack(); toast(moveCamp(R, R.band, to)); ui.dirty = true; roamBox(); };
$('pack').addEventListener('pointerdown', e => { if (e.target === $('pack')) closePack(); });
addEventListener('keydown', e => { if (e.key === 'Escape') closePack(); });
$('roamPack').onclick = () => { if (R.band.leave) openPack(R.band.leave.to); };
// the little row in the notice: what would stay behind if they left now
function packLine(b) { const P = packPlan(R, b), S = Object.keys(P.stay).sort((x, y) => P.stay[y] * kgOf(b, y) - P.stay[x] * kgOf(b, x)); return { sig: S.slice(0, 6).join(), S }; }
function renderPackLine(b, S) { const el = $('roamLeft'); el.style.display = S.length ? '' : 'none'; if (!S.length) return; el.innerHTML = `<span>Too much to carry. This stays:</span>${S.slice(0, 6).map(k => `<i data-ic="${esc(k)}" data-s="24" title="${esc(itemName(k))}"></i>`).join('')}`; icons(el); }
// ---- a cache on the map: the heaps they left, seen from afar as long as something is there
const CACHE_AT = [[.95, .3], [.35, .95], [.9, .85], [.2, .3]];
function drawCache(g, i, cx, cy, z) { const b = R.band, c = z >= 14 && cacheAt(b, i); if (!c) return; 
  const by = {}; for (const k in c.it) { const q = k.startsWith('food:') ? 'food' : k; by[q] = (by[q] || 0) + c.it[k]; } const L = Object.keys(by).filter(k => by[k] >= .3 && k !== 'food' || by[k] > .5).sort((x, y) => (y === 'food' ? 2 : by[y] * kgOf(b, y)) - (x === 'food' ? 2 : by[x] * kgOf(b, x))).slice(0, 4);
  L.forEach((k, n) => { const [px, py] = tp(cx, cy, z, ...CACHE_AT[n]); if (k === 'food') { stampRes(g, 'h_mat_0', px, py, z, 1.05); for (const [q, f] of Object.entries(FOOD_RES)) if (c.it['food:' + q] > .3) stampRes(g, 'f_' + f, px, py, z, 1.15); } else drawHeap(g, k, Math.max(1, Math.round(by[k])), px, py, z, i + n * 13); ui.cacheHeaps.push({ c, x: px, y: py, r: z * .3 }); }); }
function cacheTip(q) { const el = $('srcTip'), c = q.c, b = R.band, L = Object.keys(c.it).filter(k => c.it[k] >= .5).sort((x, y) => c.it[y] * kgOf(b, y) - c.it[x] * kgOf(b, x)); el.innerHTML = `<b>Left at the old camp</b><small>${esc(dur(Math.max(1, R.day - c.day)))} ago</small><br>${L.slice(0, 6).map(k => `<small>${esc(itemName(k))}: ${fmt(Math.round(c.it[k]))}</small>`).join('<br>')}`; el.style.borderColor = '#d9b46a'; el.style.left = (q.x + 14) + 'px'; el.style.top = (q.y + 10) + 'px'; el.style.display = 'block'; }
function loadsCard(b) { const P = packPlan(R, b), C = b.caches || [], row = (n, v) => `<tr><td>${n}</td><td class="n">${fmt(v)} kg</td></tr>`; return `<div class="hcard"><b>What they own and can carry</b><table>${row('All they own', P.total)}${row('What they can carry', P.cap)}${row('Waiting at old camps', C.reduce((a, c) => a + cacheKg(b, c), 0))}</table></div>`; }
