// ------------------------------------------------------------- saved methods: carried from one game to another
// The player keeps a list of their own methods, each with a name and a category, and picks from it in any game. The list lives in
// the browser (localStorage); a file is only for moving it to another device or giving it to a friend.
// A saved method is only its drawing: the pictures, the place, and which results the player has already watched.
// Nobody in the new band knows it. Someone has to do it for real first, with materials the band has gathered,
// and the council decides as for any other method. Everything read back is checked, since a file may come from anyone.
const MF_KIND = 'anthroposphere-methods', MF_MAX = { bytes: 2e6, methods: 200, steps: 24, objs: 60, strokes: 30, pts: 80, name: 60, with: 24 };
const MF_CATS = { fire: 'Fire', tool: 'Tools', hunt: 'Weapons and hunting', cord: 'Cord and weaving', pot: 'Pots and containers', build: 'Building', hide: 'Hides and clothing', food: 'Food and healing', other: 'Other' };
const mfName = v => typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, MF_MAX.name) : '', mfCat = c => Object.prototype.hasOwnProperty.call(MF_CATS, c) ? c : 'other';
const mfNum = (v, lo, hi) => typeof v === 'number' && isFinite(v) ? clamp(v, lo, hi) : null;
const mfDrawn = t => t.steps.some(s => s.objs.length);
function knCheck(q) { if (!q || q.k !== 'knap' || !mfRefOk(q.ref) || !Array.isArray(q.pts) || q.pts.length < 4 || q.pts.length > KN.pts + 6) return null; const L = mfNum(q.L, 5, 120), P = q.pts.map(p => Array.isArray(p) ? [mfNum(p[0], -70, 70), mfNum(p[1], -70, 70)] : [null, null]); return L === null || P.some(p => p[0] === null || p[1] === null) || tqArea(P) < 20 ? null : knGesture(q.ref, P, L); }
const MF_MADE = /^tq\d{1,7}_[a-z0-9]{1,60}$/; // a thing that another method makes (tqKey in tech.js)
function mfRefOk(ref) { if (typeof ref !== 'string') return false; if (ref === 'air' || /^o:\d{1,2}(\.\d{1,2})?$/.test(ref)) return true;
  const m = /^([a-z:]+?|tq\d+_[a-z0-9]+)(#\d{1,3})?$/i.exec(ref); if (!m) return false; const k = m[1];
  return MF_MADE.test(k) || k === 'fire' || k === 'water' || k === 'arm' || k === 'food:roots' || (k.startsWith('sd:') && Object.prototype.hasOwnProperty.call(SOW, k.slice(3))) || TQ_HEAPS.includes(k) || (k.startsWith('f:') && Object.prototype.hasOwnProperty.call(FINDS, k.slice(2))); }
// one picture, rebuilt field by field; null when something in it does not exist in this version of the game
function mfStep(s) {
  if (!s || !Array.isArray(s.objs) || s.objs.length > MF_MAX.objs) return null; const st = { objs: [] };
  const vec = (v, m) => { if (!v) return null; const dx = mfNum(v.dx, -m, m), dy = mfNum(v.dy, -m, m); return dx === null || dy === null ? null : { dx, dy }; };
  for (const o of s.objs) { if (!o || !mfRefOk(o.ref)) return null; const x = mfNum(o.x, 0, TQ_PW), y = mfNum(o.y, 0, TQ_PH); if (x === null || y === null) return null;
    const c = { ref: o.ref, x, y, a: mfNum(o.a, -7, 7) || 0 }, mv = vec(o.mv, 400), pr = vec(o.pr, 90), tn = mfNum(o.tn, -12, 12), sc = vec(o.sc, 160); if (sc) c.sc = Object.assign(sc, { n: Math.round(mfNum(o.sc.n, 2, 12) || 4) }); if (mv) c.mv = mv; if (tn) c.tn = tn; if (pr) c.pr = pr; if (o.hold) c.hold = 1; st.objs.push(c); }
  if (Array.isArray(s.g)) { if (s.g.length > MF_MAX.strokes) return null; const gs = [];
    for (const q of s.g) { if (q && q.k === 'shape') { const v = vsCheck(q); if (!v) return null; gs.push(v); continue; } if (q && q.k === 'garment') { const v = gmCheck(q); if (!v) return null; gs.push(v); continue; } if (q && q.k === 'knap') { const v = knCheck(q); if (!v) return null; gs.push(v); continue; } if (!q || !['twist', 'wrap', 'weave', 'sew', 'dig', 'fill'].includes(q.k) || !Array.isArray(q.pts) || q.pts.length < 2 || q.pts.length > MF_MAX.pts) return null;
      const pts = q.pts.map(p => Array.isArray(p) ? [mfNum(p[0], -50, TQ_PW + 50), mfNum(p[1], -50, TQ_PH + 50)] : [null, null]); if (pts.some(p => p[0] === null || p[1] === null)) return null; gs.push({ k: q.k, pts }); }
    if (gs.length) st.g = gs; }
  if (s.dur === 2 || s.dur === 3) st.dur = s.dur;
  if (Array.isArray(s.at)) { const x = mfNum(s.at[0], TQ_VW / 2, TQ_DW - TQ_VW / 2), y = mfNum(s.at[1], TQ_VH / 2, TQ_DH - TQ_VH / 2); if (x !== null && y !== null) st.at = [x, y]; }
  return st; }
// ---------------------------------------------------------------- things from other methods
// A method may be made with what other methods make: cord, a needle, a smoked hide. Those methods are saved along with it (with), the
// ones that come first at the front, and in the saved copy they are numbered from MF_ID on. What a thing is called in a game (tqKey)
// holds the number of its method, so every name is found anew, here and in the game that takes the method in.
const MF_ID = 9000001;
const mfBand = hot => ({ techs: [], designs: {}, tqPcs: {}, tipRule: 1, endRule: 1, axeRule2: 1, waterRule: 1, hotFire: hot ? 1 : 0 }); // stands in for a band: it only knows the things these methods make
const mfWants = steps => { const S = new Set(), walk = o => { if (typeof o === 'string') { const k = tqBase(o); if (MF_MADE.test(k)) S.add(k); } else if (o && typeof o === 'object') for (const k in o) walk(o[k]); }; walk(steps); return [...S]; };
const mfRename = (o, map) => typeof o === 'string' ? (k => MF_MADE.test(k) && map[k] ? map[k] + o.slice(k.length) : o)(tqBase(o)) : Array.isArray(o) ? o.map(v => mfRename(v, map)) : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, mfRename(v, map)])) : o;
// what comes out of a method is put among the things that band knows; returns the things and their names
function mfMakes(P, t) { const prods = tqSim(P, t, { ideal: true }).prods; return prods.map(p => { const key = tqKey(t, p); P.tqPcs[key] = tqPlain(p); return { key, name: tqProdName(p) }; }); }
// a method of this game as it can leave it: { steps, with, hot }, or null when a thing in it can no longer be traced to how it is made
function mfOut(b, t) { if (!mfWants(t.steps).length) return { steps: t.steps };
  const P = mfBand(b.hotFire), map = {}, out = [], busy = new Set();
  const need = k => { if (map[k]) return true; const q = b.techs.find(q => q.id === +/^tq(\d+)_/.exec(k)[1]); if (!q || q.id === t.id || busy.has(k)) return false; busy.add(k);
    for (const S of [q.steps, q.councilV && JSON.parse(q.councilV), q.tried]) { if (!S || !S.length) continue; const was = tqRunOf(b, q, S).prods.map(p => ({ key: tqKey(q, p), name: tqProdName(p) })), at = was.findIndex(w => w.key === k); if (at < 0 || !mfWants(S).every(need) || out.length >= MF_MAX.with) continue;
      const steps = mfRename(S, map).map(mfStep); if (steps.includes(null)) continue; const d = { id: MF_ID + out.length, name: mfName(q.label), cat: mfCat(q.cat), place: q.place, done: !!q.who || !!q.fromDone, seen: S === q.steps ? [...tqSeen(q)] : [], steps }, now = mfMakes(P, d); if (now.length !== was.length || now[at].name !== was[at].name) continue;
      was.forEach((w, i) => { map[w.key] = map[w.key] || now[i].key; }); out.push(d); busy.delete(k); return true; }
    return false; };
  return mfWants(t.steps).every(need) ? { steps: mfRename(t.steps, map), with: out, hot: !!b.hotFire } : null; }
