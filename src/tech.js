// ------------------------------------------------------------- techniques: methods kept in people's heads
// A technique is a strip of steps drawn by the player: which thing, struck or worked with which other thing, where, how hard,
// and what lies under it. Nobody crafts one object at a time: once someone has done it, makers repeat the method,
// and how well it comes out depends on their skill in it, the place and the materials. Skills live in people (p.skills['tq:'+id]):
// they spread at gatherings and die with the last person who knows them.
const TQ_MAT = { // what each heap or find is, as stuff
  cobble: { hard: 6, tough: .75, knap: .35, stone: 1 }, flint: { hard: 7, tough: .4, knap: .95, stone: 1 }, pyrite: { hard: 6.5, tough: .5, knap: .15, stone: 1, spark: 1 },
  find: { hard: 3, tough: .3, knap: .1, stone: 1 }, stick: { hard: 3, wood: 1 }, pole: { hard: 3.5, wood: 1 }, root: { hard: 1 }, fungus: { hard: 1, tinder: .9 }, grass: { hard: 0, tinder: .7 }, bark: { hard: 1, tinder: .45 },
};
const TQ_HEAPS = ['pebble', 'flint', 'stick', 'pole', 'grass', 'bark'];
const TQ_ACTS = ['hit', 'press', 'scrape', 'twirl', 'blow'];
const TQ_FORCE = [.35, .65, 1];
const TQ_ROOT_C = .0003;
const TQ_TRIES = 3; // tries one person can make in a day
function tqInit(b) { b.techs = b.techs || []; b.tqSeq = b.tqSeq || 1; }
function tqMatOf(k) { if (k === 'pebble') return 'cobble'; if (k === 'food:roots') return 'root'; if (k.startsWith('f:')) { const f = k.slice(2); return f === 'pyrite' ? 'pyrite' : f === 'fungus' ? 'fungus' : 'find'; } return TQ_MAT[k] ? k : 'find'; }
function tqHave(b, k) { if (k.startsWith('f:')) return Math.floor((b.finds[k.slice(2)] || { n: 0 }).n); if (k === 'food:roots') return Math.floor((b.food.roots || 0) / TQ_ROOT_C); return Math.floor(b.items[k] || 0); }
function tqShelf(b) { const out = []; for (const k of TQ_HEAPS) if ((b.items[k] || 0) >= 1 || k === 'pebble' || k === 'stick') out.push(k);
  for (const f in b.finds) if (b.finds[f].n >= 1) out.push('f:' + f); if ((b.food.roots || 0) > TQ_ROOT_C) out.push('food:roots'); return out; }
const tqPlaceOk = (R, b, place) => place !== 'stone' || (typeof flatNear === 'function' && flatNear(R, b.camp, 3) >= 0);
// where people can work: a flat stone in a cave or among rocks, or the bare ground
function flatNear(R, t, d) { if (!R.flat) return -1; let best = -1, bd = 1e9; const S = R.S, x0 = t % S, y0 = (t / S) | 0;
  for (let dy = -d; dy <= d; dy++) for (let dx = -d; dx <= d; dx++) { const x = x0 + dx, y = y0 + dy; if (x < 0 || y < 0 || x >= S || y >= S) continue; const i = y * S + x; if (R.flat[i] && Math.hypot(dx, dy) < bd) { bd = Math.hypot(dx, dy); best = i; } } return best; }
