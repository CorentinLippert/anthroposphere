// ---------------------------------------------------------------- noticing something new
// Two ways lead to the things that no recipe hands out: music, medicine, beads, hotter fires.
// 1. At the bench: whoever tries a method notices what really happened in it. tech.js marks the moment (r.sg: a beat that keeps
//    going, breath on embers, clay slid off a stick...); here the person who did it learns from it, and shows the others at the gatherings.
// 2. At the council: somebody who has done the same work for a long time has an idea, when there is a need for it and what it takes
//    has been seen. It is unfinished: they bring a sketch to the bench,
//    and nothing is known before somebody has worked out the rest there (ideas.js).
// Randomness here uses hash2, never R.rnd, so the world's dice stay the same.
const SIGN = { xp: { gather: 120, nature: 120, craft: 40, story: 40 }, xp0: 25, wait: 12, gap: 8, aside: 20, hurt: .8, heal: .05, most: 3 }; // experience it takes to have an idea (what everybody does all day takes more of it), days an idea waits for the council, days between two ideas, days before one that was set aside comes back, health below which somebody holds out an arm, what one treatment gives, how many unfinished ideas may lie on the bench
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
// pitch: how far they got; gap: what they cannot solve; by: the work that leads to it; hurt: thought up when somebody suffers; ready: they have seen what it takes, and it is of use to them
const sgSeen = (b, ...ks) => ks.some(k => matFound(b, k));
const SIGN_WAYS = {
  bandage: { name: 'Stop the bleeding', by: ['heal', 'gather'], hurt: 1, fan: 'My brother bled for a whole day. I would have tried anything.', ready: b => sgSeen(b, 'bark', 'hide', 'grass'), doubt: ['It will stick to the wound.'],
    pitch: 'When I press my hand on a cut, it stops bleeding.', gap: 'But I cannot sit there all night. Something else should do the pressing, and stay where it is when they move.', tip: 'Something soft and wide, wound round the arm more than once, would hold it closed.' },
  poultice: { name: 'Close a cut like a tree does', by: ['heal', 'gather'], hurt: 1, fan: 'The trees do know how to heal.', ready: b => sgSeen(b, 'resin'), doubt: ['We are not trees.'],
    pitch: 'When a pine is cut, it closes the cut by itself, and nothing rots under it. Our skin just stays open.', gap: 'I want to close this wound the way the pine does, but I have not found out how.', tip: 'What closes the cut of the pine is sticky. Have you tried to press some of that on the wound?' },
  tea: { name: 'The bark that stills pain', by: ['heal', 'nature'], hurt: 1, fan: 'If it takes the pain away, let it be bitter.', ready: b => !!(b.finds.willow && b.finds.willow.n >= 1), doubt: ['Bitter things are poison.'],
    pitch: 'I chewed this bark from the riverside, and my tooth went quiet.', gap: 'But the sick are too weak to chew, and the children spit it out. There must be an easier way to get what is in it.', tip: 'A hide that lies in the water for long turns the water brown. The bark could lie in water too, for a long time.' },
  rhythm: { name: 'The sound of two sticks', by: ['story', 'music'], fan: 'My feet moved before I knew it.', ready: (b, R) => b.fire.lit && b.fed > .85 && R.day > 12 * TICKS_PER_DAY, doubt: ['It will bring the wolves.'],
    pitch: 'Last night one stick fell on another, and everyone looked up. There is something in that sound.', gap: 'But it was over at once. A single knock is only a noise. I want it to become something that we can all feel.', tip: 'Do it again, and then again. My feet were waiting for the second knock.' },
  bore: { name: 'A bone that sings', by: ['music', 'craft'], fan: 'It sounded like a bird that knows us.', ready: b => knows(b, 'rhythm') && sgSeen(b, 'bone') && sgSeen(b, 'flint'), doubt: ['It wails like a ghost.'],
    pitch: 'The wind sang in a broken bone today. With a hole in its side, I could change the sound with my finger.', gap: 'But when I hit the bone, it splits. I need a way through it that does not break it.', tip: 'Do not hit it. Take a sharp flake, press it on one spot and turn it, for a long time.' },
  ornament: { name: 'A bone to wear', by: ['spirit', 'craft'], fan: 'Then a stranger can see from afar that I am one of you.', ready: b => sgSeen(b, 'bone') && !!hasCord(b), doubt: ['It is one more thing to carry.'],
    pitch: 'I want to wear a piece of the first deer I killed, on a cord round my neck. We could all wear one, and know each other by it.', gap: 'But the bone slides off the cord. I have lost it twice already.', tip: 'A cord slides off what is smooth. Make a hole with a sharp flake that you press and turn, and tie the cord afterwards.' },
  string: { name: 'The strength of a bent branch', first: 1, /* the picture that its icon shows */ by: ['hunt', 'craft'], fan: 'It threw a twig right over the fire. Did you see?', ready: b => sgSeen(b, 'pole', 'stick') && !!hasCord(b) && b.stats.hunted > 0, doubt: ['My father hunted with a spear, and we ate.'],
    pitch: 'The deer hear me long before my spear can reach them. But a bent branch snaps back faster than my arm, and it could throw something light for us.', gap: 'I just cannot keep it bent. As soon as I let go, it is a straight branch again. Something has to hold both ends.', tip: 'The cord lies there already. Wind it round one end, and then round the other end, while the branch is still pressed down.' },
  needle: { name: 'A splinter that pulls a thread', by: ['craft', 'gather'], fan: 'The wind comes in everywhere, under this hide.', ready: (b, R) => sgSeen(b, 'bone') && sgSeen(b, 'hide') && (!!hasCord(b) || sgSeen(b, 'sinew')) && coldWinters(R), doubt: ['You will only prick your fingers.'],
    pitch: 'A good blow on a bone gives a long thin splinter. One of those could slip through a hide and pull a thread after it, and then the hide would stay closed round us.', gap: 'But the thread does not hold on to it. The splinter needs more work, and I do not know what kind.', tip: 'A thread holds on to a hole. Put the sharp flake on the thick end of the splinter, press it down and turn it.' },
  fishtrap: { name: 'A basket that keeps the fish', by: ['fish', 'gather'], fan: 'Then the river works, and we sleep.', ready: (b, R) => knows(b, 'weave') && !!hasCord(b) && trWater(R, b), doubt: ['A fish is not that stupid.'],
    pitch: 'A fish swam into my basket today, all by itself. A basket could catch fish while we sleep.', gap: 'But it turned round and was gone. Going in must be easy, and coming out must be hard, and one basket alone cannot do that.', tip: 'Make a second basket and put it in the mouth of the first. Then tie the two together, so that the fish cannot push them apart.' },
  fatBoil: { name: 'The fat inside the bones', by: ['gather', 'hunt'], fan: 'My tongue still remembers the last marrow.', ready: b => b.fire.lit && sgSeen(b, 'bone') && b.water !== false && b.stats.hunted > 0, doubt: ['The stones will burst and take an eye.'],
    pitch: 'We throw the bones away, and there is fat in every one of them. I dropped a stone from the fire into the water, and the water jumped. Hot water could draw that fat out.', gap: 'But one stone cools down too soon, and a whole bone gives almost nothing. I have not found the right way yet.', tip: 'Heat many stones at once, and leave them in the fire for long. And break the bones first: the fat is inside.' },
  tar: { name: 'Black drops from white bark', by: ['craft', 'nature'], fan: 'It is still on my thumb. It has been there for three days.', ready: b => b.fire.lit && sgSeen(b, 'birchbark'), doubt: ['Without air a fire dies.'],
    pitch: 'Birch bark sweats black drops just before it burns, and they stick like nothing else.', gap: 'But then the flame eats them. The bark has to get very hot without ever burning, and I do not know how.', tip: 'Under the ground nothing burns. Dig a hole for the bark, close it with clay, and make the fire on top.' },
  green: { name: 'The stone that leaves its colour', by: ['nature', 'gather'], fan: 'I have never seen a stone with the colour of leaves.', ready: b => !!(b.finds.malachite && b.finds.malachite.n >= 1), doubt: ['Stones are heavy enough already.'],
    pitch: 'I carried this green stone all day, and the colour stayed on my hand. No other stone does that.', gap: 'I want to know what is in it. We should try it on other things and look closely.', tip: 'My ochre leaves a line when I rub it on a hard stone. Rub yours, and look at the line.' },
  draft: { name: 'White embers', by: ['build'], fan: 'I saw it glow white. I had to step back.', ready: b => b.fire.lit && (sgSeen(b, 'clay') || !!(b.finds.malachite && b.finds.malachite.n >= 1)), doubt: ['Sparks will fly into the beds.'],
    pitch: 'When the wind blows into the embers, they turn white, and I can hardly stand beside them.', gap: 'But the wind comes when it likes. We need our own.', tip: 'We carry a wind inside us. Blow on the embers from close by.' },
  blowpipe: { name: 'All of the breath in one spot', by: ['build'], fan: 'Clever. I would keep my eyebrows.', ready: b => knows(b, 'draft') && sgSeen(b, 'reed'), doubt: ['I get dizzy from blowing.'],
    pitch: 'My breath makes the embers hotter, but most of it goes past them. It should all land on one spot.', gap: 'Something between my mouth and the fire has to lead it there. I am still looking for the right thing.', tip: 'A reed is empty inside. Lay one between your mouth and the fire.' },
  tube: { name: 'A pipe that does not burn', by: ['build', 'craft'], fan: 'Clay does not burn. That is what we need.', ready: b => knows(b, 'draft') && sgSeen(b, 'clay'), doubt: ['It will crack.'],
    pitch: 'A pipe of clay could lie right inside the fire. Clay does not burn.', gap: 'But when I push a hole into wet clay, it closes again behind my finger. I need something that keeps it open while I work.', tip: 'Leave something in it. Roll the clay round a stick, and pull the stick out at the end.' },
  bellows: { name: 'A bag that breathes', by: ['build', 'craft'], fan: 'A giant that never runs out of breath!', ready: b => (knows(b, 'tube') || knows(b, 'blowpipe')) && sgSeen(b, 'hide') && !!hasCord(b), doubt: ['That is a good hide you want to ruin.'],
    pitch: 'We blow until we fall over. A hide holds more air than all of us together, and if we squeeze it, it breathes for us.', gap: 'But the air escapes on every side. It has to come out in one place only, and that part is not solved.', tip: 'Tie the hide tightly round a hollow reed. Then the air has only one way out.' },
};
const sgKnows = (b, w) => w === 'green' ? !!(b.finds.malachite && b.finds.malachite.known) : knows(b, w);
// who comes up with it: whoever has done that work longest, if it was long enough
function sgWho(b, W) { let best = null, v = 1; for (const p of b.people) { if (p.age < 14) continue; for (const d of W.by) { const x = ((p.xp || {})[d] || 0) / (SIGN.xp[d] || SIGN.xp0) + (enl(p, d) ? 1 : 0); if (x >= v) { v = x; best = p; } } } return best; }
function signStep(R, b) {
  if (R.day % TICKS_PER_DAY !== 11 || b.trek) return; sgLook(R, b); const L = b.signIdeas = (b.signIdeas || []).filter(x => !sgKnows(b, x.w) && !(x.on && !idTech(b, x.w))); // an idea whose sketch was rubbed out may come back
  for (const x of L) if (!x.on && !x.aside && R.day - x.day > SIGN.wait * TICKS_PER_DAY) x.aside = R.day; if (L.some(x => !x.aside && !x.on) || L.filter(x => x.on).length >= SIGN.most) return;
  const hurt = sgHurt(b).length > 0, soon = R.day < (b.signNext || 0); if (soon && !hurt) return; // while somebody suffers, healing does not wait its turn
  Object.keys(SIGN_WAYS).some((w, i) => { const W = SIGN_WAYS[w]; if (sgKnows(b, w) || (W.hurt ? !hurt : soon) || L.some(x => x.w === w && (x.on || R.day - x.aside < SIGN.aside * TICKS_PER_DAY)) || !W.ready(b, R) || hash2(R.day, 1409 + i, R.seed) > (W.hurt ? .35 : .12)) return false;
    const p = sgWho(b, W); if (!p) return false; b.signIdeas = L.filter(x => x.w !== w); b.signIdeas.push({ w, who: nameOf(R, p), pid: p.id, day: R.day }); b.signNext = R.day + SIGN.gap * TICKS_PER_DAY;
    msg(R, `${nameOf(R, p)} has an idea, but it is not finished: "${W.name}". Hear it at the council.`, 'good'); return true; }); }
