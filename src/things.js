// ------------------------------------------------------------- real things with real shapes, for the hands-on bench
// What the band gathers sits in heaps (b.items). Once someone takes one piece to the bench it becomes a thing of its own:
// b.things[tid] = { k: heap or design key, raw: true while it is still a plain gathered piece, data: its shape for the bench }.
// What comes off the bench (a flake, a core, a pointed stick) is a design of its own, one object each: b.designs['bt'+n].
// Nothing is made from nothing: pieces share the carbon of what they came from; dust and shavings go back to the air.
const BENCH_RAW = { // heap key -> how it looks on the bench
  pebble: { kind: 'stone', mat: 'cobble', name: 'River cobble' },
  flint:  { kind: 'stone', mat: 'flint', name: 'Flint nodule' },
  stick:  { kind: 'stick', mat: 'stick', name: 'Dry stick', len: .34, r: .012 },
  pole:   { kind: 'stick', mat: 'stick', name: 'Sapling pole', len: .7, r: .02 },
};
const ROOT_C = .0003; // carbon in one root brought to the bench (it stays food)
function thingsInit(b) { b.things = b.things || {}; b.onBench = b.onBench || []; b.nextTid = b.nextTid || 1; }
// where the work happens: a big flat stone (in a cave, or near rocks) or the bare ground
function flatNear(R, t, d) { if (!R.flat) return -1; let best = -1, bd = 1e9; const S = R.S, x0 = t % S, y0 = (t / S) | 0;
  for (let dy = -d; dy <= d; dy++) for (let dx = -d; dx <= d; dx++) { const x = x0 + dx, y = y0 + dy; if (x < 0 || y < 0 || x >= S || y >= S) continue; const i = y * S + x; if (R.flat[i] && Math.hypot(dx, dy) < bd) { bd = Math.hypot(dx, dy); best = i; } } return best; }
function workPlace(R, b, t) { t = t == null ? b.camp : t; return flatNear(R, t, R.cave[t] ? 0 : 1) >= 0 ? 'stone' : 'ground'; }
function onBenchCount(b, k) { return b.onBench.filter(id => b.things[id] && b.things[id].k === k).length; }
function benchStock(R, b) { thingsInit(b); const out = [];
  for (const k in BENCH_RAW) { const n = Math.floor(b.items[k] || 0) - onBenchCount(b, k); if ((b.items[k] || 0) >= 1 || k === 'pebble' || k === 'stick') out.push({ k, label: BENCH_RAW[k].name, n, why: n >= 1 ? '' : 'none left' }); }
  const rn = Math.floor((b.food.roots || 0) / ROOT_C) - onBenchCount(b, 'root'); if ((b.food.roots || 0) > 0) out.push({ k: 'root', label: 'Root', n: Math.min(rn, 9), why: rn >= 1 ? '' : 'none dug up' });
  for (const f in b.finds) { const e = b.finds[f], n = Math.floor(e.n) - onBenchCount(b, 'f:' + f); if (e.n >= 1) out.push({ k: 'f:' + f, label: FINDS[f].look, n, why: n >= 1 ? '' : 'all on the bench' }); }
  // things made earlier, not on the bench right now
  for (const k in b.designs) { const d = b.designs[k]; if (!d.bench || !(b.items[k] >= 1) || b.onBench.some(id => b.things[id] && b.things[id].k === k)) continue; out.push({ k, label: d.name, n: 1, why: '' }); }
  return out; }
function benchBring(R, b, k) { thingsInit(b);
  const st = benchStock(R, b).find(s => s.k === k); if (!st || st.n < 1) return 'There is none left to bring.';
  const tid = b.nextTid++, seed = 1 + Math.floor(hash2(tid, R.day, R.seed) * 1e6); let data;
  if (BENCH_RAW[k]) { const B = BENCH_RAW[k]; data = Object.assign({ seed, size: B.kind === 'stone' ? (k === 'flint' ? .85 + hash2(tid, 2, R.seed) * .4 : .8 + hash2(tid, 3, R.seed) * .5) : 1 }, B); }
  else if (k === 'root') data = { kind: 'root', mat: 'root', name: 'Root', seed, smash: 0, juice: 1 };
  else if (k.startsWith('f:')) { const f = k.slice(2), F = FINDS[f], e = b.finds[f]; data = { kind: 'find', mat: 'find', fk: f, name: e.known ? findLabel(b, f) : F.look, seed, col: F.col, note: e.known ? F.use : 'Nobody knows what it is. Look closely, try things on it.' }; }
  else if (b.designs[k] && b.designs[k].bench) { const old = Object.values(b.things).find(t => t.k === k); if (old) { b.onBench.push(old.id); return Object.assign({}, old.data, { tid: old.id }); } return 'It cannot be found.'; }
  else return 'That cannot go on the bench.';
  b.things[tid] = { id: tid, k, raw: !!BENCH_RAW[k], data }; b.onBench.push(tid); data.tid = tid; return data; }