function workPlace(R, b, t) { t = t == null ? b.camp : t; return flatNear(R, t, R.cave[t] ? 0 : 1) >= 0 ? 'stone' : 'ground'; }
function newTech(b, steps, extra) { tqInit(b); const t = Object.assign({ id: b.tqSeq++, steps: steps || [], keep: 0, place: 'ground', day: 0 }, extra || {}); b.techs.push(t); return t; }
const tqStep = () => ({ tool: null, target: null, under: null, act: 'hit', force: 2, spot: { x: .8, y: -.1 } });
// ---------------------------------------------------------------- one run of the method
// ctx: { skill 0..1, dice() -> [0,1), wet, place, ideal }. Returns what happened at each step and what came out.
function tqSim(b, t, ctx) {
  const dice = ctx.ideal ? () => .5 : ctx.dice, sk = ctx.ideal ? 1 : ctx.skill, place = ctx.place || t.place, inPlay = {}, born = [], uses = {}, log = [];
  const fresh = (k, n) => { const m = tqMatOf(k), M = TQ_MAT[m], j = ctx.ideal ? 1 : .85 + .3 * dice();
    const p = { id: n, src: k, mat: m, mass: { cobble: .7, flint: .8, pyrite: .5, find: .2, stick: .4, pole: 1.5, root: .12, fungus: .1, grass: .05, bark: .1 }[m] * j, len: m === 'pole' ? 2 : m === 'stick' ? .9 : .1, edge: 0, point: 0, scars: 0, smash: 0, shape: 'whole' };
    if (M && M.stone && m !== 'find') p.edge = 0; return p; };
  const get = ref => { if (!ref) return null; if (ref.startsWith('o:')) { const p = born[+ref.slice(2)]; return p && !p.gone ? p : null; }
    if (inPlay[ref] && !inPlay[ref].gone) return inPlay[ref]; if (inPlay[ref] && inPlay[ref].gone) return null;
    uses[ref] = (uses[ref] || 0) + 1; return (inPlay[ref] = fresh(ref, ref)); };
  const wetF = ctx.wet ? .45 : 1;
  t.steps.forEach((s, i) => {
    const r = { i, res: 'none', spot: { x: s.spot.x, y: s.spot.y } }; log.push(r);
    const T = get(s.target), A = get(s.tool), U = get(s.under); if (!T) { r.res = 'empty'; return; }
    const F = TQ_FORCE[(s.force || 2) - 1], MT = TQ_MAT[T.mat] || TQ_MAT.find;
    // aim: skill, and a flat stone, decide how close to the chosen spot the blow lands
    const spread = (1 - sk) * (place === 'stone' ? .3 : .55) * (s.force === 3 ? 1.25 : 1);
    if (!ctx.ideal) { r.spot.x += (dice() - .5) * 2 * spread; r.spot.y += (dice() - .5) * 2 * spread; const h = Math.hypot(r.spot.x, r.spot.y); if (h > 1) { r.spot.x /= h; r.spot.y /= h; } }
    const rad = Math.hypot(r.spot.x, r.spot.y), ev = clamp((rad - .3) / .6, 0, 1), endish = Math.abs(r.spot.x) > .65;
    r.zone = MT.wood ? (endish ? 'end' : 'middle') : rad > .72 ? 'edge' : rad > .42 ? 'shoulder' : 'middle';
    const catchOn = (chance, holder) => { if (dice() < chance) { holder.ember = 1; r.res = 'ember'; r.on = holder === U ? 'under' : 'target'; return true; } return false; };
    if (s.act === 'hit') {
      if (!A) { r.res = 'empty'; return; } const MA = TQ_MAT[A.mat] || TQ_MAT.find;
      // stone on the yellow stone: sparks
      if ((MA.spark && MT.stone) || (MT.spark && MA.stone)) { const other = MA.spark ? T : A, S = (other.mat === 'flint' ? 1 : .35) * (s.force === 1 ? .6 : 1); r.res = S > .5 ? 'sparks' : 'fewSparks';
        if (U && TQ_MAT[U.mat] && TQ_MAT[U.mat].tinder) { const tin = U.mat === 'fungus' ? 1 : U.mat === 'grass' ? .4 : .2; catchOn(S * tin * (.35 + .5 * sk) * wetF, U); r.spk = 1; }
        if (T.src && T.src.startsWith('f:')) r.reveal = T.src.slice(2); else if (A.src && A.src.startsWith('f:')) r.reveal = A.src.slice(2); return; }
      const E = .5 * Math.min(A.mass, 1.5) * Math.pow(F * 9, 2) * (place === 'stone' ? 1 : .8);
      if (T.mat === 'root') { if (E < 1.5) { r.res = 'dent'; return; } T.smash = Math.min(3, T.smash + (E > 12 ? 2 : 1)); T.shape = 'smashed'; r.res = 'smash'; return; }
      if (MT.wood) { const need = T.mat === 'pole' ? 30 : 8; if (r.zone === 'middle' && E > need) { const h = Object.assign({}, T, { id: 'o' + i, len: T.len / 2, mass: T.mass / 2 }); T.len /= 2; T.mass /= 2; T.shape = h.shape = 'snapped'; born[i] = h; r.res = 'snap'; } else if (r.zone === 'end' && MA.stone) { T.fray = 1; r.res = 'fray'; } else r.res = 'bounce'; return; }
      if (T.src && T.src.startsWith('f:')) { r.res = 'crumble'; r.reveal = T.src.slice(2); return; }
      if (!MA.stone || MA.hard < MT.hard - 2.5) { r.res = 'bounce'; return; }
      const Ee = E * clamp(MA.hard / MT.hard, .2, 1.15), flakeNeed = (.6 + 12 * (1 - ev) ** 2) * MT.tough * 1.6, splitNeed = 3 + 40 * T.mass * MT.tough;
      if (ev > .3 && Ee > flakeNeed && !(ev < .55 && Ee > splitNeed)) {
        const thin = clamp(1.3 - .15 * Math.log2(Math.max(1, Ee / flakeNeed)), .3, 1); T.scars++; T.shape = 'core';
        T.edge = Math.max(T.edge, Math.min(T.mat === 'flint' ? .75 : .5, MT.knap * (.3 + .06 * T.scars)));
        if (MT.knap < .5 && dice() < .55) { r.res = 'grit'; T.mass *= .96; return; }
        const fl = { id: 'o' + i, src: T.src, mat: T.mat, mass: T.mass * (.04 + .08 * (1 - thin)), len: .06, edge: MT.knap * (.45 + .55 * thin), point: 0, scars: 0, shape: 'flake', thin };
        T.mass -= fl.mass; born[i] = fl; r.res = 'flake'; r.thin = thin; return; }
      if (Ee > splitNeed) { const half = Object.assign({}, T, { id: 'o' + i, mass: T.mass / 2, shape: 'half', edge: MT.knap * .35 }); T.mass /= 2; T.shape = 'half'; T.edge = Math.max(T.edge, MT.knap * .35);
        if (T.mat === 'flint' && Ee > 2.5 * splitNeed) { half.shape = T.shape = 'chunk'; half.edge = T.edge = .5; r.res = 'shatter'; } else r.res = 'split'; born[i] = half; return; }
      r.res = Ee > splitNeed * .4 ? 'bruise' : 'tock'; return;
    }
    if (s.act === 'press') { if (place !== 'stone') { r.res = 'noStone'; return; }
      if (T.mat === 'root') { if (T.smash < 1) { r.res = 'roll'; return; } r.res = 'juice'; T.juice = 1; return; }
      if (MT.stone && T.mat !== 'find') { T.ground = 1; T.edge = Math.min(1, T.edge * 1.1 + .02); r.res = 'smooth'; return; } r.res = 'none'; return; }
    if (s.act === 'scrape') { if (!A) { r.res = 'empty'; return; }
      if (A.edge > .15) { if (MT.wood && r.zone === 'end') { T.point = clamp(T.point + A.edge * (.25 + .25 * sk) * [.6, 1, 1.4][s.force - 1], 0, 1); T.shape = 'pointed'; r.res = 'point'; return; }
        r.res = MT.wood ? 'shavings' : T.mat === 'root' ? 'peel' : 'blunt'; return; }
      if (TQ_MAT[A.mat] && TQ_MAT[A.mat].wood && MT.wood) { if (!catchOn((.05 + .3 * sk) * [.3, .7, 1][s.force - 1] * wetF, U && TQ_MAT[U.mat].tinder ? U : T)) r.res = s.force > 1 ? 'smoke' : 'warm'; return; }
      r.res = 'none'; return; }
    if (s.act === 'twirl') { if (!A || !(TQ_MAT[A.mat] || {}).wood || !(MT.wood || T.mat === 'bark')) { r.res = 'none'; return; }
      if (!catchOn((.1 + .5 * sk) * [.4, .8, 1][s.force - 1] * wetF * (A.point > .3 ? 1.1 : 1), U && TQ_MAT[U.mat].tinder ? U : T)) r.res = s.force > 1 ? 'smoke' : 'warm'; return; }
    if (s.act === 'blow') { if (!T.ember) { r.res = 'puff'; return; }
      const tin = U && TQ_MAT[U.mat] && TQ_MAT[U.mat].tinder && U.mat !== 'fungus' ? TQ_MAT[U.mat].tinder : 0;
      if (!tin) { if (s.force === 3) { T.ember = 0; r.res = 'out'; } else r.res = 'glow'; return; }
      if (dice() < (.45 + .45 * sk) * [.8, 1, .6][s.force - 1] * (ctx.wet ? .6 : 1) * (tin / .7)) { U.flame = 1; T.burnt = 1; r.res = 'flame'; } else { T.ember = 0; r.res = 'out'; } return; }
  });
  // what came out: shaped stones and pointed sticks are kept; fire is fire
  const pieces = Object.values(inPlay).concat(born.filter(Boolean)), prods = [];
  for (const p of pieces) { if (p.gone) continue; const M = TQ_MAT[p.mat] || {};
    if (M.stone && p.mat !== 'find' && p.mat !== 'pyrite' && p.shape !== 'whole' && p.edge >= .2) prods.push(p);
    else if (M.wood && p.point >= .3) prods.push(p); }
  const fire = pieces.some(p => p.flame);
  return { log, pieces, prods, fire, uses, ok: fire || prods.length > 0 };
}
// what a made thing is good for, from its shape and stuff (the same rules as the hands-on bench)
function tqGood(p) { const out = {}, M = TQ_MAT[p.mat] || {};
  if (M.stone) { const hand = clamp(1 - Math.abs(p.mass - .45) / .6, 0, 1), round = p.shape === 'whole' ? 1 : .4;
    out.cut = Math.round(100 * p.edge * clamp(p.mass / .03, .3, 1)); out.scrape = Math.round(85 * p.edge); out.pound = Math.round(100 * hand * round * M.tough);
    out.chop = Math.round(100 * p.edge * clamp(p.mass / .5, 0, 1) * .8); out.throw = Math.round(60 * clamp(1 - Math.abs(p.mass - .3) / .5, 0, 1)); }
  if (M.wood) { out.dig = Math.round(30 + 50 * p.point); out.pierce = Math.round(60 * p.point * clamp(p.len / .3, 0, 1)); out.throw = Math.round(20 * clamp(p.len / .3, 0, 1)); }
  return out; }
