// ---------------------------------------------------------------- the seasonal round
// People remember where life was good, and when. A camp they lived in, or a nut wood they walked past in spring, comes
// back to mind when the season turns, and someone brings it to the council: let us go back. What they bury in a pit
// waits for them there, the seed they planted ripens there, and the dead they left behind lie there. Out of this grows
// a yearly round, and one day a whole winter in one camp on what they put by.
// Randomness here uses hash2, never R.rnd, so the world's dice stay the same.
const ROUND = { near: 3, max: 14, good: 2.2, walk: 60, fresh: .15, run: 45, pitDays: 1 }; // near: tiles that count as the same place; good: days of food that make a place worth remembering; fresh: how picked-over a patch still is once the new crop has come; run: days of autumn the fish swim upstream
const YEAR_TICKS = 360, SEASON_TICKS = 90;
// ---- the crop of the year: nuts, berries and mushrooms come new every year, however much was picked last time
function newCrop(K, q) { return !!K.food && foodSeason(K, q) >= .6 && foodSeason(K, (q + 3) % 4) <= .4; }
function freshOf(R, s) { return ROUND.fresh + (1 - ROUND.fresh) * TIRED.bite * (s.planted ? 0 : tiredOf(R)[s.idx]); } // tired ground bears a thin crop
function cropStep(R) { if (R.day % SEASON_TICKS !== 0 || !R.srcs) return; const q = seasonOf(R); for (const s of R.srcs) if (newCrop(SRC_KINDS[s.k], q) && (!s.planted || R.day - s.planted > 300)) R.picked[s.idx] *= freshOf(R, s); }
// how picked-over a spot will be in season q, as people reckon it: this year's crop is new even if last year's was stripped
function pickedBy(R, s, q) { const p = R.picked[s.idx]; return q !== seasonOf(R) && newCrop(SRC_KINDS[s.k], q) && !(s.planted && R.day - s.planted < 300) ? p * freshOf(R, s) : p; }
// ---- the fish that swim upstream in the first half of autumn
function riverNear(R, i, d = 3) { const S = R.S, x0 = i % S, y0 = (i / S) | 0; for (let dy = -d; dy <= d; dy++) for (let dx = -d; dx <= d; dx++) { const x = x0 + dx, y = y0 + dy; if (x < 0 || y < 0 || x >= S || y >= S) continue; const j = y * S + x; if (R.type[j] === 2 && !(R.lake && R.lake[j])) return j; } return -1; }
function fishRun(R, i) { const d = R.day % YEAR_TICKS; return d >= 180 && d < 180 + ROUND.run && riverNear(R, i) >= 0; }

// ---------------------------------------------------------------- what they remember of a place
function placeNear(b, i, R) { let best = null, bd = ROUND.near + .01; for (const P of b.places || []) { const d = dist(R, P.i, i); if (d < bd) { bd = d; best = P; } } return best; }
// what a camp there mostly lives on in season q: a kind of food, the fish run, or nothing
function placeFood(R, b, i, q) { const f = {}; for (const s of foodSpots(R, i, ROAM.rad) || []) { const K = SRC_KINDS[s.k], left = Math.max(0, .95 - pickedBy(R, s, q)); for (const k in K.food) f[k] = (f[k] || 0) + K.food[k][q] * left; }
  const k = Object.keys(f).sort((x, y) => f[y] - f[x])[0]; return k && f[k] > .5 ? k : null; }
function placeValue(R, b, P, q) { // days of food expected there in season q, a little more for what else draws them
  let v = campDays(R, b, P.i, q); if (q === 2 && P.fish) v += 1.2; for (const W of b.projects || []) if (W.pw && wkNear(R, W, P.i, GW.near)) v += .8 + W.pw; return v; }
function placeHere(R, b) {
  let P = placeNear(b, b.camp, R); if (P) { P.last = R.day; return P; }
  P = { i: b.camp, first: R.day, last: R.day, stays: 0, q: {}, cave: !!(R.cave && R.cave[b.camp]), graves: [], fish: 0, name: placeNameNew(R, b, b.camp, seasonOf(R)) }; (b.places = b.places || []).push(P);
  for (let q = 0; q < 4; q++) if (q !== seasonOf(R)) { const d = campDays(R, b, P.i, q), k = placeFood(R, b, P.i, q); if (d >= ROUND.good && k) P.q[q] = { k, days: d, lived: 0 }; } // they know a hazel in spring and what it will bear
  if (b.places.length > ROUND.max) { const w = x => (x.graves.length ? 9 : 0) + (x.paint ? 5 : 0) + (x.cave ? 3 : 0) + (x.stays || 0) + Object.keys(x.q).length * .5 - (R.day - x.last) / YEAR_TICKS; const out = b.places.filter(x => x !== P).sort((x, y) => w(x) - w(y))[0]; b.places.splice(b.places.indexOf(out), 1); }
  return P; }
