// ------------------------------------------------------------- saved games
// The whole game is kept in the browser (IndexedDB), as it stands: the land, the band, the other peoples, the clock and the
// dice, so a game that is opened again goes on exactly as it would have. It is kept by itself every fifteen seconds or so and whenever
// the page is left; the player can also keep a moment under a name. Like the saved methods, the list belongs to one browser
// and one web address.
// The game changes often and an older game has to open in a newer version. BUILD (from build.py) says which version wrote it.
// When that differs, a fresh region of the present version is made on the side, and whatever a new game now has and this one
// never had is taken over from there (sgFill). GAME.base lists what the game has had, so things it lost while playing stay lost.
const SG = { v: 1, db: null, every: 15000, autos: 5, last: 0, busy: false, mode: null, list: [], del: null, off: false };
let GAME = null; // { id, base } of the game being played
// worked out again when needed: pictures, distances and paths that follow from the rest
const SG_DROP = new Set(['_fw', '_fog', '_rl', '_rlSeed', '_chains', '_chainsSeed', '_seaD', '_seaDSeed', '_seaS', '_seaSSeed', '_lakeD', '_lakeDSeed', '_byW', '_byWSeed', '_srcSh', '_roSh', '_wet', '_wetK', '_up', '_fordLim', '_reach', '_reachKey', '_rank', '_buckets', '_anis', '_pk', '_rt', '_path', '_cp', '_wd', '_look', '_lookT', '_F', '_fk', '_cliff', '_face', '_exits', '_falls', '_bt', '_btk', 'img']);
// a copy of plain data; what is shared stays shared, functions and pictures are left out. Number arrays are not copied: the browser does that when it keeps them
function sgCopy(o, seen = new Map()) {
  if (typeof o === 'function') return undefined; if (!o || typeof o !== 'object') return o; if (ArrayBuffer.isView(o)) return o; if (seen.has(o)) return seen.get(o); let q;
  if (Array.isArray(o)) { q = new Array(o.length); seen.set(o, q); for (let i = 0; i < o.length; i++) q[i] = sgCopy(o[i], seen); return q; }
  if (o instanceof Map) { q = new Map(); seen.set(o, q); for (const [k, v] of o) q.set(sgCopy(k, seen), sgCopy(v, seen)); return q; }
  if (o instanceof Set) { q = new Set(); seen.set(o, q); for (const v of o) q.add(sgCopy(v, seen)); return q; }
  const P = Object.getPrototypeOf(o); if (P !== Object.prototype && P !== null) return undefined; // a part of the page or a picture
  q = {}; seen.set(o, q); for (const k of Object.keys(o)) { if (SG_DROP.has(k)) continue; const v = sgCopy(o[k], seen); if (v !== undefined) q[k] = v; } return q; }
// ---- what a game has: the names of its parts, three levels deep, and of what every person has
const sgPlain = o => !!o && typeof o === 'object' && Object.getPrototypeOf(o) === Object.prototype;
function sgShape(o, depth, pre = '', out = []) { for (const k of Object.keys(o)) { if (SG_DROP.has(k)) continue; out.push(pre + k); if (depth > 1 && sgPlain(o[k])) sgShape(o[k], depth - 1, pre + k + '.', out); } return out; }
const sgBase = r => ({ R: sgShape(r, 3), p: sgShape(r.band.people[0] || {}, 2) });
function sgFill(old, fresh, had, depth, pre = '') {
  for (const k of Object.keys(fresh)) { if (SG_DROP.has(k) || typeof fresh[k] === 'function') continue;
    if (old[k] === undefined) { if (!had.has(pre + k)) old[k] = structuredClone(sgCopy(fresh[k])); } else if (depth > 1 && sgPlain(old[k]) && sgPlain(fresh[k])) sgFill(old[k], fresh[k], had, depth - 1, pre + k + '.'); } }
// ---- the browser's store: "meta" for the list, "data" for the games themselves
function sgDb() { return SG.db || (SG.db = new Promise((ok, no) => { const q = indexedDB.open('anthroposphere', 1); q.onupgradeneeded = () => { q.result.createObjectStore('meta', { keyPath: 'key' }); q.result.createObjectStore('data'); };
  q.onsuccess = () => { q.result.onversionchange = () => { q.result.close(); SG.db = null; }; ok(q.result); }; q.onerror = () => no(q.error); q.onblocked = () => no(new Error('blocked')); }).catch(e => { SG.db = null; throw e; })); }
