// ---------------------------------------------------------------- when wolves and people meet
// Every pack remembers how people treated it: fear (0 bold .. 1 runs at the smell of them) and trust (0 none .. 1 lives beside
// them). Every meeting is weighed anew: how hungry and how many the wolves are, how many people, with what weapons, dogs
// and fire, by day or in the dark. What comes of it changes fear and trust, and so the next meeting. Stones and spears make
// a pack shy; scraps make it calm, and from a calm pack comes the wolf that lies down by the fire (prowlStep in herd.js).
// The view sees who stands near whom and plays it out (wolvesui.js); with nobody watching, dangerStep calls wolfTick.
const WOLF = { near: 2.3, rest: 9, calm: .35, friend: .6, look: 1.6 };
// what the player can ask of the people when wolves are near; "own" leaves it to whoever stands there
const WOLF_WAYS = {
  own: { name: 'As they see fit', fx: 'Whoever meets them decides: alone they back away, together they stand.' },
  avoid: { name: 'Keep away', fx: 'People go home when they see wolves. Nobody gets hurt in a hunt, but the wolves grow bolder.' },
  drive: { name: 'Drive them off', fx: 'Shouting, stones and branches. The wolves learn to fear people.' },
  hunt: { name: 'Hunt them', fx: 'Two or more with weapons go after them. Fur and bone, wounds too, and a pack that never trusts people.' },
  feed: { name: 'Leave them scraps', fx: 'Costs a little food each time. The wolves grow calmer, and one day one of them may stay.' },
};
const wolfPacks = R => (R.preds || []).filter(p => p.kind === 'wolf');
const wolfDark = R => { const t = R.day % TICKS_PER_DAY; return t >= DUSK_TICK - 1 && t < TICKS_PER_DAY - 1; };
function wolfInit(R, pr) { if (pr.n != null) return pr; pr.id = R.wolfId = (R.wolfId || 0) + 1; pr.n = 3 + Math.floor(hash2(pr.id, 901, R.seed) * 3); pr.fear = .35 + hash2(pr.id, 902, R.seed) * .3; pr.trust = 0; pr.rest = R.day + 8; pr.meet = null; pr.met = 0; return pr; }
function wolfFeel(pr, fear, trust) { pr.fear = clamp(pr.fear + fear, 0, 1); pr.trust = clamp(pr.trust + trust, 0, 1); }
// how strong a group of people looks to wolves
function wolfFoes(R, b, L, atCamp) {
  const caps = b.caps || {}, weap = Math.max(caps.pierce || 0, caps.throw || 0, (caps.launch || 0) * .8), up = L.filter(p => p.age >= 14 && p.health > .35), dogs = typeof herdDogs === 'function' ? herdDogs(R, b).filter(a => atCamp || L.some(p => p.id === a.carer)) : [];
  let pw = 0; for (const p of L) pw += (p.age >= 14 ? 1 + Math.min(1.1, weap / 45) * (p.role === 'hunt' ? 1.2 : .7) : .2) * clamp(p.health, .3, 1) * ((p.traits || []).includes('bold') ? 1.25 : (p.traits || []).includes('cautious') ? .85 : 1);
  for (const a of dogs) pw += .9 * a.trust; if (atCamp && b.fire.lit) pw += 3; return { pw, weap, up, dogs, kids: L.length - L.filter(p => p.age >= 14).length }; }
// what happens now: {k: what, ...}. k: shy (they run by themselves), watch, feed, drive, hunt, back (people back away), attack
function wolfWeigh(R, b, pr, L, atCamp) {
  wolfInit(R, pr); const F = wolfFoes(R, b, L, atCamp), night = wolfDark(R), winter = seasonOf(R) === 3, way = b.wolfWay || 'own', r = R.rnd(), r2 = R.rnd();
  const urge = pr.hunger + (pr.n * .5 - F.pw) * .24 + (night ? .15 : 0) + (winter ? .12 : 0) + (F.up.length ? 0 : .15) - pr.fear * .5 - pr.trust * .7 - .45;
  if (pr.hunger > .5 && pr.trust < WOLF.friend && !(atCamp && b.fire.lit) && r < clamp(urge, 0, .6)) return { k: 'attack', F };
  const food = b.foodC > b.people.length * FOOD_PER_DAY * 1.5;
  if (way === 'feed' && food && F.up.length) return { k: pr.fear > .75 && pr.trust < .1 && r2 < .6 ? 'shy' : 'feed', F };
  if (pr.trust >= WOLF.calm && way !== 'drive' && way !== 'hunt') return { k: 'watch', F };
  const able = F.up.length >= 2 && F.weap >= 20, bold = F.up.some(p => p.role === 'hunt' || (p.traits || []).includes('bold'));
  if (able && (way === 'hunt' || way === 'own' && bold && r2 < (b.fed < .95 ? .5 : .2))) return { k: pr.fear > .8 && r2 > .5 ? 'shy' : 'hunt', F };
  if (pr.hunger < .55 && r2 < .45 + pr.fear * .5) return { k: 'shy', F }; // well fed wolves want nothing to do with people
  if (way !== 'avoid' && F.up.length && (F.pw >= 1.9 || way === 'drive' || way === 'hunt')) return { k: 'drive', F };
  // a calm, curious look at each other, now and then, is where trust begins
  if (pr.hunger < .55 && pr.fear < .6 && F.up.some(p => (p.traits || []).some(t => t === 'curious' || t === 'patient'))) return { k: 'watch', F };
  return { k: 'back', F }; }
