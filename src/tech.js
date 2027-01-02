// ------------------------------------------------------------- techniques: methods kept in people's heads
// A technique is a strip of steps drawn by the player: which thing, struck or worked with which other thing, where, how hard,
// and what lies under it. Nobody crafts one object at a time: once someone has done it, makers repeat the method,
// and how well it comes out depends on their skill in it, the place and the materials. Skills live in people (p.skills['tq:'+id]):
// they spread at gatherings and die with the last person who knows them.
// What each thing is made of. Every rule of the bench reads these properties, never the name of a thing:
// hard/tough/knap (how stone breaks), wood (rigid, rubs hot, hardens in heat), soft (bends and drapes), fibre (twists into cord),
// tinder (catches a spark or ember), fuel (keeps burning), absorb (soaks up water), clay (shapes wet, hardens in fire), resin (melts into glue)
const TQ_MAT = {
  cobble: { hard: 6, tough: .75, knap: .35, stone: 1 }, flint: { hard: 7, tough: .4, knap: .95, stone: 1 }, pyrite: { hard: 6.5, tough: .5, knap: .15, stone: 1, spark: 1 },
  find: { hard: 3, tough: .3, knap: .1, stone: 1 }, bone: { hard: 5, tough: .6, knap: .2, stone: 1, absorb: .1 },
  air: {}, fire: {}, water: {}, arm: {},
  stick: { hard: 3, tough: .6, wood: 1, fuel: .6, absorb: .3 }, pole: { hard: 3.5, tough: .8, wood: 1, fuel: .5, absorb: .3, bend: .7 },
  root: { hard: 1, absorb: .5 }, seed: { hard: 1, absorb: .3 }, // seed: a nut, a few grains, a root with eyes or a shoot, to be put into the ground (sow.js)
  fungus: { hard: 1, tinder: .9, absorb: .6 },
  grass: { hard: 0, tough: .2, soft: 1, fibre: .25, tinder: .7, fuel: .1, absorb: .5 }, bark: { hard: 1, tough: .5, soft: .6, fibre: .6, tinder: .45, fuel: .4, absorb: .8 },
  birchbark: { hard: 1, tough: .5, soft: .6, fibre: .25, weave: .5, tinder: .6, light: .95, fuel: .4, absorb: .05, tar: 1 }, tar: { hard: 0, tough: .5 }, fat: { hard: 0 }, // light: a spark dies on it, but from a blown glow the oil takes fire at once. tar: oily bark that, heated where no air gets in, sweats a black glue
  bitter: { hard: 1, tough: .5, soft: .6, fuel: .3, absorb: .1 }, // the bark of the willow: no stone, as the other finds are
  reed: { hard: 1, tough: .3, soft: .5, fibre: .15, weave: 1, tinder: .3, fuel: .2, absorb: .4 }, sinew: { hard: 0, tough: .9, soft: 1, fibre: .9, absorb: .8 },
  feather: { hard: 0, tough: .3, soft: 1, plume: 1, absorb: .1 }, // light and stiff: it steers what flies, and it adorns
  hide: { hard: 1, tough: .8, soft: 1, sheet: 1, absorb: .9 }, clay: { hard: 1, tough: .1, clay: 1, absorb: 1 }, resin: { hard: 0, resin: 1, tinder: .8, fuel: .7 },
  charcoal: { hard: 1, tough: .1, tinder: .4, fuel: 1 },
  cord: { hard: 0, tough: .6, soft: 1, fibre: 1, absorb: .5, tinder: .3 }, mat: { hard: 0, tough: .5, soft: 1, sheet: 1, absorb: .5, tinder: .3 }, basket: { hard: 1, tough: .5, absorb: .3, tinder: .2 },
  net: { hard: 0, tough: .6, soft: 1, sheet: 1 }, tool: { hard: 3, tough: .6 },
};
// what goes on burning for a while on the end of a stick, and how well: dry grass only flares up
const TQ_WICK = { resin: 1, tar: 1, fat: .8, birchbark: .8, bark: .5 };
const tqTorchHead = (p, x, y, a) => tqRot([[p.s * (tqHalf(p) - 8), 0]], a, x, y)[0];
// plant fibres: soft strands; the bark of hemp, nettle, flax and lime peels off in long strips that hold well as they are; soaked a long time, then beaten, it gives the best threads of all
for (const k in FIBRE_PLANTS) { const F = FIBRE_PLANTS[k]; TQ_MAT[k] = { hard: 1, tough: F.tough, soft: 1, fibre: F.fibre, ret: F.ret ? 1 : 0, weave: F.weave || 0, tinder: .35, fuel: .15, absorb: .6, plant: 1 }; }
const TQ_HEAPS = ['pebble', 'flint', 'stick', 'pole', 'grass', 'bark', 'birchbark', 'reed', 'sinew', 'hide', 'clay', 'resin', 'bone', 'feather', 'charcoal'].concat(Object.keys(FIBRE_PLANTS));
const tqGoodFibre = k => ((TQ_MAT[k] || {}).fibre || 0) >= .5; // hemp, nettle, lime bast, yucca, sinew...: a cord of these is never called weak, only grass, reed and the like
// how good a strand is for cord, from what it is and what was done to it
function tqFibre(p) { const M = TQ_MAT[p.mat] || {}; if (p.mat === 'cord') return Math.max(.2, p.strength || .4);
  let f = M.fibre || 0; if (M.plant) f *= M.ret ? (p.retted ? (p.beaten ? 1 : .8) : p.beaten ? .7 : .6) : p.beaten ? 1 : .6;
  if (p.wet > .3 && (p.mat === 'bark' || p.mat === 'sinew' || p.mat === 'hide' || p.mat === 'linden')) f *= 1.25; if (p.mat === 'grass' && p.powder) f *= .5; return f; }
// stems and leaves beaten with a stone: the woody part breaks and the threads come free
function tqBeat(r, q, f, cp) { const M = TQ_MAT[q.mat] || {}; if (!M.plant) return false; q.beaten = 1; r.res = r.res || 'beat'; r.ev.push({ f, k: 'shave', on: q.id, x: cp ? cp[0] : null, y: cp ? cp[1] : null }); return true; }
const TQ_ROOT_C = .0003;
const TQ_TRIES = 3; // tries one person can make in a day
function tqInit(b) { b.techs = b.techs || []; b.tqSeq = b.tqSeq || 1; if (!b.fibreRule) tqFibreRule(b); if (!b.tipRule) { b.tipRule = 1; for (const t of b.techs) if (t.who) t.flat = 1; }
  if (!b.endRule) { b.endRule = 1; for (const t of b.techs) if (tqAccepted(t)) t.oldEnd = 1; }
  // from before water ran away and raw pots broke: methods in daily use go on as they were (oldWater), and whoever has fired clay knows that fire (hotFire)
  if (!b.waterRule) { b.waterRule = 1; for (const t of b.techs) if (tqAccepted(t)) t.oldWater = 1; if (!b.hotFire && ((b.know && b.know.ops && b.know.ops.fireClay) || Object.values(b.designs || {}).some(d => d.piece && d.piece.fired))) b.hotFire = 1; }
  if (!b.axeRule2) { b.axeRule2 = 1; for (const t of b.techs) if (tqAccepted(t)) t.oldAxe = 1; for (const d of Object.values(b.designs || {})) if (d.piece && tqAxed(d.piece)) for (const q of d.piece.parts) if (tqAxe(q)) q.ax = 1; }
  if (!b.matRule) { b.matRule = 1; for (const t of b.techs) if (tqAccepted(t)) t.oldMat = 1; } } // oldMat: in daily use from before two mats laid on each other became a basket // oldAxe: in daily use from before it mattered which way the head lies // oldEnd: in daily use from before wood could be split, when an edge pushed against its end only pointed it // flat: worked out before a stone had to stand on its point, and still works
// from before the bark of hemp and its like made a proper cord without soaking: the weak cords the band has become proper ones
function tqFibreRule(b) { b.fibreRule = 1; for (const k in b.designs || {}) { const d = b.designs[k], p = d.piece, s = d.design && d.design.parts && d.design.parts[0] && d.design.parts[0].src; if (d.tq == null || d.name !== 'Weak cord' || !tqGoodFibre(s)) continue;
    const up = TQ_MAT[s].ret ? 2.4 : 1, v = x => Math.min(1, (x || .1) * up); d.name = 'Cord'; if (d.props) { d.props.cordS = v(d.props.cordS); d.props.dur = Math.max(d.props.dur || 0, d.props.cordS); if (d.props.caps && d.props.caps.bind) d.props.caps.bind = Math.round(Math.min(70, d.props.caps.bind * up)); }
    if (p) { p.strength = v(p.strength); p.good = 1; } const t = (b.techs || []).find(t => t.id === d.tq); if (t && t.name === 'make weak cords') TQ_NAMES['tq:' + t.id] = t.name = 'make cords'; } }
function tqMatOf(k) { if (k === 'pebble') return 'cobble'; if (k === 'food:roots') return 'root'; if (k.startsWith('sd:')) return 'seed'; if (k.startsWith('f:')) { const f = k.slice(2); return f === 'pyrite' ? 'pyrite' : f === 'fungus' ? 'fungus' : f === 'willow' ? 'bitter' : 'find'; } return TQ_MAT[k] ? k : 'find'; }
function tqHave(b, k) { if (k.startsWith('sd:')) return (b.sd || []).includes(k.slice(3)) ? 6 : 0; if (k === 'food:roots') return Math.min(12, Math.floor((b.food.roots || 0) / TQ_ROOT_C)); /* a handful at hand, not the whole store */ if (k === 'fire') return b.fire && b.fire.lit ? 9 : 0; if (k === 'water') return b.water === false ? 0 : 9; /* only with water near camp (no pots to carry it yet) */ if (k === 'arm') return sgHurt(b).length ? 9 : 0; /* somebody who is hurt or ill holds out an arm */ if (k.startsWith('f:')) return Math.floor((b.finds[k.slice(2)] || { n: 0 }).n); if (k === 'food:roots') return Math.floor((b.food.roots || 0) / TQ_ROOT_C); return Math.floor(b.items[k] || 0); }
// What another method makes can be laid on the bench like any material: once accepted, or with one at hand. The piece itself is kept
// with the thing (d.piece). Something that this very method goes into, however far along, is left out: it could never be begun.
const TQ_BUSY = new Set();
function tqMadePiece(b, k) { const d = b && b.designs && b.designs[k]; if (!d) return b && b.tqPcs && b.tqPcs[k] || null; /* from a saved method, and nobody here has made one yet */ if (d.tq == null) return null; if (d.piece) return d.piece; const t = (b.techs || []).find(t => t.id === d.tq); if (!t || TQ_BUSY.has(k)) return null;
  TQ_BUSY.add(k); try { const p = tqSim(b, t, { ideal: true }).prods.find(p => tqKey(t, p) === k); if (p) d.piece = tqPlain(p); } finally { TQ_BUSY.delete(k); } return d.piece || null; }
const tqPlain = p => { const q = JSON.parse(JSON.stringify(p)); for (const k of ['id', 'refs', 'from', 'was', 'wet', 'heat', 'hot', 'ember', 'flame', 'fit']) delete q[k]; return q; };
const tqLook = p => JSON.stringify([p.mat, p.shape, +(p.mass || 0).toFixed(3), +(p.edge || 0).toFixed(2), +(p.point || 0).toFixed(2), p.hardened || 0, p.smoked || 0, p.sewn || 0, p.fired || 0, (p.scars || []).length, p.holes || 0].concat(p.lit ? ['lit'] : [], p.tar ? [p.tar] : [], p.fl ? ['fl' + p.fl.n + p.fl.s] : [], p.kd ? ['kn' + p.kd] : [], (p.parts || []).filter(q => q.fl).map(q => 'fl' + q.fl.n + q.fl.s))); // has it been worked on?
function tqNeeds(b, k, id, n = 0) { const d = b.designs[k]; if (!d || d.tq == null) return false; if (d.tq === id || n > 6) return true; const t = (b.techs || []).find(t => t.id === d.tq); return !!t && t.steps.some(s => s.objs.some(o => tqNeeds(b, tqBase(o.ref), id, n + 1))); }
function tqMadeList(b, t) { return Object.keys(b.designs || {}).filter(k => { const d = b.designs[k], q = d.tq != null && (b.techs || []).find(q => q.id === d.tq); return d.tq != null && ((b.items[k] || 0) >= 1 || (q && tqAccepted(q) && tqMain(b, q)[0] === k)) && !(t && tqNeeds(b, k, t.id)) && tqMadePiece(b, k); }); }
function tqShelf(b, t) { const out = []; for (const k of TQ_HEAPS) if ((b.items[k] || 0) >= 1 || matState(b, k) >= 1 || k === 'pebble' || k === 'stick') out.push(k); // seen once is enough to think with
  for (const f in b.finds) out.push('f:' + f); if ((b.food.roots || 0) > TQ_ROOT_C) out.push('food:roots'); for (const k of b.sd || []) if (k !== 'tubers' || !out.includes('food:roots')) out.push('sd:' + k); if (b.water !== false) out.push('water'); if (b.fire && b.fire.lit) out.push('fire'); if (sgHurt(b).length) out.push('arm'); return out.concat(tqMadeList(b, t)); }
const tqRock = place => place === 'stone' || place === 'basin'; // basin: a hollow that rain and frost have worn into the rock
const tqPlaceOk = (R, b, place) => !tqRock(place) || (typeof flatNear === 'function' && flatNear(R, b.camp, 3) >= 0);
// where people can work: a flat stone in a cave or among rocks, or the bare ground
function flatNear(R, t, d) { if (!R.flat) return -1; let best = -1, bd = 1e9; const S = R.S, x0 = t % S, y0 = (t / S) | 0;
  for (let dy = -d; dy <= d; dy++) for (let dx = -d; dx <= d; dx++) { const x = x0 + dx, y = y0 + dy; if (x < 0 || y < 0 || x >= S || y >= S) continue; const i = y * S + x; if (R.flat[i] && Math.hypot(dx, dy) < bd) { bd = Math.hypot(dx, dy); best = i; } } return best; }
function workPlace(R, b, t) { t = t == null ? b.camp : t; return flatNear(R, t, R.cave[t] ? 0 : 1) >= 0 ? 'stone' : 'ground'; }
function newTech(b, steps, extra) { tqInit(b); const t = Object.assign({ id: b.tqSeq++, steps: steps || [], keep: 0, place: 'ground', day: 0 }, extra || {}); b.techs.push(t); return t; }
// a method with nothing drawn in it is not kept once the player turns away from it (id: the one on the bench stays).
// One that somebody has really done is never lost that way: its drawing comes back as the council accepted it, or as it was last tried.
const tqBare = t => !t.steps.some(s => s.objs.length || (s.g && s.g.length));
function tqTidy(b, id) { tqInit(b); b.techs = b.techs.filter(t => { if (t.id === id || !tqBare(t) || (t.idea && idBench(b).includes(t.idea))) return true; if (!t.who) return false;
  const was = t.council === 'yes' && t.councilV ? JSON.parse(t.councilV) : t.tried; if (was && was.length) t.steps = JSON.parse(JSON.stringify(was)); return true; }); }
// ---------------------------------------------------------------- one run of the method: a little scene, seen from the side
// Every picture is a free scene: things lie where the player put them, at the angle they chose, and rest on what is under them.
// Three motions can be drawn on any thing: move (an arrow: direction and speed), turn (loops: how many turns) and press (a thick arrow: how hard).
// What happens is worked out from the contacts: where things touch, how fast, how hard, and whether they slide. Then the stuff decides.
const TQ_PW = 320, TQ_PH = 230, TQ_GY = 206, TQ_SLAB = { x0: 24, x1: 296, y: 188 }, TQ_N = 40;
const tqStep = () => ({ objs: [] });
const tqBase = ref => ref.split('#')[0];
function tqSeedOf(s) { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return h >>> 0; }
// a stone worked all round, flake after flake, until it has one long keen edge: no longer a leftover, but an axe head (also when it was ground sharp)
const tqAxe = p => !!p && p.shape === 'core' && ((p.scars || []).length >= 5 || (p.edge || 0) >= .55) && p.mass >= .25 && !!(TQ_MAT[p.mat] || {}).stone;
const tqAxed = p => !!p && p.mat === 'tool' && (p.parts || []).some(tqAxe) && p.parts.some(q => (TQ_MAT[q.mat] || {}).wood); // and one that sits on a handle
// the outline of a thing, in its own frame (px; +y is down)
function tqShape(p) { const P = tqShape0(p), z = p && p.fit; return z ? P.map(([x, y]) => [x * z, y * z]) : P; } // what stands in a pot is drawn to the size of the pot
function tqShape0(p) {
  if (p.vs) return vsShape(p.vs); // a pot or basket the player drew (vessel.js)
  if (p.kn) return p.kn; // chipped into a shape (knap.js)
  const m = p.mat, sc = Math.cbrt(Math.max(.002, p.mass) / ({ cobble: .7, flint: .8, pyrite: .5, find: .2 }[m] || 1)), seed = tqSeedOf(p.id);
  const ell = (rx, ry, n, rough) => { const o = []; for (let i = 0; i < n; i++) { const a = i / n * 6.283, k = 1 + (hash2(seed, i, 3) - .5) * rough; o.push([Math.cos(a) * rx * k, Math.sin(a) * ry * k]); } return o; };
  if (m === 'air') return ell(10, 10, 10, 0);
  if (m === 'arm') return [[-66, -8], [-10, -10], [34, -7], [58, -5], [64, 0], [58, 6], [34, 8], [-10, 10], [-66, 9]];
  if (m === 'bone' && p.shape === 'whole') return [[-26, -3], [-22, -6], [22, -6], [26, -3], [26, 3], [22, 6], [-22, 6], [-26, 3]];
  if (m === 'bone' && p.shape === 'splinter') { const q = p.point || 0; return [[-25, -1.8], [-22, -3], [8, -2.6], [21 - 3 * q, -1.8 + q], [23 + 5 * q, .2], [21 - 3 * q, 1.8 - q], [8, 2.6], [-22, 3], [-25, 1.8]]; }
  if (m === 'bone' && p.shape === 'broken') return [[-26, -3], [-22, -6], [10, -5], [20, -2], [6, 0], [16, 4], [-22, 6], [-26, 3]];
  if (TQ_MAT[m] && TQ_MAT[m].stone) {
    if (p.shape === 'flake') return [[-14, .5], [-4, -4], [9, -4.5], [11, 3], [3, 4]]; // one end runs out in a point, the other is blunt
    const R0 = { cobble: [28, 18], flint: [32, 21], pyrite: [18, 14], find: [14, 11] }[m] || [14, 11], rx = R0[0] * (p.shape === 'flake' ? 1 : sc), ry = R0[1] * sc;
    if (p.shape === 'half' || p.shape === 'chunk') return ell(rx * .6, ry, 12, .08).map(([x, y]) => [Math.max(-rx * .1, x), y]);
    if (tqAxe(p)) return [[-1, 0], [-.93, -.42], [-.7, -.76], [-.36, -.96], [0, -.94], [.4, -.7], [.75, -.38], [1.04, 0], [.75, .38], [.4, .7], [0, .94], [-.36, .96], [-.7, .76], [-.93, .42]].map(([x, y], i) => [x * rx, y * ry * (1 + (hash2(seed, i, 3) - .5) * .08)]); // round in the hand, running out to a point
    return ell(rx, ry, 16, m === 'flint' ? .14 : .06); }
  if (m === 'stick' || m === 'pole') { const L = Math.min(220, p.len * 145) / 2, r = m === 'pole' ? 4.5 : 3.5, pt = p.point || 0;
    if (p.split > .05 && !p.grip) { const D = tqCleft(p), o = 1 + 5 * p.split, s = p.splitS || 1, V = [[L - D, -r], [L, -r - o], [L + 1, -r - o + 2.4], [L - D + 3, 0], [L + 1, r + o - 2.4], [L, r + o], [L - D, r]], E = pt > .1 && s < 0 ? [[-L + 24 * pt, r], [-L - 4, 0], [-L + 24 * pt, -r]] : [[-L, r], [-L, -r]]; return V.concat(E).map(([x, y]) => [x * s, y * s]); } // two halves that stand apart
    return pt > .1 ? [[-L, -r], [L - 24 * pt, -r], [L + 4, 0], [L - 24 * pt, r], [-L, r]] : [[-L, -r], [L, -r], [L, r], [-L, r]]; }
  if (m === 'root') { const s = [1, .75, .55, .4][p.smash || 0]; return ell(37 / s * .9 + 3, 6.5 * s, 12, .05); }
  if (m === 'seed') return sowShape(p);
  if (m === 'fungus' && p.powder) return [[-26, 12], [-16, 5], [-4, 2], [8, 3], [18, 6], [26, 12]];
  if (m === 'fungus') return [[-22, 0], [-20, -12], [-10, -22], [0, -24], [10, -22], [20, -12], [22, 0]].map(([x, y]) => [x, y + 12]);
  if (m === 'grass') return [[-32, -6], [32, -6], [34, 0], [32, 6], [-32, 6], [-34, 0]];
  if (m === 'birchbark') return [[-20, -5], [-18, -6.5], [18, -6.5], [20, -5], [20, 5], [18, 6.5], [-18, 6.5], [-20, 5]]; // it rolls itself up
  if (m === 'tar') { const s = .7 + .5 * Math.min(1.2, p.amt || .1); return ell(11 * s, 6 * s, 12, .1); } if (m === 'fat') return ell(13, 6, 12, .12);
  if (m === 'bitter') return [[-24, -3], [-8, -5], [10, -4.5], [24, -6], [25, 1], [9, 3], [-7, 2.5], [-23, 4]];
  if (m === 'bark') return [[-28, -3.5], [28, -3.5], [28, 3.5], [-28, 3.5]];
  const strip = (L, h) => [[-L, -h], [L, -h], [L, h], [-L, h]];
  if (TQ_MAT[m] && TQ_MAT[m].plant) return strip(p.beaten ? 46 : 50, p.beaten ? 3.2 : 2.4);
  if (m === 'reed' && p.split > .05 && !p.grip) { const D = tqCleft(p), o = 1 + 4 * p.split, s = p.splitS || 1, L = 60, r = 2.2; return [[L - D, -r], [L, -r - o], [L + 1, -r - o + 1.8], [L - D + 3, 0], [L + 1, r + o - 1.8], [L, r + o], [L - D, r], [-L, r], [-L, -r]].map(([x, y]) => [x * s, y * s]); }
  if (m === 'feather') return [[-25, -.8], [-15, -1], [-10, -4.5], [4, -6], [18, -4.6], [25, 0], [18, 3.6], [4, 4.6], [-10, 3.4], [-15, 1], [-25, .8]]; // the bare quill on the left
  if (m === 'reed') return strip(60, 2.2); if (m === 'sinew') return strip(34, 1.6); if (m === 'hide') return strip(Math.min(120, 44 * (1 + .6 * ((p.sewn || 1) - 1))), 3); if (m === 'cord') return strip(p.px ? clamp(p.px / 2, 20, 130) : Math.min(80, 30 + 40 * (p.len || .6)), 1.6 + .5 * Math.min(3, p.ply || 1));
  if (m === 'mat' || m === 'net') return strip(Math.min(p.sewn > 1 ? 110 : 70, 22 + 8 * (p.n || 4)), 3.5);
  if (m === 'basket') return [[-24, -18], [24, -18], [18, 14], [-18, 14]];
  if (m === 'clay') return p.shape === 'tube' ? [[-30, -6], [30, -6], [30, 6], [-30, 6]] : p.shape === 'pot' ? [[-18, -16], [18, -16], [22, 4], [14, 14], [-14, 14], [-22, 4]] : ell(18 * sc, 12 * sc, 12, .12);
  if (m === 'resin') return ell(9, 6, 10, .15); if (m === 'charcoal') return ell(12, 8, 10, .2);
  if (m === 'fire') return [[-38, 8], [-26, -3], [0, -7], [26, -3], [38, 8]];
  if (m === 'water') return [[-62, 6], [-55, -2], [-42, -5], [42, -5], [55, -2], [62, 6]]; // a puddle on flat ground; in a hole it takes the shape of the hole (tqPool)
  if (p.kind === 'bellows') return [[-34, -4], [-26, -13], [-8, -14], [8, -8], [46, -3], [46, 3], [8, 8], [-8, 13], [-26, 13], [-34, 4]];
  if (p.kind === 'travois') { const L = tqHalf(p), h = p.lay === 'side' ? 14 : 20, e = p.lay === 'joined' ? 5 : h; return [[-L, -h], [L, -e], [L, e], [-L, h]]; }
  if (p.kind === 'drum') return [[-22, -17], [22, -17], [24, -10], [16, 15], [-16, 15], [-24, -10]];
  if (p.kind === 'torch') { const L = tqHalf(p), s = p.s; return [[-L, -4], [L - 24, -4], [L - 20, -9], [L + 4, -8], [L + 4, 8], [L - 20, 9], [L - 24, 4], [-L, 4]].map(([u, v]) => [u * s, v]); }
  if (p.kind === 'fishtrap') return [[-44, -15], [-36, -17], [10, -15], [44, -5], [44, 5], [10, 15], [-36, 17], [-44, 15]];
  if (p.kind === 'beads') return ell(24, 9, 14, 0); if (p.kind === 'plumes') return p.n > 2 ? [[-25, 8], [-30, -8], [-16, -27], [0, -32], [16, -27], [30, -8], [25, 8], [0, 14]] : [[-14, -20], [14, -20], [9, 26], [-9, 26]];
  if (p.kind === 'bow') { const L = Math.min(220, p.len * 145) / 2 * .93, d = tqBowD(p); return [[-L, -d], [L, -d], [L * .86, 0], [L * .5, d * .75], [0, d], [-L * .5, d * .75], [-L * .86, 0]]; }
  if (p.kind === 'clothes' || p.kind === 'bag') return gmShape(p.gm);
  if (m === 'tool' && p.parts) { const pts = []; for (const q of p.parts) for (const v of tqRot(tqShape(q), q.a || 0, q.dx || 0, q.dy || 0)) pts.push(v); return tqHull(pts); }
  return ell(12, 10, 10, .1);
}
// ---- wood split at its end, and what is set in the split
const tqCleft = p => 12 + 32 * p.split; // how far the split runs down the wood
const TQ_OPEN = .3; // from here on it takes a stone
const tqWedge = p => p.mat === 'tool' ? Math.max(0, ...(p.parts || []).filter(q => (TQ_MAT[q.mat] || {}).stone).map(q => q.edge || 0)) : (TQ_MAT[p.mat] || {}).stone && p.edge > .15 ? p.edge : 0; // an edge that goes into the grain
const TQ_SLIT = .2; // a thin tip needs less
const tqLight = p => p.mat !== 'tool' && p.mass < .12 && tqTip(p) > .15; // a flake or a splinter that can tip an arrow
const tqGrain = p => !!((TQ_MAT[p.mat] || {}).wood || p.mat === 'reed'); // long fibres side by side: it splits along its length
const tqSits = (p, W) => W.split >= TQ_SLIT && tqLight(p) || W.split >= TQ_OPEN && tqStoneM(p) && p.shape !== 'flake' && p.mass >= .12;
const tqSeat = (W, x, y, a, p) => tqRot([[(W.splitS || 1) * (tqHalf(W) - (p && tqLight(p) ? p.shape === 'flake' ? 0 : -10 : 9)), 0]], a || 0, x, y)[0]; // the middle of a stone that sits in the split; a light tip (p) looks out of it
const tqAhead = (p, a, s) => a + (s < 0 ? Math.PI : 0) + (p.shape === 'flake' ? Math.PI : 0); // a tip turned so that its point leads the way out of end s
// which end of the wood is pushed or struck along its grain: 1, -1, or 0 when it is hit from the side
function tqEndHit(W, x, y, a, cp, dir) { const u = tqRot([[cp[0] - x, cp[1] - y]], -a, 0, 0)[0][0], s = Math.sign(u) || 1, l = Math.hypot(dir[0], dir[1]) || 1; return Math.abs(u) > tqHalf(W) - 9 && -s * (dir[0] * Math.cos(a) + dir[1] * Math.sin(a)) / l > .65 ? s : 0; }
const tqHalf = p => Math.min(220, p.len * 145) / 2; // half the length of a long piece of wood, as it lies in the scene
const tqEnds = o => tqRot([[-tqHalf(o.p), 0], [tqHalf(o.p), 0]], o.a || 0, o.x, o.y);
// where two straight pieces cross: how far along each (0 .. 1), or null
function tqCross(A, B) { const [a, b] = tqEnds(A), [c, d] = tqEnds(B), ux = b[0] - a[0], uy = b[1] - a[1], vx = d[0] - c[0], vy = d[1] - c[1], z = ux * vy - uy * vx; if (Math.abs(z) < 1) return null;
  const s = ((c[0] - a[0]) * vy - (c[1] - a[1]) * vx) / z, t = ((c[0] - a[0]) * uy - (c[1] - a[1]) * ux) / z; return s >= 0 && s <= 1 && t >= 0 && t <= 1 ? [s, t] : null; }
