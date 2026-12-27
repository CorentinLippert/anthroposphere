// ---------------------------------------------------------------- the council around the fire
// At dusk the band sits in a circle and talks things over, one topic at a time: a way of doing things someone worked out
// at the bench, something a forager brought back, or a hardship that keeps coming back. Each person takes a side, for
// reasons of their own (what they saw, what they know, their temper, how they feel tonight), and the band decides
// together. The player may whisper to one doubter: an alien nudge that recharges slowly and can be noticed.
// Randomness here uses hash2, never R.rnd, so the circle does not shift the world's dice.
const C_WHISPER_MAX = 3, C_WHISPER_DAYS = 4;
function cAdults(b) { return b.people.filter(p => p.age >= 12); }
function cName(R, p) { return p ? nameOf(R, p) : 'Someone'; }
function cByName(R, b, n) { return b.people.find(p => p.age >= 12 && nameOf(R, p) === n) || null; }
function cWiseIn(p, d) { return !!(p.enl && p.enl[d]); }
// the talk of tonight (or the last talk, still on the ground until the next gathering)
function cTalk(b) { return b.cTalk && b.cTalk.met === b.metDay ? b.cTalk : null; }
// ---------------------------------------------------------------- topics laid by the fire
function cTopics(R, b) {
  const out = [];
  for (const t of b.techs || []) { const st = tqCouncilState(t); if (!t.who || st !== 'new') continue; // asked to do better: it comes back once it has changed
    out.push({ id: 'm' + t.id, kind: 'method', t, who: t.who, title: tqTitle(b, t), sub: t.council ? `${t.who} brings it back, changed` : `A way of doing things, by ${t.who}` }); }
  if (typeof shDesigns === 'function') for (const d of shDesigns(b)) if (d.ready && d.who && shState(d) === 'new') out.push({ id: 's' + d.id, kind: 'shelter', d, who: d.who, title: d.name || 'A shelter to sleep in', sub: `A shelter, laid out by ${d.who}` });
  for (const x of b.huntIdeas || []) if (!x.aside && !(typeof huntKnows === 'function' && huntKnows(b, x.w))) out.push({ id: 'h' + x.w, kind: 'plan', x, who: x.who, title: HUNT_WAYS[x.w].name, sub: x.from ? `Seen at the camp of the ${x.from}, by ${x.who}` : `A way to hunt, thought up by ${x.who}` });
  for (const x of b.carryIdeas || []) if (!x.aside && !carryKnows(b, x.w)) out.push({ id: 'c' + x.w, kind: 'carry', x, who: x.who, title: CARRY_WAYS[x.w].name, sub: x.from ? `Seen at the camp of the ${x.from}, by ${x.who}` : `A way to carry, thought up by ${x.who}` });
  for (const x of b.keepIdeas || []) if (!x.aside && !keepKnows(b, x.w)) out.push({ id: 'k' + x.w, kind: 'keep', x, who: x.who, title: KEEP_WAYS[x.w].name, sub: x.from ? `Seen at the camp of the ${x.from}, by ${x.who}` : `An idea, thought up by ${x.who}` });
  for (const x of b.herdIdeas || []) if (!x.aside && !herdKnows(b, x.w)) out.push({ id: 'a' + x.w, kind: 'herd', x, who: x.who, title: HERD_WAYS[x.w].name, sub: `An idea about the animals, by ${x.who}` });
  for (const x of b.triIdeas || []) { const o = !x.aside && tribeById(R, x.o); if (o) out.push({ id: 'n' + x.w + x.o, kind: 'tribe', x, o, who: x.who, title: TRI_ASK[x.w].title(o), sub: `Asked by ${x.who}` }); }
  for (const x of b.homing || []) if (!x.aside) out.push({ id: 'r' + x.id, kind: 'round', x, who: x.who, title: roundTitle(R, b, x), sub: x.kind === 'winter' ? `Before the cold, says ${x.who}` : `A place ${x.who} remembers` });
  for (const x of b.samples || []) if (matState(b, x.k) === 1) out.push({ id: 'f' + x.k, kind: 'find', k: x.k, who: x.who || 'Someone', title: SAMPLE[x.k].look, sub: `Brought back by ${x.who || 'someone'}` });
  for (const q of b.questions || []) if (!q.answered && !q.dropped && !(q.talked != null && R.day - q.talked < WONDER_COOLDOWN / 3)) out.push({ id: 'w' + q.need, kind: 'worry', q, who: q.who, title: needQuestion(q.need), sub: `${q.who} keeps asking` });
  return out;
}
function tqTitle(b, t) { const n = t.name || (typeof tqLabel === 'function' ? tqLabel(b, t) : 'a way of doing things'); return n[0].toUpperCase() + n.slice(1); }
// ---------------------------------------------------------------- what the facts say about a method
function cMethodFacts(b, t) {
  const ideal = tqSim(b, t, { ideal: true }), pr = ideal.prods[ideal.prods.length - 1], val = ideal.fire ? 100 : pr ? Math.max(0, ...Object.values(tqGood(pr))) : 0;
  const rate = (t.okN || 0) / Math.max(1, t.tries || 0), cost = Object.values(ideal.uses).reduce((a, v) => a + v, 0) - (ideal.uses.fire || 0) - (ideal.uses.water || 0) - (ideal.uses.air || 0);
  const doubts = [];
  if ((t.okN || 0) < 2) doubts.push(`We only heard it worked once. Maybe it was luck.`);
  if (rate < .4) doubts.push(`It fails more often than it works. ${t.okN || 0} of ${t.tries || 0} tries.`);
  if (val < 15) doubts.push(`What comes out of it is not much use to us yet.`);
  if (cost > 5 && val < 40) doubts.push(`It eats a lot of what we gather for what it gives.`);
  const q = .62 - .32 * Math.min(2, doubts.length) + (ideal.fire ? .12 : 0) + .1 * Math.min(1, val / 60);
  return { val, rate, cost, fire: !!ideal.fire, doubts, q };
}
// ---------------------------------------------------------------- who takes which side
// s: 'yes' agrees, 'doubt' doubts, 'calm' takes no side. Fixed for a topic within one evening.
function cLean(R, b, p, T) {
  const h = (k) => hash2(p.id, k, (b.metDay || 0) + R.seed), mood = p.mood == null ? .7 : p.mood, tr = p.traits || [];
  let v = (h(T.salt || 1) - .5) * .5 + (mood - .6) * .4;
  if (T.x && T.x.from) v += .12; // they know that it works: somebody saw it done
  if (tr.includes('cautious')) v -= .15; if (tr.includes('curious')) v += .12; if (tr.includes('stubborn')) v -= .1; if (tr.includes('thoughtful')) v += .05;
  return v;
}
function cStances(R, b, T) {
  const won = new Set(((b.cWon || {})[T.id]) || []), out = {};
  for (const p of cAdults(b)) {
    let s = 'calm';
    if (T.kind === 'method') { const t = T.t, F = T.F || (T.F = cMethodFacts(b, t)), knows = nameOf(R, p) === t.who || skillOf(p, 'tq:' + t.id) >= .15;
      const v = F.q + cLean(R, b, p, T) + (cWiseIn(p, 'craft') ? .15 * Math.sign(F.q - .45) : 0) + (F.fire && cWiseIn(p, 'spirit') ? .1 : 0);
      s = knows ? 'yes' : v >= .5 ? 'yes' : v < .38 ? 'doubt' : 'calm'; }
    else if (T.kind === 'shelter') { const J = T.J || (T.J = shJudge(T.d, b.caps)), pop = b.people.length, q = (J.stands ? .3 : 0) + .22 * J.rain + .25 * Math.min(1, J.places / Math.max(1, pop / 2)) + .18 * J.warm + (J.wob ? -.05 : 0) + (J.windIn > .3 ? -.06 : 0);
      const v = q + cLean(R, b, p, T) + (cWiseIn(p, 'build') ? .15 * Math.sign(q - .45) : 0); s = nameOf(R, p) === T.d.who ? 'yes' : v >= .5 ? 'yes' : v < .38 ? 'doubt' : 'calm'; }
    else if (T.kind === 'plan') { const hx = ((p.xp || {}).hunt || 0), v = .4 + Math.min(.25, hx / 40) + cLean(R, b, p, T) + ((p.traits || []).includes('bold') ? .1 : 0) - ((p.traits || []).includes('cautious') ? .1 : 0); s = p.id === T.x.pid ? 'yes' : v >= .5 ? 'yes' : v < .38 ? 'doubt' : 'calm'; }
    else if (T.kind === 'carry') { const v = .42 + Math.min(.2, (b.leftShare || 0) * .5) + cLean(R, b, p, T) + (cWiseIn(p, 'craft') || cWiseIn(p, 'gather') ? .1 : 0); s = p.id === T.x.pid ? 'yes' : v >= .5 ? 'yes' : v < .38 ? 'doubt' : 'calm'; }
    else if (T.kind === 'keep') { const v = .44 + Math.min(.15, ((b.felt || {}).spoil || 0) * .2) + cLean(R, b, p, T) + (cWiseIn(p, T.x.w === 'paint' ? 'spirit' : 'gather') ? .15 : 0); s = p.id === T.x.pid ? 'yes' : v >= .5 ? 'yes' : v < .38 ? 'doubt' : 'calm'; }
    else if (T.kind === 'herd') { const v = .46 + cLean(R, b, p, T) + (cWiseIn(p, 'nature') ? .15 : 0) + ((b.animals || []).some(a => a.carer === p.id) ? .15 : 0); s = p.id === T.x.pid ? 'yes' : v >= .5 ? 'yes' : v < .38 ? 'doubt' : 'calm'; }
    else if (T.kind === 'tribe') { const v = triLean(R, b, p, T.x) + cLean(R, b, p, T); s = p.id === T.x.pid ? 'yes' : v >= .5 ? 'yes' : v < .38 ? 'doubt' : 'calm'; }
    else if (T.kind === 'round') { const v = roundLean(R, b, p, T.x); s = p.id === T.x.pid ? 'yes' : v >= .5 ? 'yes' : v < .38 ? 'doubt' : 'calm'; }
    else if (T.kind === 'worry') { const felt = (feltNeeds(R, b)[T.q.need] || 0); s = p.id === T.q.pid ? 'yes' : felt + cLean(R, b, p, T) > .45 ? 'yes' : 'calm'; }
    else s = 'calm';
    if (won.has(p.id)) s = 'yes';
    out[p.id] = s;
  }
  return out;
}
function cAgree(R, b, T) { const st = cStances(R, b, T), ids = Object.keys(st); return { yes: ids.filter(i => st[i] === 'yes').length, doubt: ids.filter(i => st[i] === 'doubt').length, n: ids.length, st }; }
// ---------------------------------------------------------------- raising a topic: who speaks, and what they say
function cRaise(R, b, T) {
  const old = cTalk(b); if (old && old.id === T.id) return { ok: true, talk: old };
  cSettle(R, b);
  if (T.kind !== 'find' && (b.tries || 0) <= 0) return { ok: false, text: 'No topics left tonight. They meet again ' + meetWhen(R, b) + '.' };
  const beats = [], ad = cAdults(b), say = (p, text, s) => beats.push({ pid: p ? p.id : null, who: cName(R, p), text, s: s || '' });
  const pick = (f, salt) => { const c = ad.filter(f); return c.length ? c[Math.floor(hash2(b.metDay || 0, salt, c.length + R.seed) * c.length)] : null; };
  if (T.kind === 'method') {
    b.tries--; const t = T.t, F = T.F = cMethodFacts(b, t), st = cStances(R, b, T), finder = cByName(R, b, t.who) || pick(p => st[p.id] === 'yes', 1);
    say(finder, `I scratched it on the ground for you. I did it with my own hands: ${t.okN || 0} of ${t.tries || 0} tries worked${F.fire ? ', and fire came' : ''}.`, 'yes');
    const fan = pick(p => p !== finder && st[p.id] === 'yes', 2);
    if (fan) say(fan, cWiseIn(fan, 'craft') ? 'I know good work when I see it. This is good work.' : F.fire ? 'Fire whenever we want it. Think what that means for the cold nights.' : 'I watched. It is a good way. Let us use it.', 'yes');
    const doubters = ad.filter(p => st[p.id] === 'doubt');
    const other = [`Will it work in other hands than ${t.who}'s?`, 'We have managed without it. Why change?', 'I want to see it with my own eyes first.'];
    doubters.slice(0, 2).forEach((p, i) => say(p, F.doubts[i] || other[Math.floor(hash2(p.id, t.id, 5) * other.length)], 'doubt'));
    if (!fan && !doubters.length) { const any = pick(p => p !== finder, 3); if (any) say(any, 'I do not know. Show me again some day.', 'calm'); }
  } else if (T.kind === 'shelter') {
    b.tries--; const d = T.d, J = T.J = shJudge(d, b.caps), st = cStances(R, b, T), me = cByName(R, b, d.who) || pick(p => st[p.id] === 'yes', 1);
    say(me, J.stands ? `I laid it out with sticks in the dirt. It stands. ${J.places ? `${J.places} of us can sleep in it` : J.rain < .5 && J.sleepers ? 'Nobody would sleep dry in it yet' : 'Nobody fits in it yet'}, and it keeps out ${J.rain >= .8 ? 'the rain' : J.rain >= .4 ? 'some of the rain' : 'little of the rain'}.` : 'I laid it out with sticks in the dirt. Some of it does not stand yet, but look at the idea.', 'yes');
    const fan = pick(p => p !== me && st[p.id] === 'yes', 2); if (fan) say(fan, J.warm > .5 ? 'Warm and dry at night. My old bones would thank you.' : 'A roof over the children when it pours. That alone is worth it.', 'yes');
    const why = []; if (!J.stands) why.push('Half of it falls down. I would not sleep under that.'); if (J.rain < .5) why.push('The rain will come straight through.'); if (J.places && J.places < b.people.length / 3) why.push(`Only ${J.places} fit in it. What about the rest of us?`);
    if (J.windIn > .3) why.push('It opens to the west. The wind comes from there.'); if (J.wob) why.push('The tops are not lashed. One storm and it is down.'); why.push('We move on so often. Is it worth the work?');
    ad.filter(p => st[p.id] === 'doubt').slice(0, 2).forEach((p, i) => say(p, why[i] || why[why.length - 1], 'doubt'));
  } else if (T.kind === 'plan') {
    b.tries--; const H = HUNT_WAYS[T.x.w], st = cStances(R, b, T), me = b.people.find(p => p.id === T.x.pid) || cByName(R, b, T.x.who);
    say(me, T.x.seen || H.pitch, 'yes'); const fan = pick(p => p !== me && st[p.id] === 'yes', 2); if (fan) say(fan, cWiseIn(fan, 'hunt') ? 'I have seen it in the tracks. It can work.' : 'Together we are stronger than any beast.', 'yes');
    ad.filter(p => st[p.id] === 'doubt').slice(0, 2).forEach((p, i) => say(p, H.doubt[i] || H.doubt[0], 'doubt'));
  } else if (T.kind === 'carry') {
    b.tries--; const W = CARRY_WAYS[T.x.w], st = cStances(R, b, T), me = b.people.find(p => p.id === T.x.pid) || cByName(R, b, T.x.who);
    say(me, T.x.seen || W.pitch, 'yes'); const fan = pick(p => p !== me && st[p.id] === 'yes', 2); if (fan) say(fan, (b.leftShare || 0) > .1 ? 'Think of all we left at the old camp. Never again.' : 'My arms are not enough. Let us try it.', 'yes');
    ad.filter(p => st[p.id] === 'doubt').slice(0, 2).forEach((p, i) => say(p, W.doubt[i], 'doubt'));
  } else if (T.kind === 'keep' || T.kind === 'herd') {
    b.tries--; const W = (T.kind === 'herd' ? HERD_WAYS : KEEP_WAYS)[T.x.w], st = cStances(R, b, T), me = b.people.find(p => p.id === T.x.pid) || cByName(R, b, T.x.who);
    say(me, T.x.seen || W.pitch, 'yes'); const fan = pick(p => p !== me && st[p.id] === 'yes', 2); if (fan) say(fan, W.fan, 'yes');
    ad.filter(p => st[p.id] === 'doubt').slice(0, 2).forEach((p, i) => say(p, W.doubt[i], 'doubt'));
  } else if (T.kind === 'tribe') {
    b.tries--; const W = TRI_ASK[T.x.w], st = cStances(R, b, T), me = b.people.find(p => p.id === T.x.pid) || cByName(R, b, T.x.who);
    say(me, W.pitch(T.o), 'yes'); const fan = pick(p => p !== me && st[p.id] === 'yes', 2); if (fan) say(fan, W.fan, 'yes');
    ad.filter(p => st[p.id] === 'doubt').slice(0, 2).forEach((p, i) => say(p, W.doubt[i], 'doubt'));
  } else if (T.kind === 'round') {
    b.tries--; const x = T.x, st = cStances(R, b, T), me = b.people.find(p => p.id === x.pid) || cByName(R, b, x.who), P = roundPlace(R, b, x), L = ROUND_SAY[x.what] || ROUND_SAY.roots;
    say(me, L[x.lived ? 0 : 1], 'yes'); const fan = pick(p => p !== me && st[p.id] === 'yes', 2);
    if (fan) say(fan, cachePull(R, b, x.i) > .2 ? 'And what we could not carry still lies there.' : P.graves.length ? `${P.graves[P.graves.length - 1]} lies there. I want to sit by the stones again.` : P.cave ? 'I sleep better under rock.' : 'My feet know the way there.', 'yes');
    ad.filter(p => st[p.id] === 'doubt').slice(0, 2).forEach((p, i) => say(p, ROUND_DOUBT[x.kind][i], 'doubt'));
  } else if (T.kind === 'worry') {
    b.tries--; const q = T.q, me = b.people.find(p => p.id === q.pid) || cByName(R, b, q.who); q.talked = R.day;
    say(me, `${needQuestion(q.need)} ${C_NEED_SAY[q.need] ? C_NEED_SAY[q.need][0] : ''}`.trim(), 'yes');
    const lines = (C_NEED_SAY[q.need] || []).slice(1), st = cStances(R, b, T);
    lines.forEach((l, i) => { const p = pick(x => x !== me && st[x.id] === 'yes', 10 + i) || pick(x => x !== me, 20 + i); if (p) say(p, l, 'yes'); });
  } else if (T.kind === 'find') {
    const r = examineThing(R, b, T.k); if (!r.ok) return r; for (const l of r.D.lines.slice(-6)) say(cByName(R, b, l.who), l.t, '');
  }
  b.cTalk = { id: T.id, met: b.metDay, beats, shown: 1, day: R.day };
  return { ok: true, talk: b.cTalk };
}
// a thing from the basket, looked at again (free) to suggest a use for it
function cRaiseThing(R, b, k) {
  cSettle(R, b);
  const r = examineThing(R, b, k); if (!r.ok) return r;
  const beats = r.D.lines.slice(-5).map(l => { const p = cByName(R, b, l.who); return { pid: p ? p.id : null, who: l.who, text: l.t, s: '' }; });
  b.cTalk = { id: 't' + k, k, met: b.metDay, beats, shown: 1, day: R.day }; return { ok: true, talk: b.cTalk };
}
// suggest a use for the thing on the ground: the band argues it out (one topic)
function cSuggest(R, b, k, cap) {
  const D = talkOf(b, k), n0 = D ? D.lines.length : 0, r = suggestUse(R, b, k, cap), T = cTalk(b); if (!T || !D) return r;
  for (const l of D.lines.slice(n0)) { const p = cByName(R, b, l.who); T.beats.push({ pid: p ? p.id : null, who: l.who, text: l.t, s: l.kind === 'yes' || l.kind === 'found' ? 'yes' : l.kind === 'no' ? 'doubt' : '' }); }
  return r;
}
// ---------------------------------------------------------------- deciding
function cDecideMethod(R, b, T, v) {
  const t = T.t, A = cAgree(R, b, T), first = cTalk(b) && cTalk(b).beats[0], who = first ? first.who : 'An elder';
  if (v === 'yes' && A.yes * 2 < A.n) return { why: `Only ${A.yes} of ${A.n} agree. Most of the circle must agree before the band takes it up.` };
  if (v === 'aside') { tqSetAside(b, t); msg(R, `The council set aside the way to ${tqTitle(b, t).toLowerCase()}.`, 'info'); }
  else { t.council = v; t.councilV = JSON.stringify(t.steps); t.councilDay = R.day; t.agree = A.yes / Math.max(1, A.n);
    if (v === 'yes') for (const p of cAdults(b)) if (A.st[p.id] === 'yes' && skillOf(p, 'tq:' + t.id) < .05) giveSkill(p, 'tq:' + t.id, .05); // those who agreed listened closely
    const text = v === 'yes' ? `The council accepted ${t.who}'s way to ${tqTitle(b, t).toLowerCase()}: ${A.yes} of ${A.n} agreed. The makers take it up, and those who know it will show the others.` : `The council asked ${t.who} for a surer or better way to ${tqTitle(b, t).toLowerCase()}.`;
    msg(R, text, v === 'yes' ? 'good' : 'info'); (b.wiseLog = b.wiseLog || []).unshift({ who, text, day: R.day }); }
  cEnd(R, b, T, v); return { ok: true };
}
function cDecideShelter(R, b, T, v) {
  const d = T.d, A = cAgree(R, b, T); if (v === 'yes' && A.yes * 2 < A.n) return { why: `Only ${A.yes} of ${A.n} agree. Most of the circle must agree.` };
  d.council = v; d.councilV = JSON.stringify([d.parts, d.cov]); d.ready = false; const nm = d.name || 'shelter';
  const text = v === 'yes' ? `The council accepted ${d.who}'s ${nm}: ${A.yes} of ${A.n} agreed. Open Buildings and press Build.` : v === 'better' ? `The council asked ${d.who} for a better ${nm}.` : `The council set aside ${d.who}'s ${nm}.`;
  msg(R, text, v === 'yes' ? 'good' : 'info'); if (v === 'yes') (b.wiseLog = b.wiseLog || []).unshift({ who: d.who, text, day: R.day });
  if (v === 'yes') (b.agreed = b.agreed || []).push(d.id); // shown to the player in a window of its own (builtui.js)
  cEnd(R, b, T, v); return { ok: true };
}
function cDecidePlan(R, b, T, v) {
  const A = cAgree(R, b, T), H = HUNT_WAYS[T.x.w]; if (v === 'yes' && A.yes * 2 < A.n) return { why: `Only ${A.yes} of ${A.n} agree. Most of the circle must agree.` };
  if (v === 'yes') { (b.huntWays = b.huntWays || {})[T.x.w] = { who: T.x.who, day: R.day }; const text = `The council took up ${T.x.who}'s plan: ${H.short.toLowerCase()}. ${H.fx}`; msg(R, text, 'good'); (b.wiseLog = b.wiseLog || []).unshift({ who: T.x.who, text, day: R.day }); }
  else { T.x.aside = R.day; msg(R, `The council set aside ${T.x.who}'s plan for the hunt.`, 'info'); }
  cEnd(R, b, T, v); return { ok: true };
}
function cDecideWorry(R, b, T, v) {
  const q = T.q;
  if (v === 'look') { q.promised = R.day; for (const p of b.people) p.mood = clamp((p.mood == null ? .7 : p.mood) + .04, 0, 1); msg(R, `The band promised ${q.who} to look for a way: "${needQuestion(q.need)}"`, 'info'); }
  else { q.dropped = R.day; for (const p of b.people) p.mood = clamp((p.mood == null ? .7 : p.mood) - .03, 0, 1); msg(R, `The band decided to bear it for now. ${q.who} looks away.`, 'info'); }
  cEnd(R, b, T, v); return { ok: true };
}
// Agreement counts, also when nobody presses the choice: what most of the circle agrees on is accepted once the talk about it stops.
// Where to go, other peoples, hardships and new finds stay with the player. cSettle gives the topic that was settled
const cYes = { shelter: (R, b, T, v) => cDecideShelter(R, b, T, v), method: (R, b, T, v) => cDecideMethod(R, b, T, v), plan: (R, b, T, v) => cDecidePlan(R, b, T, v), carry: (R, b, T, v) => cDecideCarry(R, b, T, v), keep: (R, b, T, v) => cDecideKeep(R, b, T, v), herd: (R, b, T, v) => cDecideHerd(R, b, T, v) };
function cSettle(R, b) { const c = cTalk(b); if (!c || c.done) return null; const T = cTopics(R, b).find(t => t.id === c.id); if (!T || !cYes[T.kind]) return null;
  const A = cAgree(R, b, T); return A.yes * 2 >= A.n && !cYes[T.kind](R, b, T, 'yes').why ? T : null; }