function tqProdName(p) { const S = p.mat === 'flint' ? 'Flint' : p.mat === 'cobble' ? 'Cobble' : 'Stone';
  if (p.shape === 'flake') return p.thin > .7 ? `Thin ${S.toLowerCase()} flake` : `${S} flake`; if (p.shape === 'core') return p.mat === 'cobble' ? 'Cobble chopper' : 'Flint core';
  if (p.shape === 'half' || p.shape === 'chunk') return `Sharp ${S.toLowerCase()} chunk`; if (p.shape === 'pointed') return p.mat === 'pole' ? 'Pointed pole' : 'Pointed stick'; return S; }
const TQ_NAMES = {}; // skill key -> what the method does, for messages
function tqName(k) { return TQ_NAMES[k] || 'work a method'; }
function tqLabel(b, t) { const ideal = tqSim(b, t, { ideal: true }); return ideal.fire ? 'make fire' : ideal.prods.length ? 'make ' + tqProdName(ideal.prods[ideal.prods.length - 1]).toLowerCase().replace(/^(thin |sharp )/, '') + 's' : 'a method'; }
const tqKey = (t, p) => 'tq' + t.id + '_' + String(p.id).replace(/[^a-z0-9]/gi, '');
// ---------------------------------------------------------------- doing it for real: pieces are taken from the heaps, things come out
function tqMissing(b, t) { const u = tqSim(b, t, { ideal: true }).uses; return Object.keys(u).filter(k => tqHave(b, k) < u[k]); }
function tqApply(R, b, t, out, who) {
  // tinder that caught, and roots that were crushed, are used up; their carbon goes back to the air
  for (const p of out.pieces) { const k = p.src; if (!k || k.startsWith('o')) continue;
    if ((p.ember || p.flame || p.burnt) && TQ_MAT[p.mat] && TQ_MAT[p.mat].tinder) { if (k.startsWith('f:')) useFind(R, b, k.slice(2), 1); else { const c = itemC(b, k); if (useItem(b, k, 1)) R.co2[airOf(R, b.camp)] += c; } }
    if (p.mat === 'root' && p.smash) { const c = Math.min(TQ_ROOT_C, b.food.roots || 0); b.food.roots -= c; b.foodC -= c; R.co2[airOf(R, b.camp)] += c; } }
  // shaped things become the band's tools; the heap piece they came from is used up (its carbon goes into them)
  const fromSrc = {}; for (const p of out.prods) (fromSrc[p.src] = fromSrc[p.src] || []).push(p);
  const made = [];
  for (const src in fromSrc) { const ps = fromSrc[src], C = RAW[src] ? RAW[src].C : 0; if (RAW[src]) useItem(b, src, 1);
    ps.forEach((p, j) => { const key = tqKey(t, p), c = j === 0 ? C : 0, g = tqGood(p), caps = {}; for (const cap in g) if (g[cap] > 0) caps[cap] = Math.round(g[cap] * .7);
      const d = b.designs[key]; const props = { cls: TQ_MAT[p.mat].stone ? 'stone' : 'wood', mass: p.mass, len: p.len, edge: p.edge, point: p.point, caps, dur: TQ_MAT[p.mat].stone ? clamp((TQ_MAT[p.mat].tough || .5) * (.55 + .45 * Math.min(1, p.mass / .25)), .15, 1) : .45, C: c, tq: t.id };
      if (!d) b.designs[key] = { name: tqProdName(p), design: { parts: [{ src: RAW[src] ? src : 'pebble', ops: [] }], joints: [], cross: false }, props, agreed: true, made: true, bench: true, keep: 0, by: who, tq: t.id, n: 1 };
      else { const n = Math.min(8, d.n || 1); for (const cap in props.caps) d.props.caps[cap] = Math.round(((d.props.caps[cap] || 0) * n + props.caps[cap]) / (n + 1)); d.n = n + 1; props.C = d.props.C; d.props.edge = props.edge; d.props.mass = props.mass; }
      addItem(b, key, 1); made.push(key);
      // seeing a thing work is how a use is found
      const top = Math.max(0, ...Object.values(caps)); for (const [c2, v] of Object.entries(caps)) if (v >= 15 && v >= top * .7 && typeof USES !== 'undefined' && USES[c2] && !USE_VIA[c2] && !(b.uses && b.uses[c2])) { (b.uses = b.uses || {})[c2] = { who, from: key, day: R.day }; msg(R, `${who} sees that the ${tqProdName(p).toLowerCase()} could be used for ${USES[c2].name.toLowerCase()}. The band can now put such things to work.`, 'good'); } }); }
  // a find struck on stone gives away what it is
  for (const r of out.log) if (r.reveal) { const e = b.finds[r.reveal], F = FINDS[r.reveal]; if (e && !e.tests.strike) { e.tests.strike = F.tests.strike; if (F.key === 'strike' && !e.known) { e.known = true; e.who = who; msg(R, `${who} struck ${F.look.toLowerCase()} on stone. ${F.use}`, 'good'); } } }
  if (out.fire) { const first = !b.known.fireMade; b.fire.lit = true; b.fire.fuel = Math.max(b.fire.fuel || 0, 1); b.known.fireMade = 1; b.known.fireMadeBy = 'tq' + t.id; if (first) msg(R, `${who} blew on the glowing tinder and it burst into flame. Fire, made by their own hands, and they know how they did it!`, 'good'); }
  return made;
}
function tqDice(R, b) { b.tqDice = (b.tqDice || 0) + 1; return hash2(R.day, b.tqDice, 5150 + (typeof regionSeed === 'function' ? regionSeed(R) % 100000 : 0)); }
const tqDay = R => Math.floor(R.day / TICKS_PER_DAY);
function tqTriesLeft(R, b, p) { const k = (b.tqTries = b.tqTries || {})[p.id]; return k && k.day === tqDay(R) ? Math.max(0, TQ_TRIES - k.n) : TQ_TRIES; }
// the player has someone try the method; their skill shows in how close each blow lands
function tqTry(R, b, t, pid) {
  const p = b.people.find(q => q.id === pid); if (!p) return { why: 'nobody' }; if (!t.steps.length) return { why: 'empty' };
  if (!tqPlaceOk(R, b, t.place)) return { why: 'place' }; const miss = tqMissing(b, t); if (miss.length) return { why: 'miss', miss };
  if (!tqTriesLeft(R, b, p)) return { why: 'tired' };
  const k = b.tqTries[p.id] && b.tqTries[p.id].day === tqDay(R) ? b.tqTries[p.id] : (b.tqTries[p.id] = { day: tqDay(R), n: 0 }); k.n++;
  const key = 'tq:' + t.id, s = skillOf(p, key), hands = p.apt ? (p.apt.hands - 1) / 4 : .3, roof = R.cave && R.cave[b.camp];
  const out = tqSim(b, t, { skill: clamp(.15 + .6 * s + .25 * hands, .05, .97), dice: () => tqDice(R, b), wet: R.rainToday > 2 && !roof, place: t.place });
  const who = nameOf(R, p); out.made = tqApply(R, b, t, out, who);
  if (out.ok) { if (!t.who) { t.who = who; t.day = R.day; t.name = tqLabel(b, t); TQ_NAMES['tq:' + t.id] = t.name; lifeLog(R, p, `Worked out how to ${t.name}.`); } giveSkill(p, key, Math.max(s + .04 * (1 - s), t.who === who && s < .55 ? .55 : 0)); }
  else giveSkill(p, key, Math.min(.5, s + .015));
  if (out.fire) giveSkill(p, 'fire', Math.max(skillOf(p, 'fire'), skillOf(p, key)));
  t.tries = (t.tries || 0) + 1; return out;
}
// ---------------------------------------------------------------- makers repeat known methods; the fire-maker relights at dusk
function tqKnowers(b, t) { return b.people.filter(p => p.age >= 12 && skillOf(p, 'tq:' + t.id) >= .15).sort((x, y) => skillOf(y, 'tq:' + t.id) - skillOf(x, 'tq:' + t.id)); }
function tqHas(b, t) { let n = 0; for (const k in b.designs) if (b.designs[k].tq === t.id) n += b.items[k] || 0; return n; }
function tqRun(R, b, t, p) { const key = 'tq:' + t.id, s = skillOf(p, key), hands = p.apt ? (p.apt.hands - 1) / 4 : .3, roof = R.cave && R.cave[b.camp];
  const out = tqSim(b, t, { skill: clamp(.15 + .6 * s + .25 * hands, .05, .97), dice: () => tqDice(R, b), wet: R.rainToday > 2 && !roof, place: t.place });
  tqApply(R, b, t, out, nameOf(R, p)); giveSkill(p, key, Math.min(1, s + (out.ok ? .02 : .008) * (1 - s))); return out; }
