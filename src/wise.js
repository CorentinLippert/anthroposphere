// ---------------------------------------------------------------- enlightened people
// Nobody starts wise. People gain experience in what they do; after enough of it, at a gathering, one may see further
// than the rest in that discipline. They then speak at the council, and the player reaches the matching design work through them.
const DISC = {
  craft:   { name: 'Crafting', who: 'maker', idea: 'sees new tools in the things they make', fx: 'Notices new uses at work more often, and the things they make turn out better.' },
  weapons: { name: 'Weapon crafting', who: 'weapon maker', idea: 'dreams of weapons that reach further and strike harder', fx: 'Spears and bows they make turn out better.' },
  build:   { name: 'Building', who: 'builder', idea: 'sees how stones, clay and earth could hold heat and shelter', opens: 'kiln', fx: 'Opens the fire pit and kiln designer.' },
  hunt:    { name: 'Hunting', who: 'hunter', idea: 'reads tracks like others read faces', fx: 'Hunters bring back a fifth more.' },
  gather:  { name: 'Gathering', who: 'gatherer', idea: 'knows where everything grows and lies', fx: 'Gatherers and foragers bring back a tenth more.' },
  fish:    { name: 'Fishing', who: 'fisher', idea: 'knows when and where the fish rise', fx: 'Fishers bring back a fifth more.' },
  wood:    { name: 'Wood cutting', who: 'woodcutter', idea: 'knows which tree to take and which to leave', fx: 'Wood is gathered faster.' },
  music:   { name: 'Music', who: 'musician', idea: 'brings the band together with rhythm and song', fx: 'A stronger council.' },
  story:   { name: 'Storytelling', who: 'storyteller', idea: 'keeps what the band knows alive in stories', fx: 'Skills are taught faster at the gatherings.' },
  thought: { name: 'Philosophical questioning', who: 'thinker', idea: 'asks why things are as they are', fx: 'One more try at each gathering.' },
  nature:  { name: 'Nature observation', who: 'watcher', idea: 'notices what others walk past', fx: 'Curious finds and samples come more often.' },
  spirit:  { name: 'Spirituality', who: 'spirit keeper', idea: 'speaks for the spirits of the land', fx: 'A stronger council, and calmer hard times.' },
  heal:    { name: 'Healing', who: 'healer', idea: 'knows what eases pain and closes wounds', fx: 'The sick and injured recover faster.' },
};
const WISE_XP = 110; // days of real experience before enlightenment can come
function xp(p, d, v) { p.xp = p.xp || {}; p.xp[d] = (p.xp[d] || 0) + v; }
function enl(p, d) { return !!(p.enl && p.enl[d]); }
function wiseOf(b, d) { return b.people.filter(p => enl(p, d)); }
function hasWise(b, d) { return b.people.some(p => enl(p, d)); }
function opensFor(b, screen) { return b.people.filter(p => p.enl && Object.keys(p.enl).some(d => DISC[d].opens === screen)); }
// give n units of experience in d to the workers on a job: whoever already does it most often does it again
function workXp(R, b, d, n, v) {
  v *= 1 + .4 * musicLevel(b); // a band that sings together learns from its work faster
  const ad = b.people.filter(p => p.age >= 12); if (!ad.length || n <= 0) return;
  // the people actually doing the job learn from it first (villagers.js); then whoever has done it most
  const doing = p => typeof ROLE_TRAINS !== 'undefined' && (ROLE_TRAINS[p.role] || []).includes(d) ? 1e6 : 0;
  ad.sort((x, y) => doing(y) + ((y.xp || {})[d] || 0) - doing(x) - ((x.xp || {})[d] || 0));
  for (let k = 0; k < Math.min(n, ad.length); k++) { const p = R.rnd() < .75 ? ad[k] : ad[Math.floor(R.rnd() * ad.length)]; xp(p, d, v * (typeof xpMult === 'function' ? xpMult(p, d) : 1)); }
}
function wiseDay(R, b) {
  for (const p of b.people) if (p.enl) for (const d in p.enl) { const L = enlLevel(p, d); p.lvl = p.lvl || {}; if (L > (p.lvl[d] || 1)) { p.lvl[d] = L; msg(R, `${nameOf(R, p)} has grown into a ${MASTERY[L]} ${DISC[d].who}: a lifetime of ${DISC[d].name.toLowerCase()} shows in everything they do.`, 'good'); } }
  const J = b.jobs;
  workXp(R, b, 'gather', J.forage + J.gather, 1); workXp(R, b, 'nature', Math.ceil(J.forage / 2), .8);
  workXp(R, b, 'hunt', J.hunt, 1); workXp(R, b, 'fish', J.fish, 1);
  if ((b.caps || {}).chop >= 15 || (b.items.log || 0) > 0) workXp(R, b, 'wood', J.gather, .7);
  if (b.queue.length) { workXp(R, b, 'craft', J.craft, 1); const d = b.designs[b.queue[0].key]; if (d && ((d.props.caps || {}).pierce >= 15 || (d.props.caps || {}).throw >= 15)) workXp(R, b, 'weapons', J.craft, 1); }
  if ((b.kilns || []).some(k => !k.built && k.near)) workXp(R, b, 'build', J.craft, 1.5);
  if (b.fire.lit) workXp(R, b, 'build', J.fire || 1, .25);
  const sick = b.people.filter(p => p.health < .7).length; if (sick && (knows(b, 'tea') || knows(b, 'poultice') || knows(b, 'bandage'))) workXp(R, b, 'heal', 1, 1); else if (sick) workXp(R, b, 'heal', 1, .3);
}
// at each gathering: stories, songs, questions; and perhaps someone sees further
function wiseGather(R, b) {
  const old = b.people.filter(p => p.age >= 35); for (const p of old.slice(0, 2)) xp(p, 'story', 2.5);
  workXp(R, b, 'thought', 1, (b.tried || []).filter(t => R.day - t.day < 6).length * 1.5 + 1);
  if (knows(b, 'rhythm')) workXp(R, b, 'music', 2, 3 + 6 * musicLevel(b));
  if (knows(b, 'paint') || knows(b, 'ornament')) workXp(R, b, 'spirit', 1, 3); else workXp(R, b, 'spirit', 1, .8);
  const m = (b.needs || { m: 1 }).m;
  let done = false; // at most one person sees further at any one gathering
  for (const p of b.people) { if (done) break; if (p.age < 16 || !p.xp) continue;
    for (const d in p.xp) { if (enl(p, d) || p.xp[d] < WISE_XP) continue;
      if (R.rnd() < .06 * m * (1 + musicLevel(b)) * (1 + .5 * (typeof monumentPower === 'function' ? monumentPower(R, b) : 0)) * Math.min(3, 1 + (p.xp[d] - WISE_XP) / WISE_XP) * (hasWise(b, d) ? .04 : 1)) { done = true; (p.enl = p.enl || {})[d] = R.day; const D = DISC[d], nm = nameOf(R, p);
        const text = `At the evening gathering, ${nm} spoke for a long time. ${nm} ${D.idea}. The band now listens to ${nm} as its ${D.who}. ${D.opens ? `Through ${nm} (Population tab) you can now ${D.opens === 'bench' ? 'design tools and objects at the workbench' : 'design fire pits and kilns'}.` : D.fx}`;
        (b.wiseLog = b.wiseLog || []).unshift({ day: R.day, who: nm, d, text }); b.wiseLog.length = Math.min(b.wiseLog.length, 10);
        msg(R, text, 'good'); break; } }
  }
}
// small, lasting effects of the wise
function wiseBonus(b, d) { return hasWise(b, d) ? 1 : 0; }
// ------------------------------------------------------------- a wise maker tries something new at the workbench
// The maker works it out alone; the band only learns it once the maker shares it at the council.
const BENCH_TRIES = 3; // tries per maker per day
function benchTriesLeft(R, b, p) { const d = Math.floor(R.day / TICKS_PER_DAY); if (p.bDay !== d) { p.bDay = d; p.bTries = BENCH_TRIES; } return p.bTries; }
const bName = k => k === 'cross' ? 'mount a head crosswise on a handle' : k === 'rub' ? 'spin one stick against another' : techName0(k).toLowerCase();
function privyOf(b, k) { k = OP_ALIAS[k] || k; return (b.privy || []).find(x => x.k === k); }
function benchCanUse(b, k) { return knowsFlag(b, k) || !!privyOf(b, k); }
function benchJudge(R, b, design, what, at) {
  const ev = evaluate(b, design), P = ev.parts, solid = P.filter(p => !isBinder(p));
  const nm = p => (p.name || (RAW[p.key] && RAW[p.key].name) || 'it').toLowerCase();
  const binder = P.some((p, i) => isBinder(p) && solid.length) || !!bestCord(b);
  if (what === 'op') { const part = design.parts[at.part], base = itemProps(b, part.src), op = OPS[at.k];
    if (!base || !opApplies(op, base)) return [false, `That does nothing to ${nm(base || {})}.`];
    const [can, why] = opOk(b, at.k, b.caps || bestCaps(b)); if (!can) return [false, `It does not work yet: it ${why}.`];
    return [true, ''] }
  if (what === 'cross') { if (!benchCanUse(b, 'lash')) return [false, 'The head will not stay across the handle. They would need to tie it first.'];
    if (!solid.some(p => p.cls === 'stone' || p.cls === 'bone') || !solid.some(p => p.cls === 'wood')) return [false, 'It flops about. A heavy stone across a wooden handle might be more interesting.'];
    return [true, ''] }
  const k = at.k, a = P[at.j], c = P[at.j + 1];
  const pair = isBinder(a) || isBinder(c) ? solid : [a, c];
  const wood = pair.some(p => p && p.cls === 'wood'), hard = pair.some(p => p && (p.cls === 'stone' || p.cls === 'bone' || p.cls === 'tool'));
  switch (k) {
    case 'lash': return binder ? [true, ''] : [false, 'Nothing long and bendy to tie them with. Sinew, bark strips or twisted cord might do.'];
    case 'wedge': if (!(wood && hard)) return [false, 'Nothing to push into anything. A stone pushed into wood, perhaps?']; return pair.some(p => p.slot) ? [true, ''] : [false, 'The stone will not go into the wood. If the end of the wood were split open first...'];
    case 'glue': if (!(b.items.resin >= 1)) return [false, 'They have nothing sticky. Tree resin, perhaps?']; return b.fire.lit ? [true, ''] : [false, 'The resin is hard as stone. Warmth might soften it.'];
    case 'wedgeLash': return benchCanUse(b, 'lash') && benchCanUse(b, 'wedge') ? (pair.some(p => p.slot) && binder ? [true, ''] : [false, 'A split end and something to tie with would both be needed.']) : [false, 'First they would need to know how to tie things and how to wedge them, each on its own.'];
    case 'rub': return pair.length >= 2 && pair.every(p => p.cls === 'wood') ? [true, ''] : [false, 'Nothing happens. Two pieces of dry wood rubbed hard together, perhaps?'];
  }
  return [false, 'Nothing comes of it.'];
}
function benchTry(R, b, pid, design, what, at) {
  const p = b.people.find(q => q.id == pid) || opensFor(b, 'bench')[0]; if (!p) return { ok: false, text: 'Only someone who has become a maker can work out new ways alone.' };
  const who = nameOf(R, p), k = what === 'cross' ? 'cross' : OP_ALIAS[at.k] || at.k;
  if (benchCanUse(b, k)) return { ok: true, text: `${who} already knows this.` };
  if (benchTriesLeft(R, b, p) <= 0) return { ok: false, text: `${who} is tired of trying for today. Tomorrow, maybe.` };
  p.bTries--; xp(p, 'craft', 2);
  const [ok, why] = benchJudge(R, b, design, what, at), name = bName(k);
  if (!ok) { const text = `${who} tries to ${name}. ${why}`; (b.benchLog = b.benchLog || []).unshift({ day: R.day, who, k, ok: false, text }); b.benchLog.length = Math.min(b.benchLog.length, 8); return { ok: false, text }; }
  giveSkill(p, k, 1); (b.skillMax = b.skillMax || {})[k] = Math.max(b.skillMax[k] || 0, 1);
  (b.privy = b.privy || []).push({ k, pid: p.id, who, day: R.day, t: what === 'cross' ? 'cross' : what === 'op' ? 'op' : 'joint' });
  const text = `${who} worked it out alone at the bench: ${name}! Nobody else can do it yet. ${who} will show the band at the next council (${meetWhen(R, b)}), and then the makers can build with it.`;
  (b.benchLog = b.benchLog || []).unshift({ day: R.day, who, k, ok: true, text }); b.benchLog.length = Math.min(b.benchLog.length, 8);
  msg(R, text, 'good'); return { ok: true, text, k };
}
// at the gathering each new way found alone is shown to everyone; it takes one of the council's topics
function wiseShare(R, b) {
  if (!(b.privy || []).length) return;
  for (const s of b.privy.slice()) {
    const p = b.people.find(q => q.id === s.pid); if (!p) { b.privy = b.privy.filter(x => x !== s); msg(R, `${s.who} died before showing anyone how to ${bName(s.k)}. It is lost.`, 'bad'); continue; }
    if ((b.tries || 0) <= 0) break;
    b.tries--; b.privy = b.privy.filter(x => x !== s);
    if (s.t === 'op') b.know.ops[s.k] = 1; else if (s.t === 'joint') b.know.joints[s.k] = 1; else b.know.cross = true;
    b.know.who[s.k] = s.who; b.know.from[s.k] = inspiredBy(b, s.k, b.caps || bestCaps(b));
    const learners = b.people.filter(q => q !== p && q.age >= 12).sort(() => R.rnd() - .5).slice(0, 3);
    for (const q of learners) giveSkill(q, s.k, .35 * Math.max(.5, (b.needs || { m: 1 }).m));
    const name = bName(s.k), text = `At the council ${s.who} showed everyone how to ${name}. ${learners.map(q => nameOf(R, q)).join(', ')} tried it too. Now the makers can build with it.`;
    b.tried = b.tried || []; b.tried.unshift({ who: s.who, v: 'share', a: null, c: null, k: s.k, day: R.day, text }); b.tried.length = Math.min(b.tried.length, 12);
    xp(p, 'craft', 6); msg(R, text, 'good');
  }
}