function sgTx(mode, f) { return sgDb().then(db => new Promise((ok, no) => { const t = db.transaction(['meta', 'data'], mode), r = f(t.objectStore('meta'), t.objectStore('data')); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => no(t.error || new Error('not kept')); })); }
const sgAll = () => sgTx('readonly', m => m.getAll()).then(L => L.sort((a, b) => b.at - a.at));
const sgDrop = keys => sgTx('readwrite', (m, d) => { for (const k of keys) { m.delete(k); d.delete(k); } });
// ---- keeping a game
const sgWhen = (day = R.day) => `Year ${Math.floor(day / 360) + 1}, ${SEASONS[Math.floor(day % 360 / 90)].toLowerCase()}`;
function sgPic() { try { const c = document.createElement('canvas'), W = c.width = 320, H = c.height = 180, k = Math.max(W / map.width, H / map.height), w = map.width * k, h = map.height * k; c.getContext('2d').drawImage(map, (W - w) / 2, (H - h) / 2, w, h); return c.toDataURL('image/jpeg', .7); } catch (e) { return ''; } }
function sgPack() { const r = map.getBoundingClientRect(), F = R._fog;
  return { v: SG.v, build: BUILD, game: GAME, R: sgCopy(R), planet: sgCopy(planet), dice: R.rnd.state(), fog: F && F.band === R.band ? F.explored : null,
    ui: { cam: [cam.x + r.width / 2, cam.y + r.height / 2, cam.z], acc: ui.acc % 1, path: ui.path, mv: ui.mvBand === R.band ? ui.mv : -1, seenMeet: ui.seenMeet, duskSeen: ui.duskSeen, duskAuto: !!ui.duskAuto, dusk: $('dusk').classList.contains('on') ? ui.duskN : 0 } }; }
const sgPlaying = () => !!(!ui.crossing && R && R.band && !R.band.gone && GAME);
function sgKeep(kind, name) {
  const key = kind === 'auto' ? 'auto:' + GAME.id : name.key || 'own:' + mfNewId(), meta = { key, kind, game: GAME.id, name: kind === 'auto' ? '' : name.text, at: Date.now(), day: R.day, people: R.band.people.length, region: regionName(), build: BUILD, pic: sgPic() }, data = sgPack();
  return sgTx('readwrite', (m, d) => { d.put(data, key); m.put(meta); if (m.transaction.commit) m.transaction.commit(); /* at once, because the page may be closing */ }).then(() => { SG.last = performance.now(); return meta; }); }
function sgAuto() { if (!sgPlaying() || SG.busy || SG.off) return Promise.resolve(); SG.busy = true;
  return sgKeep('auto').then(sgTidy).catch(e => { console.error(e); if (!SG.told) { SG.told = 1; toast('The browser could not keep the game: its storage is full or switched off.'); } }).then(() => { SG.busy = false; }); }
