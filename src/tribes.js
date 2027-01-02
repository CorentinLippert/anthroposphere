// ---------------------------------------------------------------- the other peoples
// The band is not alone in the valley. The old clan it left lives on, far away. Other peoples come into the valley
// later, if at all: how many and when depends on the land and on chance, and differs from game to game. The first ones are never warlike, and
// nobody comes with spears while the band is still finding its feet. Each has a temper, a ground it calls its own, things it has plenty of and things it lacks, and ways of
// doing things. At first nobody understands a word: hands and gifts must do. With every meeting they understand each
// other better, and then they can swap goods, watch how the others work, marry, stand together, or fight.
// What changes hands is matter like any other: it comes from the land round their camp and goes back there, or is eaten.
// Randomness here uses hash2, never R.rnd, so the world's dice stay the same.
const TRIBE = { land: 6, v: 1.5, kg: 14, first: 25, gap: 16, calm: 60, know: 20, raidGap: 20, wait: 10 }; // tiles they call theirs, tiles walked a tick, kg one envoy carries, earliest day the first people comes into the valley, days between visits, no raids before this day, nor so many days after the first meeting, days between raids, ticks guests wait for an answer
const TRIBE_NAMES = [['Red Hands', '#c2492f'], ['Reed People', '#a9b35a'], ['Stag People', '#c08a4a'], ['Crow People', '#5d6a86'], ['Ash Faces', '#b9b4aa'], ['Shell People', '#d7a6a0']];
// base: what they feel about strangers when nothing happened; hot: how easily they reach for a spear
const TEMPERS = {
  open:   { word: 'curious and generous', base: .15, hot: 0 },
  shy:    { word: 'shy, slow to trust', base: 0, hot: .1 },
  proud:  { word: 'proud, quick to feel insulted', base: -.05, hot: .45 },
  fierce: { word: 'fierce, used to taking what they need', base: -.2, hot: .8 },
};
const TRIBE_WAYS = { // what they may know: k in which list the band keeps it, seen: how somebody of the band describes it afterwards
  dry: { k: 'keep', seen: 'They lay their food on warm stones in the wind, and it does not rot.' },
  smoke: { k: 'keep', seen: 'They hang their meat high in the smoke. It is weeks old, and they still eat it.' },
  pit: { k: 'keep', seen: 'They keep roots and nuts in a hole under stones, and open it when the snow comes.' },
  sow: { k: 'keep', seen: 'They push roots into the earth beside their camp, and next year they pick what came up.' },
  paint: { k: 'keep', seen: 'The hands of all their dead are on the rock. They showed me each one and said a name.' },
  ambush: { k: 'hunt', seen: 'They lie in the reeds without a sound until the herd drinks. Then all throw at once.' },
  pit_trap: { k: 'hunt', w: 'pit', seen: 'They have a deep hole on the path of the deer, with branches over it. In the morning there was one in it.' },
  pole: { k: 'carry', seen: 'Two of them walk with one pole on their shoulders, and the load swings in between.' },
  travois: { k: 'carry', seen: 'They drag everything they own behind them on two poles. Even the old ones ride on it.' },
};
const TWAY = { keep: { list: 'keepIdeas', W: () => KEEP_WAYS, knows: (b, w) => keepKnows(b, w) }, hunt: { list: 'huntIdeas', W: () => HUNT_WAYS, knows: (b, w) => huntKnows(b, w) }, carry: { list: 'carryIdeas', W: () => CARRY_WAYS, knows: (b, w) => carryKnows(b, w) } };
const twOf = w => { const T = TRIBE_WAYS[w]; return { T, w: T.w || w, L: TWAY[T.k] }; };
const twName = w => { const q = twOf(w); return q.L.W()[q.w].name; };
const twKnown = (b, w) => { const q = twOf(w); return q.L.knows(b, q.w); };
const theirs = o => `the ${o.name}`, Theirs = o => `The ${o.name}`;
const tribeById = (R, id) => (R.others || []).find(o => o.id === id) || null;
const tribeSum = o => { const h = {}; for (const k in o.have) h[k] = Math.floor(o.have[k]); return h; };
// ---------------------------------------------------------------- who lives where
function tribeSite(R, ok) { return bestSite(R, i => walkDist(R, i) < 1000 && ok(i)); }
function tribesInit(R) {
  const b = R.band; if (!b || !R.others || R._tribes) return; R._tribes = 1; let n = 0;
  for (const o of R.others) tribeSetup(R, o, { id: ++n, name: o.kind === 'clan' ? 'Old Ones' : 'Seekers', col: '#d9b36a', temper: 'proud', words: 1, met: 1, rel: -.12, left: 1 });
  if (R.folkSalt == null) R.folkSalt = Math.floor(Math.random() * 1e6); R.folk = tribesPlan(R); }
// a warm, wet land by the sea draws people, a cold or dry one hardly anybody: 0..1
function landDraw(R) { const c = R.climate || {}; return clamp(clamp(((c.baseT == null ? 10 : c.baseT) + 2) / 18, 0, 1) * .45 + clamp((c.wet || .5) / 1, 0, 1) * .4 + (c.coastal ? .15 : 0), 0, 1); }
function tribesPlan(R) { const h = k => hash2(k, 1203, R.folkSalt), d = landDraw(R), L = []; let day = TRIBE.first;
  for (let k = 0; k < 3; k++) { if (h(k) >= [.5 + .45 * d, .1 + .55 * d, .45 * d][k]) break; day += (k ? 30 : 0) + h(10 + k) * (k ? 60 : 45) / (.5 + .5 * d); L.push({ day: Math.round(day), temper: k ? ['open', 'shy', 'proud', 'proud', 'fierce'][Math.floor(h(20 + k) * 5)] : h(20) < .55 ? 'open' : 'shy' }); } return L; }
// on their feet: a fire or a roof, enough to eat, and enough hands
function bandSteady(R, b) { return b.fed > .7 && b.people.length >= 6 && !!(b.fire.lit || R.cave[b.camp] || (b.shelters || []).some(s => s.here && !s.isNew)); }
function tribesCome(R, b) { const P = (R.folk || [])[0], day = R.day / TICKS_PER_DAY; if (!P || day < P.day || b.trek || !bandSteady(R, b) && day < P.day + 20) return; R.folk.shift(); tribeArrive(R, P.temper); }
function tribeArrive(R, temper) { // they make camp where your people have not been
  const b = R.band, h = k => hash2(k, 1204 + R.others.length, R.folkSalt || 0), free = TRIBE_NAMES.filter(T => !R.others.some(o => o.name === T[0])), T = free[Math.floor(h(1) * free.length)]; let at = -1;
  for (const [far, dark] of [[16, 1], [13, 1], [16, 0], [12, 0]]) { at = tribeSite(R, i => dist(R, i, b.camp) >= far && dist(R, i, b.camp) < 34 && !(dark && b.seen && b.seen[i]) && R.others.every(o => o.pop <= 0 || dist(R, i, o.camp) >= far - 3)); if (at >= 0) break; } if (at < 0 || !T) return null;
  const o = { kind: 'folk', camp: at, pop: 9 + Math.floor(h(2) * 9), fire: true, fed: 1, hungry: 0, born: 0 }; R.others.push(o); tribeSetup(R, o, { id: Math.max(0, ...R.others.map(q => q.id || 0)) + 1, name: T[0], col: T[1], temper, words: 0, met: 0, rel: TEMPERS[temper].base, came: R.day }); return o; }
function tribeSetup(R, o, x) {
  Object.assign(o, x, { ways: [], seenWays: [], have: {}, log: [], kin: 0, ally: 0, feud: 0, trips: 0, next: 0 }); const h = k => hash2(o.id, 1220 + k, R.seed), pool = Object.keys(TRIBE_WAYS).filter(w => w !== 'travois' && w !== 'sow');
  for (let k = 0; k < 2 + (o.temper === 'open' ? 1 : 0); k++) o.ways.push(pool.splice(Math.floor(h(k) * pool.length), 1)[0]);
  o.arms = o.temper === 'fierce' ? .5 : o.temper === 'proud' ? .35 : .2; o.leader = { id: 90000 + o.id * 100, sex: h(9) < .5 ? 'f' : 'm', age: 32 + Math.floor(h(8) * 25), health: 1 }; o.leader.name = personName(o.leader.id, R.seed); tribeGoods(R, o); }