// how two long poles lie together: crossed, joined at one end, or side by side. a: the way they point, from the hands to the end that drags
function tqLay(A, B) { let b = B.a || 0; const a = A.a || 0; while (b - a > Math.PI / 2) b -= Math.PI; while (b - a < -Math.PI / 2) b += Math.PI; const turn = Math.abs(b - a), m = (a + b) / 2, ux = Math.cos(m), uy = Math.sin(m); if (turn > 1.1) return null;
  const mid = [(A.x + B.x) / 2, (A.y + B.y) / 2], along = q => (q[0] - mid[0]) * ux + (q[1] - mid[1]) * uy, L = Math.min(tqHalf(A.p), tqHalf(B.p)), X = tqCross(A, B), res = (k, at) => ({ k, a: m + (at ? Math.PI : 0) });
  if (X) { const e = tqEnds(A), at = along([e[0][0] + (e[1][0] - e[0][0]) * X[0], e[0][1] + (e[1][1] - e[0][1]) * X[0]]); if (Math.abs(at) < L * .7) return res('crossed', at > L * .1); return res('joined', at < 0); }
  if (turn > .06) { let bd = 24, at = 0; for (const p of tqEnds(A)) for (const q of tqEnds(B)) { const d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < bd) { bd = d; at = along(p); } } if (bd < 24) return res('joined', at < 0); }
  return turn < .35 && Math.abs(along([A.x, A.y]) - along([B.x, B.y])) < L ? res('side', 0) : null; }
const tqRot = (pts, a, x, y) => { const c = Math.cos(a), s = Math.sin(a); return pts.map(([px, py]) => [x + px * c - py * s, y + px * s + py * c]); };
function tqAxes(P) { const out = []; for (let i = 0; i < P.length; i++) { const [x1, y1] = P[i], [x2, y2] = P[(i + 1) % P.length], dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy) || 1; out.push([-dy / l, dx / l]); } return out; }
function tqSAT(A, B) { let best = 1e9, nb = null; for (const ax of tqAxes(A).concat(tqAxes(B))) { let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const [x, y] of A) { const d = x * ax[0] + y * ax[1]; a0 = Math.min(a0, d); a1 = Math.max(a1, d); } for (const [x, y] of B) { const d = x * ax[0] + y * ax[1]; b0 = Math.min(b0, d); b1 = Math.max(b1, d); }
    const o = Math.min(a1, b1) - Math.max(a0, b0); if (o <= 0) return null; if (o < best) { best = o; nb = ax; } }
  const ca = A.reduce((s, p) => [s[0] + p[0] / A.length, s[1] + p[1] / A.length], [0, 0]), cb = B.reduce((s, p) => [s[0] + p[0] / B.length, s[1] + p[1] / B.length], [0, 0]);
  if ((cb[0] - ca[0]) * nb[0] + (cb[1] - ca[1]) * nb[1] < 0) nb = [-nb[0], -nb[1]]; return { d: best, n: nb }; } // n points from A to B
function tqInside(pt, P) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi) c = !c; } return c; }
function tqContactPt(A, B) { const pts = A.filter(p => tqInside(p, B)).concat(B.filter(p => tqInside(p, A))); if (pts.length) return pts.reduce((s, p) => [s[0] + p[0] / pts.length, s[1] + p[1] / pts.length], [0, 0]);
  let bd = 1e9, bp = A[0]; for (const p of A) for (const q of B) { const d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < bd) { bd = d; bp = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; } } return bp; }
// the ground, with any holes dug into it (each hole is its own floor), and the flat stone
const tqRect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const tqStatics = (place, holes) => { const out = [], soil = place === 'basin' ? 'slab' : 'soil'; let x = -50; for (const h of (holes || []).slice().sort((a, c) => a.x - c.x)) { const a = h.x - h.w / 2, z = h.x + h.w / 2;
    if (a > x) out.push({ id: 'ground' + out.length, mat: soil, poly: tqRect(x, TQ_GY, a, TQ_GY + 80), fixed: 1 }); out.push({ id: 'pit' + out.length, mat: soil, poly: tqRect(a, TQ_GY + h.d, z, TQ_GY + 80), fixed: 1 }); x = Math.max(x, z); }
  out.push({ id: 'ground', mat: soil, poly: tqRect(x, TQ_GY, TQ_PW + 50, TQ_GY + 80), fixed: 1 });
  if (place === 'stone') out.push({ id: 'slab', mat: 'slab', poly: [[TQ_SLAB.x0, TQ_SLAB.y + 6], [TQ_SLAB.x0 + 14, TQ_SLAB.y], [TQ_SLAB.x1 - 14, TQ_SLAB.y], [TQ_SLAB.x1, TQ_SLAB.y + 6], [TQ_SLAB.x1, TQ_GY + 2], [TQ_SLAB.x0, TQ_GY + 2]], fixed: 1 }); return out; };
// water has no shape of its own: poured near a hole it runs in and fills it from the bottom, on flat ground it spreads into a puddle.
// xs: where all the water of the scene was poured (two helpings in one hole stand higher), polys: what lies there (a stone that sinks lifts the water)
const TQ_WATER = 2600; // how much of the picture one helping fills
const tqHoleAt = (x, holes, place) => place === 'stone' ? null : (holes || []).filter(h => Math.abs(h.x - x) < h.w / 2 + 40).sort((a, c) => Math.abs(a.x - x) - Math.abs(c.x - x) || a.d - c.d)[0] || null;
const tqArea = P => { let a = 0; P.forEach((q, i) => { const n = P[(i + 1) % P.length]; a += q[0] * n[1] - n[0] * q[1]; }); return Math.abs(a) / 2; };
const TQ_BASIN = { x: 214, w: 104, d: 21, rock: 1 }; // the natural hollow in the rock: nothing runs out of it
const tqHoles0 = place => place === 'basin' ? [TQ_BASIN] : [];
// a helping of water: where it was poured and how much of it is left
const tqWX = q => Array.isArray(q) ? q[0] : q, tqWL = q => Array.isArray(q) && q[1] != null ? q[1] : 1;
// what can hold water when it stands upright: a pot, or a basket that was tarred
const tqCup = p => !!p && ((p.mat === 'clay' && p.shape === 'pot' && !p.cracked) || (p.mat === 'basket' && tqTight(p)));
function tqSpan(P, y) { const X = []; P.forEach((q, i) => { const n = P[(i + 1) % P.length]; if ((q[1] > y) !== (n[1] > y)) X.push(q[0] + (n[0] - q[0]) * (y - q[1]) / (n[1] - q[1])); }); return X.length > 1 ? [Math.min(...X), Math.max(...X)] : null; }
function tqBowl(p, x, y, a) { if (!tqCup(p) || Math.cos(a || 0) < .9) return null; const P = tqRot(tqShape(p), a || 0, x, y), ys = P.map(q => q[1]), rim = Math.min(...ys), bot = Math.max(...ys) - 2.5, m = tqSpan(P, rim + 1.5), b = tqSpan(P, (rim + bot) / 2); if (!m || !b || bot - rim < 6) return null;
  return { rim, bot, x0: Math.max(m[0], b[0]) + 2, x1: Math.min(m[1], b[1]) - 2, x: (m[0] + m[1]) / 2, P }; }
const tqBowlAt = (x, bowls) => (bowls || []).find(w => x > w.x0 - 5 && x < w.x1 + 5) || null;
function tqInside2(w, top) { const L = [], Q = []; for (let k = 0; k <= 8; k++) { const y = top + (w.bot - top) * k / 8, sp = tqSpan(w.P, Math.min(y, w.bot - .2)); if (!sp) continue; L.push([sp[0] + 2, y]); Q.push([sp[1] - 2, y]); } return L.length > 1 ? [L[0], Q[0]].concat(Q.slice(1), L.slice(1).reverse()) : tqRect(w.x0, top, w.x1, w.bot); } // the room inside a pot, below a line
// how much a thing has to shrink to stand in this pot, and where it then stands
function tqFit(w, p) { const P = tqShape0(p), xs = P.map(q => q[0]), ys = P.map(q => q[1]), W = Math.max(...xs) - Math.min(...xs), H = Math.max(...ys) - Math.min(...ys); return +Math.min(1, (w.x1 - w.x0) * .8 / W, (w.bot - w.rim) * .62 / H).toFixed(3); }
const tqFoot = (w, p, a) => w.bot - Math.max(...tqRot(tqShape(p), a || 0, 0, 0).map(q => q[1]));
const tqGoesIn = p => !!p && !['fire', 'water', 'air', 'arm', 'pole'].includes(p.mat) && !tqCup(p) && !((TQ_MAT[p.mat] || {}).wood);
function tqInBowl(o, p, bowls) { if (!tqGoesIn(p) || tqMoves(o) || o.hold) return null; return (bowls || []).find(w => o.x > w.x0 - 3 && o.x < w.x1 + 3 && o.y > w.rim - 8 && o.y < w.bot + 2) || null; }
function tqPool(x, holes, place, xs, polys, bowls) { const w = tqBowlAt(x, bowls); if (w) { const n = (xs || []).filter(q => tqBowlAt(tqWX(q), bowls) === w).reduce((a, q) => a + tqWL(q), 0) || 1, full = w.bot - w.rim - 4, top = w.bot - Math.max(3, full * Math.min(1, n)); return { x: w.x, y: Math.round((top + w.bot) / 2), top, bot: w.bot, x0: w.x0, x1: w.x1, hole: null, pot: w, P: tqInside2(w, top) }; }
  const h = tqHoleAt(x, holes, place); if (!h) { const y = (place === 'stone' && x > TQ_SLAB.x0 && x < TQ_SLAB.x1 ? TQ_SLAB.y : TQ_GY) - 6; return { x, y, top: y - 5, bot: y + 6, x0: x - 62, x1: x + 62, hole: null, P: tqRot(tqShape({ mat: 'water' }), 0, x, y) }; }
  const n = (xs || []).filter(q => !tqBowlAt(tqWX(q), bowls) && tqHoleAt(tqWX(q), holes, place) === h).reduce((a, q) => a + tqWL(q), 0) || 1, x0 = h.x - h.w / 2, x1 = h.x + h.w / 2, bot = TQ_GY + h.d; let top = bot - TQ_WATER * n / h.w;
  for (let k = 0; k < 3; k++) { let sunk = 0; for (const P of polys || []) { const vx = P.map(q => q[0]), vy = P.map(q => q[1]), a = Math.min(...vy), z = Math.max(...vy), cx = (Math.min(...vx) + Math.max(...vx)) / 2; if (cx > x0 && cx < x1 && z > top && a < bot) sunk += tqArea(P) * clamp((z - Math.max(a, top)) / Math.max(1, z - a), 0, 1); } top = bot - (TQ_WATER * n + sunk) / h.w; }
  top = Math.max(TQ_GY - 1, top); return { x: h.x, y: Math.round((top + bot) / 2), top, bot, x0, x1, hole: h, P: tqRect(x0, top, x1, bot) }; }
// how well the water stays where it was poured. hold: rock, a pot, or earth smeared with clay. seep: bare earth, it sinks away within a good while. flat: it runs off at once
const tqKeeps = W => W.pot || (W.hole && (W.hole.rock || W.hole.lined)) ? 'hold' : W.hole ? 'seep' : 'flat';
// what hot water draws out of a bark. cold: it also comes out in cold water, if that takes long enough
const tqBitter = p => p.src === 'f:willow' ? { cold: 1, k: 'brew' } : null; // willow heals; birch bark gives tar, not medicine
// a stone that took up the heat of a fire
const tqStoneM = p => !!(p && p.mat !== 'bone' && (TQ_MAT[p.mat] || {}).stone);
const tqInFire = (P, F) => !!tqSAT(P.map(q => [q[0], q[1] + 3]), F);
// soft things (grass, bark, sinew, hide, cord...) lie over each other instead of pushing each other away; water is a place, not a body
const tqSoftM = p => !!(p && TQ_MAT[p.mat] && TQ_MAT[p.mat].soft);
const tqPass = (p, q) => tqNock(p, q) || (p && p.mat === 'tar') || (q && q.mat === 'tar') || (tqSoftM(p) && tqSoftM(q)) || (p && p.mat === 'water') || (q && q.mat === 'water') || (p && p.mat === 'air') || (q && q.mat === 'air');
// ---- springy wood, strings, and what they throw
// does a stone stand with a point towards what it is pressed on? 1: yes, 0: it lies on its flat side or is round there. Measured a little way in from what touches first
function tqOnPoint(p, a, pr) { if (p.mat === 'tool') return 1; const L = Math.hypot(pr.dx, pr.dy) || 1, ux = pr.dx / L, uy = pr.dy / L, P = tqRot(tqShape(p), a, 0, 0).map(q => [q[0] * ux + q[1] * uy, q[1] * ux - q[0] * uy]), d = Math.max(...P.map(q => q[0])) - 4, W = [];
  P.forEach((q, i) => { const n = P[(i + 1) % P.length]; if ((q[0] > d) !== (n[0] > d)) W.push(q[1] + (n[1] - q[1]) * (d - q[0]) / (n[0] - q[0])); }); return W.length < 2 ? 0 : clamp((7 - Math.max(...W) + Math.min(...W)) / 3, 0, 1); }
const tqDrills = (p, a, pr) => tqTwirls(p) || !!(pr && p.shape === 'flake' && tqOnPoint(p, a, pr) > .3); // turned on its own length: a stick between the palms, or a flake standing on its point
const tqSwing = p => { const q = ((p + .5) % 2 + 2) % 2; return (q < 1 ? q : 2 - q) - .5; }; // to and fro around the middle: from 0 to .5, to -.5, and back
const tqBowD = p => 9 + 9 * (p.draw || .5); // half the depth of the curve
const tqSpring = b => { let f = 0, n = 0; for (const k of ['pole', 'stick']) for (const sp in ((b && b.lots) || {})[k] || {}) { const W = MATERIALS.woods[sp], o = b.lots[k][sp]; if (W && o.n >= 1) { f = Math.max(f, W.flex); n++; } } return n ? f : .6; }; // they pick the springiest wood that lies at camp
const tqTip = p => { const M = TQ_MAT[p.mat] || {}; return M.wood ? 0 : p.mat === 'bone' ? (p.point || 0) * .8 : M.stone ? (p.edge || 0) * (p.knf ? .5 + .6 * p.knf.pt : 1) : 0; }; // how well a thing pierces as the tip of something
// a light straight stem with a sharp end flies from a string; anything heavier only falls over. 0 .. 100
function tqShot(p) { if (!p) return 0; const M = TQ_MAT[p.mat] || {}; if (M.wood) return p.mass <= .25 && p.len >= .35 && p.point > .3 ? Math.round(45 * p.point * (1 + .3 * (p.hardened || 0)) * (1 + .4 * tqFletch(p))) : 0;
  if (p.mat !== 'tool' || p.kind || !p.parts || p.mass > .3) return 0; const st = p.parts.find(q => q.mat === 'reed' || ((TQ_MAT[q.mat] || {}).wood && q.len >= .35)); if (!st || p.parts.length !== 2) return 0;
  const h = p.parts.find(q => q !== st), half = Math.max(...tqShape(st).map(q => q[0])), al = Math.abs(((h.dx || 0) - (st.dx || 0)) * Math.cos(st.a || 0) + ((h.dy || 0) - (st.dy || 0)) * Math.sin(st.a || 0)); return al < half * .6 ? 0 : Math.round(100 * clamp(.35 + tqTip(h), 0, 1) * (.5 + .5 * (p.bind || .3)) * (1 + .4 * tqFletch(p))); }
// feathers tied near the end that flies last keep an arrow straight: 0 none, or tied where they do nothing, .. 1 three of them
function tqStemOf(p) { return p.parts ? p.parts.find(q => q.mat === 'reed') || p.parts.filter(q => (TQ_MAT[q.mat] || {}).wood).sort((x, y) => (y.len || 0) - (x.len || 0))[0] : p.mat === 'reed' || (TQ_MAT[p.mat] || {}).wood ? p : null; }
function tqFletch(p) { const st = tqStemOf(p), F = st && st.fl; if (!F) return 0; let lead = 1; if (p.parts) { const h = p.parts.find(q => q !== st); if (!h) return 0; lead = ((h.dx || 0) - (st.dx || 0)) * Math.cos(st.a || 0) + ((h.dy || 0) - (st.dy || 0)) * Math.sin(st.a || 0) < 0 ? -1 : 1; }
  return F.s === -lead ? [0, .55, .85, 1][Math.min(3, F.n)] : 0; }
const tqNock = (p, q) => !!(p && q) && ((p.kind === 'bow' && tqShot(q) > 0) || (q.kind === 'bow' && tqShot(p) > 0)); // an arrow lies across the bow, not on top of it
const tqRefs = p => p.refs || (p.from ? [p.from] : [p.id]);
function tqHull(P) { const pts = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
  for (const p of pts) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  return lo.slice(0, -1).concat(up.slice(0, -1)); }
// strokes drawn by the hand: how long, how many turns (all the turning, either way), how many times it doubles back
const tqStrokeLen = pts => { let L = 0; for (let k = 1; k < pts.length; k++) L += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); return L; };
function tqTurns(pts) { let a = 0, prev = null; for (let k = 1; k < pts.length; k++) { const dx = pts[k][0] - pts[k - 1][0], dy = pts[k][1] - pts[k - 1][1]; if (Math.hypot(dx, dy) < 2) continue; const th = Math.atan2(dy, dx);
    if (prev != null) { let d = th - prev; while (d > Math.PI) d -= 6.283; while (d < -Math.PI) d += 6.283; if (Math.abs(d) < 2.6) a += Math.abs(d); } prev = th; } return a / 6.283; }
function tqReversals(pts, along) { const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]); let ax = Math.max(...xs) - Math.min(...xs) >= Math.max(...ys) - Math.min(...ys) ? 0 : 1; if (along != null) ax = along; // along the main sweep: each time the hand turns back is a new row
  const v = pts.map(q => q[ax]); let n = 0, dir = 0, ext = v[0]; for (const x of v) { if (dir >= 0 && x < ext - 8) { if (dir > 0) n++; dir = -1; ext = x; } else if (dir <= 0 && x > ext + 8) { if (dir < 0) n++; dir = 1; ext = x; } else if ((dir > 0 && x > ext) || (dir < 0 && x < ext)) ext = x; } return n; }
// how well the twisting was done, from the stroke itself: it should run the whole length of the strands,
// with turns close together and even (same spacing, same size). A sloppy scribble gives a loose, weak cord
function tqTwistQ(pts, ux, uy, iv, turns) { const along = pts.map(q => q[0] * ux + q[1] * uy), side = pts.map(q => -q[0] * uy + q[1] * ux);
  const a0 = Math.min(...iv.map(v => v[0])), a1 = Math.max(...iv.map(v => v[1])), L = Math.max(1, a1 - a0), cover = clamp((Math.min(a1, Math.max(...along)) - Math.max(a0, Math.min(...along))) / L, 0, 1);
  const mid = side.reduce((s, v) => s + v, 0) / side.length, pk = []; for (let k = 1; k < side.length - 1; k++) if ((side[k] > side[k - 1] && side[k] >= side[k + 1]) || (side[k] < side[k - 1] && side[k] <= side[k + 1])) pk.push(k); // the turning points of the loops
  const cv = xs => { if (xs.length < 3) return 1; const m = xs.reduce((s, v) => s + v, 0) / xs.length; if (m <= 0) return 1; return Math.sqrt(xs.reduce((s, v) => s + (v - m) ** 2, 0) / xs.length) / m; };
  const gaps = [], amps = []; for (let k = 2; k < pk.length; k++) gaps.push(Math.abs(along[pk[k]] - along[pk[k - 2]])); for (let k = 1; k < pk.length; k++) amps.push(Math.abs(side[pk[k]] - side[pk[k - 1]])); // loop to loop, and the height of each swing
  const even = clamp(1 - (cv(gaps.filter(g => g > 1)) + cv(amps.filter(v => v > 1))) / 1.1, 0, 1), dens = clamp(turns / (L / 18), .2, 1);
  return clamp(.25 + .75 * cover * (.4 + .6 * even) * dens, .1, 1); }
// let a thing fall until it rests on something (things that are held, with a motion drawn on them, stay where they are)
function tqTwirls(p) { return !!p && (p.mat === 'stick' || p.mat === 'pole' || p.mat === 'reed'); } // long thin things turn about their length (a drill), not like a windmill
const tqMoves = o => !!(o.mv || o.tn || o.pr || o.sc); // sc: scraped to and fro, { dx, dy } the whole swing, n how many strokes
function tqSettle(o, poly0, others) { if (o.ref === 'air' || tqMoves(o) || o.hold) return o; let y = o.y; const hit = yy => { const P = tqRot(poly0, o.a, o.x, yy); return others.some(B => tqSAT(P, B)); };
  for (let k = 0; k < 80 && hit(y); k++) y -= 2; for (let k = 0; k < 400 && !hit(y + 1); k++) y += 1; o.y = y; return o; }
function tqFresh(ref, ideal, dice, b) { const k = tqBase(ref), M0 = tqMadePiece(b, k); if (M0) return Object.assign(JSON.parse(JSON.stringify(M0)), { id: ref, refs: [ref], src: M0.src, was: tqLook(M0) });
  const m = k === 'air' ? 'air' : tqMatOf(k), j = ideal ? 1 : .9 + .2 * dice();
  return { id: ref, src: k, mat: m, mass: ({ cobble: .7, flint: .8, pyrite: .5, find: .2, stick: .4, pole: 1.5, root: .12, seed: .02, arm: 99, fungus: .1, grass: .05, bark: .1, birchbark: .12, air: 0, reed: .1, sinew: .05, feather: .004, hide: 1, clay: .8, resin: .08, bone: .3, charcoal: .15, fire: 99, water: 0 }[m] || .2) * (m === 'fire' || m === 'arm' ? 1 : j), len: m === 'pole' ? 1.5 : m === 'stick' ? .9 : m === 'reed' ? .83 : .1, ...(m === 'pole' || m === 'stick' ? { flex: tqSpring(b) } : {}), edge: 0, point: 0, notch: 0, scars: [], smash: 0, shape: 'whole' }; }
