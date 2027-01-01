// ------------------------------------------------------------- the mouse, as in a real-time strategy game
// Left click selects a person; with someone selected, a click on a plant, stone or tree sends them to gather it. Empty ground selects nobody. Left drag moves the view, as do the arrow keys and the
// other buttons; Shift + left drag draws a box round several people. Right click asks: a menu with what the selected
// people can do there, what can be done with the place, and what the land holds.
// A finger has one button: a tap selects, a drag moves the view, and holding still opens the menu.
ui.vgrp = []; // ids of the selected people when there are several; one person alone is ui.vsel, with their card open
const isSel = p => p.id === ui.vsel || ui.vgrp.includes(p.id);
function selFolk() { const b = villB(); if (ui.selR !== R) { ui.selR = R; ui.vgrp = []; ui.vsel = null; } return b ? b.people.filter(isSel) : []; } // another game: nobody is selected in it yet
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
  toast((o.kind === 'gather' ? `${n} people go to fetch ${itemName(o.mat).toLowerCase()}.` : `${n} people walk over there.`) + (ui.speed === 0 ? ' Press 1× to let time run again.' : ''));
  folkBar(); refreshPanels(true); }
function areaFolk(L, j, t) { L.forEach(p => setArea(p, j, t)); if (L.length > 1) { toast(`${L.length} people will ${AREA_VERB[j].toLowerCase()} here every day, and get better at it.`); folkBar(); } }
function harvestTell() { if (!selFolk().some(p => p.age >= 12)) return; try { if (localStorage.getItem('anthro.harvest')) return; localStorage.setItem('anthro.harvest', '1'); } catch (e) { return; } toast('Now click a plant, a stone or a tree to have it gathered.'); }
// a left click on empty ground selects nobody; the first one ever says where to find the rest
function groundClick(t, touch) { if (!villB()) return; if (!$('wTile').classList.contains('on')) ui.sel = -1; ui.dirty = true;
  if (selFolk().length) return selectFolk([]); if (t < 0) return;
  try { if (localStorage.getItem('anthro.mouse')) return; localStorage.setItem('anthro.mouse', '1'); } catch (e) { return; }
  toast(touch ? 'Hold your finger on the ground to see what this place holds.' : 'Right-click the ground to see what this place holds. Hold Shift and drag to select several people.'); }

// ---- harvesting: with someone selected, one click on a plant, a stone or a tree sends them to it, and they go on until nothing is
// left. With nobody selected the same click shows what can be taken there, and someone with free hands goes
function overSpot(mx, my, i) { const s = srcOf(R, i); if (!s || !(ui.noFog || fog().explored[i])) return false; const z = cam.z, [cx, cy] = iso(i % R.S + .5, ((i / R.S) | 0) + .5, i), [u, v] = srcShift(i, s.k), [px, py] = tp(cx, cy, z, .5 + u, .5 + v), K = SRC_KINDS[s.k];
  let dy = my - py; if (dy < 0 && (!K.bare || s.k === 'reeds')) dy = Math.min(0, dy + z * .4); return (mx - px) ** 2 / (z * .64) ** 2 + dy * dy / (z * .32) ** 2 < 1; } // near the middle of the spot, or on what stands up from it
function spotActs(i) { const b = R.band, s = srcOf(R, i), K = s && SRC_KINDS[s.k], out = [];
  for (const o of gatherOptions(R, b, i)) { const w = itemName(o.k).toLowerCase(); out.push(o.sample ? { k: 'sample', rank: 2, label: `Bring a sample of ${SAMPLE[o.k] ? SAMPLE[o.k].look : 'something unknown'}`, why: o.why, i, mat: o.k } : { k: 'gather', rank: 0, label: `Gather ${w}`, w, why: o.why, i, mat: o.k }); }
  if (K && K.food && foodSeason(K, seasonOf(R)) > 0 && !(s.planted && R.day - s.planted < 300)) out.push({ k: 'forage', rank: 1, label: 'Forage here, every day', why: areaWhy(null, 'forage', i), i });
  return out.sort((a, c) => !!a.why - !!c.why || a.rank - c.rank); }