function wolfHurt(R, b, p, dmg, how) {
  const heal = (knows(b, 'bandage') ? .25 : 0) + (knows(b, 'poultice') ? .15 : 0), nm = nameOf(R, p); p.health -= dmg * (1 - heal); b.harm = (b.harm || 0) + .35;
  if (p.health <= 0) { b.people.splice(b.people.indexOf(p), 1); b.deaths++; if (typeof ritesOnDeath === 'function') ritesOnDeath(R, b, p); msg(R, `${nm} was killed by wolves.`, 'bad'); return true; }
  lifeLog(R, p, how === 'hunt' ? 'Was bitten hunting wolves.' : 'Was attacked by wolves, and lived.'); moodFx(R, p, -.2, TICKS_PER_DAY * 4, 'the wolves'); return false; }
// one wolf dies: hide and bone and a little meat come home, the rest stays where it fell
function wolfDies(R, b, pr, i) {
  const c = pr.C / pr.n; pr.C -= c; pr.n--; b.stats.predKills = (b.stats.predKills || 0) + 1; let left = c;
  for (const [k, n] of [['hide', 1], ['bone', 3]]) for (let q = 0; q < n; q++) if (left > RAW[k].C) { addItem(b, k, 1); left -= RAW[k].C; if (typeof noticeSample === 'function') noticeSample(R, b, k, null); }
  const meat = left * .5; addFood(b, 'meat', meat); b.lastKill = { day: R.day, meat }; R.litC[i] += left - meat;
  if (pr.n <= 0) { R.preds.splice(R.preds.indexOf(pr), 1); R.litC[i] += pr.C; pr.C = 0; R.predBack.push({ kind: 'wolf', day: R.day + 90 + Math.floor(R.rnd() * 150) }); R.predBack.sort((x, y) => x.day - y.day); } }
// a cub left alone when its pack is hunted, in the warm months: the other way a wolf comes to live with people
function wolfCub(R, b, pr, p) {
  const s = seasonOf(R); if (!p || b.stray || s === 3 || s === 2 || (b.animals || []).filter(isDog).length >= 4 || R.rnd() > .4) return false; const A = ANIMALS.wolf, a = aniNew(R, b, 'wolf', { born: R.day - Math.round(A.grow * .15) });
  a.C = wildTake(R, { idx: pr.idx }, A.C * .22); if (!(a.C > 0)) return false; b.C += a.C; a.carer = p.id; b.strays = (b.strays || 0) + 1; const nm = nameOf(R, p); b.stray = { a, pid: p.id, day: R.day, wild: pr.idx };
  b.stray.text = `When the pack ran, a cub was left in the grass. ${nm} carried it home under one arm. “It bit me. Then it fell asleep.” Everybody looks at it, and then at you.`;
  aniMoment(R, b, p, a, `${nm} brought home ${A.young}`, b.stray.text, 1); msg(R, `${nm} brought home ${A.young}. What should the band do with it?`, 'good'); return true; }
