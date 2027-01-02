'use strict';
// ================= The band: nomadic hunter-gatherers =================
// Every item carries carbon taken from a world store; eating and burning return it to the air.
const FOOD_PER_DAY = .0003; // tC a person needs each day
const HUNGER = { hurt: .014, birth: .9 }; // hurt: health lost each tick with nothing at all to eat; birth: no children are born while people have been eating less than this
// What the band eats, kind by kind. rot: how fast it spoils compared with the band's general rate
const FOODS = {
  meat:     { name: 'Meat', rot: 1, col: '#a8443a', from: 'hunting' },
  fish:     { name: 'Fish', rot: 1.3, col: '#7aa6b8', from: 'fishing' },
  greens:   { name: 'Greens and shoots', rot: 1.4, col: '#6fa84a', from: 'foraging, spring and summer' },
  berries:  { name: 'Berries and wild fruit', rot: 1.2, col: '#8a3a6a', from: 'foraging, summer and autumn' },
  roots:    { name: 'Roots and tubers', rot: .45, col: '#a07a4a', from: 'foraging, all year (dig them up)' },
  nuts:     { name: 'Nuts and acorns', rot: .2, col: '#7a5a32', from: 'foraging under trees, autumn' },
  grain:    { name: 'Wild grain', rot: .15, col: '#d8b45a', from: 'wild grasses in some lands, or a planted spot' },
  beans:    { name: 'Beans and lentils', rot: .13, col: '#9a5a3a', from: 'foraging in the lands where they grow, summer or autumn' },
  squash:   { name: 'Squash', rot: .25, col: '#d98a3a', from: 'foraging in the lands where it grows, autumn' },
  milk:     { name: 'Milk', rot: 1.6, col: '#efe9d8', from: 'tame mothers with young' },
  fat:      { name: 'Bone fat', rot: .1, col: '#efe4c2', from: 'broken bones in water heated with hot stones' },
  seedmeal: { name: 'Seed meal', rot: .1, col: '#c8b48a', from: 'grinding stored seed' },
};
function addFood(b, k, c) { if (!(c > 0)) return; if (typeof flowT === 'function' && k !== 'seedmeal') flowT(b).found += c; b.food[k] = (b.food[k] || 0) + c; b.foodC += c; b.C += c; }
// take food out (eaten, spoiled or turned into something else); what rots fastest goes first when eating
function takeFood(b, c, rotFirst) {
  c = Math.min(c, b.foodC); if (!(c > 0)) return 0; let left = c;
  const ks = Object.keys(b.food).filter(k => b.food[k] > 0);
  if (rotFirst) { ks.sort((x, y) => FOODS[y].rot - FOODS[x].rot); for (const k of ks) { const t = Math.min(b.food[k], left); b.food[k] -= t; left -= t; if (left <= 0) break; } }
  else { const tot = ks.reduce((a, k) => a + b.food[k], 0); for (const k of ks) { const t = Math.min(b.food[k], c * b.food[k] / tot); b.food[k] -= t; left -= t; } }
  for (const k of ks) if (b.food[k] < 1e-12) delete b.food[k];
  const took = c - Math.max(0, left); b.foodC -= took; b.C -= took; return took;
}
const GATHER = { // what one gatherer could bring back in a long day beside the source (times GATHER_PACE each tick), where it comes from, and what it needs
  stick:  { rate: 8, src: 'forest', need: null },
  pole:   { rate: 2, src: 'forest', need: { cut: 15 }, slow: .4 },
  log:    { rate: .5, src: 'forest', need: { chop: 30 } },
  pebble: { rate: 6, src: 'stony', need: null },
  flint:  { rate: 3, src: 'flint', need: null },
  grass:  { rate: 7, src: 'open', need: null, season: 'dry' },
  bark:   { rate: 5, src: 'forest', need: { cut: 10 }, slow: .3 },
  birchbark: { rate: 4, src: 'forest', need: { cut: 10 }, slow: .4, clim: { t: [-8, 13], w: [.25, 1.6] } },
  reed:   { rate: 7, src: 'wet', need: null },
  clay:   { rate: 4, src: 'clay', need: { dig: 25 } },
  resin:  { rate: 2, src: 'conifer', need: { cut: 10 }, slow: .4 },
  seeds:  { rate: 4, src: 'open', need: null, season: 'seed' },
  feather: { rate: 3, src: 'wet', need: null },
};
// What people make of a material before and after they have looked at it together.
// mats[k]: 0 unknown, 1 a sample was brought back, 2 talked over (usable in the lab), 3 a use was found (gatherers fetch more)
const SAMPLE = {
  stick:  { look: 'a dead branch', saw: 'Dry, light and easy to break. It burns.', hint: '' },
  pebble: { look: 'a rounded river stone', saw: 'Hard and heavy. Good to hit with.', hint: '' },
  grass:  { look: 'a bundle of dry grass', saw: 'Light, dry, catches a spark.', hint: '' },
  pole:   { look: 'a long straight young tree', saw: 'Straight, springy, longer than a person. It bends without breaking.', hint: 'Something that bends and springs back could be tied into a curve, or made into a long handle.' },
  log:    { look: 'a heavy fallen trunk', saw: 'Heavy, burns for a long time. Too big to carry far.', hint: 'A part for something big, or fuel that lasts the night.' },
  flint:  { look: 'a dark glassy stone with a white crust', saw: 'When it cracks, the edge is sharper than any cobble: it cuts the skin of a finger.', hint: 'Strike it, or glance blows off its edge, and see what comes away.' },
  bark:   { look: 'strips of peeling bark', saw: 'It peels in long, tough strips that do not snap.', hint: 'It could be rolled into cord, or wrapped around a wound or a handle.' },
  birchbark: { look: 'white papery bark of a birch', saw: 'It is oily to the touch. Rain runs off it, and it burns with a black, sticky smoke.', hint: 'Something in it is sticky. In the open fire it all goes up in smoke.' },
  reed:   { look: 'a bundle of tall hollow stems from the river', saw: 'Long, light and bendy. They float.', hint: 'Passed over and under each other they might make something flat that holds things.' },
  clay:   { look: 'a lump of sticky grey earth from the river bank', saw: 'Soft and sticky; it keeps the print of a thumb. A bit left by the embers went hard.', hint: 'Pinch it into a shape, then think about what fire does to it.' },
  resin:  { look: 'sticky golden drops from a pine', saw: 'Sticky, smells sharp. It would melt in heat and burn bright.', hint: 'It sticks things together. Would it close a cut?' },
  seeds:  { look: 'a handful of grass heads full of seed', saw: 'Small hard grains. Chewed raw they are tough, but they keep for months.', hint: 'Crushed between stones they might become food. Pushed into the ground, they might grow.' },
  feather: { look: 'a few long feathers', saw: 'Almost no weight. Let go, it does not fall like a stone: the air holds it, and it turns until the quill points down.', hint: 'Tied to something that flies, it might hold its tail straight. And everyone wants to put one in their hair.' },
  hide:   { look: 'the raw skin of the animal', saw: 'Warm and tough, but it stiffens and stinks as it dries.', hint: 'Scraped clean with an edge it might keep. Wrapped around a body, it is warm.' },
  sinew:  { look: 'tough tendons from the kill', saw: 'They dry into threads stronger than any grass.', hint: 'Something to tie or bind with, or to string a bent pole.' },
  bone:   { look: 'bones from the kill', saw: 'Hard; they can be ground or sharpened.', hint: 'Rubbed on stone it smooths. With a hole, a cord could pass through it.' },
};
// Plant fibres: which grow in a valley depends on its climate (mean temperature t and wetness w ranges).
// ret: the stems must rot in water for a long while (retting) before the fibre comes free; then they are beaten.
// Without that, the bark peeled off in strips makes a rougher cord, which still holds well. Leaves like yucca are beaten or scraped, no soaking needed.
const FIBRE_PLANTS = {
  nettle: { name: 'Nettle stems', look: 'a bundle of tall stinging stems', saw: 'They sting, but the skin of the stem is stringy and hard to tear.', src: 'wet', t: [1, 20], w: [.35, 1.3], fibre: .8, tough: .7, ret: 1, col: '#6f8a48' },
  hemp: { name: 'Wild hemp stems', look: 'tall stems with hand-shaped leaves', saw: 'The stems are hollow and their skin pulls off in long threads.', src: 'open', t: [6, 28], w: [.2, 1.1], fibre: .9, tough: .85, ret: 1, col: '#8aa050' },
  flax: { name: 'Wild flax', look: 'thin stems with small blue flowers', saw: 'Fine stems. Their skin parts into hair-thin threads.', src: 'open', t: [5, 22], w: [.3, 1.1], fibre: .8, tough: .75, ret: 1, col: '#a8a868' },
  linden: { name: 'Lime-tree bast', look: 'soft inner bark of a lime tree', saw: 'Under the rough bark lie pale, soft layers that peel apart.', src: 'forest', t: [1, 16], w: [.35, 1.3], fibre: .7, tough: .7, ret: 1, need: { cut: 10 }, col: '#c8b088' },
  willow: { name: 'Willow withies', look: 'long whippy willow shoots', saw: 'They bend round a finger without breaking.', src: 'wet', t: [-4, 20], w: [.35, 1.3], fibre: .3, tough: .6, weave: 1, col: '#8a7a48' },
  dogbane: { name: 'Dogbane stems', look: 'red stems with milky sap', saw: 'When the stem dries, its skin cracks into fine strong strands.', src: 'open', t: [6, 24], w: [.2, .9], fibre: .75, tough: .75, col: '#9a5a40' },
  yucca: { name: 'Yucca leaves', look: 'stiff sword-shaped leaves with a sharp tip', saw: 'Beaten, the leaf falls apart into tough white threads.', src: 'open', t: [14, 40], w: [.1, .5], fibre: .7, tough: .75, col: '#7a9a6a' },
  palm: { name: 'Palm leaves', look: 'long fronds of a palm', saw: 'They split into strips that bend and hold.', src: 'forest', t: [18, 40], w: [.1, 1.3], fibre: .4, tough: .5, weave: 1, col: '#7aa04a' },
  cattail: { name: 'Cattail leaves', look: 'long flat leaves from the reed bed', saw: 'Soft, long and flat, easy to fold over each other.', src: 'wet', t: [0, 32], w: [.3, 1.3], fibre: .2, tough: .35, weave: .9, col: '#9aa860' },
};
for (const k in FIBRE_PLANTS) { const F = FIBRE_PLANTS[k];
  RAW[k] = { name: F.name, cls: 'fiber', len: 1, mass: .1, hard: 1, tough: F.tough, cord: F.ret ? F.fibre * .4 : F.fibre * .8, strips: F.ret ? 1 : 0, weave: F.weave || 0, tinder: .4, cover: .4, C: .00005, note: F.saw };
  GATHER[k] = { rate: 6, src: F.src, need: F.need || null, slow: F.need ? .4 : 0, clim: { t: F.t, w: F.w } };
  SAMPLE[k] = { look: F.look, saw: F.saw, hint: F.ret ? 'Left a long time in water, the stems might give up their threads.' : 'Twisted together, the strands could make a cord.' }; }
