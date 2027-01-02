// ---------------------------------------------------------------- who sleeps where, and taking a building down again
// Bedding goes into the buildings as far as there is room: every place in a building is a bed, two things kept inside take the
// room of one. Families stay together; small children with their mothers and the old come in first. Whoever finds no place
// sleeps beside the fire. p.home is the building (its uid) a person sleeps in, 0 for outside.
//
// A building is taken apart in the opposite order from how it was raised: the covers first, from the top, then the frame. What is
// still good goes back to the heaps; worn straw and cut lashings stay on the ground and rot there, so no matter is lost.
// s.strip = { day, was {parts, cov, fits}: how it stood when they began (null for one that was never finished), back {item: n} }
const bedRooms = b => (b.shelters || []).filter(s => s.here && !s.strip && !s.burn && s.places > 0);
function homeOrder(b) { // who comes in first
  const kids = new Set(b.people.filter(p => p.age < 6 && p.mother != null).map(p => p.mother)), v = p => p.age < 12 ? 0 : kids.has(p.id) ? 1 : p.age >= 55 ? 2 : 3;
  return b.people.slice().sort((x, y) => v(x) - v(y) || y.age - x.age || x.id - y.id); }
function homesStep(R, b) {
  const L = bedRooms(b), sig = [b.people.map(p => p.id).join(), L.map(s => s.uid + ':' + s.places).join(), R.day % (TICKS_PER_DAY * 20) === 0].join('|'); if (sig === b.homeSig) return; b.homeSig = sig;
  const free = new Map(L.map(s => [s.uid, s.places])), room = L.reduce((n, s) => n + s.places, 0), inn = homeOrder(b).slice(0, room), wait = []; for (const p of b.people) if (!inn.includes(p)) p.home = 0;
  for (const p of inn) if (p.home && free.get(p.home) > 0) free.set(p.home, free.get(p.home) - 1); else { p.home = 0; wait.push(p); } // nobody moves without a reason
  const kin = (p, q) => p.partner === q.id || q.partner === p.id || p.mother === q.id || q.mother === p.id || (p.mother != null && p.mother === q.mother);
  while (wait.length) { const p = wait[0], fam = [p]; for (const q of fam) for (const r of wait) if (!fam.includes(r) && kin(q, r)) fam.push(r);
    const near = b.people.find(q => q.home && free.get(q.home) > 0 && fam.some(r => kin(r, q))), open = L.filter(s => free.get(s.uid) > 0).sort((x, y) => { const f = free.get(x.uid), g = free.get(y.uid), n = fam.length; return (g >= n) - (f >= n) || (f >= n ? f - g : g - f); }); // with their own people, else the smallest that holds them all, else where most fit
    const to = near ? near.home : open[0].uid; for (const q of fam.slice(0, free.get(to))) { q.home = to; free.set(to, free.get(to) - 1); wait.splice(wait.indexOf(q), 1); } } }
const homeOf = (b, p) => p.home ? sbById(b, p.home) : null;
const sleepersIn = (b, s) => b.people.filter(p => p.home === s.uid);
const sleepersOut = b => b.people.filter(p => !homeOf(b, p) || !homeOf(b, p).here);
// ------------------------------------------------------------------ taking it down
const TD_STEP = { strip: 1, pull: 1, unfit: 1 };
const TD_KEEP = { hide: .9, bark: .6, reed: .5, grass: .5, stick: .7, pole: .95 }; // how much of a whole cover can be used again; made things hold together better
const tdKeep = m => TD_KEEP[m] || .85;
const tdItem = p => p.k === 'log' ? 'log' : p.k === 'ridge' ? p.m || 'pole' : 'pole';
function tdSteps(s, caps) { const out = [];
  for (const t of sbSteps({}, { parts: s.parts, cov: s.cov, fits: s.fits }, caps)) { const ph = 20 - t.ph; if (t.t === 'cov') { const f = shFrameFace(s, caps, t.key); out.push({ t: 'strip', key: t.key, m: t.m, n: t.n, w: .07 * t.n, ph: ph - (f ? f.mid[2] * .1 : 0) }); } else if (t.t === 'part') out.push({ t: 'pull', id: t.p.id, w: t.p.k === 'tie' ? .08 : t.w * .5, ph }); else if (t.t === 'fit') out.push({ t: 'unfit', x: s.fits.find(x => x === t.f || (x.f === t.f.f && x.x === t.f.x && x.y === t.f.y)), w: t.w * .4, ph: 9 }); }
  return out.map(t => Object.assign({ st: 0, need: {} }, t)).sort((a, c) => a.ph - c.ph); }