// a place keeps the first name people gave it: what they see when they close their eyes. No two places share a name while there are names left
const PLACE_WORD = { cave: 'the cave', nuts: 'the nut woods', berries: 'the berry bushes', greens: 'the green banks', roots: 'the root meadow', river: 'the river bend', lake: 'the lake shore', sea: 'the great water', high: 'the high ground', old: 'the old trees', brook: 'the brook', bog: 'the edge of the bog', reeds: 'the reeds', stones: 'the round stones', hollow: 'the hollow', wind: 'the windy hill', birds: 'the bird field', long: 'the long grass', field: 'the planted ground', grain: 'the golden slope', beans: 'the bean vines', squash: 'the gourd field' };
function placeNameNew(R, b, i, q) {
  const near = (d, f) => { const S = R.S, x0 = i % S, y0 = (i / S) | 0; for (let dy = -d; dy <= d; dy++) for (let dx = -d; dx <= d; dx++) { const x = x0 + dx, y = y0 + dy; if (x >= 0 && y >= 0 && x < S && y < S && f(y * S + x)) return true; } return false; }, src = k => near(3, j => { const s = srcOf(R, j); return s && s.k === k; }), L = [];
  if (R.cave && R.cave[i]) L.push('cave'); for (const n of [q, 2, 1, 0]) { const m = placeFood(R, b, i, n); if (m && m !== 'roots' && PLACE_WORD[m]) L.push(m); }
  if (near(3, j => R.type[j] === 1)) L.push('sea'); if (near(3, j => R.type[j] === 2 && R.lake && R.lake[j])) L.push('lake'); if (riverNear(R, i) >= 0) L.push('river'); if (R.marsh && near(3, j => R.marsh[j])) L.push('bog'); if (R.elev[i] > .6) L.push('high');
  if (near(2, j => R.type[j] === 0 && R.bioC[j] > Math.max(12, oldWoodC(R)))) L.push('old'); if (src('reeds')) L.push('reeds'); if (src('gravel')) L.push('stones'); if (near(3, j => R.type[j] === 0 && R.acc[j] >= CFG.BROOK_ACC)) L.push('brook'); L.push('roots');
  const more = ['hollow', 'wind', 'birds', 'long'], o = Math.floor(hash2(i, 31, R.seed) * 4); for (let k = 0; k < 4; k++) L.push(more[(k + o) % 4]);
  const used = new Set((b.places || []).map(P => P.name)); return L.find(k => !used.has(k)) || L[0]; }
const placeWord = P => PLACE_WORD[P.name] || PLACE_WORD.long;
// once a day at camp: how is it here in this season
function placeStep(R, b) {
  if (b.trek) return; if (b._arr !== b.camp) { b._arr = b.camp; const P = placeHere(R, b); P.stays++; b._stayBest = 0; }
  if (R.day % TICKS_PER_DAY !== 12) return; const q = seasonOf(R), P = placeHere(R, b), d = campDays(R, b, b.camp); b._stayBest = Math.max(b._stayBest || 0, d);
  const fed = b.fedAvg == null ? 1 : b.fedAvg, k = placeFood(R, b, b.camp, q) || (P.q[q] && P.q[q].k) || 'roots', was = P.q[q];
  P.q[q] = { k: was && was.lived && was.y === Math.floor(R.day / YEAR_TICKS) ? was.k : k, days: Math.max(b._stayBest, was && was.y === Math.floor(R.day / YEAR_TICKS) ? was.days : 0), lived: 1, fed, y: Math.floor(R.day / YEAR_TICKS), warm: b.warm };
  if (fishRun(R, b.camp)) { if (!P.fish) { P.fish = 1; msg(R, 'The river is full of fish swimming upstream, so many that hands can catch them. The old ones say it will be so again next autumn.', 'good'); } P.fishY = Math.floor(R.day / YEAR_TICKS); }
  if (b.fields.some(f => dist(R, f, P.i) <= 6)) P.field = 1; else P.field = 0;
  if (P.cave && knows(b, 'paint') && !P.paint) { P.paint = R.day; msg(R, 'They pressed their hands on the wall of the cave and blew red earth around them. Whoever comes back will know: we were here.', 'good'); }
}
function placeGood(P, q) { const m = P.q[q]; return m && m.lived ? (m.fed >= .9 && m.days >= ROUND.good ? 1 : m.fed < .75 ? -.6 : .2) : 0; }
// they came back to a place they know
function placeReturn(R, b) {
  const P = placeNear(b, b.camp, R); if (!P || R.day - P.last < TICKS_PER_DAY * 3) return false;
  const gap = R.day - P.last; b.returns = (b.returns || 0) + 1; b.lastReturn = R.day; for (const p of b.people) if (typeof moodFx === 'function') moodFx(R, p, .12, TICKS_PER_DAY * 3, 'back at a place they know');
  msg(R, `They are back at ${placeWord(P)}, after ${dur(gap)}. Everybody knows where the water is and where to look for food.`, 'good');
  if (P.graves.length) { workXp(R, b, 'spirit', 1, 2); msg(R, `They put fresh red earth on the stones where ${P.graves[P.graves.length - 1]} lies, and sat there until dark.`, 'info'); }
  return true; }