// does it grow in this valley at all
function growsHere(R, k) { const c = GATHER[k] && GATHER[k].clim, cl = R && R.climate; return !c || !cl || (cl.baseT >= c.t[0] && cl.baseT <= c.t[1] && cl.wet >= c.w[0] && cl.wet <= c.w[1]); }
function matState(b, k) { return RAW[k] ? (b.mats && b.mats[k]) || 0 : 3; }
function noticeSample(R, b, k, who) { // a first piece of something nobody has looked at yet
  if (!RAW[k] || matState(b, k)) return; b.mats[k] = 1; (b.samples = b.samples || []).push({ k, who, day: R.day });
  msg(R, `${who || 'Someone'} came back curious, holding ${SAMPLE[k].look}. Look at it together at the council.`, 'info');
}
function learnUse(R, b, k) { if (!RAW[k] || matState(b, k) >= 3) return; b.mats[k] = 3; if (GATHER[k]) msg(R, `Now that they know what ${RAW[k].name.toLowerCase()} is good for, gatherers can fetch more of it.`, 'good'); }
const GATHER_PACE = .2; // an armful at a time: a heap at camp grows over a day of walking, not in a moment
const FIRE_WOOD = .5; // branches' worth a fire eats each tick (about 9 in a day you play; twice that in winter)
const SRC_NAME = { forest: 'woodland', stony: 'stony ground or a riverbed', flint: 'a flint outcrop', open: 'open grassland', wet: 'a riverbank or shore', clay: 'a clay bank', conifer: 'pine woods on the hills' };
// how much wild food lies within a forager's reach of each tile, over a whole year (from the real food spots)
function foodAround(R) { if (R._foodAround) return R._foodAround; const S = R.S, F = new Float32Array(R.N);
  if (R.srcs) for (const s of R.srcs) { const K = SRC_KINDS[s.k]; if (!K.food) continue; let f = 0; for (let q = 0; q < 4; q++) f += foodSeason(K, q) + (q === 3 ? foodSeason(K, q) : 0); // winter counts twice: it is the hungry time
    const x0 = s.idx % S, y0 = (s.idx / S) | 0; for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) { const x = x0 + dx, y = y0 + dy; if (x >= 0 && y >= 0 && x < S && y < S) F[y * S + x] += f; } }
  else for (let i = 0; i < R.N; i++) F[i] = R.herbC[i] * 20;
  return (R._foodAround = F); }
// what people look for in a camp: water they can fetch by hand, wild food within a day's foraging, dry ground, not too high
// dead wood within a day's gathering of a tile, 0 (none) .. 1 (close by): a camp with none never keeps a fire
const WOOD_REACH = 9;
function woodNear(R, i, seen) { if (!R.srcs) return 1; if (!R._dead) R._dead = R.srcs.filter(s => s.k === 'deadwood' || s.k === 'snag'); let bd = 1e9; for (const s of R._dead) { if (s.n < 4 || (seen && !seen[s.idx])) continue; const d = dist(R, s.idx, i); if (d < bd) bd = d; } return bd > WOOD_REACH ? 0 : 1 - .5 * Math.max(0, bd - 3) / (WOOD_REACH - 3); }
// nobody camps in the water: rivers and shores are wider than their tiles, so a camp keeps one tile clear of them all round.
// A cave by a river or the sea is dry inside, and the river is drawn clear of it (ground.js)
function campDry(R, i) { if (R.type[i] !== 0) return false; if (R.cave && R.cave[i]) return true; return !(R.marsh && R.marsh[i]) && R.acc[i] < CFG.BROOK_ACC && !nbrs8(R, i).some(j => R.type[j] !== 0 || R.acc[j] >= CFG.BROOK_ACC); }
// the dry place nearest to where the player pointed, that people can walk to; -1 if it is wet all around
function campDrySpot(R, i) { if (campDry(R, i)) return i; const S = R.S, x0 = i % S, y0 = (i / S) | 0, D = 4; let best = -1, bd = 1e9;
  for (let dy = -D; dy <= D; dy++) for (let dx = -D; dx <= D; dx++) { const x = x0 + dx, y = y0 + dy, d = Math.hypot(dx, dy); if (x < 0 || y < 0 || x >= S || y >= S || d >= bd) continue; const j = y * S + x; if (campDry(R, j) && (typeof reachable !== 'function' || reachable(R, j))) { bd = d; best = j; } }
  return best; }
function campScore(R, i) { if (!campDry(R, i)) return -1e9;
  const w = waterNear(R, i, 3); return (w < 0 ? -20 : 10 - dist(R, i, w) * 2) + foodAround(R)[i] * .25 + woodNear(R, i) * 12 + (R.bioC[i] > 20 ? -3 : 0) - R.elev[i] * 10; }
