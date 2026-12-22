// ------------------------------------------------------------- methods kept in a file: carried from one game to another
// A method in a file is only its drawing: the pictures, the place, and which results the player has already watched.
// Nobody in the new band knows it. Someone has to do it for real first, with materials the band has gathered,
// and the council decides as for any other method. Everything read from a file is checked, since it may come from anyone.
const MF_KIND = 'anthroposphere-methods', MF_MAX = { bytes: 2e6, methods: 200, steps: 24, objs: 30, strokes: 30, pts: 80 };
const mfNum = (v, lo, hi) => typeof v === 'number' && isFinite(v) ? clamp(v, lo, hi) : null;
const mfDrawn = t => t.steps.some(s => s.objs.length);
function mfRefOk(ref) { if (typeof ref !== 'string') return false; if (ref === 'air' || /^o:\d{1,2}(\.\d{1,2})?$/.test(ref)) return true;
  const m = /^([a-z:]+?)(#\d{1,3})?$/i.exec(ref); if (!m) return false; const k = m[1];
  return k === 'fire' || k === 'water' || k === 'food:roots' || TQ_HEAPS.includes(k) || (k.startsWith('f:') && Object.prototype.hasOwnProperty.call(FINDS, k.slice(2))); }
// one picture, rebuilt field by field; null when something in it does not exist in this version of the game
function mfStep(s) {
  if (!s || !Array.isArray(s.objs) || s.objs.length > MF_MAX.objs) return null; const st = { objs: [] };
  const vec = (v, m) => { if (!v) return null; const dx = mfNum(v.dx, -m, m), dy = mfNum(v.dy, -m, m); return dx === null || dy === null ? null : { dx, dy }; };
  for (const o of s.objs) { if (!o || !mfRefOk(o.ref)) return null; const x = mfNum(o.x, 0, TQ_PW), y = mfNum(o.y, 0, TQ_PH); if (x === null || y === null) return null;
    const c = { ref: o.ref, x, y, a: mfNum(o.a, -7, 7) || 0 }, mv = vec(o.mv, 400), pr = vec(o.pr, 90), tn = mfNum(o.tn, -12, 12); if (mv) c.mv = mv; if (tn) c.tn = tn; if (pr) c.pr = pr; if (o.hold) c.hold = 1; st.objs.push(c); }
  if (Array.isArray(s.g)) { if (s.g.length > MF_MAX.strokes) return null; const gs = [];
    for (const q of s.g) { if (!q || !['twist', 'wrap', 'weave', 'dig'].includes(q.k) || !Array.isArray(q.pts) || q.pts.length < 2 || q.pts.length > MF_MAX.pts) return null;
      const pts = q.pts.map(p => Array.isArray(p) ? [mfNum(p[0], -50, TQ_PW + 50), mfNum(p[1], -50, TQ_PH + 50)] : [null, null]); if (pts.some(p => p[0] === null || p[1] === null)) return null; gs.push({ k: q.k, pts }); }
    if (gs.length) st.g = gs; }
  if (s.dur === 2 || s.dur === 3) st.dur = s.dur;
  if (Array.isArray(s.at)) { const x = mfNum(s.at[0], TQ_VW / 2, TQ_DW - TQ_VW / 2), y = mfNum(s.at[1], TQ_VH / 2, TQ_DH - TQ_VH / 2); if (x !== null && y !== null) st.at = [x, y]; }
  return st; }
function mfMethod(m) { if (!m || !Array.isArray(m.steps) || !m.steps.length || m.steps.length > MF_MAX.steps) return null; const steps = m.steps.map(mfStep); if (steps.includes(null) || !mfDrawn({ steps })) return null;
  const t = { steps, place: m.place === 'stone' ? 'stone' : 'ground', seen: Array.isArray(m.seen) ? [...new Set(m.seen.filter(i => Number.isInteger(i) && i >= 0 && i < steps.length))] : [], done: !!m.done };
  try { tqSim(null, t, { ideal: true }); } catch (e) { return null; } return t; }
const mfKey = t => JSON.stringify([t.place, t.steps.map(s => { const c = mfStep(s); if (c) delete c.at; return c; })]); // the same method, wherever its sketches sit on the drawing
// the text of a file holding these methods. The name is only there for people who open the file; the game works it out again
function mfWrite(b, ts) { return JSON.stringify({ kind: MF_KIND, version: 1, methods: ts.map(t => ({ name: tqTitle(b, t), place: t.place, done: !!t.who || !!t.fromDone, seen: [...tqSeen(t)], steps: t.steps })) }, null, 1); }
// { list, bad } or { why }
function mfRead(text) { let d; try { d = JSON.parse(text); } catch (e) { return { why: 'file' }; } if (!d || d.kind !== MF_KIND || !Array.isArray(d.methods)) return { why: 'file' };
  const all = d.methods.slice(0, MF_MAX.methods), list = all.map(mfMethod).filter(Boolean); return list.length ? { list, bad: d.methods.length - list.length } : { why: d.methods.length ? 'version' : 'empty' }; }
function mfTake(R, b, m) { const t = newTech(b, JSON.parse(JSON.stringify(m.steps)), { place: m.place, touch: tqDay(R), from: 'file', fromDone: m.done }); if (m.seen.length) { t.seenV = JSON.stringify(t.steps); t.seenS = m.seen.slice(); } return t; }
// ---------------------------------------------------------------- the picker: the same cards for saving and for bringing in
const MF = { mode: null, list: [], on: new Set(), bad: 0 };
function mfIcon(g, into) { g.strokeStyle = '#efe6d0'; g.lineWidth = 2.2; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(5, 16); g.lineTo(5, 23); g.lineTo(23, 23); g.lineTo(23, 16); g.stroke();
  g.strokeStyle = '#f2a43a'; g.beginPath(); g.moveTo(14, 4); g.lineTo(14, 17); if (into) { g.moveTo(9, 12); g.lineTo(14, 17); g.lineTo(19, 12); } else { g.moveTo(9, 9); g.lineTo(14, 4); g.lineTo(19, 9); } g.stroke(); }
function mfOpen(mode, list, bad) { const b = R.band; if (tqAnim) tqAnim.stop = 1; MF.mode = mode; MF.list = list; MF.bad = bad || 0; const have = new Set(b.techs.map(mfKey));
  MF.here = list.map(t => mode === 'in' && have.has(mfKey(t))); MF.on = new Set(list.map((t, i) => i).filter(i => !MF.here[i])); $('toast').style.display = 'none'; $('mf').classList.add('on'); mfRender(); }
function mfClose() { $('mf').classList.remove('on'); MF.mode = null; MF.list = []; renderTech(); }
function mfRender() { const b = R.band, into = MF.mode === 'in';
  $('mfTitle').textContent = into ? 'Bring in methods from a file' : 'Save methods to a file';
  $('mfNote').textContent = into ? 'You can change these methods here like any other. The band still has to gather the materials, and someone has to do a method for real before anyone knows it.' : 'Open this file in another game to use the same methods there, or send it to a friend.';
  $('mfBad').textContent = !MF.bad ? '' : MF.bad === 1 ? 'One method in this file could not be read and was left out.' : `${MF.bad} methods in this file could not be read and were left out.`;
  const el = $('mfList'); el.innerHTML = '';
  MF.list.forEach((t, i) => { const out = tqSim(b, t, { ideal: true }), seen = into ? new Set(t.seen) : tqSeen(t), known = tqAllSeenBefore(seen, t.steps.length), done = into ? t.done : !!t.who || !!t.fromDone;
    const card = document.createElement('button'); card.className = 'mfcard' + (MF.on.has(i) ? ' on' : ''); card.setAttribute('aria-pressed', MF.on.has(i));
    const cv = document.createElement('canvas'); card.appendChild(cv); tqDrawing(cv, t, out, -1, seen); cv.style.aspectRatio = `${TQ_DW} / ${Math.min(TQ_DH, Math.max(...t.steps.map((s, k) => tqSpot(t, k)[1])) + TQ_VH / 2 + 16)}`; // only the part that is drawn on
    const name = document.createElement('b'); name.textContent = known ? tqTitle(b, { name: t.who ? t.name : null, steps: t.steps, place: t.place }) : 'Not watched to the end yet'; card.appendChild(name);
    const mats = document.createElement('span'); mats.className = 'mfmats'; for (const k in out.uses) { const n = out.uses[k], lack = tqHave(b, k) < n, m = document.createElement('span'); m.className = into && lack ? 'lack' : ''; m.title = k === 'fire' ? 'the camp fire' : k === 'water' ? 'water' : itemName(k);
      if (k === 'fire' || k === 'water') { const c = document.createElement('canvas'); c.width = c.height = 52; c.style.width = c.style.height = '26px'; const g = c.getContext('2d'); g.translate(26, k === 'fire' ? 32 : 28); g.scale(.6, .6); tqBody(g, { mat: k, shape: 'whole', id: k, mass: 1 }, 0, 0, 0); m.appendChild(c); } else { m.appendChild(iconCanvas(k, 26)); const x = document.createElement('i'); x.textContent = n; m.appendChild(x); } mats.appendChild(m); } card.appendChild(mats);
    const tag = document.createElement('small'); tag.textContent = MF.here[i] ? 'Already in this game' : done ? '' : 'Never done for real yet'; card.appendChild(tag);
    card.onclick = () => { MF.on.has(i) ? MF.on.delete(i) : MF.on.add(i); card.classList.toggle('on', MF.on.has(i)); card.setAttribute('aria-pressed', MF.on.has(i)); mfCount(); }; el.appendChild(card); });
  mfCount(); }
function mfCount() { const n = MF.on.size, go = $('mfGo'); go.disabled = !n; go.textContent = MF.mode === 'in' ? 'Bring them in' : 'Save the file'; $('mfAll').textContent = n === MF.list.length ? 'Choose none' : 'Choose all'; $('mfN').textContent = `${n} / ${MF.list.length}`; }
function mfGo() { const b = R.band, ts = [...MF.on].sort((x, y) => x - y).map(i => MF.list[i]); if (!ts.length) return;
  if (MF.mode === 'out') { const a = document.createElement('a'), d = new Date(), two = v => String(v).padStart(2, '0'); a.href = URL.createObjectURL(new Blob([mfWrite(b, ts)], { type: 'application/json' })); a.download = `anthroposphere-methods-${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}.json`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); mfClose(); return toast('The file is in your downloads.'); }
  const made = ts.map(m => mfTake(R, b, m)); ui.tq.id = made[0].id; ui.tq.sel = 0; ui.tq.run = null; mfClose(); toast(made.length === 1 ? 'The method is on the bench. Nobody in the band knows it yet: let someone try it.' : `${made.length} methods are on the bench. Nobody in the band knows them yet: let someone try them.`); }
