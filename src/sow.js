// ---------------------------------------------------------------- planting: found out at the bench, done by people
// Nobody is given a list of things to plant. Whoever lays a seed, a root or a shoot on the bench, digs a hollow, puts it in and
// pushes the earth back has really done so: a small patch of earth beside the camp holds it from then on (R.sown). What comes of
// it depends on how it was done, for each plant in its own way, and shows only after some warm days: green shoots, or the reason
// why there are none. Once shoots have come up the band knows how to plant that one, and the player can send somebody: they fetch
// the seed where it grows or from the stores, walk there, dig, set it and cover it. Then the plant grows for as long as such a plant needs.
// lo, hi: how deep it has to lie, in the picture of the bench (a hand scratches 10 deep, a pointed stick 30 or more); food: the store
// it can be taken from; warm: warm days until it shows; years: until it bears
const SOW = {
  hazel: { form: 'nut', lo: 12, hi: 34, food: 'nuts', w: 'hazelnuts', plant: 'Planted hazels', warm: 4, years: 3 },
  blueberry: { form: 'twig', lo: 14, hi: 48, w: 'berry twigs', plant: 'Planted berry bushes', warm: 3, years: 2 },
  tubers: { form: 'root', lo: 16, hi: 48, food: 'roots', w: 'small roots', plant: 'Planted roots', warm: 2.5 },
  potato: { form: 'root', lo: 16, hi: 48, food: 'roots', w: 'small potatoes', plant: 'Planted potatoes', warm: 2.5 },
  taro: { form: 'root', lo: 12, hi: 48, food: 'roots', w: 'taro roots', plant: 'Planted taro', warm: 2.5 },
  banana: { form: 'twig', lo: 16, hi: 48, w: 'banana shoots', plant: 'Planted bananas', warm: 2, years: 1.5 },
  wheat: { form: 'grain', lo: 3, hi: 17, food: 'grain', w: 'wheat and barley grains', plant: 'Planted wheat and barley', warm: 2 },
  rice: { form: 'grain', lo: 3, hi: 17, food: 'grain', w: 'rice grains', plant: 'Planted rice', warm: 2 },
  millet: { form: 'grain', lo: 3, hi: 17, food: 'grain', w: 'millet grains', plant: 'Planted millet', warm: 1.5 },
  sorghum: { form: 'grain', lo: 3, hi: 17, food: 'grain', w: 'sorghum grains', plant: 'Planted sorghum', warm: 1.5 },
  quinoa: { form: 'grain', lo: 3, hi: 16, food: 'grain', w: 'quinoa grains', plant: 'Planted quinoa', warm: 1.5 },
  maize: { form: 'pea', lo: 8, hi: 28, food: 'grain', w: 'teosinte grains', plant: 'Planted teosinte', warm: 2 },
  sunflower: { form: 'pea', lo: 8, hi: 28, food: 'grain', w: 'sunflower seeds', plant: 'Planted sunflowers', warm: 2 },
  lentil: { form: 'pea', lo: 8, hi: 28, food: 'beans', w: 'lentils', plant: 'Planted lentils', warm: 2 },
  soybean: { form: 'pea', lo: 8, hi: 28, food: 'beans', w: 'soybeans', plant: 'Planted soybeans', warm: 2 },
  beans: { form: 'pea', lo: 8, hi: 28, food: 'beans', w: 'beans', plant: 'Planted beans', warm: 2 },
  cowpea: { form: 'pea', lo: 8, hi: 28, food: 'beans', w: 'cowpeas', plant: 'Planted cowpeas', warm: 2 },
  squash: { form: 'pea', lo: 9, hi: 30, food: 'squash', w: 'squash seeds', plant: 'Planted squash', warm: 2 },
  seeds: { form: 'grain', lo: 3, hi: 17, w: 'grass seeds', plant: 'Planted grass', warm: 2 }, // the heads of the tall grass: they make a field (R.field)
};
const SOW_C = .0003, SOW_PLOT = .0018, SOW_FIELD = 4; // food that goes into the earth in a trial and for a whole patch; handfuls of grass seed for a field
const SOW_FAR = 9, SOW_NEAR = 6, SOW_WARM = 5; // how far people go for seed and to plant; from how many degrees on a seed wakes up
const sowOf = ref => ref.startsWith('sd:') ? ref.slice(3) : null, sowPiece = p => p.src === 'food:roots' ? 'tubers' : sowOf(p.src || ''); // roots from the stores can be put back as well
const sowWet = k => !!(SRC_KINDS[k] && SRC_KINDS[k].wet);
const sowWord = k => k === 'seeds' && SRC_KINDS.meadow ? SOW.seeds.w : SOW[k].w;
const sowIn = (R, i) => (R.sown || []).find(x => x.i === i) || null;
// what the band planted bears nothing until it has grown up (s.y: years; older saves: a little less than one)
const srcGrowTime = s => (s.y || .84) * 360;
const srcGrowing = (R, s) => !!s.planted && R.day - s.planted < srcGrowTime(s);
// the best plants to take seed from: wild ones nearby, or better those the band set before, if they have borne. That is how a wild plant slowly becomes a crop
function sowFrom(R, b, k) { let best = null, bd = 1e9; for (const s of R.srcs || []) { if (s.k !== k || srcGrowing(R, s) || srcYoung(R, s)) continue; const d = dist(R, s.idx, b.camp); if (d >= SOW_FAR || !seenBy(R, s.idx) || !srcKnown(b, s)) continue; const v = d - (s.planted ? 20 + (s.gen || 0) * 9 : 0); if (v < bd) { bd = v; best = s; } } return best; }
// where seed for it can be had right now: { s: the spot it comes from, store: taken from the food at camp }, or why not
function sowSeed(R, b, k, c = SOW_PLOT) {
  if (k === 'seeds') return (b.items.seeds || 0) >= SOW_FIELD ? { store: 1 } : { why: 'it takes 4 handfuls of grass seed' };
  const W = SOW[k], K = SRC_KINDS[k], s = sowFrom(R, b, k); if (!s) return { why: 'none grows near camp' }; if (W.food && (b.food[W.food] || 0) >= c) return { s, store: 1 };
  if (W.form !== 'twig' && W.form !== 'root' && !foodSeason(K, seasonOf(R))) return { s, why: 'it bears no seed in this season' };
  if (R.picked[s.idx] > .78) return { s, why: 'the plants nearby are picked bare' }; return { s }; }