const TQ_FRIC = (a, b) => { const w = m => TQ_MAT[m] && TQ_MAT[m].wood || m === 'bark', s = m => (TQ_MAT[m] && TQ_MAT[m].stone) || m === 'slab'; return w(a) && w(b) ? 1 : (w(a) || w(b)) && (s(a) || s(b)) ? .45 : s(a) && s(b) ? .3 : .2; };
// thin dry things that take a flame over from a glow lying beside them
const tqThin = m => m === 'grass' || m === 'bark' || m === 'birchbark';
const tqNear = (D, P) => [[0, 6], [0, -6], [6, 0], [-6, 0]].some(([ox, oy]) => tqSAT(tqRot(D.shape, D.a, D.x + ox, D.y + oy), P)); // it touches P, or nearly
// soft dry things (fungus, grass, bark) fall apart when ground, pressed or struck
const tqSoft = q => !!q && (q.mat === 'fungus' || q.mat === 'grass' || q.mat === 'bark') && !q.ember && !q.flame;
function tqCrumble(r, q, f, cp) { if (!q.powder) { q.powder = 1; if (q.mat === 'fungus') q.shape = 'powder'; } r.res = r.res || 'powder'; r.ev.push({ f, k: 'dust', x: cp ? cp[0] : null, y: cp ? cp[1] : null, on: q.id }); }
function tqSim(b, t, ctx) { if (b && (!b.tipRule || !b.endRule || !b.axeRule2 || !b.waterRule || !b.fibreRule || !b.matRule)) tqInit(b); if (b && !b.hotFire && b.kilns && b.kilns.length && kilnBest(b) >= 600) b.hotFire = 1;
  const ideal = !!ctx.ideal, dice = ideal ? () => .5 : ctx.dice, sk = ideal ? 1 : ctx.skill, place = ctx.place || t.place, inPlay = {}, born = {}, uses = {}, log = [];
  const get = ref => { if (ref === 'air') return { id: 'air', src: 'air', mat: 'air', mass: 0, shape: 'whole' }; if (ref.startsWith('o:')) { const p = born[ref]; return p && !p.gone ? p : null; }
    if (inPlay[ref]) return inPlay[ref].gone ? null : inPlay[ref]; const k = tqBase(ref); uses[k] = (uses[k] || 0) + 1; return (inPlay[ref] = tqFresh(ref, ideal, dice, b)); };
  const wetF = ctx.wet ? .45 : 1, steady = ideal ? 1 : .6 + .6 * sk, holes = tqHoles0(place), mounds = [], spent = [], oldWater = t.oldWater && (!t.councilV || tqAccepted(t)), ceramic = !b || !!b.hotFire || oldWater; let beats = 0;
  t.steps.forEach((st, i) => {
    const r = { i, ev: [], frames: [], end: [], born: [], sg: [], holes0: holes.slice(), mounds0: mounds.slice() }; log.push(r);
    // what a person would notice while doing it: a sign of something new (signs.js says what each one teaches)
    const sign = k => { if (!r.sg.includes(k)) r.sg.push(k); }, TM = [1, 4, 12][(st.dur || 1) - 1];
    // a knock that rings: once is a knock, again and again it is a beat. Going on for a while repeats it
    const beat = (f, cp) => { beats += TM; const n = Math.min(4, TM); for (let k = 0; k < n; k++) r.ev.push({ f: f + k * 9, k: 'beat', x: cp[0], y: cp[1] }); if (beats >= 2) { r.res = 'rhythm'; sign('rhythm'); } else r.res = r.res || 'knock'; };
    const snapP = () => { const m = {}; for (const o of st.objs) { const p = get(o.ref); if (p) m[o.ref] = Object.assign({}, p, { scars: (p.scars || []).slice() }); } return m; };
    for (const k in Object.assign({}, inPlay, born)) { const p = inPlay[k] || born[k]; if (!p) continue; if (p.heat && !p.ember) p.heat *= .6; if (p.hot) p.hot *= .7; if (p.boil) p.boil = 0; } // stones hold their heat for a while; the ember and the water calm down
    { const fires = st.objs.filter(o => tqBase(o.ref) === 'fire'); if (fires.length) for (const o of st.objs) { const p = o.mv && !o.pr && get(o.ref); if (tqStoneM(p) && fires.some(F => [0, p.mat === 'cobble' ? 24 : 0].some(d => tqInFire(tqRot(tqShape(p), o.a || 0, o.x, o.y + d), tqRot(tqShape({ mat: 'fire' }), F.a || 0, F.x, F.y))))) p.hot = Math.max(p.hot || 0, 3 * TM); } } // a stone that is taken out of the fire has lain in it before
    { const bowls = []; for (const o of st.objs) { const p = get(o.ref); if (!p) continue; delete p.fit; const w = !tqMoves(o) && tqBowl(p, o.x, o.y, o.a); if (w) bowls.push(w); } for (const o of bowls.length ? st.objs : []) { const p = get(o.ref), w = p && tqInBowl(o, p, bowls); if (w) p.fit = tqFit(w, p); } } // what stands in a pot
    r.pre = snapP();
    const statics = tqStatics(place, holes), bodies = [];
    for (const o of st.objs) { const p = get(o.ref); if (!p) continue; let mv = o.mv, pr = o.pr, tn = o.tn, sc = o.sc; if (p.mat === 'fire' || p.mat === 'water' || p.mat === 'arm') mv = pr = tn = sc = null; if (sc && !pr) pr = { dx: 0, dy: 42 }; /* a scraping hand also leans on it */ // a fire and a puddle stay where they are, and whoever is hurt holds still
      if (!ideal) { const wob = (1 - sk) * (tqRock(place) ? .55 : 1), rot = (v, a, s) => v && { dx: (v.dx * Math.cos(a) - v.dy * Math.sin(a)) * s, dy: (v.dx * Math.sin(a) + v.dy * Math.cos(a)) * s };
        mv = rot(mv, (dice() - .5) * .5 * wob, 1 + (dice() - .5) * .45 * wob); pr = rot(pr, (dice() - .5) * .4 * wob, 1 + (dice() - .5) * .4 * wob); if (tn) tn = tn * (1 + (dice() - .5) * .4 * wob); if (sc) sc = Object.assign(rot(sc, (dice() - .5) * .3 * wob, 1 + (dice() - .5) * .3 * wob), { n: sc.n }); }
      bodies.push({ o, p, raw: !ideal && mv && !pr ? o.mv : null, x: o.x, y: o.y, a: o.a || 0, mv, pr, tn, sc, shape: tqShape(p), held: !!(mv || pr || tn), air: p.mat === 'air', zone: p.mat === 'water', fixed: p.mat === 'fire' || p.mat === 'arm', slide: {}, heat: {}, hit: false }); }
    const polyOf = B => tqRot(B.shape, B.a, B.x, B.y), solid = bodies.filter(B => !B.air && !B.zone);
    const pools = () => { const Z = bodies.filter(B => B.zone && !B.gone), bowls = solid.filter(C => !C.gone).map(C => { const w = tqBowl(C.p, C.x, C.y, C.a); if (w) w.B = C; return w; }).filter(Boolean); for (const B of Z) if (B.pot) { const w = bowls.find(w => w.B === B.pot); if (w) B.x = w.x; }
      const xs = Z.map(B => [B.x, B.p.left]), H = Z.map(B => tqPool(B.x, holes, place, xs, solid.filter(C => !C.gone && !C.in && C.p.mat !== 'fire').map(polyOf), bowls)); Z.forEach((B, k) => { const W = B.pool = H[k]; if (W.pot) B.pot = W.pot.B; B.x = W.x; B.y = W.y; B.a = 0; B.shape = W.P.map(q => [q[0] - W.x, q[1] - W.y]); }); return Z; };
    // what stands in a pot goes where the pot goes
    for (const C of solid) { if (!C.p.fit) continue; const V = solid.find(V => { const w = V !== C && tqBowl(V.p, V.x, V.y, V.a); return w && tqInBowl(C.o, C.p, [w]); }); if (V) { C.in = V; C.rel = [C.x - V.x, C.y - V.y]; } }
    const along = () => { for (const C of bodies) { if (C.in) { C.x = C.in.x + C.rel[0]; C.y = C.in.y + C.rel[1]; } else if (C.zone && C.pot && !C.gone) { C.x = C.pot.x; } } };
    // a hot stone carried to the water is lifted over and dropped in, whatever lies between; what a hand holds just over the water it lets go
    for (const W of pools()) for (const B of solid) { if (B.fixed || B.fall || B.in || B === W.pot || B.pr || B.tn || B.sc) continue; const Q = W.pool, hot = tqStoneM(B.p) && B.p.hot > 1.5, xs = polyOf(B).map(q => q[0] - B.x), r0 = Math.max(...xs), l0 = Math.min(...xs), inX = x => r0 - l0 < Q.x1 - Q.x0 ? clamp(x, Q.x0 - l0, Q.x1 - r0) : (Q.x0 + Q.x1) / 2;
      if (Q.pot) { if (!tqGoesIn(B.p)) continue; const x = B.o.x + (B.o.mv ? B.o.mv.dx : 0), y = B.o.y + (B.o.mv ? B.o.mv.dy : 0); if (x > Q.x0 - 10 && x < Q.x1 + 10 && y > Q.pot.rim - 50 && y < Q.bot + 10) { B.held = true; B.fall = { v: 1.5, W, arc: B.o.mv ? [B.x, B.y, Q.x, Math.min(B.y, Q.pot.rim - 26)] : null, pot: W.pot }; B.mv = null; } continue; }
      if (hot && B.o.mv) { const x = B.o.x + B.o.mv.dx, y = B.o.y + B.o.mv.dy; if (x > Q.x0 - 14 && x < Q.x1 + 14 && y > Q.top - 40) { B.mv = null; B.held = true; B.fall = { v: 1.5, W, arc: [B.x, B.y, inX(x), Math.min(B.y, Q.top - 24) - 6] }; } }
      else if (B.o.hold && !B.mv && !(TQ_MAT[B.p.mat] || {}).wood && B.x > Q.x0 && B.x < Q.x1) { const low = Math.max(...polyOf(B).map(q => q[1])); if (hot || low > Q.top - 30) { B.fall = { v: 1.5, W, arc: null }; if (Q.hole) B.x = inX(B.x); } } }
    const fallStep = (B, f) => { const F = B.fall, A = F.arc; if (A && f <= 20) { const q = f / 20, e = q * q * (3 - 2 * q); B.x = A[0] + (A[2] - A[0]) * e; B.y = A[1] + (A[3] - A[1]) * e - Math.sin(q * Math.PI) * 26; return; }
      F.v += .5; if (F.pot) { const w = tqBowl(F.pot.p, F.pot.x, F.pot.y, F.pot.a); if (!w) { B.stop = true; return; } if (!B.p.fit) B.p.fit = tqFit(w, B.p); const to = tqFoot(w, B.p, B.a); B.shape = tqShape(B.p); B.y = Math.min(to, B.y + F.v); if (!B.wetAt && B.y + 4 > F.W.pool.top) { B.wetAt = f; r.ev.push({ f, k: 'splash', x: B.x, y: F.W.pool.top, s: .3 }); } if (B.y >= to) { B.stop = true; B.in = F.pot; B.rel = [B.x - F.pot.x, B.y - F.pot.y]; } return; }
      const low = () => Math.max(...polyOf(B).map(q => q[1])); for (let k = 0; k < Math.ceil(F.v); k++) { if (touching(B, tqRot(B.shape, B.a, B.x, B.y + 1))) { B.stop = true; break; } B.y += 1; if (!B.wetAt && low() > F.W.pool.top + 2) { B.wetAt = f; F.v = Math.min(F.v, 3); r.ev.push({ f, k: 'splash', x: B.x, y: F.W.pool.top, s: clamp(B.p.mass * 1.4, .25, 1) }); } } };
    const others = B => statics.map(s => ({ id: s.id, mat: s.mat, P: s.poly, fixed: 1 })).concat(solid.filter(C => C !== B && !C.in && !tqPass(B.p, C.p)).map(C => ({ id: C.p.id, mat: C.p.mat, P: polyOf(C), B: C })));
    const touching = (B, P) => { let res = null; for (const O of others(B)) { const c = tqSAT(P, O.P); if (c && (!res || c.d > res.c.d)) res = { O, c }; } return res; };
    // an arrow lying across a bow, pulled back and let go: the bent wood throws it the other way
    for (const B of solid) if (B.mv && !B.pr && tqShot(B.p)) { const C = solid.find(C => C.p.kind === 'bow' && tqSAT(polyOf(B), polyOf(C))); if (!C) continue; const L = Math.hypot(B.mv.dx, B.mv.dy) || 1, ux = -B.mv.dx / L, uy = -B.mv.dy / L; if (ux * -Math.sin(C.a) + uy * Math.cos(C.a) < .5) continue;
      const d = Math.min(36, L * .5); B.fly = { ux, uy, d, v: (3 + 26 * C.p.q) * d / 36 * steady, vy: 0, C }; r.ev.push({ f: 0, k: 'pull', on: C.p.id, d }); }
    const shootStep = (B, f) => { const F = B.fly; if (f > 17 && !tqFletch(B.p)) B.a += Math.cos((f - 17) * .8) * .07; /* without feathers it swims through the air */ if (f <= 16) { B.x -= F.ux * F.d / 16; B.y -= F.uy * F.d / 16; return; } if (f === 17) { r.res = 'shoot'; r.ev.push({ f, k: 'twang', x: F.C.x, y: F.C.y }); } F.vy += .25;
      const n = Math.max(1, Math.ceil(F.v / 4)); for (let k = 0; k < n; k++) { const nx = B.x + F.ux * F.v / n, ny = B.y + (F.uy * F.v + F.vy) / n, P = tqRot(B.shape, B.a, nx, ny), O = others(B).find(O => tqSAT(P, O.P)); if (O) { B.stop = true; r.ev.push({ f, k: 'hit', x: clamp(nx + F.ux * 50, 6, TQ_PW - 6), y: ny }); return; } B.x = nx; B.y = ny; } };
    // a blow that would go past what it was drawn to hit only cuts the air: the hand sees it and strikes again, a little steadier each time
    for (const B of solid) if (B.raw && B.mv && !B.fly && !B.fall) { const O = others(B), meets = v => { for (let k = 1; k <= TQ_N; k++) { const P = tqRot(B.shape, B.a, B.x + v.dx * k / TQ_N, B.y + v.dy * k / TQ_N), T = O.find(q => tqSAT(P, q.P)); if (T) return T.id; } return null; }, to = meets(B.raw);
      for (let n = 1; to && n < 4 && meets(B.mv) !== to; n++) { const w = (1 - sk) * (tqRock(place) ? .55 : 1) / (n + 1), a = (dice() - .5) * .5 * w, z = 1 + (dice() - .5) * .45 * w; B.mv = { dx: (B.raw.dx * Math.cos(a) - B.raw.dy * Math.sin(a)) * z, dy: (B.raw.dx * Math.sin(a) + B.raw.dy * Math.cos(a)) * z }; } }
    // presses first bring the thing against whatever lies in that direction
    for (const B of solid) if (B.pr) { B.tip = tqOnPoint(B.p, B.a, B.pr); B.drill = tqDrills(B.p, B.a, B.pr); const L = Math.hypot(B.pr.dx, B.pr.dy) || 1, ux = B.pr.dx / L, uy = B.pr.dy / L; for (let k = 0; k < 220; k++) { const P = tqRot(B.shape, B.a, B.x + ux, B.y + uy); if (touching(B, P)) break; B.x += ux; B.y += uy; } B.P = Math.min(3, L / 30); }
    // an edge pushed into the end of a stick follows the grain and splits it; a stone pushed there sits down in the split
    const isWood = tqGrain;
    const cleave = (W, s, amt, f, cp) => { const w = W.p; if (w.splitS && w.splitS !== s) w.split = 0; w.splitS = s; w.split = +clamp((w.split || 0) + amt, 0, 1).toFixed(3); r.res = 'cleft'; r.ev.push({ f, k: 'cleft', on: w.id }, { f, k: 'shave', x: cp[0], y: cp[1] }); };
    const seat = (S, W, f) => { [S.x, S.y] = tqSeat(W.p, W.x, W.y, W.a, S.p); S.a = tqLight(S.p) ? tqAhead(S.p, W.a, W.p.splitS || 1) : tqLodge(S.p, S.a, W.a, W.p.splitS || 1); S.stop = true; r.res = 'set'; r.ev.push({ f, k: 'made', x: S.x, y: S.y }); };
    const oldEnd = t.oldEnd && (!t.councilV || tqAccepted(t));
    for (const B of solid) if (B.pr && B.o.pr && !isWood(B.p) && !oldEnd) { const d = [B.pr.dx, B.pr.dy], L = Math.hypot(...d) || 1, P = tqRot(B.shape, B.a, B.x + d[0] / L * 1.5, B.y + d[1] / L * 1.5), T = touching(B, P), W = T && T.O.B; if (!W || !isWood(W.p)) continue;
      const cp = tqContactPt(P, T.O.P), s = tqEndHit(W.p, W.x, W.y, W.a, cp, d), e = tqWedge(B.p); if (!s) continue;
      if (W.p.splitS === s && tqSits(B.p, W.p)) { if (tqLight(B.p) && e && W.p.split < .6) cleave(W, s, (.25 + .75 * e) * B.P * .5 * steady, TQ_N / 2, cp); seat(B, W, 1); continue; } // a flake opens the split further as it goes in
      if (e) { const amt = (.25 + .75 * e) * B.P * Math.min(1.5, .6 + (B.mv ? Math.hypot(B.mv.dx, B.mv.dy) : 0) / 80) * [1, 1.6, 2.4][(st.dur || 1) - 1] * .9 * steady; B.wedge = [-s * Math.cos(W.a) * amt * 24 / TQ_N, -s * Math.sin(W.a) * amt * 24 / TQ_N]; cleave(W, s, amt, TQ_N / 2, cp); } }
    const snap = () => along() || r.frames.push(bodies.map(B => [B.x, B.y, B.a]));
    snap();
    for (let f = 1; f <= TQ_N; f++) {
      for (const B of solid) { if (B.stop || B.fixed || B.in) continue; if (B.fly) { shootStep(B, f); continue; } if (B.fall) { fallStep(B, f); continue; } if (B.wedge) { B.x += B.wedge[0]; B.y += B.wedge[1]; continue; }
        if (B.pr) { // held down: turning and moving slide against whatever it is pressed on
          const L = Math.hypot(B.pr.dx, B.pr.dy) || 1, ux = B.pr.dx / L, uy = B.pr.dy / L, da = B.tn ? B.tn * 6.283 / TQ_N : 0, sw = B.sc ? tqSwing(f / TQ_N * B.sc.n) - tqSwing((f - 1) / TQ_N * B.sc.n) : 0, dx = (B.mv ? B.mv.dx / TQ_N : 0) + (sw && B.sc.dx * sw), dy = (B.mv ? B.mv.dy / TQ_N : 0) + (sw && B.sc.dy * sw);
          if (!B.drill) B.a += da; B.x += dx; B.y += dy; // a stick turned between the palms spins on its own length: it stays upright
          for (let k = 0; k < 40 && touching(B, polyOf(B)); k++) { B.x -= ux; B.y -= uy; }
          for (let k = 0; k < 8; k++) { const P = tqRot(B.shape, B.a, B.x + ux, B.y + uy); if (touching(B, P)) break; B.x += ux; B.y += uy; }
          const P1 = tqRot(B.shape, B.a, B.x + ux * 1.5, B.y + uy * 1.5), T = touching(B, P1);
          if (T) { const cp = tqContactPt(P1, T.O.P), wood = B.p.mat === 'stick' || B.p.mat === 'pole', rr = wood && B.tn ? 3.5 : Math.max(2, Math.hypot(cp[0] - B.x, cp[1] - B.y));
            B.slide[T.O.id] = (B.slide[T.O.id] || 0) + Math.hypot(dx, dy) + Math.abs(da) * rr * 6; B.cp = cp; B.on = T.O; }
          continue; }
        if (B.tn) { const da = B.tn * 6.283 / TQ_N, P = tqRot(B.shape, B.a + da, B.x, B.y), T = touching(B, P);
          if (T && !B.pr && !tqTwirls(B.p)) { /* blocked */ } else { if (!tqTwirls(B.p)) B.a += da; if (T) { const cp = tqContactPt(P, T.O.P), rr = Math.max(2, Math.hypot(cp[0] - B.x, cp[1] - B.y) * (B.p.mat === 'stick' || B.p.mat === 'pole' ? .06 : 1)); B.slide[T.O.id] = (B.slide[T.O.id] || 0) + Math.abs(da) * rr * 6; B.cp = cp; B.on = T.O; } } }
        if (B.mv) { const dx = B.mv.dx / TQ_N, dy = B.mv.dy / TQ_N, P = tqRot(B.shape, B.a, B.x + dx, B.y + dy), T = touching(B, P);
          if (!T) { B.x += dx; B.y += dy; if (B.pr) { const L = Math.hypot(B.pr.dx, B.pr.dy) || 1; for (let k = 0; k < 4; k++) { const P2 = tqRot(B.shape, B.a, B.x + B.pr.dx / L, B.y + B.pr.dy / L); if (touching(B, P2)) break; B.x += B.pr.dx / L; B.y += B.pr.dy / L; } } }
          else if (B.pr) { const n = T.c.n, d = dx * n[0] + dy * n[1], tx = dx - d * n[0], ty = dy - d * n[1], P2 = tqRot(B.shape, B.a, B.x + tx, B.y + ty);
            if (!touching(B, P2) || tqSAT(P2, T.O.P) && tqSAT(P2, T.O.P).d < T.c.d + .5) { B.x += tx; B.y += ty; B.slide[T.O.id] = (B.slide[T.O.id] || 0) + Math.hypot(tx, ty); B.cp = tqContactPt(P2, T.O.P); B.on = T.O; } }
          else if (!B.hit) { B.hit = true; B.stop = true; const v = Math.hypot(B.mv.dx, B.mv.dy) / 16, n = T.c.n, cosA = Math.abs((B.mv.dx * n[0] + B.mv.dy * n[1]) / (Math.hypot(B.mv.dx, B.mv.dy) || 1));
            impact(B, T.O, tqContactPt(P, T.O.P), v * (.35 + .65 * cosA), cosA, f, [B.mv.dx / (Math.hypot(B.mv.dx, B.mv.dy) || 1), B.mv.dy / (Math.hypot(B.mv.dx, B.mv.dy) || 1)]); } } }
      snap(); }
    function impact(B, O, cp, v, cosA, f, dir) {
      const A = B.p, T = O.B ? O.B.p : { mat: O.mat, mass: 1e3, fixed: 1 }, MA = TQ_MAT[A.mat] || {}, MT = TQ_MAT[T.mat] || (O.mat === 'slab' ? TQ_MAT.cobble : {}), E = .5 * Math.min(A.mass, 1.5) * v * v * (O.mat === 'soil' ? .5 : 1);
      r.ev.push({ f, k: 'hit', x: cp[0], y: cp[1], v });
      // stone on the yellow stone: sparks fly on along the blow and fall
      if ((MA.spark && (MT.stone || O.mat === 'slab')) || (MT.spark && MA.stone)) { const other = MA.spark ? T : A, S = (other.mat === 'flint' ? 1 : .35) * clamp(v / 4, .2, 1);
        if (A.src && A.src.startsWith('f:')) r.reveal = A.src.slice(2); if (T.src && T.src.startsWith('f:')) r.reveal = T.src.slice(2);
        const land = []; let hitN = 0; for (const e of r.ev) if (e.k === 'spark') hitN++; for (let k = 0; k < 14; k++) { let x = cp[0], y = cp[1], vx = dir[0] * 3 + (hash2(k, i, 31) - .5) * 5, vy = dir[1] * 2 - 2 - hash2(k, i, 37) * 2; const path = [[x, y]];
          for (let s = 0; s < 40; s++) { x += vx; y += vy; vy += .35; path.push([x, y]); const on = solid.find(C => C.p !== A && C.p !== T && tqInside([x, y], polyOf(C))); if (on || y >= TQ_GY || (place === 'stone' && y >= TQ_SLAB.y && x > TQ_SLAB.x0 && x < TQ_SLAB.x1)) { land.push({ C: on || null, f: f + Math.ceil(path.length / 1.6) }); break; } }
          r.ev.push({ f, k: 'spark', path, s: S }); }
        // each spark that lands on tinder warms it a little; enough of them and it smoulders. It is the spark that does it, when it lands
        land.sort((x, y) => x.f - y.f); for (const L0 of land) { const C = L0.C; if (!C || !C.p.mat || !TQ_MAT[C.p.mat] || !TQ_MAT[C.p.mat].tinder || C.p.flame) continue;
          const q = TQ_MAT[C.p.mat].tinder * (C.p.mat === 'fungus' ? (C.p.powder ? 2 : 1.1) : C.p.powder ? .8 : .5), was = C.p.heat || 0; // crumbled fungus and shredded grass take sparks far better
          C.p.heat = Math.min(3, was + S * q * .2 * steady * wetF * (1 - .9 * (C.p.wet || 0)) * (.6 + .8 * dice())); r.ev.push({ f: L0.f, k: 'heat', on: C.p.id, h: C.p.heat });
          if (was < 1 && C.p.heat >= 1) { C.p.ember = 1; r.ev.push({ f: L0.f, k: 'ember', on: C.p.id }); } }
        r.res = r.res || (S > .5 ? 'sparks' : 'fewSparks'); return; }
      if (!O.B) { if (MA.stone && E > 8) { const z = { lp: tqRot([[cp[0] - B.x, cp[1] - B.y]], -B.a, 0, 0)[0] }; brk(A, B, z, E * (O.mat === 'slab' ? 1 : .6), .5, f, cp, [-dir[0], -dir[1]], 1); } else r.res = r.res || 'tock'; return; }
      { const n = [1, 4, 8][(st.dur || 1) - 1], bite = (e, k) => (.25 + .75 * e) * k * n * (.7 + .3 * steady), back = [-dir[0], -dir[1]]; // blows on the end of a stick, along its grain
        for (const [S, W, d] of [[B, O.B, dir], [O.B, B, back]]) { if (!isWood(W.p) || isWood(S.p)) continue; const s = tqEndHit(W.p, W.x, W.y, W.a, cp, d), e = tqWedge(S.p); if (!s) continue;
          if (W.p.splitS === s && tqSits(S.p, W.p)) { if (tqLight(S.p) && e && W.p.split < .6) cleave(W, s, bite(e, .16 + .07 * E), f, cp); seat(S, W, f); return; } if (e) { cleave(W, s, bite(e, .16 + .07 * E), f, cp); return; } }
        // a stone or a club that strikes an edge set on the end of a stick drives it in
        const e = tqWedge(T); if (e && T.mat !== 'tool' && T.mass < .3 && (MA.stone || MA.wood) && E > .3) for (const W of solid) { if (W === B || W === O.B || !isWood(W.p)) continue; const P = tqRot(O.B.shape, O.B.a, O.B.x + dir[0] * 7, O.B.y + dir[1] * 7), Q = polyOf(W); if (!tqSAT(P, Q)) continue;
          const at = tqContactPt(P, Q), s = tqEndHit(W.p, W.x, W.y, W.a, at, dir); if (!s) continue; const amt = bite(e, .38 + .06 * E); cleave(W, s, amt, f, at); O.B.x -= s * Math.cos(W.a) * Math.min(1, amt) * 18; O.B.y -= s * Math.sin(W.a) * Math.min(1, amt) * 18; return; } }
      if (MA.stone && E > .8 && tqBeat(r, T, f, cp)) return;
      if (tqSoft(T) && MA.stone && E > .8) { tqCrumble(r, T, f, cp); return; }
      if (T.mat === 'root' || T.mat === 'seed') { if (E > 1.5) { T.smash = Math.min(3, (T.smash || 0) + (E > 12 ? 2 : 1)); T.shape = 'smashed'; r.res = 'smash'; r.ev.push({ f, k: 'smash', x: cp[0], y: cp[1] }); } return; }
      if ((T.kind === 'drum' || T.mat === 'basket' || T.mat === 'bone' && E < 3) && (MA.wood || A.mat === 'bone')) { beat(f, cp); return; }
      if (MT.wood) { const lp = tqRot([[cp[0] - O.B.x, cp[1] - O.B.y]], -O.B.a, 0, 0)[0], half = Math.min(220, T.len * 145) / 2, need = T.mat === 'pole' ? 30 : 8;
        if (Math.abs(lp[0]) < half * .7 && E > need) { const fr = (lp[0] + half) / (2 * half), h = Object.assign({}, T, { id: 'o:' + i, refs: tqRefs(T), len: T.len * (1 - fr), mass: T.mass * (1 - fr), shape: 'snapped', point: 0 }); if (T.split) { if (T.splitS > 0) T.split = T.splitS = 0; else h.split = h.splitS = 0; } T.len *= fr; T.mass *= fr; T.shape = 'snapped';
          born[h.id] = h; r.born.push({ p: h, x: cp[0] + 40, y: cp[1], a: O.B.a }); O.B.x -= (1 - fr) * half; r.res = 'snap'; r.ev.push({ f, k: 'snap', x: cp[0], y: cp[1] }); } else if (MA.wood || A.mat === 'bone') beat(f, cp); else r.res = r.res || 'bounce'; return; }
      if (!MT.stone) { r.res = r.res || 'squash'; return; }
      if (T.src && T.src.startsWith('f:')) { r.reveal = T.src.slice(2); r.res = 'crumble'; r.ev.push({ f, k: 'grit', x: cp[0], y: cp[1] }); return; }
      if (!MA.stone || (MA.hard || 0) < MT.hard - 2.5) { r.res = r.res || 'bounce'; return; }
      const lp = tqRot([[cp[0] - O.B.x, cp[1] - O.B.y]], -O.B.a, 0, 0)[0]; const E1 = E * clamp(MA.hard / MT.hard, .2, 1.15), N = [1, 4, 8][(st.dur || 1) - 1], z0 = { lp }; brk(T, O.B, z0, E1, cosA, f, cp, dir, 0);
      // going on for a while: the hand turns the stone a little after every blow and strikes the next spot of its rim, until it would break or one goes wrong
      const sound = () => T.shape === 'core' || T.shape === 'whole'; if (N > 1 && T.mat !== 'bone' && sound()) { const wob = ideal ? 0 : (1 - sk) * (tqRock(place) ? .55 : 1), A8 = r.again = { on: T.id, by: A.id, f, n: 1, gap: 4, dir }; let good = r.res === 'flake', out = 0;
        for (let k = 1; k < N; k++) { if (z0.ev < .55 && E1 > 3 + 40 * T.mass * MT.tough) break; if (r.res === 'bruise' || r.res === 'tock') out += .12; /* a dull knock: the next blow goes nearer to the rim */ const th = k * 6.283 / N, u = lp[0], v = lp[1] / .65, fk = f + k * A8.gap; r.res = null;
          brk(T, O.B, { lp: [u * Math.cos(th) - v * Math.sin(th), (u * Math.sin(th) + v * Math.cos(th)) * .65], dv: out + (dice() - .5) * .4 * wob, k }, E1 * (1 + (dice() - .5) * .6 * wob), cosA, fk, cp, dir, 0); A8.n = k + 1; if (r.res === 'flake') good = true; if (!sound()) break; }
        if (sound() && good) r.res = 'flake'; r.ev.push({ f: f + (A8.n - 1) * A8.gap + 1, k: 'worked', on: T.id }); }
    }
    function brk(T, TB, z, Ee, cosA, f, cp, dir, self) {
      if (T.mat === 'bone') { // bone does not flake: a good blow splits off a long splinter
        if (Ee < 3 || T.shape === 'splinter' || T.mass < .12) { r.res = r.res || (Ee < 3 ? 'tock' : 'grit'); return; }
        const id = 'o:' + i + (r.born.length ? '.' + r.born.length : ''), sp = { id, src: T.src, refs: tqRefs(T), mat: 'bone', mass: .04, len: .1, edge: 0, point: .15, scars: [], shape: 'splinter' }; T.mass -= .06; T.shape = 'broken';
        born[id] = sp; r.born.push({ p: sp, x: TB.x + 30, y: cp[1] - 14, a: 0 }); r.res = 'splinter'; r.ev.push({ f, k: 'split', x: cp[0], y: cp[1], mat: 'bone' }); return; }
      const MT = TQ_MAT[T.mat]; // where the blow lands: a blow whose line runs through the middle of the stone splits it, one that lands off towards a rim knocks off a flake
      const dl = Math.hypot(dir[0], dir[1]) || 1, ux = dir[0] / dl, uy = dir[1] / dl, cross = (px, py) => Math.abs((px - TB.x) * uy - (py - TB.y) * ux), W = Math.max(...tqRot(TB.shape, TB.a, TB.x, TB.y).map(q => cross(q[0], q[1]))) || 1;
      const ev = z.ev = clamp((cross(cp[0], cp[1]) / W + (z.dv || 0) - .2) / .55, 0, 1);
      const flakeNeed = (.6 + 12 * (1 - ev) ** 2) * MT.tough * 2 * (.6 + .4 * cosA), splitNeed = 3 + 40 * T.mass * MT.tough;
      if (ev > .3 && Ee > flakeNeed && !(ev < .55 && Ee > splitNeed)) {
        const thin = clamp(1.3 - .15 * Math.log2(Math.max(1, Ee / flakeNeed)), .3, 1) * (.75 + .25 * cosA); T.scars = (T.scars || []).concat([z.lp]); T.shape = T.shape === 'whole' ? 'core' : T.shape;
        T.edge = Math.max(T.edge, Math.min(T.mat === 'flint' ? .75 : .5, MT.knap * (.3 + .06 * T.scars.length))); if (T.scars.length >= 5) T.edge = Math.max(T.edge, .3 + .3 * MT.knap); // worked all round, also a river stone bites, if not as well as flint
        if (MT.knap < .5 && dice() < .35) { r.res = 'grit'; T.mass *= .96; r.ev.push({ f, k: 'grit', x: cp[0], y: cp[1] }); return; }
        const kn = Math.min(1, MT.knap * (1 + .3 * (T.treat || 0))), id = 'o:' + i + (r.born.length ? '.' + r.born.length : ''), fl = { id, src: T.src, refs: tqRefs(T), mat: T.mat, mass: T.mass * (.04 + .08 * (1 - thin)), len: .06, edge: kn * (.45 + .55 * thin), point: 0, scars: [], shape: 'flake', thin };
        T.mass -= fl.mass; born[id] = fl; const fe = { f, k: 'flake', x: cp[0], y: cp[1], dx: dir[0], dy: dir[1], mat: T.mat }; r.born.push({ p: fl, x: cp[0] + dir[0] * 30 + (z.k || 0) % 4 * 16, y: cp[1] - 10, a: 0, ef: fe }); r.res = 'flake'; r.ev.push(fe); return; }
      if (Ee > splitNeed) { const id = 'o:' + i + (r.born.length ? '.' + r.born.length : ''), half = Object.assign({}, T, { id, refs: tqRefs(T), mass: T.mass / 2, shape: 'half', edge: MT.knap * .35, scars: [] }); T.mass /= 2; T.shape = 'half'; T.edge = Math.max(T.edge, MT.knap * .35);
        if (T.mat === 'flint' && Ee > 2.5 * splitNeed) { half.shape = T.shape = 'chunk'; half.edge = T.edge = .5; r.res = 'shatter'; } else r.res = 'split';
        born[id] = half; r.born.push({ p: half, x: TB.x + 26, y: TB.y, a: TB.a + Math.PI }); TB.x -= 6; r.ev.push({ f, k: 'split', x: cp[0], y: cp[1], mat: T.mat }); return; }
      r.res = r.res || (Ee > splitNeed * .4 ? 'bruise' : 'tock'); if (Ee > splitNeed * .4) r.ev.push({ f, k: 'bruise', x: cp[0], y: cp[1] });
    }
    // rubbing, drilling and grinding: what slides under pressure wears, shapes, and heats
    for (const B of solid) { if (!B.pr) continue; for (const id in B.slide) { const S = B.slide[id], O = others(B).find(x => x.id === id); if (!O || S < 4) continue;
      const T = O.B ? O.B.p : { mat: O.mat }, A = B.p, MA = TQ_MAT[A.mat] || {}, MT = TQ_MAT[T.mat] || {}, cp = B.cp || [B.x, B.y], P = B.P || 1;
      if (A.edge > .15 && (MT.wood || T.mat === 'bark') && O.B) { const lp = tqRot([[cp[0] - O.B.x, cp[1] - O.B.y]], -O.B.a, 0, 0)[0], half = Math.min(220, T.len * 145) / 2, amt = A.edge * (.2 + .3 * sk) * Math.min(2, S / 60) * Math.min(1.5, P);
        if (Math.abs(lp[0]) > half * .7) { T.point = clamp((T.point || 0) + amt, 0, 1); T.shape = 'pointed'; if (lp[0] < 0) T.flip = 1; r.res = 'point'; } else { T.notch = clamp((T.notch || 0) + amt, 0, 1); T.notchAt = lp[0] / half; r.res = 'notch'; } r.ev.push({ f: TQ_N / 2, k: 'shave', x: cp[0], y: cp[1] }); continue; }
      if (T.mat === 'bone' && (T.shape === 'whole' || T.shape === 'splinter') && O.B && (B.tn || B.sc) && sgKeen(A) > .15) { // a keen point pressed on and turned, or scraped to and fro on one spot, eats its way into the bone, and at last through it
        const lp = tqRot([[cp[0] - O.B.x, cp[1] - O.B.y]], -O.B.a, 0, 0)[0], thin = T.shape === 'splinter', at = thin ? -19 : clamp(Math.round(lp[0]), -20, 20) /* the eye goes in the blunt end */, old = (T.holeAt || []).some(x => Math.abs(x - at) < 6); if (old) { r.res = r.res || 'smooth'; continue; }
        if (t.flat) B.tip = 1; if (B.tip < .15) { r.res = r.res || 'flat'; r.ev.push({ f: TQ_N / 2, k: 'grit', x: cp[0], y: cp[1] }); continue; } // on its flat side it only slides over the bone
        if (T.boreAt == null || Math.abs(T.boreAt - at) >= 6) { T.boreAt = at; T.bore = 0; } T.bore += (thin ? 2 : 1) * B.tip * sgKeen(A) * P * (B.tn ? Math.min(3, S / 250) : Math.min(2.5, S / 70) * Math.min(1, 40 / Math.hypot(B.sc.dx, B.sc.dy)) /* a long scrape is spread thin */) * TM * steady / 2.4; r.ev.push({ f: TQ_N / 2, k: 'shave', x: cp[0], y: cp[1] });
        if (T.bore >= 1) { T.holeAt = (T.holeAt || []).concat([at]); T.holes = T.holeAt.length; T.bore = 0; T.boreAt = null; r.res = 'hole'; r.ev.push({ f: TQ_N, k: 'hole', on: T.id, x: cp[0], y: cp[1] }); sign(thin ? 'needle' : 'bore'); } else r.res = r.res || 'grit'; continue; }
      const sp = O.B && T.shape === 'splinter' ? T : A.shape === 'splinter' ? A : null; if (sp) { const on = sp === T ? MA : MT; // a splinter rubbed on stone wears down to a point
        if (O.mat === 'slab' || (on.stone && (sp === T ? A : T).mat !== 'bone')) { sp.point = clamp((sp.point || 0) + S / 110 * Math.min(1.5, P) * .5 * Math.sqrt(TM) * steady, 0, 1); r.res = 'splinterPoint'; r.ev.push({ f: TQ_N / 2, k: 'grit', on: sp.id, x: cp[0], y: cp[1] }); } else r.res = r.res || 'none'; continue; }
      if (S > 12 && ((A.mat === 'find' && (MT.stone || O.mat === 'slab')) || (T.mat === 'find' && MA.stone))) { const q = A.mat === 'find' ? A : T; r.rub = q.src.slice(2); r.res = r.res || 'streak'; r.streak = r.rub; r.ev.push({ f: TQ_N / 2, k: 'grit', x: cp[0], y: cp[1] }); continue; } // a soft stone leaves its colour on a harder one
      if (MA.edge > .15 || (TQ_MAT[A.mat] && TQ_MAT[A.mat].stone && (MT.stone || O.mat === 'slab'))) { if (S > 30) { const g = A.edge > .1 ? A : T; if (g.edge != null) { g.ground = 1; g.edge = Math.min(1, (g.edge || 0) * 1.08 + .02); } r.res = r.res || 'smooth'; r.ev.push({ f: TQ_N / 2, k: 'grit', x: cp[0], y: cp[1] }); } continue; }
      if (MA.stone && tqBeat(r, T, TQ_N / 2, cp)) continue;
      const soft = tqSoft(T) ? T : tqSoft(A) ? A : null; if (soft) { tqCrumble(r, soft, TQ_N / 2, cp); continue; } // fungus, grass and bark rubbed or ground fall apart: they do not get hot
      if (T.mat === 'root' || A.mat === 'root' || T.mat === 'seed' || A.mat === 'seed') { const R2 = T.mat === 'root' || T.mat === 'seed' ? T : A; R2.smash = Math.min(3, (R2.smash || 0) + 1); if (R2.smash >= 2 && R2.mat === 'root') { R2.juice = 1; r.res = 'juice'; } else r.res = 'smash'; continue; }
      if (TQ_FRIC(A.mat, T.mat) < 1) continue; // only wood on wood gets hot enough to smoke
      const H = S * P * TQ_FRIC(A.mat, T.mat) / 40 * steady * wetF * (1 - .8 * Math.max(A.wet || 0, T.wet || 0)); if (H < .8) continue; r.ev.push({ f: TQ_N * .4, k: 'smoke', x: cp[0], y: cp[1] }); r.res = r.res || (H > 2 ? 'smoke' : 'warm');
      if (dice() < clamp((H - 4) / 6, 0, 1)) { // the hot dust smoulders: an ember, which drops onto whatever lies below
        const below = solid.filter(C => C !== B && C.p.mat && TQ_MAT[C.p.mat] && TQ_MAT[C.p.mat].tinder).find(C => { const P2 = polyOf(C), xs = P2.map(q => q[0]), ys = P2.map(q => q[1]); return cp[0] > Math.min(...xs) - 10 && cp[0] < Math.max(...xs) + 10 && Math.min(...ys) > cp[1] - 14 && Math.min(...ys) < cp[1] + 70; });
        const holder = below ? below.p : (O.B && TQ_MAT[T.mat] && TQ_MAT[T.mat].wood ? T : A); holder.ember = 1; holder.heat = Math.max(holder.heat || 0, 1.2); r.res = 'ember'; r.ev.push({ f: TQ_N * .7, k: 'ember', on: holder.id, x: cp[0], y: cp[1] }); r.ev.push({ f: TQ_N * .7, k: 'heat', on: holder.id, h: holder.heat }); } } }
    // wet clay pressed down in a hole is smeared over the earth, and a hide pressed into it covers it: then no water gets through
    for (const C of solid) { if (C.gone || !((C.p.mat === 'clay' && C.p.shape === 'whole' && !C.p.fired) || (C.p.mat === 'hide' && !(C.p.holes)))) continue; const n = holes.findIndex(h => !h.rock && !h.lined && Math.abs(C.x - h.x) < h.w / 2 + 6), h = holes[n]; if (!h || Math.max(...polyOf(C).map(q => q[1])) < TQ_GY - 8) continue;
      const by = solid.find(B => B !== C && B.pr && tqSAT(tqRot(B.shape, B.a, B.x + Math.sign(B.pr.dx), B.y + 2 * Math.sign(B.pr.dy)), polyOf(C))); if (!(C.pr || C.mv || C.tn || by)) continue;
      holes[n] = Object.assign({}, h, { lined: C.p.mat }); C.p.gone = 1; C.gone = 1; if (C.p.mat === 'clay') spent.push(...tqRefs(C.p)); r.res = 'lined'; r.ev.push({ f: TQ_N, k: 'gone', on: C.p.id }, { f: TQ_N, k: 'made', x: h.x, y: TQ_GY }); }
    // pressing down without sliding crushes soft things
    for (const B of solid) if (B.pr && Object.values(B.slide).every(v => v < 4)) { const T = touching(B, tqRot(B.shape, B.a, B.x + B.pr.dx / 40, B.y + B.pr.dy / 40)); if (!T || !T.O.B || T.O.B.gone || B.gone) continue; const S = T.O.B.p;
      if ((TQ_MAT[B.p.mat] || {}).stone && (B.P || 1) * B.p.mass > .4 && tqBeat(r, S, TQ_N / 2, [B.x, B.y + 16])) continue;
      if (tqSoft(S) && (B.P || 1) * B.p.mass > .4) { tqCrumble(r, S, TQ_N / 2, [B.x, B.y + 16]); continue; }
      if (S.mat === 'clay' && !S.fired && !S.dried && (B.P || 1) * B.p.mass > .1) { S.shape = 'pot'; r.res = 'shape'; sign('shapePot'); r.ev.push({ f: TQ_N / 2, k: 'shape', on: S.id }); continue; }
      if ((S.mat === 'root' || S.mat === 'seed') && (B.P || 1) * B.p.mass > .5) { S.smash = Math.min(3, (S.smash || 0) + 1); S.shape = 'smashed'; if (S.smash >= 2 && S.mat === 'root' && tqRock(place)) S.juice = 1; r.res = S.juice ? 'juice' : 'smash'; } }
    // resin smeared on a wound seals it and keeps it clean
    for (const B of solid) if (B.p.mat === 'resin' && !B.p.flame && (B.pr || B.mv)) { const C = solid.find(C => C.p.mat === 'arm' && [[0, 0], [0, 4], [0, -4], [4, 0], [-4, 0]].some(([ox, oy]) => tqSAT(tqRot(B.shape, B.a, B.x + ox, B.y + oy), polyOf(C)))); if (!C) continue;
      C.p.salve = 1; B.p.gone = 1; B.gone = 1; spent.push(...tqRefs(B.p)); r.ev.push({ f: TQ_N, k: 'gone', on: B.p.id }, { f: TQ_N, k: 'salve', on: C.p.id }); r.res = 'salve'; sign('poultice'); }
    // tar pressed or drawn over a hide, a mat or a basket fills every hole in it: no water comes through any more
    for (const B of solid) if (B.p.mat === 'tar' && !B.gone && (B.pr || B.mv)) { const C = solid.find(C => C !== B && !C.gone && ['hide', 'mat', 'basket'].includes(C.p.mat) && [0, .2, .4, .6, .8, 1].some(k => tqSAT(tqRot(B.shape, B.a, B.o.x + (B.x - B.o.x) * k, B.o.y + (B.y - B.o.y) * k), polyOf(C)))); if (!C) continue;
      C.p.tar = +Math.min(1, (C.p.tar || 0) + (B.p.amt || .1) * 1.6 * steady / (C.p.sewn || 1)).toFixed(3); C.p.refs = tqRefs(C.p).concat(tqRefs(B.p)); B.p.gone = 1; B.gone = 1; r.ev.push({ f: TQ_N, k: 'gone', on: B.p.id }, { f: TQ_N, k: 'tarred', on: C.p.id }); r.res = 'tarred'; }
    // moving air: a puff on an ember that touches dry grass or bark makes flame; too hard a blow kills it
    for (const B of bodies) { if (!B.air || !B.mv) continue; const L = Math.hypot(B.mv.dx, B.mv.dy), ux = B.mv.dx / (L || 1), uy = B.mv.dy / (L || 1); r.ev.push({ f: 2, k: 'puff', x: B.x, y: B.y, dx: B.mv.dx, dy: B.mv.dy });
      // breath on a fire that burns well: the embers go white. Through a pipe that lies in line with it, all of it lands on one spot
      for (const C of solid) { if (C.p.mat !== 'fire' && !(C.p.ember && (TQ_MAT[C.p.mat] || {}).fuel >= .5)) continue; const P = polyOf(C), cx = P.reduce((s, q) => s + q[0] / P.length, 0), cy = P.reduce((s, q) => s + q[1] / P.length, 0), al = (cx - B.x) * ux + (cy - B.y) * uy, side0 = Math.abs((cx - B.x) * uy - (cy - B.y) * ux);
        const pipe = solid.find(D => { if (!(D.p.mat === 'reed' || (D.p.mat === 'clay' && D.p.shape === 'tube') || D.p.kind === 'bellows')) return false; const da = Math.abs(Math.sin((D.a || 0) - Math.atan2(uy, ux))), h = Math.max(...D.shape.map(q => q[0])), da2 = (D.x - B.x) * ux + (D.y - B.y) * uy, off = Math.abs((D.x - B.x) * uy - (D.y - B.y) * ux);
          return da < .4 && off < 14 && da2 > 0 && da2 - h < 34 && Math.abs(al - da2) < h + 60; });
        const pa = pipe ? pipe.a || 0 : 0, side = pipe ? Math.abs((cx - pipe.x) * Math.sin(pa) - (cy - pipe.y) * Math.cos(pa)) : side0; // out of a pipe the breath goes where the pipe points
        if (L < 25 || al < -10 || al > L + (pipe ? 150 : 60) || side > 44) continue; const fa = Math.round(4 + Math.min(24, 20 * Math.max(0, al) / L));
        r.ev.push({ f: fa, k: 'flare', x: cx, y: cy - 6, s: pipe ? 1.6 : 1, burns: C.p.mat === 'fire' ? 1 : 0 }); r.res = pipe ? 'jet' : 'flare'; sign('draft'); if (pipe) sign('blowpipe'); }
      for (const C of solid.filter(C => C.p.ember)) { const P = polyOf(C), c = P.reduce((s, q) => [s[0] + q[0] / P.length, s[1] + q[1] / P.length], [0, 0]), along = (c[0] - B.x) * ux + (c[1] - B.y) * uy, side = Math.abs((c[0] - B.x) * uy - (c[1] - B.y) * ux);
        if (along < -10 || along > L + 60 || side > 34) continue;
        const fa = Math.round(2 + Math.min(26, 20 * Math.max(0, along) / (L || 1))), caught = r.ev.filter(e => e.k === 'ember' && e.on === C.p.id).map(e => e.f); if (caught.length && Math.min(...caught) > fa) continue; // the breath went by before it caught
        if (L > 140) { C.p.ember = 0; C.p.heat = 0; r.res = 'out'; r.ev.push({ f: fa, k: 'heat', on: C.p.id, h: 0 }); continue; }
        C.p.heat = Math.min(3, (C.p.heat || 1) + (L < 40 ? .4 : .9) * (ctx.wet ? .6 : 1)); r.ev.push({ f: fa, k: 'heat', on: C.p.id, h: C.p.heat });
        // blown on, a glow creeps into the tinder that touches it: the mushroom that lies on a glowing stick glows too, and the next breath can wake it
        for (const D of solid) { if (D === C || D.p.ember || D.p.flame || D.p.wet > .3 || !(D.p.mat === 'fungus' || tqThin(D.p.mat)) || !tqNear(D, P)) continue; D.p.ember = 1; D.p.heat = Math.max(D.p.heat || 0, 1.2); r.ev.push({ f: fa + 3, k: 'ember', on: D.p.id }, { f: fa + 3, k: 'heat', on: D.p.id, h: D.p.heat }); }
        const tin = (TQ_MAT[C.p.mat] && TQ_MAT[C.p.mat].tinder && C.p.mat !== 'fungus') ? C : solid.find(D => D !== C && tqThin(D.p.mat) && tqNear(D, P));
        if (!tin || C.p.heat < 2) { r.res = r.res === 'flame' ? 'flame' : 'glow'; continue; }
        if (dice() < (.5 + .45 * sk) * (TQ_MAT[tin.p.mat].light || TQ_MAT[tin.p.mat].tinder) / .7) { tin.p.flame = 1; C.p.burnt = 1; r.res = 'flame'; r.ev.push({ f: fa + 4, k: 'flame', on: tin.p.id }); } else r.res = r.res === 'flame' ? 'flame' : 'glow'; } }
    // ---- the slow part of the moment: what the hands do with soft things, and what fire and water do while time passes
    const T = [1, 4, 12][(st.dur || 1) - 1], FE = TQ_N + 2; // a moment lasts a little while, a good while, or a long time
    const born1 = (p, x, y, a, f) => { p.id = 'o:' + i + (r.born.length ? '.' + r.born.length : ''); born[p.id] = p; r.born.push({ p, x, y, a: a || 0, e: { f, x, y } }); return p; };
    const goneB = (C, f) => { C.p.gone = 1; C.gone = 1; r.ev.push({ f, k: 'gone', on: C.p.id }); };
    const live = () => solid.filter(C => !C.gone);
    const hitsStroke = (P, pts) => { for (let k = 0; k < pts.length; k++) { const a = pts[k], c = pts[Math.min(pts.length - 1, k + 1)], n = Math.max(1, Math.ceil(Math.hypot(c[0] - a[0], c[1] - a[1]) / 3));
      for (let j = 0; j <= n; j++) if (tqInside([a[0] + (c[0] - a[0]) * j / n, a[1] + (c[1] - a[1]) * j / n], P)) return true; } return false; };
    const centre = Cs => { let x = 0, y = 0; for (const C of Cs) { x += C.x; y += C.y; } return [x / Cs.length, y / Cs.length]; };
    const string = (binder, bored, f) => { const used = bored.concat([binder]), [cx, cy] = centre(bored); for (const C of used) goneB(C, f);
      born1({ src: 'tool', mat: 'tool', kind: 'beads', n: bored.length, q: clamp(.4 + .15 * bored.length, 0, 1), bind: .5, binder: binder.p.mat, refs: [].concat(...used.map(C => tqRefs(C.p))), mass: used.reduce((a, C) => a + C.p.mass, 0), shape: 'whole', scars: [] }, cx, cy, 0, f + 2); r.res = 'beads'; r.ev.push({ f: f + 2, k: 'made', x: cx, y: cy }); sign('ornament'); };
    // two long poles tied together, crossed or joined at one end, make a frame that one person drags; so do two that lie side by side once
    // something holds them: a mat, a hide or a net between them (tied, woven or stitched on), or sticks laid across
    const rails = Cs => { const L = Cs.filter(C => (TQ_MAT[C.p.mat] || {}).wood && C.p.len >= .8), P = L.filter(C => C.p.len >= 1.2), two = P.length === 2 ? P : L.length === 2 ? L : null; if (!two || L.length < Cs.length) return null;
      const lay = tqLay(two[0], two[1]), across = L.filter(C => !two.includes(C)); return lay && across.every(C => Math.abs(Math.sin(C.a - lay.a)) > .5) ? { two, across, lay } : null; };
    const dragged = (V, rest, over, binder, hold, f) => { const used = V.two.concat(V.across, rest), n = V.across.length, bed = over || (n ? 'stick' : null), [cx, cy] = centre(V.two); for (const C of used) goneB(C, f);
      born1({ src: 'tool', mat: 'tool', kind: 'travois', lay: V.lay.k, over: bed, n, q: clamp(.3 + .4 * hold + (over ? .3 : .1 * Math.min(3, n)), .05, 1), bind: hold, binder, wood: V.two[0].p.mat, len: Math.min(...V.two.map(C => C.p.len)), refs: [].concat(...used.map(C => tqRefs(C.p))), mass: used.reduce((a, C) => a + C.p.mass, 0), shape: 'whole', scars: [] }, cx, cy, V.lay.a, f + 2);
      r.res = 'travois'; sign('drag'); r.ev.push({ f: f + 2, k: 'made', x: cx, y: cy }); };
    // two plain mats joined make the first basket: no frame, no drawing, and nothing to choose about its shape
    const pairB = L => L.length === 2 && L.every(C => C.p.mat === 'mat' && !(C.p.sewn > 1)) && !(t.oldMat && tqAccepted(t)), bag = (L, from, hold, f) => { const [x, y] = centre(L); born1({ src: 'basket', mat: 'basket', refs: [].concat(...from.map(C => tqRefs(C.p))), mass: from.reduce((a, C) => a + C.p.mass, 0), n: 2, q: clamp(.25 + .35 * (L[0].p.q + L[1].p.q) / 2 + .3 * hold, .05, .75), shape: 'whole', scars: [] }, x, y, 0, f + 2); r.res = 'basket'; sign('weave'); r.ev.push({ f: f + 2, k: 'made', x, y }); };
    for (const gst of (st.g || []).slice().sort((x, y) => (y.k === 'knap') - (x.k === 'knap'))) { const pts = gst.pts; if (!pts || pts.length < 2) continue; const L = tqStrokeLen(pts), f = TQ_N;
      if (gst.k === 'knap') { // chipped into the shape the player drew (knap.js), before anything is tied
        const S = live().find(C => C.o.ref === gst.ref); if (!S || !knCan(S.p)) { r.res = r.res || 'none'; continue; } r.res = knMake(S.p, gst, ctx.knap == null ? sk : ctx.knap, dice, ideal); S.shape = tqHull(tqShape(S.p));
        r.ev.push({ f: f - 2, k: 'knap', on: S.p.id, x: S.x, y: S.y }, { f: f - 2, k: r.res === 'chip' ? 'crack' : 'made', x: S.x, y: S.y }); continue; }
      if (gst.k === 'shape') { // built up or woven by hand into the shape the player drew (vessel.js)
        const V = vsMake(gst, live(), steady); if (!V) { r.res = r.res || 'loose'; r.ev.push({ f, k: 'loose', x: gst.x, y: gst.y }); continue; } for (const C of V.used) goneB(C, f);
        born1(V.p, gst.x, gst.y, 0, f + 2); r.res = V.p.mat === 'clay' ? 'shape' : 'basket'; sign(V.p.mat === 'clay' ? 'shapePot' : 'weave'); r.ev.push({ f: f + 2, k: 'made', x: gst.x, y: gst.y }); continue; }
      if (gst.k === 'garment') { // cut and sewn by hand into the clothes the player drew (garment.js)
        const V = gmMake(gst, live(), steady); if (!V) { r.res = r.res || 'loose'; r.ev.push({ f, k: 'loose', x: gst.x, y: gst.y }); continue; } for (const C of V.used) goneB(C, f);
        born1(V.p, gst.x, gst.y, 0, f + 2); r.res = 'clothes'; sign('needle'); r.ev.push({ f: f + 2, k: 'made', x: gst.x, y: gst.y }); continue; }
      if (gst.k === 'twist') { // strands of fibre twisted together become cord: more strands, more turns and better fibre make it stronger
        const strands = live().filter(C => { const M = TQ_MAT[C.p.mat] || {}; return M.fibre && M.soft && hitsStroke(polyOf(C), pts); }), turns = tqTurns(pts);
        if (!strands.length) { r.res = r.res || 'none'; continue; } if (turns < 1.5) { r.res = r.res || 'loose'; r.ev.push({ f, k: 'loose', x: pts[0][0], y: pts[0][1] }); continue; }
        // laid one after another they make a longer cord; laid side by side, a thicker one; cords twisted together make rope
        const ex = pts[pts.length - 1][0] - pts[0][0], ey = pts[pts.length - 1][1] - pts[0][1], el = Math.hypot(ex, ey) || 1, ux = ex / el, uy = ey / el, iv = strands.map(C => { const pr = polyOf(C).map(q => q[0] * ux + q[1] * uy); return [Math.min(...pr), Math.max(...pr)]; }).sort((x, y) => x[0] - y[0]);
        let span = 0, cur = null; for (const v of iv) { if (!cur || v[0] > cur[1]) { if (cur) span += cur[1] - cur[0]; cur = v.slice(); } else cur[1] = Math.max(cur[1], v[1]); } span += cur[1] - cur[0]; const tot = iv.reduce((a, v) => a + v[1] - v[0], 0), thick = tot / Math.max(1, span);
        const cords = strands.length >= 2 && strands.every(C => C.p.mat === 'cord'), tw = tqTwistQ(pts, ux, uy, iv, turns) * steady; r.twq = tw;
        const strength = cords ? clamp(strands.reduce((a, C) => a + (C.p.strength || .3), 0) / strands.length * (1 + .35 * (strands.length - 1)) * tw, .05, 1)
          : clamp(strands.reduce((a, C) => a + tqFibre(C.p), 0) / strands.length * (.35 + .3 * Math.min(3, thick)) * tw, .05, 1);
        const [cx, cy] = centre(strands); for (const C of strands) goneB(C, f);
        born1({ src: 'cord', mat: 'cord', refs: [].concat(...strands.map(C => tqRefs(C.p))), mass: strands.reduce((a, C) => a + C.p.mass, 0) * .9, len: +(span / 145 + .05).toFixed(2), px: Math.round(span * .92), strength, n: strands.length, ply: cords ? strands.length : 1, ...(strands.every(C => C.p.mat === 'cord' ? C.p.good : tqGoodFibre(C.p.mat)) ? { good: 1 } : {}), shape: 'whole', scars: [] }, cx, cy, Math.atan2(uy, ux) % Math.PI, f + 2);
        r.res = 'cord'; r.ev.push({ f: f + 2, k: 'made', x: cx, y: cy }); continue; }
      if (gst.k === 'weave') { // over and under, back and forth through several strands: a sheet; with cords a net; round a stick frame a basket
        const strands = live().filter(C => { const M = TQ_MAT[C.p.mat] || {}; return (M.soft || M.weave) && (M.fibre || M.weave) && hitsStroke(polyOf(C), pts); }), rev = tqReversals(pts);
        if (strands.length < 3 || rev < 2) { r.res = r.res || 'loose'; r.ev.push({ f, k: 'loose', x: pts[0][0], y: pts[0][1] }); continue; }
        const frame = live().find(C => TQ_MAT[C.p.mat] && TQ_MAT[C.p.mat].wood && hitsStroke(polyOf(C), pts)), cords = strands.every(C => C.p.mat === 'cord'), two = rails(live().filter(C => (TQ_MAT[C.p.mat] || {}).wood && hitsStroke(polyOf(C), pts)));
        const q = clamp(strands.reduce((a, C) => a + (TQ_MAT[C.p.mat].tough || .3) + .4 * (TQ_MAT[C.p.mat].weave || 0), 0) / strands.length * clamp(rev / 6, .35, 1) * steady * (1 + .05 * Math.min(4, strands.length - 3)), .05, 1);
        if (two) { dragged(two, strands, cords ? 'net' : 'mat', strands[0].p.mat, q, f); sign('weave'); continue; }
        const used = frame ? strands.concat([frame]) : strands, [cx, cy] = centre(used); for (const C of used) goneB(C, f);
        born1({ src: frame ? 'basket' : cords ? 'net' : 'mat', mat: frame ? 'basket' : cords ? 'net' : 'mat', refs: [].concat(...used.map(C => tqRefs(C.p))), mass: used.reduce((a, C) => a + C.p.mass, 0), n: strands.length, q, shape: 'whole', scars: [] }, cx, cy, 0, f + 2);
        r.res = frame ? 'basket' : cords ? 'net' : 'mat'; sign('weave'); r.ev.push({ f: f + 2, k: 'made', x: cx, y: cy }); continue; }
      if (gst.k === 'wrap') { // a binder wound round two or more hard things ties them into one: how well depends on the binder and the turns
        const at0 = C => [0, -9, 9].some(d => tqInside([pts[0][0], pts[0][1] + d], polyOf(C))) || Math.hypot(C.x - pts[0][0], C.y - pts[0][1]) < 14, hull = tqHull(pts.map(q => q.slice())), inHull = f => hull.length < 3 ? [] : live().filter(C => f(C) && tqSAT(polyOf(C), hull));
        const binds = C => { const M = TQ_MAT[C.p.mat] || {}; return !!((M.fibre || M.sheet) && M.soft); }, sheetB = C => TQ_MAT[C.p.mat].sheet || 0, best = Cs => Cs.sort((x, y) => sheetB(x) - sheetB(y) || (TQ_MAT[y.p.mat].fibre || 0) - (TQ_MAT[x.p.mat].fibre || 0))[0]; // a strand lying on a hide is what the fingers take, not the hide
        // the hand need not start exactly on the binder: else it takes one that the stroke passes over, or a strand lying close by
        const startB = best(live().filter(C => binds(C) && at0(C))), passB = () => best(live().filter(C => binds(C) && hitsStroke(polyOf(C), pts))), nearB = () => live().filter(C => binds(C) && !sheetB(C)).map(C => [C, Math.hypot(C.x - pts[0][0], C.y - pts[0][1])]).filter(x => x[1] < 40).sort((x, y) => x[1] - y[1]).map(x => x[0])[0];
        let binder = startB || passB() || nearB(); { const poor = C => !C || (TQ_MAT[C.p.mat].fibre || 0) < .2 && !sheetB(C), far = poor(binder) && live().filter(C => C !== binder && binds(C) && !sheetB(C) && !poor(C)).sort((x, y) => Math.hypot(x.x - pts[0][0], x.y - pts[0][1]) - Math.hypot(y.x - pts[0][0], y.y - pts[0][1]))[0]; if (far) binder = far; } // a cord that lies ready further off is fetched, rather than tying with the reed that is to be tied
        if (startB && sheetB(startB) && !inHull(C => C.p.mat === 'arm').length && inHull(C => !tqSoftM(C.p) && !C.fixed).length < 2) { const s = passB(); if (s && !sheetB(s)) binder = s; } // begun on the skin of a drum: the cord that is passed over ties it
        const loose = why => { r.res = r.res || why || 'loose'; r.ev.push({ f, k: 'loose', x: pts[0][0], y: pts[0][1] }); }, isM = m => C => C.p.mat === m && C !== binder, turnsW = tqTurns(pts); // why: nothing to tie with (noTie), only one thing to tie (oneTie), or too few turns (fewTurns)
        // soft clay rolled round a stick or a reed, and the stick slid out: a pipe
        const lump = live().find(C => C.p.mat === 'clay' && !C.p.fired && !C.p.dried && C.p.shape === 'whole' && tqInside(pts[0], polyOf(C))), rod = lump && inHull(C => (TQ_MAT[C.p.mat] || {}).wood || C.p.mat === 'reed')[0];
        if (rod && !(startB && startB !== rod)) { if (turnsW < .8) { loose('fewTurns'); continue; } goneB(lump, f); born1(Object.assign({}, lump.p, { shape: 'tube', refs: tqRefs(lump.p), gone: 0 }), rod.x, rod.y - 22, rod.a, f + 2); r.res = 'tube'; r.ev.push({ f: f + 2, k: 'made', x: rod.x, y: rod.y - 22 }); sign('tube'); continue; }
        // round an arm that is hurt: something soft and wide holds a wound closed; a thin cord only cuts in
        const arm = inHull(isM('arm'))[0]; if (arm && binder) { const M = TQ_MAT[binder.p.mat]; if (turnsW < .8 || !(M.sheet || binder.p.mat === 'bark' || binder.p.mat === 'grass' || M.plant) || binder.p.mat === 'net') { loose(turnsW < .8 && 'fewTurns'); continue; }
          arm.p.bound = binder.p.mat; goneB(binder, f); spent.push(...tqRefs(binder.p)); r.res = 'bandage'; r.ev.push({ f: f + 2, k: 'made', x: arm.x, y: arm.y }); r.ev.push({ f: f + 2, k: 'bound', on: arm.p.id }); sign('bandage'); continue; }
        // bone with a hole through it, strung on a cord
        // the end of a springy stick: a string tied there hangs from it; tied to the other end too while the wood is held bent, it stays tight
        // something that burns well, tied to the end of one stick: a torch, once a fire has lit it. A strip of bark wound round the end does both
        if (binder && !sheetB(binder) && !inHull(C => C.p.mat === 'feather').length) { const hard = inHull(C => C !== binder && !tqSoftM(C.p) && !C.fixed), wood = hard.filter(C => (TQ_MAT[C.p.mat] || {}).wood && !C.p.fl && !C.p.tie), heads = inHull(C => C !== binder && !C.fixed && TQ_WICK[C.p.mat] && !(C.p.wet > .3)), dryB = binder.p.mat in TQ_WICK && !(binder.p.wet > .3), reach = C => { const xs = binder.shape.map(q => q[0]); return Math.max(...xs) - Math.min(...xs) >= tqHalf(C.p) * 1.1; } /* long enough for the string of a bow */;
          if (wood.length === 1 && hard.every(C => C === wood[0] || heads.includes(C)) && (heads.length || dryB && !reach(wood[0]))) { const W = wood[0], [hx, hy] = heads.length ? centre(heads) : centre(hull.map(q => ({ x: q[0], y: q[1] }))), lx = tqRot([[hx - W.x, hy - W.y]], -W.a, 0, 0)[0][0];
            if (Math.abs(lx) > tqHalf(W.p) * .4) { if (turnsW < .8) { loose('fewTurns'); continue; } const used = [W, binder].concat(heads), best = Math.max(...heads.map(C => TQ_WICK[C.p.mat]), dryB ? TQ_WICK[binder.p.mat] : 0), over = (heads.slice().sort((x, y) => TQ_WICK[y.p.mat] - TQ_WICK[x.p.mat])[0] || binder).p.mat; for (const C of used) goneB(C, f);
              born1({ src: 'tool', mat: 'tool', kind: 'torch', over, wood: W.p.mat, len: W.p.len, s: lx < 0 ? -1 : 1, q: clamp(best * (.7 + .3 * steady), .05, 1), bind: .5, binder: binder.p.mat, refs: [].concat(...used.map(C => tqRefs(C.p))), mass: used.reduce((a, C) => a + C.p.mass, 0), shape: 'whole', scars: [] }, W.x, W.y, W.a, f + 2);
              r.res = 'torch'; r.ev.push({ f: f + 2, k: 'made', x: hx, y: hy }); continue; } } }
        const hardIn = inHull(C => C !== binder && !tqSoftM(C.p) && !C.fixed), stave = hardIn.length === 1 && !inHull(C => C.p.mat === 'feather').length && (TQ_MAT[hardIn[0].p.mat] || {}).wood ? hardIn[0] : null;
        if (stave && stave.p.len >= .45) { const [hx, hy] = centre(hull.map(q => ({ x: q[0], y: q[1] }))), lx = tqRot([[hx - stave.x, hy - stave.y]], -stave.a, 0, 0)[0][0], half = Math.min(220, stave.p.len * 145) / 2, s = Math.sign(lx) || 1, w = stave.p;
          if (Math.abs(lx) > half * .45 && turnsW >= .8) {
            if (w.tie && w.tie.s !== s) { const bent = stave.pr ? stave.P : 0, tie = w.tie;
              if (!bent) { w.slack = 1; r.res = 'slack'; r.ev.push({ f: f + 2, k: 'loose', x: hx, y: hy }); continue; } // both ends tied, but straight wood gives the string nothing to pull on
              if (bent * (1.1 - w.flex) > 1.9 && w.mat === 'pole' || bent * (1 - w.flex) > 1.8) { w.shape = 'snapped'; w.len *= .5; w.mass *= .5; w.tie = null; r.res = 'snap'; r.ev.push({ f: f + 2, k: 'snap', on: w.id, x: stave.x, y: stave.y }); continue; }
              const draw = clamp(.35 + .22 * bent, .4, 1), pow = clamp(1.5 * (.25 + .75 * w.flex) * draw * (.4 + .6 * tie.strength) * clamp(w.len / 1.4, .45, 1.05) * (.6 + .4 * steady), .05, 1); goneB(stave, f);
              born1({ src: 'tool', mat: 'tool', kind: 'bow', over: w.mat, q: pow, draw, bind: clamp(.35 + .6 * tie.strength, .1, 1), binder: tie.mat, len: w.len, refs: tqRefs(w), mass: w.mass, shape: 'whole', scars: [] }, stave.x, stave.y, stave.a, f + 2);
              r.res = 'bow'; r.ev.push({ f: f + 2, k: 'made', x: stave.x, y: stave.y }); sign('string'); continue; }
            if (!w.tie && binder && !TQ_MAT[binder.p.mat].sheet) { const xs = binder.shape.map(q => q[0]), str = binder.p.mat === 'cord' ? binder.p.strength || .3 : tqFibre(binder.p) * (TQ_MAT[binder.p.mat].tough || .5) * .8;
              if (Math.max(...xs) - Math.min(...xs) < half * 1.1 || str < .1) { r.res = 'short'; r.ev.push({ f, k: 'loose', x: hx, y: hy }); continue; } // it would not reach the other end, or tears at once
              w.tie = { s, mat: binder.p.mat, strength: +str.toFixed(3) }; w.refs = tqRefs(w).concat(tqRefs(binder.p)); goneB(binder, f); r.res = 'tieEnd'; r.ev.push({ f: f + 2, k: 'tie', on: w.id, x: hx, y: hy }); continue; } } }
        const bored = inHull(C => C.p.mat === 'bone' && C.p.shape !== 'splinter' && C.p.holes > 0); if (bored.length && binder && !TQ_MAT[binder.p.mat].sheet && !inHull(C => !tqSoftM(C.p) && !bored.includes(C)).length) { string(binder, bored, f); continue; }
        // a hide tied shut round a pipe holds a breath; stretched over the mouth of a pot or a basket it booms
        const skin = binder && !TQ_MAT[binder.p.mat].sheet ? inHull(isM('hide'))[0] : null;
        if (skin) { const pipe = inHull(C => (C.p.mat === 'clay' && C.p.shape === 'tube' && !C.p.cracked) || (C.p.mat === 'reed' && C !== binder))[0], pot = inHull(C => C.p.mat === 'basket' || (C.p.mat === 'clay' && C.p.shape === 'pot' && (C.p.fired || C.p.dried) && !C.p.cracked))[0], other = pot || pipe;
          if (other) { if (turnsW < .8) { loose('fewTurns'); continue; } const used = [skin, other, binder], q = clamp((TQ_MAT[binder.p.mat].tough || .5) * (.6 + .4 * Math.min(2, turnsW) / 2) * steady + .15, .1, 1), kind = pot ? 'drum' : 'bellows', [cx, cy] = [other.x, other.y]; for (const C of used) goneB(C, f);
            born1({ src: 'tool', mat: 'tool', kind, over: other.p.mat, q, bind: q, binder: binder.p.mat, refs: [].concat(...used.map(C => tqRefs(C.p))), mass: used.reduce((a, C) => a + C.p.mass, 0), shape: 'whole', scars: [] }, cx, cy, 0, f + 2);
            r.res = kind; r.ev.push({ f: f + 2, k: 'made', x: cx, y: cy }); sign(kind === 'drum' ? 'drum' : 'bellows'); continue; } }
        // one basket in the mouth of another, or a mat rolled into it, and tied there: easy to swim into, hard to get out of
        const bks = binder && !sheetB(binder) ? inHull(isM('basket')).sort((x, y) => (y.p.vs ? 1 : 0) - (x.p.vs ? 1 : 0) || y.p.mass - x.p.mass) : [], neck = bks[1] || (bks[0] && inHull(isM('mat'))[0]); if (neck && !inHull(C => C !== binder && ((TQ_MAT[C.p.mat] || {}).wood || (TQ_MAT[C.p.mat] || {}).stone)).length) {
          if (turnsW < .8) { loose('fewTurns'); continue; } const used = [bks[0], neck, binder], hold = clamp((binder.p.mat === 'cord' ? .4 + .6 * (binder.p.strength || .4) : (TQ_MAT[binder.p.mat].tough || .5) * .8) * (.6 + .4 * Math.min(2, turnsW) / 2) * steady, .05, 1), [cx, cy] = centre([bks[0], neck]); for (const C of used) goneB(C, f);
          born1({ src: 'tool', mat: 'tool', kind: 'fishtrap', over: neck.p.mat, q: clamp(.1 + .3 * (bks[0].p.q || .5) + .2 * (neck.p.q || .5) + .4 * hold, .05, 1), bind: hold, binder: binder.p.mat, refs: [].concat(...used.map(C => tqRefs(C.p))), mass: used.reduce((a, C) => a + C.p.mass, 0), shape: 'whole', scars: [] }, cx, cy, 0, f + 2);
          r.res = 'fishtrap'; r.ev.push({ f: f + 2, k: 'made', x: cx, y: cy }); sign('fishtrap'); continue; }
        if (!binder) { loose('noTie'); continue; }
        const lace = sheetB(binder) ? best(inHull(C => binds(C) && !sheetB(C))) : binder, mats = lace ? live().filter(C => C.p.mat === 'mat' && tqSAT(polyOf(C), hull)) : []; if (pairB(mats) && !inHull(C => C !== lace && !tqSoftM(C.p) && !C.fixed).length) { if (turnsW < .8) { loose('fewTurns'); continue; } const used = mats.concat([lace]), hold = clamp((lace.p.mat === 'cord' ? .5 + .5 * (lace.p.strength || .4) : tqFibre(lace.p) * 1.2) * (.6 + .4 * Math.min(2, turnsW) / 2) * steady, .05, 1); for (const C of used) goneB(C, f); bag(mats, used, hold, f); continue; }
        let things = inHull(C => C !== binder && !tqSoftM(C.p) && !C.fixed); if (things.some(C => tqAxe(C.p)) && things.some(C => (TQ_MAT[C.p.mat] || {}).wood)) things = things.filter(C => C.p.shape !== 'flake'); // the flakes that lie about are not tied in with an axe head
        const mid = centre(hull.map(q => ({ x: q[0], y: q[1] }))), cleft = things.concat(inHull(C => C.p.mat === 'reed' && C !== binder)).filter(C => isWood(C.p) && C.p.split >= TQ_SLIT).map(W => { const at = C => tqSeat(W.p, W.x, W.y, W.a, C.p), far = C => { const q = at(C); return Math.hypot(C.x - q[0], C.y - q[1]); },
          S = things.concat(live().filter(C => tqLight(C.p) && !things.includes(C) && !C.fixed && far(C) < 30 && Math.hypot(C.x - mid[0], C.y - mid[1]) < 60)).filter(C => tqSits(C.p, W.p) && far(C) < 60).sort((x, y) => far(x) - far(y) + (tqLight(x.p) - tqLight(y.p)) * 14)[0]; return S ? { W, S, q: at(S), light: tqLight(S.p) } : null; }).find(Boolean); // what lies in the split; between two that lie about as near, the heavy stone rather than the flake that made the split
        const feathers = inHull(C => C.p.mat === 'feather');
        if (cleft && cleft.light) { things = [cleft.W, cleft.S]; [cleft.S.x, cleft.S.y] = cleft.q; cleft.S.a = tqAhead(cleft.S.p, cleft.W.a, cleft.W.p.splitS || 1); }
        else if (cleft) { things = [cleft.S].concat(things.filter(C => C !== cleft.S && !tqStoneM(C.p))); [cleft.S.x, cleft.S.y] = cleft.q; cleft.S.a = tqLodge(cleft.S.p, cleft.S.a, cleft.W.a, cleft.W.p.splitS || 1); } // the stone goes into the split, and the wood is tied shut on it
        if (things.length === 1 && tqTip(things[0].p) > .15 && things[0].p.mass < .12) { const stem = inHull(C => C.p.mat === 'reed' && C !== binder)[0]; if (stem) things.unshift(stem); } // a light tip sits well on a light stem
        // feathers: on a stem or a handle they are tied along it, where they lie; by themselves they are strung side by side on the cord
        const deck = (p, C) => { const st = tqStemOf(p); if (!st) return null; const a = C.a + (st === p ? 0 : st.a || 0), o = st === p ? [C.x, C.y] : tqRot([[st.dx || 0, st.dy || 0]], C.a, C.x, C.y)[0], half = st.mat === 'reed' ? 60 : tqHalf(st), u = feathers.reduce((s, q) => s + (q.x - o[0]) * Math.cos(a) + (q.y - o[1]) * Math.sin(a), 0) / feathers.length, s = u < 0 ? -1 : 1, was = st.fl && st.fl.s === s ? st.fl.n : 0;
          return { st, fl: { n: Math.min(5, was + feathers.length), s, at: +clamp(Math.abs(u) / half, .3, .8).toFixed(2) } }; };
        if (feathers.length && !sheetB(binder)) { const lone = things.length ? things : inHull(C => C.p.mat === 'reed' && C !== binder), on = lone.length === 1 && !lone[0].p.kind && deck(lone[0].p, lone[0]);
          if (on) { const C = lone[0], used = [C, binder].concat(feathers), p = JSON.parse(JSON.stringify(C.p)); tqStemOf(p).fl = on.fl; for (const q of used) goneB(q, f); born1(Object.assign(p, { gone: 0, refs: [].concat(...used.map(q => tqRefs(q.p))), mass: C.p.mass + .004 * feathers.length }), C.x, C.y, C.a, f + 2);
            r.res = 'fletch'; r.ev.push({ f: f + 2, k: 'made', x: C.x, y: C.y }); if (tqFletch(p) && (tqShot(p) || p.mat === 'reed')) sign('fletch'); continue; }
          if (!lone.length) { const used = feathers.concat([binder]), [cx, cy] = centre(feathers); for (const q of used) goneB(q, f); born1({ src: 'tool', mat: 'tool', kind: 'plumes', n: feathers.length, q: clamp((.45 + .12 * feathers.length) * (.6 + .4 * steady), 0, 1), bind: .5, binder: binder.p.mat, refs: [].concat(...used.map(q => tqRefs(q.p))), mass: .02 + .004 * feathers.length, shape: 'whole', scars: [] }, cx, cy, 0, f + 2);
            r.res = 'plumes'; r.ev.push({ f: f + 2, k: 'made', x: cx, y: cy }); sign('plumes'); continue; } }
        // a frame that was tied before gets something to lay the load on: a mat or a hide, or sticks across
        const bare = things.find(C => C.p.kind === 'travois' && !C.p.over), on = bare && things.filter(C => C !== bare); if (bare && on.every(C => (TQ_MAT[C.p.mat] || {}).wood)) { const sheet = sheetB(binder) ? binder : inHull(C => C !== binder && (TQ_MAT[C.p.mat] || {}).sheet)[0];
          if (sheet || on.length) { const used = [bare, binder].concat(on, sheet && sheet !== binder ? [sheet] : []); for (const C of used) goneB(C, f);
            born1(Object.assign({}, bare.p, { gone: 0, over: sheet ? sheet.p.mat : 'stick', n: on.length, q: clamp(bare.p.q + (sheet ? .3 : .1 * Math.min(3, on.length)), .05, 1), refs: [].concat(...used.map(C => tqRefs(C.p))), mass: used.reduce((a, C) => a + C.p.mass, 0) }), bare.x, bare.y, bare.a, f + 2); r.res = 'travois'; r.ev.push({ f: f + 2, k: 'made', x: bare.x, y: bare.y }); continue; } }
        if (things.length < 2) { loose('oneTie'); continue; }
        let per = 0; for (let k = 0; k < hull.length; k++) { const a = hull[k], c = hull[(k + 1) % hull.length]; per += Math.hypot(c[0] - a[0], c[1] - a[1]); }
        const passes = Math.max(tqReversals(pts, 0), tqReversals(pts, 1)); // over and under again: two passes are one turn, also when the turns are spread along the poles
        const bm = binder.p, bs = bm.mat === 'cord' ? (bm.strength || .4) : (TQ_MAT[bm.mat].fibre || .4) * (TQ_MAT[bm.mat].tough || .5) * 1.4, wetB = bm.wet > .3 && (bm.mat === 'sinew' || bm.mat === 'hide') ? 1.3 : 1; // wet sinew and rawhide shrink as they dry: the tightest bindings
        const glue = live().some(C => C.p.molten && things.some(D => tqSAT(polyOf(C), polyOf(D)))) ? .25 : 0, pitch = live().find(C => C.p.mat === 'tar' && (tqSAT(polyOf(C), hull) || things.some(D => tqSAT(polyOf(C), polyOf(D)))));
        const bind = clamp(bs * wetB * clamp(Math.max(L / per / 3, passes / 10), .3, 1) * steady + glue + (pitch ? Math.min(.4, .12 + .35 * pitch.p.amt) : 0) + (cleft ? .15 + .15 * cleft.W.p.split : 0), .05, 1), [cx, cy] = centre(things);
        const two = rails(things), sheet = two && (sheetB(binder) ? binder : inHull(C => C !== binder && (TQ_MAT[C.p.mat] || {}).sheet)[0]); if (two && (sheet || two.across.length || two.lay.k !== 'side')) { dragged(two, sheet && sheet !== binder ? [sheet, binder] : [binder], sheet && sheet.p.mat, bm.mat, bind, f); sign('lash'); continue; }
        const parts = things.map(C => Object.assign({}, C.p, { dx: Math.round(C.x - cx), dy: Math.round(C.y - cy), a: C.a, scars: (C.p.scars || []).slice() }, cleft && C === cleft.S ? cleft.light ? {} : { set: 1 } : cleft && C === cleft.W ? { grip: 1 } : {}, t.oldAxe && (!t.councilV || tqAccepted(t)) && tqAxe(C.p) ? { ax: 1 } : {}));
        const reed = !cleft && parts.find(q => q.mat === 'reed'), tip = reed && parts.length === 2 && parts.find(q => q !== reed && tqTip(q) > .15 && q.mass < .12); if (tip) { const ux = Math.cos(reed.a), uy = Math.sin(reed.a), al = (tip.dx - reed.dx) * ux + (tip.dy - reed.dy) * uy; tip.dx = Math.round(reed.dx + al * ux); tip.dy = Math.round(reed.dy + al * uy); tip.a = tqAhead(tip, reed.a, al < 0 ? -1 : 1); } // laid on the end, in line with the stem
        const stemC = feathers.length && things.find(C => C.p === tqStemOf({ parts: things.map(q => q.p) })), dk = stemC && !sheetB(binder) && deck(stemC.p, stemC); if (dk) parts[things.indexOf(stemC)].fl = dk.fl;
        const all = things.concat([binder], pitch ? [pitch] : [], dk ? feathers : []); for (const C of all) goneB(C, f);
        born1({ src: 'tool', mat: 'tool', parts, bind, glue: pitch ? 2 : glue > 0 ? 1 : 0, binder: bm.mat, refs: [].concat(...all.map(C => tqRefs(C.p))), mass: things.reduce((a, C) => a + C.p.mass, 0), shape: 'whole', scars: [] }, cx, cy, 0, f + 2);
        r.res = 'tied'; sign('lash'); if (tqAxed({ mat: 'tool', parts }) && !tqAimed({ mat: 'tool', parts })) sign('haft'); { const T = { mat: 'tool', parts, bind, mass: .1 }; if (fmKind(T)) sign('till'); if (dk && tqFletch(T) && tqShot(T)) sign('fletch'); } r.ev.push({ f: f + 2, k: 'made', x: cx, y: cy }); continue; }
      if (gst.k === 'sew') { // a thread drawn back and forth over the edge where sheets meet makes one bigger sheet of them; something sharp makes the holes
        const binder = live().filter(C => { const M = TQ_MAT[C.p.mat] || {}; return M.fibre && M.soft && !M.sheet; }).map(C => [C, tqInside(pts[0], polyOf(C)) ? 0 : Math.hypot(C.x - pts[0][0], C.y - pts[0][1])]).sort((x, y) => x[1] - y[1]).filter(x => x[1] < 40 || hitsStroke(polyOf(x[0]), pts)).map(x => x[0])[0];
        const bored = live().filter(C => C.p.mat === 'bone' && C.p.shape !== 'splinter' && C.p.holes > 0 && hitsStroke(polyOf(C), pts)); if (binder && bored.length && !live().some(C => (TQ_MAT[C.p.mat] || {}).sheet && hitsStroke(polyOf(C), pts))) { string(binder, bored, f); continue; } // threaded one by one
        const sheets = live().filter(C => (TQ_MAT[C.p.mat] || {}).sheet && C.p.mat !== 'net' && hitsStroke(polyOf(C), pts)), rev = Math.max(tqReversals(pts, 0), tqReversals(pts, 1)), meets = sheets.length > 1 && sheets.every(C => sheets.some(D => D !== C && [[0, 0], [8, 0], [-8, 0], [0, 8], [0, -8]].some(([ox, oy]) => tqSAT(tqRot(C.shape, C.a, C.x + ox, C.y + oy), polyOf(D)))));
        const two = binder && rev >= 2 && sheets.length && rails(live().filter(C => (TQ_MAT[C.p.mat] || {}).wood && hitsStroke(polyOf(C), pts)));
        if (two) { dragged(two, sheets.concat([binder]), sheets[0].p.mat, binder.p.mat, clamp((binder.p.mat === 'cord' ? .5 + .5 * (binder.p.strength || .4) : tqFibre(binder.p)) * clamp(rev / 6, .4, 1) * steady, .05, 1), f); continue; }
        if (!binder || !meets || rev < 2) { r.res = r.res || 'loose'; r.ev.push({ f, k: 'loose', x: pts[0][0], y: pts[0][1] }); continue; }
        const eye = live().some(C => C.p.shape === 'splinter' && C.p.holes > 0 && C.p.point >= .4), awl = eye ? 1.3 : live().some(C => C.p.point >= .3 || C.p.mat === 'bone' || C.p.edge >= .3) || sheets.every(C => C.p.mat === 'mat') ? 1 : SEW.awl, bs = binder.p.mat === 'cord' ? .5 + .5 * (binder.p.strength || .4) : clamp(tqFibre(binder.p) * (TQ_MAT[binder.p.mat].tough || .5) * 1.3, .1, 1);
        const q = clamp(bs * clamp(rev / 6, .4, 1) * steady * awl, .05, 1), used = sheets.concat([binder]), [cx, cy] = centre(sheets), hide = sheets.some(C => C.p.mat === 'hide');
        // laid side by side, sheets become one bigger sheet. Laid one on the other and closed along the edge with fine stitches, they fit round a body
        const span = C => { const xs = polyOf(C).map(q => q[0]); return [Math.min(...xs), Math.max(...xs)]; }, onTop = sheets.length > 1 && sheets.every((C, n) => { if (!n) return true; const [a0, a1] = span(sheets[0]), [b0, b1] = span(C); return Math.min(a1, b1) - Math.max(a0, b0) > .6 * Math.min(a1 - a0, b1 - b0); });
        for (const C of used) goneB(C, f);
        if (pairB(sheets) && onTop && !eye) { bag(sheets, used, q, f); continue; } // one on the other, closed along the edge: a simple basket
        if (eye && onTop) { const S0 = sheets.find(C => C.p.mat === 'hide') || sheets[0], k0 = tqBase(S0.o.ref), gm = gmPlain(k0, gmLook(Object.assign({}, S0.p, { raw: k0 === 'hide' })) || 'skin'); born1({ src: 'tool', mat: 'tool', kind: 'clothes', gm, over: hide ? 'hide' : 'mat', q, bind: gmLasts(gm, q), binder: binder.p.mat, refs: [].concat(...used.map(C => tqRefs(C.p))), mass: used.reduce((a, C) => a + C.p.mass, 0), n: sheets.length, shape: 'whole', scars: [] }, cx, cy - 26, 0, f + 2);
          r.res = 'clothes'; r.ev.push({ f: f + 2, k: 'made', x: cx, y: cy - 26 }); sign('needle'); continue; }
        born1({ src: 'sewn', mat: hide ? 'hide' : 'mat', refs: [].concat(...used.map(C => tqRefs(C.p))), mass: used.reduce((a, C) => a + C.p.mass, 0), n: sheets.reduce((a, C) => a + (C.p.n || 1), 0), sewn: sheets.reduce((a, C) => a + (C.p.sewn || 1), 0), smoked: hide ? sheets.reduce((a, C) => a + (C.p.smoked || 0), 0) / sheets.length : 0, q, shape: 'whole', scars: [] }, cx, cy, 0, f + 2);
        r.res = 'sewn'; r.ev.push({ f: f + 2, k: 'made', x: cx, y: cy }); continue; }
      if (gst.k === 'dig') { // scraping at the ground leaves a hollow: a pointed stick digs deep, an edge less, bare hands least
        if (!pts.some(q => q[1] >= TQ_GY - 12)) { r.res = r.res || 'none'; continue; }
        const tool = Math.max(10, ...live().map(C => C.p.point > .3 ? 22 + 14 * C.p.point : (TQ_MAT[C.p.mat] || {}).stone && C.p.edge > .2 ? 18 : C.p.mat === 'bone' ? 16 : 0));
        const xs = pts.map(q => q[0]), hx = (Math.min(...xs) + Math.max(...xs)) / 2, w = clamp(Math.max(...xs) - Math.min(...xs) + 16, 26, 70), d = Math.round(Math.min(46, tool * (T >= 4 ? 1.5 : 1) * (ctx.wet ? 1.2 : 1) * (.7 + .3 * steady)));
        if (place === 'basin') { r.res = r.res || 'none'; continue; } // nobody digs in rock
        let H = { x: Math.round(hx), w: Math.round(w), d }; for (let n = holes.length - 1; n >= 0; n--) { const q = holes[n], a = Math.min(q.x - q.w / 2, H.x - H.w / 2), z = Math.max(q.x + q.w / 2, H.x + H.w / 2); if (oldWater || z - a >= q.w + H.w || z - a > 130) continue; H = { x: (a + z) / 2, w: z - a, d: Math.max(q.d, H.d) }; holes.splice(n, 1); } // dug into one another they are one hole
        for (let n = mounds.length - 1; n >= 0; n--) if (Math.abs(mounds[n].x - H.x) < (mounds[n].w + H.w) * .4) mounds.splice(n, 1); // what was covered there is dug up again
        holes.push(H); r.res = 'dig'; r.ev.push({ f: f + 2, k: 'dig', x: hx, y: TQ_GY, w, d }); continue; }
      if (gst.k === 'fill') { sowFill(r, pts, f, { place, holes, mounds, live: live(), water: bodies.filter(B => B.zone), polyOf, gone: goneB, lift: C => { C.y -= Math.max(0, Math.max(...polyOf(C).map(q => q[1])) - TQ_GY); C.lifted = 1; } }); continue; } } // the earth is pushed back (sow.js)
    pools(); // a hole that was just dug takes the water in
    // fire: what lies in the embers or hangs over them changes with time; a fire in a pit holds its heat better
    const srcs = live().filter(C => C.p.mat === 'fire' || C.p.flame);
    // oily bark that gets hot where no air comes in does not burn: in a hole or under a pot, with something over it that does not burn, near the embers
    const ext = C => { const P = polyOf(C), xs = P.map(q => q[0]), ys = P.map(q => q[1]); return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]; }, shutIn = new Set(), tarred = [];
    for (const C of srcs.length ? live() : []) { if (!(TQ_MAT[C.p.mat] || {}).tar || C.p.flame) continue; if (!oldWater && bodies.some(W => W.zone && !W.gone && (W.pot ? C.in === W.pot : tqKeeps(W.pool) !== 'flat' && !C.in && tqSAT(polyOf(C), polyOf(W))))) continue; /* under water it only steeps */ const [x0, x1, y0, y1] = ext(C), hole = holes.find(h => h.d >= 8 && Math.abs(C.x - h.x) < h.w / 2 && y1 > TQ_GY), pit = !!hole, lids = live().filter(D => { const M = TQ_MAT[D.p.mat] || {}; if (D === C || !(M.clay || M.stone && D.p.mat !== 'bone') || !(pit || M.clay)) return false; /* on flat ground only clay closes round it */ const e = ext(D); return e[2] < y0 + 3 && e[3] > y0 - 16; });
      let open = 0; for (let k = 0; k < 10; k++) { const x = x0 + (x1 - x0) * (k + .5) / 10; if (!lids.some(D => { const e = ext(D); return x >= e[0] - 2 && x <= e[1] + 2; })) open++; } if (!lids.length || open > 3) continue;
      const S = srcs.find(S => { const e = ext(S); return e[0] < x1 && e[1] > x0 && e[3] > y0 - 48 && e[2] < y1 + 30; }); if (!S) continue; for (const D of lids) shutIn.add(D); shutIn.add(C); const X = 2.5 * T * (S.p.mat === 'fire' ? 1 : .5); C.p.sweat = (C.p.sweat || 0) + X;
      if (C.p.sweat < 8) { r.res = r.res || 'smoke'; r.ev.push({ f: FE + 6, k: 'smoke', x: C.x, y: TQ_GY - 8 }); } else tarred.push([C, .5 * (hole && hole.d >= 14 ? 1 : .7) * clamp(.25 + C.p.sweat / 32, 0, 1) * (1 - .1 * open) * (.7 + .3 * steady)]); }
    const drip = (L, x, y, f) => { const amt = L.reduce((a, q) => a + q[1], 0); for (const [C] of L) goneB(C, f); born1({ src: 'birchbark', mat: 'tar', amt: +amt.toFixed(3), q: clamp(amt, 0, 1), refs: [].concat(...L.map(([C]) => tqRefs(C.p))), mass: .02 + .1 * amt, shape: 'whole', scars: [] }, x, y, 0, f + 2); r.res = 'tar'; r.ev.push({ f: f + 2, k: 'made', x, y }); sign('tar'); };
    if (tarred.length) drip(tarred, tarred[0][0].x, tarred[0][0].y - 8, FE + 16);
    // water in a pot over the fire: fired clay bears it and the water gets hot, raw clay splits and lets it all go
    const spill = (W, f, x, y) => { if (W.gone) return; W.p.left = 0; W.p.gone = 1; W.gone = 1; r.ev.push({ f, k: 'gone', on: W.p.id }, { f, k: 'drain', x, y }); };
    const pourOut = (V, f) => { for (const W of bodies) if (W.zone && W.pot === V) spill(W, f, V.x, V.y + 8); for (const C of solid) if (C.in === V) C.in = null; };
    for (const V of live()) { if (oldWater || !bodies.some(W => W.zone && !W.gone && W.pot === V)) continue; if (!tqBowl(V.p, V.x, V.y, V.a)) { pourOut(V, FE); r.res = 'spill'; continue; } // tipped over
      const P = polyOf(V), xs = P.map(q => q[0]), low = Math.max(...P.map(q => q[1])); let X = 0, inn = false; for (const S of srcs) { if (S === V) continue; const SP = polyOf(S), sx = SP.map(q => q[0]), sy = SP.map(q => q[1]), pow = S.p.mat === 'fire' ? 1 : .5, on = !!tqSAT(tqRot(V.shape, V.a, V.x, V.y + 3), SP); if (on || (Math.max(...xs) > Math.min(...sx) - 8 && Math.min(...xs) < Math.max(...sx) + 8 && low < Math.min(...sy) + 4 && low > Math.min(...sy) - 70)) { const q = (on ? 3 : 1) * T * pow; if (q > X) { X = q; inn = on; } } }
      if (X <= 0) continue; if (V.p.mat !== 'clay') { if (inn) pourOut(V, FE + 8); continue; } shutIn.add(V);
      if (!V.p.fired) { V.p.cracked = 1; V.p.shape = 'cracked'; r.ev.push({ f: FE + 6, k: 'crack', on: V.p.id, x: V.x, y: V.y }, { f: FE + 8, k: 'hiss', x: V.x, y: low }); pourOut(V, FE + 7); r.res = 'potcrack'; continue; }
      for (const W of bodies) if (W.zone && !W.gone && W.pot === V) { const Q = clamp(X / 4, 0, 2); W.p.warm = (W.p.warm || 0) + Q; if (X >= 3) { W.p.boil = (W.p.boil || 0) + Q; r.res = 'boil'; r.ev.push({ f: FE + 4, k: 'boil', on: W.p.id, x: V.x, y: W.pool.top }); } else { r.res = r.res || 'steam'; r.ev.push({ f: FE + 4, k: 'steam', x: V.x, y: W.pool.top }); } } }
    for (const C of live()) { if (C.p.mat === 'fire' || C.in || shutIn.has(C)) continue; const p = C.p, M = TQ_MAT[p.mat] || {}, PC = polyOf(C), ys = PC.map(q => q[1]), xs = PC.map(q => q[0]); let X = 0, inn = false;
      for (const S of srcs) { if (S === C) continue; const SP = polyOf(S), sx = SP.map(q => q[0]), sy = SP.map(q => q[1]), pow = (S.p.mat === 'fire' ? 1 : .5) * (S.p.mat === 'fire' && S.y > TQ_GY + 4 ? 1.3 : 1);
        if (tqSAT(tqRot(C.shape, C.a, C.x, C.y + 3), SP)) { if (3 * T * pow > X) { X = 3 * T * pow; inn = true; } }
        else if (Math.max(...xs) > Math.min(...sx) - 8 && Math.min(...xs) < Math.max(...sx) + 8 && Math.max(...ys) < Math.min(...sy) + 4 && Math.max(...ys) > Math.min(...sy) - 70 && T * pow > X) { X = T * pow; inn = false; } }
      if (p.kind === 'torch') { const h = tqTorchHead(p, C.x, C.y, C.a), S = srcs.find(S => { const e = ext(S); return S !== C && h[0] > e[0] - 8 && h[0] < e[1] + 8 && h[1] > e[2] - 26 && h[1] < e[3] + 8; }); // only its head takes the fire
        if (S && !p.flame) { p.flame = p.lit = p.fromFire = 1; r.res = 'catch'; r.ev.push({ f: FE + 8, k: 'flame', on: p.id }); sign('torch'); } continue; }
      if (X <= 0) continue; const fh = FE + Math.round(Math.min(20, 3 * X)), at = [(Math.min(...xs) + Math.max(...xs)) / 2, Math.min(...ys)];
      if (M.clay && inn && (p.wet || 0) > .4 && !p.fired) { p.cracked = 1; p.shape = 'cracked'; r.res = 'crack'; r.ev.push({ f: fh, k: 'crack', on: p.id, x: at[0], y: at[1] }); continue; } // wet clay bursts in the fire
      if (p.wet > 0) { const dry = Math.min(p.wet, X * .35); p.wet -= dry; X -= dry / .35; r.ev.push({ f: FE, k: 'steam', x: at[0], y: at[1] }); if (X <= 0) { r.res = r.res || 'steam'; continue; } }
      if (p.vs && inn && M.clay && !p.fired && vsCracks(p, vsFacts(p.vs, p.mass))) { p.cracked = 1; p.shape = 'cracked'; r.res = 'crack'; r.ev.push({ f: fh, k: 'crack', on: p.id, x: at[0], y: at[1] }); continue; } // walls too thin, or too thick and still damp inside
      if (M.clay) { if (inn) { p.fire = (p.fire || 0) + X; if (p.fire >= 10 && !p.fired && ceramic) { p.fired = 1; r.res = 'fired'; r.ev.push({ f: fh, k: 'fired', on: p.id }); } else if (!p.fired) { p.dried = 1; if (p.fire >= 10) r.res = 'lowfire'; else r.res = r.res || 'dried'; r.ev.push({ f: fh, k: 'dried', on: p.id }); } /* a camp fire only dries it: it takes the heat of a built kiln to turn clay to stone */ } else if (!p.dried) { p.dried = 1; r.res = r.res || 'dried'; r.ev.push({ f: fh, k: 'dried', on: p.id }); } continue; }
      if (M.resin) { if (inn && X >= 3) { p.flame = 1; p.fromFire = 1; r.ev.push({ f: fh, k: 'flame', on: p.id }); } else { p.molten = 1; r.res = r.res || 'melt'; r.ev.push({ f: fh, k: 'melt', on: p.id }); } continue; }
      if (M.stone) { if (inn) { p.hot = Math.max(p.hot || 0, X); if (p.mat === 'flint' && X >= 3) { p.shape = 'chunk'; p.edge = Math.max(p.edge || 0, .3); p.crazed = 1; r.res = 'crack'; r.ev.push({ f: fh, k: 'crack', on: p.id, x: at[0], y: at[1] }); } else { r.res = r.res || 'hot'; r.ev.push({ f: fh, k: 'hot', on: p.id }); } }
        else if (p.mat === 'flint') { p.treat = clamp((p.treat || 0) + X * .15, 0, 1); r.res = r.res || 'treat'; r.ev.push({ f: fh, k: 'treat', on: p.id }); } continue; } // flint warmed slowly over a fire flakes more cleanly
      if (p.mat === 'root' || p.mat === 'seed') { p.roast = 1; r.res = r.res || 'roast'; r.ev.push({ f: fh, k: 'roast', on: p.id }); continue; }
      if (p.mat === 'hide' && !inn) { p.smoked = clamp((p.smoked || 0) + X * .1, 0, 1); r.res = r.res || 'smoked'; r.ev.push({ f: fh, k: 'smoked', on: p.id }); continue; }
      if (M.wood && !inn) { p.hardened = clamp((p.hardened || 0) + X * .12, 0, 1); r.res = r.res || 'harden'; r.ev.push({ f: fh, k: 'harden', on: p.id }); continue; } // a point held over the embers dries hard
      if (p.mat === 'fat' || p.mat === 'tar') { r.res = r.res || 'melt'; r.ev.push({ f: fh, k: 'melt', on: p.id }); continue; }
      if (inn && M.tar && !p.flame) { const cold = live().find(D => D !== C && (TQ_MAT[D.p.mat] || {}).stone && D.p.mat !== 'bone' && tqSAT(tqRot(D.shape, D.a, D.x, D.y).map(([x, y]) => [D.x + (x - D.x) * 1.3, D.y + (y - D.y) * 1.3]), PC)); if (cold) { drip([[C, .07]], cold.x, cold.y - 14, fh); r.ev.push({ f: FE, k: 'smoke', x: at[0], y: at[1] }); continue; } } // it burns, but a little of the smoke settles on the stone beside it
      if (inn && (M.tinder || M.fuel || M.wood || M.soft) && !p.flame) { p.flame = 1; p.fromFire = 1; p.heat = 3; r.res = r.res === 'flame' ? 'flame' : 'catch'; r.ev.push({ f: fh, k: 'flame', on: p.id });
        if ((M.fuel || 0) < .3 && X >= 3) { p.ash = 1; goneB(C, fh + 6); } } } // a brand keeps burning; grass and cord flare and are gone
    // water: what lies in it soaks it up, embers die, hot stones crack, unfired clay slumps
    for (const W of bodies.filter(B => B.zone)) { if (W.gone) continue; const WP = polyOf(W), keeps = oldWater ? 'hold' : tqKeeps(W.pool), Tw = keeps === 'hold' ? T : Math.min(T, keeps === 'seep' ? 4 : 1), inW = C => C.p.mat !== 'fire' && (W.pool.pot ? C === W.pot || C.in === W.pot : !C.in && !!(tqSAT(polyOf(C), WP) || (C.p.hot > 1.5 && tqInFire(polyOf(C), WP)))), weak = [];
      for (const C of live()) { if (W.gone) break; if (!inW(C) || (C === W.pot && !(C.p.mat === 'clay' && !C.p.fired))) continue; const p = C.p, M = TQ_MAT[p.mat] || {}, fw = C.wetAt ? C.wetAt + 1 : FE + 4;
        if (p.flame || p.ember || p.heat) { p.flame = p.ember = 0; p.heat = 0; r.res = 'out'; r.ev.push({ f: fw, k: 'hiss', on: p.id, x: C.x, y: C.y }); r.ev.push({ f: fw, k: 'heat', on: p.id, h: 0 }); }
        if (p.hot > 1.5 && tqStoneM(p)) { // the heat of the stone goes into the water, and it boils round it: longer in the fire, more heat. A river stone bears it once, the next time it bursts; flint bursts at once
          if (keeps === 'flat') { p.hot = 0; r.ev.push({ f: fw, k: 'hiss', on: p.id, x: C.x, y: W.pool.top - 2 }); continue; } // a puddle is gone in a puff of steam
          const Q = 1 + clamp((p.hot - 3) / 9, 0, 1); p.hot = 0; p.dips = (p.dips || 0) + 1; W.p.warm = (W.p.warm || 0) + Q; W.p.boil = (W.p.boil || 0) + Q; if (!['brew', 'fat'].includes(r.res)) r.res = 'boil';
          r.ev.push({ f: fw, k: 'hiss', on: p.id, x: C.x, y: W.pool.top - 2 }, { f: fw + 2, k: 'boil', on: W.p.id, x: C.x, y: W.pool.top });
          if (p.mat !== 'cobble' || p.dips > 1) { p.shape = 'chunk'; p.edge = Math.max(p.edge || 0, .2); r.ev.push({ f: fw + 2, k: 'crack', on: p.id, x: C.x, y: C.y }); } continue; }
        if (M.clay && !p.fired && (p.shape === 'pot' || p.shape === 'tube') && T >= 4) { p.shape = 'whole'; delete p.vs; r.res = 'slump'; r.ev.push({ f: fw, k: 'slump', on: p.id }); if (C === W.pot) { pourOut(C, fw + 2); break; } }
        const bit = tqBitter(p); if (bit) { const hot = W.p.warm || (keeps !== 'flat' && live().some(D => tqStoneM(D.p) && D.p.hot > 1.5 && inW(D))); if (keeps !== 'flat' && ((Tw >= 4 && hot) || (Tw >= 12 && bit.cold))) { W.p.brew = 1; C.p.gone = 1; C.gone = 1; spent.push(...tqRefs(p)); r.res = 'brew'; r.ev.push({ f: fw + 6, k: 'gone', on: p.id }, { f: fw + 6, k: 'brew', on: W.p.id }); sign(bit.k); } else weak.push(hot ? 'weakTime' : 'weakHeat'); continue; } // what is in the bark goes into the water: soon when it is hot, and out of willow also in cold water, slowly
        const was = p.wet || 0; p.wet = Math.min(1, was + (M.absorb || 0) * Tw * .3); if (M.clay) { p.dried = 0; }
        if (M.ret && !p.retted) { p.soakT = (p.soakT || 0) + Tw; if (p.soakT >= 12) { p.retted = 1; r.res = 'ret'; r.ev.push({ f: fw + 6, k: 'ret', on: p.id }); } } // the stems rot soft in the water and the threads loosen
        if (p.wet > was + .05) { r.res = r.res || 'soak'; r.ev.push({ f: fw, k: 'soak', on: p.id }); } }
      // hot water draws the fat out of bones: broken ones give it up, whole ones keep most of it
      const heat = W.p.warm || 0, bones = heat ? live().filter(C => C.p.mat === 'bone' && !C.p.holes && !(C.p.point >= .5) && inW(C)) : []; if (bones.length) fat: {
      const got = bones.filter(C => C.p.shape !== 'splinter').reduce((a, C) => a + (C.p.shape === 'broken' ? 1 : .2), 0) * Math.min(1, heat / 3) * Math.min(1, Tw / 4); if (got < .15) { if (!W.p.boil) r.res = 'steam'; r.ev.push({ f: FE + 6, k: 'steam', x: W.x, y: W.pool.top - 2 }); break fat; }
      for (const C of bones) goneB(C, FE + 14); born1({ src: 'bone', mat: 'fat', q: clamp(got / bones.length, .05, 1), refs: [].concat(...bones.map(C => tqRefs(C.p))), mass: .05 * got, shape: 'whole', scars: [] }, W.x, W.pool.top - 3, 0, FE + 16); r.born[r.born.length - 1].float = 1; /* it swims on the water */ r.res = 'fat'; r.ev.push({ f: FE + 16, k: 'made', x: W.x, y: W.pool.top - 3 }); sign('fatBoil'); }
      if (weak.length && !['brew', 'fat', 'slump'].includes(r.res)) r.res = weak.includes('weakTime') ? 'weakTime' : 'weakHeat';
      // and where nothing holds it, the water goes its way
      if (W.gone || keeps === 'hold') continue; const gone = keeps === 'flat' ? 1 : .12 * T; W.p.left = +Math.max(0, (W.p.left == null ? 1 : W.p.left) - gone).toFixed(3); if (W.p.left > .08) continue; const lost = W.pool, dry = keeps === 'flat' && tqRock(place) ? 'spread' : 'seep';
      spill(W, FE + 12, lost.x, lost.bot); if (!['brew', 'fat', 'slump', 'potcrack', 'ret', 'lined', 'fired'].includes(r.res) || keeps === 'flat') r.res = ['brew', 'fat', 'potcrack', 'fired', 'flame'].includes(r.res) ? r.res : dry; }
    along(); // where everything ends up (loose things settle again)
    const fin = r.frames[r.frames.length - 1].map((q, k) => bodies[k].zone || bodies[k].in || bodies[k].lifted ? [bodies[k].x, bodies[k].y, bodies[k].a] : q);
    r.end = bodies.map((B, k) => ({ ref: B.o.ref, x: B.fly ? clamp(fin[k][0], 40, TQ_PW - 40) : fin[k][0], y: fin[k][1], a: fin[k][2], gone: B.gone ? 1 : 0 }));
    r.post = {}; for (const B of bodies) r.post[B.o.ref] = Object.assign({}, B.p, { scars: (B.p.scars || []).slice() });
    const endPolys = tqStatics(place, holes).map(x => x.poly).concat(bodies.filter(B => !B.air && !B.zone && !B.in && !B.gone).map(B => tqRot(tqShape(B.p), fin[bodies.indexOf(B)][2], fin[bodies.indexOf(B)][0], fin[bodies.indexOf(B)][1])));
    for (const nb of r.born) { const o = { ref: nb.p.id, x: clamp(nb.x, 20, TQ_PW - 20), y: Math.min(nb.y, TQ_GY - 30), a: nb.a }; if (nb.e) o.y = nb.y; if (!nb.float) tqSettle(o, tqShape(nb.p), endPolys); nb.x = o.x; nb.y = o.y; r.post[nb.p.id] = Object.assign({}, nb.p, { scars: [] }); r.end.push(o); endPolys.push(tqRot(tqShape(nb.p), o.a, o.x, o.y)); }
    r.holes = holes.slice(); r.mounds = mounds.slice(); r.res = r.res || (bodies.some(B => B.held) || (st.g && st.g.length) || (bodies.some(B => B.p.mat === 'fire') && bodies.length > 1) ? 'none' : 'empty');
  });
  const pieces = Object.values(inPlay).concat(Object.values(born)), prods = [];
  for (const p of pieces) { if (p.gone || (p.was && p.was === tqLook(p))) continue; const M = TQ_MAT[p.mat] || {}; // a made thing that was only used is no new thing
    if (M.stone && p.mat !== 'find' && p.mat !== 'pyrite' && p.shape !== 'whole' && p.edge >= .2) prods.push(p); else if ((M.wood && (p.point >= .3 || p.hardened >= .3)) || p.fl) prods.push(p);
    else if (['cord', 'mat', 'net', 'basket', 'tool'].includes(p.mat) || (p.mat === 'clay' && (p.shape === 'pot' || p.shape === 'tube' || p.fired) && !p.cracked) || (p.mat === 'bone' && (p.shape === 'splinter' ? p.point >= .5 || p.holes : p.holes >= 2)) || (p.mat === 'resin' && p.molten && !p.flame) || (p.mat === 'hide' && (p.smoked >= .3 || p.sewn > 1 || p.tar)) || p.mat === 'tar' || p.mat === 'fat') prods.push(p); }
  // the last thing that came to be is what it was all for: the needle, not the flake that made its hole; a stone is what it is from the blow that made it
  const last = p => p.holes >= 2 || p.shape === 'splinter' ? 1 : 0, since = p => { let n = 0, was = null; log.forEach((r, i) => { const q = r.post[p.id], w = q ? tqProdName(q) : null; if (w !== was) { if (w) n = i; was = w; } }); return n; };
  if (prods.length > 1) { const made = new Map(prods.map(p => [p, since(p)])); prods.sort((x, y) => last(x) - last(y) || ((TQ_MAT[x.mat] || {}).stone && (TQ_MAT[y.mat] || {}).stone ? tqAxe(x) - tqAxe(y) /* flakes come off on the way to an axe head */ : made.get(x) - made.get(y))); }
  const fire = pieces.some(p => p.flame && !p.fromFire); // flame that was made, not taken from a fire that already burned
  return { log, pieces, prods, fire, uses, spent, sown: sowResult(mounds, pieces), signs: [...new Set([].concat(...log.map(r => r.sg)))], ok: fire || prods.length > 0 };
}
// what a made thing is good for, from its shape and stuff (the same rules as the hands-on bench)
function tqGood(p) { const out = {}, M = TQ_MAT[p.mat] || {}; if (p.vs) return p.cracked ? {} : vsGood(p);
  if (p.shape === 'splinter') return { sew: Math.round(p.holes ? 55 + 45 * p.point : 45 * p.point), pierce: Math.round(12 * p.point) };
  if (p.kind === 'bow') return { launch: Math.round(100 * p.q) }; if (p.kind === 'clothes' || p.kind === 'bag') return gmGood(p);
  if (p.mat === 'bone' && p.holes >= 2) return { music: Math.min(85, 45 + 12 * p.holes) }; // each hole is one more note
  if (p.kind === 'torch') return { light: p.lit ? Math.round(100 * p.q) : 0 }; if (p.kind === 'fishtrap') return { trap: Math.round(100 * p.q) }; if (p.mat === 'tar') return { bind: Math.round(Math.min(80, 100 * p.amt)) }; if (p.mat === 'fat') return { feed: Math.round(70 * p.q) };
  if (p.kind === 'travois') return { haul: Math.round(100 * p.q) }; if (p.kind === 'drum') return { music: Math.round(45 + 45 * p.q) }; if (p.kind === 'beads') return { adorn: Math.round(80 * p.q) }; if (p.kind === 'plumes') return { adorn: Math.round(90 * p.q) }; if (p.kind === 'bellows') return { blow: Math.round(40 + 55 * p.q) }; if (p.mat === 'clay' && p.shape === 'tube') return { blow: p.fired ? 45 : 30 };
  if (M.stone) { const hand = clamp(1 - Math.abs(p.mass - .45) / .6, 0, 1), round = p.shape === 'whole' ? 1 : .4;
    out.cut = Math.round(100 * p.edge * clamp(p.mass / .03, .3, 1)); out.scrape = Math.round(85 * p.edge); out.pound = Math.round(100 * hand * round * M.tough);
    out.chop = Math.round(100 * p.edge * clamp(p.mass / .5, 0, 1) * .8); if (p.knf) { out.cut = Math.round(Math.min(100, out.cut * (1 + .25 * p.knf.saw))); out.chop = Math.max(out.chop, Math.round(42 * p.knf.saw * p.edge)); out.pierce = Math.round(18 * p.edge * p.knf.pt); } out.throw = Math.round(60 * clamp(1 - Math.abs(p.mass - .3) / .5, 0, 1)); }
  if (M.wood) { const h = p.hardened || 0; out.dig = Math.round((30 + 50 * p.point) * (1 + .3 * h)); out.pierce = Math.round(60 * p.point * clamp(p.len / .3, 0, 1) * (1 + .5 * h)); out.throw = Math.round(20 * clamp(p.len / .3, 0, 1)); const s = tqShot(p); if (s) out.shot = s; else if (p.fl) out.adorn = Math.round(25 + 9 * Math.min(5, p.fl.n)); }
  if (p.mat === 'cord') out.bind = Math.round(100 * (p.strength || .3));
  if (p.mat === 'mat') out.cover = Math.round(75 * (p.q || .4)); if (p.mat === 'net') out.net = Math.round(85 * (p.q || .4)); if (p.mat === 'basket') out.contain = Math.round(80 * (p.q || .4));
  if (p.mat === 'clay') out.contain = p.shape === 'pot' ? (p.fired ? 85 : 25) : 0; if (p.mat === 'resin' && p.molten) out.bind = 35; if (p.mat === 'hide') out.cover = Math.round(Math.min(100, 55 + 40 * (p.smoked || 0) + (p.sewn > 1 ? 25 * (p.q || .4) : 0)));
  if (p.mat === 'tool' && p.parts) { // what tied-together things do: a head on a handle chops, pierces or pounds; how firmly it is tied sets how hard it can be used
    const shot = tqShot(p), light = p.parts.some(q => q.mat === 'reed') ? .3 : 1, wd = p.parts.filter(q => (TQ_MAT[q.mat] || {}).wood || q.mat === 'reed').sort((x, y) => (y.len || 0) - (x.len || 0))[0], heads = p.parts.filter(q => (TQ_MAT[q.mat] || {}).stone || q.mat === 'bone'), bind = p.bind || .3;
    if (wd && heads.length) { const half = Math.min(220, wd.len * 145) / 2, c = Math.cos(wd.a || 0), sn = Math.sin(wd.a || 0), handle = clamp(wd.len / .6, .3, 1.4);
      for (const h of heads) { const F = h.knf, ahead = tqAxe(h) && !h.ax && tqHeadTurn(h, wd) < Math.PI / 4, along = Math.abs(((h.dx || 0) - (wd.dx || 0)) * c + ((h.dy || 0) - (wd.dy || 0)) * sn), end = clamp((along / half - .3) / .5, 0, 1);
        out.chop = Math.max(out.chop || 0, Math.round(110 * (h.edge || 0) * clamp(h.mass / .4, .15, 1) * handle * bind * (.5 + .5 * end) * (ahead ? .2 : 1))); if (F && F.saw) out.cut = Math.max(out.cut || 0, Math.round(110 * h.edge * bind)), out.chop = Math.max(out.chop, Math.round(60 * F.saw * h.edge * bind));
        out.pierce = Math.max(out.pierce || 0, Math.round(95 * light * (h.mat === 'bone' ? tqTip(h) : h.edge || 0) * (h.shape === 'flake' || h.shape === 'splinter' ? 1 : ahead ? 1.05 : .4) * (F ? (.55 + .55 * F.pt) * (1 + .12 * F.barb + .08 * F.foot) : 1) * handle * bind * end)); /* hooks keep a fish or a deer from slipping off */
        out.pound = Math.max(out.pound || 0, Math.round(100 * clamp(h.mass / .6, 0, 1) * (h.shape === 'whole' ? 1 : .6) * handle * bind * (.4 + .6 * end) * (ahead ? .3 : 1))); }
      if (out.pierce > 20) out.throw = Math.round(55 * handle * bind); if (shot) out.shot = shot; }
    else if (p.parts.filter(q => (TQ_MAT[q.mat] || {}).wood).length >= 2) out.build = Math.round(60 * bind);
    if (fmKind(p)) { const firm = .45 + .55 * bind; out.dig = Math.round(95 * firm); delete out.build; for (const c of ['pound', 'pierce', 'chop', 'throw']) if (out[c]) out[c] = Math.round(Math.min(out[c], out.dig * .5)); } } // made for the ground (farm.js)
  return out; }