const mfSeenOk = (v, n) => Array.isArray(v) ? [...new Set(v.filter(i => Number.isInteger(i) && i >= 0 && i < n))] : [], mfPlace = p => p === 'stone' || p === 'basin' ? p : 'ground';
function mfMethod(m) { if (!m || !Array.isArray(m.steps) || !m.steps.length || m.steps.length > MF_MAX.steps) return null; const steps = m.steps.map(mfStep); if (steps.includes(null) || !mfDrawn({ steps })) return null;
  const t = { steps, place: mfPlace(m.place), seen: mfSeenOk(m.seen, steps.length), done: !!m.done, name: mfName(m.name), cat: mfCat(m.cat) };
  try {
    if (mfWants(steps).length) { if (!Array.isArray(m.with) || m.with.length > MF_MAX.with) return null; const P = mfBand(m.hot), L = [];
      for (const q of m.with) { if (!q || !Array.isArray(q.steps) || !q.steps.length || q.steps.length > MF_MAX.steps) return null; const S = q.steps.map(mfStep); if (S.includes(null) || !mfWants(S).every(k => P.tqPcs[k])) return null;
        const d = { id: MF_ID + L.length, name: mfName(q.name), cat: mfCat(q.cat), place: mfPlace(q.place), done: !!q.done, seen: mfSeenOk(q.seen, S.length), steps: S }; mfMakes(P, d); L.push(d); }
      if (!mfWants(steps).every(k => P.tqPcs[k])) return null; t.with = L; t.hot = !!m.hot; Object.defineProperty(t, 'band', { value: P, enumerable: false }); }
    tqSim(t.band || null, t, { ideal: true }); } catch (e) { return null; } if (m.cat === undefined) t.cat = mfGuess(t); return t; } // files from before the categories