// for the shelf of the bench: whatever somebody could lay their hands on today
function sowShelf(R, b) { sowInit(R, b); b.sd = Object.keys(SOW).filter(k => !sowSeed(R, b, k, SOW_C).why); return b.sd; }
// games from before: what they have growing, they know how to plant. An idea that nobody tried out comes back as one for the bench
function sowInit(R, b) { if (b.plants) return; b.plants = {}; if (b.know.food.sow) { const L = (R.srcs || []).filter(s => s.planted && SOW[s.k]).map(s => s.k).concat(Object.keys(b.tame || {}), b.hearthPlanted || []); for (const k of L) if (SOW[k] && !b.plants[k]) b.plants[k] = { day: R.day, old: 1 }; if (!L.length && !b.fields.length) delete b.know.food.sow; }
  if (b.fields.length) { b.plants.seeds = { day: R.day, old: 1 }; if (!b.know.food.sow) { b.know.food.sow = 1; (b.skillMax = b.skillMax || {}).sow = 1; const p = someAdult1(b); if (p) { giveSkill(p, 'sow', 1); b.know.who.sow = nameOf(R, p); } } } if (b.keepIdeas) b.keepIdeas = b.keepIdeas.filter(x => x.w !== 'sow'); }
const someAdult1 = b => b.people.filter(p => p.age >= 12).sort((x, y) => skillOf(y, 'sow') - skillOf(x, 'sow') || ((y.xp || {}).gather || 0) - ((x.xp || {}).gather || 0))[0] || null;