// ---------------------------------------------------------------- what they have, what they lack, what a thing is worth
const TRADE_KINDS = ['flint', 'hide', 'bark', 'resin', 'clay', 'reed', 'bone', 'sinew', 'pole', 'seeds', 'feather'].concat(Object.keys(FIBRE_PLANTS)), TRADE_FINDS = ['ochre', 'salt'];
const WORTH = { stick: .08, pebble: .08, grass: .08, reed: .12, clay: .2, bark: .3, birchbark: .3, pole: .5, log: .6, flint: 1, hide: 2, sinew: .4, bone: .4, feather: .15, resin: .6, seeds: .3, charcoal: .5, copper: 6, 'f:ochre': 1.2, 'f:salt': 1.5 };
function worthOf(b, k) { if (WORTH[k] != null) return WORTH[k]; if (k.startsWith('food:')) return .5; const d = b.designs[k]; if (d) return 1.2 + Math.min(4, Object.values(d.props.caps || {}).reduce((a, v) => Math.max(a, v), 0) / 22); return .25; }
function tribeWorth(b, o, k) { return worthOf(b, k) * (k.startsWith('food:') ? (o.fed < .75 ? 2.2 : .9) : o.lack && o.lack.includes(k) ? 1.8 : (o.have[k] || 0) >= 3 ? .5 : 1); }
const tribeFinds = (R, at, k) => (R.srcs || []).some(s => SRC_KINDS[s.k].gives && SRC_KINDS[s.k].gives[k] && dist(R, s.idx, at) <= 9); // on their ground, whether your people have seen it or not
function tribeGoods(R, o) { // worked out again wherever they camp
  const h = k => hash2(o.id, k * 13 + o.camp, 1240 + R.seed), near = [], far = [];
  for (const k of TRADE_KINDS) { if (GATHER[k] && !growsHere(R, k)) continue; const got = k === 'hide' || k === 'bone' || k === 'sinew' ? h(k.length) < .7 : tribeFinds(R, o.camp, k); (got ? near : far).push(k); }
  for (const f of TRADE_FINDS) (tribeFinds(R, o.camp, 'f:' + f) ? near : far).push('f:' + f);
  near.sort((x, y) => WORTH[y] * (.5 + h(y.length + 40)) - WORTH[x] * (.5 + h(x.length + 40)) || 0); far.sort((x, y) => (WORTH[y] || .2) - (WORTH[x] || .2)); o.rich = near.slice(0, 4); o.lack = far.slice(0, 3); if (!o.lack.length) o.lack = ['hide', 'flint'].filter(k => !o.rich.includes(k));
  for (const k of Object.keys(o.have)) if (!o.rich.includes(k)) o.have[k] *= .5; for (const k of o.rich) o.have[k] = Math.max(o.have[k] || 0, tribeCap(k) * .6); }
const tribeCap = k => Math.max(2, Math.round(7 / Math.max(.5, WORTH[k] || .25)));
const tribeFoodSpare = (R, o) => o.fed < .8 ? 0 : Math.floor(o.pop * (seasonOf(R) === 3 ? .8 : 1.8) * (o.ways.includes('smoke') || o.ways.includes('pit') ? 1.4 : 1));
function tribeStock(R, o) { const s = tribeSum(o); for (const k in s) if (s[k] < 1) delete s[k]; const f = tribeFoodSpare(R, o); if (f >= 1) s['food:' + tribeFoodKind(R)] = f; return s; }
const tribeFoodKind = R => ['roots', 'berries', 'nuts', 'meat'][seasonOf(R)];
// ---- matter: from the land where they live, and back to it
function landTake(R, i, c) { if (R.type[i] !== 0) i = R.band.camp; R.litC[i] -= c; if (R.litC[i] < 0) { R.somC[i] += R.litC[i]; R.litC[i] = 0; } }
const goodsC = (b, k) => k.startsWith('f:') ? 0 : cacheC(b, k);
function goodsHave(b, k) { return k.startsWith('food:') ? (b.food[k.slice(5)] || 0) / PORTION_C : k.startsWith('f:') ? (b.finds[k.slice(2)] || { n: 0 }).n : b.items[k] || 0; }
// out of the stores into the envoys' arms: still the band's matter
function goodsPack(b, it) { const out = {}; for (const k in it) { let n = Math.min(it[k], goodsHave(b, k)); if (!(n > 0)) continue;
    if (k.startsWith('food:')) { const f = k.slice(5), C = n * PORTION_C; b.food[f] -= C; b.foodC -= C; if (b.food[f] < 1e-12) delete b.food[f]; } else if (k.startsWith('f:')) b.finds[k.slice(2)].n -= n; else { b.items[k] -= n; if (b.wet && b.wet[k]) b.wet[k] = Math.max(0, b.wet[k] - n); } out[k] = n; } return out; }
function goodsUnpack(R, b, it, who) { for (const k in it) { const n = it[k]; if (!(n > 0)) continue;
    if (k.startsWith('food:')) { const f = k.slice(5), C = n * PORTION_C; b.food[f] = (b.food[f] || 0) + C; b.foodC += C; if (typeof flowT === 'function') flowT(b).found += C; }
    else if (k.startsWith('f:')) { const f = k.slice(2), e = b.finds[f] || (b.finds[f] = { n: 0, tests: {}, known: false, day: R.day, C: 0 }); e.n += n; }
    else { b.items[k] = (b.items[k] || 0) + n; if (RAW[k]) noticeSample(R, b, k, who); } } }
