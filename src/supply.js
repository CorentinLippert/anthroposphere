// ---------------------------------------------------------------- what is missing gets made
// When a building (or a method the makers keep going) needs something, the band works out by itself how to get it:
// gather it, or make it by a method they already know, down to the raw materials and the tools that takes. They make
// just the amount that is missing. What nobody knows how to make is never made up: that still has to be invented,
// tried and accepted at the council first.
//
// supPlan(R, b, wants) -> { gather {item: how many to hold}, make [{ t|d, n, key }] (first things first), top {want: how it will come} }
const SUP_HUNT = ['hide', 'sinew', 'bone'];
// once the band has seen a material it can be planned with, whether or not any of it lies in the pile
const matFound = (b, k) => !RAW[k] || matState(b, k) >= 1 || (b.items[k] || 0) >= 1;
const supTieKnown = b => !!shTieItem(b) || ['bark', 'sinew'].some(k => matFound(b, k)) || Object.keys(FIBRE_PLANTS).some(k => (RAW[k].cord || 0) >= .5 && matFound(b, k)) || supWays(b, p => p.cord > 0).length > 0;
const SUP = { depth: 5, tries: 3, every: 3 }; // tries: how many a maker can make in a day
// what only has to lie at hand, and is still there afterwards: the bone that makes the holes, the stone that beats the stems
function supTools(s) { const used = new Set([].concat(...s.prods.map(p => tqRefs(p))).map(tqBase)); return Object.fromEntries(s.pieces.filter(p => { const k = tqBase(p.id || ''); return s.uses[k] && !used.has(k) && !p.flame && !p.ember && !p.burnt && !p.ash && p.mat !== 'root'; }).map(p => [tqBase(p.id), 1])); }
function supTech(b, t) { const sig = JSON.stringify(t.steps) + (b.hotFire ? 'h' : ''); if (!t._sup || t._sup.sig !== sig) { const s = tqSim(b, t, { ideal: true }), I = { sig, uses: s.uses, tools: supTools(s), prods: s.prods.map(p => ({ key: tqKey(t, p), cord: p.mat === 'cord' ? p.strength || .3 : 0, caps: Object.fromEntries(Object.entries(tqGood(p)).map(([c, v]) => [c, v * .7])), name: tqProdName(p), own: !!p.vs, fat: p.mat === 'fat', water: p.mat === 'basket' && tqTight(p), zones: p.gm ? gmFacts(p.gm).zones || 'T' : undefined, cover: madeCover(p), fit: madeFit(p, tqKey(t, p), tqProdName(p)) })) }; Object.defineProperty(t, '_sup', { value: I, enumerable: false, configurable: true, writable: true }); } return t._sup; }
// every accepted way of making something that passes the test, and who can do it: bench methods and older designs alike
function supWays(b, test) {
  const out = []; for (const t of b.techs || []) { if (!t.steps.length) continue; const I = supTech(b, t), pr = I.prods.find(test); if (pr) out.push({ t, key: pr.key, name: pr.name, uses: I.uses, tools: I.tools, per: I.prods.filter(test).length, ok: tqAccepted(t) }); }
  for (const k in b.designs) { const d = b.designs[k]; if (d.bench || d.tq || !d.design || !d.props) continue; if (test({ key: k, cord: d.props.isCord ? d.props.cordS || .3 : 0, caps: d.props.caps || {} })) out.push({ d, key: k, name: d.name, uses: evaluate(b, d.design).uses, per: 1, ok: !!d.agreed }); }
  return out.sort((x, y) => y.ok - x.ok); }
