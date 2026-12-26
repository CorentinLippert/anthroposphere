// ------------------------------------------------------------- the mouse, as in a real-time strategy game
// Left button acts: click a person to select them, drag a box round several, then click the ground to send them there
// (or to gather or forage, when something they can use grows on that spot). Right button asks: a menu of what can be done with a
// person or a place, and what the land holds. The view moves with the right or middle button held, or the arrow keys.
// A finger has one button: a tap acts, a drag moves the view, and holding still opens the menu.
ui.vgrp = []; // ids of the selected people when there are several; one person alone is ui.vsel, with their card open
const isSel = p => p.id === ui.vsel || ui.vgrp.includes(p.id);
function selFolk() { const b = villB(); return b ? b.people.filter(isSel) : []; }
function selectFolk(L) { // none, one (their card opens) or several (a bar names them)
  if (L.length === 1) return selectVillager(L[0]);
  selectVillager(null); ui.vgrp = L.map(p => p.id); ui.vPick = null; folkBar(); ui.dirty = true; }
const busyFolk = p => p.ord || (p.mode === 'pin' && p.area); // at something the player asked for
function folkBar() { const b = villB(), el = $('folkBar'), L = ui.vgrp.length ? selFolk() : [], sig = L.map(p => p.id + (busyFolk(p) ? 'o' : '')).join(); if (el.dataset.sig === sig) return; el.dataset.sig = sig; el.classList.toggle('on', L.length > 0); if (!L.length) return;
  el.innerHTML = `<b>${L.length} people selected</b><div class="fbf"></div><div class="fba">${L.some(busyFolk) ? '<button id="fbHome">Call back</button>' : ''}<button id="fbX" aria-label="Close" title="Close">×</button></div>`;
  for (const p of L) { const bt = document.createElement('button'); bt.title = nameOf(R, p); bt.setAttribute('aria-label', nameOf(R, p)); bt.appendChild(faceCanvas(p, 34)); bt.onclick = () => selectVillager(p); el.querySelector('.fbf').appendChild(bt); }
  if ($('fbHome')) $('fbHome').onclick = () => { selFolk().forEach(p => { if (p.ord) callBack(p); else if (busyFolk(p)) pinPerson(R, b, p, null); }); folkBar(); refreshPanels(true); ui.dirty = true; };
  $('fbX').onclick = () => selectFolk([]); }
setInterval(() => { if (R && $('folkBar').dataset.sig) folkBar(); }, 500);
// the same order for everyone selected (one of them says when they arrive, not all)
function orderFolk(L, o) { if (L.length === 1) return orderTo(L[0], o); const b = villB(); if (!b || !L.length) return; let n = 0, why = '';
  for (const p of L) { const w = giveOrder(R, b, p, Object.assign({ mute: n > 0 }, o)); if (w) why = w; else n++; }
  if (!n) return toast(why);
  toast((o.kind === 'gather' ? `${n} people go to fetch ${itemName(o.mat).toLowerCase()}.` : `${n} people walk over there.`) + (ui.speed === 0 ? ' They will go once time runs again (press 1×).' : ''));
  folkBar(); refreshPanels(true); }
function areaFolk(L, j, t) { L.forEach(p => setArea(p, j, t)); if (L.length > 1) { toast(`${L.length} people will ${AREA_VERB[j].toLowerCase()} here every day, and get better at it.`); folkBar(); } }
// a left click on open ground
function groundClick(t, touch) { const b = villB(); if (!b || t < 0) return; const L = selFolk(), A = L.filter(p => p.age >= 12);
  if (!$('wTile').classList.contains('on')) ui.sel = -1; ui.dirty = true;
  if (!A.length) { if (L.length) return selectFolk([]);
    try { if (localStorage.getItem('anthro.mouse')) return; localStorage.setItem('anthro.mouse', '1'); } catch (e) { return; }
    return toast(touch ? 'Hold your finger on the ground to see what this place holds.' : 'Right-click the ground to see what this place holds. Drag with the left button to select people.'); }
  if (t === b.camp) { const B = A.filter(p => p.ord); B.forEach(callBack); if (B.length) toast(B.length === 1 ? `${nameOf(R, B[0])} comes back to camp.` : `${B.length} people come back to camp.`); return folkBar(); }
  const sp = R.srcs && srcOf(R, t); if (sp && SRC_KINDS[sp.k].food && fog().explored[t] && !areaWhy(A[0], 'forage', t)) return areaFolk(A, 'forage', t); // food: they come back for it every day
  const g = gatherOptions(R, b, t).find(o => !o.why && !o.sample);
  orderFolk(A, g ? { kind: 'gather', idx: t, mat: g.k } : { kind: 'go', idx: t }); }