function goodsGive(R, b, o, it) { let v = 0; for (const k in it) { const c = it[k] * goodsC(b, k); v += tribeWorth(b, o, k) * it[k]; b.C -= c; if (k.startsWith('food:')) { R.co2[airOf(R, o.camp)] += c; o.fed = Math.min(1, o.fed + it[k] / o.pop * .12); } else { R.litC[o.camp] += c; o.have[k] = (o.have[k] || 0) + it[k]; } } return v; }
function goodsGet(R, b, o, it) { for (const k in it) { const c = it[k] * goodsC(b, k); landTake(R, o.camp, c); b.C += c; if (!k.startsWith('food:')) o.have[k] = Math.max(0, (o.have[k] || 0) - it[k]); else o.fed = Math.max(.6, o.fed - it[k] / o.pop * .05); } }
const goodsKg = (b, it) => Object.keys(it).reduce((a, k) => a + it[k] * (k.startsWith('f:') ? .3 : kgOf(b, k)), 0), goodsWorth = (b, o, it) => Object.keys(it).reduce((a, k) => a + it[k] * tribeWorth(b, o, k), 0);
function goodsWords(b, it) { return Object.keys(it).filter(k => it[k] > 0).map(k => `${Math.max(1, Math.round(it[k]))} × ${goodsName(b, k)}`).join(', ') || 'nothing'; }
function goodsName(b, k) { if (k.startsWith('f:')) { const e = b.finds[k.slice(2)]; return (e && e.known && k === 'f:salt' ? 'salt' : FINDS[k.slice(2)].look).toLowerCase(); } if (RAW[k] && !matState(b, k)) return SAMPLE[k] ? SAMPLE[k].look : RAW[k].name.toLowerCase(); return itemName0(b, k).toLowerCase(); }
// ---------------------------------------------------------------- feelings
function tribeFeel(R, o, v, why) { const T = TEMPERS[o.temper]; if (v < 0) v *= 1 + T.hot * .5; o.rel = clamp(o.rel + v, -1, 1); if (why) tribeLog(R, o, why); if (o.ally && o.rel < .1) { o.ally = 0; msg(R, `${Theirs(o)} no longer stand with your people.`, 'bad'); } if (o.feud && o.rel > .05) o.feud = 0; }
function tribeLog(R, o, text) { o.log.unshift({ day: R.day, text }); if (o.log.length > 8) o.log.length = 8; }
function tribeMeet(R, b, o) { if (o.met) return; o.met = R.day || 1; o.found = 1; tribeLog(R, o, 'The first meeting.'); }
function tribeHear(R, b, o, v) { o.words = clamp(o.words + v, 0, 1); }
const relWord = o => o.feud ? 'enemies' : o.ally ? 'allies' : o.rel < -.5 ? 'hostile' : o.rel < -.15 ? 'suspicious' : o.rel < .2 ? 'keeping their distance' : o.rel < .5 ? 'friendly' : 'close friends';
const wordsWord = o => o.words < .15 ? 'Not a word. Only hands and faces.' : o.words < .4 ? 'A few words: food, water, come, no.' : o.words < .75 ? 'Simple things. Stories get lost.' : 'They understand each other well.';
const tribeRich = (b, o) => o.ways.length + (o.arms || 0) * 3;
// ---------------------------------------------------------------- walking there and back
function tribeRoute(R, a, c) { return routeTiles(R, a, c); }
function envoyScore(R, p) { const t = p.traits || []; return ((p.apt || {}).voice || 3) * .2 + (t.includes('sociable') ? .8 : 0) + (t.includes('curious') ? .4 : 0) + (t.includes('storyteller') ? .3 : 0) - (t.includes('solitary') ? .6 : 0) + ((p.xp || {}).story || 0) / 100 + (p.health - 1); }
function fightOf(p) { return (p.age < 14 ? 0 : p.age > 55 ? .5 : 1) * (.3 + .7 * clamp(p.health, 0, 1)) * (.8 + ((p.apt || {}).str || 3) * .07 + Math.min(.5, ((p.xp || {}).hunt || 0) / 120)); }
const weaponsOf = b => 1 + Math.min(1, Math.max((b.caps || {}).pierce || 0, (b.caps || {}).throw || 0, (b.caps || {}).launch || 0) / 90);
const awayWith = p => p.ord && p.ord.kind === 'visit';
const envoysFree = b => b.people.filter(p => p.age >= 15 && p.age < 65 && p.health > .5 && !awayWith(p));
function tripWhy(R, b, o) { if (b.trek || b.hutPack) return 'They are on the move.'; if (!o.found) return 'Nobody knows where they live.'; if ((b.trips || []).some(t => t.o === o.id)) return 'Somebody is already on the way there.'; if (envoysFree(b).length < 3) return 'Too few grown people are at camp.'; return ''; }
// what: gift, trade, watch, teach, marryin, marryout, help, peace, ally, raid
function tripStart(R, b, o, what, x = {}) {
  const why = tripWhy(R, b, o); if (why) return { why }; const F = envoysFree(b), n = what === 'raid' ? Math.max(2, Math.min(F.length - 2, 6)) : F.length > 4 || what === 'marryout' ? 2 : 1, path = tribeRoute(R, b.camp, o.camp); if (!path) return { why: 'A river is in the way. Find a ford, or build a crossing.' };
  F.sort((p, q) => what === 'raid' ? fightOf(q) - fightOf(p) : envoyScore(R, q) - envoyScore(R, p)); let L = F.slice(0, n); if (what === 'marryout') { const s = tribeSingles(b); if (!s.length) return { why: 'Nobody here is looking for a partner.' }; if (!L.includes(s[0])) L[1] = s[0]; else if (L.length < 2) L.push(F.find(p => p !== s[0])); x.bride = s[0].id; }
  const T = { id: b.tripId = (b.tripId || 0) + 1, o: o.id, what, pids: [], path, k: 0, st: 'go', it: goodsPack(b, x.give || {}), get: x.get || {}, way: x.way, bride: x.bride, day: R.day };
  for (const p of L) { const r = giveOrder(R, b, p, { kind: 'visit', idx: -1, trip: T.id }); if (!r) T.pids.push(p.id); }
  if (!T.pids.length) { goodsUnpack(R, b, T.it); return { why: 'Nobody can go right now.' }; } (b.trips = b.trips || []).push(T); T.lead = T.pids[0]; o.trips++;
  const nm = T.pids.map(id => nameOf(R, personById(b, id))).join(', '); msg(R, what === 'raid' ? `${nm} took their spears and left for the camp of ${theirs(o)}.` : `${nm} set off to visit ${theirs(o)}.`, what === 'raid' ? 'warn' : 'info'); return { ok: T }; }
const tribeSingles = b => b.people.filter(p => p.age >= 16 && p.age < 40 && (p.partner == null || !personById(b, p.partner)) && !awayWith(p) && !p.visionary);
const tripPeople = (b, T) => T.pids.map(id => personById(b, id)).filter(p => p && p.ord && p.ord.kind === 'visit' && p.ord.trip === T.id);
function tripStep(R, b) {
  for (const T of (b.trips || []).slice()) { const o = tribeById(R, T.o), L = tripPeople(b, T), drop = () => { b.trips.splice(b.trips.indexOf(T), 1); goodsUnpack(R, b, T.it, null); for (const p of L) endOrder(R, b, p, true); };
    if (!L.length) { drop(); continue; } if (T.back && T.st === 'go') { T.path = T.path.slice(0, Math.floor(T.k) + 1).reverse(); T.k = 0; T.st = 'back'; }
    if (T.st === 'go') { T.k = Math.min(T.path.length - 1, T.k + TRIBE.v); reveal(R, b, T.path[Math.floor(T.k)], 3); if (!o || o.pop <= 0) { T.back = 1; T.none = 1; } else if (T.k >= T.path.length - 1) { if (o.camp !== T.path[T.path.length - 1] && !o.trek) { const p = tribeRoute(R, T.path[T.path.length - 1], o.camp); if (p) { T.path = p; T.k = 0; continue; } } T.st = 'there'; T.t = R.day + (T.what === 'raid' ? 2 : T.what === 'watch' ? 16 : 8); reveal(R, b, o.camp, 5); } }
    else if (T.st === 'there') { if (R.day >= T.t) { if (o && o.pop > 0) { const s = tripDo(R, b, o, T, L); T.said = s; } const to = b.trek ? b.trek.to : b.camp; T.path = tribeRoute(R, T.path[T.path.length - 1], to) || [to]; T.k = 0; T.st = 'back'; } }
    else { T.k = Math.min(T.path.length - 1, T.k + TRIBE.v * (L.some(p => p.health < .5) ? .8 : 1)); if (T.k < T.path.length - 1) continue; const to = b.trek ? b.trek.to : b.camp;
      if (T.path[T.path.length - 1] !== to) { T.path = tribeRoute(R, T.path[T.path.length - 1], to) || [to]; T.k = 0; continue; } if (b.trek) continue;
      const p = L[0], lead = personById(b, T.lead) || p; drop(); if (T.said) { tribeMoment(R, b, lead, T.said[0], T.said[1], o); msg(R, T.said[1], T.said[2] || 'info'); } else msg(R, T.none ? `${nameOf(R, p)} found only cold ashes. The others have moved on.` : `${nameOf(R, p)} came back.`, 'info');
      for (const q of L) xp(q, T.what === 'raid' ? 'hunt' : 'story', T.what === 'raid' ? 3 : 4); if (T.join) tribeJoin(R, b, o, T.join, lead); if (T.idea) tribeIdea(R, b, o, T.idea, lead); } } }
