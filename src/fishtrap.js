// ---------------------------------------------------------------- fish traps
// A trap made at the bench lies in the river and works by itself: fish swim in while people do something else, somebody empties it
// once a day, and it wears out in the current. What is in it still swims there when the band has moved on, until the trap falls apart:
// one more reason to come back. It takes its fish out of the same river as everybody, so a river full of traps soon has none left.
// b.traps: { i: water tile, j: the bank beside it, k: which trap (0: a place the player chose, waiting for one), q, C: fish inside, w: wear, fence, fw: a fence is wanted, fC: its wood }
// The trap, its fence and the fish inside count in b.C. Randomness is not needed here at all.
const TRAP = { rate: .0002, fence: 1.8, full: .011, near: 9, want: 3, gap: 2, sticks: 12, thin: .35, life: 300 };
const trAt = (b, i) => (b.traps || []).find(T => T.i === i) || null;
const trNear = (R, b) => (b.traps || []).filter(T => dist(R, T.i, b.camp) <= TRAP.near && reachable(R, T.j, TRAP.near * 3));
const trItem = b => Object.keys(b.designs).filter(k => (b.items[k] || 0) >= 1 && ((b.designs[k].props.caps || {}).trap || 0) > 0).sort((x, y) => b.designs[y].props.caps.trap - b.designs[x].props.caps.trap)[0] || null;
const trFar = (R, i, j) => (j % R.S + ((j / R.S) | 0) < i % R.S + ((i / R.S) | 0) ? 0 : 5); // the bank behind the water: there no tree stands in front of the trap
const trBank = (R, i) => nbrs8(R, i).filter(j => R.type[j] === 0 && reachable(R, j, 200)).sort((x, y) => walkDist(R, x) + trFar(R, i, x) - walkDist(R, y) - trFar(R, i, y))[0];
// why nothing can be set there ('' when it can)
function trWhy(R, b, i) { if (R.type[i] !== 2) return 'no river here'; if (dist(R, i, b.camp) > TRAP.near) return 'too far to look after every day'; if (trBank(R, i) == null) return 'nobody can get to the bank'; if ((b.traps || []).some(T => dist(R, T.i, i) < TRAP.gap)) return 'too close to another trap'; return ''; }
function trPlace(R, b) { const S = R.S, x0 = b.camp % S, y0 = (b.camp / S) | 0, d = TRAP.near; let best = -1, bv = 1e9; // the nearest good place: running water before still water
  for (let y = Math.max(0, y0 - d); y <= Math.min(S - 1, y0 + d); y++) for (let x = Math.max(0, x0 - d); x <= Math.min(S - 1, x0 + d); x++) { const i = y * S + x; if (R.type[i] !== 2) continue; const v = dist(R, i, b.camp) + (R.lake && R.lake[i] ? 4 : 0); if (v >= bv || trWhy(R, b, i)) continue; const w = v + trFar(R, i, trBank(R, i)); if (w < bv) { bv = w; best = i; } }
  return best; }
