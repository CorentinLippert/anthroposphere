// ---------------------------------------------------------------- fire and smoke harm people
// Whoever stands in flames is burnt, whoever breathes smoke for long suffocates, and both can kill. What counts is where somebody really
// is and for how long: while the player watches, the map measures it (scorchui.js) and leaves it in p.fx = { h heat, s smoke }, in ticks
// of full flames. With nobody watching, fhGuess estimates it. A single stride through low flames hurts; staying in a burning forest kills.
// p.smoke: smoke in the lungs, 0 .. 1.6, gone after a few hours of clean air. p.burnt: how bad the burns are, 0 .. 1. Bad burns go on
// draining strength for days: rest, poultices and bandages help. Randomness uses hash2, so the world's dice stay the same.
const FH = { burn: .5, lung: .5, clear: .3, choke: .9, bad: .35, flare: .03 };
const fhFrail = p => p.age < 8 || p.age > 55 ? 1.4 : 1;
const fhBurning = (R, b) => R.fires.length > 0 || (b.shelters || []).some(s => s.burn) || (b.heapFire || []).some(q => R.day - q.day < 3);
// heat and smoke at a spot of the map
function fhAt(R, b, x, y) {
  let h = 0, s = 0; const S = R.S, cx = Math.floor(x), cy = Math.floor(y);
  if (R.fires.length) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const u = cx + dx, v = cy + dy; if (u < 0 || v < 0 || u >= S || v >= S || !R.burn[v * S + u]) continue; const wood = wfWood(R, v * S + u);
    if (!dx && !dy) { h = Math.max(h, wood ? 1.3 : .8); s = Math.max(s, wood ? 1 : .5); continue; }
    const d = Math.hypot(dx > 0 ? cx + 1 - x : dx < 0 ? x - cx : 0, dy > 0 ? cy + 1 - y : dy < 0 ? y - cy : 0), lee = x - u - (y - v) > 0; if (d < .35) h = Math.max(h, .3 * (1 - d / .35)); if (d < 1) s = Math.max(s, (wood ? .6 : .3) * (1 - d) * (lee ? 1 : .4)); } // the smoke drifts to the right of the picture
  for (const q of b.shelters || []) { if (!q.burn) continue; const d = Math.hypot(x - q.x, y - q.y) / SB.m - sbRadius(q); if (d > 2) continue; const hot = Math.min(1, fbArea(b, q) / 4); if (d < 0) { h = Math.max(h, hot); s = Math.max(s, .4 + .6 * hot); } else s = Math.max(s, .4 * hot * (1 - d / 2)); }
  for (const q of b.heapFire || []) if (R.day - q.day < 3 && Math.hypot(x - q.x, y - q.y) < .14) h = Math.max(h, .6);
  return { h, s }; }
// ---- hurt by it. why: 'burn' or 'smoke'. True when they died of it
function fhHurt(R, b, p, dmg, why) {
  const heal = (knows(b, 'bandage') ? .2 : 0) + (knows(b, 'poultice') ? .15 : 0); p.health -= dmg * (why === 'burn' ? 1 - heal : 1); b.harm = Math.min(1, (b.harm || 0) + dmg); if (why === 'burn') p.burnt = Math.min(1, (p.burnt || 0) + dmg * 1.3);
  if (p.health > 0) return false; fhDies(R, b, p, why === 'burn' ? `${nameOf(R, p)} died in the flames.` : `${nameOf(R, p)} suffocated in the smoke.`); return true; }
function fhDies(R, b, p, t) { b.people.splice(b.people.indexOf(p), 1); b.deaths++; b.fireDead = (b.fireDead || 0) + 1; if (typeof ritesOnDeath === 'function') ritesOnDeath(R, b, p); b.griefUntil = R.day + 120; msg(R, t, 'bad'); }
// nobody is watching: who was near the flames, and for how long
function fhGuess(R, b) {
  const S = R.S, give = (p, h, s) => { const e = p.fx = p.fx || { h: 0, s: 0 }; e.h += h; e.s += s; }, die = (p, q) => hash2(p.id * 3 + q, R.day, 2301), at = b.trek ? trekTile(R, b) : b.camp, beside = nbrs8(R, at).filter(j => R.burn[j]).length;
  if (R.burn[at]) { for (const p of b.people) if (die(p, 1) < (b.trek ? .5 : .25)) give(p, .15 + .6 * die(p, 2), .5); } else if (beside) for (const p of b.people) if (die(p, 1) < .02 * beside) give(p, .1 + .3 * die(p, 2), .4);
  if (b.trek) return; const n = R.fires.filter(f => dist(R, f.idx, at) <= 6).length; if (n) for (const p of b.people) if (['forage', 'hunt', 'gather', 'fish'].includes(p.role) && die(p, 3) < .003 * Math.min(12, n)) give(p, .2 + .6 * die(p, 4), .4); }