function bandInit(R, planet) {
  const S = R.S; let best = -1, bs = -1e9;
  for (let i = 0; i < R.N; i++) {
    if (R.type[i] !== 0) continue; const x = i % S, y = (i / S) | 0; if (x < 8 || y < 8 || x > S - 8 || y > S - 8) continue;
    const sc = campScore(R, i) + hash2(i, 5, R.seed) * 3;
    if (sc > bs) { bs = sc; best = i; }
  }
  const people = [];
  for (let k = 0; k < 14; k++) people.push({ id: k, age: k < 9 ? 18 + Math.floor(hash2(k, 1, R.seed) * 25) : 4 + Math.floor(hash2(k, 2, R.seed) * 12), health: 1, x: best % S + .5, y: ((best / S) | 0) + .5, tx: 0, ty: 0, job: 'idle' });
  R.band = {
    camp: best, people, C: 0, foodC: .02, food: { roots: .012, berries: .008 }, cookedShare: 0, traps: [], boneV: 1, items: { stick: 6, pebble: 3, grass: 4 }, mats: { stick: 3, pebble: 3, grass: 3 }, samples: [], designs: {}, nextId: 1,
    jobs: { forage: 7, hunt: 0, fish: 0, gather: 1, craft: 1, fire: 0 }, wish: { stick: 20, pebble: 6, grass: 12 }, queue: [], orders: [],
    fire: { lit: false, fuel: 0 }, tiles: {}, fields: [], settled: false, makeFire: true,
    stats: { food: 0, hunted: 0, fished: 0, years: [] }, known: {}, yearLog: [], warm: 1, fed: 1, births: 0, deaths: 0,
  };
  const b = R.band; knowInit(b); for (const p of people) nameOf(R, p); for (const k in b.items) b.C += RAW[k].C * b.items[k];
  // the band's opening stock of carbon came from the land around the camp
  const take = b.C + b.foodC; R.litC[best] -= take; if (R.litC[best] < 0) { R.somC[best] += R.litC[best]; R.litC[best] = 0; }
  R.onHarvest = i => harvestField(R, i);
  msg(R, 'A band of 14 people walks into the valley with a few sticks, stones and a bundle of grass. No fire, no tools.', 'info');
  if (typeof herdInit === 'function') herdInit(R); // the valley's own wild animals (herd.js)
  if (typeof pathInit === 'function') pathInit(R); // which group the player follows, and the one left behind
}
const adults = b => b.people.filter(p => p.age >= 12).length;
function addItem(b, k, n) { b.items[k] = (b.items[k] || 0) + n; b.C += itemC(b, k) * n; }
function useItem(b, k, n) { n = Math.min(n, b.items[k] || 0); b.items[k] = (b.items[k] || 0) - n; b.C -= itemC(b, k) * n; return n; }
function tileTags(R, i) {
  const t = [];
  if (R.type[i] !== 0) return t;
  if (R.bioC[i] > 8) t.push('forest');
  if (R.bioC[i] > 8 && R.elev[i] > .55) t.push('conifer');
  if (R.herbC[i] > .15) t.push('open');
  if (R.stone[i] || (!R.tall && R.elev[i] > .7)) t.push('stony');
  if (R.flint[i]) t.push('flint');
  if (R.clay[i]) t.push('clay');
  if ((R.marsh && R.marsh[i]) || R.acc[i] >= CFG.BROOK_ACC) t.push('wet'); // a bog, or a brook running through
  else for (const j of nbrs8(R, i)) if (R.type[j] === 1 || R.type[j] === 2) { t.push('wet'); if (!t.includes('stony')) t.push('stony'); break; }
  return t;
}
// ---- who works where. People keep their own will (they choose their spot round camp), but the player can give
// someone a job and a work area of their own (Banished-style). Skill in the discipline makes the work go better.
function workArea(b, p) { return p && p.mode === 'pin' && p.area ? p.area : null; }
function workerSkill(p, d, b) { if (!p) return 1; const x = (p.xp || {})[d] || 0; return .8 + .4 * Math.min(1, x / (typeof WISE_XP !== 'undefined' ? WISE_XP : 110)) + (p.enl && p.enl[d] ? .15 : 0) + (typeof shopBonus === 'function' ? shopBonus(b || p._band, p, d) : 0); }
// the people on a job (people with no person yet, in a fresh world, count as plain hands)
function workersOf(b, job) { const l = b.people.filter(p => p.age >= 12 && p.role === job); for (const p of l) Object.defineProperty(p, '_band', { value: b, enumerable: false, configurable: true, writable: true }); while (l.length < (b.jobs[job] || 0)) l.push(null); return l; }
// a long walk out and back eats into the day
function walkShare(R, b, c) { return 1 / (1 + Math.max(0, dist(R, c, b.camp) - 4) / 8); }
// ---- what the band has seen with its own eyes: only there do they know where to find things
function seenInit(R, b) { if (!b.seen || b.seen.length !== R.N) { b.seen = new Uint8Array(R.N); reveal(R, b, b.camp, 7); } return b.seen; }
function reveal(R, b, c, r) { if (!b.seen) b.seen = new Uint8Array(R.N); const S = R.S, x0 = c % S, y0 = (c / S) | 0; let n = 0;
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (dx * dx + dy * dy > r * r) continue; const x = x0 + dx, y = y0 + dy; if (x < 0 || y < 0 || x >= S || y >= S) continue; const i = y * S + x; if (!b.seen[i]) { b.seen[i] = 1; n++; } } return n; }
const seenBy = (R, i) => !R.band || !R.band.seen || !!R.band.seen[i];
// someone of their own will walks out to look for what the band lacks (or the player sent a scout)
function scoutStep(R, b) {
  if (R.day % TICKS_PER_DAY !== 5) return; const caps = b.caps || {};
  const lack = Object.keys(b.wish).filter(k => (b.items[k] || 0) < b.wish[k] * .5 && GATHER[k] && matState(b, k) >= 3 && /within a day/.test(gatherBlock(R, b, k, caps)));
  const F = (b.sup && b.sup.first) || {}, waits = k => F[k] > (b.items[k] || 0); lack.sort((x, y) => waits(y) - waits(x)); const due = lack.length > 0 && waits(lack[0]) ? lack[0] : null; // a building waits for it: they look every day
  const hungry = b.landLeft != null && b.landLeft < .45;
  const wood = lack.includes('stick'); // without dead wood there is no fire: they look for it every day
  if (!lack.length && !hungry) return; if (R.rnd() > (wood || due ? 1 : .35)) return;
  const who = b.people.filter(p => p.age >= 14 && p.mode !== 'order' && p.health > .6); if (!who.length) return;
  const p = who[Math.floor(R.rnd() * who.length)], i = scoutOut(R, b, p, wood ? 6 : 0, wood); if (i < 0) return;
  if (wood) { const s = srcNear(R, b.camp, 'stick', 14)[0]; if (s >= 0) { msg(R, `${nameOf(R, p)} found fallen wood to the ${dirName(R, b.camp, s)}. The gatherers will fetch it.`, 'good'); return; } }
  if (due) { const s = matNear(R, b.camp, due, 14)[0]; if (s >= 0) { msg(R, `${nameOf(R, p)} found ${RAW[due].name.toLowerCase()} to the ${dirName(R, b.camp, s)}. The gatherers will fetch it.`, 'good'); return; } }
  const what = lack.length ? (RAW[lack[0]] ? RAW[lack[0]].name : lack[0]).toLowerCase() : 'fresh food';
  msg(R, `${nameOf(R, p)} went looking for ${what} beyond the known land, and came back knowing ${dirName0(R, b.camp, i)} a little better.`, 'info');
}
// walk out to land nobody has seen yet, 8 to 17 tiles from camp, and see it; returns the tile, or -1
function scoutOut(R, b, p, r, woods) { const S = R.S; seenInit(R, b); // woods: head for tall old trees, which show from afar
  for (let t = 0; t < (woods ? 60 : 14); t++) { const a = R.rnd() * 6.283, d = 8 + R.rnd() * 9, x = Math.round(b.camp % S + Math.cos(a) * d), y = Math.round(((b.camp / S) | 0) + Math.sin(a) * d);
    if (x < 1 || y < 1 || x >= S - 1 || y >= S - 1) continue; const i = y * S + x; if (b.seen[i] || (woods && t < 40 && R.bioC[i] < Math.min(16, oldWoodC(R))) || R.type[i] === 1 || (typeof reachable === 'function' && !reachable(R, i))) continue;
    if (reveal(R, b, i, r || 5) < 8) continue; if (p && typeof xp === 'function') xp(p, 'nature', .6); return i; }
  return -1; }
const dirName0 = (R, a, c) => typeof dirName === 'function' ? 'the ' + dirName(R, a, c) : 'the land';
// ---- water: people drink every day. With no pots, they walk to it.
const holdsWater = b => Object.keys(b.designs).some(k => (b.items[k] || 0) >= 1 && b.designs[k].props.holdsWater);
function waterWalk(R, b) { if (b._wd && b._wd.camp === b.camp && b._wd.day === Math.floor(R.day / TICKS_PER_DAY)) return b._wd.d;
  const w = waterNear(R, b.camp, 10), d = w < 0 ? 99 : dist(R, w, b.camp); b._wd = { camp: b.camp, day: Math.floor(R.day / TICKS_PER_DAY), d }; return d; }
// the nearest drinkable water (river, lake, brook, bog pool; not the salt sea) within d tiles, or -1
function waterNear(R, from, d) { const S = R.S, x0 = from % S, y0 = (from / S) | 0; let best = -1, bd = 1e9;
  for (let dy = -d; dy <= d; dy++) for (let dx = -d; dx <= d; dx++) { const x = x0 + dx, y = y0 + dy; if (x < 0 || y < 0 || x >= S || y >= S) continue; const i = y * S + x, h = Math.hypot(dx, dy);
    if (h < bd && (R.type[i] === 2 || (R.type[i] === 0 && (R.acc[i] >= CFG.BROOK_ACC || (R.marsh && R.marsh[i]))))) { bd = h; best = i; } }
  return best; }