// they settle what waits by the fire among themselves: on an evening without the player, or when the player leaves it to them
function cAmong(R, b) { const done = [], now = cSettle(R, b); if (now) done.push(now);
  for (const T of cTopics(R, b)) { if ((b.tries || 0) <= 0) break; if (!cYes[T.kind]) continue; const A = cAgree(R, b, T), yes = A.yes * 2 >= A.n; if (!yes && T.kind !== 'shelter') continue;
    if (cRaise(R, b, T).ok && !cYes[T.kind](R, b, T, yes ? 'yes' : 'better').why && yes) done.push(T); }
  return done; }
// ---- nothing they said no to is lost: it can be laid by the fire again as it is
const C_IDEAS = { plan: ['huntIdeas', 'h', x => HUNT_WAYS[x.w], (b, w) => typeof huntKnows === 'function' && huntKnows(b, w)], carry: ['carryIdeas', 'c', x => CARRY_WAYS[x.w], (b, w) => carryKnows(b, w)], keep: ['keepIdeas', 'k', x => KEEP_WAYS[x.w], (b, w) => keepKnows(b, w)], herd: ['herdIdeas', 'a', x => HERD_WAYS[x.w], (b, w) => herdKnows(b, w)] };
function cAway(R, b) { const out = [], sub = v => v === 'better' ? 'They wanted a better one' : 'Set aside';
  for (const t of b.techs || []) { const st = tqCouncilState(t); if (t.who && (st === 'better' || st === 'aside')) out.push({ id: 'm' + t.id, kind: 'method', t, who: t.who, title: tqTitle(b, t), sub: sub(st) }); }
  for (const d of shDesigns(b)) { const st = shState(d); if (!d.ext && (st === 'better' || st === 'aside') && !d.ready) out.push({ id: 's' + d.id, kind: 'shelter', d, who: d.who, title: d.name || 'A shelter to sleep in', sub: sub(st) }); }
  for (const kind in C_IDEAS) { const [list, c, W, knows] = C_IDEAS[kind], L = b[list] || []; for (const x of L) if (x.aside && W(x) && !knows(b, x.w) && !L.some(y => y.w === x.w && (!y.aside || y.aside > x.aside)) && !out.some(o => o.id === c + x.w)) out.push({ id: c + x.w, kind, x, who: x.who, title: W(x).name, sub: sub('aside') }); }
  return out; }