const tqTight = p => (p.tar || 0) >= .5; // enough tar on it to keep water out
function tqProdName(p) { if (p.mat === 'tar') return 'Birch tar'; if (p.mat === 'fat') return 'Bone fat'; if (tqTight(p)) return p.mat === 'hide' ? 'Tarred hide' : p.mat === 'mat' ? 'Tarred mat' : 'Tarred basket'; if (p.vs) return vsName(p); const S = p.mat === 'flint' ? 'Flint' : p.mat === 'cobble' ? 'Cobble' : 'Stone';
  if (p.mat === 'cord') return (p.ply || 1) >= 3 ? 'Three-ply rope' : (p.ply || 1) === 2 ? 'Two-ply cord' : (p.strength || 0) > .5 ? 'Strong cord' : (p.strength || 0) > .25 || p.good ? 'Cord' : 'Weak cord'; if (p.mat === 'mat') return p.sewn > 1 ? 'Stitched mat' : 'Woven mat'; if (p.mat === 'net') return 'Net'; if (p.mat === 'basket') return 'Basket';
  if (p.shape === 'splinter') return p.holes ? 'Bone needle' : 'Bone awl'; if (p.kind === 'bow') return p.over === 'pole' ? 'Long bow' : 'Short bow'; if (p.kind === 'clothes' || p.kind === 'bag') return gmName(p);
  if (p.kind) return { torch: p.lit ? 'Torch' : 'Unlit torch', travois: 'Dragged frame', fishtrap: 'Fish trap', drum: 'Hide drum', beads: p.n > 1 ? 'String of bone beads' : 'Bone pendant', plumes: p.n > 2 ? 'Feather headdress' : 'Feather pendant', bellows: 'Hide bellows' }[p.kind]; if (p.mat === 'bone' && p.holes >= 2) return 'Bone flute';
  if (p.mat === 'clay' && p.shape === 'tube') return p.fired ? 'Fired clay pipe' : 'Clay pipe'; if (p.mat === 'clay') return p.fired ? 'Fired pot' : 'Clay pot'; if (p.mat === 'resin') return 'Melted resin'; if (p.mat === 'hide') return p.sewn > 1 ? 'Stitched hide' : 'Smoked hide';
  if (p.mat === 'tool' && p.parts && knOf(p)) { const K = knKind(knOf(p).knf); if (K === 'barb' && tqShot(p)) return 'Barbed arrow' + (tqFletch(p) ? ' with feathers' : ''); if (K === 'barb' && tqGood(p).pierce >= 12) return 'Harpoon'; if (K === 'saw' && !tqShot(p) && !tqAimed(p)) return 'Toothed knife'; }
  if (p.mat === 'tool' && tqShot(p)) return (p.parts.some(q => q.mat === 'bone') ? 'Bone-tipped arrow' : 'Stone-tipped arrow') + (tqFletch(p) ? ' with feathers' : ''); if (p.mat === 'reed' && p.fl) return 'Feathered shaft'; if ((TQ_MAT[p.mat] || {}).wood && p.fl) return tqShot(p) ? 'Feathered arrow' : 'Feathered staff';
  if (p.mat === 'tool') { const g = tqGood(p), top = Object.entries(g).sort((x, y) => y[1] - x[1])[0]; const K = fmKind(p); if (K) return { hoe: 'Bone hoe', spade: 'Bone shovel', pick: 'Pickaxe' }[K]; if (tqAimed(p)) return 'Tipped spear'; if (tqAxed(p) && g.chop >= 15) return 'Hafted axe'; if (top && top[0] === 'pound' && (p.parts || []).some(q => q.set)) return 'Stone maul'; return { chop: 'Hafted axe', pierce: 'Tipped spear', pound: 'Hafted hammer', build: 'Tied frame', throw: 'Tipped spear' }[top && top[1] > 0 ? top[0] : ''] || 'Tied bundle'; }
  if ((p.mat === 'stick' || p.mat === 'pole') && p.hardened >= .3 && p.point >= .3) return p.mat === 'pole' ? 'Fire-hardened spear' : 'Fire-hardened point';
  if (p.knf) return knName(p); if (p.shape === 'flake') return p.thin > .7 ? `Thin ${S.toLowerCase()} flake` : `${S} flake`; if (tqAxe(p)) return 'Hand axe'; if (p.shape === 'core') return p.mat === 'cobble' ? 'Cobble chopper' : 'Flint core';
  if (p.shape === 'half' || p.shape === 'chunk') return `Sharp ${S.toLowerCase()} chunk`; if (p.shape === 'pointed') return p.mat === 'pole' ? 'Pointed pole' : 'Pointed stick'; if (p.hardened >= .3) return 'Hardened stick'; return S; }
