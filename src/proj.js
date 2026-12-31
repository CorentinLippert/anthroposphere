// ------------------------------------------------------------- shared works: many hands, several kinds of wisdom, sometimes several generations
// A thinker's idea of "making a proposition" lets the band plan something together. The player lays the plan out on a
// small grid, picks who works on it, and the people carry it out with the stones, wood and skills they have.
const MASTERY = ['', 'wise', 'seasoned', 'master', 'great master', 'legend'];
function enlLevel(p, d) { if (!(p.enl && p.enl[d] != null)) return 0; return Math.min(5, 1 + Math.floor(Math.max(0, ((p.xp || {})[d] || 0) - WISE_XP) / (WISE_XP * 1.5))); }
// elements a plan can hold: what they take and which kind of wisdom must be in the team to place them right
const PEL = {
  stone:  { name: 'Standing stone', disc: 'build', labour: 900, crew: 4, mat: {}, boulder: 1, val: 3, note: 'A great stone dragged from the rocks and raised upright. Takes four people at once.' },
  post:   { name: 'Timber post', disc: 'build', labour: 40, crew: 2, mat: { pole: 1 }, val: 1, note: 'A sapling pole sunk into the ground. Quick, but wood rots.' },
  ditch:  { name: 'Ditch and bank', disc: 'build', labour: 60, crew: 1, cap: { dig: 15 }, mat: {}, val: .5, note: 'Earth dug out and heaped beside it. Needs something to dig with.' },
  altar:  { name: 'Fire altar', disc: 'spirit', labour: 40, crew: 1, mat: { pebble: 6 }, val: 4, note: 'A ring of cobbles for a sacred fire. Only a spirit keeper knows how it must be laid.' },
  marker: { name: 'Sky marker', disc: 'nature', labour: 900, crew: 3, mat: {}, boulder: 1, val: 4, note: 'A stone set where the sun rises on the longest day. Only a watcher of the sky can find the place.' },
};
const PGRID = 9;
function projOn(b) { return !!(b.know.misc && b.know.misc.proposition); }
function planSpec(b, plan) { // what a plan needs and what it will be, judged from its layout
  const cells = Object.entries(plan.cells || {}).map(([i, k]) => ({ i: +i, k, x: +i % PGRID, y: Math.floor(+i / PGRID) }));
  const mat = {}, discs = {}; let labour = 0, val = 0, boulders = 0, crew = 1, cap = {};
  for (const c of cells) { const E = PEL[c.k]; labour += E.labour; val += E.val; boulders += E.boulder || 0; crew = Math.max(crew, E.crew); discs[E.disc] = 1;
    for (const m in E.mat) mat[m] = (mat[m] || 0) + E.mat[m]; for (const q in (E.cap || {})) cap[q] = Math.max(cap[q] || 0, E.cap[q]); }
  // the world decides what it is: a ring if upright things stand at an even distance around the middle
  const C = (PGRID - 1) / 2, ups = cells.filter(c => c.k === 'stone' || c.k === 'post');
  const rs = ups.map(c => Math.hypot(c.x - C, c.y - C)), rm = rs.length ? rs.reduce((a, r) => a + r, 0) / rs.length : 0;
  const ring = ups.length >= 6 && rm >= 2 && rs.every(r => Math.abs(r - rm) <= .8);
  const centre = cells.some(c => c.k === 'altar' && Math.hypot(c.x - C, c.y - C) <= 1.5);
  const aligned = cells.some(c => c.k === 'marker' && c.x > C + 1 && Math.abs(c.y - C) <= 1.5);
  const ditchRing = cells.filter(c => c.k === 'ditch').length >= 8;
  let mul = 1; const what = [];
  if (ring) { mul *= 1.5; what.push(`${ups.length} ${ups.every(c => c.k === 'stone') ? 'stones' : 'uprights'} stand in a ring`); }
  if (centre) { mul *= 1.2; what.push('a sacred fire burns at its heart'); }
  if (aligned) { mul *= 1.3; what.push('a stone marks where the sun rises on the longest day'); }
  if (ditchRing) { mul *= 1.1; what.push('a ditch and bank close it off from the everyday world'); }
  if (!cells.length) what.push('nothing yet');
  else if (!ring && !centre && !aligned) what.push('scattered things with no shape the band can read yet');
  return { cells, mat, discs: Object.keys(discs), labour, boulders, crew, cap, power: Math.min(1, val * mul / 45), what, ring, aligned, centre };
}
function teamOf(b, P) { return P.team.map(id => b.people.find(p => p.id === id)).filter(p => p && p.age >= 12); }
function projMissing(b, P, spec) { const team = teamOf(b, P); return spec.discs.filter(d => !team.some(p => enlLevel(p, d) > 0)); }
function rockDist(R, i) { let best = 99; const S = R.S, x0 = i % S, y0 = (i / S) | 0;
  for (let dy = -12; dy <= 12; dy++) for (let dx = -12; dx <= 12; dx++) { const x = x0 + dx, y = y0 + dy; if (x < 0 || y < 0 || x >= S || y >= S) continue; const j = y * S + x; if (R.type[j] === 0 && (R.elev[j] > .5 || R.cave[j])) best = Math.min(best, Math.hypot(dx, dy)); }
  return best; }