function cBack(R, b, T) {
  if (T.kind === 'method') { const t = T.t; if (t.council === 'aside' && t.keepWas) t.keep = t.keepWas; delete t.keepWas; t.council = null; t.councilV = null; if (typeof tqDay === 'function') t.touch = tqDay(R); if (!b.techs.includes(t)) b.techs.push(t); }
  else if (T.kind === 'shelter') { T.d.council = null; T.d.councilV = null; T.d.ready = true; }
  else if (T.x) delete T.x.aside; }
// taking back what was just decided: the talk stands where it was, and costs nothing more
const cCanUndo = (b, T) => { const c = cTalk(b); return !!(c && T && c.id === T.id && (c.done === 'better' || c.done === 'aside') && (T.t || T.d || T.x)); };
function cUndo(R, b, T) { if (!cCanUndo(b, T)) return false; const c = cTalk(b); cBack(R, b, T); c.done = null; c.shown = c.beats.length; return true; }
function cEnd(R, b, T, v) { const c = cTalk(b); if (c) { c.done = v; c.shown = c.beats.length; } if ((b.tries || 0) <= 0 && typeof councilEnd === 'function') councilEnd(R, b, null); }
// ---------------------------------------------------------------- the whisper
function cWhispers(R, b) { const w = b.whisper || (b.whisper = { n: C_WHISPER_MAX, t: R.day }), step = C_WHISPER_DAYS * TICKS_PER_DAY;
  while (w.n < C_WHISPER_MAX && R.day - w.t >= step) { w.n++; w.t += step; } if (w.n >= C_WHISPER_MAX) w.t = R.day; return w.n; }