const TQ_NAMES = {}; // skill key -> what the method does, for messages
function tqName(k) { return TQ_NAMES[k] || 'work a method'; }
const tqLabelOf = p => 'make ' + tqProdName(p).toLowerCase().replace(/^(thin |sharp )/, '').replace(/s?( with feathers)?$/, 's$1').replace(/ss$/, 'sses').replace(/torchs$/, 'torches').replace(/knifes$/, 'knives');
function tqLabel(b, t) { const ideal = tqSim(b, t, { ideal: true }); return ideal.fire ? 'make fire' : ideal.prods.length ? tqLabelOf(ideal.prods[ideal.prods.length - 1]) : 'a method'; }
const tqKey = (t, p) => 'tq' + t.id + '_' + String(p.id).replace(/[^a-z0-9]/gi, '') + (p.vs ? 'v' + tqSeedOf(JSON.stringify([p.vs, p.n])).toString(36) + (p.fired ? 'f' : '') + (tqTight(p) ? 't' : '') : p.gm ? 'g' + tqSeedOf(JSON.stringify(p.gm)).toString(36) : p.kind === 'plumes' ? 'pl' + p.n : (q => q && q.fl ? 'fl' + q.fl.n + (tqFletch(p) ? 'w' : '') : '')(tqStemOf(p))) + (q => q ? 'k' + q.kd + { saw: 'a', barb: 'b', point: 'p', shape: 'h' }[knKind(q.knf)] : '')(knOf(p)) + (tqAimed(p) ? 's' : '') + (p.parts && fmKind(p) ? fmKind(p)[0] + 'g' : '') + (p.lit ? 'l' : ''); // every drawn shape is a thing of its own, also when the drawing is changed later
// ---------------------------------------------------------------- doing it for real: pieces are taken from the heaps, things come out
function tqMissing(b, t) { const u = tqSim(b, t, { ideal: true }).uses; return Object.keys(u).filter(k => tqHave(b, k) < u[k]); }
function tqApply(R, b, t, out, who) {
  // every heap piece used goes once: tinder that caught, crushed roots, and everything that went into what was made
  const used = new Set(), take = ref => { if (used.has(ref) || ref.startsWith('o:') || ref === 'air') return 0; used.add(ref); const k = tqBase(ref); if (k === 'fire' || k === 'water' || k === 'arm') return 0;
    if (k.startsWith('f:')) { useFind(R, b, k.slice(2), 1); return 0; } if (k === 'food:roots') { const c = Math.min(TQ_ROOT_C, b.food.roots || 0); b.food.roots -= c; b.foodC -= c; R.co2[airOf(R, b.camp)] += c; return 0; }
    const C = itemC(b, k); if (RAW[k] || b.designs[k]) useItem(b, k, 1); return C; };
  for (const ref of out.spent) { const c = take(ref); R.co2[airOf(R, b.camp)] += c; } // smeared on, wound round, or steeped
  for (const p of out.pieces) { if (p.mat === 'fire' || p.mat === 'water' || p.mat === 'arm') continue; const M = TQ_MAT[p.mat] || {};
    if ((p.ember || p.flame || p.burnt || p.ash) && (M.tinder || M.fuel || M.soft) && !out.prods.includes(p)) { for (const ref of tqRefs(p)) { const c = take(ref); R.co2[airOf(R, b.camp)] += c; } }
    else if (p.mat === 'root' && (p.smash || p.roast)) take(p.id); }
  out.prods.filter(p => p.mat === 'fat').forEach(p => { let c = 0; for (const ref of tqRefs(p)) c += take(ref); const f = c * .8 * p.q; addFood(b, 'fat', f); R.litC[b.camp] += c - f; out.ate = f; }); // eaten, or kept for the winter; the boiled bones stay on the ground
  const made = [], cls = p => { const M = TQ_MAT[p.mat] || {}; return M.stone ? 'stone' : M.wood ? 'wood' : p.mat === 'cord' ? 'fiber' : p.mat === 'tool' ? 'tool' : p.mat === 'mat' || p.mat === 'net' ? 'fiber' : p.mat; };
  out.prods.filter(p => p.mat !== 'fat').forEach(p => { let c = 0; for (const ref of tqRefs(p)) c += take(ref); const key = tqKey(t, p), g = tqGood(p), caps = {}; for (const cap in g) if (g[cap] > 0) caps[cap] = Math.round(g[cap] * .7);
      const M = TQ_MAT[p.mat] || {}, d = b.designs[key], s0 = tqBase(tqRefs(p)[0] || p.src || 'pebble'), src0 = b.designs[s0] ? b.designs[s0].design.parts[0].src : s0;
      const props = { cls: cls(p), mass: p.mass, len: p.len, edge: p.edge, point: p.point, caps, C: c, tq: t.id,
        dur: M.stone ? clamp((M.tough || .5) * (.55 + .45 * Math.min(1, p.mass / .25)), .15, 1) : p.mat === 'tool' ? clamp(.25 + .7 * (p.bind || .3), .15, 1) * (p.glue === 2 ? 1.4 : 1) : p.mat === 'cord' ? clamp(p.strength || .3, .1, 1) : p.mat === 'clay' ? (p.fired ? .5 : .12) : clamp((M.tough || .45) * (1 + .4 * (p.hardened || 0) + .5 * (p.smoked || 0) + .5 * (p.tar || 0)), .1, 1) };
      if (p.mat === 'cord') { props.isCord = 1; props.cordS = p.strength; } if (p.mat === 'mat') props.cover = .8; if (p.mat === 'net') { props.net = .8; props.isCord = 0; } if (p.mat === 'basket') props.contain = .7;
      if (p.mat === 'clay') { props.contain = p.shape === 'pot' ? .6 : 0; props.fired = p.fired ? 1 : 0; props.holdsWater = p.fired && p.shape === 'pot' ? 1 : 0; } if (p.vs) props.litres = +vsFacts(p.vs, p.mass).L.toFixed(1); if (p.shape === 'tube') { props.isTube = 1; props.holdsWater = 0; } if (p.holes) props.holes = p.holes; if (p.kind === 'bag') { const F = gmFacts(p.gm); props.litres = F.L; props.straps = F.straps; } if (p.kind === 'clothes') { props.wear = +(tqGood(p).wear / 100).toFixed(2); props.zones = gmFacts(p.gm).zones || 'T'; } if (p.mat === 'hide') { props.cover = .9; if (!(p.sewn > 1)) props.scraped = 1; }
      if (p.mat === 'basket' && tqTight(p)) props.holdsWater = 1;
      if (!d) b.designs[key] = { name: tqProdName(p), design: { parts: [{ src: RAW[src0] ? src0 : 'pebble', ops: [] }], joints: [], cross: false }, props, agreed: true, made: true, bench: true, keep: 0, by: who, tq: t.id, n: 1 }, p.kind === 'travois' && msg(R, `${who} lifts one end, leans forward, and the load slides along behind. On the next long walk, one person drags what several would have to carry.`, 'good');
      else { const n = Math.min(8, d.n || 1); for (const cap in props.caps) d.props.caps[cap] = Math.round(((d.props.caps[cap] || 0) * n + props.caps[cap]) / (n + 1)); d.n = n + 1; props.C = d.props.C; d.props.edge = props.edge; d.props.mass = props.mass; }
      if (tqAxe(p)) b.designs[key].name = tqProdName(p); b.designs[key].piece = tqPlain(p); addItem(b, key, 1); made.push(key);
      // seeing a thing work is how a use is found
      const top = Math.max(0, ...Object.values(caps)); for (const [c2, v] of Object.entries(caps)) if (v >= 15 && v >= top * .7 && typeof USES !== 'undefined' && USES[c2] && !USE_VIA[c2] && !(b.uses && b.uses[c2])) { (b.uses = b.uses || {})[c2] = { who, from: key, day: R.day }; msg(R, `${who} sees that the ${tqProdName(p).toLowerCase()} could be used for ${USES[c2].name.toLowerCase()}. The band can now put such things to work.`, 'good'); } });
  // a find struck on stone gives away what it is
  for (const r of out.log) if (r.reveal) { const e = b.finds[r.reveal], F = FINDS[r.reveal]; if (e && !e.tests.strike) { e.tests.strike = F.tests.strike; if (F.key === 'strike' && !e.known) { e.known = true; e.who = who; msg(R, `${who} struck ${F.look.toLowerCase()} on stone. ${F.use}`, 'good'); } } }
  out.found = sgApply(R, b, t, out, who).concat(idTry(R, b, t, out, who));
  if (out.fire) { const first = !b.known.fireMade; b.fire.lit = true; b.fire.fuel = Math.max(b.fire.fuel || 0, 1); b.known.fireMade = 1; b.known.fireMadeBy = 'tq' + t.id; if (first) msg(R, `${who} blew on the glowing tinder and it burst into flame. Fire, made by their own hands, and they know how they did it!`, 'good'); }
  return made;
}
function tqDice(R, b) { b.tqDice = (b.tqDice || 0) + 1; return hash2(R.day, b.tqDice, 5150 + (typeof regionSeed === 'function' ? regionSeed(R) % 100000 : 0)); }
const tqDay = R => Math.floor(R.day / TICKS_PER_DAY);
function tqTriesLeft(R, b, p) { const k = (b.tqTries = b.tqTries || {})[p.id]; return k && k.day === tqDay(R) ? Math.max(0, TQ_TRIES - k.n) : TQ_TRIES; }
// the player has someone try the method; their skill shows in how close each blow lands
function tqTry(R, b, t, pid) {
  const p = b.people.find(q => q.id === pid); if (!p) return { why: 'nobody' }; if (!t.steps.length) return { why: 'empty' };
  if (!tqPlaceOk(R, b, t.place)) return { why: 'place' }; const miss = tqMissing(b, t); if (miss.length) return { why: 'miss', miss }; const wait = cwWaits(b, t); if (wait.length) return { why: 'shop', craft: wait[0] }; // a shape that is new here asks for a workshop of its craft
  if (!tqTriesLeft(R, b, p)) return { why: 'tired' };
  t.touch = tqDay(R); const k = b.tqTries[p.id] && b.tqTries[p.id].day === tqDay(R) ? b.tqTries[p.id] : (b.tqTries[p.id] = { day: tqDay(R), n: 0 }); k.n++;
  const key = 'tq:' + t.id, s = skillOf(p, key), hands = p.apt ? (p.apt.hands - 1) / 4 : .3, roof = R.cave && R.cave[b.camp];
  const out = tqSim(b, t, { skill: clamp(.15 + .6 * s + .25 * hands, .05, .97), dice: () => tqDice(R, b), wet: rainHere(R) > 2 && !roof, place: t.place, knap: knSkill(p, key) }); if (knUsed(t)) knLearn(p);
  const who = nameOf(R, p); out.made = tqApply(R, b, t, out, who); if (out.sown.length) out.found = (out.found || []).concat(sowTry(R, b, t, out, who, p.id)); // what was put into the earth lies there now
  const got = out.ok && tqGot(R, b, t, out, p);
  if (got) { const n = tqLabel(b, t); if (!t.who || tqIdOf(t.name || n) !== tqIdOf(n)) { t.who = who; t.day = R.day; t.okN = t.tries = 0; t.name = n; lifeLog(R, p, `Worked out how to ${n}.`); } t.name = n; TQ_NAMES['tq:' + t.id] = n; } // it is called after what it makes now
  if (out.ok) { giveSkill(p, key, Math.max(s + .04 * (1 - s), got && t.who === who && s < .55 ? .55 : 0)); }
  else giveSkill(p, key, Math.min(.5, s + .015));
  if (out.fire) giveSkill(p, 'fire', Math.max(skillOf(p, 'fire'), skillOf(p, key)));
  t.tries = (t.tries || 0) + 1; if (got) t.okN = (t.okN || 0) + 1; t.tried = JSON.parse(JSON.stringify(t.steps)); return out;
}
// ---------------------------------------------------------------- one invention, one method
// Whoever strikes a flake on the way to a needle has found two things. Each becomes a method of its own, with its own talk at the council.
const tqIdOf = n => String(n).toLowerCase().replace(/^make /, '').replace(/s$/, '').replace(/^(thin|sharp|weak|strong|two-ply) /, '');
const tqSort = p => p.kind && p.kind + (p.lit ? ':lit' : '') || (p.vs ? 'vs' : [p.mat, p.mat === 'tool' || p.mat === 'cord' ? '' : p.mat === 'stick' || p.mat === 'pole' ? 'wood' : tqAxe(p) ? 'axe' : p.shape || '', p.mat === 'bone' && p.holes ? 'hole' : ''].join(':')) + (knOf(p) ? ':' + knKind(knOf(p).knf) : '') + (tqAimed(p) ? ':aimed' : '') + (p.parts && fmKind(p) ? ':' + fmKind(p) : ''); // what sort of thing came out of a real try, however well it went
const tqWorth = p => Math.max(0, ...Object.values(tqGood(p)));
const tqRunOf = (b, t, steps) => tqSim(b, { id: t.id, steps, place: t.place, who: t.who, flat: t.flat, oldEnd: tqAccepted(t) && t.oldEnd, oldAxe: tqAccepted(t) && t.oldAxe, oldWater: tqAccepted(t) && t.oldWater, oldMat: tqAccepted(t) && t.oldMat }, { ideal: true });
// all that comes to be on the way, by name, with the first picture that shows it; not the earlier shapes of the thing it ends with
function tqOnTheWay(b, t) { const S = t.steps, end = tqRunOf(b, t, S), main = end.prods[end.prods.length - 1], out = new Map();
  for (let k = 1; k <= S.length; k++) for (const p of (k === S.length ? end : tqRunOf(b, t, S.slice(0, k))).prods) { const id = tqIdOf(tqLabelOf(p)); if ((main && (p.id === main.id || id === tqIdOf(tqLabelOf(main)))) || out.has(id)) continue; out.set(id, { id, p, k, end: end.prods.some(q => q.id === p.id) }); }
  return { main, fire: end.fire, list: [...out.values()] }; }