// ---- at the bench: earth pushed back with the hand. What lies in the hollow is under the earth then, and what lies on open ground gets a thin cover
function sowFill(r, pts, f, o) { // o: what the scene holds (tech.js)
  const xs = pts.map(q => q[0]), x0 = Math.min(...xs), x1 = Math.max(...xs), ext = C => { const P = o.polyOf(C), y = P.map(q => q[1]); return [Math.min(...y), Math.max(...y)]; }; if (!pts.some(q => q[1] >= TQ_GY - 45) || o.place === 'basin') { r.res = r.res || 'none'; return; }
  const H = o.holes.filter(h => !h.rock && Math.min(x1, h.x + h.w / 2) - Math.max(x0, h.x - h.w / 2) > h.w * .35), flat = C => C.x > x0 - 12 && C.x < x1 + 12 && ext(C)[1] > TQ_GY - 7 && !(o.place === 'stone' && C.x > TQ_SLAB.x0 && C.x < TQ_SLAB.x1);
  const bury = (Cs, x, w, d) => { const S = []; for (const C of Cs) { const k = sowPiece(C.p), [top] = ext(C); if (!k) { if (d > 4 && top >= TQ_GY - 1) o.gone(C, f); else if (d > 4) o.lift(C); continue; } const wet = o.water.some(W => !W.gone && Math.abs(W.x - x) < w / 2 + 8), upright = Math.abs(Math.sin(C.a || 0)) > .75;
      S.push({ k, up: SOW[k] && SOW[k].form === 'twig' && upright && ext(C)[1] - top > d + 8 ? 1 : 0, wet: wet ? 1 : 0, roast: C.p.roast ? 1 : 0, smash: C.p.smash ? 1 : 0, x: Math.round(C.x), a: C.a || 0 }); o.gone(C, f); }
    for (const W of o.water) if (!W.gone && d > 4 && Math.abs(W.x - x) < w / 2 + 8) { W.p.gone = 1; W.gone = 1; r.ev.push({ f, k: 'gone', on: W.p.id }); }
    o.mounds.push({ x, w, d, S }); r.ev.push({ f, k: 'fill', x, w }); return S.length; };
  let n = 0; for (const h of H) { const Cs = o.live.filter(C => Math.abs(C.x - h.x) < h.w / 2 + 2 && ext(C)[1] > TQ_GY - 32); o.holes.splice(o.holes.indexOf(h), 1); n += bury(Cs, h.x, h.w, h.d); }
  if (!H.length) { const Cs = o.live.filter(C => sowPiece(C.p) && flat(C)); if (!Cs.length) { r.res = r.res || 'none'; return; } n = bury(Cs, Math.round((x0 + x1) / 2), clamp(x1 - x0, 30, 90), 4); }
  r.res = n ? 'sown' : 'filled'; }
// what has been put into the earth when a method ends, one line for each plant, the best first; what still lies open belongs to the mice
function sowResult(mounds, pieces) { const out = {}; for (const m of mounds) for (const s of m.S) { const x = { k: s.k, d: m.d, up: s.up, wet: s.wet, roast: s.roast, smash: s.smash }; x.bad = sowJudge(x); if (!out[s.k] || out[s.k].bad && !x.bad) out[s.k] = x; }
  for (const p of pieces) { const k = !p.gone && p.src && sowOf(tqBase(p.src)); if (k && !out[k]) out[k] = { k, bad: 'bare' }; } return Object.values(out); }
