// ---------------------------------------------------------------- riddles: what somebody cannot stop thinking about
// Between something strange that happened and an invention lie steps that nobody can see yet. A person who saw how far it got
// brings that gap to the council as a riddle: what they noticed, never what to do. The player takes it to the bench and works
// it out there. While it stays unsolved, others add what they remember, each clue a little closer; nothing is ever solved by waiting.
// A riddle opens and closes on what really happened in a try (rdTry reads the scene), so whoever finds the way alone never hears it.
// Listening costs no topic. Randomness here uses hash2, never R.rnd, so the world's dice stay the same.
const RD = { days: 6, tries: 3, look: .22 }; // a further clue comes after so many days, or so many tries in vain; chance a day that foragers bring what a riddle speaks of
// from, to: what they have and what they want (pictures); on: when it is open; done: what solves it; clues: what is said, and its picture
const RIDDLES = {
  dust: { name: 'The black dust', from: 'smoke', to: 'ember', on: s => s.smoke, done: s => s.ember, saw: ['handDrill', 'plough'], clues: [
    { pic: null, say: 'Where the sticks rub, black dust falls out. For one moment it is red inside. Then it lies on the cold ground and dies, every time.', and: 'So it is born, and there is nothing there to catch it.' },
    { pic: 'nest', say: 'I found a mouse asleep in her nest today. So small, and so warm in there. The red dust is small too. The bare ground is no bed for it.', and: 'You want to build a bed for dust?' },
    { pic: 'meadow', say: 'When the woods burned, the fire ran over the summer meadow faster than a deer. The trees only caught much later. Fire has a favourite food.', and: 'And it lies all around us, once the rain stays away.' }] },
  hoof: { name: 'Sparks that find no home', from: 'sparks', to: 'ember', on: s => s.sparks, done: s => s.sparky, saw: ['strike'], wants: 'fungus', clues: [
    { pic: 'horn', say: 'The sparks of the yellow stone die wherever they land. But the old ones carried fire for days in a horn, and it never once showed a flame. Something in there kept it asleep.', and: 'I looked into such a horn once. It was no wood, and no grass.' },
    { pic: 'birch', say: 'Some old trees grow hooves, as if a horse had kicked them and left its foot behind. Hard outside. I put my thumb into a broken one, and it was soft as the belly of a hare.', and: 'I know those trees. I will look out for them.' },
    { pic: 'crushed', say: 'I sat on one of those tree hooves, and it broke. What came out was brown and light as down, and it stuck to everything. A whole hoof is a closed door. This was an open one.', and: 'Then a spark could walk right in.' }] },
  breath: { name: 'It closes its eye', from: 'ember', to: 'flame', on: s => s.ember, done: s => s.glow, clues: [
    { pic: 'wind', say: 'It glowed, and then it went dark again. But when the wind came past, just for a moment, it opened its red eye and looked at me.', and: 'The wind never comes when you call it.' },
    { pic: 'lips', say: 'In the morning my mother never poked the sleeping fire. She knelt down with her face close to it, and we children had to be quiet. When she stood up, it was awake.', and: 'And she was always a little dizzy.' }] },
  wake: { name: 'One call is not enough', from: 'ember', to: 'flame', on: s => s.glow && !s.bare, done: s => s.flame, clues: [
    { pic: 'wind', say: 'It turned bright, and I thought: now! Then it sank back. I am like that in the morning too. Nobody gets me up by calling once.', and: 'And if they shout at you, you hide under your hide.' },
    { pic: 'lips', say: 'A storm kills a small fire, and a whisper does nothing. It wants something in between, and it wants it for longer.', and: 'Like singing a child awake.' }] },
  feast: { name: 'It glows but never stands up', from: 'hoof', to: 'flame', on: s => s.glow && s.bare, done: s => s.flame, clues: [
    { pic: null, say: 'The hoof glows and glows, and never gives a flame. It is good at keeping fire. It is not good at burning.', and: 'Then the fire needs somebody else to dance with.' },
    { pic: 'nest', say: 'You do not give a newborn a whole leg of deer. First something thin, and right at the mouth. A branch is much too big for a glow this small.', and: 'Thin and dry. I sleep on something like that.' }] },
};
const rdKnown = b => String(b.known.fireMadeBy || '').startsWith('tq'); // somebody has made a flame at the bench and knows how
const rdSaw = b => { const s = b.rdSaw || (b.rdSaw = {}), F = b.mkFound || []; if (F.includes('handDrill') || F.includes('plough')) s.smoke = s.smoke || 1; if (F.includes('strike')) s.sparks = s.sparks || 1; return s; };
const rdOpen = b => rdKnown(b) ? [] : Object.keys(b.riddles || {}).filter(k => RIDDLES[k] && !b.riddles[k].done);
const rdHeard = b => rdOpen(b).filter(k => b.riddles[k].heard > 0); // these hang over the bench
const rdClue = (b, k, n) => RIDDLES[k].clues[(n || b.riddles[k].n) - 1];
// what a try showed, for real: smoke, sparks, a glow on something that can hold it, breath that wakes it, a flame
function rdTry(R, b, t, out) {
  if (rdKnown(b)) return []; const s = rdSaw(b), mat = {}, said = []; for (const p of out.pieces) mat[p.id] = p.mat; const was = { ...s };
  for (const r of out.log) { for (const e of r.ev) { if (e.k === 'smoke') s.smoke = 1; if (e.k === 'spark') s.sparks = 1; if (e.k === 'ember' && (TQ_MAT[mat[e.on]] || {}).tinder) { s.ember = 1; s.on = mat[e.on]; s.at = e.on; if (r.ev.some(q => q.k === 'spark')) s.sparky = 1; } }
    if (r.res === 'glow') { const c = r.end.find(o => o.ref === s.at); s.glow = 1; s.bare = s.on === 'fungus' && !r.end.some(o => (mat[o.ref] === 'grass' || mat[o.ref] === 'bark') && (!c || Math.hypot(o.x - c.x, o.y - c.y) < 80)) ? 1 : 0; } } // bare: nothing thin lies near it that could take over
  if (out.fire) s.glow = s.flame = 1;
  if (Object.keys(s).some(k => s[k] !== was[k]) || !b.rdAt) b.rdAt = t.id;
  for (const k of rdOpen(b)) { const r = b.riddles[k]; if (!RIDDLES[k].done(s)) { r.vain = (r.vain || 0) + 1; continue; } r.done = R.day; if (!r.heard) continue; const p = b.people.find(q => q.id === r.pid); if (p) { xp(p, 'thought', 6); p.mood = clamp((p.mood == null ? .7 : p.mood) + .05, 0, 1); }
    const x = `${r.who} laughs out loud: that is what they could not stop thinking about.`; if (said.includes(x)) continue; said.push(x); msg(R, x, 'good'); }
  return said; }