function placeGrave(R, b, name) { if (b.trek) return; if (typeof wkBury === 'function') wkBury(R, b, name); const P = placeHere(R, b); P.graves.push(name); if (P.graves.length > 6) P.graves.shift(); }

// ---------------------------------------------------------------- the round: someone proposes, the council decides, the band goes
const seasonIdx = R => Math.floor(R.day / SEASON_TICKS);
function roundTopicStep(R, b) {
  if (R.day % TICKS_PER_DAY !== 10 || b.trek) return; const H = b.homing = (b.homing || []).filter(x => R.day < x.until), q = seasonOf(R), n = (q + 1) % 4, d = R.day % SEASON_TICKS;
  if (b.plan || H.some(x => !x.aside) || !(b.places || []).length) return; const asked = b.homeAsked || (b.homeAsked = {}), once = k => asked[k] !== seasonIdx(R);
  const put = (kind, P, qq, until, what) => { asked[kind] = seasonIdx(R); const p = b.people.filter(p => p.age >= 14).sort((x, y) => (y.age + hash2(y.id, R.day, 5) * 25) - (x.age + hash2(x.id, R.day, 5) * 25))[0]; if (!p) return true; // the older ones remember best
    H.push({ id: kind + R.day, i: P.i, q: qq, kind, what, who: nameOf(R, p), pid: p.id, day: R.day, until, lived: P.q[qq] && P.q[qq].lived ? 1 : 0 });
    msg(R, kind === 'winter' ? `${nameOf(R, p)} looks at the sky: "The cold is coming. Where do we spend the winter?" Talk it over at the council.` : `${nameOf(R, p)} remembers a good place: ${placeWord(P)}. Talk it over at the council.`, 'good'); return true; };
  const ok = P => dist(R, P.i, b.camp) > ROUND.near && walkDist(R, P.i) <= ROUND.walk && !(R.others || []).some(o => o.pop > 0 && dist(R, o.camp, P.i) < 6), doy = R.day % YEAR_TICKS;
  // seed in the ground, ripe at the start of autumn
  if (once('field') && doy >= 130 && doy < 185) { const P = b.places.find(P => b.fields.some(f => dist(R, f, P.i) <= 6 && R.cropC[f] > .02) && ok(P)); if (P && !b.fields.some(f => dist(R, f, b.camp) <= 8 && R.cropC[f] > .02)) return put('field', P, 2, R.day + (205 - doy), 'field'); }
  // where to spend the winter: only once they can keep food, or know a cave
  const keeps = b.know.food.smoke || b.know.food.dry || b.know.food.pit;
  if (q === 2 && d >= 26 && d < 76 && once('winter')) { const here = placeHere(R, b), L = b.places.filter(P => P === here || ok(P)), v = P => winterValue(R, b, P); const P = L.sort((x, y) => v(y) - v(x))[0]; if (P && (keeps || P.cave) && v(P) > 1.5) return put('winter', P, 3, R.day + (SEASON_TICKS - d) - 4, 'winter'); }
  // the coming season is better somewhere they know
  if (d >= 40 && d < 78 && once('back') && !b.winter) { const here = Math.max(campDays(R, b, b.camp, n), .5); let best = null, bv = 0; for (const P of b.places) { if (!P.q[n] || !ok(P)) continue; const e = placeValue(R, b, P, n); if (e < ROUND.good || e < here * 1.3) continue; const v = Math.min(9, e) + 2 * placeGood(P, n) + P.graves.length * .3 - walkDist(R, P.i) * .04; if (v > bv) { bv = v; best = P; } }
    if (best) put('back', best, n, R.day + (SEASON_TICKS - d) + 20, best.cave ? 'cave' : best.q[n].k); }
}
function winterValue(R, b, P) { return Math.min(5, campDays(R, b, P.i, 3)) + (P.cave ? 3 : 0) + woodNear(R, P.i, b.seen) * 2 + (b.shelters || []).filter(s => shNear(R, s, P.i)).length + placeGood(P, 3) * 1.5 + cachePull(R, b, P.i) - (P.i === b.camp ? 0 : walkDist(R, P.i) * .04); }
const ROUND_SAY = { // what is said for each kind of place, when they lived it and when they only saw it
  nuts: ['Last autumn the ground there was brown with nuts. We filled our arms and slept well.', 'We walked under those trees when they were bare of fruit. In autumn the nuts will fall, and nobody will be there but the squirrels.'],
  berries: ['The children still talk of the berries there. The bushes bear again every year.', 'The bushes were in leaf when we passed. When it gets warm they will hang full.'],
  greens: ['The first green comes early there. We ate well when others would have gone hungry.', 'The ground there is wet and soft. The first shoots will come up there.'],
  roots: ['There are fat roots in that ground, whatever the season. We never went to sleep hungry there.', 'I saw the feathery leaves everywhere. Under them the roots are fat.'],
  fish: ['The fish swam up that river so thick that we caught them with our hands.', 'Such a river must be full of fish in autumn.'],
  cave: ['It was dry in there when the whole sky came down. We know every stone of it.', 'A roof of rock, and room for all of us.'],
  field: ['We pressed seed into the ground there. If we are not there when it ripens, the birds eat it.', 'We pressed seed into the ground there. If we are not there when it ripens, the birds eat it.'],
  grain: ['The grass there bends under its seed. We filled our baskets, and it kept for a long time.', 'I saw a whole slope of grass with fat ears. When they are ripe we must be quick, before the birds.'],
  beans: ['The pods there rattle when they are ripe. A few handfuls fed us all.', 'There were vines with green pods everywhere. They will be full when we come back.'],
  squash: ['The gourds lay on the ground like stones, and we ate from them for days.', 'Vines with small green gourds cover the ground there. They need only a little time.'],
  winter: ['We know that place in the cold. We came through it there.', 'The cold months kill those who walk. Let us stay in one place, and carry in all the food and wood we can.'],
};
const ROUND_DOUBT = { back: ['We picked that place bare. Has it grown back?', 'There may be better land further on. We have not seen it all.'], field: ['A few handfuls of grain, for such a walk?', 'And if the birds were there first?'], winter: ['And when the food is gone, and the snow is deep?', 'We have always moved on. Why stop now?'] };
function roundPlace(R, b, x) { return (b.places || []).find(P => P.i === x.i) || { i: x.i, q: {}, graves: [] }; }
function roundTitle(R, b, x) { const P = roundPlace(R, b, x), w = x.kind === 'field' ? PLACE_WORD.field : placeWord(P); return x.kind === 'winter' ? (dist(R, x.i, b.camp) <= ROUND.near ? 'Stay here for the winter' : `Spend the winter at ${w}`) : `Go back to ${w}`; }
function roundLean(R, b, p, x) { const P = roundPlace(R, b, x), tr = p.traits || []; return .44 + .2 * placeGood(P, x.q) + (P.graves.length ? .06 : 0) + (x.kind === 'winter' && (b.know.food.smoke || b.know.food.pit || b.know.food.dry) ? .06 : 0) + (tr.includes('cautious') ? .25 : 0) - (tr.includes('curious') ? .14 : 0) + (p.age > 40 ? .08 : 0) + cLean(R, b, p, { salt: x.day }); } // the careful trust what they know, the curious want new land
function cDecideRound(R, b, T, v) {
  const A = cAgree(R, b, T), x = T.x; if (v === 'yes' && A.yes * 2 < A.n) return { why: `Only ${A.yes} of ${A.n} agree. Most of the circle must agree.` };
  if (v === 'yes') roundPlan(R, b, x); else { x.aside = R.day; msg(R, x.kind === 'winter' ? 'The council does not want to stay in one place for the winter.' : 'The council would rather look for new land.', 'info'); }
  cEnd(R, b, T, v); return { ok: true }; }