function sowJudge(x) { const W = SOW[x.k]; if (!W) return 'bare'; return x.roast ? 'roast' : x.smash ? 'smash' : W.form === 'twig' && !x.up ? 'lying' : x.d < W.lo ? 'shallow' : x.d > W.hi ? 'deep' : sowWet(x.k) && !x.wet ? 'dry' : ''; }
// they take a handful of food, or go and pick it: the carbon in it goes into the earth there
function sowTake(R, b, k, c, i, s) { if (k === 'seeds') { const n = useItem(b, 'seeds', SOW_FIELD); R.somC[i] += itemC(b, 'seeds') * n; return; } const f = SOW[k].food, got = f ? Math.min(c, b.food[f] || 0) : 0; if (got > 0) { b.food[f] -= got; b.foodC -= got; b.C -= got; R.litC[i] += got; } if (s && got < c * .9) R.picked[s.idx] = Math.min(.95, R.picked[s.idx] + (c >= SOW_PLOT ? .2 : .05)); }
// after a real try: each plant that was put into the earth has its own small patch beside the camp
function sowTry(R, b, t, out, who, pid) {
  const said = []; sowInit(R, b); for (const x of out.sown || []) { if (!SOW[x.k]) continue; if (x.k === 'tubers' && !sowFrom(R, b, 'tubers') && sowFrom(R, b, 'potato')) x.k = 'potato'; // a root from the stores is what grows here
    const w = sowWord(x.k), S = sowSeed(R, b, x.k, SOW_C);
    if (x.bad === 'bare') { sowTake(R, b, x.k, SOW_C, b.camp, S.s); said.push(`${who} left the ${w} lying on the open ground. By evening the mice and the birds had eaten them.`); continue; }
    const i = sowSpot(R, b, x.k); if (i < 0) { said.push(sowWet(x.k) && !x.bad ? `There is no wet ground near camp where the ${w} could grow.` : 'There is no free ground near camp to plant in.'); continue; }
    sowTake(R, b, x.k, SOW_C, i, S.s); sowLay(R, b, { i, k: x.k, who, pid, bad: x.bad, d: x.d, gen: S.s && S.s.planted ? (S.s.gen || 0) + 1 : 0, tool: sowDugWith(t), tq: t.id, steps: JSON.stringify(t.steps), place: t.place, idea: t.idea || null });
    const text = `${who} pushed the earth back over the ${w}, at a spot beside the camp. Now they have to wait and see if anything comes up.`; said.push(text); msg(R, text, 'info'); }
  return said; }
function sowLay(R, b, x) { x.day = R.day; x.w = 0; (R.sown = R.sown || []).push(x); R._sowV = (R._sowV || 0) + 1; }
function sowSpot(R, b, k) { const S = R.S, x0 = b.camp % S, y0 = (b.camp / S) | 0; let best = -1, bd = 1e9; for (let dy = -5; dy <= 5; dy++) for (let dx = -5; dx <= 5; dx++) { const x = x0 + dx, y = y0 + dy; if (x < 0 || y < 0 || x >= S || y >= S) continue; const i = y * S + x, d = Math.hypot(dx, dy) + (R.bioC[i] > 8 ? 3 : 0) + (d0 => d0 < 1.5 ? 2 : 0)(Math.hypot(dx, dy)); if (d < bd && !sowWhy(R, b, i, k, 1)) { bd = d; best = i; } } return best; }
const wetGround = (R, i) => !!(R.marsh && R.marsh[i]) || nbrs8(R, i).some(j => R.type[j] === 2);
// why nothing can be planted on this spot
function sowWhy(R, b, i, k, trial) { const wet = k && sowWet(k); if (R.type[i] !== 0) return 'there is no room here'; if (dist(R, i, b.camp) > SOW_NEAR) return 'too far from camp'; if (sowIn(R, i)) return 'something is in the ground here already'; if (srcOf(R, i)) return 'something else grows or lies here'; if (i === b.camp || R.field[i] || R.bld[i] || (R.marsh && R.marsh[i] && !wet) || (R.cave && R.cave[i])) return 'there is no room here';
  if (!reachable(R, i)) return 'nobody can get there'; if (wet && !wetGround(R, i)) return 'it needs wet ground, beside water'; if (!trial && (seasonOf(R) === 3 && R.T < SOW_WARM)) return 'the ground is too cold'; return ''; }