function harvestAt(e, loose) { const b = villB(); if (!b || b.trek || !R.srcs || ui.tool !== 'inspect' || ui.place || ui.hMove) return null; const t = tileAt(e); if (t < 0) return null; const [mx, my] = mapXY(e), S = R.S, x = t % S, y = (t / S) | 0;
  for (const [u, v] of [[1, 1], [1, 0], [0, 1], [0, 0]].concat(R.srcs.filter(s => s.k === 'roost' && Math.abs(s.idx % S - x) < 4 && Math.abs(((s.idx / S) | 0) - y) < 4).map(s => [s.idx % S - x, ((s.idx / S) | 0) - y]))) { const i = (y + v) * S + x + u; if (x + u >= S || y + v >= S || !(overSpot(mx, my, i) || loose && i === t && srcOf(R, i) && fog().explored[i])) continue; const acts = spotActs(i); if (acts.length) return { i, name: srcLabel(R, b, srcOf(R, i)), state: srcState(R, srcOf(R, i)), acts }; }
  const T = treeAtScreen(mx, my); if (T) { if (fellCan(T) && !fellNo(T) && (loose || T.st === 3 || Math.abs(mx - footAt(...treeFoot(T.i, T.s))[0]) < Math.max(8, cam.z * .2))) { // the trunk, not the whole crown: in a wood there must be room left to click on nothing
      const nm = treeName(R, T.q); return { i: T.i, tree: T, name: nm[0].toUpperCase() + nm.slice(1), state: treeSays(R, T.q), acts: [{ k: 'fell', label: fellSay(T.i, T.s), i: T.i, s: T.s }] }; } return null; }
  const acts = fog().explored[t] && !srcOf(R, t) ? spotActs(t) : []; return acts.length ? { i: t, name: 'Fallen wood', state: '', acts } : null; } // wood of a felled tree
function freeHand(d) { return R.band.people.filter(p => p.age >= 12 && p.health > .5 && !p.ord).sort((x, y) => (x.mode === 'pin') - (y.mode === 'pin') || aptScore(y, d) - aptScore(x, d))[0]; }
function harvest(L, a) { const b = villB(); if (!b) return; if (a.why) return toast(`${a.label}: ${a.why}`); if (!L.length) { const p = freeHand(a.k === 'fell' ? 'wood' : 'gather'); if (!p) return toast('Nobody has their hands free.'); L = [p]; }
  if (a.k === 'forage') return areaFolk(L, 'forage', a.i); if (a.k === 'sample') return orderFolk(L.slice(0, 1), { kind: 'gather', idx: a.i, mat: a.mat });
  let n = 0, why = '', one = null; for (const p of L) { const w = giveOrder(R, b, p, a.k === 'fell' ? { kind: 'fell', idx: a.i, s: a.s } : { kind: 'gather', idx: a.i, mat: a.mat, keep: true }); if (w) why = w; else { n++; one = one || p; } } if (!n) return toast(why);
  toast((a.k === 'fell' ? n === 1 ? `${nameOf(R, one)} goes to the tree.` : `${n} people go to the tree.` : n === 1 ? `${nameOf(R, one)} gathers ${a.w} until nothing is left.` : `${n} people gather ${a.w} until nothing is left.`) + (ui.speed === 0 ? ' Press 1× to let time run again.' : ''));
  folkBar(); ui._vSig = null; renderVill(true); refreshPanels(true); ui.dirty = true; }
function harvestMenu(H, e) { const m = $('ctx'), h = document.createElement('div'); m.innerHTML = ''; $('srcTip').style.display = 'none'; h.className = 'ctxh'; h.textContent = H.name; m.appendChild(h); if (H.state) { const s = document.createElement('div'); s.className = 'ctxn'; s.textContent = H.state; m.appendChild(s); }
  for (const a of H.acts) { const bt = document.createElement('button'); bt.textContent = a.label; if (a.why) { bt.disabled = true; const s = document.createElement('small'); s.textContent = ` (${a.why})`; bt.appendChild(s); } bt.onclick = () => { ctxClose(); harvest([], a); }; m.appendChild(bt); }
  const r = map.parentElement.getBoundingClientRect(); m.classList.add('on'); m.style.left = Math.max(6, Math.min(e.clientX - r.left, r.width - m.offsetWidth - 6)) + 'px'; m.style.top = Math.max(6, Math.min(e.clientY - r.top + 8, r.height - m.offsetHeight - 6)) + 'px'; const f = m.querySelector('button:not([disabled])'); if (f) f.focus(); }