// why the gatherers cannot bring it, when they know what it is for
const supBlock = (R, b, k) => matFound(b, k) || k === 'pole' || k === 'log' ? gatherBlock(R, Object.assign({}, b, { mats: Object.assign({}, b.mats, { [k]: 3 }) }), k, b.caps || {}) : 'nobody has seen this yet';
const supHeld = (b, k) => k === 'tie' ? supCords(b).reduce((a, c) => a + Math.floor(b.items[c] || 0), 0) : k.startsWith('f:') || k.startsWith('food:') ? tqHave(b, k) : b.items[k] || 0;
function supCords(b) { return Object.keys(b.items).filter(k => (b.items[k] || 0) >= 1 && (cordOf(b, k) > 0 || k === 'sinew' || k === 'bark')); } // whatever they can tie with
const supRawCords = R => Object.keys(GATHER).filter(k => k === 'bark' || (RAW[k] && RAW[k].cls === 'fiber' && (RAW[k].cord || 0) >= .5)).filter(k => growsHere(R, k));
function supCopy(P) { return { gather: Object.assign({}, P.gather), hunt: P.hunt, res: Object.assign({}, P.res), make: P.make.slice(), top: P.top }; }
// n more of k, counted against what lies in the pile and is not spoken for yet. Returns how it comes, or why it cannot
function supNeed(R, b, k, n, P, path) {
  if (k === 'air' || k === 'water') return { how: 'have' }; if (k === 'arm') return sgHurt(b).length ? { how: 'have' } : { how: 'no', why: 'nobody is hurt' }; if (k === 'fire') return b.fire.lit ? { how: 'have' } : { how: 'no', why: 'it takes a fire' };
  const short = Math.ceil(n - Math.max(0, supHeld(b, k) - (P.res[k] || 0)) - 1e-9); P.res[k] = (P.res[k] || 0) + n; if (short <= 0) return { how: 'have' };
  if (path.length > SUP.depth) return { how: 'no', why: 'it takes too many steps' };
  const make = test => { let why = null; for (const w of supWays(b, test)) { if (!w.ok) { why = why || { how: 'no', why: 'a way is known, but the council has not accepted it yet', name: w.name }; continue; }
      const Q = supCopy(P), r = supMake(R, b, w, short, Q, path); if (r.how === 'make') { Object.assign(P, Q); return r; } why = r; } return why; };
  if (k === 'tie') { const r = make(p => p.cord > 0); if (r && r.how === 'make') return Object.assign(r, { short }); // proper cord first; else whatever strands can be picked
    for (const c of supRawCords(R)) { if (!matFound(b, c) || supBlock(R, b, c)) continue; P.gather[c] = Math.max(P.gather[c] || 0, Math.floor(b.items[c] || 0) + short); return { how: 'gather', short, k: c }; }
    if (matFound(b, 'sinew')) { P.hunt.sinew = short; return { how: 'hunt', short, k: 'sinew' }; }
    return Object.assign({ short }, r || { how: 'no', why: 'nobody knows how to make cord yet', bench: true }); }
  if (GATHER[k]) { const why = supBlock(R, b, k); P.gather[k] = Math.max(P.gather[k] || 0, P.res[k]);
    if (!why) return { how: 'gather', short, k };
    const c = GATHER[k].need && !GATHER[k].slow ? Object.keys(GATHER[k].need).find(c => ((b.caps || {})[c] || 0) < GATHER[k].need[c]) : null; // a tool is missing: make the tool first
    if (c) { const want = GATHER[k].need[c]; for (const w of supWays(b, p => (p.caps[c] || 0) >= want)) { if (!w.ok) continue; const Q = supCopy(P), r = supMake(R, b, w, 1, Q, path); if (r.how === 'make') { Object.assign(P, Q); return Object.assign(r, { short, tool: true }); } } }
    return { how: 'no', short, why, bench: !!c }; }
  const r = make(p => p.key === k); if (r) return Object.assign(r, { short });
  if (k.includes(':')) return { how: 'no', short, why: 'they come across it now and then, out foraging' };
  if (SUP_HUNT.includes(k)) { P.hunt[k] = short; return { how: 'hunt', short, k }; }
  return { how: 'no', short, why: 'nobody knows how to make it yet', bench: true }; }
function supMake(R, b, w, n, P, path) {
  if (path.includes(w.key)) return { how: 'no', why: 'it takes too many steps' }; const p = supMaker(b, w); if (!p) return { how: 'no', why: 'nobody left knows how', name: w.name };
  if (w.t && !tqPlaceOk(R, b, w.t.place)) return { how: 'no', why: 'it needs a flat stone near camp', name: w.name };
  const runs = Math.ceil(n / Math.max(1, w.per)), from = []; for (const u in w.uses) { if (RAW[u] && matState(b, u) < 3 && growsHere(R, u)) supKnow(R, b, u); const r = supNeed(R, b, u, w.uses[u] * (w.tools && w.tools[u] ? 1 : runs), P, path.concat(w.key)); if (r.how === 'no') return Object.assign({ name: w.name }, r, { of: u }); if (RAW[u]) from.push(u); }
  P.make.push({ w, n: runs, key: w.key, pid: p.id }); return { how: 'make', name: w.name, pid: p.id, from }; }