// once a tick: what the flames and the smoke did to everybody
function fhStep(R, b) {
  const any = fhBurning(R, b); if (any && !(R.day - (R.fireEyes == null ? -99 : R.fireEyes) <= 1)) fhGuess(R, b); const burnt = [], choke = [], med = medCount(b); let at = null;
  const tell = (p, L, k) => { const o = p.fhTold = p.fhTold || {}; if (R.day - (o[k] == null ? -99 : o[k]) < TICKS_PER_DAY) return; o[k] = R.day; L.push(nameOf(R, p)); if (p.v && !at) at = p.v; };
  for (const p of b.people.slice()) { const e = p.fx, fr = fhFrail(p); if (e) delete p.fx;
    if (any && p.v && p.v.beat === R.day && hash2(p.id, R.day, 2302) < FH.flare) { p.health -= .03; p.burnt = Math.min(1, (p.burnt || 0) + .12); tell(p, burnt, 'b'); } // a gust while they beat at the flames
    if (e && e.h > .08) { if (fhHurt(R, b, p, Math.min(1.2, e.h) * FH.burn * (.7 + .6 * hash2(p.id, R.day, 2303)) * fr, 'burn')) continue; tell(p, burnt, 'b'); if (p.ord && p.ord.kind === 'rest') p.ord.day = R.day; }
    if (e && e.s > .05) p.smoke = Math.min(1.6, (p.smoke || 0) + Math.min(1.2, e.s) * FH.lung * fr); else if (p.smoke) { p.smoke -= FH.clear; if (p.smoke <= 0) delete p.smoke; }
    if (p.smoke > FH.choke) { if (fhHurt(R, b, p, .1 + .35 * (p.smoke - FH.choke), 'smoke')) continue; tell(p, choke, 's'); }
    if (p.burnt) { const rest = p.ord && p.ord.kind === 'rest' ? 1 : 0; if (p.burnt > FH.bad) { p.health -= .02 * (p.burnt - FH.bad) * (1 - .25 * med) * (rest ? .6 : 1); if (p.health <= 0) { fhDies(R, b, p, `${nameOf(R, p)} did not survive the burns.`); continue; } } p.burnt -= .004 * (1 + .5 * med + rest); if (p.burnt <= 0) delete p.burnt; } }
  if (burnt.length) msg(R, `The fire burnt ${burnt.join(', ')}.`, 'bad'); if (choke.length) msg(R, `The smoke is choking ${choke.join(', ')}.`, 'bad');
  if (at && !(b.alarm && R.day - b.alarm.day < 20)) b.alarm = { day: R.day, uid: 0, x: at.x, y: at.y }; }
// the sleepers in a building that catches fire at night. Somebody on watch wakes most of them in time
function fhSleepers(R, b, s, m) {
  const L = sleepersIn(b, s).slice(), quick = burnOf(m)[1] > .35 ? 1 : .5, late = b.trek || !watchers(R, b).length ? 1 : .5; let hurt = 0, dead = 0;
  for (const p of L) { const r = hash2(p.id, R.day, 953), v = hash2(p.id, R.day, 954), worst = r < .1 * quick * late * fhFrail(p); if (r >= .3 * quick) continue; if (worst) p.smoke = Math.min(1.6, (p.smoke || 0) + .9);
    if (fhHurt(R, b, p, worst ? (.45 + .7 * v) * fhFrail(p) : .08 + .2 * v, worst && v > .5 ? 'smoke' : 'burn')) { dead++; continue; } hurt++; lifeLog(R, p, `Ran out of ${sbName(s)} while it burned, and got hurt.`); }
  if (dead) msg(R, 'Not everyone got out of the burning building.', 'bad'); else if (hurt) msg(R, hurt === 1 ? 'Everyone ran out. One of them was hurt by the flames.' : `Everyone ran out. ${hurt} of them were hurt by the flames.`, 'bad'); }
// a way that keeps clear of the fire: not beside it if that can be helped, never through it
function fhHot(R) { const m = new Uint8Array(R.N); for (const f of R.fires) if (R.burn[f.idx]) { m[f.idx] = 1; for (const j of nbrs8(R, f.idx)) m[j] = 1; } return m; }
function fhRoute(R, from, to) { return R.burn[to] ? null : routeTiles(R, from, to, fhHot(R)) || routeTiles(R, from, to, R.burn); }
// ---- the band on the move: round the fire if there is a way, else they stop in front of it, and back away when it comes closer
function fhTrek(R, b) {
  const T = b.trek; T.hold = 0; if (!R.fires.length) return false; const k = Math.min(T.path.length - 1, Math.floor(T.k)), at = T.path[k], end = T.path[T.path.length - 1]; if (k >= T.path.length - 1 || !T.path.slice(k + 1, k + 8).some(i => R.burn[i] || nbrs8(R, i).some(j => R.burn[j]))) return false;
  const say = (w, t) => { if (T.said === w) return; T.said = w; msg(R, t, 'warn'); }, P = fhRoute(R, at, end);
  if (P && P.length <= (T.path.length - k) * 2.5 + 10) { if (P.some((i, n) => i !== T.path[k + 1 + n])) say('round', 'Fire on the way. The band goes round it.'); T.path = T.path.slice(0, k + 1).concat(P); return false; }
  if (!T.path.slice(k + 1, k + 3 + Math.ceil(T.v)).some(i => R.burn[i])) return false; // still a little way to go
  say('wait', 'The fire bars the way. The band waits until it has burnt out.'); T.hold = 1; const back = Math.max(0, Math.floor(T.k - T.v)); if (nbrs8(R, at).some(j => R.burn[j]) && !R.burn[T.path[back]]) T.k = Math.max(0, T.k - T.v); return true; }
// words for somebody's card
const fhWord = p => p.smoke > FH.choke ? 'Choking on the smoke.' : p.burnt > FH.bad ? 'Badly burnt. Rest and care keep the wounds from getting worse.' : p.burnt > .05 ? 'Has burns that are healing.' : p.smoke > .3 ? 'Coughing from the smoke.' : '';