const mfBare = t => [t.place, t.steps.map(s => { const c = mfStep(s); if (c) delete c.at; return c; })];
const mfKey = t => JSON.stringify(mfBare(t).concat(t.with && t.with.length ? [t.with.map(mfBare)] : [])); // the same method, wherever its sketches sit on the drawing
const mfKeyIn = (b, t) => { const o = mfOut(b, t); return mfKey(o ? Object.assign({ place: t.place }, o) : t); }; // for a method of this game
// what is kept of a method
const mfPack = t => Object.assign({ name: t.name, cat: t.cat, place: t.place, done: t.done, seen: t.seen, steps: t.steps }, t.with && t.with.length ? { with: t.with, hot: !!t.hot } : {});
const mfWrite = ts => JSON.stringify({ kind: MF_KIND, version: 1, methods: ts.map(mfPack) }, null, 1);
// { list, bad } or { why }
function mfRead(text) { let d; try { d = JSON.parse(text); } catch (e) { return { why: 'file' }; } if (!d || d.kind !== MF_KIND || !Array.isArray(d.methods)) return { why: 'file' };
  const all = d.methods.slice(0, MF_MAX.methods), list = all.map(mfMethod).filter(Boolean); return list.length ? { list, bad: d.methods.length - list.length } : { why: d.methods.length ? 'version' : 'empty' }; }