function roundPlan(R, b, x) {
  const here = dist(R, x.i, b.camp) <= ROUND.near, d = R.day % SEASON_TICKS; b.homing = (b.homing || []).filter(y => y !== x);
  if (x.kind === 'winter') { b.winter = { i: here ? b.camp : x.i, y: Math.floor(R.day / YEAR_TICKS), wood: b.wish.stick || 0, pop: b.people.length }; b.wish.stick = Math.max(b.wish.stick || 0, 60); }
  if (!here) { const start = x.kind === 'back' ? R.day + SEASON_TICKS - d - 14 : R.day; b.plan = { i: x.i, q: x.q, kind: x.kind, who: x.who, pid: x.pid, go: Math.max(R.day + 4, start) }; }
  msg(R, x.kind === 'winter' ? (here ? 'The council decided: they stay here for the winter. Everyone brings in food and wood while there is still time.' : `The council decided: they spend the winter at ${placeWord(roundPlace(R, b, x))}.`) : `The council decided: they go back to ${roundTitle(R, b, x).replace('Go back to ', '')} when the time comes.`, 'good'); }
// the promised day has come: they are ready, and wait for the player's word
function planStep(R, b) {
  const L = b.plan; if (!L || b.trek) return; if (dist(R, L.i, b.camp) <= ROUND.near || R.day > L.go + SEASON_TICKS) { b.plan = null; return; }
  if (!L.ready && R.day >= L.go) { L.ready = 1; msg(R, `The band is ready to go back to ${planWord(R, b, L)}, to the ${dirName(R, b.camp, L.i)}. They wait for your word.`, 'info'); } }