function benchOnBench(b) { thingsInit(b); b.onBench = b.onBench.filter(id => b.things[id]); return b.onBench.map(id => Object.assign({}, b.things[id].data, { tid: id })); }
function benchPutAway(b, tid) { thingsInit(b); b.onBench = b.onBench.filter(id => id !== tid); const t = b.things[tid]; if (t && (t.raw || t.k === 'root' || t.k.startsWith('f:'))) delete b.things[tid]; } // a plain piece goes back on its heap
function benchPeople(R, b) { return b.people.filter(p => p.age >= 12).map(p => { const sk = Math.max(skillOf(p, 'knapThin'), skillOf(p, 'knapHeavy') * .8, skillOf(p, 'whittle') * .6), hands = p.apt ? (p.apt.hands - 1) / 4 : .3;
  return { id: p.id, name: nameOf(R, p), skill: clamp(.15 + .5 * sk + .3 * hands, .1, .95), says: hands > .6 ? 'has nimble hands' : sk > .3 ? 'has done this before' : hands < .2 ? 'is clumsy with small work' : 'is no stranger to stone and wood' }; })
  .sort((x, y) => y.skill - x.skill); }
const BENCH_CAPS = ['cut', 'scrape', 'pound', 'chop', 'throw', 'dig', 'pierce'];
const thingC = (b, t) => t.raw ? (RAW[t.k] ? RAW[t.k].C : 0) : (b.designs[t.k] ? b.designs[t.k].props.C : 0);
// the props the rest of the game reads (caps, wear, carbon) from a thing's shape
function benchProps(d, C) {
  const stone = d.kind === 'stone', M = stone ? RAW[d.mat === 'flint' ? 'flint' : 'pebble'] : RAW.stick, caps = {};
  for (const c of BENCH_CAPS) if ((d.good || {})[c] > 0) caps[c] = Math.round(d.good[c] * .7);
  const dur = stone ? clamp(M.tough * (.55 + .45 * Math.min(1, (d.mass || .1) / .25)), .15, 1) : clamp(.35 + (d.r || .012) * 15, .2, .8);
  return { cls: stone ? 'stone' : 'wood', mass: d.mass || .1, len: d.len || .1, hard: M.hard, tough: M.tough, edge: d.edge || 0, point: d.point || 0, caps, dur, C, bench: true }; }
function newBenchThing(R, b, d, C, who) {
  const tid = b.nextTid++, key = 'bt' + tid, src = d.kind === 'stone' ? (d.mat === 'flint' ? 'flint' : 'pebble') : 'stick';
  b.designs[key] = { name: d.name, design: { parts: [{ src, ops: d.kind === 'stone' ? ['knapHeavy'] : [] }], joints: [], cross: false }, props: benchProps(d, C), agreed: true, made: true, bench: true, keep: 0, by: who };
  addItem(b, key, 1); b.things[tid] = { id: tid, k: key, raw: false, data: Object.assign({}, d, { tid }) }; return tid; }