// only the latest few games keep their own automatic save; what the player saved is never thrown away
const sgTidy = () => sgAll().then(L => { const old = L.filter(x => x.kind === 'auto').slice(SG.autos).map(x => x.key), live = new Set(L.filter(x => x.kind === 'auto' && !old.includes(x.key)).map(x => x.game)); for (const x of L) if (x.kind === 'old' && !live.has(x.game)) old.push(x.key); if (old.length) return sgDrop(old); });
setInterval(() => { if (performance.now() - SG.last > SG.every - 500 && document.visibilityState === 'visible') sgAuto(); }, 3000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') sgAuto(); }); addEventListener('pagehide', () => { sgAuto(); });
// ---- opening a game. While another is being played the page starts again first, so nothing of that one is left behind
function sgOpen(key) { if (!R) return sgLoad(key); return sgAuto().then(() => { SG.off = true; try { sessionStorage.setItem('anthro.open', key); } catch (e) { } location.reload(); }); }
function sgNew() { sgAuto().then(() => { SG.off = true; location.reload(); }); }
async function sgLoad(key) {
  let meta, D; $('gsNote').textContent = 'Opening the game…';
  try { meta = await sgTx('readonly', m => m.get(key)); D = await sgTx('readonly', (m, d) => d.get(key)); } catch (e) { console.error(e); }
  if (!D || !D.R || !D.R.band) { toastIntro('This game could not be opened.'); return false; }
  if (D.v > SG.v) { toastIntro('This game was saved by a newer version. Reload the page to get that version.'); return false; }
  const was = planet;
  try {
    const r = D.R; bonesOld(r); const G = D.game || { id: mfNewId(), base: { R: [], p: [] } }, newer = D.build !== BUILD, had0 = G.base.R.slice();
    if (newer) { await sgTx('readwrite', (m, d) => { const q = m.get('old:' + G.id); q.onsuccess = () => { if (q.result && q.result.day >= meta.day) return; m.put(Object.assign({}, meta, { key: 'old:' + G.id, kind: 'old' })); d.put(D, 'old:' + G.id); }; });
      const f = makeRegion(makePlanet(D.planet.seed), r.ci, { prehistory: true, path: r.path }), base = sgBase(f), had = new Set(G.base.R); if (r.tall === undefined) had.add('tall'); if (r.hs === undefined) had.add('hs'); /* a land made before there were great mountains stays as it is */ if (!r.woodK) for (const k of ['woodK', 'lush', 'arid', 'chill', 'root', 'yRain', 'rainY', 'climate.tree', 'climate.desert', 'climate.tundra', 'climate.rain', 'climate.fall', 'climate.sAmp', 'climate.sPeak']) had.add(k); /* a valley begun before regions followed the world map keeps its own land */ if (!r.tr) had.add('tr'); if (!r.band.fibreRule) had.add('band.fibreRule'); sgFill(r, f, had, 3); if (!r.tr) treeInit(r); /* older games: its woods become single trees */ const p0 = f.band.people[0], hp = new Set(G.base.p); if (p0) for (const p of r.band.people) sgFill(p, p0, hp, 2);
      G.base = { R: [...new Set(G.base.R.concat(base.R))], p: [...new Set(G.base.p.concat(base.p))] }; }
    if (newer) for (const k in D.planet.lands || {}) { const L = D.planet.lands[k]; if (L.left && !L.left.had) L.left.had = [...had0]; }
    planet = D.planet; r.rnd = rng(0); r.rnd.state(D.dice); r.onHarvest = i => harvestField(r, i); if (typeof madeOf === 'function') madeOf(r.band); shOldAreas(r.band); gmOld(r.band); if (!r.band.fibreRule) tqFibreRule(r.band); wkOld(r, r.band);
    if (meta.kind !== 'auto') G.id = mfNewId(); // an earlier moment opened again is a game of its own: it must not write over what came after
    R = r; GAME = G; selCell = r.ci;
  } catch (e) { console.error(e); planet = was; R = null; GAME = null; toastIntro('This game could not be opened.'); return false; }
  const U = D.ui || {}, b = R.band; if (D.fog && D.fog.length === R.N) R._fog = { explored: D.fog, seen: new Uint8Array(R.N), band: b, t: -1e9 };
  Object.assign(ui, { acc: U.acc || 0, path: U.path, mvBand: b, mv: U.mv == null ? -1 : U.mv, seenMeet: U.seenMeet, duskSeen: U.duskSeen, duskAuto: !!U.duskAuto, dirty: true }); $('duskAuto').checked = ui.duskAuto;
  ui.introEnd(); sgClose(); $('planet').classList.remove('on'); $('hRegion').textContent = regionName(); $('vMoment').classList.remove('on');
  centerOn(b.camp); if (U.cam) { const v = map.getBoundingClientRect(); cam.z = U.cam[2]; cam.x = U.cam[0] - v.width / 2; cam.y = U.cam[1] - v.height / 2; } ui.z0 = cam.z;
  SG.last = performance.now(); setSpeed(1); if (U.dusk) { setSpeed(0); ui.duskSpeed = 1; duskShow(U.dusk); } toast('Your people are where you left them.'); return true;
}
function toastIntro(t) { $('gsNote').textContent = t; if ($('intro').hidden) toast(t); else if (!$('gs').classList.contains('on')) { sgList(); $('gsNote').textContent = t; } }
// ---- the window: name a moment, or choose from the list
function sgShow(mode) { SG.mode = mode; SG.del = null; $('toast').style.display = 'none'; $('gear').classList.remove('on'); $('gs').classList.add('on'); sgRender(); sgAll().then(L => { SG.list = L; sgRender(); if (mode === 'save') { $('gsName').value = L10N.tr(sgWhen()); $('gsName').select(); sgCheck(); } }).catch(() => { $('gsNote').textContent = 'This browser does not let the game keep anything.'; }); }
const sgSave = () => { if (!sgPlaying()) return toast('There is no game to save yet.'); sgShow('save'); }, sgList = () => sgShow('list');
function sgClose() { $('gs').classList.remove('on'); }
const sgTwin = n => SG.list.find(x => x.kind === 'own' && x.name.toLowerCase() === n.toLowerCase());
function sgCheck() { const n = mfName($('gsName').value), t = n && sgTwin(n); $('gsGo').disabled = !n; $('gsGo').textContent = t ? 'Replace it' : 'Save'; $('gsTwin').textContent = t ? 'You already saved a game with this name. Saving replaces it.' : ''; }
function sgGo() { const n = mfName($('gsName').value); if (!n || !sgPlaying()) return; const t = sgTwin(n); $('gsGo').disabled = true; if (navigator.storage && navigator.storage.persist && window.chrome) navigator.storage.persist().catch(() => { }); // ask the browser not to clear it (others would show a question)
  sgKeep('own', { text: n, key: t && t.key }).then(() => { sgClose(); toast('The game is saved.'); }).catch(e => { console.error(e); $('gsGo').disabled = false; $('gsNote').textContent = 'The browser could not keep the game: its storage is full or switched off.'; }); }
const sgDate = at => new Date(at).toLocaleString(LANG === 'en' ? 'en-GB' : LANG, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
function sgRender() { const save = SG.mode === 'save'; $('gsForm').hidden = $('gsGo').hidden = !save; $('gsList').hidden = save; $('gsTitle').textContent = save ? 'Save this game' : 'Your saved games'; $('gsNew').hidden = save || !R;
  $('gsNote').textContent = save ? 'You can come back to this moment whenever you like. The game also saves itself every few seconds.' : 'Pick a game to go on with it. The one you are playing is saved first.'; if (!save && !R) $('gsNote').textContent = 'Pick a game to go on with it.'; if (save) return;
  const el = $('gsList'); el.innerHTML = ''; if (!SG.list.length) { const p = document.createElement('p'); p.className = 'mfnone'; p.textContent = 'No saved game yet.'; el.appendChild(p); }
  for (const x of SG.list) { const add = (tag, text, raw, to) => { const q = document.createElement(tag); if (raw) q.setAttribute('translate', 'no'); q.textContent = text; to.appendChild(q); return q; }, card = document.createElement('div'), pick = document.createElement('button'); card.className = 'mfcard'; pick.className = 'mfpick'; card.appendChild(pick);
    const im = document.createElement('img'); im.alt = ''; if (/^data:image\/jpeg/.test(x.pic)) im.src = x.pic; pick.appendChild(im); if (x.kind === 'own') add('b', x.name, 1, pick); else add('b', x.kind === 'old' ? 'Before the game was updated' : 'Saved by itself', 0, pick);
    add('small', `${sgWhen(x.day)} · ${x.people} people`, 0, pick); add('small', `${sgDate(x.at)}`, 1, pick); pick.onclick = () => { el.querySelectorAll('button').forEach(b => { b.disabled = true; }); $('gsNote').textContent = 'Opening the game…'; sgOpen(x.key); };
    const del = add('button', SG.del === x.key ? 'Delete for good?' : 'Delete', 0, card); del.className = 'mfdel'; del.onclick = () => { if (SG.del !== x.key) { SG.del = x.key; return sgRender(); } SG.del = null; sgDrop([x.key]).then(sgAll).then(L => { SG.list = L; sgRender(); sgStart(L); }); }; el.appendChild(card); } }
// ---- the opening screen: go on with the last game
function sgStart(L) { const x = L[0]; $('inGo').hidden = $('inGames').hidden = !x; $('inBegin').classList.toggle('primary', !x); $('inBegin').textContent = x ? 'New game' : 'Begin'; if (!x) return; $('inGoB').textContent = 'Continue'; $('inGoS').textContent = `${sgWhen(x.day)} · ${x.people} people`; if (!$('inStart').hidden && document.activeElement === $('inBegin')) $('inGo').focus(); $('inGo').onclick = () => { $('inGo').disabled = true; sgLoad(x.key).then(ok => { if (!ok) $('inGo').disabled = false; }); }; }
function sgInit() {
  $('gsClose').onclick = $('gsCancel').onclick = sgClose; $('gsGo').onclick = sgGo; $('gsName').oninput = sgCheck; $('gsName').onkeydown = e => { if (e.key === 'Enter') sgGo(); }; $('gsNew').onclick = sgNew;
  $('gSave').onclick = sgSave; $('gLoad').onclick = $('inGames').onclick = sgList; $('gNew').onclick = sgNew;
  addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 's' || e.key === 'S')) { e.preventDefault(); if (sgPlaying() && !$('gs').classList.contains('on')) sgSave(); } else if (e.key === 'Escape' && $('gs').classList.contains('on')) { e.stopImmediatePropagation(); sgClose(); } }, true);
  let go = null; try { go = sessionStorage.getItem('anthro.open'); sessionStorage.removeItem('anthro.open'); } catch (e) { } if (go) $('inStart').hidden = true;
  sgAll().then(L => { SG.list = L; sgStart(L); if (go) { sgLoad(go).then(ok => { if (!ok) $('inStart').hidden = false; }); } }).catch(e => console.error(e)); }
if (window.__game) Object.assign(window.__game, { SG, sgKeep, sgAuto, sgAll, sgLoad, sgPack, sgFill, sgShape, game: () => GAME }); // for tests
