// ---------------------------------------------------------------- need drives invention
// People who keep suffering the same hardship (cold, hunger, rotting food, a dark camp...) start to wonder how to
// solve it. When the wondering grows strong, the one who suffers most brings the question to the council. While a
// question is open the band thinks harder (an extra try at the gathering) and the elders' hints lean toward
// answers to it. Nothing is locked: a need only sets invention moving. TECHS (data/techs.json) says which
// techniques answer which needs and which of the five pillars each one builds.
const WONDER_AT = 90, WONDER_MAX_OPEN = 3, WONDER_COOLDOWN = 360;
const NEED_DISC = { hunger: 'gather', cold: 'build', spoil: 'gather', dark: 'craft', sick: 'heal', danger: 'hunt', hunt: 'hunt', carry: 'gather', grief: 'spirit', wet: 'build', snow: 'nature', river: 'fish', thirst: 'nature', neighbours: 'thought' };
function techList() { return typeof TECHS !== 'undefined' ? TECHS.techs : []; }
function needQuestion(n) { return (typeof TECHS !== 'undefined' && TECHS.needs[n]) || n; }
// how the running game knows a catalogue entry has been found
function techKnown(b, g) {
  if (!g) return false; const [t, k] = g.split(':');
  if (t === 'ins') return knows(b, k);
  if (t === 'use') return knowsUse(b, k);
  if (t === 'find') return !!knownFind(b, k);
  if (t === 'fire') return k === 'found' ? !!b.known.fireFound : !!(b.fire.lit || b.known.fireMade || b.known.fireFound);
  if (t === 'carry') return typeof carryKnows === 'function' && carryKnows(b, k);
  if (t === 'herd') return !!(b.know.herd && b.know.herd[k]);
  if (t === 'misc') return !!(b.know.misc && b.know.misc[k]);
  return false;
}
// the council's answer key for a catalogue entry, as judge() names it
function techJudgeKey(g) { if (!g) return null; const [t, k] = g.split(':'); return t === 'ins' ? k : t === 'use' ? 'use:' + k : null; }
// how hard each hardship bites right now, 0 to 1
function feltNeeds(R, b) {
  const pop = Math.max(1, b.people.length), s = seasonOf(R), n = {};
  n.hunger = clamp((.95 - b.fed) / .4, 0, 1);
  n.cold = clamp((.9 - b.warm) / .4, 0, 1);
  n.spoil = clamp((b.spoiled || 0) / (pop * FOOD_PER_DAY) * 1.5, 0, 1);
  n.dark = b.fire.lit ? 0 : s === 3 ? .9 : .5;
  const health = b.people.reduce((a, p) => a + clamp(p.health, 0, 1), 0) / pop;
  n.sick = clamp((.9 - health) / .4, 0, 1);
  n.danger = clamp((b.harm || 0) * 2, 0, 1);
  n.hunt = b.jobs.hunt > 0 ? clamp((R.day - ((b.lastKill && b.lastKill.day) || b.huntSince || (b.huntSince = R.day))) / 360, 0, 1) : 0;
  if (!(b.jobs.hunt > 0)) b.huntSince = 0;
  n.carry = b.jobs.forage + b.jobs.gather > 0 ? clamp((40 - ((b.caps && b.caps.contain) || 0)) / 40, 0, 1) * .6 : 0;
  n.carry = Math.max(n.carry, clamp((b.leftShare || 0) * 2, 0, .9)); // they had to leave good things behind
  n.grief = clamp(((b.griefUntil || 0) - R.day) / 120, 0, 1) * .8 + clamp((.55 - ((b.needs && b.needs.all) || 1)) / .3, 0, 1) * .4;
  n.wet = rainHere(R) > SHOWER.heavy && (b.shelter || 0) < pop && !(R.cave && R.cave[b.camp]) ? .7 : 0;
  n.neighbours = typeof tribeFear === 'function' ? tribeFear(R, b) : 0; // somebody out there wishes them harm
  n.snow = R.T < -2 && s === 3 ? .6 : 0;
  return n;
}
// the person who feels it most, leaning to those whose work it touches
function suffererOf(R, b, need) {
  const ad = b.people.filter(p => p.age >= 12); if (!ad.length) return null; const d = NEED_DISC[need];
  let best = null, bv = -1;
  for (const p of ad) { const v = ((p.xp && p.xp[d]) || 0) / 60 + (need === 'sick' || need === 'hunger' || need === 'cold' ? 1 - clamp(p.health, 0, 1) : 0) + R.rnd() * .6; if (v > bv) { bv = v; best = p; } }
  return best;
}
function wonderStep(R, b) {
  b.wonder = b.wonder || {}; b.questions = b.questions || []; b.techSeen = b.techSeen || {};
  const felt = feltNeeds(R, b); b.felt = felt;
  for (const k in felt) {
    const v = felt[k]; b.wonder[k] = v > .05 ? (b.wonder[k] || 0) + v : (b.wonder[k] || 0) * .995;
    const open = b.questions.filter(q => !q.answered);
    if (b.wonder[k] < WONDER_AT || open.length >= WONDER_MAX_OPEN || open.some(q => q.need === k)) continue;
    if (b.questions.some(q => q.need === k && q.answered && R.day - q.answered < WONDER_COOLDOWN)) continue;
    const p = suffererOf(R, b, k); if (!p) continue;
    b.wonder[k] = 0; const who = nameOf(R, p);
    b.questions.push({ need: k, who, pid: p.id, day: R.day });
    msg(R, `${who} keeps asking the others: "${needQuestion(k)}" The council will think about it.`, 'info');
  }
  // a question that nobody feels any more is let go after a while
  for (const q of b.questions) if (!q.answered && !q.dropped) q.calm = (felt[q.need] || 0) < .05 ? (q.calm || 0) + 1 : 0;
  for (const q of b.questions) if (!q.answered && !q.dropped && q.calm > 180) { q.dropped = R.day; msg(R, `Nobody asks "${needQuestion(q.need)}" any more. The hardship has eased.`, 'info'); }
  b.questions = b.questions.filter(q => !q.dropped && !(q.answered && R.day - q.answered > WONDER_COOLDOWN));
  // newly found techniques answer the questions they belong to
  for (const t of techList()) {
    if (!t.game || b.techSeen[t.id] || !techKnown(b, t.game)) continue; b.techSeen[t.id] = R.day;
    for (const q of b.questions) if (!q.answered && t.wonder.includes(q.need)) {
      q.answered = R.day; q.by = t.name; const p = b.people.find(x => x.id === q.pid); if (p && typeof xp === 'function') xp(p, 'thought', 6);
      msg(R, `${t.name} answers what ${q.who} kept asking: "${needQuestion(q.need)}"`, 'good');
    }
  }
  if (R.day % TICKS_PER_DAY === 0) epochStep(R, b);
}
// an open question makes the band think harder at the gathering
function wonderTries(b) { return Math.min(2, (b.questions || []).filter(q => !q.answered).length); }
// judge() keys that would answer an open question, and whose question it is
function wonderTargets(b) {
  const out = {};
  for (const q of (b.questions || [])) if (!q.answered) for (const t of techList()) { const k = techJudgeKey(t.game); if (k && t.wonder.includes(q.need) && !out[k]) out[k] = q; }
  return out;
}
// ---------------------------------------------------------------- the five pillars and the epoch line
// No single invention starts a new age. The band is described by how it lives and by what it is strong in.
const PILLAR_WORD = { food: 'keepers of food', materials: 'makers', movement: 'wanderers', knowledge: 'watchers and storytellers', organisation: 'people who work together' };
const STAGE_NAME = ['a wandering band', 'a seasonal camp', 'a first village'];
function epochOf(R, b) {
  const P = { food: 0, materials: 0, movement: 0, knowledge: 0, organisation: 0 };
  for (const t of techList()) if (t.game && techKnown(b, t.game)) P[t.pillar] += t.stage;
  P.organisation += Math.min(4, (b.feasts || 0) + (b.burials ? 1 : 0)) + ((b.projects || []).some(p => p.done) ? 3 : 0);
  P.movement += Math.min(3, (b.moves || 0) / 3);
  const keeps = !!(b.know.food.smoke || b.know.food.dry || b.know.food.seedmeal || knownFind(b, 'salt'));
  const signs = [keeps, !!b.known.fireMade, (b.shelter || 0) >= b.people.length / 2, !!(knows(b, 'paint') || knows(b, 'rhythm') || knows(b, 'ornament') || b.burials), (b.clothed || 0) > .5, (b.winters || 0) > 0, (b.returns || 0) >= 2].filter(Boolean).length;
  const stage = b.settled ? 2 : signs >= 3 ? 1 : 0;
  const age = knowsFlag(b, 'smelt') ? 'the copper age' : (knowsFlag(b, 'fireClay') || b.fields.length) ? 'the new stone age' : 'the old stone age';
  const top = Object.entries(P).sort((x, y) => y[1] - x[1])[0];
  const line = `Your people: ${STAGE_NAME[stage]} of ${age}${top[1] >= 3 ? ', mostly ' + PILLAR_WORD[top[0]] : ''}.`;
  return { stage, age, P, line };
}
function epochStep(R, b) {
  const e = epochOf(R, b), old = b.epoch;
  if (old && e.stage > old.stage) msg(R, `A new way of life: your people now live as ${STAGE_NAME[e.stage]}.`, 'good');
  if (old && e.age !== old.age) msg(R, `Looking back, the old ones say a new age has begun: ${e.age}.`, 'good');
  b.epoch = e;
}
if (typeof module !== 'undefined') module.exports = { feltNeeds, wonderStep, wonderTries, wonderTargets, epochOf, techKnown };