function nearestSrc(R, from, src, maxD = 14) {
  const S = R.S, x0 = from % S, y0 = (from / S) | 0; let best = -1, bd = 1e9;
  for (let dy = -maxD; dy <= maxD; dy++) for (let dx = -maxD; dx <= maxD; dx++) {
    const x = x0 + dx, y = y0 + dy; if (x < 0 || y < 0 || x >= S || y >= S) continue; const d = Math.hypot(dx, dy); if (d >= bd || d > maxD) continue;
    const i = y * S + x; if (tileTags(R, i).includes(src) && (typeof reachable !== 'function' || reachable(R, i, maxD * 1.6))) { bd = d; best = i; } // nothing across an uncrossed river
  }
  return [best, bd];
}
// The calendar: a year is 360 ticks of the world model but only 20 days of play (4 seasons of 5 days);
// each day is 18 ticks, so things keep happening through the day. The band gathers at dusk.
const TICKS_PER_DAY = 18, DUSK_TICK = 13;
function nextDusk(R, after) { const t = R.day - R.day % TICKS_PER_DAY + DUSK_TICK; return t > (after == null ? R.day - 1 : after) ? t : t + TICKS_PER_DAY; }
function seasonOf(R) { return Math.floor((R.day % 360) / 90); } // 0 spring 1 summer 2 autumn 3 winter
// take what was gathered out of the world store it really comes from (carbon stays balanced)
function takeFromWorld(R, k, src, got) {
  if (typeof treeRoom === 'function' && treeRoom(R, src, k) >= .05) return treeTake(R, src, k, got); // from a tree that lies there
  if (typeof srcRoom === 'function') got = Math.min(got, srcRoom(R, src, k)); // only what is left at that spot
  if (!(got > 0)) return 0;
  const c = RAW[k].C * got;
  if (c > 0) {
      if (k === 'stick' || k === 'feather') { if (R.litC[src] < c) got = 0; else R.litC[src] -= c; }
      else if (k === 'pole' || k === 'log' || k === 'bark' || k === 'birchbark' || k === 'resin' || (FIBRE_PLANTS[k] && GATHER[k].src === 'forest')) { if (R.bioC[src] < c + 1) got = 0; else { const fr = c / R.bioC[src]; R.litN[src] += R.bioN[src] * fr; R.bioN[src] -= R.bioN[src] * fr; R.bioC[src] -= c; if (k === 'log' && R.bioC[src] < 5) R.stump[src] = 1; } }
      else if (k === 'grass' || k === 'seeds' || k === 'reed' || (FIBRE_PLANTS[k] && GATHER[k].src !== 'forest')) { if (R.herbC[src] < c) got = 0; else { const fr = c / R.herbC[src]; R.minN[src] += R.herbN[src] * fr; R.herbN[src] -= R.herbN[src] * fr; R.herbC[src] -= c; } }
  }
  if (got > 0 && typeof srcUse === 'function') srcUse(R, src, k, got);
  return got;
}
// the nearest place within maxD with some of material k: a real spot (sources.js), or by kind of ground in old worlds
function matNear(R, from, k, maxD) { return typeof srcNear === 'function' ? srcNear(R, from, k, maxD) : nearestSrc(R, from, GATHER[k].src, maxD); }
// curious people sometimes bring back a piece of something the band has never looked at
function sampleStep(R, b) {
  const n = b.jobs.forage + b.jobs.gather + b.jobs.hunt; if (!n) return;
  for (let k = 0; k < n; k++) {
    if (R.rnd() > .012) continue;
    const ks = Object.keys(GATHER).filter(m => !matState(b, m) && growsHere(R, m) && matNear(R, b.camp, m, 10)[0] >= 0 && !(GATHER[m].season === 'seed' && seasonOf(R) < 1));
    if (!ks.length) return; const m = ks[Math.floor(R.rnd() * ks.length)], [src] = matNear(R, b.camp, m, 10);
    if (takeFromWorld(R, m, src, 1) < 1) continue; addItem(b, m, 1); const p = someAdult(R, b); noticeSample(R, b, m, p ? nameOf(R, p) : null); return;
  }
}
function gatherBlock(R, b, k, caps) {
  const g = GATHER[k]; const s = seasonOf(R); if (!growsHere(R, k)) return 'it does not grow in this valley';
  if (matState(b, k) < 3) return matState(b, k) ? 'nobody has found a use for it yet' : 'nobody knows it yet';
  if (g.season === 'dry' && (s === 0 || s === 3)) return 'only dry in summer and autumn';
  if (g.season === 'seed' && s !== 2 && !(s === 1 && R.day % 90 > 60)) return 'ripens in late summer and autumn';
  if (g.need) for (const c in g.need) if ((caps[c] || 0) < g.need[c] && !g.slow) return `needs something good at ${CAPS[c].toLowerCase()} (${g.need[c]}+)`;
  const [src, d] = matNear(R, b.camp, k, 14); if (src < 0) return `no ${typeof srcWord === 'function' ? srcWord(R, k) : SRC_NAME[g.src]} within a day's walk`;
  return '';
}
function bandStep(R, planet) {
  const b = R.band; if (!b || b.gone) return;
  const caps = bestCaps(b), s = seasonOf(R), a = airOf(R, b.camp), T = R.T;
  R.shower = showerAt(R, R.day); // what falls at camp right now (wood.js)
  // pyrite no longer lights fire by itself: the band agrees the idea at the council and builds a striking kit on the making bench (make.js)
  b.caps = caps;
  if (R.day % TICKS_PER_DAY === 0 || b.water == null) b.water = waterNear(R, b.camp, 3) >= 0; // can they fetch water by hand from here
  if (!b.know.sawFire) for (let i = 0; i < R.N; i++) if (R.burn[i] && dist(R, i, b.camp) < 25) { b.know.sawFire = true; break; }
  // the whole band gathers every few days (more often with a fire to sit around); then there is time for a few new tries
  b.needs = needsOf(R, b); b.harm = (b.harm || 0) * .97;
  if (R.day >= (b.nextMeet || 0)) { // hungry, cold, frightened people come up with little; at worst nothing at all
    b.tries = b.triesMax = councilCap(b) + (typeof cTopics === 'function' ? Math.min(3, Math.floor(cTopics(R, b).length / 3)) : 0); /* a long list of things waiting keeps them talking longer */ b.nextMeet = nextDusk(R, R.day) + (b.fire.lit ? 0 : TICKS_PER_DAY); b.metDay = R.day; /* every evening around a fire; every other evening without one */ if (typeof wiseShare === 'function') wiseShare(R, b); if (typeof feastGather === 'function') feastGather(R, b); if (typeof propositionStep === 'function') propositionStep(R, b); teachStep(R, b); if (typeof wiseGather === 'function') { wiseGather(R, b); } }
  pendingStep(R, b); talkStep(R, b); findStep(R, b); // discoveries now come only from the player's experiments
  const n = adults(b);
  // keep job counts within the number of adults
  let sum = 0; for (const k in b.jobs) sum += b.jobs[k];
  while (sum > n) { const k = Object.keys(b.jobs).sort((x, y) => b.jobs[y] - b.jobs[x])[0]; b.jobs[k]--; sum--; }
  hungerShift(b, n - sum); sum = Object.values(b.jobs).reduce((a, v) => a + v, 0);
  if (typeof workStep === 'function') workStep(R, b); // the great works
  sum = Object.values(b.jobs).reduce((a, v) => a + v, 0);
  const idle = Math.max(0, n - sum - b.people.filter(p => p.ord && (p.ord.kind === 'build' || p.ord.kind === 'work' || p.ord.kind === 'kiln')).length); // builders are at the shelter or at the great work
  // wear comes from use: each person working with a tool for a day is one use of it, and a tool only has so many uses in it
  const wearOut = (cap, users, key) => { const k = key || caps.src[cap]; if (!k) return; const d = b.designs[k]; const u = Math.min(users == null ? 1 : users, b.items[k] || 0); if (u <= 0) return;
    d.used = (d.used || 0) + u; d.rate = (d.rate || 0) * .97 + u * .03;
    d.wear = (d.wear || 0) + u / usesOf(d.props); while (d.wear >= 1 && (b.items[k] || 0) > 0) { d.wear -= 1; useItem(b, k, 1); R.litC[b.camp] += d.props.C; if (!(b.items[k] > 0)) { d.wear = 0; msg(R, `Your last ${d.name} broke after ${Math.round(d.used)} uses.`, 'warn'); } } };
  // --- water: fetched by hand from the nearest stream, bog pool or lake; a long walk for it costs the day's work
  const wd = waterWalk(R, b), walkF = wd <= 3 ? 1 : wd <= 6 ? .88 : wd <= 10 ? .75 : .6, waterF = holdsWater(b) ? 1 - (1 - walkF) * .4 : walkF; b.waterF = waterF; // whoever has a pot or a tarred basket walks once, not ten times
  b.thirst = wd > 10 && R.rainToday < 1 ? Math.min(1, (b.thirst || 0) + .02) : Math.max(0, (b.thirst || 0) - .05);
  seenInit(R, b); if (R.day % TICKS_PER_DAY === 0) { reveal(R, b, b.camp, 6); for (const p of b.people) if (workArea(b, p)) reveal(R, b, p.area.c, p.area.r + 1); }
  scoutStep(R, b);
  if (typeof trekStep === 'function') trekStep(R, b); // the band on the move to a new camp
  const onWay = !!b.trek, base = onWay ? trekTile(R, b) : b.camp; // on the way they only pick what grows beside the path
  // --- foraging: roots, berries, nuts and greens from the land around camp
  const crew = bkCrew(b), gatherB = bkGather(b, crew), contain = k => bkFits(k) ? gatherB : bkTied(b) ? 1.25 : 1, digB = 1 + (caps.dig || 0) / 150;
  let seasonF = [.75, 1, 1.4, .6][s];
  for (const f of ['blueberry', 'browncap']) if (b.finds[f] && b.finds[f].known && FINDS[f].seasons.includes(s)) seasonF *= 1 + FINDS[f].bonus * tsShare(b, f); // known good foods
  let forage = 0; const fk = {};
  const herbSplit = [{ greens: .7, roots: .3 }, { greens: .6, roots: .4 }, { roots: .6, greens: .4 }, { roots: 1 }][s], treeSplit = [{ greens: 1 }, { berries: 1 }, { nuts: .6, berries: .4 }, { nuts: 1 }][s];
  const spots = typeof foodSpots === 'function' ? foodSpots(R, base, onWay ? 3 : 6) : null;
  if (spots) seasonF = s === 3 ? .8 : 1; // with real spots, the season lives in each spot: tubers all year, berries in summer, nuts in autumn
  const enough = b.people.length * FOOD_PER_DAY * Math.max(3, (winterHere(R, b) ? 4 : 1.5) / Math.max(.012, (b.keep && b.keep.r) || .1)); // the better food keeps, the more they lay by
  b.foodEnough = enough;
  for (const fp of workersOf(b, 'forage').concat(typeof sbOutFor === 'function' ? sbOutFor(b, 'food') : [])) {
    const A = onWay ? null : workArea(b, fp), mySpots = A && spots ? foodSpots(R, A.c, A.r) : spots;
    if (b.foodC + forage > enough) break; // nobody walks out for food that would only rot
    let got = 0, want = .0013 * seasonF * bkMore(fp && crew.get(fp.id)) * digB * waterF * skyBonus(R, b) * (typeof hasWise === 'function' && hasWise(b, 'gather') ? 1.1 : 1) * workerSkill(fp, 'gather') * (A ? walkShare(R, b, A.c) : 1) * (onWay ? .6 : 1);
    if (mySpots) { // foragers go to the berry patches, nut trees, tuber beds and greens they know around camp (or in their own area)
      for (let t = 0; t < 6 && got < want && mySpots.length; t++) {
        const sp = mySpots[Math.floor(R.rnd() * mySpots.length)], K = SRC_KINDS[sp.k], i = sp.idx, sf = foodSeason(K, s); if (!sf) continue;
        if (typeof reachable === 'function' && !onWay && !reachable(R, i, A ? 60 : 12)) continue;
        if (K.gives && srcGives(K).some(g => g.startsWith('f:') && tsAvoid(b, fp, g.slice(2)))) continue; // they leave the poison patches alone once they know
        const fresh = 1 - R.picked[i], hp = R.herbC[i] * .004, tp = R.bioC[i] * .00004 * 6, y = srcYield(sp), tot = (hp + tp) * fresh * sf * 2 * y;
        const take = Math.min(tot, want - got, Math.max(0, .95 - R.picked[i]) * PATCH_FOOD * y + tot * TIRED.glean * (1 - tiredOf(R)[i])); if (!(take > 1e-9)) continue; // on a bare patch there is only a little to glean
        const fh = take * hp / (hp + tp), ft = take - fh;
        if (fh > 0 && R.herbC[i] > fh) { const fr = fh / R.herbC[i]; R.minN[i] += R.herbN[i] * fr; R.herbN[i] -= R.herbN[i] * fr; R.herbC[i] -= fh; } else if (fh > 0) continue;
        if (ft > 0 && R.bioC[i] > ft) { const fr = ft / R.bioC[i]; R.minN[i] += R.bioN[i] * fr; R.bioN[i] -= R.bioN[i] * fr; R.bioC[i] -= ft; } else if (ft > 0) { got += fh; for (const f in K.food) fk[f] = (fk[f] || 0) + fh * K.food[f][s] / sf; continue; }
        got += take; for (const f in K.food) fk[f] = (fk[f] || 0) + take * K.food[f][s] / sf;
        R.picked[i] = Math.min(.95, R.picked[i] + take / (PATCH_FOOD * y)); tirePatch(R, i, take / (PATCH_FOOD * y));
      }
      forage += got; continue;
    }
    for (let t = 0; t < 12 && got < want; t++) {
      const x = (b.camp % R.S) + Math.round((R.rnd() - .5) * 12), y = ((b.camp / R.S) | 0) + Math.round((R.rnd() - .5) * 12);
      if (x < 0 || y < 0 || x >= R.S || y >= R.S) continue; const i = y * R.S + x; if (R.type[i] !== 0) continue;
      const fresh = 1 - R.picked[i]; let took = 0;
      const fromHerb = Math.min(R.herbC[i] * .004 * fresh, want - got); if (fromHerb > 0) { const fr = fromHerb / R.herbC[i]; R.minN[i] += R.herbN[i] * fr; R.herbN[i] -= R.herbN[i] * fr; R.herbC[i] -= fromHerb; got += fromHerb; for (const k in herbSplit) fk[k] = (fk[k] || 0) + fromHerb * herbSplit[k]; }
      took += Math.max(0, fromHerb);
      const fromTree = Math.min(R.bioC[i] * .00004 * seasonF * fresh, want - got); if (fromTree > 0) { const fr = fromTree / R.bioC[i]; R.minN[i] += R.bioN[i] * fr; R.bioN[i] -= R.bioN[i] * fr; R.bioC[i] -= fromTree; got += fromTree; for (const k in treeSplit) fk[k] = (fk[k] || 0) + fromTree * treeSplit[k]; }
      if (fromTree > 0) took += fromTree; R.picked[i] = Math.min(.95, R.picked[i] + took / PATCH_FOOD);
    }
    forage += got;
  }
  if (b.jobs.forage) { wearOut('dig', b.jobs.forage); }
  if (!onWay) for (const c of crew.values()) wearOut('contain', 1, c.k); // each basket that goes along wears by itself
  for (const k in fk) { addFood(b, k, fk[k]); haulAdd(R, b, 'forage', 'food:' + k, fk[k]); } b.stats.food += forage;
  regrowPatches(R); // the wild food grows back with the seasons (roam.js)
  b.daysHere = (b.daysHere || 0) + 1; b.landLeft = landLeft(R, b.camp);
  if (typeof cacheStep === 'function') { cacheStep(R, b); carryIdeaStep(R, b); }
  roamStep(R, b); // they say how much food is left; the player decides whether to go (roam.js)
  seasonStep(R, b); // what they remember of places, the yearly round, food pits, the winter camp (seasons.js)
  // --- hunting: herds near camp; a weapon that reaches far makes kills likely
  const reach = Math.max(caps.throw || 0, (caps.launch || 0) * 1.25 * (.6 + .4 * Math.min(1, (caps.shot || 0) / 45) + .25 * clamp(((caps.shot || 0) - 45) / 55, 0, 1)), (caps.pierce || 0) * .6);
  for (const hp of onWay ? [] : workersOf(b, 'hunt').concat(typeof sbOutFor === 'function' ? sbOutFor(b, 'hunt') : [])) {
    const A = workArea(b, hp), from = A ? A.c : b.camp;
    let hb = null, hd = 1e9; for (const h of R.herds) { if (h.kind === 'mammoth') continue; const d = dist(R, h.idx, from); if (d < hd && h.C > .02 && (typeof reachable !== 'function' || reachable(R, h.idx, 40))) { hd = d; hb = h; } }
    if (!hb || hd > (A ? A.r + 6 : 30)) continue;
    const hd2 = A ? Math.max(hd, 0) + dist(R, from, b.camp) * .3 : hd; // a hunter sent to known grounds wastes less time looking
    const p = (.01 + reach / 100 * .35) * (hd2 < 10 ? 1 : hd2 < 20 ? .6 : .3) * (typeof hasWise === 'function' && hasWise(b, 'hunt') ? 1.2 : 1) * workerSkill(hp, 'hunt') * waterF * (typeof herdHunt === 'function' ? herdHunt(R, b) : 1) * (A ? 1 : 1 - TIRED.game * (b.tired || 0)); // near an old camp the animals have learned to keep away
    if (R.rnd() < p) {
      const kill = Math.min(hb.C, .008); hb.C -= kill;
      addItem(b, 'hide', 1); addItem(b, 'sinew', 2); addItem(b, 'bone', 3); { const p = someAdult(R, b), nm = p ? nameOf(R, p) : null; for (const m of ['hide', 'sinew', 'bone']) noticeSample(R, b, m, nm); }
      const by = RAW.hide.C + RAW.sinew.C * 2 + RAW.bone.C * 3, meat = (kill - by) * .85;
      haulAdd(R, b, 'hunt', 'food:meat', meat); haulAdd(R, b, 'hunt', 'hide', 1); haulAdd(R, b, 'hunt', 'bone', 3); haulAdd(R, b, 'hunt', 'sinew', 2);
      addFood(b, 'meat', meat); R.litC[hb.idx] += kill - by - meat; b.lastKill = { day: R.day, meat: meat + ((b.lastKill && R.day - b.lastKill.day < TICKS_PER_DAY) ? b.lastKill.meat : 0) }; // offal stays where the animal fell
      b.stats.hunted++; if (b.stats.hunted === 1) msg(R, `The hunters brought down ${wildOne(hb.kind)}: meat, a hide, sinew and bone.`, 'good');
    }
  }
  if (!onWay && R.birds) birdHunt(R, b, workersOf(b, 'hunt').concat(typeof sbOutFor === 'function' ? sbOutFor(b, 'hunt') : []), Math.max((caps.throw || 0) * .6, (caps.net || 0) * .7, (caps.launch || 0) * (.5 + .7 * Math.min(1, (caps.shot || 0) / 90))));
  if (!onWay && typeof bigHuntStep === 'function') { mammothInit(R); huntIdeaStep(R, b); pitStep(R, b); bigHuntStep(R, b, workersOf(b, 'hunt'), reach, (p, dmg, what) => { p.health -= dmg; const nm = nameOf(R, p); if (p.health <= 0) { b.people.splice(b.people.indexOf(p), 1); b.deaths++; if (typeof ritesOnDeath === 'function') ritesOnDeath(R, b, p); msg(R, `${nm} was killed by ${what}.`, 'bad'); } else msg(R, `${nm} was badly hurt by ${what}.`, 'bad'); }); }
  if (b.jobs.hunt && !onWay) { const hw = typeof weaponsDry === 'function' && weaponsDry(b) ? Math.ceil(b.jobs.hunt * .6) : b.jobs.hunt; wearOut('throw', hw); wearOut('pierce', hw); wearOut('launch', hw); if (caps.launch > 5) wearOut('shot', hw); } // kept dry inside, spears last longer
  // --- fishing: needs something that spears or a mesh
  const fishCap = Math.max(caps.pierce || 0, (caps.net || 0) * 1.3);
  const [riv, rd] = nearestSrc(R, b.camp, 'wet', 10);
  const run = !onWay && fishRun(R, b.camp); // in early autumn the river is so full that bare hands do, and free hands help
  for (let k = 0; k < b.jobs.fish + (run ? Math.min(3, idle) : 0); k++) {
    if (riv < 0 || onWay) break; const c = Math.min(R.fishC * .004, (.00004 + fishCap / 100 * .0006 + (run ? .0004 : 0)) * (typeof hasWise === 'function' && hasWise(b, 'fish') ? 1.2 : 1)); R.fishC -= c; addFood(b, 'fish', c); haulAdd(R, b, 'fish', 'food:fish', c); b.stats.fished += c;
  }
  if (b.jobs.fish && !onWay) { wearOut('net', b.jobs.fish); wearOut('pierce', b.jobs.fish); }
  torchStep(R, b); // a torch for the watch (watch.js)
  trStep(R, b); // what the traps in the river caught (fishtrap.js)
  // --- gathering: the most wanted things first (gatherList, supply.js)
  let gl = onWay ? 0 : b.jobs.gather + idle * .3;
  if (!onWay && typeof sbGetStep === 'function') sbGetStep(R, b, wearOut); // builders out for what their building lacks
  for (const o of b.orders) { if (gl <= 0) break; if (o.kind === 'dig') { const need = 3; if ((caps.dig || 0) < 15) continue; o.done = (o.done || 0) + Math.min(gl, 1) * (caps.dig / 50); gl -= Math.min(gl, 1); if (o.done >= need) { R.dug[o.idx] = Math.min(3, R.dug[o.idx] + 1); o.finished = true; msg(R, `A pit has been dug${R.clay[o.idx] ? ' into the clay bank' : ''}.`, 'info'); } } }
  b.orders = b.orders.filter(o => !o.finished);
  // one go at one thing: takes no more hands than it needs, so whoever is done early helps with the next. Returns the hands used
  const fetchSome = (k, to, src, F, hands) => { const g = GATHER[k], want = to - (b.items[k] || 0) + 1e-6; if (want <= 2e-6) return 0; // a hair more, so that six are never 5.9999 and one short
    let rate = g.rate * GATHER_PACE * F * waterF * contain(k); if (g.need) for (const c in g.need) if ((caps[c] || 0) < g.need[c]) rate *= g.slow || 0; if (k === 'clay') rate *= R.dug[src] ? 1.5 : .5;
    if (!(rate > 0)) return 0; const labour = Math.min(hands, want / rate), got = takeFromWorld(R, k, src, Math.min(want, rate * labour)); // the carbon comes from the world store it really comes from
    if (!(got > 0)) return 0; addItem(b, k, got); haulAdd(R, b, 'gather', k, got); if (typeof lotAdd === 'function') lotAdd(R, b, k, src, got); b.known[k] = 1; if (g.need) for (const c2 in g.need) wearOut(c2, labour); return labour; };
  for (const gp of workersOf(b, 'gather')) { const A = workArea(b, gp); if (!A || gl <= 0) continue; // gatherers with their own area take what the band wants from there
    let mine = Math.min(gl, 1); for (const { k, to } of gatherList(R, b)) { if (mine < .02) break; const why = gatherBlock(R, b, k, caps); if (why && !/within a day/.test(why)) continue;
      const [src] = matNear(R, A.c, k, A.r); if (src < 0) continue; const u = fetchSome(k, to, src, walkShare(R, b, src) * workerSkill(gp, k === 'log' || k === 'pole' ? 'wood' : 'gather'), mine); mine -= u; gl -= u; } }
  for (let turn = 0; turn < 3 && gl > .02; turn++) { let used = 0; // with hands left over, they go once more for what is still short
    for (const { k, to } of gatherList(R, b)) { if (gl <= .02) break; if (gatherBlock(R, b, k, caps)) continue;
      const [src, d] = matNear(R, b.camp, k, 14); if (src < 0) continue; const u = fetchSome(k, to, src, 1 / (1 + d / 4), Math.min(gl, 1)); gl -= u; used += u; } // the further the nearest spot, the more of the day goes on walking and searching
    if (!used) break; }
  sampleStep(R, b);
  if (typeof piecesStep === 'function') piecesStep(R, b); // real pieces: species, quality, drying
  if (typeof makeStep === 'function') makeStep(R, b); // kits being made from real pieces, and kits drying or getting damp
  if (typeof techStep === 'function') techStep(R, b); // makers repeat the methods they know; the fire-maker relights at dusk
  if (R.tall && !R.sawFall) { const f = fallsOf(R)[0]; if (f && b.seen && b.seen[f[1]]) { R.sawFall = 1; msg(R, 'Your people found a great waterfall: a whole river falls over a wall of rock. They stood before it for a long time without a word.', 'good'); } }
  if (typeof pathStep === 'function') pathStep(R, b); // the drought, the other group, the visionary's dreams
  if (typeof villagerStep === 'function') villagerStep(R, b); // names, families, roles by aptitude, orders, life stories
  if (typeof wiseDay === 'function') wiseDay(R, b);
  // --- keep the stock the player asked for: queue another when one breaks or runs short
  for (const k in b.designs) { const d = b.designs[k]; if (!d.agreed || !d.keep || d.bench) continue; const have = (b.items[k] || 0) + b.queue.filter(q => q.key === k).reduce((s, q) => s + (q.repeat || 1), 0); if (have < d.keep) b.queue.push({ key: k, repeat: 1 }); }
  // --- crafting: work through the queue
  let cl = onWay ? 0 : b.jobs.craft + idle * .3 + (typeof sbMaking === 'function' ? sbMaking(b) : 0);
  if (typeof kilnBuildStep === 'function') kilnBuildStep(R, b); // fire pits and kilns have their own builders
  let qi = 0; // a job that cannot start yet (missing material, unknown technique) is skipped, not allowed to jam the rest
  while (cl > 0 && qi < b.queue.length) {
    const q = b.queue[qi], d = b.designs[q.key];
    if (!q.started) {
      const ev = evaluate(b, d.design); let ok = Math.abs(ev.props.C - d.props.C) < 1e-12; for (const k in ev.uses) if ((b.items[k] || 0) < ev.uses[k] - 1e-9) ok = false;
      for (const pt of d.design.parts) for (const o of pt.ops) if (!opOk(b, o, caps)[0] || !knows(b, o)) ok = false;
      for (const j of d.design.joints) if (j !== 'none' && !knows(b, j)) ok = false; // nobody left who can do it
      if (!ok) { q.blocked = true; qi++; continue; }
      if (d.design.parts.some(pt => pt.ops.includes('fireClay')) && typeof kilnFuel === 'function') kilnFuel(R, b); // firing pottery burns fuel in the kiln
      let held = 0; for (const k in ev.uses) { held += itemC(b, k) * ev.uses[k]; useItem(b, k, ev.uses[k]); }
      b.C += held; q.Cheld = held; q.started = true; q.blocked = false;
      const tks = d.design.parts.flatMap(pt => pt.ops).concat(d.design.joints.filter(j => j !== 'none')), sk = tks.length ? tks.reduce((a2, k) => a2 + ((b.skillMax || {})[k] || 0), 0) / tks.length : 1;
      q.left = Math.max(.2, ev.days / (.4 + .6 * sk)); // skilled hands work faster
    }
    const w = Math.min(cl, q.left); q.left -= w; cl -= w;
    if (q.left <= 1e-9) { b.queue.splice(qi, 1); b.items[q.key] = (b.items[q.key] || 0) + 1; b.C += d.props.C - q.Cheld; if (!d.made) { d.made = true; msg(R, `First ${d.name} made. ${capLine(d.props.caps)}`, 'good'); } if (q.repeat > 1) b.queue.push({ key: q.key, repeat: q.repeat - 1 }); }
  }
  // --- fire: tend it, feed it, or try to make one
  const fireSite = b.tiles[b.camp] || (b.tiles[b.camp] = {});
  if (b.fire.lit) {
    const ring = (fireSite.pebble || 0) >= 6 || (typeof fireRinged === 'function' && fireRinged(b)) ? .7 : 1, need = (s === 3 ? 2 : 1) * FIRE_WOOD * ring;
    const F = feedFire(R, b, need), fuelC = F.C, open = (fireSite.pebble || 0) < 6 && !R.cave[b.camp] && !(typeof fireInside === 'function' && fireInside(b)); // open: no stones round it, no roof over it (wood.js)
    if (typeof flowT === 'function') flowT(b).fuel += F.units;
    R.co2[a] += fuelC; b.stats.fuelC = (b.stats.fuelC || 0) + fuelC; // the observers' instruments track firewood burned
    if (F.heat < need * .5) { b.fire.lit = false; msg(R, F.wet > .5 ? 'The fire went out: only a little wet wood was left.' : 'The fire went out: nobody fed it enough wood.', 'bad'); }
    else if (open && R.T >= 0 && rainHere(R) > SHOWER.heavy && hash2(R.day, 621, R.seed) < .02) { b.fire.lit = false; msg(R, 'A downpour drowned the open fire. Stones around it or a roof over it would have saved it.', 'bad'); }
    else if (open && b.fire.smoke > .6 && rainHere(R) > 1 && hash2(R.day, 622, R.seed) < .04) { b.fire.lit = false; msg(R, 'The rain put out the weak fire: it had only wet wood to burn.', 'bad'); }
    if (!b.fire.lit) b.fire.smoke = 0;
  } else if (b.makeFire && (caps.fire || 0) > 0 && b.jobs.fire + idle > 0 && !b.known.fireLost) { // the old way; in the fire quest fire comes only from the two ways and the making bench (make.js)
    const fung = knownFind(b, 'fungus');
    const tinder = fung ? 1.4 : (b.items.birchbark || 0) >= 1 ? 1.1 : (b.items.grass || 0) >= 1 ? 1 : (b.items.bark || 0) >= 1 ? .6 : 0;
    if (fung && tinder > 0) { const p = (caps.fire / 100) * 1.4 * (rainHere(R) > 2 ? .5 : 1) * .7; if (R.rnd() < .3) useFind(R, b, 'fungus', 1); if (R.rnd() < p) { b.fire.lit = true; msg(R, b.known.fireMade ? 'Fire rekindled from smouldering fungus.' : 'A spark caught in the fungus and glowed: your people made fire themselves.', 'good'); b.known.fireMade = 1; if (knownFind(b, 'pyrite') && R.rnd() < .1) useFind(R, b, 'pyrite', 1); } }
    else if (tinder > 0) {
      const [fm, fv] = bestOf(b, 'fire'); const p = (caps.fire / 100) * tinder * (rainHere(R) > 2 ? .4 : 1) * .7 * (.35 + .65 * fv);
      const tk = ['birchbark', 'grass', 'bark'].find(k => (b.items[k] || 0) >= 1); useItem(b, tk, 1); R.co2[a] += RAW[tk].C;
      if (R.rnd() < p) { b.fire.lit = true; const maker = fm || someAdult(R, b); if (maker) giveSkill(maker, 'fire', Math.max(.8, fv + .05)); if (!b.known.fireMade) { b.known.fireMade = 1; msg(R, `Smoke, then a glow in the tinder: ${maker ? nameOf(R, maker) : 'someone'} made fire. The band will look up to whoever can do this, and they must teach it at the gatherings.`, 'good'); } else msg(R, 'Fire rekindled.', 'info'); wearOut('fire'); }
    }
  }
  if (b.fire.lit && matState(b, 'log') < 3) { b.mats.log = 3; msg(R, 'With a fire to feed, everyone sees what fallen logs are good for. Gatherers can now fetch them.', 'good'); }
  if (b.fire.lit && !b.know.fireFrom) b.know.fireFrom = b.known.fireFound ? ['wildfire'] : [caps.src.fire, knownFind(b, 'pyrite') && 'f:pyrite', knownFind(b, 'fungus') && 'f:fungus'].filter(Boolean); // for the tech tree
  // --- eating: cooked food goes further
  const pop = b.people.length, need = pop * FOOD_PER_DAY * (T < 5 && !b.fire.lit ? 1.25 : 1) * (1 - .06 * vsServed(b)); // from bowls, less is spilt
  const eff = b.fire.lit ? 1 : .8; // cooking makes food more digestible
  if (b.foodC < need / eff && b.know.food.seedmeal && (b.items.seeds || 0) >= 1) { // ground seed meal: food that keeps
    const n = useItem(b, 'seeds', Math.min(b.items.seeds, (need / eff - b.foodC) / RAW.seeds.C + 1)); addFood(b, 'seedmeal', n * RAW.seeds.C); }
  const eat = takeFood(b, need / eff, true); R.co2[a] += eat; if (typeof flowT === 'function') flowT(b).eaten += eat;
  b.fed = need > 0 ? eat * eff / need : 1;
  const keep = foodKeeping(R, b); b.keep = keep; let spoil = 0; for (const k in b.food) { const sp = b.food[k] * Math.min(1, keep.r * FOODS[k].rot); b.food[k] -= sp; b.foodC -= sp; b.C -= sp; spoil += sp; } if (typeof flowT === 'function') flowT(b).spoil += spoil; // without ways to keep food, it is gone in a day or two
  if (knownFind(b, 'salt') && R.rnd() < .03) useFind(R, b, 'salt', 1); R.litC[b.camp] += spoil; b.spoiled = spoil;
  // --- warmth: fire and shelter
  if (typeof shStep === 'function') shStep(R, b); // building, wear and decay of shelters (shelter.js)
  const shelter = shelterAt(R, b, b.camp); b.shelter = shelter;
  const cold = clamp((10 - T) / 18, 0, 1);
  const wear = clothing(b); b.clothed = wear.clothed;
  b.warm = 1 - cold * (b.fire.lit ? .25 + .4 * (b.fire.smoke || 0) : 1) * (1 - Math.min(1, shelter / pop) * (typeof sbWarmth === 'function' ? sbWarmth(R, b) : .6)) * (1 - wear.clothed * .45 - wear.tight * .35); // sewn clothes keep the wind out, a cloak only hangs
  if (cold > .1 && R.day % TICKS_PER_DAY === 7) { const n = {}; for (const o of wear.out) for (const k of o.keys) n[k] = (n[k] || 0) + 1; for (const k in n) wearOut('wear', n[k], k); }
  dangerStep(R, b, caps, s);
  // --- health, births, deaths
  for (const p of b.people) {
    const frail = p.age < 6 || p.age > 50 ? 1.6 : 1, luck = .6 + hash2(p.id * 7 | 0, R.day, 3) * .8;
    if (b.fed < .95) p.health += (b.fed - .95) * HUNGER.hurt * frail * luck * (.5 + hash2(p.id, 41, folkSeed(R))); // some bear hunger longer than others: the weakest go first, not everybody at once
    if (b.thirst > .3) p.health -= (b.thirst - .3) * .02 * frail; // no water within reach: thirst kills faster than hunger
    p.health += Math.min(0, (b.warm - .8) * .012) + (b.fed > .95 && b.warm > .8 ? .004 : 0) + (p.health < .9 && b.fed > .8 && knownFind(b, 'willow') ? .004 : 0) + (p.health < .9 && b.fed > .7 ? .002 * medCount(b) : 0); p.health = clamp(p.health, -0.1, 1);
    if (R.day % 360 === 0) p.age++;
  }
  const dead = b.people.filter(p => p.health <= 0 || (p.age > 55 && R.rnd() < .0003));
  for (const p of dead) { b.people.splice(b.people.indexOf(p), 1); b.deaths++; if (typeof ritesOnDeath === 'function') ritesOnDeath(R, b, p); }
  for (const p of dead) { const sk = Object.entries(p.skills || {}).filter(([, v]) => v >= .5).map(([k]) => k === 'fire' ? 'make fire' : techName0(k).toLowerCase()); if (sk.length) msg(R, `${nameOf(R, p)} died, and with them hands that knew how to ${sk.slice(0, 3).join(', ')}.`, 'bad'); }
  if (dead.length) b.griefUntil = R.day + 120;
  if (dead.length) msg(R, `${dead.length === 1 ? 'Someone' : dead.length + ' people'} died of ${b.thirst > .3 ? 'thirst' : b.fed < .8 ? 'hunger' : b.warm < .7 ? 'cold' : 'age'}.`, 'bad');
  if (b.fed > .97 && b.warm > .8 && (b.fedAvg == null || b.fedAvg > HUNGER.birth) && R.rnd() < pop / 4 / 360 * .9 * (1 + .1 * spiritCount(b))) { b.people.push({ id: b.people.length + b.births * 31 + 100, name: personName(b.births * 31 + 100 + R.day, R.seed), age: 0, health: 1, x: b.camp % R.S + .5, y: ((b.camp / R.S) | 0) + .5 }); b.births++; if (b.births === 1) msg(R, 'A child was born in the band.', 'good'); }
  if (!b.people.length) { b.gone = true; msg(R, 'The band is gone.', 'bad'); }
  skillStep(R, b);
  // --- settling
  if (!b.settled && b.fields.length >= 3 && shelter >= 4) { b.settled = true; msg(R, 'With fields to tend and shelter to keep, your people have stopped wandering.', 'good'); }
  if (typeof wonderStep === 'function') wonderStep(R, b); // hardships make people wonder
  if (typeof herdStep === 'function') herdStep(R, b); // orphans, tame animals and their young (herd.js)
  haulStep(R, b); heapStep(R, b); hayStep(R, b); woodStep(R, b); // what is still being carried in; straw left in the rain (haul.js)
  if (typeof stockStep === 'function') stockStep(R, b); // what comes in and goes out each day (stock.js)
  if (typeof alienStep === 'function') alienStep(R, planet); // what the band knows of its land, and the observers' records (lens.js)
  // --- warnings
  if (b.fed < .85 && !b.warnFood) { b.warnFood = true; msg(R, 'People are hungry. The land around camp may be picked clean: forage, hunt, or move camp.', 'warn'); }
  if (b.fed > .97) b.warnFood = false;
  if (b.thirst > .2 && !b.warnWater) { b.warnWater = true; msg(R, 'There is no water within reach of camp and people are thirsty. Move camp near a stream, a lake or a bog.', 'bad'); } if (!b.thirst) b.warnWater = false;
  // people wander between camp and work for the picture
  for (const p of b.people) { if (R.rnd() < .3) { const r = p.age < 12 ? 1.2 : 4; p.tx = b.camp % R.S + .5 + (R.rnd() - .5) * r * 2; p.ty = ((b.camp / R.S) | 0) + .5 + (R.rnd() - .5) * r * 2; } }
}
function capLine(c) { const e = Object.entries(c || {}).sort((a, b) => b[1] - a[1]).slice(0, 3); return e.length ? 'Good for ' + e.map(([k, v]) => `${CAPS[k].toLowerCase()} (${v})`).join(', ') + '.' : 'It does not seem good for anything yet.'; }
// covers wear with every night people sleep under them; the weakest cover goes first
const COVER_T = { hide: .8, bark: .5, reed: .3, mat: .6 };
function shelterWear(R, b, i, sleepers) { const t = b.tiles[i]; if (!t || sleepers <= 0) return;
  const kinds = Object.keys(COVER_T).filter(k => (t[k] || 0) >= 1); if (!kinds.length) return;
  const n = kinds.reduce((a, k) => a + t[k], 0), weak = kinds.sort((x, y) => COVER_T[x] - COVER_T[y])[0];
  t.used = (t.used || 0) + sleepers; t.wear = (t.wear || 0) + sleepers / (n * 4 * usesOf({ dur: COVER_T[weak] })); // one cover shelters about four sleepers
  if (t.wear >= 1) { t.wear -= 1; const c = weak === 'mat' ? (t.C || 0) / Math.max(1, n) : RAW[weak].C; t[weak]--; t.C = Math.max(0, (t.C || 0) - c); b.C -= c; R.litC[i] += c;
    msg(R, `${weak === 'mat' ? 'A woven mat' : RAW[weak].name} on the shelter wore through after many nights. ${shelterAt(R, b, i) < b.people.length ? 'Put more covers on it.' : ''}`, 'warn'); } }