function projStart(R, b, plan, name, team) {
  if (!projOn(b)) return { ok: false, text: 'Nobody has thought of working together on one great thing yet.' };
  const spec = planSpec(b, plan); if (!spec.cells.length) return { ok: false, text: 'Lay out at least one thing in the plan.' };
  if ((b.projects || []).some(p => !p.done)) return { ok: false, text: 'The band is already working on something together. Finish or give that up first.' };
  const P = { id: 'p' + (b.nextId++), name: name || 'The great work', tile: b.camp, cells: Object.assign({}, plan.cells), prog: {}, team: team.slice(), day: R.day, C: 0, rock: rockDist(R, b.camp), log: [] };
  (b.projects = b.projects || []).push(P);
  msg(R, `The band agreed to build "${P.name}" together. ${teamOf(b, P).length} people will work on it.`, 'good'); return { ok: true, P };
}
function projActive(b) { return (b.projects || []).find(p => !p.done); }
function projWorkers(b) { const P = projActive(b); return P ? teamOf(b, P).length : 0; }
// one day of work on the active project by those of its team who are free
function projStep(R, b, free) {
  const P = projActive(b); if (!P) return;
  const team = teamOf(b, P); P.team = team.map(p => p.id);
  const spec = planSpec(b, P), missing = projMissing(b, P, spec), caps = b.caps || bestCaps(b);
  let hands = Math.min(team.length, free); if (hands <= 0) { P.stall = 'no free hands, everyone is busy with daily work: lower some jobs in the Population tab'; return; }
  // the next element the team can do
  const todo = spec.cells.filter(c => (P.prog[c.i] || 0) < 1);
  if (!todo.length) return projFinish(R, b, P, spec);
  const can = todo.find(c => { const E = PEL[c.k]; return !missing.includes(E.disc) && hands >= E.crew && Object.entries(E.cap || {}).every(([q, v]) => (caps[q] || 0) >= v) && ((P.prog[c.i] || 0) > 0 || Object.entries(E.mat).every(([m, n]) => (b.items[m] || 0) >= n)); });
  if (!can) { const c = todo[0], E = PEL[c.k];
    P.stall = missing.includes(E.disc) ? `nobody in the team is a ${DISC[E.disc].who}` : hands < E.crew ? (team.length >= E.crew ? 'too many of the team are busy with daily work: lower some jobs in the Population tab' : `a ${E.name.toLowerCase()} needs ${E.crew} people at once`) : Object.keys(E.cap || {}).some(q => (caps[q] || 0) < E.cap[q]) ? 'nothing to dig with' : `waiting for ${Object.keys(E.mat).map(m => itemName0(b, m).toLowerCase()).join(', ')}`;
    return; }
  P.stall = '';
  const E = PEL[can.k];
  if (!(P.prog[can.i] > 0)) { for (const [m, n] of Object.entries(E.mat)) { const c = itemC(b, m) * n; useItem(b, m, n); b.C += c; P.C += c; } P.prog[can.i] = 1e-6; } // the materials go into the work and stay counted
  const lv = team.reduce((a, p) => a + enlLevel(p, E.disc), 0), kinds = new Set(team.flatMap(p => Object.keys(p.enl || {}))).size;
  const haul = E.boulder ? 1 + P.rock / 6 : 1;
  const rate = hands * (1 + .25 * lv) * (1 + .08 * Math.max(0, kinds - 1)) * (b.needs ? b.needs.m : 1) / (E.labour * haul);
  P.prog[can.i] = Math.min(1, P.prog[can.i] + rate);
  if (P.prog[can.i] >= 1) { P.log.unshift({ day: R.day, t: `${E.name} finished.` }); P.log.length = Math.min(P.log.length, 8); }
  // working side by side, people learn from each other: the young most of all
  for (const p of team.slice(0, hands)) { xp(p, E.disc, .6 * (p.age < 25 ? 1.5 : 1)); xp(p, 'build', .3); }
  if (R.day % TICKS_PER_DAY === 0) for (const p of team) if (p.age < 25) for (const d of spec.discs) { const m = team.find(q => enlLevel(q, d) > 0 && q !== p); if (m) xp(p, d, 1.2); }
  if (spec.cells.every(c => (P.prog[c.i] || 0) >= 1)) projFinish(R, b, P, spec);
}
function projFinish(R, b, P, spec) {
  P.done = R.day; P.power = spec.power; P.what = spec.what.slice(); b.monuments = (b.monuments || 0) + 1;
  const years = Math.max(0, (R.day - P.day) / 360);
  msg(R, `"${P.name}" is finished${years >= 1 ? ` after ${Math.round(years * 10) / 10} years` : ''}: ${spec.what.join(', ')}. People come to it at the turning of the seasons.`, 'good');
}
// what finished works give: a place that draws people together (strongest near camp)
function monumentPower(R, b) { let v = 0; for (const P of b.projects || []) if (P.done) v += (P.power || 0) * (R && dist(R, P.tile, b.camp) <= 8 ? 1 : .4); return Math.min(1.5, v); }
// the thinker's idea that makes all this possible
function propositionStep(R, b) {
  if (projOn(b) || typeof hasWise !== 'function') return;
  const t = b.people.filter(p => enlLevel(p, 'thought') > 0)[0]; if (!t) return;
  if (R.rnd() < .3 * ((b.needs || { m: 1 }).m)) { (b.know.misc = b.know.misc || {}).proposition = 1; const nm = nameOf(R, t); b.know.who.proposition = nm; b.know.from.proposition = [];
    const text = `${nm} stood up at the council and said: "What if we did not each make our own small things, but planned one great thing together, each of us doing what they know best?" The band can now take on shared works (Buildings, Culture).`;
    b.tried = b.tried || []; b.tried.unshift({ who: nm, v: 'share', a: null, c: null, k: 'proposition', day: R.day, text }); msg(R, text, 'good'); }
}
function projGiveUp(R, b, P) {
  for (const c of Object.keys(P.cells)) if (!((P.prog[c] || 0) >= 1)) { delete P.cells[c]; delete P.prog[c]; }
  if (Object.keys(P.cells).length) { const sp = planSpec(b, P); P.done = R.day; P.power = sp.power * .5; P.what = ['left unfinished'].concat(sp.what); }
  else { b.C -= P.C; R.litC[P.tile] += P.C; b.projects = b.projects.filter(x => x !== P); } // half-built parts fall back to the land
  msg(R, `The band gave up "${P.name}".`, 'warn');
}
function benchMax(b) { return projOn(b) ? 7 : 5; } // planning together lets people hold more parts of an idea in mind