// ---- day after day: what lies in the earth wakes up when it is warm, or does not. It happens also when nobody is there to see it
const SOW_BAD = {
  shallow: (w, n) => `Something small dug up the ${w} that ${n} had covered. They did not lie deep enough.`,
  deep: (w, n) => `Nothing came up where ${n} buried the ${w}. Dug out again, they had grown long pale shoots that never reached the light. They lay too deep.`,
  lying: (w, n) => `The ${w} that ${n} buried have rotted. No leaf of them ever saw the light.`,
  roast: (w, n) => `Nothing came up where ${n} buried the ${w}. What has lain by the fire does not wake up again.`,
  smash: (w, n) => `Nothing came up where ${n} buried the ${w}. They were broken, and they rotted.`,
  dry: (w, n) => `The ${w} that ${n} covered came up and withered at once. Where they grow wild, they stand with their feet in the water.`,
};
function sowStep(R, b) {
  sowInit(R, b); if (R.day % TICKS_PER_DAY === 4) sowShelf(R, b); for (const p of b.people) if (p.ord && p.ord.kind === 'plant' && R.day - p.ord.day > TICKS_PER_DAY * 2) { if (p.ord.open && !fmOpened(R, p.ord.idx)) fmOpen(R, b, p.ord.idx); if (!p.ord.done && p.ord.st !== 'home') sowDone(R, b, p, p.ord); endOrder(R, b, p, true); } // never stuck at it
  if (!R.sown || !R.sown.length) return; const warm = R.T > SOW_WARM ? 1 / TICKS_PER_DAY : 0;
  for (const x of R.sown.slice()) { x.w += warm; if (x.w < SOW[x.k].warm) continue; const near = !b.trek && dist(R, x.i, b.camp) <= SOW_FAR;
    if (x.bad) { if (near) { R.sown.splice(R.sown.indexOf(x), 1); R._sowV++; const text = SOW_BAD[x.bad](sowWord(x.k), x.who); msg(R, text, 'warn'); } else if (R.day - x.day > 720) { R.sown.splice(R.sown.indexOf(x), 1); R._sowV++; } continue; }
    if (!x.up) { x.up = 1; R._sowV++; sowSprout(R, b, x); } if (near) { R.sown.splice(R.sown.indexOf(x), 1); R._sowV++; sowSeen(R, b, x); } else if (R.day - x.day > 1440) R.sown.splice(R.sown.indexOf(x), 1); } }
function sowSprout(R, b, x) { const i = x.i; if (R.type[i] !== 0 || srcOf(R, i) || R.field[i] || R.bld[i]) { x.up = 2; return; }
  if (x.k === 'seeds') { R.field[i] = 1; R.reserve[i] = 0; fmTurn(R, i, .8); if (!b.fields.includes(i)) b.fields.push(i); return; }
  R.srcAt[i] = R.srcs.length; R.srcs.push({ k: x.k, idx: i, n: 0, planted: x.day, gen: x.gen || 0, y: (SOW[x.k].years || .84) * (fmOpened(R, i) ? FM.tidy : 1), by: x.who }); R.picked[i] = .95; R._foodAround = null; }
function sowSeen(R, b, x) { const w = sowWord(x.k), p = b.people.find(q => q.id === x.pid) || someAdult1(b), first = !b.plants[x.k], K = SRC_KINDS[x.k]; if (x.up === 2) return;
  b.planted = (b.planted || 0) + 1; if (K && K.hearth) b.hearthPlanted = b.hearthPlanted || x.k; const P = placeHere(R, b); if (P) P.sown = (P.sown || 0) + 1;
  if ((x.gen || 0) > ((b.tame = b.tame || {})[x.k] || 0)) { b.tame[x.k] = x.gen; if (x.gen === 1 || x.gen === 3) msg(R, x.gen === 1 ? `They set aside the best of what they had planted, and planted that. ${K.name}: a little fatter than the wild ones.` : `${K.name}: the plants they keep choosing no longer look like the wild ones. They bear much more, and they need people.`, 'good'); }
  if (first) sowLearn(R, b, x, p); else if (!b.sowTold || b.sowTold !== tqDay(R)) { b.sowTold = tqDay(R); msg(R, `Green shoots stand where ${x.who} planted the ${w}.`, 'good'); } }
