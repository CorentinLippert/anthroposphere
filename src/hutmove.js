// ---------------------------------------------------------------- the huts come along
// Nomads take their homes with them. Before a move the player says which huts come (b.hutGo {uid: 1}, kept for the next moves).
// They are really taken down first (homes.js), the whole camp lending a hand; what is still good is carried like everything else
// (load.js), and at the new camp the same huts are raised again on the same side of the fire. What wore out, and the
// lashings that were cut, has to be found again there. A hut of which less than half could be carried is left standing.
// b.hutPack: they are taking them down { to, beyond, uids, kit, tot, day, go }; b.hutKit: the huts they carry, as they stood
const HUT = { least: .5, crew: 8 }; // least: how much of a hut must fit in their arms; crew: how many help at most to take them down
const hutPlan = s => s.isNew ? s.want : s; // how it is, or how it will be once finished
const hutCan = s => s.here && !!hutPlan(s) && !s.strip && !s.burn && !pcOn(hutPlan(s)); // a house in the water, in a tree or in the rock belongs to its place and stays
const hutsHere = b => b.trek ? [] : (b.shelters || []).filter(hutCan);
const hutsTicked = b => hutsHere(b).filter(s => (b.hutGo || {})[s.uid]);
function hutNeed(b, d) { const n = sbNeed(sbSteps({}, d, b.caps, null)); return n; }
const hutCarried = k => k !== 'tie' && !(RAW[k] && (RAW[k].cls === 'stone' || RAW[k].cls === 'clay')); // stones and clay lie everywhere, nobody drags them along
// what the load has to make room for: [{ uid, need, give }], give: what comes free when it is taken down. now: they leave this moment
function hutLoads(b, now) {
  const own = d => { const o = {}, n = hutNeed(b, d); for (const k in n) if (hutCarried(k)) o[k] = n[k]; return o; };
  if (now || b.trek) return (b.hutKit || []).map(d => ({ uid: d.uid, need: own(d), give: {} }));
  if (b.hutPack) return b.hutPack.kit.map(d => { const s = sbById(b, d.uid); return { uid: d.uid, need: own(d), give: s && s.strip ? tdExpect(b, s) : {}, down: 1 }; });
  return hutsTicked(b).map(s => ({ uid: s.uid, need: own(hutPlan(s)), give: tdExpect(b, s) })); }
// which huts really come: on a short move they walk several times, else what they can carry decides
function hutsGoing(R, b, near) { const L = hutsTicked(b); if (near || !L.length) return L; const H = packPlan(R, b).huts; return L.filter(s => H.some(h => h.uid === s.uid)); }
const hutKitOf = (R, b, s) => Object.assign(JSON.parse(JSON.stringify((({ parts, cov, fits }) => ({ parts, cov, fits }))(hutPlan(s)))), { uid: s.uid, sid: s.sid, name: s.name, rot: s.rot || 0, dx: s.x - b.camp % R.S, dy: s.y - ((b.camp / R.S) | 0) });
function hutsDown(R, b, to, beyond, L) {
  b.hutPack = { to, beyond: beyond || null, uids: L.map(s => s.uid), kit: L.map(s => hutKitOf(R, b, s)), tot: 0, day: R.day };
  for (const d of b.hutPack.kit) for (const x of d.fits) { delete x.kiln; delete x.out; }
  for (const s of L) { shTakeDown(R, b, s, true); b.hutPack.tot += s.tot; } if (hutsStill(b)[0]) sbTake(R, b, hutsStill(b)[0]); // one that was only begun has nothing to take down
  msg(R, L.length === 1 ? 'Your people take the hut down to carry it along. They leave when everything is packed.' : `Your people take ${L.length} huts down to carry them along. They leave when everything is packed.`, 'info');
  return 'They take the huts down first, and leave when everything is packed.'; }
