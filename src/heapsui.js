// ---------------------------------------------------------------- moving a heap: the menu, choosing the place, the walking
// Click a heap (or tap it): what it is, and "Move this heap". Then click the ground where it should lie.
function heapMenuItems(q, add, head) { const b = R.band, k = q.h.k, [w, n, x] = heapWord(b, q.h), M = heapMvOf(b, k); head(`${L10N.tr(w)} · ${L10N.tr(n)}`); if (x) head(x, true);
  if (k === 'made') add('Ask for more or fewer', () => { openWin('wStores', true); $('pStores').scrollTop = 0; });
  add('Move this heap', () => heapPick(k, q.at), b.trek ? 'they are on the way' : ''); if (M && !M.hold) add('Leave it as it is now', () => { heapStop(R, b, k); ui._vSig = null; toast('They leave it as it lies.'); });
  if (M && M.hold) add('Go on carrying it over', () => heapGo(k, null, heapSpotOf(b, k))); }
function openHeapMenu(q, e) { const m = $('ctx'); m.innerHTML = ''; $('srcTip').style.display = 'none';
  heapMenuItems(q, (label, fn, why) => { if (why) return; const bt = document.createElement('button'); bt.textContent = label; bt.onclick = () => { ctxClose(); fn(); }; m.appendChild(bt); }, (t, small) => { const h = document.createElement('div'); h.className = small ? 'ctxn' : 'ctxh'; h.textContent = t; m.appendChild(h); });
  const r = map.parentElement.getBoundingClientRect(); m.classList.add('on'); m.style.left = Math.max(6, Math.min(e.clientX - r.left, r.width - m.offsetWidth - 6)) + 'px'; m.style.top = Math.max(6, Math.min(e.clientY - r.top + 8, r.height - m.offsetHeight - 6)) + 'px'; const f = m.querySelector('button'); if (f) f.focus(); }
// ---- choosing the place
function heapPick(k, from) { closeWins(); ui.hMove = { k, from, camp: R.band.camp, at: null, why: '' }; $('hmvW').textContent = k === 'food' ? 'Food' : itemName(k); $('hmvF').textContent = ''; $('hmv').classList.add('on'); $('toast').style.display = 'none'; ui.dirty = true; if (innerWidth <= 700) map.scrollIntoView({ block: 'start' }); }
function heapPickEnd() { ui.hMove = null; $('hmv').classList.remove('on'); ui.dirty = true; }
function heapWhyNot(b, k, u, v) { const S = R.S, X = b.camp % S, Y = (b.camp / S) | 0, x = X + u, y = Y + v, d = Math.hypot(u - .55, v - .45);
  if (d > SB.reach) return 'Too far from the fire.'; if (d < .52) return 'Too close to the fire.';
  if (x < .1 || y < .1 || x > S - .1 || y > S - .1 || R.type[campTileOf(x, y)] !== 0 || wetSpot(x, y, .2)) return 'The ground is too wet there.';
  if (inCave(b) && caveBlocks(u, v)) return 'The rock is in the way.';
  if ((b.shelters || []).some(s => Math.hypot(s.x - x, s.y - y) < sbRadius({ parts: s.plan || s.parts }) * SB.m + .2)) return 'A building stands there. To keep it inside, open the building and put it in.';
  const a = Math.atan2(v - .45, u - .55); if (!inCave(b) && d < 1 && Math.abs(Math.atan2(Math.sin(a - 3.93), Math.cos(a - 3.93))) < 1.35) return 'People sleep there.';
  if (heapPiles(b).some(q => q.h.k !== k && Math.hypot(q.at[0] - u, q.at[1] - v) < .36)) return 'Another heap lies there.'; const rk = campRack(b); if (rk && Math.hypot(rk[0] - u, rk[1] - v) < .3) return 'The drying rack stands there.'; return ''; }
function heapAim(e) { const M = ui.hMove, b = R.band, [x, y] = groundAt(e); M.at = [x - b.camp % R.S, y - ((b.camp / R.S) | 0)]; const w = heapWhyNot(b, M.k, ...M.at); if (w !== M.why) { M.why = w; $('hmvF').textContent = w; } ui.dirty = true; }
function heapClick(e) { heapAim(e); const M = ui.hMove; if (M.why) return; heapPickEnd(); heapGo(M.k, M.from, M.at); }
function heapGo(k, from, to) { const b = R.band, sel = (typeof selFolk === 'function' ? selFolk() : [selPerson()]).filter(p => p && p.age >= 12 && p.health > .35 && !(p.ord && p.ord.kind === 'visit')), on = heapSpots(b)[k] || to, why = heapMove(R, b, k, on, to, sel); ui.staticV = (ui.staticV || 0) + 1; ui.dirty = true; ui._vSig = null;
  if (why) toast(why); else { const n = heapCrew(b, k).length; if (n) toast((n === 1 ? `${nameOf(R, heapCrew(b, k)[0])} carries it over, load by load.` : `${n} people carry it over, load by load.`) + (ui.speed === 0 ? ' They will go once time runs again (press 1×).' : '')); } refreshPanels(true); }