// what comes of it. M: {k, pids, vic}. Returns what the view should show: {hurt, killed, dead}
function wolfSettle(R, b, pr, M, atCamp) {
  const L = M.pids.map(id => b.people.find(p => p.id === id)).filter(Boolean), out = {}; pr.meet = null; pr.rest = R.day + WOLF.rest; pr.met++; pr.last = { k: M.k, day: R.day }; b.wolfMet = (b.wolfMet || 0) + 1; if (!L.length) return out;
  const F = wolfFoes(R, b, L, atCamp), who = F.up.slice().sort((x, y) => ((y.xp || {}).hunt || 0) - ((x.xp || {}).hunt || 0))[0] || L[0], nm = nameOf(R, who), first = k => { const S = b.wolfSaid = b.wolfSaid || {}; if (S[k] && R.day - S[k] < TICKS_PER_DAY * 4) return false; S[k] = R.day || 1; return true; }; // the same tale is not told every day
  const ran = () => { pr.flee = R.day + 5; }, scared = v => { for (const p of L) moodFx(R, p, v, TICKS_PER_DAY, 'the wolves'); };
  if (M.k === 'shy') { ran(); wolfFeel(pr, .02, 0); for (const p of F.up) xp(p, 'nature', .3); if (first('shy')) msg(R, `Wolves! But they saw ${nm} first, and ran.`, 'info'); }
  else if (M.k === 'watch') { wolfFeel(pr, -.05, .07); pr.rest += 4; for (const p of F.up) xp(p, 'nature', 1); if (first('watch')) msg(R, pr.trust >= WOLF.calm ? `The wolves know ${nm} by now. They look up, and go on with what they were doing.` : `${nm} and the wolves looked at each other for a long time. Then both went their way.`, 'info'); }
  else if (M.k === 'feed') { const c = takeFood(b, .0012, true); R.litC[pr.idx] += c; pr.hunger = Math.max(0, pr.hunger - .5); wolfFeel(pr, -.1, .15); pr.rest += 4; for (const p of F.up) xp(p, 'nature', 1); if (first('feed')) msg(R, pr.trust >= WOLF.friend ? `The wolves came for their scraps, close enough to touch.` : `${nm} threw the wolves some scraps. They waited until everybody stood back, and ate.`, 'info'); }
  else if (M.k === 'back') { wolfFeel(pr, -.07, 0); scared(-.06); if (first('back')) msg(R, `${nm} met wolves and backed away, slowly, all the way home. They followed for a while.`, 'warn'); }
  else if (M.k === 'drive') { ran(); wolfFeel(pr, .16, -.12); for (const p of F.up) xp(p, 'hunt', .5); if (first('drive')) msg(R, F.up.length > 1 ? `They shouted and threw stones until the wolves ran.` : `${nm} stood tall, shouted and threw stones. The wolves ran.`, 'good'); }
  else if (M.k === 'hunt') {
    const sk = F.up.reduce((s, p) => s + workerSkill(p, 'hunt'), 0) / Math.max(1, F.up.length), pk = clamp((.12 + F.weap / 170 + .07 * F.up.length + .1 * F.dogs.length - .04 * pr.n) * sk, .05, .75); ran(); for (const p of F.up) xp(p, 'hunt', 1.5);
    if (F.up.length && R.rnd() < .05 * pr.n * (1 - Math.min(.7, F.weap / 130))) { const p = F.up[Math.floor(R.rnd() * F.up.length)]; out.hurt = p.id; out.dead = wolfHurt(R, b, p, .15 + R.rnd() * .2, 'hunt'); if (!out.dead) msg(R, `${nameOf(R, p)} was bitten while they hunted the wolves.`, 'bad'); }
    if (R.rnd() < pk) { out.killed = 1; wolfFeel(pr, .4, -1); wolfDies(R, b, pr, pr.idx); lifeLog(R, who, 'Killed a wolf.'); msg(R, `They hunted the wolves, and ${nm} killed one. Its fur and bones come home.`, 'good'); wolfCub(R, b, pr, who); }
    else { wolfFeel(pr, .2, -.3); if (first('miss')) msg(R, 'They went after the wolves, but the pack was faster.', 'info'); } }
  else if (M.k === 'attack') {
    ran(); const v = L.find(p => p.id === M.vic) || L.slice().sort((x, y) => (x.age < 14 ? 0 : x.health) - (y.age < 14 ? 0 : y.health))[0], vn = nameOf(R, v), hit = R.rnd() < clamp(.8 - F.pw * .13, .12, .8); scared(-.12); pr.hunger = .25;
    if (hit) { out.hurt = v.id; out.dead = wolfHurt(R, b, v, .2 + R.rnd() * .3, ''); wolfFeel(pr, -.12, -.3); if (!out.dead) { const t = L.length > 1 ? `The wolves were hungry and came for ${vn}. The others ran to help, and the pack let go.` : `${vn} was alone, and the wolves were hungry. ${vn} got away, bleeding.`; msg(R, t, 'bad'); moment(R, b, v, 'wound', `Wolves attacked ${vn}`, t); } }
    else if (F.weap >= 20 && R.rnd() < .15 + F.weap / 200) { out.killed = 1; wolfFeel(pr, .4, -.5); wolfDies(R, b, pr, pr.idx); msg(R, `The wolves attacked ${vn}, but the spears were faster. One wolf is dead, the others ran.`, 'good'); }
    else { wolfFeel(pr, .15, -.2); msg(R, `The wolves came for ${vn}, but were beaten back.`, 'warn'); } }
  return out; }