// only the pictures and things that this one takes; null when it is a leftover of something else (the core that flakes came off)
function tqJust(b, t, w) { const cl = x => JSON.parse(JSON.stringify(x)), want = .9 * tqWorth(w.p), ok = S => tqRunOf(b, t, S).prods.some(p => tqIdOf(tqLabelOf(p)) === w.id && tqWorth(p) >= want && (p.len || 0) >= .9 * (w.p.len || 0) && (p.mass || 0) >= .8 * (w.p.mass || 0)); let S = cl(t.steps.slice(0, w.k)); if (!ok(S)) return null;
  const go = cut => { const N = cl(S); cut(N); const L = N.filter(s => s.objs.length || (s.g && s.g.length)); if (L.length && ok(L)) { S = L; return true; } return false; };
  for (let i = S.length - 1; i >= 0; i--) go(N => N.splice(i, 1));
  for (let i = S.length - 1; i >= 0; i--) { for (let j = ((S[i] || {}).g || []).length - 1; j >= 0; j--) go(N => N[i].g.splice(j, 1)); for (let j = ((S[i] || {}).objs || []).length - 1; j >= 0; j--) go(N => N[i].objs.splice(j, 1)); }
  const L = tqRunOf(b, t, S), p = L.prods[L.prods.length - 1]; return !L.fire && p && tqIdOf(tqLabelOf(p)) === w.id ? S : null; }
