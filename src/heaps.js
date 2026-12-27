// ---------------------------------------------------------------- moving a heap to another place at camp
// The player says where a heap should lie; the people carry it there, one armful each time, back and forth. Until the last
// load has been carried there are two heaps. The stock itself (b.items, b.food) never changes: this only says where it lies.
// b.heapPos: the places the player chose at this camp, { camp, at: { stick: [u, v] } }, in tiles from the corner of the camp's square.
// b.heapMv: what is on its way, { stick: { old: [{ u, v, n }], trips, took, hold } }. An order of kind 'haul' (villagers.js) has
// k (which material) and n (how much of it is in their arms); its walking is in heapsui.js.
const HEAP_CREW = 3; // at most so many go by themselves
const heapSpotOf = (b, k) => b.heapPos && b.heapPos.camp === b.camp ? b.heapPos.at[k] || null : null;
const heapMvOf = (b, k) => heapSpotOf(b, k) && b.heapMv ? b.heapMv[k] || null : null;
const heapCrew = (b, k) => b.people.filter(p => p.ord && p.ord.kind === 'haul' && p.ord.k === k);
const heapSize = n => n >= 27 ? .32 : n >= 13 ? .27 : n >= 6 ? .22 : .17; // how much ground it covers, in tiles
const heapLies = (b, k) => Math.max(0, thingN(b, k) - keptOf(b, k)); // what lies in the open, not in a building
// how the n of a heap is shared out: what still waits at its old places, what is being carried, what lies at the new one
function heapShare(b, k, n) { const M = heapMvOf(b, k); if (!M) return { old: [], held: 0, now: n };
  const held = Math.min(n, heapCrew(b, k).reduce((s, p) => s + (p.ord.n || 0), 0)); let left = n - held; const old = M.old.map(o => { const q = Math.min(o.n, left); left -= q; return { o, u: o.u, v: o.v, n: q }; }); return { old, held, now: left }; }
// from: where it lies now. Returns '' or why nobody can go
function heapMove(R, b, k, from, to, who) {
  if (b.trek) return 'They are still walking. Wait until they have made camp.';
  if (!b.heapPos || b.heapPos.camp !== b.camp) { b.heapPos = { camp: b.camp, at: {} }; b.heapMv = {}; } if (!b.heapMv) b.heapMv = {};
  const S = heapShare(b, k, heapLies(b, k)), M = b.heapMv[k] || { old: [], trips: 0, took: 0 }; for (const s of S.old) s.o.n = s.n;
  if (S.now >= .5 && Math.hypot(from[0] - to[0], from[1] - to[1]) > .02) M.old.push({ u: from[0], v: from[1], n: S.now });
  M.old = M.old.filter(o => o.n > 0 && Math.hypot(o.u - to[0], o.v - to[1]) > .3); // carried back to where a part of it still lies
  M.hold = false; b.heapPos.at[k] = to; if (!M.old.length && !S.held) { delete b.heapMv[k]; return ''; } b.heapMv[k] = M;
  let why = ''; for (const p of who || []) if (!(p.ord && p.ord.kind === 'haul' && p.ord.k === k)) why = giveOrder(R, b, p, { kind: 'haul', k, idx: -1, n: 0 }) || why;
  if (!heapCrew(b, k).length) heapHands(R, b, k); return heapCrew(b, k).length ? '' : why || 'Everybody is busy. They will move it as soon as someone has their hands free.'; }
// those who can best be spared go: whoever has nothing to do first, and who is near
function heapHands(R, b, k) { const M = heapMvOf(b, k); if (!M || M.hold) return; const left = M.old.reduce((s, o) => s + o.n, 0); if (left <= 0) return;
  assignRoles(b); const rank = { idle: 0, craft: 1, gather: 1.5, forage: 2, fish: 2.5, hunt: 3.5, fire: 4 }, cx = b.camp % R.S + .5, cy = ((b.camp / R.S) | 0) + .5, far = p => p.v ? Math.min(6, Math.hypot(p.v.x - cx, p.v.y - cy)) : 0;
  const L = b.people.filter(p => p.age >= 12 && p.health > .5 && !p.ord && !(p.v && p.v.mt)).map(p => [(rank[p.role] || 0) + (p.mode === 'pin' ? 2 : 0) + far(p) * .6, p]).sort((x, y) => x[0] - y[0] || x[1].id - y[1].id).map(q => q[1]); if (!L.length) return;
  const n = clamp(Math.ceil(left / armful(b, k, L[0]) / 3), 1, HEAP_CREW); for (const p of L.slice(0, n)) giveOrder(R, b, p, { kind: 'haul', k, idx: -1, n: 0 }); }
// one armful up from the old heap; false when there is nothing left to fetch
function heapTake(R, b, p) { const o = p.ord, M = heapMvOf(b, o.k); if (!M) return false; const S = heapShare(b, o.k, heapLies(b, o.k)); for (const s of S.old) s.o.n = s.n;
  const s = M.old.find(q => q.n > 0); if (!s) return false; let n = Math.min(s.n, armful(b, o.k, p)); if (s.n - n < .5) n = s.n; s.n -= n; M.old = M.old.filter(q => q.n > 0); o.n = n; return true; }
function heapPut(R, b, p) { const o = p.ord, n = o.n || 0, M = heapMvOf(b, o.k); o.n = 0; if (M && n > 0) { M.trips++; M.took += n; xp(p, 'gather', .05 * xpMult(p, 'gather')); } return n; }
// somebody with a load is called away: it goes back on the heap it came from (called by endOrder)
function heapDrop(b, o) { const M = heapMvOf(b, o.k); if (M && o.n > 0) { if (M.old.length) M.old[0].n += o.n; else if (o.at) M.old.push({ u: o.at[0], v: o.at[1], n: o.n }); } o.n = 0; }
function heapStop(R, b, k) { const M = heapMvOf(b, k); for (const p of heapCrew(b, k)) endOrder(R, b, p, true); if (M) M.hold = true; } // it stays where it is, in two heaps if need be
// every tick: a heap that is used up is not moved any more, and one that nobody carries gets new hands
function heapStep(R, b) {
  if (b.heapPos && (b.trek || b.heapPos.camp !== b.camp)) { b.heapPos = null; b.heapMv = {}; }
  for (const p of b.people) if (p.ord && p.ord.kind === 'haul' && !heapMvOf(b, p.ord.k)) { p.ord.n = 0; endOrder(R, b, p, true); }
  for (const k in b.heapMv || {}) { const M = b.heapMv[k], S = heapShare(b, k, heapLies(b, k)); for (const s of S.old) s.o.n = s.n; M.old = M.old.filter(o => o.n >= .01); const C = heapCrew(b, k);
    if (!M.old.length && !C.some(p => p.ord.n > 0)) { for (const p of C) endOrder(R, b, p, true); delete b.heapMv[k]; } else if (!C.length && !M.hold) heapHands(R, b, k); } }
if (typeof module !== 'undefined') module.exports = { heapMove, heapStep, heapShare };