function supMaker(b, w) { const ps = (w.t ? tqKnowers(b, w.t) : b.people.filter(p => p.age >= 12)).filter(p => p.health > .35 && !(p.ord && p.ord.kind !== 'build')); return ps[0] || null; }
// an accepted plan or method says what a thing is good for, so they know what to look for
function supKnow(R, b, k) { if (!RAW[k] || matState(b, k) >= 3) return; if (!matState(b, k)) b.mats[k] = 1; learnUse(R, b, k); }
function supPlan(R, b, wants) { const P = { gather: {}, res: {}, make: [], hunt: {}, top: {} }; for (const k of Object.keys(wants).sort((x, y) => (x === 'tie') - (y === 'tie'))) P.top[k] = supNeed(R, b, k, wants[k], P, []); return P; }
// what is wanted right now: the shelter in hand, and what goes into the things the makers keep in stock
function supWants(R, b) { const B = b.shBuild, s = B && sbById(b, B.uid); return s ? sbNeed(s.todo) : {}; }
function supKept(R, b) { return (b.techs || []).filter(t => tqAccepted(t)).map(t => ({ t, goal: tqGoal(R, b, t), has: tqHas(b, t) })).filter(x => x.has < x.goal).sort((x, y) => x.has / x.goal - y.has / y.goal); } // what is shortest first
function supStep(R, b) {
  if (b.trek) { supWish(b, {}); supHunters(R, b, false); b.sup = null; supFetchers(R, b); return; } const tick = R.day % TICKS_PER_DAY; if (R.day % SUP.every && b.sup) { supWork(R, b, tick); return; }
  const wants = supWants(R, b); for (const k in wants) if (k !== 'tie') supKnow(R, b, k);
  const P = supPlan(R, b, wants), Q = { gather: {}, res: Object.assign({}, P.res), make: [], hunt: P.hunt, top: {} };
  for (const t of b.techs || []) if (t.want > R.day) { const I = supTech(b, t); for (const u in I.uses) if (matFound(b, u)) { supKnow(R, b, u); supNeed(R, b, u, I.uses[u], Q, [t.id]); } } // someone wants to try a method: what it takes is fetched
  const first = Object.assign({}, P.gather); for (const k in Q.gather) first[k] = Math.max(first[k] || 0, Q.gather[k]); // the building in hand, and what someone waits for at the bench: this comes before everything else
  for (const { t, goal, has } of supKept(R, b)) { const k = tqMain(b, t)[0], T = supCopy(Q); if (supNeed(R, b, k, Math.max(0, (b.items[k] || 0) - (Q.res[k] || 0)) + goal - has, T, []).how !== 'no') Object.assign(Q, T); } // while something it takes is not to be had, nobody piles up the rest of it
  const daily = {}; for (const m of Q.make) if (m.w.t) (daily[m.w.t.id] = daily[m.w.t.id] || { id: m.w.t.id, n: 0 }).n += m.n; else if (!b.queue.some(q => q.key === m.key)) b.queue.push({ key: m.key, repeat: m.n }); // done by the makers through the day (techStep)
  const g = Object.assign({}, P.gather); for (const k in Q.gather) g[k] = Math.max(g[k] || 0, Q.gather[k]); supWish(b, g); supHunters(R, b, Object.keys(P.hunt).length > 0); b.sup = { first, daily: Object.values(daily), top: P.top, make: P.make, gather: P.gather, hunt: P.hunt, done: b.sup && b.sup.uid === (b.shBuild || {}).uid ? b.sup.done : {}, uid: (b.shBuild || {}).uid };
  supFetchers(R, b); supWork(R, b, tick); }
// the gatherers' list goes up while something is missing, and back to what the player set afterwards
function supWish(b, want) { const W = b.supW = b.supW || {}; for (const k in W) if (!(want[k] > 0)) { if (b.wish[k] === W[k][1]) b.wish[k] = W[k][0]; delete W[k]; }
  for (const k in want) { const n = Math.ceil(want[k]), base = W[k] && b.wish[k] === W[k][1] ? W[k][0] : b.wish[k] || 0; if (n > base) { W[k] = [base, n]; b.wish[k] = n; } else if (W[k]) { b.wish[k] = base; delete W[k]; } } }
// ---- what to fetch, most wanted first: [{ k, to (how many to hold), t }]. t 0: a day's wood for the fire; 1: what the building in hand (or the
// bench) waits for; 2: the rest of the list, whatever is shortest first, so that no single thing keeps all the hands busy
function gatherList(R, b) {
  const L = [], held = k => b.items[k] || 0, add = (k, to, t) => { if (GATHER[k] && to - held(k) > 1e-6) L.push({ k, to, t, s: held(k) / to }); }, F = (b.sup && b.sup.first) || {};
  if (b.fire.lit) { const day = fuelNeed(R, b) * TICKS_PER_DAY - fuelHeld(b); if (day > 0) add('stick', Math.min(b.wish.stick || 0, held('stick') + day), 0); }
  for (const k in F) add(k, F[k], 1); for (const k in b.wish) add(k, b.wish[k], 2);
  return L.sort((x, y) => x.t - y.t || x.s - y.s); }
