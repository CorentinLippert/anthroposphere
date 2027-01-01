// ---------------------------------------------------------------- building on the water, in a tree, in the rock: it comes from the people
// Nobody can do this at the start, and the building screen does not speak of it. Somebody who has built a good deal, and sees the right
// place near the fire, brings it to the council as an unfinished idea (signs.js, ideas.js). Once it has been heard the place is open in the
// building screen. Whoever puts up the first one knows how, the others learn it from them at the gatherings (mind.js), and when the last
// one who knows it dies it has to be thought of again. What stands already keeps standing.
// built: own buildings that have to stand first; xp: building experience it takes; odds: chance a day, once all of it is there
const PC_KEY = { tree: 'perchTree', rock: 'perchRock', water: 'perchWater' }, PC_RIPE = { tree: { built: 1, xp: 15 }, rock: { built: 2, xp: 45 }, water: { built: 3, xp: 70 } };
const pcBuilt = b => (b.shelters || []).filter(s => !s.isNew && !s.strip).length, pcBestXp = b => Math.max(0, ...b.people.filter(p => p.age >= 14).map(p => (p.xp || {}).build || 0));
const pcNear = (R, b, on) => !!pcBest(R, b, { parts: [{ id: 1, k: 'site', on, x: 0, y: 0, tx: on === 'rock' ? 0 : 1, ty: on === 'rock' ? 1 : 0 }, ...(on === 'rock' ? [{ id: 2, k: 'dig', x: -1.2, y: -2.6, x2: 1.2, y2: 0 }] : [[-1, -1], [1, 1]].map(([x, y], i) => ({ id: i + 2, k: 'pole', x, y, tx: x, ty: y, ap: [x, y, 1.6] })))], cov: {}, fits: [] });
const pcRipe = (b, R, on) => { const W = PC_RIPE[on]; return pcBuilt(b) >= W.built && (pcBestXp(b) >= W.xp || hasWise(b, 'build')) && !(on === 'rock' && !((b.caps || {}).dig >= 15)) && !(on === 'water' && !hasCord(b)) && pcNear(R, b, on); };
const pcIdea = (b, on) => (b.signIdeas || []).find(x => x.w === PC_KEY[on] && x.on) || null;
const pcOpen = (b, on) => !on || knows(b, PC_KEY[on]) || !!pcIdea(b, on); // may they draw and build there
INSIGHTS.push(
  { k: 'perchTree', t: 'perch', p: 0, c: () => false, s: '{n} finished a house in the boughs of a tree. The night is quiet up there, and nothing that walks on four legs comes near the children.' },
  { k: 'perchRock', t: 'perch', p: 0, c: () => false, s: '{n} finished a home inside the rock. No wind gets in, and the walls are as warm in winter as they are cool in summer.' },
  { k: 'perchWater', t: 'perch', p: 0, c: () => false, s: '{n} finished a house that stands in the water. The posts hold, and the floor stays dry above the waves.' });
SIGN_XP.perch = 'build';
Object.assign(SIGN_WAYS, {
  perchTree: { name: 'To sleep where the birds sleep', can: 'Build in trees', perch: 'tree', by: ['build'], xp: { build: PC_RIPE.tree.xp }, odds: .3, fan: 'Up there I would sleep with both eyes closed.', ready: (b, R) => pcRipe(b, R, 'tree'), doubt: ['And who catches the child that rolls over?'],
    pitch: 'Every night something walks round our huts. Nothing ever walks round the nest in the old tree. Its boughs carry me easily, and they could carry more.', gap: 'But a bough is no floor. We would need beams from one bough to the next, something flat to lie on, and a way up. I have not worked that out.' },
  perchRock: { name: 'A cave of our own', can: 'Dig homes into the rock', perch: 'rock', by: ['build'], xp: { build: PC_RIPE.rock.xp }, odds: .3, fan: 'A cave just where we want it!', ready: (b, R) => pcRipe(b, R, 'rock'), doubt: ['The hill will come down on our heads.'],
    pitch: 'I dug into the rock over there, and it comes loose in flakes. Behind the first hand of stone it is dry, and out of the wind. We do not have to look for a cave. We can make one.', gap: 'But where I dug too wide, the roof broke off. I do not know how large a room can be before it falls.' },
  perchWater: { name: 'A house with wet feet', can: 'Build on the water', perch: 'water', by: ['build'], xp: { build: PC_RIPE.water.xp }, odds: .3, fan: 'We could fish from our beds.', ready: (b, R) => pcRipe(b, R, 'water'), doubt: ['The water takes back whatever you put into it.'],
    pitch: 'I pushed a pole into the bed of the water, and I could not pull it out again. If poles hold that well, they can carry a house, and the wolves would have to swim.', gap: 'But everything has to stay above the water, the floor too, and nobody has ever built a floor that hangs in the air.' } });
// the first one stands: those who built it know how now; those who build a later one get better at it
function pcLearn(R, b, s, team) { const on = pcOn(s), k = PC_KEY[on]; if (!on || !team.length) return; const first = !knows(b, k), x = pcIdea(b, on), by = team.slice().sort((p, q) => ((q.xp || {}).build || 0) - ((p.xp || {}).build || 0))[0];
  if (first) { if (!knowsFlag(b, k)) { const t = sgLearn(R, b, by, k); if (t) msg(R, t, 'good'); } else { giveSkill(by, k, 1); (b.skillMax = b.skillMax || {})[k] = 1; } } // thought of before, and forgotten
  for (const p of team) giveSkill(p, k, Math.min(1, Math.max(.5, skillOf(p, k) + .2))); const me = x && b.people.find(p => p.id === x.pid); if (me) giveSkill(me, k, .5); }
// how well they do it: with nobody who has done it before, the work is slow and not as good
const pcCraft = (s, team) => { const on = pcOn(s); return on ? .7 + .3 * Math.max(0, ...team.map(p => skillOf(p, PC_KEY[on]))) : 1; };
if (typeof module !== 'undefined') module.exports = { pcOpen, pcRipe, pcLearn };