// who speaks: whoever saw it happen begins; what is remembered comes from the others in turn, the older ones first
function rdWho(R, b, k, n) { const L = cAdults(b).filter(p => p.age >= 14); if (n === 1) { const t = (b.techs || []).find(t => t.draft && (RIDDLES[k].saw || []).includes(t.seen)), p = t && L.find(p => nameOf(R, p) === t.seenBy); if (p) return p; }
  const last = (b.riddles[k] || {}).pid; return L.filter(p => p.id !== last || L.length < 2).sort((x, y) => (y.age + hash2(y.id, n, R.seed + k.length) * 30) - (x.age + hash2(x.id, n, R.seed + k.length) * 30))[0] || null; }
function rdStep(R, b) {
  if (R.day % TICKS_PER_DAY !== 9 || b.trek || rdKnown(b)) return; const s = rdSaw(b), Q = b.riddles || (b.riddles = {});
  for (const k of rdOpen(b)) if (RIDDLES[k].done(s)) Q[k].done = R.day; // solved before anybody spoke of it
  // what a riddle speaks of catches the eye of those who are out foraging, once it has been said aloud
  for (const k of rdHeard(b)) { const f = RIDDLES[k].wants, e = f && b.finds[f]; if (!f || Q[k].heard < 2 || (e && e.n >= 2) || !b.jobs.forage || hash2(R.day, 1511, R.seed) > RD.look) continue; const i = findNear(R, b.camp, f)[0], F = FINDS[f]; if (i < 0 || F.C > b.foodC) continue;
    srcUse(R, i, 'f:' + f, 1); takeFood(b, F.C); b.C += F.C; const q = e || (b.finds[f] = { n: 0, tests: {}, known: false, day: R.day }); q.n++; q.C = (q.C || 0) + F.C; q.seen = true; const p = someAdult(R, b); msg(R, `${p ? nameOf(R, p) : 'A forager'} kept an eye on the old trees and brought back a hoof-shaped fungus.`, 'good'); }
  // a riddle nobody has spoken of yet comes before a further clue to an old one
  const wait = rdOpen(b).find(k => Q[k].n > (Q[k].heard || 0)); if (wait) return; // one at a time: the last one has not been heard yet
  for (const k of Object.keys(RIDDLES).sort((x, y) => (Q[x] ? Q[x].n : 0) - (Q[y] ? Q[y].n : 0))) { const W = RIDDLES[k], r = Q[k]; if ((r && r.done) || !W.on(s) || W.done(s)) continue; if (W.wants && !(b.finds[W.wants] && b.finds[W.wants].n >= 1) && findNear(R, b.camp, W.wants)[0] < 0) continue; // no use sending them after what does not grow here
    if (r && (r.n >= W.clues.length || (R.day - r.day < RD.days * TICKS_PER_DAY && (r.vain || 0) < RD.tries))) continue; const n = r ? r.n + 1 : 1, p = rdWho(R, b, k, n); if (!p) return;
    Q[k] = { n, heard: r ? r.heard : 0, who: nameOf(R, p), pid: p.id, day: R.day, vain: 0 }; msg(R, `${nameOf(R, p)} cannot stop thinking about something: "${W.name}". Hear it at the council.`, 'good'); return; } }
// ---- at the council
function rdTopics(R, b) { const c = cTalk(b); return rdOpen(b).filter(k => { const r = b.riddles[k]; return r.n > (r.heard || 0) || (c && !c.done && c.id === 'q' + k + r.n); }).map(k => { const r = b.riddles[k]; return { id: 'q' + k + r.n, kind: 'riddle', k, who: r.who, title: RIDDLES[k].name, sub: `A riddle, from ${r.who}` }; }); }
function rdRaise(R, b, T, say, pick) { const r = b.riddles[T.k], C = rdClue(b, T.k), me = b.people.find(p => p.id === r.pid) || cByName(R, b, r.who); say(me, C.say, ''); const o = pick(p => p !== me, 4); if (o) say(o, C.and, ''); r.heard = r.n; }
// the method to go on with: the one that got furthest, or the picture of what somebody saw
function rdBench(R, b, k) { const T = b.techs || [], t = T.find(t => t.id === b.rdAt && !t.who) || T.find(t => t.draft && !t.who && (RIDDLES[k].saw || []).includes(t.seen)) || T.find(t => t.draft && !t.who); return t || newTech(b, [tqStep()], { place: workPlace(R, b) }); }