// what is still missing for the building or the bench and can be fetched from here
const gatherWaits = (R, b) => gatherList(R, b).filter(x => x.t === 1 && !gatherBlock(R, b, x.k, b.caps || {}));
// where the gatherers go now: one thing each, the most wanted first
function gatherTrip(R, b, p, near) { const ks = [...new Set(gatherList(R, b).map(x => x.k))].map(k => [k, near(k)]).filter(x => x[1] >= 0); if (!ks.length) return null; const n = b.people.filter(q => q.role === 'gather').indexOf(p); return ks[Math.max(0, n) % ks.length]; }
// while a building waits for material and there is food enough, a forager or two fetch it too, and go back to foraging afterwards
function supFetchers(R, b) { const J = b.jobs, n = b.supGather || 0, food = b.foodC / (b.foodEnough || 1e9), on = !b.trek && gatherWaits(R, b).length > 0;
  if (on && !n && !b.hungry && food > .8 && b.fed > .95 && J.forage > 3) { b.supGather = J.forage > 5 ? 2 : 1; J.gather += b.supGather; J.forage -= b.supGather; b._roleSig = null; }
  else if (n && (!on || food < .35 || b.fed < .9)) { if (b.hungry) b.hungry.g = Math.max(0, b.hungry.g - n); else { const k = Math.min(n, J.gather); J.gather -= k; J.forage += k; } b.supGather = 0; b._roleSig = null; } }
// hides and sinew come from hunting: while they are needed, and nobody goes hungry, a forager or two go after the herds
function supHunters(R, b, on) { const J = b.jobs, n = b.supHunt || 0;
  if (on && !n && !J.hunt && b.fed > .85 && J.forage > 2 && R.herds.some(h => h.kind !== 'mammoth' && h.C > .02 && dist(R, h.idx, b.camp) <= 30)) { b.supHunt = J.forage > 4 ? 2 : 1; J.hunt += b.supHunt; J.forage -= b.supHunt; b._roleSig = null; msg(R, 'Some foragers go hunting: hides and sinew are needed for the building.', 'info'); }
  else if (n && (!on || b.fed < .6)) { const k = Math.min(n, J.hunt); J.hunt -= k; J.forage += k; b.supHunt = 0; b._roleSig = null; } }
// in plain words, how each thing that is still missing will come: [{ k, n, text, bench (it still has to be invented) }]
function supLines(R, b, need) { const P = supPlan(R, b, need), out = []; for (const k in P.top) { const r = P.top[k]; if (r.how === 'have' || !r.short) continue; const p = b.people.find(p => p.id === r.pid), nm = p ? nameOf(R, p) : '';
    const from = (r.from || []).map(f => itemName0(b, f).toLowerCase()).join(', ');
    out.push({ k, n: r.short, how: r.how, bench: !!r.bench, text: r.how === 'gather' ? 'builders and gatherers fetch it' : r.how === 'hunt' ? 'the hunters bring it back' : r.how === 'make' ? r.tool ? `${nm} makes a tool for it first` : from ? `${nm} makes it from ${from}` : `${nm} makes it` : r.of ? `${itemName0(b, r.of)}: ${r.why}` : r.why }); } return out; }
const supHtml = (b, L) => L.map(l => `<div class="supl ${l.how}"><b>${l.n} ${sbItemWord(b, l.k)}</b><span>${l.text}</span></div>`).join('') + (L.some(l => l.bench) ? '<button class="supb">Go and invent it at the workbench</button>' : '');
// can the next thing be made with what lies there
function supReady(b) { const S = b.sup; if (!S) return null; return S.make.find(m => m.n > 0 && Object.keys(m.w.uses).every(u => ['air', 'water'].includes(u) || (u === 'fire' ? b.fire.lit : supHeld(b, u) >= m.w.uses[u]))) || null; }
function supWork(R, b, tick) {
  const m = supReady(b), B = b.shBuild; if (!m || !B || tick < 2 || tick >= DUSK_TICK) return; const p = b.people.find(p => p.id === m.pid) || supMaker(b, m.w); if (!p) return;
  if (!(p.ord && p.ord.kind === 'build') && !B.own) sbAdd(R, b, p, true); B.maker = p.id; // it costs them their day, like any other work on the shelter
  if (m.w.d) { if (!b.queue.some(q => q.key === m.key)) b.queue.push({ key: m.key, repeat: m.n }); return; } // older designs go through the makers' queue (sbMaking lends the hands)
  if (tick % Math.max(1, Math.floor((DUSK_TICK - 2) / SUP.tries)) !== 0) return;
  const had = supHeld(b, m.key), out = tqRun(R, b, m.w.t, p), got = supHeld(b, m.key) - had; if (got > 0) { m.n--; const D = b.sup.done; if (!D[m.key]) { D[m.key] = 1; msg(R, `${nameOf(R, p)} makes ${m.w.name.toLowerCase()} for ${sbName(sbById(b, B.uid) || {})}.`, 'good'); } } }
if (typeof module !== 'undefined') module.exports = { supPlan, supStep, gatherList };