// instruments: the best one the band owns, and whether there are enough to play together (0..1)
function musicLevel(b) { if (typeof knowsUse === 'function' && !knowsUse(b, 'music')) return 0; let best = 0, n = 0;
  for (const k in b.designs) { const m = ((b.designs[k].props || {}).caps || {}).music || 0; if (m > 0 && (b.items[k] || 0) >= 1) { best = Math.max(best, m); n += Math.min(3, b.items[k]); } }
  const sticks = knows(b, 'rhythm') && (b.items.stick || 0) >= 2 ? .15 : 0; // two sticks beaten together are the first instrument
  return Math.max(sticks, best ? Math.min(1, best / 100 * Math.min(1, .6 + .2 * n)) : 0); }

// ------------------------------------------------------------- rites: feasts after a big hunt, burials that keep what the dead knew
function feastGather(R, b) {
  const pop = b.people.length, k = b.lastKill, day = FOOD_PER_DAY * TICKS_PER_DAY * pop;
  if (!b.fire.lit || !k || R.day - k.day > TICKS_PER_DAY || k.meat < day * .15 || b.fed < .8 || R.day - (b.lastFeast || -1e9) < TICKS_PER_DAY * 4) return;
  b.lastFeast = R.day; b.feastUntil = R.day + TICKS_PER_DAY * 2; b.feasts = (b.feasts || 0) + 1;
  workXp(R, b, 'story', 2, 4); if (knows(b, 'rhythm')) workXp(R, b, 'music', 2, 4); workXp(R, b, 'spirit', 1, 3); workXp(R, b, 'hunt', 2, 3);
  const h = b.people.filter(p => p.age >= 16).sort((x, y) => ((y.xp || {}).hunt || 0) - ((x.xp || {}).hunt || 0))[0];
  msg(R, `A feast at the fire after a big kill: everyone ate their fill.${h ? ` ${nameOf(R, h)} acted out the hunt while the others laughed and cheered.` : ''} Spirits stay high for weeks.`, 'good');
}
function ritesOnDeath(R, b, p) {
  if (!(knows(b, 'paint') || knows(b, 'ornament')) || !b.people.length) return;
  placeGrave(R, b, nameOf(R, p)); b.burials = (b.burials || 0) + 1; const nm = nameOf(R, p), m = (b.needs || { m: 1 }).m;
  const kept = [];
  for (const [k, v] of Object.entries(p.skills || {})) { if (v < .5) continue;
    const heirs = b.people.filter(q => q.age >= 8 && skillOf(q, k) < v - .05).sort((x, y) => skillOf(y, k) - skillOf(x, k)).slice(0, 2);
    for (const q of heirs) giveSkill(q, k, Math.min(v - .05, skillOf(q, k) + .2 * Math.max(.5, m))); if (heirs.length) kept.push(k === 'fire' ? 'make fire' : techName0(k).toLowerCase()); }
  workXp(R, b, 'spirit', 1, 4); workXp(R, b, 'story', 1, 3);
  msg(R, `The band laid ${nm} in the earth with red ochre${knows(b, 'ornament') ? ' and bone beads' : ''}. Around the fire they told what ${nm} had done${kept.length ? `, and went over how ${nm} would ${kept.slice(0, 3).join(', ')}, so it is not forgotten` : ''}.`, 'info');
}
