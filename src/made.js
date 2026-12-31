// ---------------------------------------------------------------- what the band's own ways of doing things give to a building
// A method worked out at the bench and accepted at the council is a building material like any other: a woven mat, hides stitched
// or smoked, a net to hold straw down. The player's own fire pits can go inside too.
// How good each one is follows from how it was made, never from its name. The people make what is missing by themselves (supply.js).
let MADE = { cov: {}, fit: {} }; // of the band that is played; what a method once gave stays known, because buildings still stand with it
const coverOf = m => SH_COVER[m] || MADE.cov[m] || SH_COVER.stick;
const fitOf = f => FITS[f] || (MADE.fit[f] && MADE.fit[f].spec ? MADE.fit[f] : null); // only what has to be built there: fires
const fitIs = (x, f) => !x.out && !x.cold && (x.f === f || (fitOf(x.f) || {}).like === f); // out: cracked by its own heat, until someone builds it up again. cold: no fire is kept in it (burn.js)
const SEW = { awl: .6 }; // stitching without anything sharp to make the holes
// the cover a made thing gives (p as it comes out of tqSim), or null
function madeCover(p) {
  const q = p.q || .4, n = p.sewn || 1, src = tqBase((p.refs || [])[0] || p.src || '');
  const T = tqTight(p) ? .25 : 0; // tar on it: one layer keeps the rain out, and it does not rot
  if (p.mat === 'hide') return { kind: 'hide', need: 1, ins: Math.min(1, .8 + .1 * (p.smoked || 0) + (n > 1 ? .1 : 0)), area: 1.4 * n * (n > 1 ? .93 : 1), dur: Math.min(1, .75 + .2 * (p.smoked || 0) + (n > 1 ? .1 * q : 0) + T), tar: T ? 1 : 0, grip: n > 1 ? .76 + .16 * q : .78, sewn: n, smoked: p.smoked || 0 };
  if (p.mat === 'mat') return { kind: 'mat', need: T || q >= .6 ? 1 : q >= .15 ? 2 : 3, ins: .5 + .2 * q, area: n > 1 ? 1.2 * n : clamp(.3 * (p.n || 3), .9, 1.8), dur: Math.min(1, .4 + .5 * q + T), tar: T ? 1 : 0, grip: .5 + .25 * q, sewn: n, src };
  if (p.mat === 'net') return { kind: 'net', need: 1e9, ins: 0, area: clamp(.5 * (p.n || 3), 1.5, 3), dur: .5 + .4 * q, grip: .8 + .15 * q }; // keeps no rain out, but holds down what lies under it
  return null; }
function madeFit(p, key, name) { // only for its picture and name: what it holds follows from its use (workshop.js)
  if (p.vs) return { kind: p.vs.m === 'clay' ? 'pot' : 'basket', of: name, vs: tqPlain(p) }; if (p.mat === 'basket') return { kind: 'basket', of: name }; if (p.mat === 'clay' && p.shape === 'pot') return { kind: 'pot', of: name };
  return null; }
// a fire pit the player designed (kiln.js), as something that can stand inside a building
const pitKey = S => 'pit' + tqSeedOf(JSON.stringify(['base', 'wall', 'top', 'tunnels', 'blowers', 'tubes', 'bellows', 'fuel', 'seal'].map(k => S[k])));
function madePit(b, S, name) {
  if (S.base === 'open' && S.wall === 'none') return ''; const key = pitKey(S), c = kCost(b, S), need = {}; for (const k in c.items) { const it = k === 'cord' || cordOf(b, k) > 0 ? 'tie' : k; need[it] = (need[it] || 0) + c.items[k]; }
  const T = kPhysics(b, S).T; madeOf(b).fit[key] = { name: name || 'Fire pit', spec: Object.assign({}, S), like: 'hearth', need, work: Math.max(.3, c.days), disc: Object.assign({ fire: .35 }, T >= 600 ? { craft: .2 } : {}), T: Math.round(T / 10) * 10, fx: 'keeps a fire with less wood, cooks, smokes' }; return key; }
function madeOf(b) { if (!b.made) b.made = { cov: {}, fit: {} }; return (MADE = b.made); }
// look again at everything the band can make. st: 'yes' ready to build with, 'new' done once but not accepted by the council yet
function madeLearn(b) {
  const M = madeOf(b), now = new Set(); for (const k in M.cov) M.cov[k].st = 'old'; for (const k in M.fit) if (!M.fit[k].spec) M.fit[k].st = 'old';
  for (const t of b.techs || []) { if (!t.steps.length || !(t.who || tqAccepted(t))) continue; const st = tqAccepted(t) ? 'yes' : 'new';
    for (const p of supTech(b, t).prods) { if (p.cover) M.cov[p.key] = Object.assign({}, p.cover, { name: p.name, st }); if (p.fit) M.fit[p.key] = Object.assign({}, p.fit, { st }); } }
  for (const k in b.designs) { const d = b.designs[k], p = d.props; if (d.bench || d.tq || !p || !d.design || p.cls === 'tool' || !((p.cover || 0) >= .7)) continue; // things worked out by hand, before there were methods
    const hide = !!p.scraped, src = (d.design.parts[0] || {}).src; M.cov[k] = Object.assign(hide ? { kind: 'hide', need: 1, ins: .85, area: 1.4, dur: .85, grip: .76, sewn: 1, smoked: .2 } : p.net ? { kind: 'net', need: 1e9, ins: 0, area: 2, dur: .7, grip: .9 } : { kind: 'mat', need: 2, ins: .55, area: 1.2, dur: .55, grip: .6, sewn: 1, src }, { name: d.name, st: d.agreed ? 'yes' : 'new' }); }
  for (const k of b.kilns || []) if (k.built && !k.in && !M.fit[pitKey(k.spec)]) madePit(b, k.spec, k.name);
  return M; }
const madeList = (b, w) => { const M = madeLearn(b)[w]; return Object.keys(M).filter(k => M[k].st !== 'old'); };
const coverKnown = (b, m) => SH_COVER[m] ? matFound(b, m) : !!(MADE.cov[m] && MADE.cov[m].st === 'yes');
// a fire pit inside is finished: from now on it can be fired like any other
function madeLight(R, b, s, x, C) { const F = fitOf(x.f); if (!F || !F.spec) return; const k = { id: 'k' + (b.nextId++), name: F.name, spec: Object.assign({}, F.spec), tile: s.tile, left: 0, built: false, C: 0, day: R.day, runs: 0, near: true, in: s.uid, part: C || 0 };
  x.kiln = k.id; (b.kilns = b.kilns || []).push(k); kilnReady(R, b, k); }
// cracked: what it was made of goes back to the ground, and the place stays empty until it is mended
function madeCrack(R, b, k) { const s = sbById(b, k.in), x = s && s.fits.find(x => x.kiln === k.id); if (!x) return; x.out = 1; x.kiln = null; const C = Math.min(k.part || 0, s.C); s.C -= C; b.C -= C; R.litC[s.tile] += C; s.v = (s.v || 0) + 1; }
if (typeof module !== 'undefined') module.exports = { madeLearn, madePit };