// into this game. The methods for its parts come along, unless the band already has the same one
function mfAdd(R, b, m, steps) { const t = newTech(b, JSON.parse(JSON.stringify(steps)), { place: m.place, touch: tqDay(R), from: 'file', fromDone: m.done, label: m.name, cat: m.cat }); if (m.seen.length) { t.seenV = JSON.stringify(t.steps); t.seenS = m.seen.slice(); } return t; }
function mfTake(R, b, m) { if (!m.with) return mfAdd(R, b, m, m.steps); const P = mfBand(m.hot), map = {}; b.tqPcs = b.tqPcs || {};
  for (const d of m.with) { const was = mfMakes(m.band, d), steps = mfRename(d.steps, map), k = mfKey({ place: d.place, steps }), t = b.techs.find(q => mfKey(q) === k) || mfAdd(R, b, d, steps), now = mfMakes(P, { id: t.id, place: d.place, steps }); was.forEach((w, i) => { if (now[i]) { map[w.key] = now[i].key; b.tqPcs[now[i].key] = P.tqPcs[now[i].key]; } }); }
  return mfAdd(R, b, m, mfRename(m.steps, map)); }
// ---------------------------------------------------------------- the player's own list, kept in the browser
// Entries this version cannot read stay in the store untouched, so a newer or older game never loses them.
const MF_STORE = 'anthro.methods';
function mfRaw() { try { const d = JSON.parse(localStorage.getItem(MF_STORE)); return d && Array.isArray(d.items) ? d.items : []; } catch (e) { return []; } }
function mfKeep(items) { try { localStorage.setItem(MF_STORE, JSON.stringify({ version: 1, items })); return true; } catch (e) { toast('The browser could not keep the method: its storage is full or switched off.'); return false; } }
function mfLib() { return mfRaw().map(x => { const m = mfMethod(x); if (m) m.id = String(x.id); return m; }).filter(Boolean).sort((x, y) => x.name.localeCompare(y.name)); }
const mfNewId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const mfTwin = (name, cat) => mfLib().find(m => m.cat === cat && m.name.toLowerCase() === name.toLowerCase());
// a first guess at the category, from what comes out of the method; the player can change it
function mfGuess(t, b) { const o = tqSim(b || t.band || null, t, { ideal: true }), p = o.prods[o.prods.length - 1]; if (o.fire || p && p.kind === 'torch') return 'fire'; if (!p) return 'other';
  if (p.mat === 'cord' || p.mat === 'mat') return 'cord'; if (p.mat === 'net' || p.kind === 'fishtrap') return 'hunt'; if (p.mat === 'fat') return 'food'; if (p.mat === 'basket' || p.mat === 'clay') return 'pot'; if (p.mat === 'hide') return 'hide';
  const top = Object.entries(tqGood(p)).sort((x, y) => y[1] - x[1])[0]; return !top || !top[1] ? 'other' : top[0] === 'pierce' || top[0] === 'throw' || top[0] === 'launch' || top[0] === 'shot' ? 'hunt' : top[0] === 'sew' || top[0] === 'wear' ? 'hide' : top[0] === 'build' ? 'build' : 'tool'; }
// ---------------------------------------------------------------- the window: saving one method, or choosing from the list
const MF = { mode: null, t: null, cat: 'other', filter: 'all', list: [], on: new Set(), del: null };
// a picture drawn once and never again: kept as an image, because a phone short of memory wipes canvases and the button would stay empty
function stillPic(c) { const im = new Image(); im.src = c.toDataURL(); im.alt = ''; im.draggable = false; im.style.width = c.style.width; im.style.height = c.style.height; return im; }
function mfIcon(g, into) { g.strokeStyle = '#efe6d0'; g.lineWidth = 2.2; g.lineCap = g.lineJoin = 'round';
  if (into) { for (const y of [7, 14, 21]) { g.beginPath(); g.moveTo(11, y); g.lineTo(24, y); g.stroke(); g.fillStyle = '#f2a43a'; g.beginPath(); g.arc(5, y, 2.2, 0, 7); g.fill(); } } // a list
  else { g.beginPath(); g.moveTo(7, 4); g.lineTo(21, 4); g.lineTo(21, 24); g.lineTo(14, 18); g.lineTo(7, 24); g.closePath(); g.stroke(); g.strokeStyle = '#f2a43a'; g.beginPath(); g.moveTo(14, 7.5); g.lineTo(14, 14.5); g.moveTo(10.5, 11); g.lineTo(17.5, 11); g.stroke(); } } // a bookmark