$('hmvNo').onclick = heapPickEnd;
addEventListener('keydown', e => { if (e.key === 'Escape' && ui.hMove) heapPickEnd(); });
map.addEventListener('pointermove', e => { if (R && ui.hMove && !drag && e.pointerType !== 'touch') heapAim(e); });
function drawHeapPick(g, z) { const M = ui.hMove, b = R.band; if (!M) return; if (!b || b.gone || b.trek || b.camp !== M.camp) return heapPickEnd(); const x = b.camp % R.S, y = (b.camp / R.S) | 0, [cx, cy] = footAt(x + .55, y + .45); g.save();
  g.setLineDash([z * .1, z * .1]); g.strokeStyle = 'rgba(255,226,150,.45)'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(cx, cy, SB.reach * z * 1.414, SB.reach * z * .707, 0, 0, 7); g.stroke(); g.setLineDash([]);
  if (M.at) { const [px, py] = footAt(x + M.at[0], y + M.at[1]); g.fillStyle = M.why ? 'rgba(224,90,60,.4)' : 'rgba(150,220,130,.3)'; g.strokeStyle = M.why ? '#e0694a' : '#a8e08a'; g.lineWidth = 2; g.beginPath(); g.ellipse(px, py, z * .3, z * .15, 0, 0, 7); g.fill(); g.stroke(); const h = heapOut(b).find(h => h.k === M.k); g.globalAlpha = .75; if (h) drawHeap(g, h.k, h.n, px, py, z, 13); } g.restore(); }
// ---- the heaps as they lie: one of each material, two or more while one is being moved
function heapPiles(b) { const at = heapSpots(b), L = []; for (const h of heapOut(b)) { if (!at[h.k]) continue; const S = heapShare(b, h.k, h.n); for (const s of S.old) if (s.n >= .5) L.push({ h: { k: h.k, n: Math.round(s.n) }, at: [s.u, s.v] }); if (S.now >= .5 || (!S.old.length && !S.held)) L.push({ h: { k: h.k, n: Math.round(S.now) }, at: at[h.k] }); } return L; }
// ---- there and back again (called by stepOrder in people.js)
function stepHaul(b, p, v, seat, goTo, sp, dt) {
  const o = p.ord, k = o.k, M = heapMvOf(b, k), X = b.camp % R.S, Y = (b.camp / R.S) | 0; if (!M) { o.n = 0; endOrder(R, b, p, true); return; }
  const edge = ([u, w], from, n) => { const a = Math.atan2(from[1] - w, from[0] - u) + (hash2(p.id, 5, 71) - .5) * 1.6, r = heapSize(n) + .05; return [X + u + Math.cos(a) * r, Y + w + Math.sin(a) * r]; }, to = heapSpotOf(b, k); // they stop at the side they come from
  const drop = () => { v.carry = null; v.cway = null; };
  if (o.st === 'start') o.st = o.n > 0 ? 'carry' : 'fetch';
  if (o.st === 'fetch') { drop(); const s = M.old[0]; if (!s) { endOrder(R, b, p, true); if (!M.old.length && !heapCrew(b, k).length) heapDone(b, k, M); return; } v.opose = 'walk'; v.st = 'ord'; o.at = [s.u, s.v]; if (goTo(...edge(o.at, to, s.n), sp)) { o.st = 'lift'; o.t = 1.2; } return; }
  if (o.st === 'lift') { v.opose = 'bend'; v.st = 'work'; o.t -= dt; if (o.t <= 0) o.st = heapTake(R, b, p) ? 'carry' : 'fetch'; return; }
  if (o.st === 'carry') { v.carry = k === 'pole' || k === 'log' ? 'build' : 'haul'; v.cway = 'long'; v.cm = k; v.tk = k === 'food' ? 'food:' + (Object.keys(b.food).sort((x, y) => b.food[y] - b.food[x])[0] || 'roots') : k === 'made' ? (madeAll(b)[0] || { k: 'stick' }).k : k; v.opose = 'walk'; v.st = 'oret'; if (goTo(...edge(to, o.at || seatUV(b), heapShare(b, k, heapLies(b, k)).now), sp * .85)) { o.st = 'lay'; o.t = .7; } return; }
  if (o.st === 'lay') { v.opose = 'bend'; v.st = 'work'; o.t -= dt; if (o.t <= 0) { const n = heapPut(R, b, p); drop(); if (n > 0) floatOver(b, k === 'made' ? (madeAll(b)[0] || { k }).k : k, `+${Math.max(1, Math.round(n))}`); o.st = 'fetch'; } } }
const seatUV = () => [.55, .45];
function heapDone(b, k, M) { delete b.heapMv[k]; const w = k === 'food' ? 'Food' : itemName(k); msg(R, M.trips > 1 ? `The heap lies in its new place: ${w}, carried over in ${M.trips} loads.` : `The heap lies in its new place: ${w}.`, 'info'); }
if (window.__game) Object.assign(window.__game, { heapPiles, heapSpots, heapWhyNot, heapGo, heapMove, heapStop, heapCrew, openHeapMenu, heapPick, stepDay: typeof stepDay === 'function' ? stepDay : null, addItem, screenOf, footAt }); // for tests
