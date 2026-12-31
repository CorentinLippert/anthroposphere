// ---------------------------------------------------------------- can we eat it?
// Nobody knows which berries, mushrooms and barks are good. Somebody tries a little and the others watch: who eats it among the
// animals, what it does on the lips, what one small bite does by the next morning, what a handful does. Nothing is told before it
// has happened, and one careful test can still be wrong: a pale mushroom tastes mild, and the cramps come a day later.
// What the taster learns is theirs first (p.skills['f:...']); the others learn it at the gatherings, and it can be lost again.
// Randomness here uses hash2, never R.rnd.
const TS_DAY = TICKS_PER_DAY;
const TASTE = {
  redberry: { know: 'Recognise the shiny red berries', sick: 5, watch: 'Birds peck at them all morning and fly off as if nothing happened. But a bird is not a person.', lips: 'The juice burns on the lips, and it is very bitter.', bite: 'One berry, and then a night of cramps and vomiting. By morning the worst was over.', eat: 'The vomiting began before dark and did not stop until morning.' },
  blueberry: { know: 'Recognise the dusky blue berries', food: 'berries', watch: 'Birds and a fox eat them, and come back for more. But a fox is not a person.', lips: 'The juice is sweet. Nothing burns.' },
  palecap: { know: 'Recognise the pale white mushroom', sick: 26, watch: 'Slugs have eaten holes in it, and crawl on. But a slug is not a person.', lips: 'Nothing burns. It smells mild, almost pleasant.', bite: 'The first night was quiet. Then, a day later, came terrible cramps.', eat: 'The first night was quiet. Then, a day later, came terrible cramps, and no strength to stand.' },
  browncap: { know: 'Recognise the brown fleshy mushroom', food: 'greens', watch: 'Deer nibble at it, and so do slugs. But a deer is not a person.', lips: 'It smells of nuts. Nothing burns.' },
  willow: { know: 'Recognise the bitter bark', cure: 1, watch: 'Beavers strip the bark and eat it. But a beaver is not a person.', lips: 'So bitter that the whole mouth pulls together.', bite: 'Very bitter. But by morning the aching tooth had gone quiet.' },
  salt: { know: 'Recognise the white crust that keeps meat', watch: 'Deer come at dusk and lick it off the rocks. They would not walk so far for nothing.', lips: 'Sharp, like sweat and tears. A little of it makes food taste better.', meat: 'After three days the plain piece of meat stinks. The piece rubbed with the white crust still smells clean.' },
};
const TASTE_WAYS = {
  watch: { name: 'Watch which animals eat it', risk: 'No risk. Takes two days.', n: 0 },
  lips: { name: 'Smell it and touch it to the lips', risk: 'Hardly any risk. Takes a few hours.', n: 1 },
  bite: { name: 'Eat one small bite', risk: 'They may fall ill. Everyone waits until the next morning.', n: 1 },
  eat: { name: 'Eat a handful', risk: 'If it is bad they fall very ill, and may die. Takes two nights.', n: 5 },
  meat: { name: 'Rub it into meat, and lay plain meat beside it', risk: 'No risk. Takes three days.', n: 1 },
};
const TASTE_WELL = { bite: 'Woke up well. One small bite does not prove much yet.', eat: 'Ate a handful, and stayed well for two nights and a day.' };
const tsMorning = (R, n = 1) => (Math.floor(R.day / TS_DAY) + n) * TS_DAY + 2;
const tsWays = f => f === 'salt' ? ['watch', 'lips', 'meat'] : f === 'willow' ? ['watch', 'lips', 'bite'] : ['watch', 'lips', 'bite', 'eat'];
const tsRun = (b, f) => (b.tasting || []).find(x => x.f === f && !x.late);
const tsFolk = b => b.people.filter(p => p.age >= 14).sort((x, y) => y.health - x.health);
const tsKnows = (p, f) => skillOf(p, 'f:' + f) >= SKILL_MIN;
// does this person leave it alone? Because they know what it does, or because everyone was told to
function tsAvoid(b, p, f) { const e = b.finds[f]; return !!e && (!!e.shun || (!!FINDS[f].poison && e.known && (!p || tsKnows(p, f)))); }
// how many of the foragers know a good thing when they see it
function tsShare(b, f) { const L = workersOf(b, 'forage').filter(Boolean); /* workersOf gives null for a place that nobody fills */ return L.length ? L.filter(p => tsKnows(p, f)).length / L.length : 0; }
function tsCan(R, b, f, w, p) { const e = b.finds[f];
  if (!e || !TASTE[f] || !tsWays(f).includes(w)) return 'Nobody can do it.'; if (e.known) return 'They know it already.'; if (tsRun(b, f)) return 'Wait and see how this one ends first.';
  if (w === 'watch' && findNear(R, b.camp, f)[0] < 0) return 'None of it grows or lies near the camp now.';
  if (TASTE_WAYS[w].n && e.n < 1) return 'There is none left to try.'; if (w === 'meat' && !((b.food.meat || 0) > 1e-6)) return 'There is no meat at the camp.';
  if (!p || p.age < 14) return 'Nobody can do it.'; if ((b.tasting || []).some(x => x.pid === p.id)) return `${nameOf(R, p)} is still busy with the last try.`; return ''; }