function tribeMoment(R, b, p, title, text, o, ask) { const s = p || o.leader; (b.moments = b.moments || []).push({ day: R.day, kind: 'tribe', title, text, id: p ? p.id : -1, snap: Object.assign({}, { id: s.id, sex: s.sex, age: s.age, name: s.name, health: 1, apt: s.apt, traits: s.traits }), tri: { o: o ? o.id : null, g: ask || null } }); if (b.moments.length > 12) b.moments.shift(); }
// ---- what happens at their camp. Gives back [title, story, tone]
function tripDo(R, b, o, T, L) {
  const p = L[0], nm = nameOf(R, p), them = theirs(o), Them = Theirs(o), first = !o.met, h = k => hash2(R.day + k * 7, T.id, 1260 + R.seed); tribeMeet(R, b, o);
  for (const w of o.ways) if (!o.seenWays.includes(w) && h(w.length + 20) < .7) o.seenWays.push(w);
  if (T.what === 'raid') return tripRaid(R, b, o, T, L);
  tribeHear(R, b, o, .1 + .03 * ((p.apt || {}).voice || 3)); b.know.misc.met = 1;
  if (o.feud && T.what !== 'peace' || o.rel < -.6 && T.what !== 'peace' && T.what !== 'gift') { return [`${Them} sent them away`, `${nm} came near with empty hands held high, but ${them} threw stones until they turned back. Only gifts could mend this.`, 'warn']; }
  if (T.what === 'gift' || T.what === 'peace') { const v = goodsGive(R, b, o, T.it), was = o.rel; T.it = {}; if (T.what === 'peace') { if (v >= 3.5) { o.feud = 0; tribeFeel(R, o, Math.max(.1, -o.rel - .05), 'Gifts ended the fighting.'); return ['The fighting is over', `${nm} laid the gifts on the ground between the two sides. After a long silence, an old one of ${them} picked one up. It is over.`, 'good']; } tribeFeel(R, o, v * .04); return ['Not enough', `${Them} looked at the gifts and turned their backs. Too much has happened for so little.`, 'warn']; }
    tribeFeel(R, o, Math.min(.32, .05 + v * .045) * (o.rel > .6 ? .5 : 1), 'Your people brought gifts.'); return [first ? `The first meeting with ${them}` : `Gifts for ${them}`, `${nm} laid the gifts down and stepped back. ${v < 1 ? 'They looked at them, and waited for more.' : o.rel - was > .15 ? 'They touched everything, laughed, and made room by the fire.' : 'They took them, and nodded.'}`, 'good']; }
  if (T.what === 'trade') { const g = goodsWorth(b, o, T.it), want = {}; const st = tribeStock(R, o); for (const k in T.get) { const n = Math.min(T.get[k], st[k] || 0); if (n > 0) want[k] = n; } const w = goodsWorth(b, o, want);
    if (!Object.keys(want).length) return ['Nothing to swap', `${Them} no longer had what your people asked for. ${nm} brings everything back.`, 'info'];
    if (g < w * tradeAsk(o)) { tribeFeel(R, o, -.02); return ['No deal', `${Them} pushed the goods back and shook their heads: too little for what was asked. ${nm} brings everything home again.`, 'info']; }
    const gave = goodsWords(b, T.it), got = goodsWords(b, want); goodsGive(R, b, o, T.it); goodsGet(R, b, o, want); T.it = want; b.know.misc.trade = 1; b.trades = (b.trades || 0) + 1; tribeFeel(R, o, .05 + Math.min(.08, (g - w) * .03), 'Goods changed hands.'); return [`A swap with ${them}`, `${nm} gave ${gave} and comes home with ${got}.`, 'good']; }
  if (T.what === 'watch') { const ways = o.ways.filter(w => !twKnown(b, w)), w = ways.includes(T.way) ? T.way : ways[0]; for (const x of o.ways) if (!o.seenWays.includes(x)) o.seenWays.push(x); if (!w) return [`A day with ${them}`, `${nm} watched them all day and saw nothing your people do not know.`, 'info'];
    if (o.rel < -.1) { return ['They hid what they were doing', `As soon as ${nm} came close, ${them} covered their work and waited. They do not show it to people they do not trust.`, 'warn']; }
    if (h(1) < .4 + .4 * o.words + .2 * Math.max(0, o.rel) + ((p.traits || []).includes('curious') ? .15 : 0)) { T.idea = w; tribeFeel(R, o, .02, 'Somebody of your people watched how they work.'); return [`${nm} has seen something`, `${TRIBE_WAYS[w].seen} ${nm} wants to tell the council about it.`, 'good']; }
    return [`A day with ${them}`, `${nm} watched them all day, but could not make out how they do it. Next time will be easier: they begin to understand each other.`, 'info']; }
  if (T.what === 'teach') { if (T.way && !o.ways.includes(T.way)) { o.ways.push(T.way); if (!o.seenWays.includes(T.way)) o.seenWays.push(T.way); } o.taught = (o.taught || 0) + 1; tribeFeel(R, o, .2, 'Your people taught them something.'); const back = o.ways.find(w => !twKnown(b, w)); if (back && o.words > .3 && h(2) < .5) { T.idea = back; return ['Something in return', `${nm} showed ${them} a new way, with hands and patience. Then they led ${nm} to their own work. ${TRIBE_WAYS[back].seen}`, 'good']; } return [`A lesson for ${them}`, `${nm} showed them how it is done. They tried it, failed, laughed and tried again. They will not forget who taught them.`, 'good']; }
  if (T.what === 'help') { if (o.rel < .15 || o.fed < .75) { tribeFeel(R, o, -.03); return ['They gave nothing', o.fed < .75 ? `${Them} showed ${nm} their own empty baskets. They are hungry too.` : `${Them} listened, and went on eating. They do not know your people well enough.`, 'warn']; } const f = {}; f['food:' + tribeFoodKind(R)] = Math.max(4, Math.min(Math.round(b.people.length * (1.5 + o.rel * 2)), Math.round(TRIBE.kg * L.length / (PORTION[tribeFoodKind(R)] || 1)))); goodsGet(R, b, o, f); T.it = f; tribeFeel(R, o, -.04, 'They shared their food when your people were hungry.'); return [`${Them} share their food`, `${Them} filled their arms with food: ${goodsWords(b, f)}. Such a thing is remembered on both sides.`, 'good']; }
  if (T.what === 'marryin') { const v = goodsGive(R, b, o, T.it); T.it = {}; if (o.rel < .3 || o.words < .3 || o.pop < 7 || v < 2) { tribeFeel(R, o, .04); return ['Not yet', o.pop < 7 ? `${Them} are too few to let anybody go.` : v < 2 ? `${Them} expected more for somebody they love.` : `${Them} kept the gifts, and smiled, and changed the subject. They do not know your people well enough.`, 'info']; } o.pop--; T.join = 1; tribeKin(R, b, o); return ['Two peoples, one family', `Somebody of ${them} is walking back with ${nm}, to live among your people.`, 'good']; }
  if (T.what === 'marryout') { const s = personById(b, T.bride); if (!s || !L.includes(s) || o.rel < .3 || o.words < .3) return ['Not yet', `${Them} were polite, but nothing came of it. They do not know your people well enough.`, 'info']; endOrder(R, b, s, true); T.pids = T.pids.filter(i => i !== s.id); b.people.splice(b.people.indexOf(s), 1); b._alive = (b._alive || []).filter(i => i !== s.id); o.pop++; (o.ours = o.ours || []).push(nameOf(R, s)); if (T.lead === s.id) T.lead = T.pids[0]; tribeKin(R, b, o); for (const q of b.people) if (q.id === s.mother || q.id === s.father) { moodFx(R, q, -.1, TICKS_PER_DAY * 5, `${nameOf(R, s)} lives far away now`); lifeLog(R, q, `Saw ${nameOf(R, s)} leave to live with ${them}.`); } return ['Two peoples, one family', `${nameOf(R, s)} stays with ${them}, and has a place at their fire now. The children will belong to both.`, 'good']; }
  if (T.what === 'ally') { if (o.rel >= .4 && o.words >= .35) { o.ally = R.day; b.know.misc.ally = 1; tribeFeel(R, o, .1, 'The two peoples promised to stand together.'); return [`Allies: ${them}`, `They ate from the same meat and pressed their hands together. From now on ${them} and your people stand by each other, in hunger and in danger.`, 'good']; } tribeFeel(R, o, .02); return ['They hesitate', o.words < .35 ? `${Them} did not understand what ${nm} was asking of them. More visits, more words.` : `${Them} listened for a long time. "Not yet", said their hands.`, 'info']; }
  return [`A day with ${them}`, `${nm} sat by their fire.`, 'info']; }
const tradeAsk = o => clamp(1.25 - .35 * o.rel + (o.temper === 'proud' ? .1 : 0) + (o.words < .15 ? .15 : 0), .8, 1.8);
function tribeKin(R, b, o) { o.kin++; b.know.misc.marry = 1; tribeFeel(R, o, .2, 'A family joins the two peoples.'); }
function tribeJoin(R, b, o, n, lead, all) { const out = [];
  for (let k = 0; k < n; k++) { const id = 70000 + (b.joined = (b.joined || 0) + 1), h = q => hash2(id, 1280 + q, R.seed), single = tribeSingles(b)[0], p = { id, name: personName(id, R.seed), age: all ? Math.floor(5 + h(1) * 40) : 17 + Math.floor(h(1) * 8), health: 1, sex: !all && single ? single.sex === 'f' ? 'm' : 'f' : h(2) < .5 ? 'f' : 'm', x: b.camp % R.S + .5, y: ((b.camp / R.S) | 0) + .5, from: o.name };
    b.people.push(p); initVillager(R, b, p); lifeLog(R, p, `Came from ${theirs(o)} to live with the band.`); if (!all && single) { p.partner = single.id; single.partner = p.id; lifeLog(R, single, `Became the partner of ${p.name}, from ${theirs(o)}.`); moodFx(R, single, .25, TICKS_PER_DAY * 6, 'a new partner'); } if (p.age >= 14) { xp(p, ['gather', 'hunt', 'craft', 'heal', 'music'][Math.floor(h(3) * 5)], 45); } out.push(p); }
  b._roleSig = null; const w = o.ways.find(w => !twKnown(b, w)), p = out.find(q => q.age >= 14); if (p && w) tribeIdea(R, b, o, w, p); if (!all && out[0]) tribeMoment(R, b, out[0], `${out[0].name} joins your people`, `${out[0].name} comes from ${theirs(o)}, and brings their songs, their words and their way of doing things.`, o); return out; }