function shelterAt(R, b, i) { // a cave, and the shelters the band built here from a design the council accepted (shelter.js)
  const cave = R.cave && R.cave[i] ? 40 : 0; return cave + (typeof shPlacesAt === 'function' ? shPlacesAt(R, b, i) : 0);
}
function placeOnTile(R, b, i, k, n) {
  n = useItem(b, k, n); if (n <= 0) return 0; const t = b.tiles[i] || (b.tiles[i] = {}); if (typeof workXp === 'function') workXp(R, b, 'build', 1, Math.min(4, n * .5));
  const key = b.designs[k] && b.designs[k].props.cover >= .7 ? 'mat' : k; t[key] = (t[key] || 0) + n;
  t.C = (t.C || 0) + itemC(b, k) * n; b.C += itemC(b, k) * n; // still counted with the band's matter
  return n;
}
function moveCamp(R, b, i, beyond) { // beyond: they go on over the edge there, into the next land (land.js)
  if (R.type[i] !== 0) return 'Pick dry land.';
  if (b.trek) return 'They are still walking. Wait until they have made camp.';
  if (i === b.camp && !beyond) return 'They are already there.';
  if (typeof reachable === 'function' && !reachable(R, i)) return 'Your people cannot get there: a river is in the way. Find a shallow ford, or build a crossing (right-click the river).';
  const asked = i; if (!beyond) i = campDrySpot(R, i); if (i < 0) return 'The ground is too wet to camp there. Pick a drier place.'; if (i === b.camp && !beyond) return 'They are already as close to the water as they can camp and stay dry.';
  if (b.hutPack && !b.hutPack.go) return 'They are taking the huts down to carry them along.';
  if (!b.hutPack) { const L = hutsGoing(R, b, !beyond && (routeTiles(R, b.camp, i) || []).length <= LOAD.near); if (L.length) return hutsDown(R, b, i, beyond, L); } // the huts come along: first they take them down (hutmove.js)
  else { b.hutKit = b.hutPack.kit; b.hutPack = null; }
  const from = b.camp, hadFire = b.fire.lit, embers = carriesFire(b), carryFire = beyond ? embers : fireGoes(R, b, i);
  // what was built stays behind and slowly rots into the soil
  const t = b.tiles[b.camp]; if (t && t.C) { R.litC[b.camp] += t.C; b.C -= t.C; t.C = 0; }
  wfLeave(R, b, from, hadFire);
  if (b.fire.lit && !carryFire) b.fire.lit = false;
  { const site = b.tiles[b.camp] || {}; b.oldCamps = (b.oldCamps || []).filter(o => R.day - o.left < 720 && o.i !== b.camp && o.i !== i); // the place left behind fades over two years
    b.oldCamps.push({ i: b.camp, left: R.day, life: clamp((b.daysHere || 0) / TICKS_PER_DAY / 12, .15, 1), pebble: site.pebble || 0 }); if (b.oldCamps.length > 8) b.oldCamps.shift(); }
  const far = !!beyond || typeof packUp === 'function' && ((routeTiles(R, from, i) || []).length || dist(R, from, i)) > LOAD.near; b.leftShare = 0; if (far) packUp(R, b, from); // what they cannot carry stays here (load.js)
  if (typeof herdMove === 'function') herdMove(R, b, far);
  b.camp = i; b.moves = (b.moves || 0) + 1; b.daysHere = 0;
  for (const p of b.people) { p.tx = i % R.S + .5; p.ty = ((i / R.S) | 0) + .5; }
  trekStart(R, b, from, i); if (beyond) b.trek.beyond = { side: beyond.side, ci: beyond.ci, i };
  if (i !== asked) msg(R, 'That place is too close to the water. Your people will camp on the nearest dry ground.', 'info');
  return carryFire ? embers ? 'Your people pack up and set off, carrying the embers.' : 'Your people move over, and carry the fire along on a burning branch.' : hadFire ? 'Your people pack up and set off. The fire stays behind.' : 'Your people pack up and set off.';
}
function harvestField(R, i) {
  const b = R.band; if (!b || !b.fields.includes(i)) { R.litC[i] += R.cropC[i]; R.litN[i] += R.cropN[i]; return; }
  if (dist(R, i, b.camp) > 8) { R.litC[i] += R.cropC[i]; R.litN[i] += R.cropN[i]; msg(R, 'Grain ripened at a spot you planted, but nobody was there to harvest it. Birds and mice took it. Come back to your fields in late summer.', 'warn'); return; }
  const cutF = clamp(.4 + (b.caps.cut || 0) / 100, .4, 1);
  const seedC = Math.min(R.cropC[i] * .5, RAW.seeds.C * 6), got = (R.cropC[i] - seedC) * cutF;
  addItem(b, 'seeds', seedC / RAW.seeds.C); noticeSample(R, b, 'seeds', null); addFood(b, 'grain', got);
  R.litC[i] += R.cropC[i] - got - seedC; R.litN[i] += R.cropN[i];
  b.stats.harvest = (b.stats.harvest || 0) + got;
}
function plantField(R, b, i) {
  if (R.type[i] !== 0 || R.field[i]) return 'Pick open dry land.';
  if ((b.caps.dig || 0) < 20) return 'Planting needs something that digs (20+).';
  if ((b.items.seeds || 0) < 4) return 'You need 4 handfuls of seed.';
  if (dist(R, i, b.camp) > 6) return 'Too far from camp: plant near where you are now, and come back to harvest in late summer.';
  useItem(b, 'seeds', 4); R.somC[i] += RAW.seeds.C * 4; // the sown seed's carbon goes into the soil
  R.field[i] = 1; R.reserve[i] = 0; R.herbC[i] *= .2; b.fields.push(i);
  if (!b.known.planted) { b.known.planted = 1; msg(R, 'Seeds pressed into worked soil. If they grow, there will be grain to harvest in late summer.', 'good'); }
  return '';
}
function itemC(b, k) { const base = RAW[k] ? RAW[k].C : b.designs[k] ? b.designs[k].props.C : 0; return base; }
// --- predators and snakes: people out working are at risk; fire, caves, numbers and weapons protect them
function dangerStep(R, b, caps, s) {
  const out = b.jobs.forage + b.jobs.hunt + b.jobs.gather + b.jobs.fish, weap = Math.max(caps.pierce || 0, caps.throw || 0, (caps.launch || 0) * .8);
  const inCave = R.cave && R.cave[b.camp], heal = (knows(b, 'bandage') ? .25 : 0) + (knows(b, 'poultice') ? .15 : 0);
  const hurt = (p, dmg, what) => { p.health -= dmg * (1 - heal); b.harm = (b.harm || 0) + .35; const nm = nameOf(R, p);
    if (p.health <= 0) { b.people.splice(b.people.indexOf(p), 1); b.deaths++; if (typeof ritesOnDeath === 'function') ritesOnDeath(R, b, p); msg(R, `${nm} was killed by ${what}.`, 'bad'); }
    else msg(R, `${nm} was badly hurt by ${what}${heal ? ', but the wound was dressed' : ''}.`, 'bad'); };
  const guard = typeof herdGuard === 'function' ? herdGuard(R, b) : 1; // dogs bark before anybody sees the danger
  const calm = typeof wolfPacks === 'function' && wolfPacks(R).some(p => p.trust >= WOLF.friend && dist(R, p.idx, b.camp) < 9) ? .75 : 1; // a pack that lives beside people howls when something else comes
  for (const pr of R.preds.slice()) {
    if (pr.kind === 'wolf' && typeof wolfTick === 'function') { wolfTick(R, b, pr); continue; }
    const K = PREDS[pr.kind], d = dist(R, pr.idx, b.camp);
    if (d <= 9 && !pr.seen) { pr.seen = true; if (!b.seenPred) b.seenPred = {}; if (!b.seenPred[pr.kind]) { b.seenPred[pr.kind] = 1; msg(R, `Tracks near camp: ${K.one}. ${K.hint}`, 'warn'); } }
    if (d > 9) { pr.seen = false; continue; }
    // night raid on meat at camp
    if (K.steals && !b.fire.lit && d <= 5 && (b.food.meat || 0) > 1e-6 && R.rnd() < .25 * pr.hunger * guard * guard * watchGuard(R, b)) {
      const m = b.food.meat * .8; b.food.meat -= m; b.foodC -= m; b.C -= m; R.litC[pr.idx] += m; pr.hunger = 0;
      msg(R, `In the night ${K.one} came into camp and dragged off the meat. A fire keeps them away.`, 'warn'); continue; }
    if (!out || pr.hunger < .4) continue;
    const pAtt = K.danger * .014 * pr.hunger * (b.fire.lit ? .5 : 1) * (inCave ? .7 : 1) * Math.min(1, out / 4) / (1 + weap / 40) * (d < 4 ? 1.5 : 1);
    if (R.rnd() > pAtt * guard * calm) { if (guard < 1 && pAtt > .004 && hash2(R.day, 941, R.seed) < .12 && !(R.day - (b.barked == null ? -999 : b.barked) < 60)) { b.barked = R.day; const dg = herdDogs(R, b)[0]; msg(R, `${dg.name} barked in the dark and drove off ${K.one}.`, 'good'); } continue; }
    pr.hunger = .2;
    const fight = weap >= 25 && (b.jobs.hunt >= 2 || out >= 4) ? clamp(.15 + weap / 160 + b.jobs.hunt * .05, 0, .8) : 0;
    if (R.rnd() < fight) { // the people kill it: hide, bone and meat come home, the rest stays on the ground
      R.preds.splice(R.preds.indexOf(pr), 1); const by = RAW.hide.C + RAW.bone.C * 3; addItem(b, 'hide', 1); addItem(b, 'bone', 3);
      const meat = Math.max(0, (pr.C - by) * .5); addFood(b, 'meat', meat); b.lastKill = { day: R.day, meat }; R.litC[pr.idx] += pr.C - by - meat;
      R.predBack.push({ kind: pr.kind, day: R.day + 90 + Math.floor(R.rnd() * 150) }); R.predBack.sort((x, y) => x.day - y.day);
      b.stats.predKills = (b.stats.predKills || 0) + 1;
      msg(R, `${K.one[0].toUpperCase() + K.one.slice(1)} attacked, but the band's spears drove it down and killed it. Its hide and bone are theirs now.`, 'good'); continue; }
    const ad = b.people.filter(p => p.age >= 14); if (!ad.length) continue;
    hurt(ad[Math.floor(R.rnd() * ad.length)], K.hurt * (.6 + R.rnd() * .5), K.one + (s === 3 ? ' in the winter dusk' : ' while out working'));
  }
  // snakes: in warm weather, foragers and gatherers in grass and rock can be bitten
  if (R.snakes > 0 && R.T > 13) for (let k = 0; k < b.jobs.forage + b.jobs.gather; k++) if (R.rnd() < .0004 * R.snakes) {
    const ad = b.people.filter(p => p.age >= 14); if (!ad.length) break;
    const first = !b.bitten; b.bitten = (b.bitten || 0) + 1;
    hurt(ad[Math.floor(R.rnd() * ad.length)], R.snakes > 1.2 ? .55 : .35, R.snakes > 1.2 ? 'a viper hidden in the grass' : 'an adder basking on a rock');
    if (first) msg(R, 'Snakes come out in the warm months. Medicine that dresses wounds (resin, bandages) makes bites less deadly.', 'info');
  }
}
if (typeof module !== 'undefined') module.exports = { bandInit, bandStep, GATHER, gatherBlock, tileTags, moveCamp, placeOnTile, plantField, shelterAt, capLine, addItem, useItem };