function planWord(R, b, L) { return L.kind === 'field' ? PLACE_WORD.field : placeWord(roundPlace(R, b, L)); }
// what they can say about a place before the player decides: food now and next season, water, wood, a roof, things left there
function placeFacts(R, b, i) { const q = seasonOf(R), w = waterNear(R, i, 6), c = (b.caches || []).filter(c => dist(R, c.i, i) <= LOAD.near), L = i === b.camp ? 0 : (routeTiles(R, b.camp, i) || []).length;
  return { food: campDays(R, b, i, q), next: campDays(R, b, i, (q + 1) % 4), water: w < 0 ? 99 : dist(R, w, i), wood: woodNear(R, i, b.seen), cave: !!(R.cave && R.cave[i]), roof: (b.shelters || []).filter(s => shNear(R, s, i)).length, left: c, walk: L ? L / Math.max(1, Math.min(1.5, L / 16)) : 0, place: placeNear(b, i, R) }; }

// ---------------------------------------------------------------- a winter in one place
function winterHere(R, b) { return !!b.winter && dist(R, b.winter.i, b.camp) <= ROUND.near; }
function winterEnd(b) { if (!b.winter) return; b.wish.stick = b.winter.wood; b.winter = null; }
function winterStep(R, b) {
  const W = b.winter; if (!W) return; const q = seasonOf(R);
  if (q === 3 && winterHere(R, b) && !W.in) W.in = R.day;
  if (q === 3 && W.in && !winterHere(R, b)) { msg(R, 'They gave up the winter camp before spring.', 'warn'); winterEnd(b); return; }
  if (q === 0 || q === 1) { const full = W.in && W.in % SEASON_TICKS < TICKS_PER_DAY * 1.5 && winterHere(R, b), lost = Math.max(0, W.pop + (b.births - (W.births || b.births)) - b.people.length); winterEnd(b);
    if (full) { b.winters = (b.winters || 0) + 1; for (const p of b.people) if (typeof moodFx === 'function') moodFx(R, p, .25, TICKS_PER_DAY * 4, 'came through the winter in one place'); msg(R, lost ? 'Spring. The band spent the whole winter in one camp, but not everyone lived to see the end of it.' : 'Spring! The band spent the whole winter in one camp, on what they had put by, and everyone is still here.', lost ? 'info' : 'good'); } } }