function harvestClick(H, e) { const L = selFolk(), A = L.filter(p => p.age >= 12); if (A.length) harvest(A, H.acts[0]); else { if (L.length) selectFolk([]); harvestMenu(H, e); } }
// under the pointer: a ring round what a click would take, and what it would do
function harvestHint(e) { const [mx, my] = mapXY(e), q = R && villB() && personAtScreen(mx, my), out = !q && R && villB() && exitAtScreen(mx, my), H = !q && !out && !(aniAtScreen(mx, my) || heapAtScreen(mx, my) || shelterAtScreen(mx, my) || wkAtScreen(mx, my) || tribeAtScreen(mx, my) || wolfAtScreen(mx, my) || caveAtScreen(mx, my) >= 0) ? harvestAt(e) : null, a = H && H.acts[0], key = H ? H.i + '|' + (H.tree ? H.tree.s : '') : '';
  map.style.cursor = q || out || a && !a.why ? 'pointer' : ''; if ((ui.hov ? ui.hov.key : '') !== key) { ui.hov = H && { key, i: H.i, tree: H.tree }; ui.dirty = true; } if (!a) return; if (H.tree) treeTip(e, H.tree); else srcTipAt(e, H.i);
  const el = $('srcTip'), A = selFolk().filter(p => p.age >= 12); if (el.style.display === 'none') return; const s = document.createElement('small'), who = document.createElement('small'); const row = document.createElement('div'); row.className = 'tiprow'; s.className = who.className = 'tipdo'; el.appendChild(row); if (a.why) { s.textContent = a.why; row.appendChild(s); return tipInside(e, el); }
  who.textContent = A.length ? A.length === 1 ? nameOf(R, A[0]) : `${A.length} people` : 'Click'; s.textContent = a.label; row.append(who, s); tipInside(e, el); }
function tipInside(e, el) { const r = map.getBoundingClientRect(), o = $('wVill'), lim = o && o.classList.contains('on') ? Math.min(r.right, o.getBoundingClientRect().left) : r.right; if (e.clientX + 14 + el.offsetWidth > lim) el.style.left = Math.max(4, e.clientX - r.left - el.offsetWidth - 14) + 'px'; } // never under the villager card
function drawHover(g) { const H = ui.hov; if (!H || !R.srcs) return; const z = cam.z; let px, py, k = .62; if (H.tree) { [px, py] = footAt(...treeFoot(H.tree.i, H.tree.s)); k = .22; } else { const s = srcOf(R, H.i), [cx, cy] = iso(H.i % R.S + .5, ((H.i / R.S) | 0) + .5, H.i), [u, v] = s ? srcShift(H.i, s.k) : [0, 0]; [px, py] = tp(cx, cy, z, .5 + u, .5 + v); }
  g.save(); g.strokeStyle = 'rgba(255,228,150,.9)'; g.lineWidth = Math.max(1.5, z / 45); g.setLineDash([z * .1, z * .07]); g.beginPath(); g.ellipse(px, py, z * k, z * k * .5, 0, 0, 7); g.stroke(); g.restore(); }

// ---- the buttons
const boxOn = () => ui.tool === 'inspect' && !ui.place && !ui.hMove && !ui.vPick && villB(); // otherwise a click is awaited, and a left drag moves the view
let lastDown = null, holdT = 0;
map.addEventListener('mousedown', e => { if (e.button === 1) e.preventDefault(); }); // no browser autoscroll
map.addEventListener('pointerdown', e => {
  const touch = e.pointerType !== 'mouse'; clearTimeout(holdT); selBox(null);
  drag = lastDown = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y, moved: false, t0: performance.now(), touch, btn: touch ? 0 : e.button, shift: e.shiftKey, id: e.pointerId };
  drag.box = !touch && e.button === 0 && e.shiftKey && !!boxOn(); map.setPointerCapture(e.pointerId);
  if (touch) { const d = drag, held = () => drag === d && !d.moved && (ui.ctxAt || 0) < d.t0, tick = () => { if (!held()) return; if (performance.now() - d.t0 >= 600) openCtx(e); else requestAnimationFrame(tick); }; holdT = setTimeout(() => { if (held()) openCtx(e); }, 600); requestAnimationFrame(tick); } // on a slow phone a timer waits for a long time while a finger is down, the frames do not; // browsers that send no menu event of their own
});
map.addEventListener('pointermove', e => {
  if (!R) return; const d = drag; if (d && d.touch && (ui.ctxAt || 0) >= d.t0) return; // the menu is open under the finger
  if (d) { const dx = e.clientX - d.x, dy = e.clientY - d.y; if (!d.moved && Math.abs(dx) + Math.abs(dy) > (d.touch ? 12 : 4)) { d.moved = true; clearTimeout(holdT); ctxClose(); }
    if (d.moved && d.box) selBox(d, e); else if (d.moved) { cam.x = d.cx - dx; cam.y = d.cy - dy; ui.dirty = true; if (ui.watch) { ui.watch = false; ui._vSig = null; } } }
  else if (ui.tool !== 'inspect') { const t = spotAt(e); if (t !== ui.hoverTile) { ui.hoverTile = t; ui.dirty = true; } }
  srcTipAt(e, d ? -1 : tileAt(e)); if (!d && !e.target.closest('#ctx')) harvestHint(e);
});
map.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') srcTipAt(e, -1); }); // a finger always leaves: what it tapped stays readable for a while
map.addEventListener('pointercancel', () => { drag = null; clearTimeout(holdT); selBox(null); });
map.addEventListener('pointerup', e => { const d = drag; drag = null; clearTimeout(holdT); selBox(null); if (!R || !d) return;
  if (d.btn === 2) { if (!d.moved) openCtx(e); return; } if (d.btn === 1) return;
  if (d.moved) { if (d.box) boxSelect(d, e); return; }
  if (!ui.place && !ui.wkPlace && ((ui.ctxAt || 0) >= d.t0 || (d.touch && performance.now() - d.t0 > 600))) return; // holding still opened the menu: it is not also a tap
  { const x = !ui.place && !ui.wkPlace && !ui.hMove && exitAtScreen(...mapXY(e)); if (x) return askBeyond(x.side); } // a yellow sign at the edge
  const t = spotAt(e); if (d.touch) { srcTipAt(e, t); clearTimeout(ui.heapT); ui.heapT = setTimeout(() => { $('srcTip').style.display = 'none'; }, 3500); } if (villClick(e, t)) return harvestTell(); if (ui.tool === 'inspect') { const H = harvestAt(e); if (H) harvestClick(H, e); else groundClick(t, d.touch); } else if (t >= 0) clickTile(t); });
