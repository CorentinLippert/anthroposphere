// ---------------------------------------------------------------- after the fire: black trunks, then flowers, then shrubs, then a new forest
// A forest fire eats leaves, twigs, litter and the small trees, and kills most of the tall ones, but it cannot burn their trunks:
// those stay standing, black, for years. Thick bark saves some old oaks and pines. What comes back follows the order of real land:
// first the plants that wait for fire (fireweed in the north, asphodel round warm dry seas, bracken and plume grass in the tropics),
// then shrubs, then the trees that need sun, and under those at last the ones that bear shade (treePick in trees.js).
// R.scar[i]: how much of the living wood of tile i the last fire killed, 0..1. R.snag[i]: tonnes of carbon in burnt trees still standing
// there, part of the litter (R.litC) but dry and off the ground, so it rots slowly.
const SCAR = { min: .25, most: 4 }; // most: burnt trunks a tile keeps, so that young trees find room between them
const WOOD_UP = .2, TWIG_UP = .62, CHAR = .06; // share of a tall and of a small tree that goes up in smoke; share that stays as charcoal in the soil
// how likely a tree is to die when fire goes through. A creeping fire kills small and thin-barked trees and bark saves the old ones; when the land is
// parched and the crowns themselves burn, next to nothing is left alive
function burnRisk(R, q, i, wood) { const g = treeGrow(treeKind(R, q)), low = (.1 + 1.1 * clamp(wfDry(R, i), 0, 1)) * (1.3 - g.bark * (.3 + .8 * Math.min(1, treeH(R, q)))), c = wood ? wfCrown(R, i) : 0; return clamp(low + (.997 - .012 * g.bark - low) * c, .03, .997); }
// one day of fire on a tile. Gives the carbon that went into the air; f is the fire ({ keep: what the dead trees put into the litter today and before })
function burnTrees(R, i, f) {
  const T = R.tr; let up = 0, dead = 0, black = 0; if (f.c0 == null) { f.c0 = R.bioC[i]; f.keep = 0; R.scar[i] = 0; } const wood = f.c0 > 6 || f.hot;
  for (let s = 0; s < TREE_N; s++) { const q = treeAt(i, s); if (T.st[q] === 2) { T.dir[q] = T.dir[q] % 4 + 8; black++; } }
  for (let s = 0; s < TREE_N; s++) { const q = treeAt(i, s); if (T.st[q] !== 1 || hash2(q, R.day, 746) > 1 - Math.sqrt(1 - burnRisk(R, q, i, wood))) continue;
    const m = Math.min(T.m[q], R.bioC[i]), h = treeH(R, q), stands = h > .42 && black < SCAR.most, air = m * (stands ? WOOD_UP : TWIG_UP), coal = m * CHAR, n = R.bioC[i] > 0 ? R.bioN[i] * m / R.bioC[i] : 0, k = m > 0 ? air / m : 0;
    R.bioC[i] -= m; R.bioN[i] -= n; R.somC[i] += coal; R.litC[i] += m - air - coal; f.keep += m - air - coal; R.minN[i] += n * k; R.litN[i] += n * (1 - k); up += air; dead += m;
    T.st[q] = stands ? 2 : 0; T.t[q] = R.day; T.dir[q] = 8; delete T.job[q]; if (stands) { black++; R.snag[i] += m * .74; } }
  R.scar[i] = Math.min(1, R.scar[i] + dead / Math.max(1, f.c0)) ; return up; }
