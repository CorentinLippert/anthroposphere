// ---------------------------------------------------------------- noticing something new
// Two ways lead to the things that no recipe hands out: music, medicine, beads, hotter fires.
// 1. At the bench: whoever tries a method notices what really happened in it. tech.js marks the moment (r.sg: a beat that keeps
//    going, breath on embers, clay slid off a stick...); here the person who did it learns from it, and shows the others at the gatherings.
// 2. At the council: somebody who has done the same work for a long time has an idea, when there is a need for it and what it takes
//    has been seen. They only ask; nothing is known before the circle takes it up.
// Randomness here uses hash2, never R.rnd, so the world's dice stay the same.
const SIGN = { xp: { gather: 120, nature: 120, craft: 40, story: 40 }, xp0: 25, wait: 12, gap: 8, aside: 20, hurt: .8, heal: .05 }; // experience it takes to have an idea (what everybody does all day takes more of it), days an idea waits for the council, days between two ideas, days before one that was set aside comes back, health below which somebody holds out an arm, what one treatment gives
const sgHurt = b => b && b.people ? b.people.filter(p => p.health < SIGN.hurt).sort((x, y) => x.health - y.health) : [];
const sgKeen = p => p.mat === 'tool' && p.parts ? Math.max(0, ...p.parts.map(sgKeen)) : (TQ_MAT[p.mat] || {}).stone && p.mat !== 'bone' ? p.edge || 0 : 0; // how keen a stone point is, also when it is tied to a stick
const SIGN_XP = { op: 'craft', joint: 'craft', kiln: 'build', med: 'heal', spirit: 'spirit' };
// somebody learns something nobody could do: they do it well at once, the others learn it from them
function sgLearn(R, b, p, k, from) {
  const I = INSIGHTS.find(i => i.k === k); if (!I || knows(b, k)) return null; const who = nameOf(R, p), K = b.know;
  if (I.t === 'op') K.ops[k] = 1; else if (I.t === 'joint') K.joints[k] = 1; else if (I.t === 'kiln') (K.kiln = K.kiln || {})[k] = 1; else (K.misc = K.misc || {})[k] = 1;
  K.who[k] = who; K.from[k] = from || inspiredBy(b, k, b.caps || {}); giveSkill(p, k, 1); (b.skillMax = b.skillMax || {})[k] = 1; xp(p, k === 'rhythm' || k === 'bore' ? 'music' : SIGN_XP[I.t] || 'craft', 8); lifeLog(R, p, `Found out something new: ${techName0(k).toLowerCase()}.`);
  return I.s.replace('{n}', who); }
function sgFind(R, b, f, test, who) { const e = b.finds[f], F = FINDS[f]; if (!e || !F) return null; e.tests[test] = F.tests[test]; if (F.key !== test || e.known) return null; e.known = true; e.who = who; return `${F.tests[test]} ${F.use}`; }
// what the one who tried it noticed. Gives the words for it, to be shown once the scene has been played to its end
function sgApply(R, b, t, out, who) {
  const p = b.people.find(q => nameOf(R, q) === who), said = [], say = s => { if (s) { said.push(s); msg(R, s, 'good'); } }; if (!p) return said;
  for (const r of out.log) if (r.rub) say(sgFind(R, b, r.rub, 'rub', who));
  const sick = sgHurt(b)[0], treat = () => { if (!sick || sick.tended === tqDay(R)) return; sick.tended = tqDay(R); sick.health = Math.min(1, sick.health + SIGN.heal); xp(p, 'heal', 3); };
  for (const k of out.signs) {
    if (k === 'brew') { if (!sick) { said.push('The water turned brown and bitter. Nobody is ill, so nobody drinks it.'); continue; } const n = nameOf(R, sick); treat(); sgFind(R, b, 'willow', 'taste', who); const s = sgLearn(R, b, p, 'tea'); say(s); if (!s) said.push(`${n} drank the bitter water and feels a little better.`); continue; }
    if (k === 'drum') { say(sgLearn(R, b, p, 'rhythm')); continue; }
    if (k === 'bandage' || k === 'poultice') treat();
    const own = (k === 'shapePot' || k === 'weave') && out.log.some(r => r.born.some(q => q.p.vs)), s = sgLearn(R, b, p, k); say(s && own ? k === 'weave' ? `${who} wove the strands round and round into a shape of their own.` : `${who} built wet clay up, round and round, into a shape of their own.` : s); }
  return said; }