function mfShow(mode) { if (tqAnim) tqAnim.stop = 1; MF.mode = mode; MF.del = null; $('toast').style.display = 'none'; $('mf').classList.add('on'); mfRender(); }
function mfClose() { $('mf').classList.remove('on'); MF.mode = null; if ($('tq').classList.contains('on')) renderTech(); }
function mfSaveOpen(t) { if (!t || !mfDrawn(t)) return toast('There is no method to save yet: lay something on the bench first.'); const o = mfOut(R.band, t); if (!o) return toast('Something in this method comes from another one that no longer makes it. Get that one to work again, then save.'); MF.t = t; MF.out = o; const gb = o.with ? R.band : null; MF.cat = mfCat(t.cat || mfGuess(t, gb));
  const known = tqAllSeenBefore(tqSeen(t), t.steps.length); mfShow('save'); $('mfName').value = t.label || (known && (t.who || mfGuess(t, gb) !== 'other') ? L10N.tr(tqTitle(R.band, { name: t.name, steps: t.steps, place: t.place })) : ''); mfCheck(); if (!matchMedia('(max-width:900px)').matches) $('mfName').select(); }
function mfLibOpen() { MF.on = new Set(); MF.filter = 'all'; mfShow('lib'); }
function mfChips(el, all, cur, f) { el.innerHTML = ''; for (const k of (all ? ['all'] : []).concat(Object.keys(MF_CATS))) { const n = all ? MF.list.filter(m => k === 'all' || m.cat === k).length : 0; if (all && !n && k !== 'all') continue;
  const x = document.createElement('button'); x.className = k === cur ? 'on' : ''; x.setAttribute('aria-pressed', k === cur); const s = document.createElement('span'); s.textContent = k === 'all' ? 'All' : MF_CATS[k]; x.appendChild(s); if (all) x.insertAdjacentHTML('beforeend', `<b>${n}</b>`); x.onclick = () => f(k); el.appendChild(x); } }