// ---------------------------------------------------------------- keeping food: each way is somebody's idea, and the council's choice
const KEEP_WAYS = {
  dry: { name: 'Dry the food in sun and wind', go: 'Dry food', what: 'food:berries', fan: "Sweet, and light to carry too.",
    pitch: 'I forgot some berries on a warm stone. They shrivelled up, but they did not rot. Look, they are still sweet.', doubt: ['One shower, and it is all mush.', 'It looks like something a bird left behind.'],
    fx: 'In dry warm weather food keeps about twice as long.', took: n => `The council took up ${n}'s idea: from now on, food is dried in the sun and the wind.` },
  smoke: { name: 'Hang the food in the smoke', go: 'Smoke food', what: 'food:meat', fan: "My grandmother's teeth would have cursed it. But we would have eaten.",
    pitch: 'This piece hung above the fire for days, forgotten. Smell it. It is dark and hard, but it is still good.', doubt: ['It tastes of ash.', 'Who will watch it, day and night?'],
    fx: 'As long as a fire burns, food keeps about five times as long.', took: n => `The council took up ${n}'s idea: from now on, food hangs in the smoke above the fire.` },
  pit: { name: 'Bury the food in a pit', go: 'Dig food pits', what: 'food:roots', fan: "The squirrels are fatter than we are. Let us learn from them.",
    pitch: 'The squirrels do it. A hole in cool dry ground, nuts and roots in it, earth and stones on top. No beast smells it, and it waits for us until we come back.', doubt: ['And if we forget where it is?', 'What lies in the ground belongs to the worms.'],
    fx: 'At every camp with food to spare they dig a pit: food keeps longer in it. What they cannot carry stays buried there, safe from most animals, until they return.', took: n => `The council took up ${n}'s idea: from now on, they bury what they want to keep.` },
  sow: { name: 'Put plants in the ground ourselves', go: 'Plant what we eat', what: 'food:nuts', fan: 'Then the food would be waiting where we want it.',
    pitch: 'Where we dropped roots at the old camp, new leaves came up. The plants go where we go. What if we set them in the ground ourselves, at the camps we come back to?', doubt: ['Put food in the ground, when we could eat it?', 'We will be far away when it bears.'],
    fx: 'You can plant roots, berry bushes and nut trees near camp (press and hold on the ground, or right-click). They take a year to bear, so it pays only where you return.', took: n => `The council took up ${n}'s idea: from now on, they plant some of what they eat near their camps.` },
  paint: { name: 'Leave our hands on the rock', go: 'Paint', what: 'f:ochre', fan: 'The children will find our hands there, and their children too.',
    pitch: 'The red earth does not wash off. If I put my hand on the rock and blow it around, my hand stays there when I am gone.', doubt: ['It fills no belly.', 'And who is looking back at us from the wall?'],
    fx: 'They paint the caves they live in and bury their dead with red earth. Such places draw them back.', took: n => `The council took up ${n}'s idea: from now on, they leave their mark on the rock and bury their dead with red earth.` },
};
const keepKnows = (b, k) => k === 'paint' ? !!(b.know.misc && b.know.misc.paint) : !!b.know.food[k];
function keepReady(R, b, k) { const days = b.foodC / Math.max(1e-9, b.people.length * FOOD_PER_DAY * TICKS_PER_DAY), f = x => b.food[x] || 0;
  if (k === 'dry') return R.T > 12 && R.rainToday < 2 && f('berries') + f('greens') + f('meat') + f('fish') > 0; if (k === 'smoke') return b.fire.lit && (f('meat') + f('fish') > 0 || b.stats.hunted + b.stats.fished > 0);
  if (k === 'sow') return knowsUse(b, 'dig') && (b.places || []).length >= 2 && R.day > 200 && seasonOf(R) !== 3 && f('roots') + f('nuts') + f('berries') + f('grain') + f('beans') + f('squash') > 0;
  if (k === 'pit') return knowsUse(b, 'dig') && f('roots') + f('nuts') + f('grain') + f('beans') + f('squash') > 0 && (days > .6 || (b.leftShare || 0) > .05); return !!(b.finds.ochre && b.finds.ochre.n >= 1); }