// what somebody saw at another camp goes to the council, like any idea
function tribeIdea(R, b, o, w, p) { const q = twOf(w), L = (b[q.L.list] || []).filter(x => x.w !== q.w); if (q.L.knows(b, q.w)) return; L.push({ w: q.w, who: nameOf(R, p), pid: p.id, day: R.day, from: o.name, seen: TRIBE_WAYS[w].seen }); b[q.L.list] = L; msg(R, `${nameOf(R, p)} saw something at the camp of ${theirs(o)}: "${twName(w)}". Talk it over at the council.`, 'good'); }
// ---------------------------------------------------------------- fighting
function hurtOne(R, b, p, v, what) { const heal = knows(b, 'bandage') ? .25 : 0; p.health -= v * (1 - heal); lifeLog(R, p, `Was wounded ${what}.`); if (p.health > 0) return 0; b.people.splice(b.people.indexOf(p), 1); b.deaths++; if (typeof ritesOnDeath === 'function') ritesOnDeath(R, b, p); b.griefUntil = R.day + 120; return 1; }
// one clash: L of ours against n of theirs. Gives back who won and what it cost
function clash(R, b, L, ours, n, them, salt) {
  const h = k => hash2(R.day, k * 31 + salt, 1300 + R.seed), won = h(1) < ours * ours / (ours * ours + them * them + 1e-9), hits = Math.min(L.length, Math.round((won ? .8 : 1.6) * (.4 + h(2)) * Math.min(1.5, them / Math.max(.5, ours)))), hurt = [], dead = []; const pool = L.slice().sort((p, q) => hash2(p.id, R.day, 1301) - hash2(q.id, R.day, 1301));
  for (let k = 0; k < hits; k++) { const p = pool[k], nm = nameOf(R, p); if (hurtOne(R, b, p, won ? .2 + h(5 + k) * .25 : .3 + h(5 + k) * .4, 'in a fight')) dead.push(nm); else hurt.push(nm); } return { won, hurt, dead, fell: won && h(3) < .35 ? 1 : 0 }; }
function clashWords(C) { return (C.dead.length ? ` ${C.dead.join(', ')} did not survive.` : '') + (C.hurt.length ? ` Wounded: ${C.hurt.join(', ')}.` : C.dead.length ? '' : ' Nobody of your people was hurt.'); }
function tribeForce(o, n) { return n * (1 + o.arms) * (1 + .04 * o.ways.length); }
function tripRaid(R, b, o, T, L) {
  const n = Math.max(2, Math.round(o.pop * .4)), C = clash(R, b, L, L.reduce((a, p) => a + fightOf(p), 0) * weaponsOf(b) * 1.15, n, tribeForce(o, n) * (o.fire ? 1.1 : 1), o.id + 7); b.know.misc.war = 1; b.raidsOut = (b.raidsOut || 0) + 1; T.pids = T.pids.filter(i => personById(b, i)); o.feud = R.day; o.ally = 0; tribeFeel(R, o, -.8, 'Your people attacked their camp.'); for (const q of R.others) if (q !== o && q.met) tribeFeel(R, q, q.rel > 0 && o.temper !== 'fierce' ? -.2 : -.08, `They heard that your people attacked ${theirs(o)}.`);
  for (const p of b.people) if (p.age >= 12) moodFx(R, p, (p.traits || []).includes('bold') && C.won ? .08 : -.12, TICKS_PER_DAY * 6, 'the attack on the others'); const nm = L.map(p => nameOf(R, p))[0]; T.lead = T.pids[0]; o.nextRaid = R.day + TICKS_PER_DAY * 5;
  if (C.won) { if (C.fell) o.pop = Math.max(1, o.pop - 1); const cap = TRIBE.kg * 1.4 * Math.max(1, T.pids.length), it = {}, st = tribeStock(R, o); let kg = 0; for (const k of Object.keys(st).sort((x, y) => worthOf(b, y) / Math.max(.1, kgOfAny(b, y)) - worthOf(b, x) / Math.max(.1, kgOfAny(b, x)))) { const u = kgOfAny(b, k), m = Math.min(st[k], Math.floor((cap - kg) / u)); if (m > 0) { it[k] = m; kg += m * u; } } goodsGet(R, b, o, it); T.it = it; o.fed = Math.max(.4, o.fed - .25); return ['They took it by force', `They came out of the dark, shouting, and ${theirs(o)} ran. They carry home ${goodsWords(b, it)}.${clashWords(C)} ${Theirs(o)} will not forget this.`, 'warn']; }
  return ['The attack failed', `${Theirs(o)} were awake, and stronger than anybody thought.${clashWords(C)} Now they are enemies.`, 'bad']; }
const kgOfAny = (b, k) => k.startsWith('f:') ? .3 : kgOf(b, k);
// ---------------------------------------------------------------- when they come to us
const guestOf = (R, id) => (R.guests || []).find(g => g.id === id) || null;
function guestSend(R, b, o, what, x = {}) { const path = tribeRoute(R, o.camp, b.camp); if (!path || path.length < 4) return null; const G = Object.assign({ id: R.guestId = (R.guestId || 0) + 1, o: o.id, what, n: what === 'raid' ? clamp(Math.round(o.pop * .35), 2, 7) : 2, path, k: 0, st: 'go', day: R.day }, x); (R.guests = R.guests || []).push(G); o.next = R.day + Math.round(TRIBE.gap * TICKS_PER_DAY * (.7 + hash2(R.day, o.id, 1310) * .8)); return G; }
const GUEST_DO = { // what the player can answer; the last one is what happens if nobody says anything
  greet: [['feed', 'Share our food'], ['away', 'Chase them away'], ['let', 'Let them watch']],
  visit: [['sit', 'Make room at the fire'], ['no', 'Let them go on']],
  trade: [['yes', 'Accept the swap'], ['no', 'Shake our heads']],
  beg: [['give', 'Give them food'], ['no', 'Send them away hungry']],
  warn: [['gift', 'Offer a gift for the use of their land'], ['go', 'Promise to leave soon'], ['no', 'Stay, and say nothing']],
  raid: [['fight', 'Stand together'], ['give', 'Give them food to leave'], ['hide', 'Run and hide in the woods'], ['stand', '']],
  ally: [['yes', 'Stand together from now on'], ['no', 'Not now']],
  join: [['yes', 'Make room at the fire'], ['no', 'We are enough']],
  aid: [['yes', 'Thank them']],
};
function guestText(R, b, G) { const o = tribeById(R, G.o), T = Theirs(o), t = theirs(o), dumb = o.words < .3;
  return { greet: ['Strangers at the edge of the camp', `Two people nobody knows stand between the trees. Their ${o.name === 'Ash Faces' ? 'faces are grey with ash' : o.name === 'Red Hands' ? 'hands are painted red' : 'clothes look like nothing your people wear'}. They do not come closer. They do not run.`],
    trade: [`${T} want to swap`, dumb ? `They lay things on the ground, point at yours, and wait. They offer ${goodsWords(b, G.give || {})}, and point at ${goodsWords(b, G.get || {})}.` : `They offer ${goodsWords(b, G.give || {})}. For it they ask ${goodsWords(b, G.get || {})}.`],
    visit: [`${T} come by`, dumb ? 'They carry nothing but a bundle of sticks for the fire. They point at the ground beside you: may they sit?' : 'They were on their way and saw your smoke. They bring sticks for the fire, and news.'],
    beg: [`${T} are hungry`, `They hold out empty hands and point at the children they carry. They ask for ${goodsWords(b, G.get || {})}.`],
    warn: [`${T} say this is their ground`, dumb ? 'They stamp on the earth, beat their chests, and point at the horizon. Nobody needs words to understand it.' : 'Our dead lie here, they say. We hunt here. You walk over it as if nobody lived here.'],
    raid: [`${T} are coming with spears`, `${G.n} of them walk toward the camp, spread out, and they do not hide what they carry. ${G.warned ? `${G.warned} gave your people time to get ready.` : 'There is little time.'}`],
    ally: [`${T} want to stand together`, 'We have eaten together often enough, they say. If wolves or people come for you, call us. If they come for us, we call you.'],
    join: [`The last of ${t}`, `Only ${o.pop} are left. They sit down at the edge of the light with everything they own. They ask to stay, for good.`],
    aid: [`${T} bring food`, `They heard that your people are hungry, and bring ${goodsWords(b, G.give || {})}.`] }[G.what]; }