let trMemo = {};
function trWater(R, b) { const k = [R.seed, R.ci, b.camp, Math.floor(R.day / TICKS_PER_DAY), (b.traps || []).length].join(); if (trMemo.k !== k) trMemo = { k, i: trPlace(R, b) }; return trMemo.i >= 0; }
// how many more traps they could use: what the player asked for, and a few of their own while the river has fish
function trWant(R, b) { const L = trNear(R, b), set = L.filter(T => T.k).length, plan = L.length - set; if (b.trek || !(b.jobs.fish + b.jobs.forage > 0)) return 0; return plan + (R.fishC > R.fish0 * TRAP.thin && trWater(R, b) ? Math.max(0, TRAP.want - set - plan) : 0); }
function trSet(R, b, i, k, T) { T = T || { i, day: R.day }; const d = b.designs[k]; b.items[k]--; Object.assign(T, { j: trBank(R, i), k, q: (d.props.caps.trap || 0) / 70, C: 0, w: 0, day: R.day }); if (!(b.traps = b.traps || []).includes(T)) b.traps.push(T); return T; } // it stays theirs: b.C keeps it
function trGone(R, b, T) { const c = (T.k ? itemC(b, T.k) : 0) + (T.fC || 0); R.fishC += T.C || 0; R.litC[T.j] += c; b.C -= c + (T.C || 0); b.traps = b.traps.filter(q => q !== T); }
function trStep(R, b) {
  const L = b.traps || []; for (const T of L.slice()) { if (!T.k) continue;
    if (R.T > 0) { const run = (() => { const d = R.day % YEAR_TICKS; return d >= 180 && d < 180 + ROUND.run ? 2 : 1; })(), c = Math.max(0, Math.min(TRAP.rate * (.4 + .7 * T.q) * clamp(R.fishC / R.fish0, 0, 1.2) * (T.fence ? TRAP.fence : 1) * (R.lake && R.lake[T.i] ? .6 : 1) * run, TRAP.full * (T.fence ? 1.5 : 1) - T.C, R.fishC * .002)); R.fishC -= c; T.C += c; b.C += c; }
    T.w += 1 / (TRAP.life * (.5 + T.q)); if (T.w >= 1) { const here = !b.trek && dist(R, T.i, b.camp) <= TRAP.near; trGone(R, b, T); if (here) msg(R, 'The river took a fish trap to pieces.', 'info'); } }
  if (b.trek) return; const tick = R.day % TICKS_PER_DAY, near = trNear(R, b), hands = b.jobs.fish + b.jobs.forage > 0;
  if (tick === 1) { const out = b.people.filter(p => p.age >= 12 && (p.role === 'fish' || p.role === 'forage')).sort((x, y) => (y.role === 'fish') - (x.role === 'fish'))[0]; b.trapBy = out && near.some(T => T.k) ? out.id : null; }
  if (tick === 8 && hands) { let c = 0; for (const T of near) { if (!T.k || !(T.C > 0)) continue; if (R.day - (T.seen || T.day) > TICKS_PER_DAY * 3 && T.C > TRAP.full * .6) msg(R, 'The fish trap they left behind is still in the river, and it is full.', 'good'); T.seen = R.day; c += T.C; T.C = 0; }
    if (c > 0) { const p = b.people.find(p => p.id === b.trapBy), role = p && p.role === 'fish' ? 'fish' : 'forage'; b.food.fish = (b.food.fish || 0) + c; b.foodC += c; flowT(b).found += c; b.stats.fished += c; haulAdd(R, b, role, 'food:fish', c); if (p) xp(p, 'fish', 1.5 * xpMult(p, 'fish')); // it was in b.C already
      if (!b.know.trapCaught) { b.know.trapCaught = 1; msg(R, `${p ? nameOf(R, p) : 'Somebody'} pulled the trap out of the river, and it was heavy. Fish, with nobody fishing.`, 'good'); } } }
  if (tick !== 4 || !hands) return;
  for (const T of near) if (T.fw && T.k && (b.items.stick || 0) >= TRAP.sticks) { b.items.stick -= TRAP.sticks; T.fC = TRAP.sticks * itemC(b, 'stick'); T.fence = 1; T.fw = 0; msg(R, 'A fence of stakes and branches stands in the river now. It leads the fish into the trap.', 'good'); break; }
  const k = trItem(b); if (!k) return; const plan = near.find(T => !T.k), i = plan ? plan.i : trWant(R, b) > 0 ? trPlace(R, b) : -1; if (i < 0 || plan && trBank(R, i) == null) return; trSet(R, b, i, k, plan); trMemo = {};
  if (!b.know.trapSet) { b.know.trapSet = 1; msg(R, 'They laid the first fish trap in the river and weighed it down with stones. Now the river does the waiting.', 'good'); } }
function trPlan(R, b, i) { const why = trWhy(R, b, i); if (why) return why; (b.traps = b.traps || []).push({ i, j: trBank(R, i), k: 0, C: 0, w: 0, day: R.day }); trMemo = {}; return ''; }
// taken out of the water: the fish go into the food, the trap to the other things, the stakes back to the pile
function trTake(R, b, T) { if (T.k) { b.items[T.k] = (b.items[T.k] || 0) + 1; if (T.C > 0) { b.food.fish = (b.food.fish || 0) + T.C; b.foodC += T.C; } if (T.fC) b.items.stick = (b.items.stick || 0) + TRAP.sticks; } b.traps = b.traps.filter(q => q !== T); trMemo = {}; }
// bones hold more carbon since there is fat to be had from them: games from before take the difference from the ground at camp
function bonesOld(r) { const b = r && r.band; if (!b || b.boneV) return; b.boneV = 1; let n = b.items.bone || 0; for (const c of b.caches || []) n += c.it.bone || 0; const c = Math.min(n * .00015, r.litC[b.camp]); r.litC[b.camp] -= c; b.C += c; }
if (typeof module !== 'undefined') module.exports = { trStep, trPlan, trTake };