function cWhisper(R, b, T, p) {
  if (cWhispers(R, b) <= 0) return { why: 'Your strength to whisper comes back slowly. Wait a few days.' };
  const st = cStances(R, b, T); if (st[p.id] === 'yes') return { why: `${nameOf(R, p)} already agrees.` };
  b.whisper.n--; if (b.whisper.n === C_WHISPER_MAX - 1) b.whisper.t = R.day; (b.cWon = b.cWon || {})[T.id] = [...((b.cWon || {})[T.id] || []), p.id];
  const recent = (b.whispered || []).filter(d => R.day - d < 20 * TICKS_PER_DAY).length; (b.whispered = b.whispered || []).push(R.day); b.whispered = b.whispered.slice(-8);
  const noticed = hash2(R.day, p.id, 77) < .15 + .2 * recent; let felt = null;
  if (noticed) { const q = cAdults(b).filter(x => x !== p).sort((x, y) => (cWiseIn(y, 'spirit') - cWiseIn(x, 'spirit')) || (hash2(x.id, R.day, 3) - hash2(y.id, R.day, 3)))[0]; if (q) { felt = nameOf(R, q); b.spirits = (b.spirits || 0) + 1;
    msg(R, `${felt} felt a breath in the dark while ${nameOf(R, p)} changed their mind. ${b.spirits >= 3 ? 'People now say the spirits sit with them at the fire.' : 'Some say a spirit was listening.'}`, 'info'); } }
  const c = cTalk(b); if (c) { c.beats.push({ pid: p.id, who: nameOf(R, p), text: ['Hm. Somehow I feel it could work after all.', 'Let me think again… Yes. Why not try it.', 'Something tells me we should give it a chance.'][(b.whispered || []).length % 3], s: 'yes', whisper: 1 }); c.shown = c.beats.length; }
  return { ok: true, felt };
}
// what people say about a hardship (the first line follows the question itself)
const C_NEED_SAY = {
  hunger: ['My belly talks louder than I do.', 'The children cry for food at night.', 'We walk further every day and come back with less.'],
  cold: ['My hands are numb before dawn.', 'The little ones sleep between us to stay warm.', 'The wind finds us wherever we lie down.'],
  spoil: ['Half of what we bring back goes bad.', 'The flies get it before we do.', 'If only food would keep a few days.'],
  dark: ['The night is long and full of noises.', 'Without light we cannot see what comes.', 'The dark makes the children afraid.'],
  sick: ['Too many lie sick by the fire.', 'We do not know what helps and what harms.', 'My leg will not heal.'],
  danger: ['Something hunts us at night.', 'We need to keep it away.', 'I do not sleep well any more.'],
  hunt: ['The animals run before we come close.', 'We come back with empty hands.', 'They see us, hear us, smell us.'],
  carry: ['We drop half on the way back.', 'My arms are not enough.', 'If we could carry more, we would walk less.'],
  grief: ['We have lost too many.', 'The fire feels empty without them.', 'Who will remember them?'],
  wet: ['Everything we own is wet.', 'The rain gets into our bones.', 'We need a roof, or a cave.'],
  snow: ['The snow is deep and our feet sink.', 'We cannot reach the far places any more.', 'The cold comes up from the ground.'],
  river: ['The river stops us.', 'The best places are on the other side.', 'There must be a way across.'],
  thirst: ['The water is far.', 'We walk half the day for water.', 'If we could carry water, we could stay longer.'],
  neighbours: ['Who are the others?', 'Do they want what we have?', 'Should we talk to them, or keep away?'],
};