function mfPicked(file) { if (!file) return; const bad = why => toast({ file: 'This file holds no methods from this game.', empty: 'There are no methods in this file.', version: 'None of the methods in this file could be read by this version of the game.', big: 'This file is too big to be a methods file.' }[why]);
  if (file.size > MF_MAX.bytes) return bad('big'); file.text().then(s => { if (!R || !R.band || !$('tq').classList.contains('on')) return; const r = mfRead(s); r.why ? bad(r.why) : mfOpen('in', r.list, r.bad); }, () => bad('file')); }
function mfInit() { for (const [id, into] of [['tqOut', 0], ['tqIn', 1]]) { const c = document.createElement('canvas'); c.width = c.height = 56; c.style.width = c.style.height = '28px'; const g = c.getContext('2d'); g.scale(2, 2); mfIcon(g, into); $(id).appendChild(c); }
  $('tqOut').onclick = () => { const ts = R.band.techs.filter(mfDrawn); ts.length ? mfOpen('out', ts) : toast('There is no method to save yet: lay something on the bench first.'); };
  $('tqIn').onclick = () => { $('mfFile').value = ''; $('mfFile').click(); }; $('mfFile').onchange = e => mfPicked(e.target.files[0]);
  $('mfClose').onclick = $('mfCancel').onclick = mfClose; $('mfGo').onclick = mfGo; $('mfAll').onclick = () => { MF.on = MF.on.size === MF.list.length ? new Set() : new Set(MF.list.map((t, i) => i)); mfRender(); }; }
if (window.__game) Object.assign(window.__game, { mfRead, tqMarkSeen }); // for tests
