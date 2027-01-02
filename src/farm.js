// ---------------------------------------------------------------- farm tools, the ground, and the plots of the farming house
// A plant wants open earth. What has to happen before that depends on the ground: grass is pulled off in wide slabs with a hoe,
// stony ground is broken with a pick, and wet heavy clay is lifted out with a shovel; where the earth is loose a pointed
// stick is enough. These tools are not chosen from a list: what a head does follows from how it is tied to its handle on the bench.
// Where farm tools lie beside seed in a building, and somebody who knows how to plant looks after it, the band has a farming house.
// There the player draws the plots (R.plots, they belong to the land) and says which plant goes where. The people of the house do the
// rest, spot by spot, with the way of planting that was found out on the bench: open the ground, fetch the seed, set it, cover it.
const FM = { across: Math.PI / 4, end: .35, open: 24, keep: 360, hands: 4, fed: .6, tidy: .85 }; // hands: most people who may work at the plots; keep: days until grass has closed opened ground again; tidy: on opened ground no grass takes the light, and a plant bears that much sooner
const FM_TOOL = { stick: 'a pointed stick', hoe: 'a hoe', pick: 'a pickaxe', spade: 'a shovel' };
// which tool opens which ground, best first; the number says how much longer it takes than with the best one
const FM_GROUND = {
  loose: { name: 'loose earth', by: { spade: 1, hoe: 1, stick: 1.2, pick: 1.4 } },
  grass: { name: 'grass, its roots hold together', by: { hoe: 1, pick: 1.8, spade: 1.8 } },
  heavy: { name: 'heavy clay', by: { spade: 1, pick: 2 } },
  stony: { name: 'stony ground', by: { pick: 1 } } };
// what a thing tied to a handle is for the ground: a blunt bone across the handle pulls (hoe), in line with it lifts (shovel); a point across it breaks (pick)
function fmKind(p) { if (!p || p.mat !== 'tool' || p.kind || !p.parts || p.parts.some(q => q.mat === 'reed')) return ''; const W = p.parts.filter(q => (TQ_MAT[q.mat] || {}).wood && q.len), B = p.parts.filter(q => q.mat === 'bone' && q.shape !== 'splinter' && !q.holes && !q.smash), S = p.parts.filter(q => tqStoneM(q)); if (S.length || B.length > 1 || !W.length) return '';
  const near = (h, w) => { const half = Math.min(220, w.len * 145) / 2, along = Math.abs(((h.dx || 0) - (w.dx || 0)) * Math.cos(w.a || 0) + ((h.dy || 0) - (w.dy || 0)) * Math.sin(w.a || 0)); return along / half >= FM.end; }, turn = (h, w) => Math.abs(Math.asin(clamp(Math.sin((h.a || 0) - (w.a || 0)), -1, 1)));
  if (B.length && W.length === 1) { const h = B[0], w = W[0], tip = tqTip(h) > .15; if (!near(h, w)) return ''; return turn(h, w) >= FM.across ? tip ? 'pick' : 'hoe' : tip ? '' : 'spade'; }
  if (!B.length && W.length === 2) for (const [h, w] of [[W[0], W[1]], [W[1], W[0]]]) if (h.point > .3 && near(h, w) && turn(h, w) >= FM.across) return 'pick';
  return ''; }