// do flames stand as high as trees here? Also while they eat the trees they have just killed
function wfTall(R, i) { if (R.bioC[i] > 6) return true; if (R.tr) for (let s = 0; s < TREE_N; s++) { const q = treeAt(i, s); if (R.tr.st[q] === 2 && treeBurnt(R, q) && R.day - R.tr.t[q] < 8) return true; } return false; }
// years since a fire killed the trees here, or -1
const scarYears = (R, i) => R.scar && R.scar[i] > SCAR.min ? (R.day - R.char[i]) / 360 : -1;
// what comes up here after a fire, by warmth and water: a flower or grass first, a shrub after it
const FIRE_PLANTS = { fireweed: 'fireweed', raspberry: 'raspberry bushes', broom: 'broom', asphodel: 'asphodel', cistus: 'rockrose', bracken: 'bracken', cogon: 'plume grass', firelily: 'fire lilies', bigleaf: 'big-leaved saplings' };
function fireKinds(R, i) { const t0 = R.climate ? R.climate.baseT : 10, T = R.woodK ? tileT(R, i, t0) : t0, m = R.woodK ? R.rainY[i] / dryYear(T, R.climate.amp) + R.root[i] * .25 : .6;
  return T > 18.5 ? m > .45 ? [['bracken', 'cogon'], ['bigleaf', 'bracken']] : [['firelily', 'cogon'], ['cogon']] : T > 11.5 ? m < .5 ? [['asphodel'], ['cistus', 'broom']] : [['bracken', 'fireweed'], ['broom', 'raspberry']] : T > 7 ? [['fireweed'], ['raspberry', 'broom']] : [['fireweed'], ['raspberry']]; }
// how much of each stands here now, 0..1. They need light: when the young trees close over them they go
function fireFlora(R, i) { const a = scarYears(R, i); if (a < 0 || a > 25 || R.field[i] || R.bld[i]) return null; const light = clamp(1.25 - R.bioC[i] / Math.max(4, woodRoomC(R, i)) * 1.9, 0, 1), k = clamp(R.scar[i] * 1.3, 0, 1) * clamp((R.lush ? R.lush[i] : 1) + .25, 0, 1);
  return { a, stub: clamp((5 - a) / 3, 0, 1) * R.scar[i], herb: clamp((a - .12) / .6, 0, 1) * clamp((7 - a) / 4.5, 0, 1) * light * k, shrub: clamp((a - .9) / 2.5, 0, 1) * clamp((20 - a) / 9, 0, 1) * light * k }; }
// what the people see of it, in a sentence or two
const TREE_MANY = { pine: 'pines', birch: 'birches', oak: 'oaks', lime: 'lime trees', ash: 'ashes', willow: 'willows', spruce: 'spruces', holmoak: 'holm oaks', stonepine: 'stone pines', fig: 'fig trees', palm: 'palms' };
function regrowSay(R, i) {
  const a = scarYears(R, i); if (a < 0 || a > 60 || R.type[i] !== 0 || R.field[i]) return ''; const F = fireFlora(R, i), K = fireKinds(R, i), n = Math.round(a), when = a < .75 ? 'Fire went through here not long ago.' : `Fire went through here ${n < 2 ? 'a year' : n + ' years'} ago.`, out = [when], T = R.tr, sun = {}, dim = {}; let black = 0;
  for (let s = 0; s < TREE_N; s++) { const q = treeAt(i, s); if (T.st[q] === 2 && treeBurnt(R, q)) black++; if (T.st[q] === 1 && T.b[q] > R.char[i]) { const k = treeKind(R, q); (treeGrow(k).light >= .7 ? sun : dim)[k] = 1; } }
  if (black) out.push('Black trunks still stand.'); if (F && F.herb > .12) out.push(`The first to come back: ${K[0].filter(k => k !== 'firelily' || a < 1.6).map(k => FIRE_PLANTS[k]).join(', ')}.`); const B = K[1].filter(k => k !== 'cogon'); if (B.length && F && F.shrub > .12) out.push(`Shrubs that love the sun: ${B.map(k => FIRE_PLANTS[k]).join(', ')}.`);
  const S = Object.keys(sun), D = Object.keys(dim); if (S.length) out.push(`Young trees that need open sky: ${S.map(k => TREE_MANY[k]).join(', ')}.`); if (D.length) out.push(`${S.length ? 'Slower ones coming up between them' : 'Young trees'}: ${D.map(k => TREE_MANY[k]).join(', ')}.`); return out.join(' '); }
if (typeof module !== 'undefined') module.exports = { burnTrees, fireFlora, regrowSay };