// the browser's own menu never opens over the game. On Windows it is asked for after the button is let go, when the game's menu already lies under the pointer, so listening on the map alone is not enough. Text fields keep it, to paste
addEventListener('contextmenu', e => { if (!(e.target.closest && e.target.closest('input, textarea'))) e.preventDefault(); });
map.addEventListener('contextmenu', e => { e.preventDefault(); if (lastDown && !lastDown.touch && lastDown.btn === 2) return; openCtx(e); }); // the right button opens it when let go, so that it can also be held to move the view

// ---- the selection box
function selBox(d, e) { const el = $('selBox'); if (!d) { el.style.display = 'none'; return; } const r = map.getBoundingClientRect(), x = clamp(e.clientX, r.left, r.right), y = clamp(e.clientY, r.top, r.bottom);
  el.style.cssText = `display:block;left:${Math.min(x, d.x) - r.left}px;top:${Math.min(y, d.y) - r.top}px;width:${Math.abs(x - d.x)}px;height:${Math.abs(y - d.y)}px`; }
function boxSelect(d, e) { const b = villB(); if (!b) return; const r = map.getBoundingClientRect(), x0 = Math.min(d.x, e.clientX) - r.left, x1 = Math.max(d.x, e.clientX) - r.left, y0 = Math.min(d.y, e.clientY) - r.top, y1 = Math.max(d.y, e.clientY) - r.top;
  let L = b.people.filter(p => { if (!p.v) return false; const [px, py, s] = screenOf(p); return px > x0 - s && px < x1 + s && py > y0 && py - s * 3 < y1; });
  if (L.some(p => p.age >= 12)) L = L.filter(p => p.age >= 12); // children stay near the camp
  L = [...new Set([...selFolk(), ...L])]; selectFolk(L); }

// ---- the arrow keys (or W A S D, by their place on the keyboard) move the view
const PAN = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] }, panKeys = new Set(); let panT = 0;
const panBusy = () => !R || !$('intro').hidden || document.querySelector('.modal.on, .planet.on') || (document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName));
function panStep(now) { if (!panKeys.size || panBusy()) { panKeys.clear(); panT = 0; return; } const dt = Math.min(50, panT ? now - panT : 16); panT = now; let x = 0, y = 0; for (const k of panKeys) { x += PAN[k][0]; y += PAN[k][1]; }
  if (x || y) { cam.x += Math.sign(x) * dt * .9; cam.y += Math.sign(y) * dt * .9; ui.watch = false; ui.dirty = true; } requestAnimationFrame(panStep); }
addEventListener('keydown', e => { if (!PAN[e.code] || e.ctrlKey || e.metaKey || e.altKey || panBusy()) return; e.preventDefault(); const go = !panKeys.size; panKeys.add(e.code); if (go) requestAnimationFrame(panStep); });
addEventListener('keyup', e => panKeys.delete(e.code)); addEventListener('blur', () => panKeys.clear());
if (window.__game) Object.assign(window.__game, { selFolk, selectFolk, screenOf, tileAt, harvestAt, spotActs, overSpot }); // for tests