// where a pack goes when it runs from a spot: dry ground some way off, away from people
function wolfAway(R, pr, from) { const S = R.S, x0 = pr.idx % S, y0 = (pr.idx / S) | 0; let best = pr.idx, bv = -1e9; for (let dy = -5; dy <= 5; dy++) for (let dx = -5; dx <= 5; dx++) { const x = x0 + dx, y = y0 + dy; if (x < 1 || y < 1 || x >= S - 1 || y >= S - 1) continue; const j = y * S + x; if (R.type[j] !== 0 || (typeof walkDist === 'function' && walkDist(R, j) >= 65000)) continue;
  const v = dist(R, j, from) + (R.band ? dist(R, j, R.band.camp) * .7 : 0) + hash2(j, R.day, 903) * 1.5; if (v > bv) { bv = v; best = j; } } return best; }
// every tick, with nobody watching from close by: do they meet people out at work, or come to camp for meat?
function wolfTick(R, b, pr) {
  wolfInit(R, pr); wolfFeel(pr, (.4 - pr.fear) * .0006, -.0002); const d = dist(R, pr.idx, b.camp), guard = typeof herdGuard === 'function' ? herdGuard(R, b) : 1;
  if (pr.meet && R.day - pr.meet.day > 12) wolfSettle(R, b, pr, pr.meet, d < WOLF.near); if (pr.meet) return; // never finished on screen
  if (d <= 9 && !pr.seen) { pr.seen = true; b.seenPred = b.seenPred || {}; if (!b.seenPred.wolf) { b.seenPred.wolf = 1; msg(R, `Tracks near camp: ${PREDS.wolf.one}. ${PREDS.wolf.hint}`, 'warn'); } } if (d > 9) { pr.seen = false; return; }
  if (!b.fire.lit && d <= 5 && (b.food.meat || 0) > 1e-6 && wolfDark(R) && R.rnd() < .35 * pr.hunger * guard * guard * watchGuard(R, b) * (1 - pr.fear * .6)) { const m = b.food.meat * (.8 - .5 * pr.trust); b.food.meat -= m; b.foodC -= m; b.C -= m; R.litC[pr.idx] += m; pr.hunger = 0; wolfFeel(pr, -.05, .02); msg(R, 'In the night wolves came into camp and dragged off the meat. A fire keeps them away.', 'warn'); return; }
  if (R.day - (R.wolfEyes == null ? -99 : R.wolfEyes) <= 2 || R.day < pr.rest || b.trek) return; // the view is watching: there they meet when they really stand near each other
  const out = b.people.filter(p => p.age >= 12 && ['forage', 'hunt', 'gather', 'fish'].includes(p.role)); if (!out.length || R.rnd() > .07 * Math.min(1, out.length / 4) * (d < 4 ? 1.6 : 1) * (1 - pr.fear * .4)) return;
  const n = 1 + Math.floor(R.rnd() * R.rnd() * Math.min(5, out.length)), k0 = Math.floor(R.rnd() * out.length), L = []; for (let q = 0; q < n; q++) L.push(out[(k0 + q) % out.length]);
  const W = wolfWeigh(R, b, pr, L, false); if (W.k === 'attack' && R.rnd() > guard) W.k = 'drive'; wolfSettle(R, b, pr, { k: W.k, pids: L.map(p => p.id) }, false); }
// words for a pack, as the people would say it
function wolfWord(pr) { return pr.trust >= WOLF.friend ? 'They come close and lie down near people.' : pr.trust >= WOLF.calm ? 'They know people, and are not afraid of them.' : pr.fear > .7 ? 'They run as soon as they smell people.' : pr.fear > .4 ? 'They keep their distance.' : 'They are bold, and do not run.'; }
const wolfHungry = pr => pr.hunger > .7 ? 'hungry and thin' : pr.hunger > .4 ? 'looking for food' : 'with full bellies';