const fmOf = d => !d || !d.piece ? '' : fmKind(d.piece) || ((TQ_MAT[d.piece.mat] || {}).wood && (d.piece.point || 0) > .3 ? 'stick' : '');
function fmTools(b) { const out = new Set(); for (const k in b.designs) if ((b.items[k] || 0) >= 1) { const t = fmOf(b.designs[k]); if (t) out.add(t); } return out; }
const fmStones = (R, i) => cliffAt(R, i) > .35 || isStony(R, i) && fbm((i % R.S) / 3.5, ((i / R.S) | 0) / 3.5, R.seed + 131, 2) > .5; // high land has its pockets of earth between the stones
const fmGround = (R, i) => fmStones(R, i) ? 'stony' : R.clay[i] || (R.marsh && R.marsh[i]) ? 'heavy' : R.herbC[i] > .06 ? 'grass' : 'loose';
const fmOpened = (R, i) => R.open && R.open[i] != null && R.day - R.open[i] < FM.keep;
// with what they can open this spot: { t, slow }, or null
function fmWith(R, b, i, T) { T = T || fmTools(b); const by = FM_GROUND[fmGround(R, i)].by; for (const t in by) if (T.has(t)) return { t, slow: by[t] }; return null; }
const fmNeed = (R, i) => Object.keys(FM_GROUND[fmGround(R, i)].by)[0];
// the grass and its roots are turned under: they rot where they stood
function fmTurn(R, i, part) { const c = R.herbC[i] * part, n = R.herbN[i] * part; R.herbC[i] -= c; R.herbN[i] -= n; R.litC[i] += c; R.litN[i] += n; }
function fmOpen(R, b, i) { fmTurn(R, i, .9); (R.open = R.open || {})[i] = R.day; R._sowV = (R._sowV || 0) + 1; }
// ---- the plots
const fmHouse = b => cwState(b, 'farm');
const fmPlotAt = (R, i) => (R.plots || []).find(P => P.t.includes(i)) || null;
// how far a spot is: 'grown', 'sown', 'open' or 'wild'
function fmSpot(R, i) { const s = srcOf(R, i); return R.field[i] || s && s.planted != null ? 'grown' : sowIn(R, i) ? 'sown' : fmOpened(R, i) ? 'open' : 'wild'; }
// why nobody can work on this spot now, or ''
function fmWhy(R, b, P, i, T) { const why = sowWhy(R, b, i, P.k); if (why) return why; if (!fmOpened(R, i) && !fmWith(R, b, i, T)) return `it takes ${FM_TOOL[fmNeed(R, i)]}: ${FM_GROUND[fmGround(R, i)].name}`; return sowSeed(R, b, P.k).why || sowTool(b, P.k); }
const fmBusy = (b, i) => b.people.some(p => p.ord && p.ord.kind === 'plant' && p.ord.idx === i);
// the next spot of a plot that can be worked on: { i }, or { why } if none can, or null when everything in it is planted
function fmNext(R, b, P, T) { let why = null; for (const i of P.t) { const st = fmSpot(R, i); if (st === 'grown' || st === 'sown' || fmBusy(b, i)) continue; const w = fmWhy(R, b, P, i, T); if (!w) return { i }; why = why || w; } return why ? { why } : null; }
function fmPlot(R, k) { const L = R.plots = R.plots || [], P = { id: L.reduce((m, q) => Math.max(m, q.id), 0) + 1, k, t: [] }; L.push(P); return P; }
const fmMay = (R, b, i) => R.type[i] === 0 && i !== b.camp && !R.bld[i] && !(R.cave && R.cave[i]) && dist(R, i, b.camp) <= SOW_NEAR && !(s => s && s.planted == null)(srcOf(R, i));
function fmSet(R, b, P, i, on) { const at = P.t.indexOf(i); if (!on) { if (at >= 0) P.t.splice(at, 1); return true; } if (!fmMay(R, b, i)) return false; for (const Q of R.plots) if (Q !== P && Q.t.includes(i)) Q.t.splice(Q.t.indexOf(i), 1); if (at < 0) P.t.push(i); return true; }
// twice a day: whoever looks after the house goes out, or sends somebody, as long as there is something to do and nobody starves
function fmStep(R, b) { const tick = R.day % TICKS_PER_DAY; if (b.trek || tick !== 1 && tick !== 5 || !(R.plots || []).some(P => P.t.length)) return; const S = fmHouse(b); if (!S.open || (b.fed != null && b.fed < FM.fed)) return;
  let free = clamp(b.farmN || 1, 1, FM.hands) - b.people.filter(p => p.ord && p.ord.plot).length; const T = fmTools(b);
  for (const P of R.plots) while (free > 0) { const N = P.t.length && fmNext(R, b, P, T); if (!N || N.i == null) break; const p = !S.who.ord && S.who.health > .5 ? S.who : sowHand(b); if (!p) return; const Q = sowSeed(R, b, P.k), w = fmOpened(R, N.i) ? null : fmWith(R, b, N.i, T);
      if (giveOrder(R, b, p, { kind: 'plant', idx: N.i, k: P.k, plot: P.id, open: w ? w.slow : 0, src: Q.store ? -1 : Q.s.idx })) break; free--; } }
// seconds of work to open one spot
const fmWork = (b, p, o) => FM.open * o.open * (1.25 - .35 * skillOf(p, 'sow')) * 30 / clamp((b.caps || {}).dig || 0, 20, 60);
if (typeof module !== 'undefined') module.exports = { fmKind, fmStep, fmNext };