const hutsStill = b => (b.shelters || []).filter(s => s.strip && b.hutPack.uids.includes(s.uid));
const hutPieces = b => hutsStill(b).reduce((n, s) => n + s.todo.filter(t => t.st !== 2).length, 0);
// about how long it takes, in ticks: the hands there are, and only by daylight
const hutHands = b => Math.max(1, Math.min(HUT.crew, b.people.filter(p => p.age >= 12 && p.health > .4).length));
function hutTime(b, L) { let w = 0; for (const s of L) w += tdSteps(s, b.caps).reduce((a, t) => a + t.w, 0); return w / (hutHands(b) * .7 * SB.pace * WORK_DAY / TICKS_PER_DAY) * TICKS_PER_DAY / DUSK_TICK; }
function hutCrew(R, b, part = 1) { const team = sbBuilders(b); let n = Math.ceil(hutHands(b) * part) - team.length; for (const p of b.people) if (n > 0 && p.age >= 12 && p.health > .4 && p.mode !== 'order' && !sbAdd(R, b, p, true)) n--; }
// called before the builders' tick
function hutStep(R, b) {
  if (b.trek) return; if (b.hutKit) { const K = b.hutKit; b.hutKit = null; hutsRaise(R, b, K, true); }
  const P = b.hutPack; if (!P) return; const L = hutsStill(b);
  if (L.length) { if (!b.shBuild || !L.some(s => s.uid === b.shBuild.uid)) sbTake(R, b, L[0]); return; }
  if (!nightTick(R)) hutsLeave(R, b); } // nobody sets off in the dark
function hutsLeave(R, b) { const P = b.hutPack; if (!P) return ''; 
  for (const s of hutsStill(b)) { const begun = s.todo.some(t => t.st === 2); if (b.shBuild && b.shBuild.uid === s.uid) sbStop(R, b); if (begun) P.kit.find(d => d.uid === s.uid).half = 1; delete s.strip; s.todo = []; s.tot = 0; s.v = (s.v || 0) + 1; sbRefresh(b, s); } // in a hurry: what still stands stays
  P.kit = P.kit.filter(d => d.half || !sbById(b, d.uid)); P.go = 1; const t = moveCamp(R, b, P.to, P.beyond || undefined); if (b.trek) return t;
  b.hutPack = null; hutsRaise(R, b, P.kit, false); msg(R, `They cannot leave, and put the huts up again. ${t}`, 'warn'); return t; }
function hutsStay(R, b) { const P = b.hutPack; if (!P) return; for (const s of hutsStill(b)) if (s.strip.was) tdUndo(R, b, s); else { if (b.shBuild && b.shBuild.uid === s.uid) sbStop(R, b); delete s.strip; s.isNew = true; s.plan = s.want.parts; s.todo = sbSteps(s, s.want, b.caps, null); s.tot = s.todo.length; s.v = (s.v || 0) + 1; sbRefresh(b, s); } /* it was not finished yet: they go on building */ b.hutPack = null; hutsRaise(R, b, P.kit.filter(d => !sbById(b, d.uid)), false); }
// the same huts again, where they stood around the fire; if the ground is no good there, on the best spot left
function hutsRaise(R, b, K, moved) {
  const cx = b.camp % R.S, cy = (b.camp / R.S) | 0, wait = [], up = []; b.hutGo = b.hutGo || {};
  const set = (d, plan, at) => { const s = sbFound(R, b, { id: d.sid, name: d.name, parts: plan.parts }, plan, at); delete b.hutGo[d.uid]; if (!s) return; s.moved = 1; b.hutGo[s.uid] = 1; up.push(s); };
  for (const d of K) { const x = cx + d.dx, y = cy + d.dy; if (sbWhyNot(R, b, d, x, y)) wait.push(d); else set(d, d, { x, y, rot: d.rot }); }
  for (const d of wait) { const at = sbBest(R, b, d); if (at) set(d, sbTurn(d, at.rot), { x: at.x, y: at.y, rot: d.rot + at.rot }); }
  for (const k in b.hutGo) if (!sbById(b, +k)) delete b.hutGo[k];
  if (moved && up.length) msg(R, up.length === 1 ? 'They put their hut up again, as it stood at the old camp.' : `They put their ${up.length} huts up again, as they stood at the old camp.`, 'good');
  if (up.length < K.length) msg(R, 'There is not enough good ground near the fire for all the huts. What they carried for them lies on the heaps.', 'warn'); }
if (typeof module !== 'undefined') module.exports = { hutStep, hutsStay, hutsLeave };