let TDF = null; function shFrameFace(s, caps, key) { const k = s.uid + '|' + (s.v || 0) + '|' + s.parts.length; if (!TDF || TDF.k !== k) TDF = { k, F: shFrame({ parts: s.parts, cov: s.cov }, caps).faces }; return TDF.F.find(f => f.key === key); }
// what comes of one step: [item, how many good ones, how many went into it]
function tdYield(s, t) { if (t.t === 'strip') return [t.m, t.n * sbHeld(s, t.key) * tdKeep(t.m), t.n]; if (t.t === 'pull') { const p = s.parts.find(p => p.id === t.id); if (!p || p.k === 'tie') return null; return [tdItem(p), (s.down || {})[t.id] === 2 ? 0 : 1, 1]; } return null; }
const tdStones = (x) => { const T = x && fitOf(x.f), n = {}; if (T) for (const k in T.need) if (RAW[k] && RAW[k].cls === 'stone') n[k] = T.need[k]; return n; };
const tdBrought = s => (s.todo || []).filter(t => t.have && t.st !== 2 && !TD_STEP[t.t]).flatMap(t => Object.entries(t.need).filter(([k]) => k !== 'tie')); // lies there, not used yet
function tdExpect(b, s) { const n = {}, add = (k, v) => { n[k] = (n[k] || 0) + v; }; for (const t of tdSteps(s, b.caps)) { const y = tdYield(s, t); if (y) add(y[0], y[1]); if (t.t === 'unfit') for (const [k, v] of Object.entries(tdStones(t.x))) add(k, v); } for (const [k, v] of tdBrought(s)) add(k, v); for (const k in n) if ((n[k] = Math.round(n[k])) < 1) delete n[k]; return n; }
// n of k go from the building back to the heap; the rest of what it was made of (all: how many went in) stays on the ground
function tdGive(R, b, s, k, n, all) { const c = itemC(b, k); n = RAW[k] || b.designs[k] ? Math.floor(n) : 0; if (c > 0) n = Math.min(n, Math.floor(s.C / c + 1e-6)); if (n > 0) { const C = Math.min(s.C, n * c); s.C -= C; b.C -= C; addItem(b, k, n); if (s.strip) s.strip.back[k] = (s.strip.back[k] || 0) + n; } tdRot(R, b, s, Math.max(0, all - n) * c); }
function tdRot(R, b, s, C) { C = Math.min(C, s.C); if (!(C > 0)) return; s.C -= C; b.C -= C; R.litC[s.tile] += C; }
const tdWhyNot = (R, b, s) => !shNear(R, s, b.camp) || b.trek ? 'That shelter stands at another camp.' : s.burn ? 'It is burning!' : s.strip ? 'They are already taking it down.' : '';
function shTakeDown(R, b, s, quiet) { // quiet: they pack the camp (hutmove.js)
  const why = tdWhyNot(R, b, s); if (why) return why; const nm = sbName(s), fresh = s.isNew; if (b.shBuild && b.shBuild.uid === s.uid) sbStop(R, b);
  const extra = tdBrought(s); s.strip = { day: R.day, was: fresh ? null : JSON.parse(JSON.stringify({ parts: s.parts, cov: s.cov, fits: s.fits })), back: {} }; for (const [k, n] of extra) tdGive(R, b, s, k, n, n);
  b.shDesigns = shDesigns(b).filter(d => d.ext !== s.uid); s.isNew = s.ext = false; s.plan = s.bring = null; s.todo = tdSteps(s, b.caps); s.tot = s.todo.length; s.v = (s.v || 0) + 1;
  if (!s.todo.length) { tdGone(R, b, s); if (!quiet) msg(R, !fresh && pcOn(s) === 'rock' ? `Your people fill in ${nm}.` : `Your people gave up building ${nm}.`, 'info'); return ''; }
  sbRefresh(b, s); homesStep(R, b); sbTake(R, b, s); /* what else is being built waits, and may use what comes free */ if (!quiet) msg(R, `Your people start taking down ${nm}, the covers first.`, 'info'); return ''; }
// they put back what they took off
function tdUndo(R, b, s) { const T = s.strip; if (!T || !T.was) return 'It was never finished.'; if (s.burn) return 'It is burning!'; if (b.shBuild && b.shBuild.uid === s.uid) sbStop(R, b); delete s.strip;
  const D = T.was, gone = D.fits.filter(x => fitOf(x.f) && !s.fits.some(y => y.f === x.f && y.x === x.x && y.y === x.y)).map(x => { x = Object.assign({}, x); delete x.kiln; return x; }); s.todo = sbSteps(s, { parts: D.parts, cov: D.cov, fits: s.fits.concat(gone) }, b.caps, null); s.tot = s.todo.length; s.v = (s.v || 0) + 1; sbRefresh(b, s); homesStep(R, b); if (s.todo.length) sbQueue(R, b, s); return ''; }
function tdDone(R, b, s, t) {
  if (t.t === 'strip') { const [m, good, all] = tdYield(s, t), L = s.cov[t.key]; tdGive(R, b, s, m, good + hash2(s.todo.indexOf(t), s.uid, 541), all); if (L) { L.pop(); if (!L.length) { delete s.cov[t.key]; delete s.fc[t.key]; } } }
  else if (t.t === 'pull') { const y = tdYield(s, t); if (y) tdGive(R, b, s, ...y); s.parts = s.parts.filter(p => p.id !== t.id); delete s.down[t.id]; }
  else if (t.t === 'unfit') { const x = s.fits.find(x => x.f === t.x.f && x.x === t.x.x && x.y === t.x.y); for (const [k, n] of Object.entries(tdStones(t.x))) tdGive(R, b, s, k, n, n); if (x) { s.fits = s.fits.filter(q => q !== x); if (x.kiln) b.kilns = b.kilns.filter(k => k.id !== x.kiln); } }
  s.v = (s.v || 0) + 1; sbRefresh(b, s); }
function tdGone(R, b, s) { tdRot(R, b, s, s.C); b.shelters = b.shelters.filter(x => x !== s); homesStep(R, b); }
function tdFinish(R, b, s) { const T = s.strip, L = Object.entries(T.back).map(([k, n]) => `${Math.round(n)} × ${itemName0(b, k).toLowerCase()}`).join(', '); sbStop(R, b); tdGone(R, b, s); if (b.hutPack && b.hutPack.uids.includes(s.uid)) return;
  msg(R, `${sbCapit(sbName(s))} is taken down.${L ? ` Back on the heaps: ${L}.` : ''}`, 'good'); }
if (typeof module !== 'undefined') module.exports = { homesStep, shTakeDown, tdUndo };