function guestCan(b, G, v) { if (G.what === 'greet' && v === 'feed') return b.foodC / PORTION_C >= 2 ? '' : 'There is no food to share.'; if (v === 'gift') return Object.keys(guestGift(b)).length ? '' : 'There is nothing to give.'; if (v === 'give' && G.what === 'raid') return b.foodC / PORTION_C >= 2 ? '' : 'There is no food to give.';
  if (G.what === 'trade' && v === 'yes' || G.what === 'beg' && v === 'give') { for (const k in G.get) if (goodsHave(b, k) < G.get[k] - 1e-6) return 'Your people no longer have that.'; } return ''; }
function guestGift(b) { const it = {}; let v = 0; const L = Object.keys(b.items).filter(k => (b.items[k] || 0) >= 1 && worthOf(b, k) >= .3 && !(b.designs[k] && b.items[k] < 2)).sort((x, y) => worthOf(b, y) - worthOf(b, x)); for (const k of L) { const n = Math.min(3, Math.floor(b.items[k])); it[k] = n; v += n * worthOf(b, k); if (v > 2) break; } if (v < 1) { const f = foodMost(b); if (f) it['food:' + f] = Math.min(4, Math.floor(b.food[f] / PORTION_C)); if (!it['food:' + f]) delete it['food:' + f]; } return it; }
const foodMost = b => Object.keys(b.food).sort((x, y) => b.food[y] - b.food[x])[0];
function foodPick(b, n) { const it = {}; for (const f of Object.keys(b.food).sort((x, y) => b.food[y] - b.food[x])) { const m = Math.min(n, b.food[f] / PORTION_C); if (m < .05) continue; it['food:' + f] = m; n -= m; if (n < .05) break; } return it; }
function guestDo(R, b, id, v) {
  const G = guestOf(R, id); if (!G || G.done) return ''; const o = tribeById(R, G.o), T = Theirs(o), t = theirs(o); if (guestCan(b, G, v)) v = GUEST_DO[G.what][GUEST_DO[G.what].length - 1][0]; G.done = v; let s = '', tone = 'info';
  const lead = b.people.filter(p => p.age >= 14 && !awayWith(p)).sort((p, q) => envoyScore(R, q) - envoyScore(R, p))[0] || b.people[0], nm = lead ? nameOf(R, lead) : 'Somebody', give = it => goodsGive(R, b, o, goodsPack(b, it)), hear = () => { tribeHear(R, b, o, .08 + .02 * ((lead && lead.apt || {}).voice || 3)); if (lead) xp(lead, 'story', 3); };
  if (G.what === 'greet') { tribeMeet(R, b, o); if (v === 'feed') { give(foodPick(b, 2)); tribeFeel(R, o, .2, 'At the first meeting your people shared their food.'); hear(); s = `${nm} held out food. They ate, looked at every face, and laughed at the same thing. Before they left they pointed ${dirWord(R, b, o)}: they live there. Your people call them ${t}.`; tone = 'good'; }
    else if (v === 'away') { tribeFeel(R, o, -.3, 'At the first meeting your people threw stones.'); s = `Stones flew, and the two were gone. They live ${dirWord(R, b, o)}, say those who followed the tracks. Your people call them ${t}.`; tone = 'warn'; } else { hear(); s = `Both sides looked at each other for a long time. Then the two went back ${dirWord(R, b, o)}. Your people call them ${t}.`; } reveal(R, b, o.camp, 4); }
  else if (G.what === 'trade') { if (v === 'yes') { give(G.get); goodsGet(R, b, o, G.give); goodsUnpack(R, b, G.give, nm); b.know.misc.trade = 1; b.trades = (b.trades || 0) + 1; tribeFeel(R, o, .07, 'Goods changed hands.'); hear(); s = `The swap is made. Your people have ${goodsWords(b, G.give)} now.`; tone = 'good'; } else { tribeFeel(R, o, -.02); s = `${T} packed their things and left.`; } }
  else if (G.what === 'visit') { if (v === 'sit') { hear(); tribeFeel(R, o, .06, 'An evening together at your fire.'); for (const p of b.people) moodFx(R, p, .06, TICKS_PER_DAY * 3, 'an evening with guests'); const w = o.ways.find(w => !twKnown(b, w) && !(b[twOf(w).L.list] || []).some(x => x.w === twOf(w).w && !x.aside)); s = `They stayed until the fire was low. ${o.words < .3 ? 'Somebody sang, and somebody answered.' : 'They told where they come from, and what they have seen on the way.'}`; tone = 'good'; reveal(R, b, o.camp, 8);
      if (w && o.words > .3 && hash2(R.day, o.id, 1361) < .35) { s += ` ${TRIBE_WAYS[w].seen}`; if (!o.seenWays.includes(w)) o.seenWays.push(w); tribeIdea(R, b, o, w, lead); } } else { tribeFeel(R, o, -.03); s = `${T} went on their way.`; } }
  else if (G.what === 'beg') { if (v === 'give') { give(G.get); tribeFeel(R, o, .28, 'Your people fed them when they were hungry.'); hear(); s = `${T} ate half of it on the spot and carried the rest home to the others. They will remember it.`; tone = 'good'; } else { tribeFeel(R, o, -.15, 'Your people sent them away hungry.'); s = `${T} looked at the food, then at your people, and went.`; tone = 'warn'; } }
  else if (G.what === 'warn') { if (v === 'gift') { give(guestGift(b)); tribeFeel(R, o, .12, 'Your people paid for the use of their land.'); o.pass = R.day + 180; hear(); s = `${T} took the gifts. Your people may stay on their ground for a while.`; tone = 'good'; } else if (v === 'go') { o.promise = R.day + 5 * TICKS_PER_DAY; tribeFeel(R, o, .03); hear(); s = `Your people promised to leave the ground of ${t} within five days.`; } else { tribeFeel(R, o, -.18, 'Your people stayed on their land.'); s = `Nobody answered. ${T} spat on the ground and left.`; tone = 'warn'; } }
  else if (G.what === 'raid') { const r = guestRaid(R, b, o, G, v); s = r[0]; tone = r[1]; }
  else if (G.what === 'ally') { if (v === 'yes') { o.ally = R.day; b.know.misc.ally = 1; tribeFeel(R, o, .1, 'The two peoples promised to stand together.'); s = `From now on ${t} and your people stand by each other, in hunger and in danger.`; tone = 'good'; } else { tribeFeel(R, o, -.05); s = `${T} nodded slowly, and left.`; } hear(); }
  else if (G.what === 'join') { if (v === 'yes') { const n = Math.max(1, o.pop); o.pop = 0; const L = tribeJoin(R, b, o, n, lead, true); G.st = 'gone'; b.merged = (b.merged || 0) + 1; s = `${L.map(p => p.name).join(', ')} moved closer to the fire. There are no ${o.name} any more, only one people with two kinds of stories.`; tone = 'good'; } else { tribeFeel(R, o, -.3); s = `The last of ${t} got up and walked into the dark.`; tone = 'warn'; } }
  else if (G.what === 'aid') { goodsGet(R, b, o, G.give); goodsUnpack(R, b, G.give, null); tribeLog(R, o, 'They shared their food when your people were hungry.'); s = `${T} left the food by the fire.`; tone = 'good'; }
  msg(R, s, tone); if (G.st !== 'gone') guestLeave(R, G, o); return s; }