function keepIdeaStep(R, b) {
  if (R.day % TICKS_PER_DAY !== 9 || b.trek) return; const L = b.keepIdeas || (b.keepIdeas = []); if (L.some(x => !x.aside && !keepKnows(b, x.w))) return;
  const asked = (b.questions || []).some(q => q.need === 'spoil' && !q.answered && q.promised != null), rot = (b.spoiled || 0) > b.people.length * FOOD_PER_DAY * .05;
  for (const w of ['smoke', 'pit', 'dry', 'paint', 'sow']) { if (keepKnows(b, w) || L.some(x => x.w === w && R.day - x.aside < 360) || (w !== 'paint' && w !== 'sow' && !rot && !asked) || !keepReady(R, b, w)) continue;
    if (hash2(R.day, 821 + w.length, R.seed) > (asked ? .4 : .14)) continue; const p = suffererOfHash(R, b, w === 'paint' ? 'spirit' : 'gather'); if (!p) return;
    b.keepIdeas = L.filter(x => x.w !== w); b.keepIdeas.push({ w, who: nameOf(R, p), pid: p.id, day: R.day }); msg(R, `${nameOf(R, p)} has an idea: "${KEEP_WAYS[w].name}". Talk it over at the council.`, 'good'); return; } }
function suffererOfHash(R, b, d) { return b.people.filter(p => p.age >= 12).sort((x, y) => (((y.xp || {})[d] || 0) / 60 + hash2(y.id, R.day, 9)) - (((x.xp || {})[d] || 0) / 60 + hash2(x.id, R.day, 9)))[0] || null; }
function cDecideKeep(R, b, T, v) {
  const A = cAgree(R, b, T), W = KEEP_WAYS[T.x.w], w = T.x.w; if (v === 'yes' && A.yes * 2 < A.n) return { why: `Only ${A.yes} of ${A.n} agree. Most of the circle must agree.` };
  if (v === 'yes') keepLearn(R, b, w, T.x, A.st); else { T.x.aside = R.day; msg(R, `The council set aside ${T.x.who}'s idea.`, 'info'); }
  cEnd(R, b, T, v); return { ok: true }; }
function keepLearn(R, b, w, x, st) {
  if (w === 'paint') { (b.know.misc = b.know.misc || {}).paint = 1; if (b.finds.ochre) b.finds.ochre.known = true; } else b.know.food[w] = 1; b.know.who[w] = x.who; b.know.from[w] = inspiredBy(b, w, b.caps || {}); b.skillMax = b.skillMax || {}; b.skillMax[w] = 1;
  for (const p of b.people) if (p.id === x.pid) { giveSkill(p, w, 1); if (typeof xp === 'function') xp(p, w === 'paint' ? 'spirit' : 'nature', 8); } else if (p.age >= 12 && st && st[p.id] === 'yes') giveSkill(p, w, .2);
  const text = KEEP_WAYS[w].took(x.who); msg(R, text, 'good'); (b.wiseLog = b.wiseLog || []).unshift({ who: x.who, text, day: R.day }); }
// the pit itself: dug by whoever has a free hand once there is food to put in it; it stays there, and serves again when they return
function pitAt(b, i) { return (b.pitsFood || []).find(p => p.i === i && p.done) || null; }
function pitDigStep(R, b) {
  if (b.trek || !b.know.food.pit || pitAt(b, b.camp) || (b.daysHere || 0) < 9) return; const days = b.foodC / Math.max(1e-9, b.people.length * FOOD_PER_DAY * TICKS_PER_DAY); if (days < ROUND.pitDays && !winterHere(R, b)) return;
  let p = (b.pitsFood = b.pitsFood || []).find(p => p.i === b.camp); if (!p) { b.pitsFood.push(p = { i: b.camp, day: R.day, w: 0 }); if (b.pitsFood.length > 16) b.pitsFood.shift(); } p.w += .08 * (1 + ((b.caps || {}).dig || 0) / 60); if (p.w < 1) return;
  p.done = 1; p.day = R.day; if (!b.known.pitDug) { b.known.pitDug = 1; msg(R, 'They dug a pit, lined it with stones and dry grass, and laid roots and nuts in it. Under the earth food stays cool and keeps longer.', 'good'); } }