function techStep(R, b) {
  if (!b.techs || !b.techs.length) return;
  if (R.day % TICKS_PER_DAY === DUSK_TICK && !b.fire.lit && b.makeFire !== false) { // fire on demand, by whoever knows a way
    for (const t of b.techs) { if (!tqSim(b, t, { ideal: true }).fire || tqMissing(b, t).length || !tqPlaceOk(R, b, t.place)) continue; const p = tqKnowers(b, t)[0]; if (!p) continue;
      const out = tqRun(R, b, t, p); msg(R, out.fire ? `The fire was out. ${nameOf(R, p)} made a new one before dark.` : `The fire was out. ${nameOf(R, p)} tried to make a new one, but it would not catch tonight.`, out.fire ? 'good' : 'info'); if (out.fire) break; } }
  if (R.day % TICKS_PER_DAY !== 2 || !b.jobs.craft) return; // makers work in the morning
  let hands = b.jobs.craft;
  for (const t of b.techs) { if (hands <= 0) break; if (!(t.keep > 0) || tqHas(b, t) >= t.keep || !tqPlaceOk(R, b, t.place)) continue;
    for (const p of tqKnowers(b, t)) { if (hands <= 0 || tqHas(b, t) >= t.keep || tqMissing(b, t).length) break; hands--; tqRun(R, b, t, p); } }
}
// ---------------------------------------------------------------- an accident at work leaves a picture in someone's head: a first draft of a method
function tqDraft(R, b, k, who) { tqInit(b); const fung = b.finds.fungus && b.finds.fungus.n >= 1 ? 'f:fungus' : null;
  const S = { strike: [{ tool: 'f:pyrite', target: 'flint', under: fung, act: 'hit', force: 2, spot: { x: .78, y: .1 } }],
    handDrill: [{ tool: 'stick', target: 'stick', under: null, act: 'twirl', force: 2, spot: { x: .1, y: 0 } }],
    plough: [{ tool: 'stick', target: (b.items.pole || 0) >= 1 ? 'pole' : 'stick', under: null, act: 'scrape', force: 3, spot: { x: 0, y: 0 } }] }[k];
  if (!S) return null; if (b.techs.some(t => t.seen === k)) return null; return newTech(b, S, { seen: k, seenBy: who, draft: true }); }