function guestLeave(R, G, o) { G.path = G.path.slice(0, Math.floor(G.k) + 1).reverse(); G.k = 0; G.st = 'back'; }
const dirWord = (R, b, o) => `to the ${dirName(R, b.camp, o.camp)}`;
function guestRaid(R, b, o, G, v) {
  const T = Theirs(o), L = b.people.filter(p => p.age >= 14 && !awayWith(p)); o.nextRaid = R.day + Math.round(TRIBE.raidGap * TICKS_PER_DAY * 1.5); b.raidAt = R.day; b.know.misc.war = 1;
  const loot = share => { const it = {}; for (const f in b.food) { const n = b.food[f] / PORTION_C * share; if (n > .05) it['food:' + f] = n; } let kg = G.n * TRIBE.kg * .5; for (const k of Object.keys(b.items).filter(k => (b.items[k] || 0) >= 1).sort((x, y) => worthOf(b, y) - worthOf(b, x)).slice(0, 2)) { const n = Math.min(Math.floor(b.items[k] * share), Math.floor(kg / kgOf(b, k))); if (n >= 1) { it[k] = n; kg -= n * kgOf(b, k); } } const w = goodsWords(b, it); goodsGive(R, b, o, goodsPack(b, it)); return w; };
  if (v === 'give') { const it = foodPick(b, Math.max(3, b.foodC / PORTION_C * .35)), w = goodsWords(b, it); goodsGive(R, b, o, goodsPack(b, it)); tribeFeel(R, o, .08, 'They came with spears and left with food.'); return [`Your people put food on the ground and stepped back: ${w}. ${T} took it and left. They may come again.`, 'warn']; }
  if (v === 'hide') { const w = loot(.6); tribeFeel(R, o, .02, 'They robbed an empty camp.'); for (const p of b.people) moodFx(R, p, -.08, TICKS_PER_DAY * 3, 'running from the others'); return [`Everybody ran into the woods and lay still. Nobody was hurt. ${T} took what they could carry: ${w}.`, 'bad']; }
  let ours = L.reduce((a, p) => a + fightOf(p), 0) * weaponsOf(b) * (b.fire.lit ? 1.1 : 1) * (v === 'stand' ? .75 : 1) * ((b.shelter || 0) >= b.people.length ? 1.08 : 1); const dogs = typeof herdDogs === 'function' ? herdDogs(R, b).length : 0; ours += dogs * .6; const A = (R.others || []).find(q => q !== o && q.ally && q.pop > 0 && dist(R, q.camp, b.camp) < 26); if (A) ours += 2.5;
  const C = clash(R, b, L, ours, G.n, tribeForce(o, G.n), o.id); if (C.won) { if (C.fell) o.pop = Math.max(1, o.pop - 1); tribeFeel(R, o, .05, 'Your people drove them off.'); for (const p of b.people) moodFx(R, p, .06, TICKS_PER_DAY * 4, 'standing together'); return [`Your people stood shoulder to shoulder${A ? `, and the ${A.name} came running to help` : dogs ? ', the dogs in front' : ''}. ${T} turned and ran.${clashWords(C)}`, 'good']; }
  o.feud = o.feud || (o.temper === 'fierce' ? R.day : 0); const w = loot(.4); tribeFeel(R, o, 0, 'They beat your people and took their food.'); return [`${T} were stronger. They took ${w}.${clashWords(C)}`, 'bad']; }
function guestStep(R, b) {
  for (const G of (R.guests || []).slice()) { const o = tribeById(R, G.o), end = () => R.guests.splice(R.guests.indexOf(G), 1); if (!o || G.st === 'gone') { end(); continue; }
    if (G.st === 'go') { G.k = Math.min(G.path.length - 1.4, G.k + TRIBE.v * .9); if (b.trek) { guestLeave(R, G, o); G.done = 'missed'; continue; }
      const left = G.path.length - 1 - G.k; if (left <= 1.6) { if (G.path[G.path.length - 1] !== b.camp) { const p = tribeRoute(R, G.path[Math.floor(G.k)], b.camp); if (!p || p.length < 3 && dist(R, b.camp, G.path[Math.floor(G.k)]) > 3) { guestLeave(R, G, o); G.done = 'missed'; continue; } if (p.length > 3) { G.path = p; G.k = 0; continue; } }
        G.st = 'wait'; G.t = R.day + (G.what === 'raid' ? 6 : TRIBE.wait + 6); if (G.what === 'raid') { const A = (R.others || []).find(q => q !== o && q.ally && q.pop > 0), D = typeof herdDogs === 'function' ? herdDogs(R, b) : []; G.warned = D.length ? D[0].name : A ? theirs(A) : ''; if (G.warned && G.warned.startsWith('the ')) G.warned = 'T' + G.warned.slice(1); if (G.warned) G.t += 4; b.alarm = G.id; } const q = guestText(R, b, G); tribeMoment(R, b, null, q[0], q[1], o, G.id); msg(R, `${q[0]}.`, G.what === 'raid' ? 'bad' : 'info'); } }
    else if (G.st === 'wait') { if (R.day >= G.t || b.trek) { const D = GUEST_DO[G.what]; guestDo(R, b, G.id, D[D.length - 1][0]); } }
    else { G.k += TRIBE.v; if (G.k >= G.path.length - 1) end(); } } }
// ---------------------------------------------------------------- once a day, each people looks at yours
function tribeOffer(R, b, o) { // something they have plenty of, for something the band has and they lack
  const mine = Object.keys(b.items).filter(k => (b.items[k] || 0) >= 2 && !(k === 'stick' || k === 'log')).concat(foodAhead(R, b) > 3 && b.foodC / PORTION_C > b.people.length && foodMost(b) ? ['food:' + foodMost(b)] : []).filter(k => o.lack.includes(k) || k.startsWith('food:') || b.designs[k] && worthOf(b, k) > 1.5 || worthOf(b, k) >= .4 && !(o.have[k] >= 3)).sort((x, y) => tribeWorth(b, o, y) - tribeWorth(b, o, x)), st = tribeStock(R, o), have = Object.keys(st).filter(k => !k.startsWith('food:') || b.fed < .9).sort((x, y) => (goodsHave(b, x) > 4) - (goodsHave(b, y) > 4) || hash2(x.length, R.day, 1321) - hash2(y.length, R.day, 1321)); if (!mine.length || !have.length) return null;
  const g = mine[0], w = have.find(k => k !== g); if (!w) return null; let n = Math.min(st[w], Math.max(1, Math.ceil(1.6 / worthOf(b, w)))); let m = Math.max(1, Math.round(n * tribeWorth(b, o, w) * (o.rel > .4 ? .9 : 1.1) / tribeWorth(b, o, g))); const room = Math.floor(goodsHave(b, g) * .6); if (room < 1) return null; if (m > room) { n = Math.max(1, Math.floor(n * room / m)); m = room; } return { give: { [w]: n }, get: { [g]: m } }; }
function tribeDay(R, b, o) {
  const T = TEMPERS[o.temper], h = k => hash2(R.day, o.id * 17 + k, 1330 + R.seed), day = R.day / TICKS_PER_DAY, d = dist(R, o.camp, b.camp), kids = (R.guests || []).some(g => g.o === o.id) || (b.trips || []).some(t => t.o === o.id);
  for (const k of o.rich) if ((o.have[k] || 0) < tribeCap(k)) o.have[k] = Math.min(tribeCap(k), (o.have[k] || 0) + tribeCap(k) * .06); for (const k in o.have) if (!o.rich.includes(k)) { o.have[k] *= .97; if (o.have[k] < .5) delete o.have[k]; }
  const base = clamp(T.base + .15 * Math.min(2, o.kin) + (o.ally ? .35 : 0) + (o.left ? -.1 : 0) + .05 * Math.min(3, o.taught || 0), -.5, .8); if (Math.abs(o.rel - base) > .01) o.rel += Math.sign(base - o.rel) * (o.rel < base && o.feud ? .002 : .006); // time wears down both love and hate
  if (o.feud && R.day - o.feud > 720) o.feud = 0;
  for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const X = o.camp % R.S + x, Y = ((o.camp / R.S) | 0) + y, i = Y * R.S + X; if (X >= 0 && Y >= 0 && X < R.S && Y < R.S && R.picked[i] < .6) R.picked[i] = Math.min(.6, R.picked[i] + .018 * o.pop / 12); } // they pick the same berries
  if (!o.found && b.seen && b.seen[o.camp]) { o.found = 1; if (!o.met) msg(R, `Smoke rises to the ${dirName(R, b.camp, o.camp)}. Other people live there.`, 'info'); else if (o.left) msg(R, `The fires of the old clan burn to the ${dirName(R, b.camp, o.camp)}.`, 'info'); }
  const mine = d <= TRIBE.land && !b.trek; if (mine && !o.ally && !(o.pass > R.day)) o.rel = Math.max(-1, o.rel - .012 * (1 + T.hot)); if (o.promise && R.day > o.promise) { if (mine) { tribeFeel(R, o, -.3, 'Your people promised to leave, and stayed.'); msg(R, `${Theirs(o)} saw that your people are still on their ground. They feel lied to.`, 'warn'); } else tribeFeel(R, o, .08, 'Your people kept their word and left.'); o.promise = 0; }
  if (kids || o.came != null && R.day - o.came < 3 * TICKS_PER_DAY || b.trek || o.trek || R.day < o.next || d > 45) return;
  if (!o.met) { if ((R.others || []).some(q => q !== o && !q.met && TEMPERS[q.temper].base > T.base)) return; if (h(1) < (mine ? .5 : .15)) guestSend(R, b, o, 'greet'); return; }
  if (o.left && !o.found) return; // the old clan does not come looking for those who left it
  if (o.pop <= 3 && o.rel > .25 && o.words > .3) { if (h(2) < .4) guestSend(R, b, o, 'join'); return; }
  const raidOk = day >= TRIBE.calm && R.day - o.met > TRIBE.know * TICKS_PER_DAY && bandSteady(R, b) && R.day - (b.raidAt == null ? -9999 : b.raidAt) > TRIBE.raidGap * TICKS_PER_DAY && !(o.nextRaid > R.day) && !o.ally && b.people.length >= 5;
  const angry = clamp(-o.rel - .2, 0, .8) + (o.feud ? .3 : 0), hungry = clamp(.85 - o.fed, 0, .5), lure = b.foodC / PORTION_C > b.people.length * 5 && o.rel < 0 ? .08 : 0; if (raidOk && h(3) < (angry * .22 + (o.rel < .1 ? hungry * .3 : 0) + lure) * T.hot * (1 - .5 * Math.min(1, b.people.length / 30))) { guestSend(R, b, o, 'raid'); return; }
  if (mine && !o.ally && !(o.pass > R.day) && !o.promise && o.rel < .4) { if (h(4) < .5) guestSend(R, b, o, 'warn'); return; }
  if (o.feud || o.rel < -.35) return;
  if (o.ally && b.fed < .8 && o.fed > .8 && !(o.aidAt > R.day - 200)) { o.aidAt = R.day; guestSend(R, b, o, 'aid', { give: { ['food:' + tribeFoodKind(R)]: Math.round(b.people.length * 1.5) } }); return; }
  if (o.fed < .7 && h(5) < .35) { const n = Math.max(3, Math.round(o.pop * .6)), f = foodMost(b); if (f && b.food[f] / PORTION_C >= n * .5) guestSend(R, b, o, 'beg', { get: { ['food:' + f]: Math.max(2, Math.min(n, Math.floor(b.food[f] / PORTION_C * .6))) } }); return; }
  if (!o.ally && o.rel > .5 && o.words > .45 && h(6) < .15) { guestSend(R, b, o, 'ally'); return; }
  if (h(7) < .25 + o.rel * .25) { const q = h(8) < .7 && tribeOffer(R, b, o); if (q) guestSend(R, b, o, 'trade', q); else if (o.rel > -.1) guestSend(R, b, o, 'visit'); } }