// methods from before anybody looked this closely: what comes out of them shows what their finder must have noticed
function sgLook(R, b) { for (const t of b.techs || []) { if (t.sg || !t.who || !(t.okN > 0)) continue; t.sg = 1; const p = b.people.find(q => nameOf(R, q) === t.who) || tqKnowers(b, t)[0]; if (!p) continue;
    for (const k of tqSim(b, { steps: t.tried || t.steps, place: t.place }, { ideal: true }).signs) if (['lash', 'weave', 'shapePot', 'draft', 'tube'].includes(k)) { const s = sgLearn(R, b, p, k); if (s) msg(R, s, 'good'); } } }
// ---------------------------------------------------------------- ideas of people who know their work
// by: the work that leads to it; hurt: thought up when somebody suffers; ready: they have seen what it takes, and it is of use to them
const sgSeen = (b, ...ks) => ks.some(k => matFound(b, k));
const SIGN_WAYS = {
  bandage: { name: 'Bind the wound', go: 'Bind wounds', by: ['heal', 'gather'], hurt: 1, fan: 'My brother bled for a whole day. I would have tried anything.', ready: b => sgSeen(b, 'bark', 'hide', 'grass'),
    pitch: 'When I press my hand on a cut, it stops bleeding. But I cannot sit there all night. What if we wrap something soft around it, tight?', doubt: ['It will stick to the wound.', 'Let it breathe, my mother always said.'], fx: 'Wounds do less harm, and people recover faster.' },
  poultice: { name: 'Put resin on the wound', go: 'Use resin on wounds', by: ['heal', 'gather'], hurt: 1, fan: 'The trees do know how to heal.', ready: b => sgSeen(b, 'resin'),
    pitch: 'When a pine is cut, it closes the cut with its own resin, and nothing rots under it. Why should that not work on us?', doubt: ['We are not trees.', 'It will burn on open skin.'], fx: 'Wounds stay clean: they do less harm, and people recover faster.' },
  tea: { name: 'Drink the bitter bark', go: 'Make the bitter drink', by: ['heal', 'nature'], hurt: 1, fan: 'If it takes the pain away, let it be bitter.', ready: b => !!(b.finds.willow && b.finds.willow.n >= 1),
    pitch: 'I chewed that bark from the riverside, and my tooth went quiet. If we leave it in water for a night, the sick could drink it.', doubt: ['Bitter things are poison.', 'You first, then.'], fx: 'The first medicine: aches and fever ease, and the sick recover faster as long as there is bark.' },
  rhythm: { name: 'Beat the sticks together', go: 'Sing and beat along', by: ['story', 'music'], fan: 'My feet moved before I knew it.', ready: (b, R) => b.fire.lit && b.fed > .85 && R.day > 12 * TICKS_PER_DAY,
    pitch: 'Last night two sticks knocked together, again and again, and everyone fell silent and listened. I want to do it again, all of us together.', doubt: ['It will bring the wolves.', 'We need our sleep.'], fx: 'Songs at the fire: spirits rise, people learn faster, and some may become musicians. Drums and flutes make it stronger.' },
  bore: { name: 'Blow on a bone with holes', go: 'Make a flute', by: ['music', 'craft'], fan: 'It sounded like a bird that knows us.', ready: b => knows(b, 'rhythm') && sgSeen(b, 'bone') && sgSeen(b, 'flint'),
    pitch: 'The wind sang in a broken bone today. If I turn a sharp flint in it until it goes through, I can choose the sound with my fingers.', doubt: ['A bone is for soup.', 'It wails like a ghost.'], fx: 'They can make holes in bone: flutes, and beads to string on a cord. Work them out on the bench.' },
  ornament: { name: 'Wear bones on a string', go: 'Wear them', by: ['spirit', 'craft'], fan: 'Then a stranger can see from afar that I am one of you.', ready: b => sgSeen(b, 'bone') && !!hasCord(b),
    pitch: 'I want to wear a piece of the first deer I killed. On a cord, round my neck. We could all wear one, and know each other by it.', doubt: ['It is one more thing to carry.', 'What is it good for?'], fx: 'A sign of who belongs together. The council grows stronger, and people think more about the spirits.' },
  string: { name: 'Bend a stick with a string', go: 'Try the bent stick', by: ['hunt', 'craft'], fan: 'It threw a twig right over the fire. Did you see?', ready: b => sgSeen(b, 'pole', 'stick') && !!hasCord(b) && b.stats.hunted > 0,
    pitch: 'The deer hear me long before my spear can reach them. But a bent branch snaps back faster than my arm. If we tie a string from end to end while it is bent, it could throw a light, sharp stick for us.', doubt: ['A twig will not kill a deer.', 'My father hunted with a spear, and we ate.'], fx: 'They know that bent wood and a string can throw. Work it out on the bench: a bow, and light sticks or reeds with a sharp tip.' },
  needle: { name: 'A splinter with an eye', go: 'Try the bone splinter', by: ['craft', 'gather'], fan: 'The wind comes in everywhere, under this hide.', ready: (b, R) => sgSeen(b, 'bone') && sgSeen(b, 'hide') && (!!hasCord(b) || sgSeen(b, 'sinew')) && coldWinters(R),
    pitch: 'A hide over the shoulders flaps open at every step, and the cold walks in. If a thin splinter of bone could pull a thread after it, we could close two hides round a body, front and back.', doubt: ['Hides were good enough for my mother.', 'You will only prick your fingers.'], fx: 'They know that a pointed splinter with a hole can carry a thread. Work it out on the bench: hides sewn one on the other become warm clothes.' },
  fishtrap: { name: 'A basket that fish cannot leave', go: 'Try the fish basket', by: ['fish', 'gather'], fan: 'Then the river works, and we sleep.', ready: (b, R) => knows(b, 'weave') && !!hasCord(b) && trWater(R, b),
    pitch: 'A fish swam into my basket today, turned round, and was gone. If the way in were narrow, like the neck of a smaller basket pushed into the big one, it would never find the way out.', doubt: ['A fish is not that stupid.', 'The water will carry the basket off.'], fx: 'They know that a basket with a narrow way in can catch fish by itself. Work it out on the bench: two baskets, one in the mouth of the other, tied with cord.' },
  fatBoil: { name: 'Cook the bones in water', go: 'Cook the bones', by: ['gather', 'hunt'], fan: 'My tongue still remembers the last marrow.', ready: b => b.fire.lit && sgSeen(b, 'bone') && b.water !== false && b.stats.hunted > 0,
    pitch: 'We throw the bones away, and there is fat in every one of them. I dropped a stone from the fire into the water, and the water jumped. With more such stones it could draw the fat out of broken bones.', doubt: ['Who wants to eat water?', 'The stones will burst and take an eye.'], fx: 'They know that hot stones heat water, and that broken bones give up their fat in it. Work it out on the bench. Fat keeps through the winter.' },
  tar: { name: 'Black drops from white bark', go: 'Try the birch bark', by: ['craft', 'nature'], fan: 'It is still on my thumb. It has been there for three days.', ready: b => b.fire.lit && sgSeen(b, 'birchbark'),
    pitch: 'Birch bark sweats black drops just before it burns, and they stick like nothing else. But then the flame eats them. If it got hot under the ground, where no air comes in, the drops would stay.', doubt: ['Without air a fire dies.', 'It stinks.'], fx: 'They know that birch bark gives tar when it gets hot without air. Work it out on the bench: a hole, a lid that does not burn, and embers on top. Tar holds tools together and keeps water out.' },
  green: { name: 'Look closer at the green stone', go: 'Gather the green stone', by: ['nature', 'gather'], fan: 'I have never seen a stone with the colour of leaves.', ready: b => !!(b.finds.malachite && b.finds.malachite.n >= 1),
    pitch: 'I rubbed the green stone, and the colour stayed on my hand. No other stone does that. There is something in it. We should gather more.', doubt: ['Stones are heavy enough already.', 'You cannot eat it.'], fx: 'Gatherers bring it home when they pass it. In a very hot fire something may come out of it.' },
  draft: { name: 'Give the fire more air', go: 'Feed the fire with air', by: ['build'], fan: 'I saw it glow white. I had to step back.', ready: b => b.fire.lit && (sgSeen(b, 'clay') || !!(b.finds.malachite && b.finds.malachite.n >= 1)),
    pitch: 'When the wind blows into the embers, they turn white and I can hardly stand beside them. We could make that wind ourselves.', doubt: ['It eats the wood twice as fast.', 'Sparks will fly into the beds.'], fx: 'Fire pits can have air tunnels and people who blow into them: much hotter fires.' },
  blowpipe: { name: 'Blow through a reed', go: 'Blow through reeds', by: ['build'], fan: 'All of the breath in one spot. Clever.', ready: b => knows(b, 'draft') && sgSeen(b, 'reed'),
    pitch: 'My breath spreads before it reaches the embers. Through a hollow reed all of it would land on one spot, and I would keep my eyebrows.', doubt: ['The reed will burn.', 'I get dizzy from blowing.'], fx: 'Those who blow into a fire pit can use reeds: a hotter fire with the same breath.' },
  tube: { name: 'Roll clay round a stick', go: 'Make clay pipes', by: ['build', 'craft'], fan: 'Clay does not burn. That is what we need.', ready: b => knows(b, 'draft') && sgSeen(b, 'clay'),
    pitch: 'The reeds burn at the end. If I roll wet clay round a stick and slide the stick out, I have a pipe that the fire cannot eat.', doubt: ['It will crack.', 'Clay again. My hands are still brown.'], fx: 'Clay pipes carry air right into the fire, and do not burn.' },
  bellows: { name: 'A bag that breathes', go: 'Make bellows', by: ['build', 'craft'], fan: 'A giant that never runs out of breath!', ready: b => (knows(b, 'tube') || knows(b, 'blowpipe')) && sgSeen(b, 'hide') && !!hasCord(b),
    pitch: 'We blow until we fall over. A hide, tied shut round a pipe, holds more air than all of us. Squeeze it, and it breathes for us.', doubt: ['That is a good hide you want to ruin.', 'It will leak.'], fx: 'Fire pits can have bellows: the hottest fire there is, with hardly anyone out of breath.' },
};
const sgKnows = (b, w) => w === 'green' ? !!(b.finds.malachite && b.finds.malachite.known) : knows(b, w);
// who comes up with it: whoever has done that work longest, if it was long enough
function sgWho(b, W) { let best = null, v = 1; for (const p of b.people) { if (p.age < 14) continue; for (const d of W.by) { const x = ((p.xp || {})[d] || 0) / (SIGN.xp[d] || SIGN.xp0) + (enl(p, d) ? 1 : 0); if (x >= v) { v = x; best = p; } } } return best; }
function signStep(R, b) {
  if (R.day % TICKS_PER_DAY !== 11 || b.trek) return; sgLook(R, b); const L = b.signIdeas = (b.signIdeas || []).filter(x => !sgKnows(b, x.w)); for (const x of L) if (!x.aside && R.day - x.day > SIGN.wait * TICKS_PER_DAY) x.aside = R.day; if (L.some(x => !x.aside)) return;
  const hurt = sgHurt(b).length > 0, soon = R.day < (b.signNext || 0); if (soon && !hurt) return; // while somebody suffers, healing does not wait its turn
  Object.keys(SIGN_WAYS).some((w, i) => { const W = SIGN_WAYS[w]; if (sgKnows(b, w) || (W.hurt ? !hurt : soon) || L.some(x => x.w === w && R.day - x.aside < SIGN.aside * TICKS_PER_DAY) || !W.ready(b, R) || hash2(R.day, 1409 + i, R.seed) > (W.hurt ? .35 : .12)) return false;
    const p = sgWho(b, W); if (!p) return false; b.signIdeas = L.filter(x => x.w !== w); b.signIdeas.push({ w, who: nameOf(R, p), pid: p.id, day: R.day }); b.signNext = R.day + SIGN.gap * TICKS_PER_DAY;
    msg(R, `${nameOf(R, p)} has an idea: "${W.name}". Talk it over at the council.`, 'good'); return true; }); }
function cDecideSign(R, b, T, v) {
  const A = cAgree(R, b, T), w = T.x.w; if (v === 'yes' && A.yes * 2 < A.n) return { why: `Only ${A.yes} of ${A.n} agree. Most of the circle must agree.` };
  if (v !== 'yes') { T.x.aside = R.day; msg(R, `The council set aside ${T.x.who}'s idea.`, 'info'); cEnd(R, b, T, v); return { ok: true }; }
  const p = b.people.find(q => q.id === T.x.pid) || cAdults(b)[0], who = p ? nameOf(R, p) : T.x.who; let text = null;
  if (p) { if (w === 'green') { const s = sgFind(R, b, 'malachite', 'rub', who); text = s && `${who}: ${s}`; } else { if (w === 'tea') { useFind(R, b, 'willow', 1); sgFind(R, b, 'willow', 'taste', who); } text = sgLearn(R, b, p, w); for (const q of b.people) if (q !== p && q.age >= 12 && A.st[q.id] === 'yes') giveSkill(q, w, .2); } }
  if (text) { msg(R, text, 'good'); (b.wiseLog = b.wiseLog || []).unshift({ who, text, day: R.day }); }
  cEnd(R, b, T, v); return { ok: true }; }