function mfDraw(cv, t, seen) { tqDrawing(cv, t, tqSim(t.band || R.band, t, { ideal: true }), -1, seen); cv.style.aspectRatio = `${TQ_DW} / ${Math.min(TQ_DH, Math.max(...t.steps.map((s, k) => tqSpot(t, k)[1])) + TQ_VH / 2 + 16)}`; } // only the part that is drawn on
function mfRender() { const save = MF.mode === 'save'; $('mfSave').hidden = !save; $('mfPick').hidden = save;
  $('mfTitle').textContent = save ? 'Save this method' : 'Your saved methods';
  $('mfNote').textContent = save ? 'It joins your saved methods, and you can use it again in any new game.' : 'Choose the methods you want in this game. The band still has to gather the materials, and someone has to do a method for real before anyone knows it.';
  if (save) { const cv = $('mfPic'); mfDraw(cv, MF.t, tqSeen(MF.t)); mfChips($('mfCats'), false, MF.cat, k => { MF.cat = k; mfRender(); }); return mfCheck(); }
  MF.list = mfLib(); if (MF.filter !== 'all' && !MF.list.some(m => m.cat === MF.filter)) MF.filter = 'all'; mfChips($('mfFilter'), true, MF.filter, k => { MF.filter = k; mfRender(); });
  const b = R.band, have = new Set((b.techs || []).map(t => mfKeyIn(b, t))), el = $('mfList'), top = el.scrollTop; el.innerHTML = '';
  if (!MF.list.length) { const p = document.createElement('p'); p.className = 'mfnone'; p.textContent = 'Nothing saved yet. Open a method on the bench and press the bookmark to keep it here.'; el.appendChild(p); }
  for (const m of MF.list) { if (MF.filter !== 'all' && m.cat !== MF.filter) continue; const card = document.createElement('div'); card.className = 'mfcard' + (MF.on.has(m.id) ? ' on' : '');
    const pick = document.createElement('button'); pick.className = 'mfpick'; pick.setAttribute('aria-pressed', MF.on.has(m.id)); const cv = document.createElement('canvas'); pick.appendChild(cv); mfDraw(cv, m, new Set(m.seen));
    const name = document.createElement('b'); if (m.name) { name.setAttribute('translate', 'no'); name.textContent = m.name; } else name.textContent = 'No name'; pick.appendChild(name); // the player's own words are never translated
    const cat = document.createElement('small'); cat.textContent = MF_CATS[m.cat]; pick.appendChild(cat);
    const use = tqSim(m.band || b, m, { ideal: true }).uses, part = k => m.band && m.band.tqPcs[k], mats = document.createElement('span'); mats.className = 'mfmats'; for (const k in use) { const q = document.createElement('span'); q.className = tqHave(b, k) < use[k] ? 'lack' : ''; q.title = k === 'fire' ? 'the camp fire' : k === 'water' ? 'water' : k === 'arm' ? 'somebody who is hurt' : part(k) ? tqProdName(part(k)) : itemName(k);
      if (k === 'fire' || k === 'water' || k === 'arm') { const c = document.createElement('canvas'); c.width = c.height = 52; c.style.width = c.style.height = '26px'; const g = c.getContext('2d'); g.translate(26, k === 'fire' ? 32 : 28); g.scale(.6, .6); tqBody(g, { mat: k, shape: 'whole', id: k, mass: 1 }, 0, 0, 0); q.appendChild(c); } else { q.appendChild(part(k) ? partIcon(part(k), 26) : iconCanvas(k, 26)); const x = document.createElement('i'); x.textContent = use[k]; q.appendChild(x); } mats.appendChild(q); } pick.appendChild(mats);
    if (have.has(mfKey(m))) { const tag = document.createElement('small'); tag.textContent = 'Already in this game'; pick.appendChild(tag); }
    pick.onclick = () => { MF.on.has(m.id) ? MF.on.delete(m.id) : MF.on.add(m.id); card.classList.toggle('on', MF.on.has(m.id)); pick.setAttribute('aria-pressed', MF.on.has(m.id)); mfCount(); }; card.appendChild(pick);
    const del = document.createElement('button'); del.className = 'mfdel'; del.textContent = MF.del === m.id ? 'Delete for good?' : 'Delete'; del.onclick = () => { if (MF.del !== m.id) { MF.del = m.id; return mfRender(); } MF.del = null; MF.on.delete(m.id); mfKeep(mfRaw().filter(x => !x || String(x.id) !== m.id)); mfRender(); }; card.appendChild(del); el.appendChild(card); }
  el.scrollTop = top; mfCount(); }
function mfCount() { const n = MF.on.size; $('mfGo').disabled = !n; $('mfGo').textContent = 'Use in this game'; $('mfN').textContent = n ? `${n} / ${MF.list.length}` : ''; $('mfFileOut').disabled = !MF.list.length; $('mfFileOut').textContent = n ? 'Copy the chosen ones to a file' : 'Copy them all to a file'; }
function mfCheck() { const n = mfName($('mfName').value), twin = n && mfTwin(n, MF.cat); $('mfGo').disabled = !n; $('mfN').textContent = ''; $('mfGo').textContent = twin ? 'Replace it' : 'Save'; $('mfTwin').textContent = twin ? 'You already saved a method with this name here. Saving replaces it.' : ''; }
function mfGo() { if ($('mfGo').disabled) return;
  if (MF.mode === 'save') { const t = MF.t, name = mfName($('mfName').value), twin = mfTwin(name, MF.cat), m = Object.assign(mfPack({ name, cat: MF.cat, place: t.place, done: !!t.who || !!t.fromDone, seen: [...tqSeen(t)], steps: MF.out.steps, with: MF.out.with, hot: MF.out.hot }), { id: twin ? twin.id : mfNewId() });
    if (!mfMethod(m)) return toast('This method has too many pieces to be saved.'); const raw = mfRaw(), at = raw.findIndex(x => x && String(x.id) === m.id); at >= 0 ? raw[at] = m : raw.push(m); if (!mfKeep(raw)) return; t.label = name; t.cat = MF.cat; mfClose(); refreshPanels(true); return toast('Saved. You will find it in your saved methods in every new game.'); }
  const ts = MF.list.filter(m => MF.on.has(m.id)); if (!ts.length) return; const n0 = R.band.techs.length, made = ts.map(m => mfTake(R, R.band, m)), parts = R.band.techs.length - n0 > made.length; $('mf').classList.remove('on'); MF.mode = null; ui.tq = ui.tq || { pid: null, sel: 0, mode: 'place' }; ui.tq.sel = 0; ui.tq.run = null; openTech(made[0].id);
  toast(made.length === 1 && parts ? 'The method is on the bench, and so are the ones that make its parts. Nobody in the band knows them yet: start with the parts.' : made.length === 1 ? 'The method is on the bench. Nobody in the band knows it yet: let someone try it.' : `${made.length} methods are on the bench. Nobody in the band knows them yet: let someone try them.`); }