// ---- the buttons
const boxOn = () => ui.tool === 'inspect' && !ui.place && !ui.vPick && villB(); // otherwise a click is awaited, and a left drag moves the view
let lastDown = null, holdT = 0;
map.addEventListener('mousedown', e => { if (e.button === 1) e.preventDefault(); }); // no browser autoscroll
map.addEventListener('pointerdown', e => {
  const touch = e.pointerType !== 'mouse'; clearTimeout(holdT); selBox(null);
  drag = lastDown = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y, moved: false, t0: performance.now(), touch, btn: touch ? 0 : e.button, shift: e.shiftKey, id: e.pointerId };
  drag.box = !touch && e.button === 0 && !!boxOn(); map.setPointerCapture(e.pointerId);
  if (touch) { const d = drag; holdT = setTimeout(() => { if (drag === d && !d.moved && (ui.ctxAt || 0) < d.t0) openCtx(e); }, 600); } // browsers that send no menu event of their own
});
map.addEventListener('pointermove', e => {
  if (!R) return; const d = drag; if (d && d.touch && (ui.ctxAt || 0) >= d.t0) return; // the menu is open under the finger
  if (d) { const dx = e.clientX - d.x, dy = e.clientY - d.y; if (!d.moved && Math.abs(dx) + Math.abs(dy) > (d.touch ? 12 : 4)) { d.moved = true; clearTimeout(holdT); ctxClose(); }
    if (d.moved && d.box) selBox(d, e); else if (d.moved) { cam.x = d.cx - dx; cam.y = d.cy - dy; ui.dirty = true; if (ui.watch) { ui.watch = false; ui._vSig = null; } } }
  else if (ui.tool !== 'inspect') { const t = tileAt(e); if (t !== ui.hoverTile) { ui.hoverTile = t; ui.dirty = true; } }
  srcTipAt(e, d ? -1 : tileAt(e));
});
map.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') srcTipAt(e, -1); }); // a finger always leaves: what it tapped stays readable for a while
map.addEventListener('pointercancel', () => { drag = null; clearTimeout(holdT); selBox(null); });
map.addEventListener('pointerup', e => { const d = drag; drag = null; clearTimeout(holdT); selBox(null); if (!R || !d) return;
  if (d.btn === 2) { if (!d.moved) openCtx(e); return; } if (d.btn === 1) return;
  if (d.moved) { if (d.box) boxSelect(d, e); return; }
  if (!ui.place && ((ui.ctxAt || 0) >= d.t0 || (d.touch && performance.now() - d.t0 > 600))) return; // holding still opened the menu: it is not also a tap
  const t = tileAt(e); if (d.touch) { srcTipAt(e, t); clearTimeout(ui.heapT); ui.heapT = setTimeout(() => { $('srcTip').style.display = 'none'; }, 3500); } if (villClick(e, t)) return; if (t < 0) return; if (ui.tool === 'inspect') groundClick(t, d.touch); else clickTile(t); });
map.addEventListener('contextmenu', e => { e.preventDefault(); if (lastDown && !lastDown.touch && lastDown.btn === 2) return; openCtx(e); }); // the right button opens it when let go, so that it can also be held to move the view

// ---- the selection box
function selBox(d, e) { const el = $('selBox'); if (!d) { el.style.display = 'none'; return; } const r = map.getBoundingClientRect(), x = clamp(e.clientX, r.left, r.right), y = clamp(e.clientY, r.top, r.bottom);
  el.style.cssText = `display:block;left:${Math.min(x, d.x) - r.left}px;top:${Math.min(y, d.y) - r.top}px;width:${Math.abs(x - d.x)}px;height:${Math.abs(y - d.y)}px`; }
function boxSelect(d, e) { const b = villB(); if (!b) return; const r = map.getBoundingClientRect(), x0 = Math.min(d.x, e.clientX) - r.left, x1 = Math.max(d.x, e.clientX) - r.left, y0 = Math.min(d.y, e.clientY) - r.top, y1 = Math.max(d.y, e.clientY) - r.top;
  let L = b.people.filter(p => { if (!p.v) return false; const [px, py, s] = screenOf(p); return px > x0 - s && px < x1 + s && py > y0 && py - s * 3 < y1; });
  if (L.some(p => p.age >= 12)) L = L.filter(p => p.age >= 12); // children stay near the camp
  if (d.shift) L = [...new Set([...selFolk(), ...L])]; selectFolk(L); }

// ---- the arrow keys (or W A S D, by their place on the keyboard) move the view
const PAN = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] }, panKeys = new Set(); let panT = 0;
const panBusy = () => !R || !$('intro').hidden || document.querySelector('.modal.on, .planet.on') || (document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName));
function panStep(now) { if (!panKeys.size || panBusy()) { panKeys.clear(); panT = 0; return; } const dt = Math.min(50, panT ? now - panT : 16); panT = now; let x = 0, y = 0; for (const k of panKeys) { x += PAN[k][0]; y += PAN[k][1]; }
  if (x || y) { cam.x += Math.sign(x) * dt * .9; cam.y += Math.sign(y) * dt * .9; ui.watch = false; ui.dirty = true; } requestAnimationFrame(panStep); }
addEventListener('keydown', e => { if (!PAN[e.code] || e.ctrlKey || e.metaKey || e.altKey || panBusy()) return; e.preventDefault(); const go = !panKeys.size; panKeys.add(e.code); if (go) requestAnimationFrame(panStep); });
addEventListener('keyup', e => panKeys.delete(e.code)); addEventListener('blur', () => panKeys.clear());
if (window.__game) Object.assign(window.__game, { selFolk, selectFolk, screenOf, tileAt }); // for tests