const tqHasWay = (b, t, id) => (b.techs || []).find(q => q !== t && q.who && q.name && tqIdOf(q.name) === id);
function tqOwnWay(R, b, t, w, S, rec) { const n = newTech(b, S, Object.assign({ place: t.place, off: t.id, name: tqLabelOf(w.p), touch: tqDay(R), tried: JSON.parse(JSON.stringify(S)) }, t.flat ? { flat: 1 } : {}, t.oldEnd && tqAccepted(t) ? { oldEnd: 1 } : {}, t.oldAxe && tqAccepted(t) ? { oldAxe: 1 } : {}, t.oldWater && tqAccepted(t) ? { oldWater: 1 } : {}, t.oldMat && tqAccepted(t) ? { oldMat: 1 } : {}, rec)); TQ_NAMES['tq:' + n.id] = n.name; return n; }
// after a real try: did the thing itself come out, and what else was found on the way?
function tqGot(R, b, t, out, p) { tqGoneOn(R, b, t); const W = tqOnTheWay(b, t), open = t.idea && SIGN_WAYS[t.idea] && !sgKnows(b, t.idea), who = nameOf(R, p), came = new Set(out.prods.map(tqSort));
  const main = !open && (out.fire || (!W.fire && !!W.main && came.has(tqSort(W.main)))), L = W.list.slice(); if (open && W.main && !W.fire) L.push({ id: tqIdOf(tqLabelOf(W.main)), p: W.main, k: t.steps.length, end: true }); // an idea that is not finished yet: what came out so far stands on its own
  for (const w of L) { if (tqWorth(w.p) < 15) continue; const yes = w.end ? came.has(tqSort(w.p)) : main, q = tqHasWay(b, t, w.id); if (q) { if (q.off === t.id && !tqAccepted(q)) { q.tries = (q.tries || 0) + 1; if (yes) q.okN = (q.okN || 0) + 1; } continue; }
    if (!yes) continue; const S = tqJust(b, t, w); if (!S) continue; const n = tqOwnWay(R, b, t, w, S, { who, day: R.day, okN: 1, tries: 1 }); giveSkill(p, 'tq:' + n.id, .55); lifeLog(R, p, `Worked out how to ${n.name}.`); const x = `On the way, ${who} found how to ${n.name}. That is a way of its own, and the council can talk it over.`; msg(R, x, 'good'); (out.found = out.found || []).push(x); }
  return main; }