// ---- the first planting: a root, a cutting or a few nuts set in the ground near camp. The place it was taken from is poorer for it
const PLANT_KINDS = { wheat: { go: 'Plant wheat and barley here' }, lentil: { go: 'Plant lentils here' }, rice: { go: 'Plant rice here' }, millet: { go: 'Plant millet here' }, soybean: { go: 'Plant soybeans here' }, maize: { go: 'Plant teosinte here' }, squash: { go: 'Plant squash here' }, beans: { go: 'Plant beans here' }, potato: { go: 'Plant potatoes here' }, quinoa: { go: 'Plant quinoa here' }, taro: { go: 'Plant taro here' }, banana: { go: 'Plant bananas here' }, sunflower: { go: 'Plant sunflowers here' }, sorghum: { go: 'Plant sorghum here' }, cowpea: { go: 'Plant cowpeas here' },
  tubers: { go: 'Plant roots here' }, blueberry: { go: 'Plant berry bushes here' }, hazel: { go: 'Plant nut trees here' } };
// they take from the plants they set themselves before, if those have borne: that is how a wild plant slowly becomes a crop
function plantFrom(R, b, k) { let best = null, bd = 9; for (const s of R.srcs || []) if (s.k === k && !(s.planted && R.day - s.planted < 300) && R.picked[s.idx] < .75 && seenBy(R, s.idx)) { const d = dist(R, s.idx, b.camp) - (s.planted ? 20 + (s.gen || 0) * 9 : 0); if (dist(R, s.idx, b.camp) < 9 && d < bd) { bd = d; best = s; } } return best; }
function plantKinds(R, b) { return b.know.food.sow && !b.trek ? Object.keys(PLANT_KINDS).filter(k => plantFrom(R, b, k)) : []; }
const wetGround = (R, i) => !!(R.marsh && R.marsh[i]) || nbrs8(R, i).some(j => R.type[j] === 2);
function plantWhy(R, b, i, k) { return dist(R, i, b.camp) > 6 ? 'too far from camp' : i === b.camp || R.field[i] || srcOf(R, i) || (R.marsh && R.marsh[i] && !(k && SRC_KINDS[k].wet)) || (R.cave && R.cave[i]) ? 'there is no room here' : seasonOf(R) === 3 ? 'the ground is too cold' : k && SRC_KINDS[k].wet && !wetGround(R, i) ? 'it needs wet ground, beside water' : b.plantDay === Math.floor(R.day / TICKS_PER_DAY) ? 'they already planted today' : ''; }
function transplant(R, b, i, k) {
  const s = plantFrom(R, b, k), why = !s ? 'none grows near camp' : R.type[i] !== 0 ? 'there is no room here' : plantWhy(R, b, i, k); if (why) return `They cannot plant here: ${why}.`;
  R.picked[s.idx] = Math.min(.95, R.picked[s.idx] + .2); R.srcAt[i] = R.srcs.length; const gen = s.planted ? (s.gen || 0) + 1 : 0; R.srcs.push({ k, idx: i, n: 0, planted: R.day, gen }); R.picked[i] = .95; R._foodAround = null; b.plantDay = Math.floor(R.day / TICKS_PER_DAY); b.planted = (b.planted || 0) + 1; workXp(R, b, 'gather', 1, 3); if (SRC_KINDS[k].hearth) b.hearthPlanted = b.hearthPlanted || k;
  if (gen > ((b.tame = b.tame || {})[k] || 0)) { b.tame[k] = gen; if (gen === 1 || gen === 3) msg(R, gen === 1 ? `They set aside the best of what they had planted, and planted that. ${SRC_KINDS[k].name}: a little fatter than the wild ones.` : `${SRC_KINDS[k].name}: the plants they keep choosing no longer look like the wild ones. They bear much more, and they need people.`, 'good'); }
  const P = placeHere(R, b); P.sown = (P.sown || 0) + 1; if (b.planted === 1) msg(R, 'For the first time they put food into the ground instead of taking it out. In a year they will know if it was wise.', 'good'); return ''; }

// when the last one who knew it dies, a way of keeping food is gone, until somebody has the idea again
function keepLost(b) { if (b.skillMax) for (const w in KEEP_WAYS) if (keepKnows(b, w) && !((b.skillMax[w] || 0) >= SKILL_MIN)) { if (w === 'paint') delete b.know.misc.paint; else delete b.know.food[w]; } }

// one call from the band's day, after the food of the day is in
function seasonStep(R, b) { if (R.day % TICKS_PER_DAY === 3) keepLost(b); cropStep(R); placeStep(R, b); keepIdeaStep(R, b); signStep(R, b); idStep(R, b); tasteStep(R, b); pitDigStep(R, b); winterStep(R, b); roundTopicStep(R, b); planStep(R, b); }
if (typeof module !== 'undefined') module.exports = { seasonStep, placeNear, cDecideRound, cDecideKeep };
