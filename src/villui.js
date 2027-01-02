// ------------------------------------------------------------- the camp close-up and the villager card
// Scroll in close (or press "Close-up") to see the camp at the scale of its people. Click anyone to open
// their card: face, family, character, aptitudes, skills and life story. Leave them on autopilot, keep them
// on one job, or give an order: with someone selected, right-click the ground (mouse.js).
const CLOSE_Z = 60; // from this zoom on, the map is the camp close-up
ui.vsel = null; ui.vPick = null; ui.watch = false;
function villB() { return R && R.band && !R.band.gone ? R.band : null; }
function selPerson() { const b = villB(); return b && ui.vsel != null ? b.people.find(p => p.id === ui.vsel) || null : null; }
function screenOf(p) { const v = p.v, z = cam.z; return [(v.x - v.y) * z - cam.x, (v.x + v.y) * z * .5 - hAt(v.x, v.y) - cam.y, z * (p.age < 12 ? .095 : .135)]; }
function personAtScreen(mx, my) {
  const b = villB(); if (!b) return null; let best = null, bd = -1e9;
  for (const p of b.people) { if (!p.v) continue; const [px, py, s0] = screenOf(p), s = Math.max(s0, 5);
    if (Math.abs(mx - px) < s * 1.1 && my > py - s * 3.5 && my < py + s * .6) { const d = p.v.x + p.v.y; if (d > bd) { bd = d; best = p; } } }
  return best;
}
function mapXY(e) { const r = map.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
function selectVillager(p) {
  const b = villB(); if (!b) return; ui.selR = R; ui.vgrp = []; if (!p) { ui.vsel = null; ui.watch = false; $('wVill').classList.remove('on'); syncMenu(); folkBar(); ui.dirty = true; return; }
  initVillager(R, b, p); ui.vsel = p.id; ui.vPick = null; ui.vGather = null; ui._vSig = null;
  const w = $('wVill'); if (!w.classList.contains('on')) { const mw = w.parentElement.clientWidth; w.style.left = Math.max(10, mw - 420) + 'px'; w.style.top = '56px'; }
  soloWin('wVill'); w.classList.add('on'); winFront(w); syncMenu(); renderVill(true); folkBar(); ui.dirty = true;
}
// called by the map's click handler first; true means the click was used here
function villClick(e, t) {
  const b = villB(); if (!b) return false; if (ui.wkPlace) { wkPlaceTo(...groundAt(e)); return true; } if (ui.hMove) { heapClick(e); return true; } if (ui.place) { const [x, y] = pcAim(e) || groundAt(e); ui.place.pin = true; placeTo(x, y); return true; } const p = selPerson();
  if (ui.vPick && p) { if (t < 0) return true; const k = ui.vPick; ui.vPick = null;
    if (k === 'go') orderTo(p, { kind: 'go', idx: t });
    if (k === 'gather') { ui.vGather = t; ui._vSig = null; renderVill(true); }
    setLegend(); return true; }
  const [mx, my] = mapXY(e), q = personAtScreen(mx, my);
  if (q) { if (e.shiftKey) { const L = selFolk(); selectFolk(L.includes(q) ? L.filter(o => o !== q) : [...L, q]); } else selectVillager(q); return true; }
  const an = aniAtScreen(mx, my); if (an) { openAnimal(an); return true; } if (wolfAtScreen(mx, my)) { openWolves(); return true; }
  const tr = tribeAtScreen(mx, my); if (tr) { openTribe(tr); return true; }
  const s = shelterAtScreen(mx, my); if (s) { openShelterCard(s); return true; }
  const wk = wkAtScreen(mx, my); if (wk) { openProj(wk.P.id); proj.sel = wk.e.id; proj.tab = 'plan'; proj.at = performance.now(); renderProj(); return true; } // the click that ends this same tap must not press what appears under the finger (projui.js)
  const hp = heapAtScreen(mx, my), cv = hp || ui.tool !== 'inspect' ? -1 : caveAtScreen(mx, my); if (cv >= 0 && !caveTaken(cv)) { openCave(cv); return true; } if (hp && !hp.c) { openHeapMenu(hp, e); return true; } if (hp) { cacheTip(hp); clearTimeout(ui.heapT); ui.heapT = setTimeout(() => { $('srcTip').style.display = 'none'; }, 3500); return true; }
  const pt = pitAtScreen(mx, my); if (pt) { pitTip(pt); clearTimeout(ui.heapT); ui.heapT = setTimeout(() => { $('srcTip').style.display = 'none'; }, 3500); return true; }
  return false;
}
// ---- right-click menu: the few things most often done with whatever is under the pointer. Only what is possible now is listed;
// buildings are in the Build tab, and digging, sowing and putting things down are in the window of the place itself
function ctxClose() { const m = $('ctx'); if (m) m.classList.remove('on'); }
function openCtx(e) { ui.ctxAt = performance.now(); if (!R || !R.band || R.band.gone || ui.place || ui.wkPlace) return; clearTimeout(holdT); if (ui.hMove) return heapPickEnd(); const b = R.band, t = spotAt(e), [mx, my] = mapXY(e), q = personAtScreen(mx, my), hp = !q && heapAtScreen(mx, my), G = selFolk().filter(p => p.age >= 12), p = G.length === 1 ? G[0] : null, items = []; if (hp && !hp.c) return openHeapMenu(hp, e);
  const add = (label, fn, why, tell) => { if (!why || tell) items.push({ label, fn, why }); }, head = h => items.push({ head: h });
  if (q) { const nm = nameOf(R, q); head(nm);
    add(`Watch ${nm}`, () => { selectVillager(q); ui.watch = true; if (cam.z < CLOSE_Z) closeUp(true); });
    if (q.age >= 12) add('Send to rest by the fire', () => { selectVillager(q); orderTo(q, { kind: 'rest', idx: -1 }); }, q.health >= .95 ? 'not hurt or ill' : '');
    if (q.age >= 12 && b.shBuild && !(q.ord && q.ord.kind === 'build')) add('Help to build the shelter', () => { toast(sbAdd(R, b, q) || `${nm} comes to help.`); refreshBuild(true); });
    if (q.age >= 12 && typeof workActive === 'function' && workActive(R, b) && !(q.ord && q.ord.kind === 'work')) add('Help with the great work', () => { wkPick(b, workActive(R, b), q, true); toast(`${nm} goes out to the great work.`); });
    { const k = kilnOpen(b); if (q.age >= 12 && k && !b.trek && !(q.ord && q.ord.kind === 'kiln')) add('Help to build the fire pit', () => { toast(kilnAdd(R, b, k, q) || `${nm} comes to help.`); refreshPanels(true); }); }
    if (q.ord) add('Call back', () => { selectVillager(q); callBack(q); });
    if (p && p !== q && p.age >= 12) { const best = Object.keys(q.xp || {}).sort((x, y) => q.xp[y] - q.xp[x])[0]; if (best && q.xp[best] > 3) add(`${nameOf(R, p)}: learn ${DISC[best].name.toLowerCase()} from ${nm}`, () => orderTo(p, { kind: 'learn', idx: -1, master: q.id, disc: best })); } }
  if (t >= 0 && !q) { const H = harvestAt(e, true);
    if (G.length) { const nm = p && nameOf(R, p); head(p ? nm : `${G.length} people`);
      add(`Go here`, () => orderFolk(G, { kind: 'go', idx: t }));
      const site = b.shBuild && shelterAtScreen(mx, my); if (site && site.uid === b.shBuild.uid) add('Help to build the shelter', () => { let n = 0, w = ''; for (const q of G) { const y = sbAdd(R, b, q); if (y) w = y; else n++; } toast(n ? n === 1 ? `${nameOf(R, G[0])} comes to help.` : `${n} people come to help.` : w); refreshBuild(true); folkBar(); });
      if (H) for (const a of H.acts) if (a.k !== 'forage') add(a.label, () => harvest(G, a), a.why, true);
      for (const j of ['forage', 'gather', 'hunt', 'fish']) add(`${AREA_VERB[j]} around here, every day`, () => areaFolk(G, j, t), areaWhy(G[0], j, t));
      if (p && p.area && p.mode === 'pin') add(`Stop working ${pronoun(p, 'their')} own area`, () => { p.area = null; toast(`${nm} works round camp again.`); ui._vSig = null; renderVill(true); }); }
    else if (H) { head(H.name); for (const a of H.acts) add(a.label, () => harvest([], a), a.why, true); }
    head(t === b.camp ? 'Your camp' : R.type[t] === 2 ? (typeof isFord === 'function' && isFord(R, t) ? 'A shallow ford' : 'The river') : R.cave[t] ? 'A cave' : 'This place');
    add('Look at this place', () => { const T = !srcOf(R, t) && treeAtScreen(mx, my); ui.tree = T ? [T.i, T.s] : null; ui.sel = t; openWin('wTile', true); ui.dirty = true; });
    if (R.flat && R.flat[t]) add(R.cave[t] ? 'Work at the flat stone in the cave' : 'Work at this flat stone', () => openTech(null, 'stone'), dist(R, t, b.camp) <= 3 ? '' : 'too far from camp');
    if (t === b.camp && wfOpen(R, b)) add('Lay stones around the fire', () => toast(wfStones(R, b) || 'Stones lie around the fire now. Sparks stay inside.'), (b.items.pebble || 0) < 6 ? 'needs 6 river stones' : '');
    if (R.cave[t] && !caveTaken(t)) add('Look inside the cave', () => openCave(t));
    if (R.type[t] === 0 && t !== b.camp) add(R.cave[t] ? 'Move into this cave' : 'Move camp here', () => askMove(t));
    { const x = t % R.S, y = (t / R.S) | 0, d = [y, R.S - 1 - x, R.S - 1 - y, x], s = d.indexOf(Math.min(...d)); if (d[s] < 4 && !b.trek) { const E = landExit(R, planet, s, t); if (!E.why) add('Walk on into the next land', () => askBeyond(s, t)); } }
    { const L = sowList(t), q = sowWho(); if (L.length) { head(q ? `${nameOf(R, q)} can plant here` : 'Plant here'); for (const C of L) add(C.w[0].toUpperCase() + C.w.slice(1), () => sowOrder(t, C.k), C.why, true); } if (fmMay(R, b, t) && fmHouse(b).open) { const P = fmPlotAt(R, t); add(P ? 'Look at this plot' : 'Plan the plots', () => fmOpenWin(P && P.id)); } } // sowui.js
    if (R.type[t] === 2 && !(typeof isFord === 'function' && isFord(R, t)) && !(R.cross && R.cross[t])) add('Build a crossing here', () => { const m = planCrossing(R, b, t); toast(m || 'Your gatherers will build a crossing here.'); }, crossingNeeds(R, b) ? '' : 'needs 2 logs, or 6 poles and lashing', true); // the river is in the way: say what it takes
    trMenu(b, t, add);
    if (R.burn[t]) add('Carry fire home from here', () => { ui.sel = t; openWin('wTile', true); refreshTile(); const x = $('aTake'); if (x) x.click(); });
  }
  if (!items.length) return;
  const m = $('ctx'); m.innerHTML = ''; for (const it of items) { if (it.head) { const h = document.createElement('div'); h.className = 'ctxh'; h.textContent = it.head; m.appendChild(h); continue; }
    const bt = document.createElement('button'); bt.textContent = it.label; if (it.why) { bt.disabled = true; const sm = document.createElement('small'); sm.textContent = ' (' + it.why + ')'; bt.appendChild(sm); } bt.onclick = () => { ctxClose(); it.fn(); }; m.appendChild(bt); }
  const wr = map.parentElement.getBoundingClientRect(); m.classList.add('on'); const mw = m.offsetWidth, mh = m.offsetHeight;
  m.style.left = Math.min(e.clientX - wr.left, wr.width - mw - 6) + 'px'; m.style.top = Math.min(e.clientY - wr.top, wr.height - mh - 6) + 'px'; m.focus && m.querySelector('button:not([disabled])') && m.querySelector('button:not([disabled])').focus();  }
addEventListener('pointerdown', e => { if (!e.target.closest || !e.target.closest('#ctx')) ctxClose(); }, true);
addEventListener('keydown', e => { if (e.key === 'Escape') ctxClose(); });
function orderTo(p, o) { const b = villB(); if (!b) return; const why = giveOrder(R, b, p, o); if (why) return toast(why);
  const nm = nameOf(R, p), stub = (p.traits || []).includes('stubborn') ? ` ${nm} grumbles a little first.` : '';
  toast((o.kind === 'go' ? `${nm} walks over there.` : o.kind === 'gather' ? `${nm} goes to fetch ${itemName(o.mat).toLowerCase()}.` : o.kind === 'scout' ? `${nm} sets off to scout the land.` : o.kind === 'fell' ? `${nm} goes to the tree.` : o.kind === 'plant' ? `${nm} goes to plant ${sowWord(o.k)}.` : o.kind === 'learn' ? `${nm} will work beside ${nameOf(R, b.people.find(q => q.id === o.master))} for three days.` : `${nm} rests by the fire.`) + stub);
  if (ui.speed === 0) toast(`${nm} will go once time runs again (press 1×).`);
  ui._vSig = null; renderVill(true); renderStrip(); refreshPanels(true); }
function callBack(p) { const b = villB(), o = p.ord; if (!o) return; if (o.kind === 'fell' && o.load) { o.last = true; } else if ((o.kind === 'go' || o.kind === 'gather') && (o.st !== 'home' || !o.last)) { o.st = 'home'; o.last = true; } else if (o.kind === 'scout' && o.path) o.st = o.path.length; else if (o.kind === 'build') sbDrop(R, b, p); else if (o.kind === 'kiln') kilnDrop(R, b, p); else if (o.kind === 'work') { const P = wkById(b, o.work); if (P) wkPick(b, P, p, false); else endOrder(R, b, p); } else if (o.kind === 'visit') envoyCall(b, o.trip); else { const k = o.kind === 'haul' && o.k; endOrder(R, b, p); if (k && !heapCrew(b, k).length) heapStop(R, b, k); } ui._vSig = null; renderVill(true); }
// the camera follows the watched person
function villFollow() { if (!ui.watch) return; const p = selPerson(); if (!p || !p.v) { ui.watch = false; return; }
  const r = map.getBoundingClientRect(), [px, py] = screenOf(p), cw = $('wVill').classList.contains('on') ? Math.min(400, r.width * .35) : 0, dx = px - (r.width - cw) / 2, dy = py - cam.z * .25 - r.height / 2;
  if (Math.abs(dx) + Math.abs(dy) > 1) { cam.x += dx * .12; cam.y += dy * .12; } }
function closeUp(on) { const b = villB(); if (!b) return; const r = map.getBoundingClientRect(), p = selPerson();
  const nz = on ? 120 : 40, f = nz / cam.z; cam.x = (cam.x + r.width / 2) * f - r.width / 2; cam.y = (cam.y + r.height / 2) * f - r.height / 2; cam.z = nz;
  if (p && p.v) { const [px, py] = screenOf(p); cam.x += px - r.width / 2; cam.y += py - r.height / 2; } else centerOn(b.camp);
  ui.zoomT = performance.now(); ui.dirty = true; renderStrip(); }
// drawn over the map: the selected person's name, where their order takes them
function drawVillOverlay(g) { const L = selFolk(); for (const p of L) drawSelOf(g, p, L.length === 1); drawHover(g); }
function drawSelOf(g, p, one) {
  const b = villB(); if (!p || !p.v || !b) return;
  const [px, py, s] = screenOf(p), o = p.ord, z = cam.z;
  if (o && (o.kind === 'go' || o.kind === 'gather' || o.kind === 'fell' || o.kind === 'plant') && o.st !== 'home') { const [tx, ty] = o.kind === 'fell' ? footAt(...treeFoot(o.idx, o.s)) : iso(o.idx % R.S + .5, ((o.idx / R.S) | 0) + .5, o.idx);
    g.setLineDash([6, 6]); g.strokeStyle = 'rgba(243,217,164,.8)'; g.lineWidth = 2; g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo((px + tx) / 2, Math.min(py, ty) - z * .6, tx, ty); g.stroke(); g.setLineDash([]); outline(o.idx, '#f3d9a4'); }
  if (o && o.kind === 'learn') { const m = b.people.find(q => q.id === o.master); if (m && m.v) { const [mx, my] = screenOf(m); g.setLineDash([3, 5]); g.strokeStyle = 'rgba(243,217,164,.7)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(px, py - s * 2); g.lineTo(mx, my - s * 2); g.stroke(); g.setLineDash([]); } }
  if (!one) return; const nm = nameOf(R, p) + (ui.watch ? ' (watching)' : ''); g.font = `600 ${clamp(z / 7, 11, 15)}px Rubik, sans-serif`; const w = g.measureText(nm).width + 12, ly = py - s * 3.6 - 10;
  g.fillStyle = 'rgba(14,21,18,.88)'; g.strokeStyle = '#f3d9a4'; g.lineWidth = 1; g.beginPath(); g.roundRect(px - w / 2, ly - 10, w, 20, 5); g.fill(); g.stroke(); g.fillStyle = '#f3d9a4'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(nm, px, ly); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
}
// ---- the face, drawn from what we know of them
function drawFace(cv, p) {
  const b = villB(); if (!b) return; const n = cv.width, g = cv.getContext('2d'), k = b.people.indexOf(p), L = personLook(b, p, Math.max(0, k)), h = q => hash2(p.id, 400 + q, folkSeed(R));
  const old = p.age >= 50, grey = p.age >= 55 ? '#bdb5a8' : p.age >= 45 ? shadeRGB(hexRGB(L.hair), 1.6) : L.hair, child = p.age < 12, man = p.sex === 'm';
  g.setTransform(n / 100, 0, 0, n / 100, 0, 0); g.clearRect(0, 0, 100, 100);
  g.fillStyle = '#3a2d21'; g.beginPath(); g.arc(50, 50, 50, 0, 7); g.fill(); g.fillStyle = '#57452f'; g.beginPath(); g.arc(50, 50, 46, 0, 7); g.fill();
  g.save(); g.beginPath(); g.arc(50, 50, 46, 0, 7); g.clip();
  const cloth = { sewn: '#a9713f', cloak: '#b88c5c', mat: '#b8a26a', raw: '#6e4a30', grass: '#a8904e', loin: L.skin }[L.wear] || L.skin;
  g.fillStyle = cloth; g.beginPath(); g.moveTo(12, 100); g.bezierCurveTo(16, 76, 32, 70, 50, 70); g.bezierCurveTo(68, 70, 84, 76, 88, 100); g.fill();
  if (L.wear === 'loin' || L.wear === 'grass') { g.fillStyle = shadeRGB(hexRGB(L.skin), .9); g.beginPath(); g.moveTo(16, 100); g.bezierCurveTo(20, 80, 34, 72, 50, 72); g.bezierCurveTo(66, 72, 80, 80, 84, 100); g.fill(); }
  if (L.bone) { g.fillStyle = '#efe6cf'; for (let q = -3; q <= 3; q++) { g.beginPath(); g.arc(50 + q * 5, 80 + Math.abs(q) * -1.2, 1.8, 0, 7); g.fill(); } }
  const sc = child ? .82 : 1, cy = child ? 50 : 44; g.translate(50, cy); g.scale(sc, sc); g.translate(-50, -44);
  g.fillStyle = L.skin; g.fillRect(42, 58, 16, 16);
  if (L.long && !L.tied) { g.fillStyle = grey; g.beginPath(); g.moveTo(30, 42); g.bezierCurveTo(26, 22, 40, 15, 50, 15); g.bezierCurveTo(62, 15, 76, 22, 70, 44); g.lineTo(73, 68); g.lineTo(27, 68); g.closePath(); g.fill(); }
  g.fillStyle = L.skin; g.beginPath(); g.ellipse(50, 44, 18 + h(1) * 3, 22 + h(2) * 2, 0, 0, 7); g.fill();
  g.fillStyle = grey; g.beginPath(); g.moveTo(31, 42); g.bezierCurveTo(28, 21, 40, 16, 50, 16); g.bezierCurveTo(62, 16, 72, 21, 69, 42); g.bezierCurveTo(66, 31, 60, 27, 50, 27); g.bezierCurveTo(40, 27, 34, 31, 31, 42); g.fill();
  if (L.tied) { g.beginPath(); g.arc(50, 13, 7, 0, 7); g.fill(); g.strokeStyle = '#d9c38a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(44, 17); g.lineTo(56, 17); g.stroke(); }
  g.strokeStyle = '#2a1c12'; g.lineWidth = 2.2; g.lineCap = 'round'; const by = 39 + h(3) * 2; g.beginPath(); g.moveTo(38, by + 1); g.lineTo(45, by); g.moveTo(55, by); g.lineTo(62, by + 1); g.stroke();
  g.fillStyle = '#1e140c'; g.beginPath(); g.arc(42, 45, 2.1, 0, 7); g.arc(58, 45, 2.1, 0, 7); g.fill();
  g.strokeStyle = '#5c3b26'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(50, 46); g.lineTo(47.5 - h(4) * 2, 55); g.lineTo(52, 55); g.stroke();
  g.strokeStyle = '#5c3324'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(44, 60); g.quadraticCurveTo(50, 62 + (p.health < .5 ? -3 : 2), 56, 60); g.stroke();
  if (old) { g.strokeStyle = 'rgba(70,45,30,.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(36, 50); g.quadraticCurveTo(38, 53, 37, 56); g.moveTo(64, 50); g.quadraticCurveTo(62, 53, 63, 56); g.moveTo(41, 33); g.lineTo(59, 33); g.stroke(); }
  if (man && p.age >= 17 && h(5) < .75) { g.fillStyle = grey; g.beginPath(); g.moveTo(33, 50); g.bezierCurveTo(34, 64 + h(6) * 8, 42, 72, 50, 72 + h(6) * 4); g.bezierCurveTo(58, 72, 66, 64 + h(6) * 8, 67, 50); g.bezierCurveTo(62, 58, 58, 61, 50, 61); g.bezierCurveTo(42, 61, 38, 58, 33, 50); g.fill(); g.strokeStyle = '#5c3324'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(45, 61); g.lineTo(55, 61); g.stroke(); }
  if (L.ochre) { g.strokeStyle = '#b5462a'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(35, 50); g.lineTo(43, 52); g.moveTo(35, 54); g.lineTo(42, 56); g.moveTo(65, 50); g.lineTo(57, 52); g.moveTo(65, 54); g.lineTo(58, 56); g.stroke(); }
  if (p.health < .5) { g.fillStyle = 'rgba(120,140,110,.25)'; g.beginPath(); g.ellipse(50, 44, 19, 23, 0, 0, 7); g.fill(); }
  g.restore();
}
function faceCanvas(p, n) { const cv = document.createElement('canvas'), d = Math.min(2, devicePixelRatio || 1); cv.width = cv.height = Math.round(n * d); cv.style.width = cv.style.height = n + 'px'; drawFace(cv, p); return cv; }
// ---- what they are doing, in words
function doingText(b, p) {
  const v = p.v || {}, o = p.ord, nm = s => s;
  if (v.mt) return v.mt.home != null ? 'Hurrying back to camp' : 'Face to face with wolves';
  if (v.nl) return nlText(b, p);
  if (o) { if (v.wait > 0) return 'Grumbling about the order'; const T = itemName && o.mat ? itemName(o.mat).toLowerCase() : '';
    if (o.kind === 'go') return o.st === 'stay' ? 'Waiting where you sent ' + pronoun(p, 'them') + ', looking around' : o.st === 'home' ? 'Walking back to camp' : 'Walking where you sent ' + pronoun(p, 'them');
    if (o.kind === 'gather') return o.st === 'work' ? `Gathering ${T}` : o.st === 'home' ? `Bringing ${T} back to camp` : `Walking out to fetch ${T}`;
    if (o.kind === 'scout') return typeof o.st === 'number' && o.path && o.st < o.path.length ? 'Scouting unknown land' : 'Coming back from scouting';
    if (o.kind === 'learn') { const m = b.people.find(q => q.id === o.master); return `Learning ${DISC[o.disc].name.toLowerCase()} beside ${m ? nameOf(R, m) : 'a master'}`; }
    if (o.kind === 'visit') return envoyDoing(b, p);
    if (o.kind === 'haul') { const w = o.k === 'food' ? 'food' : itemName(o.k).toLowerCase(); return o.n > 0 ? `Carrying ${w} to its new place` : `Fetching ${w} from the old heap`; }
    if (o.kind === 'rest') return 'Resting by the fire to heal';
    if (o.kind === 'work') return workDoing(b, p, v);
    if (o.kind === 'kiln') return v.st === 'work' ? 'Building the fire pit' : 'Walking to the fire pit';
    if (o.kind === 'build') { const B = b.shBuild, s = B && sbById(b, B.uid), t = s && B.hand[p.id] && s.todo[B.hand[p.id].i]; const g = B && B.get && B.get[p.id], T = g && g.k ? itemName(g.k).toLowerCase() : v.carry === 'gather' && p.fetch ? itemName(p.fetch).toLowerCase() : ''; if (v.carry === 'gather' && T) return `Bringing ${T} back to camp`; if (g) return g.job === 'hunt' ? 'Out hunting: the building needs hides or sinew' : g.job ? 'Looking for food until there is material to build with' : v.st === 'work' ? `Gathering ${T}` : `Walking out to fetch ${T}`; return !t && B && B.wait === 'stuff' ? 'Waiting by the fire: the material cannot be had now' : !t ? 'Waiting at the shelter for the next piece' : v.bback ? 'Carrying it back to the heaps' : v.bs === 'pile' ? 'Fetching material from the pile' : v.carry ? 'Carrying it to the shelter' : { level: 'Digging the floor flat', cov: 'Laying covers on the shelter', patch: 'Mending an open side', fit: 'Setting things up inside', strip: 'Taking the covers off', pull: 'Taking the frame apart', unfit: 'Taking the fire pit apart', raise: 'Raising a fallen pole', part: t.p && t.p.k === 'tie' ? 'Lashing the tops together' : 'Raising a pole' }[t.t]; } }
  if (p.role === 'child') return 'Playing near the camp';
  const st = v.st, job = { forage: ['foraging for food', 'Walking out to forage', 'Bringing food home'], hunt: ['hunting', 'Following the herd', 'Bringing back the kill'], fish: ['fishing in the shallows', 'Walking to the water', 'Bringing fish home'], gather: [p.fetch ? 'gathering ' + itemName(p.fetch).toLowerCase() : 'gathering', 'Walking out to gather', 'Carrying things back to camp'], craft: ['making things by the fire', 'Going to the work place', 'Back at camp'], fire: [b.fire.lit ? 'tending the fire' : 'trying to make fire', 'Going to the hearth', 'Back at the hearth'] }[p.role];
  if (!job) return st === 'stroll' ? 'Strolling about the camp' : 'Resting at camp, with no job';
  if (st === 'go') return job[1]; if (st === 'back') return job[2]; if (st === 'work') return job[0][0].toUpperCase() + job[0].slice(1);
  return 'Resting at camp between trips';
}
function carryText(b, p) { const v = p.v || {}; if (!v.carry) return p.role === 'child' ? 'pebbles and sticks' : 'nothing';
  const way = carryWay(b, p), what = v.carry === 'hunt' ? 'meat' : v.carry === 'fish' ? 'fish' : v.carry === 'gather' && p.fetch ? itemName(p.fetch).toLowerCase() : 'food';
  return way === 'hands' ? `${what}, in ${pronoun(p, 'their')} arms` : way === 'bundle' ? `${what}, tied in a bundle` : way === 'sack' ? `${what}, in a bag on the back` : `${what}, in a ${way}`; }
// ---- the card
// ---- work areas (Banished-style): the player gives one person a job and a stretch of land of their own
const AREA_VERB = { forage: 'Forage', gather: 'Gather materials', hunt: 'Hunt', fish: 'Fish' }, AREA_R = 4;
function areaWhy(p, j, t) { if (R.type[t] === 1) return 'the sea'; if (typeof reachable === 'function' && !reachable(R, t)) return 'a river is in the way';
  if (dist(R, t, R.band.camp) > 22) return 'more than a day out and back'; if (j === 'fish' && !(typeof waterNear === 'function' && waterNear(R, t, 2) >= 0)) return 'no water here'; return ''; }
function setArea(p, j, t) { const b = R.band; pinPerson(R, b, p, j); p.area = { c: t, r: AREA_R, job: j }; if (typeof reveal === 'function') reveal(R, b, t, AREA_R + 1);
  toast(`${nameOf(R, p)} will ${AREA_VERB[j].toLowerCase()} here every day, and get better at it.`); ui._vSig = null; renderVill(true); refreshPanels(true); ui.dirty = true; }
// the areas drawn on the ground: dashed for everyone, bright for the person whose card is open
const gpt = (x, y) => [(x - y) * cam.z - cam.x, (x + y) * cam.z * .5 - hAt(Math.min(x, R.S - .01), Math.min(y, R.S - .01)) - cam.y]; // any point on the ground
function drawWorkAreas(g, t) { const b = R.band; if (!b) return; const z = cam.z, done = new Set();
  for (const p of b.people) { const A = p.mode === 'pin' && p.area; if (!A) continue; const sel = isSel(p); if (!sel && z > 70) continue; const same = A.c + '|' + (A.job || p.pin) + sel; if (done.has(same)) continue; done.add(same); const more = b.people.filter(q => q !== p && q.mode === 'pin' && q.area && q.area.c === A.c && (q.area.job || q.pin) === (A.job || p.pin) && isSel(q) === sel).length; // shared ground is drawn once
    const cx = A.c % R.S + .5, cy = ((A.c / R.S) | 0) + .5, pts = []; for (let k = 0; k <= 36; k++) { const a = k / 36 * 6.283, x = clamp(cx + Math.cos(a) * A.r, 0, R.S), y = clamp(cy + Math.sin(a) * A.r, 0, R.S); pts.push(gpt(x, y)); }
    g.save(); g.setLineDash(sel ? [z * .25, z * .15] : [z * .12, z * .18]); g.lineWidth = sel ? Math.max(2.5, z / 18) : Math.max(1.5, z / 30);
    g.strokeStyle = sel ? 'rgba(255,228,170,1)' : 'rgba(243,217,164,.7)'; g.fillStyle = sel ? 'rgba(255,228,170,.14)' : 'rgba(243,217,164,.06)';
    g.beginPath(); pts.forEach(([x, y], k) => k ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); g.stroke(); g.setLineDash([]);
    if (sel || z < 40) { const [lx, ly] = gpt(cx, Math.max(0, cy - A.r)); g.font = `600 ${Math.max(11, Math.min(15, z / 3.5))}px sans-serif`; g.textAlign = 'center'; const txt = `${nameOf(R, p)}${more ? ' +' + more : ''}: ${JOB_NAME[A.job || p.pin].toLowerCase()}`;
      g.fillStyle = 'rgba(20,24,18,.7)'; const w = g.measureText(txt).width + 10; g.fillRect(lx - w / 2, ly - 16, w, 18); g.fillStyle = '#f3d9a4'; g.fillText(txt, lx, ly - 3); }
    g.restore(); } }
const MODE_HELP = { auto: '{n} follows {their} own will: {they} takes the open job {they} suits best and works round camp. Right-click the map with this card open to give {them} a work area of {their} own.', pin: 'Kept on one job, day after day, so {they} learns it faster. Hunger, cold and danger still send {them} home. Right-click the map to give {them} a work area.', order: 'Following your order. When it is done, {they} goes back to {their} job.' };
function bar(v, col) { return `<span class="vbar"><i style="width:${Math.round(clamp(v, 0, 1) * 100)}%;background:${col}"></i></span>`; }
function needCol(v) { return v > .7 ? 'var(--good)' : v > .4 ? 'var(--fire)' : 'var(--bad)'; }
function renderVill(force) {
  const w = $('wVill'); if (!w.classList.contains('on')) return; const b = villB(), p = selPerson();
  if (!b || !p) { selectVillager(null); return; }
  initVillager(R, b, p); const nm = nameOf(R, p), pr = k => pronoun(p, k);
  const disc = Object.keys(DISC).map(d => ({ d, x: (p.xp || {})[d] || 0 })).filter(e => e.x > .5).sort((a, c) => c.x - a.x).slice(0, 5);
  const tech = Object.entries(p.skills || {}).filter(([, v]) => v >= .15).map(([k]) => k === 'fire' ? 'make fire' : techName0(k).toLowerCase());
  const masters = b.people.filter(q => q !== p && q.age >= 12 && q.xp).map(q => { const best = Object.keys(q.xp).sort((x, y) => q.xp[y] - q.xp[x])[0]; return best && q.xp[best] > 3 ? { q, d: best } : null; }).filter(Boolean).sort((a, c) => (c.q.xp[c.d]) - (a.q.xp[a.d]));
  const sig = [p.id, p.mode, p.pin, p.ord && p.ord.kind + p.ord.st, (p.life || []).length, (p.life || [])[0] && p.life[0].day, disc.map(e => e.d + Math.round(e.x)).join(), tech.join(), ui.vPick, ui.vGather, ui.watch, p.wish && p.wish.day, Math.round(p.age), b.people.length, masters.length, homeLine(b, p)].join('|');
  if (!force && sig === ui._vSig) { updVill(b, p); return; } ui._vSig = sig;
  const jobs = JOB_ORDER.map(j => `<option value="${j}" ${p.pin === j ? 'selected' : ''}>${JOB_NAME[j]}</option>`).join('');
  const kid = p.age < 12, m = p.mode || 'auto';
  let gatherBox = '';
  if (ui.vGather != null) { const opts = gatherOptions(R, b, ui.vGather);
    gatherBox = `<div class="vgath"><b>What should ${nm} bring back from there?</b>${opts.length ? opts.map(o => `<button data-gm="${o.k}" ${o.why ? 'disabled' : ''} title="${o.why || ''}">${o.sample ? 'Bring a sample of ' + (SAMPLE[o.k] ? SAMPLE[o.k].look : 'something unknown') : itemName(o.k)}${o.why ? ` <small>(${o.why})</small>` : ''}</button>`).join('') : '<p class="note">Nothing there can be carried home by hand.</p>'}<button data-gm="">Cancel</button></div>`; }
  $('pVill').innerHTML = `
  <div class="vtop"><span id="vFace"></span><div><div class="vname">${nm}</div><div class="vwho">${Math.floor(p.age)} years · ${p.sex === 'f' ? 'woman' : 'man'}${kid ? ' (child)' : ''} · ${p.role === 'order' ? 'on an order' : p.role === 'child' ? 'too young to work' : p.role === 'idle' ? 'no job' : JOB_NAME[p.role] || ''}</div><div class="vwho">${familyLine(R, b, p) || ''}</div><div class="vwho">${homeLine(b, p)}</div>
  <div class="vtraits">${(p.traits || []).map(t => `<span title="${TRAITS[t].fx}">${TRAITS[t].name}</span>`).join('')}</div></div></div>
  ${kid ? '<p class="note">Children play near camp and learn by watching. Send them to learn beside a master.</p>' : `<div class="vmodes" role="group" aria-label="How ${nm} works"><button data-vm="auto" class="${m === 'auto' ? 'on' : ''}">Own will</button><button data-vm="pin" class="${m === 'pin' ? 'on' : ''}">Assigned</button><button data-vm="order" class="${m === 'order' ? 'on' : ''}" ${m === 'order' ? '' : 'disabled'}>Ordered</button></div>
  ${m === 'pin' ? `<label class="vrow">Job <select id="vJob">${jobs}</select></label>${p.area ? `<p class="note">Works ${pr('their')} own area, ${Math.round(dist(R, p.area.c, b.camp) * 100)} m ${typeof dirName === 'function' && p.area.c !== b.camp ? dirName(R, b.camp, p.area.c) + ' ' : ''}of camp. <a href="#" id="vArea">Stop</a></p>` : ''}` : ''}
  <p class="note">${(p.ord && p.ord.kind === 'work' ? '{n} works on something that will outlive {them}. Call {them} back at any time.' : p.ord && p.ord.kind === 'build' ? b.shBuild && (sbById(b, b.shBuild.uid) || {}).strip ? '{n} helps to take the building down, and then goes back to {their} own work.' : '{n} helps to build the shelter. When it stands, {they} goes back to {their} own work.' : p.ord && p.ord.kind === 'kiln' ? '{n} helps to build the fire pit. When it is done, {they} goes back to {their} own work.' : p.ord && p.ord.kind === 'haul' ? '{n} moves a heap. When it lies in its new place, {they} goes back to {their} own work.' : MODE_HELP[m]).replace('{n}', nm).replace(/\{they\}/g, pr('they')).replace(/\{them\}/g, pr('them')).replace(/\{their\}/g, pr('their'))}</p>`}
  <div class="vnow"><small>DOING NOW</small><div id="vDo"></div><div class="note" id="vCarry"></div></div>
  ${p.wish ? `<div class="vwish"><span><b>${nm}</b> ${wishText(R, b, p)}.</span><button data-vo="grant">Grant it</button></div>` : ''}
  <div class="vneeds" id="vNeeds"></div>
  <h3>Born with</h3><div class="vapt">${APT.map(a => `<span>${APT_NAME[a]}</span><b>${'●'.repeat(p.apt[a])}<i>${'○'.repeat(5 - p.apt[a])}</i></b>`).join('')}</div>
  <h3>Learned</h3>${disc.length ? disc.map(e => { const L = enl(p, e.d) ? MASTERY[enlLevel(p, e.d)] : e.x >= WISE_XP * .5 ? 'skilled' : 'learning'; return `<div class="vsk"><span>${DISC[e.d].name}</span>${bar(e.x / WISE_XP, enl(p, e.d) ? 'var(--fire)' : '#c99a4e')}<b>${L}</b></div>`; }).join('') : '<p class="note">Nothing yet: experience comes from work.</p>'}
  ${tech.length ? `<p class="note">Knows how to ${tech.slice(0, 8).join(', ')}.</p>` : ''}
  ${(p.life || []).length ? `<h3>Remembers</h3><ul class="vlife">${p.life.slice(0, 5).map(l => `<li>${l.text}</li>`).join('')}</ul>` : ''}
  <h3>Orders</h3>
  ${ui.vPick ? `<p class="vpick">Click a spot on the map${ui.vPick === 'gather' ? ' to gather from' : ''}. <button data-vo="cancelpick">Cancel</button></p>` : ''}
  ${gatherBox}
  <div class="vords">
   ${kid ? '' : `<button data-vo="go">Go there</button><button data-vo="gather">Gather there</button><button data-vo="scout">Scout the land</button>`}
   <button data-vo="rest" ${p.health >= .95 ? 'disabled title="Not hurt or ill"' : ''}>Rest and heal</button>
   ${p.ord ? `<button data-vo="back">Call back</button>` : ''}
   <button data-vo="watch" class="${ui.watch ? 'on' : ''}">${ui.watch ? 'Stop watching' : 'Watch'}</button>
  </div>
  ${masters.length ? `<label class="vrow">Learn from <select id="vMaster">${masters.slice(0, 12).map(e => `<option value="${e.q.id}:${e.d}">${nameOf(R, e.q)}: ${DISC[e.d].name.toLowerCase()}${enl(e.q, e.d) ? ' (' + MASTERY[enlLevel(e.q, e.d)] + ')' : ''}</option>`).join('')}</select><button data-vo="learn">Go</button></label>` : ''}
  <p class="note">Right-click the ground or a person for more.</p>`;
  $('vFace').appendChild(faceCanvas(p, 84));
  updVill(b, p);
  $('pVill').querySelectorAll('[data-vm]').forEach(x => x.onclick = () => { if (x.dataset.vm === 'auto') pinPerson(R, b, p, null); else if (x.dataset.vm === 'pin') pinPerson(R, b, p, p.role in b.jobs ? p.role : (p.pin || 'forage')); ui._vSig = null; renderVill(true); refreshPanels(true); });
  if ($('vArea')) $('vArea').onclick = e => { e.preventDefault(); p.area = null; ui._vSig = null; renderVill(true); ui.dirty = true; };
  if ($('vJob')) $('vJob').onchange = e => { pinPerson(R, b, p, e.target.value); ui._vSig = null; renderVill(true); refreshPanels(true); };
  $('pVill').querySelectorAll('[data-gm]').forEach(x => x.onclick = () => { const k = x.dataset.gm, t = ui.vGather; ui.vGather = null; if (k) orderTo(p, { kind: 'gather', idx: t, mat: k }); else { ui._vSig = null; renderVill(true); } });
  $('pVill').querySelectorAll('[data-vo]').forEach(x => x.onclick = () => { const k = x.dataset.vo;
    if (k === 'go' || k === 'gather') { ui.vPick = k; ui.vGather = null; $('legend').textContent = `Click where ${nm} should ${k === 'go' ? 'go' : 'gather'}.`; renderVill(true); }
    if (k === 'cancelpick') { ui.vPick = null; setLegend(); renderVill(true); }
    if (k === 'scout') orderTo(p, { kind: 'scout', idx: -1 });
    if (k === 'rest') orderTo(p, { kind: 'rest', idx: -1 });
    if (k === 'back') callBack(p);
    if (k === 'watch') { ui.watch = !ui.watch; if (ui.watch && cam.z < CLOSE_Z) closeUp(true); renderVill(true); }
    if (k === 'grant' && p.wish) { const w = p.wish; if (w.kind === 'job') { pinPerson(R, b, p, w.job); toast(`${nm} is happy to be a ${JOB_NAME[w.job].toLowerCase()} now.`); ui._vSig = null; renderVill(true); refreshPanels(true); } else if (w.kind === 'learn') orderTo(p, { kind: 'learn', idx: -1, master: w.master, disc: w.disc }); else orderTo(p, { kind: w.kind, idx: -1 }); }
    if (k === 'learn') { const [id, d] = $('vMaster').value.split(':'); orderTo(p, { kind: 'learn', idx: -1, master: +id, disc: d }); } });
}
function updVill(b, p) {
  const el = $('vDo'); if (!el) return; el.textContent = doingText(b, p); $('vCarry').textContent = 'In ' + pronoun(p, 'their') + ' hands: ' + carryText(b, p);
  const mood = p.mood == null ? clamp(((b.needs || {}).m || 1) / 1.25, 0, 1) : p.mood;
  $('vNeeds').innerHTML = [['Food', b.fed], ['Warmth', b.warm], ['Health', p.health], ['Mood', mood]].map(([n, v]) => `<div><span>${n}</span>${bar(v, needCol(v))}</div>`).join('') + (fhWord(p) ? `<p class="note">${fhWord(p)}</p>` : '') + (moodLine(p) ? `<p class="note vmood">${moodLine(p)}</p>` : '');
}
// ---- the strip of faces at the bottom of the close-up
function renderStrip() { } // the People window lists everyone; click a name there
$('wVill').querySelector('.wx').addEventListener('click', () => selectVillager(null));
$('wTile').querySelector('.wx').addEventListener('click', () => { ui.sel = -1; ui.dirty = true; });
$('closeBtn').onclick = () => closeUp(cam.z < CLOSE_Z);
setInterval(() => { if (!R) return; renderVill(); renderStrip(); $('closeBtn').textContent = cam.z >= CLOSE_Z ? 'Region view' : 'Close-up'; $('closeBtn').classList.toggle('on', cam.z >= CLOSE_Z); }, 400);

function moodLine(p) { const fx = (p.moodFx || []).slice().sort((a, c) => Math.abs(c.v) - Math.abs(a.v))[0]; if (!fx) return '';
  if (fx.why.startsWith('grief:')) return `Grieving for ${fx.why.slice(6)}.`;
  return { 'a newborn': 'Overjoyed by the newborn.', respected: 'Proud: the band listens to ' + pronoun(p, 'them') + ' now.', built: 'Proud of the shelter ' + pronoun(p, 'they') + ' helped to build.', wish: 'Happy: ' + pronoun(p, 'they') + ' got what ' + pronoun(p, 'they') + ' wished for.', fire: 'Shaken by the fire.', unheard: 'A little hurt that nobody listened to ' + pronoun(p, 'them') + '.', loss: 'Saddened by a death in the band.' }[fx.why] || ''; }
// ---- thoughts over their heads
const THINK = {
  forage: ['These berries are ripe.', 'Roots here, good ones.', 'My hands are full.', 'Sweet smell… honey?'], hunt: ['Quiet… they smell us.', 'Downwind. Slowly.', 'Fresh tracks!', 'Meat tonight, if we are lucky.'],
  fish: ['The fish are rising.', 'Cold water, cold feet.', 'There! Under the stone.'], gather: ['Good dry wood here.', 'This one is heavy.', 'Careful with the sharp ones.'],
  craft: ['Strike it at an angle…', 'Almost. Again.', 'A good edge.'], fire: ['Keep the flame alive.', 'More dry grass.', 'Not too much wood.'],
  child: ['Catch me!', 'Look what I found!', 'I want to help!', 'Is it story time?'], idle: ['Nothing to do…', 'Maybe I could help.', 'Nice and warm here.'],
};
const THINK_TR = { curious: ['What is that, over there?', 'I have never seen that before.'], storyteller: ['Have I told you about the great winter?'], thoughtful: ['Why does the river never stop?', 'Where do the stars go by day?'], sociable: ['Come and sit with us!', 'Did you hear what happened?'], playful: ['Race you to the tree!'], bold: ['I am not afraid of wolves.'], cautious: ['Better back before dark.'], solitary: ['Peace and quiet at last.'], patient: ['Slowly does it.'], stubborn: ['I know my own way.'] };
function thoughtFor(b, p) {
  const nm = q => nameOf(R, q), o = p.v && p.v.nl ? null : p.ord, r = Math.random(), tr = p.traits || [];
  if (p.v && p.v.nl === 'watch') return ['All quiet.', 'What was that sound?', 'Sleep well, all of you.', 'So many stars tonight.'][Math.floor(r * (rainHere(R) > .3 ? 3 : 4))]; 
  if (p.smoke > .6) return 'I cannot breathe…'; if (p.v && p.v.ff && p.v.fl) return 'Run!'; if (p.v && p.v.ff) return (p.age < 12 ? ['It is burning!', 'I am scared!'] : ['Water! Bring water!', 'Get everybody out!', 'Save what you can!', 'Beat it down!'])[Math.floor(r * (p.age < 12 ? 2 : 4))];
  if (p.thanks && R.day - p.thanks < TICKS_PER_DAY) return 'Thank you!';
  const grief = (p.moodFx || []).find(f => f.why.startsWith('grief:')); if (grief && r < .5) return `I miss ${grief.why.slice(6)}…`;
  if (p.wish && r < .45) return { job: 'I want to ' + wishText(R, b, p).replace(/^wants to |^would like to |^would rather /, '') + '.', learn: 'If only ' + (personById(b, p.wish.master) ? nm(personById(b, p.wish.master)) : 'the master') + ' would teach me…', scout: 'What lies beyond those hills?', rest: 'I need to lie down…' }[p.wish.kind];
  if (p.health < .5 && r < .6) return 'It hurts…';
  if (b.fed < .8 && r < .4) return 'My belly is empty.';
  if (b.warm < .7 && r < .4) return 'So cold…';
  if (o) return { go: 'Here? Fine.', gather: 'One more armful.', scout: 'Nobody has walked here before.', learn: 'Show me again?', rest: 'Just a little sleep.', haul: ['One more armful.', 'Over there, they said.', 'Mind your feet!'][Math.floor(Math.random() * 3)], build: ['Hold it steady!', 'A little higher…', 'This will keep the rain out.', 'Pull it tight.'][Math.floor(Math.random() * 4)] }[o.kind];
  if (tr.length && r < .3) { const a = THINK_TR[tr[Math.floor(Math.random() * tr.length)]]; if (a) return a[Math.floor(Math.random() * a.length)]; }
  if (b.fire.lit && p.v && p.v.st === 'rest' && r < .5) return ['The fire is warm.', 'Good to sit together.', 'Tell us a story!'][Math.floor(Math.random() * 3)];
  const a = p.v && p.v.nl ? ({ bed: ['I can hardly keep my eyes open.', 'Sleep well.'], dawn: ['A new day.', 'I dreamt of a great river.'] }[p.v.nl] || ['What a day.', 'My feet are tired.', 'The dark comes quickly.', 'Good to be back.']) : THINK[p.role] || THINK.idle; return a[Math.floor(Math.random() * a.length)];
}
// one speaks at a time in a group, the next one waits for a pause; a bubble that would lie over another is never drawn
const SAY = { ms: 6000, gap: 1800, near: 3, last: 0, said: [] };
function sayBox(g, p, t) { const f = clamp(cam.z / 8, 12, 14), W = map.getBoundingClientRect().width; g.font = `${f}px Rubik, sans-serif`; const [px, py, s] = screenOf(p), rows = [], max = Math.min(210, W * .5); let cur = '';
  for (const w of L10N.tr(t).split(' ')) { const n = cur ? cur + ' ' + w : w; if (cur && g.measureText(n).width > max) { rows.push(cur); cur = w; } else cur = n; } rows.push(cur);
  const w = Math.max(...rows.map(q => g.measureText(q).width)) + 16, lh = f * 1.3, h = rows.length * lh + 8; return { px, py, f, lh, rows, w, h, x: clamp(px - w / 2, 4, Math.max(4, W - w - 4)), y: py - s * 3.5 - h - (p.id === ui.vsel ? 26 : 8) }; }
const sayHit = (a, L, m) => L.some(q => a.x < q.x + q.w + m && q.x < a.x + a.w + m && a.y < q.y + q.h + 7 + m && q.y < a.y + a.h + 7 + m);
function drawThoughts(g) {
  const b = villB(); if (!b || cam.z < 34) return; const now = performance.now(), r = map.getBoundingClientRect(), mute = p => !p.v || p.v.nl === 'sleep' || p.v.st === 'sleep' || p.v.inn;
  const inView = p => { const [x, y] = screenOf(p); return x > 0 && x < r.width && y > 30 && y < r.height + 40; }, on = p => p.thought && p.thought.t && now < p.thought.until;
  for (const p of b.people) if (p.thought && p.thought.next > now + 60000) p.thought = null; // the clock of an earlier session
  const L = b.people.filter(p => on(p) && !mute(p) && inView(p)).sort((a, c) => a.thought.until - c.thought.until), B = [];
  for (const p of L) { const T = p.thought, x = sayBox(g, p, T.t); if (sayHit(x, B, 0)) { T.until = now; continue; } if (sayHit(x, B, 12)) T.until = Math.min(T.until, now + 400); x.a = clamp(Math.min((T.until - now) / 400, (now - (T.at || 0)) / 250), 0, 1); x.v = p.v; B.push(x); } // the one who spoke first keeps the word
  if (ui.speed > 0 && B.length < (r.width < 600 ? 2 : 3) && now > SAY.last + SAY.gap) {
    const C = b.people.filter(p => !mute(p) && !p.v.mt && !on(p) && (!p.thought || now > p.thought.next) && inView(p) && !B.some(q => Math.hypot(q.v.x - p.v.x, q.v.y - p.v.y) < SAY.near)), rank = p => (p.v.ff ? 2 : 0) + (p.id === ui.vsel ? 1 : 0);
    C.sort((a, c) => rank(c) - rank(a) || (a.thought ? a.thought.next : 0) - (c.thought ? c.thought.next : 0) || a.id - c.id);
    for (const p of C.slice(0, 3)) { let t = ''; for (let k = 0; k < 4; k++) { t = thoughtFor(b, p); if (t && !SAY.said.includes(t)) break; t = ''; } // not what somebody has just said
      if (!t) { p.thought = { t: '', until: 0, next: now + 4000 }; continue; } if (sayHit(sayBox(g, p, t), B, 14)) continue; p.thought = { t, at: now, until: now + SAY.ms, next: now + SAY.ms + 8000 + Math.random() * 16000 }; SAY.last = now; SAY.said = SAY.said.concat(t).slice(-6); break; } }
  for (const q of B) { g.globalAlpha = q.a; g.font = `${q.f}px Rubik, sans-serif`; const tx = clamp(q.px, q.x + 12, q.x + q.w - 12);
    g.fillStyle = 'rgba(250,244,228,.95)'; g.strokeStyle = 'rgba(60,40,20,.5)'; g.lineWidth = 1; g.beginPath(); g.roundRect(q.x, q.y, q.w, q.h, 8); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(tx - 5, q.y + q.h - .5); g.lineTo(q.px, q.y + q.h + 7); g.lineTo(tx + 5, q.y + q.h - .5); g.closePath(); g.fill();
    g.fillStyle = '#2a1e12'; g.textBaseline = 'middle'; q.rows.forEach((t, k) => g.fillText(t, q.x + 8, q.y + 4 + q.lh * (k + .5) + 1)); g.textBaseline = 'alphabetic'; g.globalAlpha = 1; }
}
// ---- big moments, with a face
function momMore(b) { const n = b.moments.length, t = n ? `${n} more to read` : '', el = $('vmMore'); if (el && el.dataset.t !== t) { el.dataset.t = t; el.textContent = t; } }
function showMoments() {
  const b = villB(); if (!b || !b.moments || !b.moments.length) return; const el = $('vMoment'); if (el.classList.contains('on')) { momMore(b); return; } // it stays until the player closes it
  const m = b.moments.shift(); const live = b.people.find(q => q.id === m.id), p = live || Object.assign({ v: null, mood: 0 }, m.snap);
  el.innerHTML = `<span class="vmface"></span><div><b>${m.title}</b><p>${m.text.replace(/\s*"([^"]+)"$/, ' <q>$1</q>')}</p><div class="acts">${live ? '<button class="primary" id="vmShow">Show me</button>' : ''}<button id="vmOk">OK</button><small id="vmMore"></small></div></div><button id="vmX" aria-label="Close" title="Close">×</button>`; momMore(b);
  const cv = faceCanvas(p, 72); if (m.dead) cv.style.filter = 'grayscale(1) brightness(.8)'; el.querySelector('.vmface').appendChild(cv);
  if (typeof sndMoment === 'function') sndMoment(m.kind);
  el.classList.add('on'); el.dataset.kind = m.kind;
  $('vmOk').onclick = $('vmX').onclick = () => { el.classList.remove('on'); showMoments(); };
  if (live) $('vmShow').onclick = () => { el.classList.remove('on'); selectVillager(live); if (cam.z < CLOSE_Z) closeUp(true); };
  if (m.tri) momTri(b, m, el); // somebody of another people, and what to answer them (tribesui.js)
  if (m.ani) momAni(b, m, el); // an animal beside the face, and the choice that goes with it (herdui.js)
}
setInterval(() => { if (R) showMoments(); }, 700);
