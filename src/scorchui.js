// ---------------------------------------------------------------- people and fire on the map (rules in scorch.js)
// Nobody walks into flames of their own will: they go round, or wait. Whoever is caught runs for clean ground, and when the camp itself
// burns everybody gathers at a safe distance. What they feel on the way is measured here, every moment, where they really are.
function fhFeel(b, p, v, ticks) { if (!fhBurning(R, b)) return; if (v.inn === 'cave') return; const q = fhAt(R, b, v.x, v.y); if (q.h > .05 || q.s > .03) { const e = p.fx = p.fx || { h: 0, s: 0 }; e.h += q.h * ticks; e.s += q.s * ticks; } if (q.h > .5) v.lit = ACT_T; }
const fhTile = (x, y) => clamp(Math.floor(y), 0, R.S - 1) * R.S + clamp(Math.floor(x), 0, R.S - 1);
const fhBeside = i => nbrs8(R, i).some(j => R.burn[j]);
// the nearest ground without fire on it or beside it, as a path of tiles; flames in between count as a long way
function fhEscape(from, far) {
  const S = R.S, D = new Map([[from, 0]]), B = new Map(), Q = [[from]]; let ok2 = -1;
  for (let c = 0; c < Q.length && c < 90; c++) for (const i of Q[c] || []) { if (D.get(i) !== c) continue; if (!R.burn[i] && i !== from) { if (ok2 < 0) ok2 = i; if (!fhBeside(i) && !(far && nbrs8(R, i).some(fhBeside))) { ok2 = i; c = 99; break; } }
    const x = i % S, y = (i / S) | 0; for (const j of nbrs8(R, i)) { const u = j % S, w = (j / S) | 0; if (!passable(R, j) || !stepOk(R, i, j) || u !== x && w !== y && (!passable(R, y * S + u) || !passable(R, w * S + x))) continue; const d = c + (R.burn[j] ? 7 : 1) + (u !== x && w !== y ? 1 : 0); if (!(D.get(j) <= d)) { D.set(j, d); B.set(j, i); (Q[d] = Q[d] || []).push(j); } } }
  if (ok2 < 0) return null; const P = []; for (let i = ok2; i !== from; i = B.get(i)) P.push(i); return P.reverse(); }
// where everybody gathers while the camp burns, or is about to
function fhRefuge(b) { const c = ui._fhr; if (c && c.day === R.day && c.camp === b.camp) return c.i; const near = R.fires.filter(f => dist(R, f.idx, b.camp) <= 1.5).length, bad = R.burn[b.camp] || near > 3; let i = -1; if (bad) { const old = c && c.camp === b.camp ? c.i : -1; if (old >= 0 && !R.burn[old] && !fhBeside(old)) i = old; else { const P = fhEscape(b.camp, true); if (P) i = P[P.length - 1]; } } ui._fhr = { day: R.day, camp: b.camp, i }; return i; }
// one person; true when the fire decides what they do now
function fhMove(b, p, v, goTo, run, walk, moving) {
  if (!fhBurning(R, b)) { v.fl = null; return false; } if (!moving) return !!v.fl; const cur = fhTile(v.x, v.y), q = fhAt(R, b, v.x, v.y), house = (b.shelters || []).find(s => s.burn && Math.hypot(v.x - s.x, v.y - s.y) < sbRadius(s) * SB.m);
  if (q.h > .1 || house || v.fl) { // in it, or too close: run
    if (!v.ff) p.thought = null; v.ff = 1; v.carry = null; v.late = 1; v.opose = 'run'; if (house && !R.burn[cur]) { const D = pcDoor(house), a = D ? Math.atan2(D[1] - house.y, D[0] - house.x) : Math.atan2(v.y - house.y, v.x - house.x) || p.id, r = sbRadius(house) * SB.m + .3; run(house.x + Math.cos(a) * r, house.y + Math.sin(a) * r, walk * 2.1); return true; }
    if (!v.fl || v.fl.day !== R.day) { const P = fhEscape(cur, false); v.fl = P ? { day: R.day, P, k: 0 } : null; } const F = v.fl; if (!F) { v.opose = 'stand'; return true; } const i = F.P[F.k], c = i == null || run(i % R.S + .5 + (hash2(p.id, i, 2304) - .5) * .4, ((i / R.S) | 0) + .5 + (hash2(p.id, i, 2305) - .5) * .4, walk * 2.1); if (c && ++F.k >= F.P.length) v.fl = null; return true; }
  if (b.trek) return false; const i = fhRefuge(b); if (i < 0 || Math.hypot(v.x - b.camp % R.S, v.y - ((b.camp / R.S) | 0)) > 7) return false;
  v.ff = 1; v.carry = null; if (goTo(i % R.S + .5 + (hash2(p.id, 1, 2306) - .5) * .9, ((i / R.S) | 0) + .5 + (hash2(p.id, 2, 2306) - .5) * .9, walk * 1.9)) { v.opose = 'stand'; const sx = b.camp % R.S - ((b.camp / R.S) | 0) - (v.x - v.y); if (Math.abs(sx) > .02) v.dir = sx > 0 ? 1 : -1; } else v.opose = 'run'; return true; }
// the next tile on a way round the fire; -1: there is no way, they wait; null: nothing burns on their way
function fhWay(v, cur, to) { if (!R.fires.length || cur === to) return null; const K = v._fw; if (!K || K.day !== R.day || K.to !== to) { const P = routeTiles(R, cur, to), hit = P && P.some(i => R.burn[i]); v._fw = { day: R.day, to, P: !hit ? 0 : fhRoute(R, cur, to), k: 0 }; } const W = v._fw; if (W.P === 0) return null; if (!W.P) return -1; const n = W.P.indexOf(cur); if (n >= W.k) W.k = n + 1; return W.k < W.P.length ? W.P[W.k] : null; }
// flames on somebody who was just in them, and the cough of who breathed smoke
function fhMarks(g, p, px, py, hx, hy, s, z, t) { const v = p.v; if (v.lit && ACT_T - v.lit < 1.3 && ACT_T >= v.lit) { const k = 1 - (ACT_T - v.lit) / 1.6; flame(g, px - s * .25, py - s * .9, s * 1.5 * k, t * 1.1 + p.id); flame(g, px + s * .25, py - s * 1.5, s * 1.2 * k, t + p.id + 3); }
  if (p.smoke > .3 && z > 22) for (let n = 0; n < 3; n++) { const u = (ACT_T * .7 + n / 3 + p.id * .37) % 1; g.fillStyle = `rgba(150,146,140,${(.5 * (1 - u)).toFixed(2)})`; g.beginPath(); g.arc(hx + (v.dir || 1) * s * (.3 + u * .6), hy - u * s * .7, s * (.1 + u * .22), 0, 7); g.fill(); } }
if (window.__game) Object.assign(window.__game, { fhAt, fhStep, fhHurt, fhEscape, fhMove, fhWay });