// ---- they move, they learn, they come and go without us
function tribeLife(R, b, o) {
  if (o.trek) { o.trek.k += TRIBE.v * .7; if (o.trek.k >= o.trek.path.length - 1) { o.camp = o.trek.path[o.trek.path.length - 1]; o.trek = null; o.found = b.seen && b.seen[o.camp] ? 1 : 0; tribeGoods(R, o); } return; }
  if (R.day % 360 === 200 && hash2(R.day, o.id, 1341) < .5 && o.ways.length < 7) { const w = Object.keys(TRIBE_WAYS).find((w, k, A) => { const x = A[(k + o.id * 3 + Math.floor(R.day / 360)) % A.length]; return !o.ways.includes(x); }), A = Object.keys(TRIBE_WAYS).filter(x => !o.ways.includes(x)); if (w && A.length) { o.ways.push(A[Math.floor(hash2(R.day, o.id, 1342) * A.length)]); o.arms = Math.min(1.2, o.arms + .06); } } }
function tribeMove(R, o) { // hungry: to better ground, now and then to a place the band has left
  const b = R.band, old = (b.oldCamps || []).map(c => c.i), to = tribeSite(R, i => dist(R, i, o.camp) >= 9 && dist(R, i, o.camp) < 26 && (!R.drought || dist(R, i, R.drought.c) > R.drought.rad * .8) && dist(R, i, b.camp) > 9 && (R.others || []).every(q => q === o || q.pop <= 0 || dist(R, i, q.camp) > 9) && !(R.picked[i] > .4)); const c = old.filter(i => dist(R, i, b.camp) > 9 && dist(R, i, o.camp) >= 6 && dist(R, i, o.camp) < 26 && (R.others || []).every(q => q === o || q.pop <= 0 || dist(R, i, q.camp) > 9)).sort((x, y) => campScore(R, y) - campScore(R, x))[0], go = c != null && hash2(R.day, o.id, 1351) < .5 ? c : to; if (go < 0) return;
  const p = tribeRoute(R, o.camp, go); o.moved = R.day; o.hungry = 0; if (p && p.length > 1) o.trek = { path: p, k: 0 }; else { o.camp = go; tribeGoods(R, o); }
  if (o.met) msg(R, go === c ? `${Theirs(o)} have packed up. The tracks lead to a place where your people once camped.` : `${Theirs(o)} have packed up and left in search of food.`, go === c ? 'warn' : 'info'); }
const tribeAt = o => o.trek ? o.trek.path[Math.min(o.trek.path.length - 1, Math.floor(o.trek.k))] : o.camp;
function tribesStep(R, b) { if (!b || b.gone || !R.others) return; tribesInit(R); if (R.day % TICKS_PER_DAY === 2) tribesCome(R, b); tripStep(R, b); guestStep(R, b); const t = R.day % TICKS_PER_DAY; for (const o of R.others) { if (o.pop <= 0) continue; tribeLife(R, b, o); if (t === 4 + o.id % 5) tribeDay(R, b, o); } if (t === 3 && b.triIdeas) b.triIdeas = b.triIdeas.filter(x => { const o = tribeById(R, x.o); return o && o.pop > 0 && !(x.aside && R.day - x.aside > 90); }); }
// how much the others weigh on people's minds (wonder.js)
function tribeFear(R, b) { const o = (R.others || []).some(o => o.met && o.pop > 0 && o.feud), r = b.raidAt != null && R.day - b.raidAt < 120; return o || r ? .7 : 0; }
// ---------------------------------------------------------------- the two big questions go to the council
const TRI_ASK = {
  ally: { title: o => `Stand together with ${theirs(o)}`, go: 'Send word to them', fx: 'Two people go there and ask. Allies bring food in hunger, warn of danger and help in a fight. They expect the same.',
    pitch: o => `I sat at the fire of ${theirs(o)}. They laugh like us and they bury their dead like us. Let us promise to help each other.`, fan: 'When the winter is long, two fires are better than one.', doubt: ['And when they are hungry, they will eat at our fire.', 'We hardly know what they say when we are not there.'] },
  raid: { title: o => `Take food from ${theirs(o)} by force`, go: 'Take the spears', fx: 'The strongest leave at once. People will be wounded, some may die, and they become enemies. Others will hear of it.',
    pitch: o => `${Theirs(o)} have what we need, and they will not give it. We are not weaker than they are. Let us go at night and take it.`, fan: 'My children are hungry. I will carry a spear.', doubt: ['And the night after, they come to us.', 'They have children too. I saw them.'] },
};
function triPropose(R, b, o, w) { if ((b.triIdeas || []).some(x => x.w === w && x.o === o.id && !x.aside)) return 'It already waits for the council.'; const why = tripWhy(R, b, o); if (why) return why; const p = envoysFree(b).sort((x, y) => w === 'raid' ? ((y.traits || []).includes('bold') - (x.traits || []).includes('bold')) || fightOf(y) - fightOf(x) : envoyScore(R, y) - envoyScore(R, x))[0];
  b.triIdeas = (b.triIdeas || []).filter(x => !(x.w === w && x.o === o.id)); b.triIdeas.push({ w, o: o.id, who: nameOf(R, p), pid: p.id, day: R.day }); return ''; }
function triLean(R, b, p, x) { const o = tribeById(R, x.o), t = p.traits || []; if (!o) return 0; return x.w === 'ally' ? .5 + o.rel * .3 + (t.includes('sociable') ? .12 : 0) + .1 * Math.min(1, o.kin) : .24 + clamp(.95 - b.fed, 0, .4) + (o.feud ? .2 : 0) - o.rel * .25 + (t.includes('bold') ? .2 : 0) - (t.includes('thoughtful') ? .15 : 0) - (t.includes('cautious') ? .1 : 0) - (o.kin ? .3 : 0); }
function cDecideTri(R, b, T, v) { const A = cAgree(R, b, T), x = T.x, o = tribeById(R, x.o); if (v === 'yes' && A.yes * 2 < A.n) return { why: `Only ${A.yes} of ${A.n} agree. Most of the circle must agree.` };
  if (v === 'yes') { const r = o ? tripStart(R, b, o, x.w) : { why: 'They are gone.' }; if (r.why) return { why: r.why }; b.triIdeas = b.triIdeas.filter(q => q !== x); } else { x.aside = R.day; msg(R, `The council set aside what ${x.who} asked for.`, 'info'); } cEnd(R, b, T, v); return { ok: true }; }
if (typeof module !== 'undefined') module.exports = { tribesInit, tribesStep, tripStart, guestDo };