function tsStart(R, b, f, w, pid) {
  const p = b.people.find(q => q.id === pid), why = tsCan(R, b, f, w, p); if (why) return { ok: false, why }; const e = b.finds[f], T = TASTE[f], who = nameOf(R, p), W = TASTE_WAYS[w];
  if (W.n) useFind(R, b, f, Math.min(W.n, e.n)); const ill = !!FINDS[f].poison && (w === 'bite' || w === 'eat'), x = { f, w, pid, who, day: R.day, due: w === 'watch' ? R.day + 2 * TS_DAY : w === 'lips' ? R.day + 3 : w === 'meat' ? R.day + 3 * TS_DAY : tsMorning(R, w === 'eat' ? 2 : 1) };
  if (ill) x.sick = R.day + T.sick; (b.tasting = b.tasting || []).push(x); return { ok: true, x }; }
function tsNote(R, b, x, t, r) { const e = b.finds[x.f], L = e.tried = e.tried || []; L.push({ w: x.w, who: x.who, day: R.day, t, r }); if (L.length > 8) L.shift(); }
// somebody now knows what it is, and is the first to know
function tsLearn(R, b, p, f) { const e = b.finds[f], T = TASTE[f], k = 'f:' + f, had = e.known; e.known = true; e.sk = 1; if (!had) e.who = nameOf(R, p); giveSkill(p, k, 1); (b.skillMax = b.skillMax || {})[k] = 1; if (had) return;
  e.shun = false; if (T && T.food && e.n > 0) { const c = e.C || 0; b.food[T.food] = (b.food[T.food] || 0) + c; b.foodC += c; e.n = 0; e.C = 0; } // what lay there untried goes to the food (its carbon was the band's already)
  if (FINDS[f].poison && e.n > 0) { b.C -= e.C || 0; R.litC[b.camp] += e.C || 0; e.n = 0; e.C = 0; } } // and the bad ones are thrown away
function tsDone(R, b, x) { b.tasting = b.tasting.filter(q => q !== x); }
function tasteStep(R, b) {
  for (const x of (b.tasting || []).slice()) { const p = b.people.find(q => q.id === x.pid), e = b.finds[x.f], F = FINDS[x.f], T = TASTE[x.f]; if (!p || !e) { tsDone(R, b, x); continue; }
    if (x.sick && R.day >= x.sick) { const dose = F.poison * (x.w === 'bite' ? .25 : .85 + .5 * hash2(p.id, x.day, 2203)); p.health -= dose; tsNote(R, b, x, T[x.w], 'bad'); tsDone(R, b, x); xp(p, 'nature', 6); tsLearn(R, b, p, x.f);
      lifeLog(R, p, `Tried ${F.look.toLowerCase()} for the others, and fell ill.`);
      for (const q of b.people) if (q !== p && q.age >= 12) giveSkill(q, 'f:' + x.f, .2); // everyone who watched saw it
      if (p.health <= 0) { b.people.splice(b.people.indexOf(p), 1); b.deaths++; if (typeof ritesOnDeath === 'function') ritesOnDeath(R, b, p); b.griefUntil = R.day + 120; msg(R, `${x.who} died from what they tried: ${F.look.toLowerCase()}. Nobody who was there will touch it again.`, 'bad'); }
      else msg(R, `${x.who} fell ill from ${F.look.toLowerCase()}. ${T[x.w]}`, 'bad'); tsTell(R); continue; }
    if (x.late || R.day < x.due) continue;
    const well = x.w === 'bite' || x.w === 'eat', t = well && T[x.w] && !x.sick ? T[x.w] : well ? TASTE_WELL[x.w] : T[x.w], sure = !x.sick && (x.w === 'eat' || x.w === 'meat' || (x.w === 'bite' && T.cure));
    tsNote(R, b, x, t, sure ? 'good' : 'hint'); xp(p, 'nature', 2); if (x.sick) x.late = 1; else tsDone(R, b, x); // the body may still have something to say
    if (sure) { if (T.cure) p.health = Math.min(1, p.health + .1); tsLearn(R, b, p, x.f); lifeLog(R, p, `Found out something new: ${techName0('f:' + x.f).toLowerCase()}.`); msg(R, `${x.who}: ${t} ${F.use}`, 'good'); } else msg(R, `${x.who}: ${t}`, 'info');
    tsTell(R); }
  if (R.day % TS_DAY !== 5) return;
  for (const f in TASTE) { const e = b.finds[f], k = 'f:' + f; if (!e || !e.known) continue;
    if (!e.sk) { e.sk = 1; const p = b.people.find(q => nameOf(R, q) === e.who); if (p) giveSkill(p, k, 1); for (const q of b.people) if (!p && q.age >= 12) giveSkill(q, k, .5); (b.skillMax = b.skillMax || {})[k] = 1; continue; } // known from an older game, or found out another way
    if (!b.people.some(p => tsKnows(p, f))) { e.known = false; e.sk = 0; e.who = null; e.tried = []; e.tests = {}; msg(R, `Nobody left alive knows what ${FINDS[f].look.toLowerCase()} can do. Somebody has to try it again.`, 'bad'); } } }
let tsTell = () => { }; // the screen shows the news (tasteui.js)