// the shoots convince everybody: no talk at the council is needed
function sowLearn(R, b, x, p) { const w = sowWord(x.k), new1 = !knows(b, 'sow'), who = p ? nameOf(R, p) : x.who; b.plants[x.k] = { day: R.day, who: x.who, d: x.d, tq: x.tq, tool: x.tool || [] };
  b.know.food.sow = 1; (b.skillMax = b.skillMax || {}).sow = 1; if (new1 || !b.know.who.sow) { b.know.who.sow = x.who; b.know.from.sow = inspiredBy(b, 'sow', b.caps || {}); } if (p) { giveSkill(p, 'sow', 1); xp(p, 'gather', 4); xp(p, 'nature', 4); lifeLog(R, p, `Found out how to plant ${w}.`); } for (const q of b.people) if (q !== p && q.age >= 12) giveSkill(q, 'sow', .2);
  msg(R, `Where ${x.who} put the ${w} into the ground, small green shoots came up. From now on the band knows how to plant them: right-click a place near camp, or press and hold, and somebody goes.`, 'good'); if (p) moment(R, b, p, 'news', `${who} planted something, and it grows`, `Small green shoots came up where ${x.who} put the ${w} into the ground.`);
  for (const r of b.signIdeas || []) if (r.w === 'sow' && !r.done) { r.done = R.day; const q = b.people.find(q => q.id === r.pid); if (q) { xp(q, 'thought', 6); giveSkill(q, 'sow', .4); } msg(R, `The idea of ${r.who} works now: "${SIGN_WAYS.sow.name}". What was missing came from the bench.`, 'good'); }
  if (x.steps) { const n = 'plant ' + w, t = (b.techs || []).find(t => t.id === x.tq), own = t && !t.who && JSON.stringify(t.steps) === x.steps ? t : newTech(b, JSON.parse(x.steps), { place: x.place }); Object.assign(own, { who: x.who, day: R.day, name: n, okN: 1, tries: Math.max(1, own.tries || 0), council: 'yes', councilV: JSON.stringify(own.steps), tried: JSON.parse(x.steps), sows: x.k }); TQ_NAMES['tq:' + own.id] = n; if (p) giveSkill(p, 'tq:' + own.id, .55); } }