// a method that was proved for one thing and drawn on into another: the first keeps all it had, the new one still has to be done
function tqGoneOn(R, b, t) { if (!t.who || !t.name || t.name === 'make fire' || !t.steps.length) return; const v = JSON.stringify(t.steps); if (t.onV === v) return; t.onV = v; const was = tqIdOf(t.name), W = tqOnTheWay(b, t);
  if (W.fire || !W.main || tqIdOf(tqLabelOf(W.main)) === was) return; const w = W.list.find(w => w.id === was); if (!w) return;
  if (!tqHasWay(b, t, was)) { const S = tqJust(b, t, w); if (!S) return; const n = tqOwnWay(R, b, t, w, S, { who: t.who, day: t.day, okN: t.okN || 0, tries: t.tries || 0, keep: t.keep || 0, first: t.first, sg: t.sg }); if (t.label) n.label = t.label; if (t.council) { n.council = t.council; n.councilV = t.councilV === JSON.stringify(t.tried) || t.council === 'yes' ? JSON.stringify(S) : t.councilV; n.councilDay = t.councilDay; }
    for (const p of b.people) { const s = skillOf(p, 'tq:' + t.id); if (s > 0) giveSkill(p, 'tq:' + n.id, s); } }
  for (const k of ['who', 'name', 'label', 'council', 'councilV', 'councilDay', 'first', 'sg']) delete t[k]; t.okN = t.tries = t.keep = 0; }
// how many moments, from the first, are just as someone really tried them: only what came out of those is in the band's hands
// what lies there when a method ends, laid out for the picture that comes next
// (after a stone was struck all round, the heap of flakes is swept aside: they wait on the shelf, and so does the hammer stone once an axe head is ready)
function tqCarry(out) { const l = out.log[out.log.length - 1]; if (l && l.again && l.post[l.again.on]) { const w = l.again.on, keep = new Set(tqAxe(l.post[w]) ? [w] : [w, l.again.by]); return l.end.filter(o => o.ref !== 'air' && !(o.gone) && !(l.post[o.ref] && (l.post[o.ref].gone || l.post[o.ref].shape === 'flake')) && (keep.has(o.ref) || ![w, l.again.by].includes(o.ref))).map(o => Object.assign({ ref: o.ref, x: Math.round(o.x), y: Math.round(o.y), a: +o.a.toFixed(3) }, keep.has(o.ref) ? { hold: 1 } : {})); }
  return l ? l.end.filter(o => o.ref !== 'air' && !o.gone && !(l.post[o.ref] && l.post[o.ref].gone)).map(o => ({ ref: o.ref, x: Math.round(o.x), y: Math.round(o.y), a: +o.a.toFixed(3) })) : []; }
function tqTriedN(t) { const a = t.tried || []; let n = 0; while (n < t.steps.length && n < a.length && JSON.stringify(a[n]) === JSON.stringify(t.steps[n])) n++; return n; }
// ---------------------------------------------------------------- makers repeat known methods; the fire-maker relights at dusk
function tqKnowers(b, t) { return b.people.filter(p => p.age >= 12 && skillOf(p, 'tq:' + t.id) >= .15).sort((x, y) => skillOf(y, 'tq:' + t.id) - skillOf(x, 'tq:' + t.id)); }
// what a method is for: the thing it is named after, and not what is left over (the core that the flakes came off)
function tqMain(b, t) { const L = supTech(b, t).prods, p = L[L.length - 1]; return p ? L.filter(q => q.name === p.name).map(q => q.key) : []; }
function tqHas(b, t) { return tqMain(b, t).reduce((n, k) => n + (b.items[k] || 0), 0); }
// How many the band wants at camp right now. Nobody has to say so: the need decides. What a building, another method or something
// new on the bench takes is worked out in supply.js; here it is the tools for the daily work, a small reserve where a workshop
// stands, and, only if the player likes, a number of their own (t.keep) that is always kept at hand.
const TQ_BONES = 3; // so many bones are kept back for awls and needles
const TQ_STORE = 3, TQ_HANDS = 4, TQ_MANY = { shot: 12, wear: 60, contain: 6 }; // the reserve of a workshop; at most so many tools for one kind of work, but a quiver holds more, and everybody wants clothes
const coldWinters = R => !R.climate || R.climate.baseT - (R.climate.amp || 0) < 8;
function tqUsers(R, b) { const J = b.jobs, n = { dig: J.forage, contain: J.forage + J.gather, throw: J.hunt, pierce: Math.max(J.hunt, J.fish), net: J.fish, music: b.fire.lit ? 2 : 0, adorn: 3, haul: Math.min(2, b.people.filter(p => strengthOf(p) >= .7).length), trap: trWant(R, b), light: b.fire.lit ? 1 : 0, launch: J.hunt, shot: (b.caps || {}).launch ? 3 * J.hunt : 0, wear: coldWinters(R) ? b.people.length : 0, keep: foodPortions(b) > 6 ? 3 : 0, serve: Math.ceil(b.people.length / 3) };
  for (const k in b.wish) if (b.wish[k] > (b.items[k] || 0) && GATHER[k] && GATHER[k].need && matState(b, k) >= 3 && growsHere(R, k)) for (const c in GATHER[k].need) n[c] = Math.max(n[c] || 0, 1); return n; }
function tqDaily(R, b, t) { const I = supTech(b, t), m = I.prods[I.prods.length - 1], U = tqUsers(R, b); let n = 0; if (!m) return 0; if (m.fat) return b.fire.lit && (b.items.bone || 0) >= (I.uses.bone || 1) + TQ_BONES ? 1 : 0; /* bones that nobody needs for tools */ if (m.water && waterWalk(R, b) > 3 && !holdsWater(b)) return 2; // the water is far: something that holds it saves a lot of walking
  for (const c in U) { const v = m.caps[c] || 0; if (!(U[c] > 0) || v < 15 || !knowsUse(b, c)) continue;
    if ((b.techs || []).some(q => q !== t && tqAccepted(q) && tqKnowers(b, q).length && supTech(b, q).prods.slice(-1).some(p => !(c === 'wear' && !gmClash(p.zones, m.zones)) && (p.caps[c] || 0) > v || (p.caps[c] === v && q.id < t.id)))) continue; // a better way is known: that one is used
    let have = 0; for (const k in b.designs) if (b.designs[k].tq !== t.id && !(c === 'wear' && !gmClash(b.designs[k].props.zones, m.zones)) && ((b.designs[k].props.caps || {})[c] || 0) >= v) have += b.items[k] || 0; n = Math.max(n, Math.min(TQ_MANY[c] || TQ_HANDS, U[c]) - have); }
  return n; }
function tqReserve(b, t) { const L = b.shelters || []; if (!L.some(s => s.here && !s.isNew && (s.fits || []).length)) return 0; const m = tqMain(b, t)[0], k = m && b.designs[m] && thingKind('u:' + thingUse(b, m)), c = m && b.designs[m] && b.designs[m].props.cls;
  const want = c === 'clay' ? 'pots' : c === 'hide' ? 'hides' : k === 'weapon' ? 'hunt' : 'make'; return L.some(s => { const o = shopRoles(b, s); return o[want] > 0 || o.make > 0 || o.knap > 0 || (o.weave > 0 && ['basket', 'fiber'].includes(c)); }) ? TQ_STORE : 0; }
function tqGoal(R, b, t) { return !tqMain(b, t).length || tqSim(b, t, { ideal: true }).fire ? 0 : Math.max(t.keep || 0, tqDaily(R, b, t), tqReserve(b, t), !t.first && supTech(b, t).prods.slice(-1).some(p => p.own) ? 1 : 0); } // a shape of their own is always made once, whatever else they have
function tqAsk(t, d) { t.keep = Math.max(0, Math.min(20, (t.keep || 0) + d)); }
const tqKeepWord = t => t.keep > 0 ? `at least ${t.keep}` : 'as needed';
// how the making goes, in a few words
function tqWork(R, b, t) {
  const S = b.sup || {}, on = (S.daily || []).some(m => m.id === t.id) || (S.make || []).some(m => m.n > 0 && m.w.t && m.w.t.id === t.id), goal = tqGoal(R, b, t);
  if (!on && tqHas(b, t) >= goal) return goal > 0 ? 'Enough at camp.' : 'Made as soon as something needs it.'; if (!tqKnowers(b, t).length) return 'Nobody left knows how.';
  if (!tqPlaceOk(R, b, t.place)) return 'It needs a flat stone near camp.'; const miss = tqMissing(b, t); if (!miss.length) return 'It is needed: they are making it.';
  const u = supTech(b, t).uses, L = supLines(R, b, Object.fromEntries(miss.map(k => [k, u[k]]))); return L.length ? L.map(l => `${itemName0(b, l.k)}: ${l.text}`).join(' · ') : 'Something it takes is missing.'; }
function tqRun(R, b, t, p) { t.touch = tqDay(R); const key = 'tq:' + t.id, s = skillOf(p, key), hands = p.apt ? (p.apt.hands - 1) / 4 : .3, roof = R.cave && R.cave[b.camp];
  const out = tqSim(b, t, { skill: clamp(.15 + .6 * s + .25 * hands, .05, .97), dice: () => tqDice(R, b), wet: rainHere(R) > 2 && !roof, place: t.place, knap: knSkill(p, key) }); if (knUsed(t)) knLearn(p);
  tqApply(R, b, t, out, nameOf(R, p)); giveSkill(p, key, Math.min(1, s + (out.ok ? .02 : .008) * (1 - s))); t.tries = (t.tries || 0) + 1; if (out.ok) t.okN = (t.okN || 0) + 1; return out; }
// ---------------------------------------------------------------- the council talks a method over before the whole band takes it up
// Only an accepted method is made every day by the makers and shown to others at the gatherings. Changing it means talking it over again.
const tqAccepted = t => t.council === 'yes' && t.councilV === JSON.stringify(t.steps);
function tqCouncilState(t) { if (tqAccepted(t)) return 'yes'; if (t.councilV === JSON.stringify(t.steps)) return t.council || 'new'; return t.who ? 'new' : 'none'; }
function tqCouncilTalk(R, b, t) {
  if (!t.who) return { why: 'nobody has done it yet' }; if ((b.tries || 0) <= 0) return { why: 'no topics left tonight' };
  b.tries--; const ideal = tqSim(b, t, { ideal: true }), pr = ideal.prods[ideal.prods.length - 1], val = ideal.fire ? 100 : pr ? Math.max(0, ...Object.values(tqGood(pr))) : 0;
  const rate = (t.okN || 0) / Math.max(1, t.tries || 0), cost = Object.values(ideal.uses).reduce((a, v) => a + v, 0) - (ideal.uses.fire || 0) - (ideal.uses.water || 0) - (ideal.uses.air || 0) - (ideal.uses.arm || 0);
  const sp = someAdult(R, b), who = sp ? nameOf(R, sp) : 'An elder', name = t.name || tqLabel(b, t); let v, say;
  if ((t.okN || 0) < 2) { v = 'better'; say = `"We heard ${t.who} did it once. Let us see it work again, so we know it was not luck."`; }
  else if (rate < .4) { v = 'better'; say = `"It fails more often than it works. Find a surer way, then we talk again."`; }
  else if (val < 15) { v = 'better'; say = `"What comes out of it is not much use yet. Make it better, then show us."`; }
  else if (cost > 5 && val < 40) { v = 'better'; say = `"It eats a lot of what we gather for what it gives. Find a way with less."`; }
  else { v = 'yes'; say = `"This is a good way. Let the makers do it, and let those who know it show the young."`; }
  t.council = v; t.councilV = JSON.stringify(t.steps); t.councilDay = R.day;
  const text = `The council talked over how to ${name}. ${who}: ${say}`; msg(R, text, v === 'yes' ? 'good' : 'info'); (b.wiseLog = b.wiseLog || []).unshift({ who, text: text, day: R.day }); return { v, text }; }
function tqSetAside(b, t) { t.council = 'aside'; t.councilV = JSON.stringify(t.steps); t.keep = 0; }
function tqSurface(t) { return t.medium === 'wall' ? 'wall' : 'ground'; }
function tqFade(R, b, t) { if (tqSurface(t) === 'wall' || ((t.from === 'file' || t.idea) && !t.who)) return 0; /* brought from another game: it waits until someone does it */ if (t.touch == null) t.touch = tqDay(R); return clamp((tqDay(R) - t.touch - 3) / 12, 0, 1); }
function tqWallOk(R, b) { return !!(R.cave && R.cave[b.camp]) && knows(b, 'paint'); }
function tqFar(R, b, t) { return tqSurface(t) === 'wall' && t.wall != null && dist(R, b.camp, t.wall) > 3; }
// pictures last as long as their surface: scratched in the dirt they fade, and a method nobody holds in their head is gone with them;
// painted on a cave wall they stay, and people who live near the wall slowly pick the method up from it
function tqKeepStep(R, b) { const d = tqDay(R);
  b.techs = b.techs.filter(t => { if (tqSurface(t) === 'wall' || tqFade(R, b, t) < 1) return true; if (tqKnowers(b, t).length) { t.touch = d - 3; return true; } // someone draws it again from memory
    if (t.seenBy && b.people.some(p => p.name === t.seenBy)) return true; msg(R, 'Rain and feet wiped out a drawing in the dirt that nobody remembered.', 'info'); return false; });
  for (const t of b.techs) { if (tqSurface(t) !== 'wall' || t.wall == null || dist(R, b.camp, t.wall) > 3 || !t.who || !tqAccepted(t)) continue; const key = 'tq:' + t.id;
    const ps = b.people.filter(p => p.age >= 8 && skillOf(p, key) < .3); if (!ps.length) continue; const p = ps[Math.floor(hash2(d, t.id, 31) * ps.length)];
    p.skills = p.skills || {}; p.skills[key] = Math.min(.3, (p.skills[key] || 0) + .04); } }
function techStep(R, b) {
  if (!b.techs || !b.techs.length) return; if (!b.axeRule) { b.axeRule = 1; for (const t of b.techs.slice()) if (t.who && t.name && t.steps.length) { delete t.onV; tqGoneOn(R, b, t); } } // from before a well worked core counted as an axe head: the flakes keep their method, the head gets its own
  cwStep(R, b); const tick = R.day % TICKS_PER_DAY; if (tick === 5) tqKeepStep(R, b);
  if (R.day % TICKS_PER_DAY === DUSK_TICK && !b.fire.lit && b.makeFire !== false) { // fire on demand, by whoever knows a way
    for (const t of b.techs) { if (!tqSim(b, t, { ideal: true }).fire || tqMissing(b, t).length || !tqPlaceOk(R, b, t.place)) continue; const p = tqKnowers(b, t)[0]; if (!p) continue;
      const out = tqRun(R, b, t, p); msg(R, out.fire ? `The fire was out. ${nameOf(R, p)} made a new one before dark.` : `The fire was out. ${nameOf(R, p)} tried to make a new one, but it would not catch tonight.`, out.fire ? 'good' : 'info'); if (out.fire) break; } }
  if (tick % 4 !== 2 || tick >= DUSK_TICK || b.trek) return; // through the day the makers do what is needed, first things first (supply.js); without makers, somebody who knows how gives it a little time
  let n = Math.max(1, b.jobs.craft); for (const m of (b.sup && b.sup.daily) || []) { const t = b.techs.find(t => t.id === m.id); if (!t || !tqAccepted(t)) continue;
    const ps = cwFirst(b, t, tqKnowers(b, t)); for (; n > 0 && m.n > 0 && ps.length && !tqMissing(b, t).length && tqPlaceOk(R, b, t.place); n--) { const p = ps[n % Math.min(ps.length, Math.max(1, b.jobs.craft))], had = tqHas(b, t), ate = tqRun(R, b, t, p).ate; if (ate) { m.n--; continue; } if (tqHas(b, t) <= had) continue; m.n--;
      if (!t.first) { t.first = 1; msg(R, `${nameOf(R, p)} made the first for the whole band: ${itemName0(b, tqMain(b, t)[0])}. It lies at camp with the other things your people made.`, 'good'); } } }
}
// ---------------------------------------------------------------- an accident at work leaves a picture in someone's head: a first draft of a method
function tqDraft(R, b, k, who) { tqInit(b); if (b.techs.some(t => t.seen === k)) return null; const fung = b.finds.fungus && b.finds.fungus.n >= 1;
  const O = { strike: [{ ref: 'flint', x: 150, y: 188, a: 0 }, { ref: 'f:pyrite', x: 96, y: 120, a: 0, mv: { dx: 50, dy: 52 } }].concat(fung ? [{ ref: 'f:fungus', x: 220, y: 194, a: 0 }] : []),
    handDrill: [{ ref: 'stick', x: 160, y: 202, a: 0 }, { ref: 'stick#2', x: 160, y: 130, a: Math.PI / 2, tn: 3, pr: { dx: 0, dy: 40 } }],
    plough: [{ ref: 'stick', x: 160, y: 202, a: 0 }, { ref: 'stick#2', x: 110, y: 160, a: -.6, pr: { dx: 10, dy: 40 }, mv: { dx: 90, dy: 0 } }] }[k];
  if (!O) return null; return newTech(b, [{ objs: O }], { seen: k, seenBy: who, draft: true }); }