// ---------------------------------------------------------------- a copy in a file: for another device, or for a friend
function mfFileOut() { const ts = MF.on.size ? MF.list.filter(m => MF.on.has(m.id)) : MF.list; if (!ts.length) return; const a = document.createElement('a'), d = new Date(), two = v => String(v).padStart(2, '0'); a.href = URL.createObjectURL(new Blob([mfWrite(ts)], { type: 'application/json' })); a.download = `anthroposphere-methods-${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}.json`;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); toast('The file is in your downloads.'); }
function mfPicked(file) { if (!file) return; const bad = why => toast({ file: 'This file holds no methods from this game.', empty: 'There are no methods in this file.', version: 'None of the methods in this file could be read by this version of the game.', big: 'This file is too big to be a methods file.' }[why]);
  if (file.size > MF_MAX.bytes) return bad('big'); file.text().then(s => { const r = mfRead(s); if (r.why) return bad(r.why); const full = m => JSON.stringify([m.name, m.cat, mfKey(m)]), old = new Set(mfLib().map(full)), add = r.list.filter(m => !old.has(full(m)) && old.add(full(m))).map(m => Object.assign(mfPack(m), { id: mfNewId() }));
    if (add.length && !mfKeep(mfRaw().concat(add))) return; if (MF.mode === 'lib') { add.forEach(m => MF.on.add(m.id)); MF.filter = 'all'; mfRender(); }
    toast(r.bad ? 'The methods were added to your list, except those this version of the game cannot read.' : add.length ? 'The methods were added to your list.' : 'You already have all the methods in this file.'); }, () => bad('file')); }
function mfInit() { for (const [id, into] of [['tqOut', 0], ['tqIn', 1]]) { const c = document.createElement('canvas'); c.width = c.height = 56; c.style.width = c.style.height = '28px'; const g = c.getContext('2d'); g.scale(2, 2); mfIcon(g, into); $(id).appendChild(stillPic(c)); }
  $('tqOut').onclick = () => mfSaveOpen(tqCur(R.band)); $('tqIn').onclick = mfLibOpen; $('mfName').oninput = mfCheck; $('mfName').onkeydown = e => { if (e.key === 'Enter') mfGo(); else if (e.key === 'Escape') mfClose(); };
  $('mfFileIn').onclick = () => { $('mfFile').value = ''; $('mfFile').click(); }; $('mfFile').onchange = e => mfPicked(e.target.files[0]); $('mfFileOut').onclick = mfFileOut;
  $('mfClose').onclick = $('mfCancel').onclick = mfClose; $('mfGo').onclick = mfGo; }
if (window.__game) Object.assign(window.__game, { mfRead, tqMarkSeen, mfOut, mfTake, mfPack, mfKey, mfKeyIn, mfSaveOpen, mfLibOpen, tqKey: (t, p) => tqKey(t, p), tqProdName: p => tqProdName(p), gmGesture: (...a) => gmGesture(...a) }); // for tests
