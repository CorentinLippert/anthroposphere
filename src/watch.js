// ---------------------------------------------------------------- the night: who stays awake, and work that stops when it is dark
// Everybody sleeps from after the talk by the fire until dawn, except a few who keep watch. Another few take their turn the
// next night. Watchers make it harder for animals to steal from the camp; the pictures are in nightui.js.
const nightTick = R => R.day % TICKS_PER_DAY >= DUSK_TICK;
const WORK_DAY = TICKS_PER_DAY / DUSK_TICK; // what was spread over the whole day is now done between dawn and dusk: as much a day as before
const canWatch = (b, p) => p.age >= 14 && p.age < 62 && p.health > .5 && !(p.ord && !['build', 'kiln'].includes(p.ord.kind)) && !b.people.some(q => q.mother === p.id && q.age < 3);
function watchers(R, b) { // the same people all night long
  const n0 = Math.floor(R.day / TICKS_PER_DAY); if (b.watch && b.watch.n === n0 && b.watch.camp === b.camp) return b.watch.ids; const L = b.people.filter(p => canWatch(b, p)), n = L.length < 3 ? Math.min(1, Math.max(0, L.length - 1)) : clamp(Math.round(L.length / 7), 1, 3);
  const last = b.watchLast = b.watchLast || {}, v = p => (last[p.id] == null ? -30 : last[p.id]) - ((p.traits || []).includes('bold') ? 1.5 : 0) + hash2(p.id, n0, 91); const ids = L.sort((x, y) => v(x) - v(y)).slice(0, n).map(p => p.id); // whose turn is longest ago
  for (const id of ids) last[id] = n0; for (const id in last) if (!b.people.some(p => p.id === +id)) delete last[id]; b.watch = { n: n0, camp: b.camp, ids }; return ids; }
const watchGuard = (R, b) => b.trek || !nightTick(R) ? 1 : [1, .7, .55, .45][Math.min(3, watchers(R, b).length)]; // how much of the danger from thieving animals is left
// A torch has to be made first, at the bench or by the makers. At dusk the watch takes one from the things at camp and lights it
// at the fire; it lasts a few nights, a good one longer. b.torch: { n: the night it burns, left: nights still in it }
const torchItem = b => Object.keys(b.designs).filter(k => (b.items[k] || 0) >= 1 && ((b.designs[k].props.caps || {}).light || 0) > 0).sort((x, y) => b.designs[y].props.caps.light - b.designs[x].props.caps.light)[0] || null;
const torchLit = (R, b) => !!(b.fire.lit && b.torch && b.torch.n === Math.floor(R.day / TICKS_PER_DAY));
function torchStep(R, b) { const n0 = Math.floor(R.day / TICKS_PER_DAY); let T = b.torch; if (!nightTick(R) || T && T.n === n0 || b.trek || !b.fire.lit || !watchers(R, b).length) return;
  if (!T || !(T.left > 0)) { const k = torchItem(b); if (!k) return; const c = itemC(b, k), l = b.designs[k].props.caps.light; useItem(b, k, 1); R.co2[airOf(R, b.camp)] += c; T = b.torch = { left: 2 + Math.round(l / 25) }; }
  T.left--; T.n = n0; }