// what the bench reports after one action
function benchResult(R, b, r) { thingsInit(b);
  const p = b.people.find(q => q.id === r.who), who = p ? nameOf(R, p) : 'Someone';
  let C = 0; const air = () => { if (C > 1e-12) R.co2[airOf(R, b.camp)] += C; };
  // what was used up: its carbon goes into the new pieces
  for (const tid of r.gone || []) { const t = b.things[tid]; if (!t) continue; b.onBench = b.onBench.filter(id => id !== tid);
    if (t.k === 'root' || t.k.startsWith('f:')) { delete b.things[tid]; continue; }
    C += thingC(b, t); useItem(b, t.k, 1); if (!t.raw && !(b.items[t.k] > 0)) delete b.designs[t.k]; delete b.things[tid]; }
  // a plain piece that was changed (a stick with a point) becomes an object of its own
  const changedIds = [];
  for (const d of r.changed || []) { const t = b.things[d.tid]; if (!t) continue;
    if (t.k === 'root' || t.k.startsWith('f:')) { t.data = Object.assign(t.data, d); continue; }
    if (t.raw) { const c = thingC(b, t); useItem(b, t.k, 1); delete b.things[d.tid]; b.onBench = b.onBench.filter(id => id !== d.tid); const id = newBenchThing(R, b, d, c, who); b.onBench.push(id); changedIds.push([d.tid, id]); }
    else { const dz = b.designs[t.k]; if (dz) { const c = dz.props.C; useItem(b, t.k, 1); dz.name = d.name; dz.props = benchProps(d, c); addItem(b, t.k, 1); } t.data = Object.assign(t.data, d); } }
  const mm = (r.made || []).reduce((a, d) => a + (d.mass || 0), 0), ids = [];
  for (const d of r.made || []) { const c = mm > 0 ? C * (d.mass || 0) / mm : 0; const id = newBenchThing(R, b, d, c, who); b.onBench.push(id); ids.push(id); }
  if (!(r.made || []).length) air(); // nothing came of it but dust and shavings
  // seeing a thing work is how a use is found
  const news = [];
  for (const id of ids.concat(changedIds.map(x => x[1]))) { const d = b.designs['bt' + id]; if (!d) continue;
    const top = Math.max(0, ...Object.values(d.props.caps)); for (const [c, v] of Object.entries(d.props.caps)) if (v >= 15 && v >= top * .7 && typeof USES !== 'undefined' && USES[c] && !USE_VIA[c] && !(b.uses && b.uses[c])) { (b.uses = b.uses || {})[c] = { who, from: 'bt' + id, day: R.day }; news.push(c); } }
  for (const c of news) msg(R, `${who} looks at what came off the bench and sees it could be used for ${USES[c].name.toLowerCase()}. The band can now put such things to work.`, 'good');
  // practice makes the hands surer
  if (p) { const sk = r.act === 'scrape' ? 'whittle' : 'knapThin', s = skillOf(p, sk); p.skills = p.skills || {}; p.skills[sk] = Math.min(1, s + .015 * (1 - s)); }
  b.benchLog = b.benchLog || []; b.benchLog.unshift({ day: R.day, who, text: r.text, ok: r.ok }); b.benchLog.length = Math.min(b.benchLog.length, 20);
  // the bench needs the new id where a changed piece got one, in the order of r.made
  return { ids, renamed: changedIds, news };
}
// broken or worn-out bench things leave the bench too
function thingsStep(R, b) { if (!b.things) return; for (const id in b.things) { const t = b.things[id]; if (!t.raw && t.k.startsWith('bt') && !(b.items[t.k] > 0)) { delete b.things[id]; delete b.designs[t.k]; b.onBench = b.onBench.filter(x => x !== +id); } } }
// a find on the bench: look at it, smell it, put it in the fire, soak it, strike it
function benchFindTests(R, b, tid) { const t = b.things[tid]; if (!t || !t.k.startsWith('f:')) return []; const f = t.k.slice(2), e = b.finds[f]; if (!e) return [];
  return Object.entries(TESTS).filter(([k]) => k !== 'strike' && !e.tests[k]).map(([k, n]) => ({ k, name: n, why: k === 'fire' && !b.fire.lit ? 'needs a fire' : '' })); }
function benchFindTest(R, b, tid, test, opts) { const t = b.things[tid]; if (!t || !t.k.startsWith('f:')) return 'Nothing happens.'; const f = t.k.slice(2), F = FINDS[f], e = b.finds[f];
  if (test === 'strike') { // the bench decides what it was struck with
    const by = (opts && opts.striker) || 'cobble';
    e.tests.strike = F.tests.strike; let out = f === 'pyrite' ? (by === 'flint' ? 'Struck with flint it throws bright, hot sparks!' : 'Against a river cobble it gives only a few weak sparks. Flint might do better.') : F.tests.strike;
    if (F.key === 'strike' && !e.known) { e.known = true; e.who = (opts && opts.who) || 'Someone'; out += ` Now the band knows: ${F.use}`; msg(R, `${e.who} struck ${F.look.toLowerCase()} on the bench. ${out}`, 'good'); }
    return out; }
  const r = testFind(R, b, f, test); // tasting, rubbing, burning or soaking uses this one up
  b.onBench = b.onBench.filter(id => id !== tid); delete b.things[tid]; return r; }
const benchHas = (b, tid) => !!(b.things && b.things[tid] && b.onBench.includes(tid));