// ---- somebody is sent to plant. The walking is in sowui.js, here is what it does
const sowKnown = b => b.plants && knows(b, 'sow') ? Object.keys(SOW).filter(k => b.plants[k]) : [];
function sowChoices(R, b, i) { if (b.trek) return []; sowInit(R, b); return sowKnown(b).filter(k => k === 'seeds' || sowFrom(R, b, k)).map(k => ({ k, w: sowWord(k), why: sowWhy(R, b, i, k) || sowSeed(R, b, k).why || sowTool(b, k) })); }
// they dig as it was done on the bench: with the thing that dug the hole there, or with something better. What only took bare hands takes no more now
const sowTool = (b, k) => { const L = (b.plants[k] || {}).tool || []; return !L.length || ((b.caps || {}).dig || 0) >= 12 || L.some(t => (b.items[t] || 0) >= 1) ? '' : 'nothing at hand to dig with'; };
const sowDugWith = t => { const S = new Set(); for (const st of t.steps) if ((st.g || []).some(q => q.k === 'dig')) for (const o of st.objs) { const k = tqBase(o.ref); if (!/^(o:|sd:|f:|food:|air$|fire$|water$|arm$)/.test(k)) S.add(k); } return [...S]; };
const sowHand = b => b.people.filter(p => p.age >= 12 && p.health > .5 && !p.ord).sort((x, y) => (x.mode === 'pin') - (y.mode === 'pin') || skillOf(y, 'sow') - skillOf(x, 'sow') || aptScore(y, 'gather') - aptScore(x, 'gather'))[0] || null;
// seconds of digging: a field takes longer than a few holes, and a good digging tool makes it short
const sowWork = (b, k, p) => (k === 'seeds' ? 26 : SOW[k].lo >= 12 ? 15 : 10) * 30 / clamp(((b.caps || {}).dig || 0) + 8, 10, 70) * (1.25 - .35 * skillOf(p, 'sow'));
function sowGo(R, b, p, i, k) { const C = sowChoices(R, b, i).find(c => c.k === k); if (!C) return 'Nobody knows how to plant that.'; if (C.why) return `They cannot plant here: ${C.why}.`; const S = sowSeed(R, b, k); return giveOrder(R, b, p, { kind: 'plant', idx: i, k, from: null, src: S.store ? -1 : S.s.idx }); }
// they take the seed: out of the stores, or from where it grows. What it holds goes with them into the earth of that spot
function sowFetch(R, b, p, o) { const why = sowWhy(R, b, o.idx, o.k); if (why) return why; const S = sowSeed(R, b, o.k); if (S.why) return S.why; sowTake(R, b, o.k, SOW_PLOT, o.idx, S.store ? null : S.s); o.have = 1; o.gen = S.s && S.s.planted ? (S.s.gen || 0) + 1 : 0; return ''; }
// the earth is pushed back: from here on it lies there
function sowDone(R, b, p, o) { o.done = 1; if (!o.have && sowFetch(R, b, p, o) || sowWhy(R, b, o.idx, o.k)) return false; sowLay(R, b, { i: o.idx, k: o.k, who: nameOf(R, p), pid: p.id, bad: '', gen: o.gen || 0 }); xp(p, 'gather', 1.5); giveSkill(p, 'sow', Math.min(1, skillOf(p, 'sow') + .08)); lifeLogOnce(R, p, `Planted ${sowWord(o.k)} near the camp.`); return true; }
const lifeLogOnce = (R, p, t) => { if (!(p.life || []).some(l => l.text === t)) lifeLog(R, p, t); };
// what people see of a patch where something lies in the earth
function sowSay(R, x) { return `${x.who} put ${sowWord(x.k)} into the ground here. ${R.T <= SOW_WARM ? 'The earth is cold, and nothing stirs.' : 'Nothing to see yet.'}`; }
// ---- what it looks like on the bench
function sowShape(p) { const f = (SOW[sowOf(p.src || '')] || SOW.hazel).form, E = (rx, ry, n) => Array.from({ length: n }, (_, k) => [Math.cos(k / n * 6.283) * rx, Math.sin(k / n * 6.283) * ry]), s = p.smash ? .5 : 1; return f === 'twig' ? [[-30, -2.4], [30, -2.4], [30, 2.4], [-30, 2.4]] : f === 'root' ? E(15, 7 * s, 12) : f === 'nut' ? E(13, 7 * s, 12) : f === 'pea' ? E(12, 6 * s, 12) : E(13, 5 * s, 12); }
// ---- somebody thinks of it, when they have dug and gathered for long enough. They only know that much: the rest is for the bench
Object.assign(SIGN_WAYS, { sow: { name: KEEP_WAYS.sow.name, by: ['gather', 'nature'], fan: KEEP_WAYS.sow.fan, ready: (b, R) => knowsUse(b, 'dig') && R.day > 120 && seasonOf(R) !== 3 && (b.sd || []).some(k => k !== 'seeds'), doubt: KEEP_WAYS.sow.doubt,
  pitch: 'Where we dropped what we had gathered, at the old camp, new leaves came up. The plants go where we go.', gap: 'But most of it was eaten by mice, or it rotted. I do not know what the few that grew had that the others did not.', how: 'They must not lie open, the mice see everything. I want to try it here beside the camp, and I do not think that all of them like the same bed.' } });
if (typeof module !== 'undefined') module.exports = { SOW, sowStep, sowGo, sowTry };
