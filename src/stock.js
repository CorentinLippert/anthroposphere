// ---------------------------------------------------------------- what the band has, and how fast it comes and goes
// Day-to-day needs (food, clean water, firewood) and what is kept for building and making. Every item falls in a
// category and a tier: 1 = as found in nature, 2 = prepared by hand (cord, scraped hide, charcoal...), 3 = made things.
const RES_CATS = [
  { k: 'food',   name: 'Food',                icon: 'meat',   daily: true },
  { k: 'fuel',   name: 'Firewood and tinder', icon: 'stick',  daily: true },
  { k: 'build',  name: 'Building materials',  icon: 'pole' },
  { k: 'stone',  name: 'Stone, clay and earth', icon: 'flint' },
  { k: 'fibre',  name: 'Fibres and binding',  icon: 'grass' },
  { k: 'animal', name: 'From animals',        icon: 'hide' },
  { k: 'metal',  name: 'Metals and ores',     icon: 'copper' },
  { k: 'made',   name: 'Things made',         icon: null },
  { k: 'other',  name: 'Other finds',         icon: null },
];
// where a stored item belongs [category, tier]; anything not listed is sorted by its material class
const RES_OF = {
  stick: ['fuel', 1], log: ['fuel', 1], charcoal: ['fuel', 2], resin: ['fuel', 1], birchbark: ['fibre', 1],
  pole: ['build', 1], bark: ['build', 1], reed: ['build', 1], cattail: ['build', 1], willow: ['build', 1], mat: ['build', 2],
  pebble: ['stone', 1], flint: ['stone', 1], clay: ['stone', 1], ochre: ['stone', 1], salt: ['stone', 1], gravel: ['stone', 1], sandstone: ['stone', 1],
  grass: ['fibre', 1], nettle: ['fibre', 1], sinew: ['fibre', 1], cord: ['fibre', 2],
  feather: ['animal', 1], hide: ['animal', 1], bone: ['animal', 1], antler: ['animal', 1], fur: ['animal', 1],
  copper: ['metal', 2], malachite: ['metal', 1], pyrite: ['metal', 1],
  seeds: ['food', 1],
};
const CLS_CAT = { wood: 'build', stone: 'stone', clay: 'stone', fiber: 'fibre', reed: 'build', hide: 'animal', bone: 'animal', metal: 'metal', charcoal: 'fuel', resin: 'fuel', seed: 'food' };
function resOf(b, k) {
  if (b.designs && b.designs[k]) { const d = b.designs[k]; return [d.isCord || (d.props && d.props.isCord) ? 'fibre' : 'made', d.isCord || (d.props && d.props.isCord) ? 2 : 3]; }
  if (RES_OF[k]) return RES_OF[k];
  const r = typeof RAW !== 'undefined' && RAW[k]; return [r && CLS_CAT[r.cls] || 'other', 1]; }
// the units the fire eats: one dead branch = 1, a log = 20
const FUEL_UNITS = { stick: 1, log: 20, charcoal: 3 };
function fuelHeld(b) { let n = 0; for (const k in FUEL_UNITS) n += (b.items[k] || 0) * FUEL_UNITS[k]; return n; }
function fuelNeed(R, b) { const s = seasonOf(R); return (s === 3 ? 2 : 1) * FIRE_WOOD * ((b.tiles[b.camp] && b.tiles[b.camp].pebble >= 6) || (typeof fireRinged === 'function' && fireRinged(b)) ? .7 : 1); }
// counters filled by bandStep during a day, then folded into running averages (about one play-day of memory)
function flowT(b) { return b.flowT || (b.flowT = { found: 0, eaten: 0, spoil: 0, fuel: 0 }); }
function stockStep(R, b) {
  const T = flowT(b), A = b.flow || (b.flow = { found: 0, eaten: 0, spoil: 0, fuel: 0, need: 0, inn: {}, out: {}, prev: null }), a = 1 / (typeof TICKS_PER_DAY !== 'undefined' ? TICKS_PER_DAY : 18);
  const ema = (o, k, v) => { o[k] = (o[k] || 0) * (1 - a) + v * a; };
  for (const k of ['found', 'eaten', 'spoil', 'fuel']) ema(A, k, T[k]);
  ema(A, 'need', b.people.length * FOOD_PER_DAY);
  const prev = A.prev || {}; const now = {};
  for (const k in b.items) { const v = b.items[k] || 0; if (v > 0 || prev[k]) now[k] = v; }
  for (const k of new Set([...Object.keys(prev), ...Object.keys(now)])) { const d = (now[k] || 0) - (prev[k] || 0); ema(A.inn, k, Math.max(0, d)); ema(A.out, k, Math.max(0, -d)); if (A.inn[k] < 1e-4 && A.out[k] < 1e-4 && !now[k]) { delete A.inn[k]; delete A.out[k]; } }
  A.prev = now; b.flowT = { found: 0, eaten: 0, spoil: 0, fuel: 0 };
}
// clean water: running water (river, brook, spring, lake) is clean; bog pools only are muddy and make people ill more often
function waterState(R, b) {
  const d = typeof waterWalk === 'function' ? waterWalk(R, b) : 0, w = typeof waterNear === 'function' ? waterNear(R, b.camp, 10) : -1;
  const muddy = w >= 0 && R.type[w] === 0 && R.marsh && R.marsh[w] && !(R.acc[w] >= CFG.BROOK_ACC);
  const v = w < 0 ? Math.max(0, .3 - (b.thirst || 0)) : Math.max(0, (d <= 3 ? 1 : d <= 6 ? .8 : d <= 10 ? .55 : .3) * (muddy ? .7 : 1) - (b.thirst || 0) * .5);
  const what = w < 0 ? 'none within a day\'s walk' : (R.type[w] === 2 ? (typeof isLakeR === 'function' && isLakeR(R, w) ? 'a lake' : 'the river') : muddy ? 'bog pools (muddy)' : 'a brook') + (d < 1.5 ? ' right by camp' : `, about ${Math.max(1, Math.round(d)) * 100} m away`);
  return { v, d, muddy, what, thirst: b.thirst || 0 };
}
function isLakeR(R, i) { return !!(R.lake && R.lake[i]); }