// share of this season's wild food left within a forager's walk of a tile (1 = untouched)
function landLeft(R, c) { const sp = typeof foodSpots === 'function' ? foodSpots(R, c, 6) : null; if (sp) { const s = seasonOf(R); let a = 0, n = 0; for (const q of sp) if (foodSeason(SRC_KINDS[q.k], s)) { a += 1 - R.picked[q.idx]; n++; } return n ? a / n : 0; }
  const S = R.S, x0 = c % S, y0 = (c / S) | 0; let s = 0, n = 0; for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) { const x = x0 + dx, y = y0 + dy; if (x < 0 || y < 0 || x >= S || y >= S) continue; const i = y * S + x; if (R.type[i] !== 0) continue; s += 1 - R.picked[i]; n++; } return n ? s / n : 1; }
// a duration in world ticks, in days as they are lived on screen
function dur(t) { if (!(t > 0)) return 'no time'; const d = t / TICKS_PER_DAY; if (d < .3) return 'a few hours'; if (d < .9) return 'less than a day'; const n = Math.round(d); if (n < 30) return `about ${n} ${n === 1 ? 'day' : 'days'}`; const y = Math.round(d / 2) / 10; return `about ${y} ${y === 1 ? 'year' : 'years'}`; } // the days the player sees go by: a day is 18 ticks, a year 20 days
