// ---------------------------------------------------------------- living with animals
// It starts with one small orphan that somebody brings home. Hand-raised, it grows up among people. If two of a kind
// live at camp, they have young, and the young take after their parents: gentle with gentle gives gentler still. After
// enough generations the animal no longer looks like its wild ancestors. Which animals can be met depends on the valley
// (data/animals.json). The bodies count with the band's matter (b.C): they came from a wild herd, and go back to the
// soil, the pot or the wild. Randomness here uses hash2, never R.rnd, so the world's dice stay the same.
const HERD = { first: 5, gap: 4, max: 24, wait: 2, near: 32 }; // days before the first orphan, days between two, animals in all, days before the finder decides alone, tiles
const H_TRAITS = ['gentle', 'strong', 'quick', 'giving'];
const H_NAMES = ['Ember', 'Soot', 'Burr', 'Moss', 'Speckle', 'Thorn', 'Cloud', 'Dusk', 'Rowan', 'Hazel', 'Storm', 'Fern', 'Snow', 'Acorn', 'Shadow', 'Bramble', 'Dawn', 'Rust', 'Thistle', 'Mist', 'Bilberry', 'Birch', 'Frost', 'Honey', 'Otter', 'Smoke', 'Swallow', 'Clover', 'Tuft', 'Sorrel', 'Crow', 'Pine', 'Whistle', 'Willow', 'Beetle', 'Marten'];
const HERD_WAYS = {
  choose: { name: 'Choose which animals have young', go: 'Do it this way', ic: 'hchoose',
    pitch: 'The pup of the calm one is calm too. I have watched. If we choose who has young with whom, we get the animals we want.',
    doubt: ['Animals choose for themselves. They always did.', 'And who remembers which one was whose mother?'], fan: 'The calm ones do not bite the children. Keep the calm ones.',
    fx: 'The Animals screen now lets you say what the band breeds for, and choose the father yourself.' },
  hunt: { name: 'Take the dogs on the hunt', go: 'Do it this way', ic: 'hhunt',
    pitch: 'It smells the deer long before I see it, and holds it until we come. Let it walk with us.',
    doubt: ['It will bark and scare everything away.', 'It will eat the kill before we get there.'], fan: 'Four legs run faster than two.',
    fx: 'Hunters bring down game more often. A good nose and quick legs help most.' },
  milk: { name: 'Drink the milk of the animals', go: 'Do it this way', ic: 'hmilk',
    pitch: 'The young one had enough and there was milk left. I drank it. I am still here. We can take a little every morning.',
    doubt: ['Milk is for the young of the animal, not for us.', 'My belly turns when I think of it.'], fan: 'The children could drink it when there is nothing else.',
    fx: 'Mothers with young give the band some milk each day. It sours fast.' },
  pull: { name: 'Let the animals carry', go: 'Carry this way', ic: 'hpull',
    pitch: 'It is stronger than I am and walks beside us anyway. I tied the load on its back and it did not mind.',
    doubt: ['It will throw everything off at the first river.', 'And if it runs away with our food?'], fan: 'Think of what we could bring along then.',
    fx: 'On a move, tame grown animals take part of the load: a dog drags a small frame, bigger animals carry on their backs.' },
};
const aniDef = a => ANIMALS[a.k];
const herdKnows = (b, w) => !!(b.herdWays && b.herdWays[w]);
const aniAge = (R, a) => R.day - a.born;
const aniGrown = (R, a) => aniAge(R, a) >= aniDef(a).grow;
const aniFull = a => aniDef(a).C * (.85 + .3 * a.t.strong);
const aniTame = a => !aniDef(a).noBreed && ((a.gen >= 3 && a.t.gentle >= .55) || (a.gen >= 2 && a.t.gentle >= .75)); // no longer looks like its wild ancestors
const aniOne = (R, a) => aniGrown(R, a) ? (aniTame(a) ? aniDef(a).tame : aniDef(a).wild) : aniTame(a) ? 'a young animal' : aniDef(a).young;
const aniById = (b, id) => (b.animals || []).find(a => a.id === id) || null;
const isDog = a => a.k === 'wolf';
const herdDogs = (R, b) => (b.animals || []).filter(a => isDog(a) && aniGrown(R, a) && a.trust >= .45);
function wildOne(k) { return k === 'deer' ? 'a deer' : k === 'boar' ? 'a wild boar' : k === 'mammoth' ? 'a mammoth' : ANIMALS[k] ? ANIMALS[k].wild : 'an animal'; } // for the hunters' tales
// ---------------------------------------------------------------- which wild animals live in this valley
function herdKindsFor(cl, cell) { // what a climate offers, wolves aside
  const h = typeof hearthOf === 'function' ? hearthOf(cl, cell) : null, out = [];
  for (const k in ANIMALS) { const A = ANIMALS[k]; if (k[0] === '_' || A.pred) continue; if ((h && A.hearths && A.hearths.includes(h)) || (A.clim && cl.baseT >= A.clim[0] && cl.baseT < A.clim[1] && cl.wet >= A.clim[2] && cl.wet <= A.clim[3])) out.push(k); }
  return out; }
function herdInit(R) {
  if (R.wildKinds) return; R.wildKinds = R.climate ? herdKindsFor(R.climate, R.cell) : []; R.flocks = [];
  const big = R.wildKinds.filter(k => !ANIMALS[k].small && !ANIMALS[k].herd), deer = (R.herds || []).filter(h => h.kind === 'deer');
  deer.slice(0, Math.max(0, deer.length - (big.length < 3 ? 1 : 0))).forEach((h, i) => { if (big.length) h.kind = big[i % big.length]; }); // the valley's herds are its own animals; one herd of deer stays where there is room
  for (const k of R.wildKinds) if (ANIMALS[k].small) for (let n = 0, t = 0; n < 7 && t < 900; t++) { const i = Math.floor(hash2(t, 821 + k.length, R.seed) * R.N); if (R.type[i] === 0 && !(R.marsh && R.marsh[i]) && !R.flocks.some(f => dist(R, f.idx, i) < 8)) { R.flocks.push({ kind: k, idx: i }); n++; } } // small animals: seen, not counted
}
// where the nearest wild one of a kind lives: {idx, h: herd, p: pack}, or null
function wildNear(R, k, from, max) {
  const A = ANIMALS[k]; let best = null, bd = max == null ? 1e9 : max; const see = (idx, o) => { const d = dist(R, idx, from); if (d <= bd) { bd = d; best = Object.assign({ idx, d }, o); } };
  if (A.pred) for (const p of R.preds || []) { if (p.kind === A.pred) see(p.idx, { p }); } else for (const h of R.herds || []) if (h.kind === (A.herd || k) && h.C > .03) see(h.idx, { h });
  for (const f of R.flocks || []) if (f.kind === k) see(f.idx, { f }); return best; }
// carbon for a body taken from the wild: from its herd, or from the ground it lived on
function wildTake(R, W, c) { if (W.h) { c = Math.min(c, W.h.C - .02); W.h.C -= c; return c; } const i = W.idx, t = Math.min(c, Math.max(0, R.litC[i])); R.litC[i] -= t; R.somC[i] -= c - t; return c; }
function aniGone(R, b, a, wild) { // it leaves the band: back to its herd, or its body to the ground
  b.animals = (b.animals || []).filter(x => x !== a); b.C -= a.C; const W = wild && wildNear(R, a.k, b.camp, 60); if (W && W.h) W.h.C += a.C; else R.litC[b.camp] += a.C; a.C = 0; a.gone = 1; }
// ---------------------------------------------------------------- a new animal
function aniName(R, b, id) { const used = new Set((b.animals || []).concat(b.stray ? b.stray.a : [], b.prowl && b.prowl.a ? b.prowl.a : []).map(a => a.name).concat(b.people.map(p => p.name))); for (let n = 0; n < H_NAMES.length; n++) { const x = H_NAMES[Math.floor(hash2(id, 830 + n, R.seed) * H_NAMES.length)]; if (!used.has(x)) return x; } return H_NAMES[id % H_NAMES.length]; }
function aniNew(R, b, k, o) { const id = b.aniId = (b.aniId || 0) + 1, h = n => hash2(id, 840 + n, R.seed);
  return Object.assign({ id, k, sex: h(1) < .5 ? 'f' : 'm', born: R.day, gen: 0, C: 0, t: { gentle: .12 + h(2) * .35, strong: .35 + h(3) * .4, quick: .35 + h(4) * .4, giving: .15 + h(5) * .3 }, trust: .3, thin: 0, name: aniName(R, b, id), look: h(6) }, o); }
// ---- the orphan somebody brings home
function strayStep(R, b) {
  const d = R.day / TICKS_PER_DAY; if (b.stray || b.trek || b.prowl || d < HERD.first || seasonOf(R) > 2 || R.day < (b.nextStray || 0) || (b.animals || []).length >= HERD.max || b.fed < .8) return;
  const who = b.people.filter(p => p.age >= 9 && p.health > .5 && (p.role === 'forage' || p.role === 'hunt' || p.role === 'gather' || p.age < 16)); if (!who.length || hash2(R.day, 851, R.seed) > .3) return;
  const L = []; for (const k of ['wolf'].concat(R.wildKinds)) { const W = wildNear(R, k, b.camp, HERD.near); if (!W) continue; const mine = (b.animals || []).filter(a => a.k === k), f = mine.filter(a => a.sex === 'f').length, m = mine.length - f; if (mine.length >= 4) continue;
    L.push({ k, W, sex: f && !m ? 'm' : m && !f ? 'f' : null, w: k === 'wolf' && !mine.length && !b.strays ? 50 : mine.length && (!f || !m) ? 12 : mine.length ? .5 : 1.5 }); }
  if (!L.length) return; let x = hash2(R.day, 852, R.seed) * L.reduce((a, q) => a + q.w, 0); const q = L.find(q => (x -= q.w) < 0) || L[0], A = ANIMALS[q.k];
  who.sort((x, y) => aniCarerScore(R, y) - aniCarerScore(R, x)); const p = who[Math.floor(hash2(R.day, 853, R.seed) * Math.min(4, who.length))];
  const a = aniNew(R, b, q.k, { born: R.day - Math.round(A.grow * .15) }); if (q.sex) a.sex = q.sex; a.C = wildTake(R, q.W, A.C * .22); if (!(a.C > 0)) return; b.C += a.C; a.carer = p.id; b.strays = (b.strays || 0) + 1;
  const S = b.stray = { a, pid: p.id, day: R.day, wild: q.W.idx }; const nm = nameOf(R, p); lifeLog(R, p, `Came home with ${A.young}.`);
  S.text = `${nm} came back with ${A.young}, all alone and hungry. “It followed me. It ate from my hand.” Everybody looks at it, and then at you.`;
  aniMoment(R, b, p, a, `${nm} brought home ${A.young}`, S.text, 1); msg(R, `${nm} brought home ${A.young}. What should the band do with it?`, 'good'); }
function aniCarerScore(R, p) { const t = p.traits || []; return (t.includes('curious') ? .3 : 0) + (t.includes('patient') ? .3 : 0) + (t.includes('playful') ? .2 : 0) + (p.age < 16 ? .25 : 0) + ((p.xp || {}).nature || 0) / 100 + hash2(p.id, 854, folkSeed(R)) * .3; }
function aniMoment(R, b, p, a, title, text, ask) { moment(R, b, p, 'animal', title, text); const m = b.moments[b.moments.length - 1]; m.ani = { id: a.id, k: a.k, sex: a.sex, t: a.t, gen: a.gen, look: a.look, born: a.born, name: a.name, day: R.day }; if (ask) m.ask = ask; } // ask: 1 what to do with the orphan, 2 the wolf at the edge of the light
// keep it, let it go, or eat it
function strayDecide(R, b, v) {
  const S = b.stray; if (!S) return ''; const a = S.a, p = b.people.find(q => q.id === S.pid), nm = p ? nameOf(R, p) : 'Someone', A = aniDef(a); b.stray = null; b.nextStray = R.day + Math.round(HERD.gap * TICKS_PER_DAY * (.7 + hash2(R.day, 855, R.seed) * .8)); let t;
  if (v === 'keep') { (b.animals = b.animals || []).push(a); a.came = R.day; a.raised = 1; if (p) { moodFx(R, p, .15, TICKS_PER_DAY * 6, 'a small animal to look after'); lifeLog(R, p, `Began to raise ${a.name}, ${A.young}.`); } t = `${nm} will look after ${A.young} and calls it ${a.name}.`; }
  else if (v === 'eat') { a.came = R.day; b.animals = (b.animals || []).concat(a); aniMeat(R, b, a); if (p) moodFx(R, p, -.15, TICKS_PER_DAY * 4, 'the little animal they brought home'); t = `The band ate ${A.young}. ${nm} did not touch the meat.`; }
  else { b.animals = (b.animals || []).concat(a); aniGone(R, b, a, true); if (p) moodFx(R, p, -.04, TICKS_PER_DAY * 2, 'the little animal they brought home'); t = `${nm} took ${A.young} back to where it came from.`; }
  msg(R, t, 'info'); return t; }
// slaughtered: hide, bone, meat; the rest stays on the ground
function aniMeat(R, b, a) { const A = aniDef(a); let c = a.C, big = Math.min(1, a.C / A.C); b.animals = b.animals.filter(x => x !== a); a.gone = 1; b.C -= a.C; a.C = 0;
  for (const [k, n] of [['hide', Math.round((A.hide || 0) * big)], ['bone', Math.round((A.bone || 0) * big)], ['sinew', big > .7 && A.hide ? 2 : 0]]) for (let i = 0; i < n; i++) if (c > RAW[k].C * 1.5) { addItem(b, k, 1); c -= RAW[k].C; noticeSample(R, b, k, null); }
  addFood(b, 'meat', c * .85); b.lastKill = { day: R.day, meat: c * .85 }; R.litC[b.camp] += c * .15; }
function aniEat(R, b, a) { const p = b.people.find(q => q.id === a.carer), t = `The band slaughtered ${a.name}: meat for the pot, and nothing thrown away.`; if (p && a.trust > .5) moodFx(R, p, isDog(a) ? -.3 : -.08, TICKS_PER_DAY * 5, `the death of ${a.name}`); aniMeat(R, b, a); msg(R, t, 'info'); return t; }
function aniFree(R, b, a) { const t = `${a.name} was let go and walked off without looking back.`; aniGone(R, b, a, true); msg(R, t, 'info'); return t; }
// ---------------------------------------------------------------- the wolf that comes for scraps
// A lit camp with bones round it draws wolves. Most run from people; now and then one is calmer than the rest. Fed evening
// after evening it lies closer to the fire, until it stays.
function prowlStep(R, b) {
  const P = b.prowl;
  if (!P) { if (b.stray || b.trek || !b.fire.lit || R.day < 10 * TICKS_PER_DAY || R.day < (b.nextProwl || 0) || (b.animals || []).filter(isDog).length > 3 || b.fed < .9) return; const W = wildNear(R, 'wolf', b.camp, 14); if (!W || W.p && (W.p.fear > .75 || W.p.meet) || hash2(R.day, 861, R.seed) > .07 + .5 * (W.p && W.p.trust || 0)) return; // the calmer the pack has become with people, the sooner one of them comes
    const p = b.people.filter(p => p.age >= 9).sort((x, y) => aniCarerScore(R, y) - aniCarerScore(R, x))[0]; if (!p) return; const nm = nameOf(R, p), a = aniNew(R, b, 'wolf', { born: R.day - 400 }); a.t.gentle = .42 + hash2(R.day, 862, R.seed) * .2; a.trust = .2;
    const mine = (b.animals || []).filter(isDog); if (mine.length && !mine.some(x => x.sex !== mine[0].sex)) a.sex = mine[0].sex === 'f' ? 'm' : 'f';
    b.prowl = { a, pid: p.id, day: R.day, near: 0, feed: null }; const text = `At the edge of the firelight a wolf waits. The others ran, this one did not. ${nm} holds a bone out. “It is not angry. It is only hungry.”`;
    aniMoment(R, b, p, a, 'A wolf comes for scraps', text, 2); msg(R, 'A calm wolf waits for scraps at the edge of the firelight.', 'info'); return; }
  if (P.feed === false) { b.prowl = null; b.nextProwl = R.day + 25 * TICKS_PER_DAY; { const W = wildNear(R, 'wolf', b.camp, 14); if (W && W.p && W.p.n) wolfFeel(W.p, .2, -.25); } msg(R, 'They threw stones at the wolf. It will not come back soon.', 'info'); return; }
  if (P.feed == null && R.day - P.day < HERD.wait * TICKS_PER_DAY) return;
  if (b.trek || b.fed < .7 || !b.fire.lit) { P.near -= .1; if (P.near < -.35) { b.prowl = null; b.nextProwl = R.day + 15 * TICKS_PER_DAY; msg(R, 'The wolf at the edge of the light found nothing, and went its way.', 'info'); } return; }
  const c = takeFood(b, .0009, true); R.co2[airOf(R, b.camp)] += c; const was = P.near; { const W = wildNear(R, 'wolf', b.camp, 14); if (W && W.p && W.p.n) wolfFeel(W.p, -.02, .03); } P.near += .11 + hash2(R.day, 863, R.seed) * .1;
  if (was < .5 && P.near >= .5) msg(R, 'The wolf now lies down just outside the light, and sleeps while people talk.', 'info');
  if (P.near < 1) return; const W = wildNear(R, 'wolf', b.camp, 60) || { idx: b.camp }, a = P.a, p = b.people.find(q => q.id === P.pid) || someone(b); a.C = wildTake(R, W, aniFull(a) * .9); b.C += a.C; a.trust = .55; a.carer = p ? p.id : null; a.came = R.day; (b.animals = b.animals || []).push(a);
  b.prowl = null; b.nextProwl = R.day + 40 * TICKS_PER_DAY; if (p) { aniMoment(R, b, p, a, 'The wolf stays', `This morning the wolf was still there, asleep by the ashes. ${nameOf(R, p)} calls it ${a.name}.`); lifeLog(R, p, `Fed a wolf until it stayed: ${a.name}.`); } msg(R, `The wolf stays with the band. They call it ${a.name}.`, 'good'); }
const someone = b => b.people.find(p => p.age >= 12) || b.people[0] || null;
// ---------------------------------------------------------------- every tick: eating, growing, giving milk
function grazeAt(R, b, want, salt) { let got = 0; const S = R.S, x0 = b.camp % S, y0 = (b.camp / S) | 0; // grass within a short walk of camp; the dung gives the nitrogen back
  for (let n = 0; n < 7 && got < want; n++) { const x = x0 + Math.floor(hash2(R.day, salt * 9 + n, 871) * 9) - 4, y = y0 + Math.floor(hash2(R.day, salt * 9 + n, 872) * 9) - 4; if (x < 0 || y < 0 || x >= S || y >= S) continue; const i = y * S + x; if (R.type[i] !== 0 || R.field[i]) continue;
    const e = Math.min(R.herbC[i] * .06, want - got); if (!(e > 0)) continue; const dN = R.herbN[i] * e / R.herbC[i]; R.herbC[i] -= e; R.herbN[i] -= dN; R.minN[i] += dN; got += e; } return got; }
function herdFeed(R, b) {
  const air = airOf(R, b.camp);
  for (const a of b.animals.slice()) { const A = aniDef(a), full = aniFull(a), want = A.C * (isDog(a) ? .014 : .016) * (.35 + .65 * Math.min(1, a.C / full)) * (b.fed < .8 && isDog(a) ? .5 : 1); let got = isDog(a) ? takeFood(b, Math.min(want, b.foodC * .25), true) : b.trek ? trekGraze(R, b, want) : grazeAt(R, b, want, a.id);
    if (a.care && !isDog(a)) got += takeFood(b, want * .12, true); // a good share: greens and roots from the band's own baskets
    let grow = Math.max(0, Math.min(got * .35, full - a.C)); const milk = a.milk > R.day && herdKnows(b, 'milk') && a.trust > .45 && !b.trek ? Math.min(got - grow, A.C * .0042 * (.35 + a.t.giving * 1.2)) : 0;
    a.C += grow; b.C += grow; if (milk > 0) { addFood(b, 'milk', milk); if (!b.know.milked) b.know.milked = 1; } R.co2[air] += got - grow - Math.max(0, milk);
    a.thin = clamp(a.thin + (got < want * .6 ? .008 : -.015), 0, 1); if (a.thin > .3) { const l = a.C * .0008; a.C -= l; b.C -= l; R.co2[air] += l; } } }
function trekGraze(R, b, want) { const i = typeof trekTile === 'function' ? trekTile(R, b) : b.camp; if (!(i >= 0) || R.type[i] !== 0 || !(R.herbC[i] > 0)) return 0; const e = Math.min(R.herbC[i] * .05, want), dN = R.herbN[i] * e / R.herbC[i]; R.herbC[i] -= e; R.herbN[i] -= dN; R.minN[i] += dN; return e; }
// ---------------------------------------------------------------- once a day: trust, mating, births, leaving, dying
function herdDay(R, b) {
  for (const a of b.animals.slice()) { const A = aniDef(a), grown = aniGrown(R, a), h = n => hash2(R.day + n * 7, a.id, 881 + R.seed); let p = b.people.find(q => q.id === a.carer);
    if (!p) { p = b.people.filter(q => q.age >= 9).sort((x, y) => aniCarerScore(R, y) - aniCarerScore(R, x))[0]; a.carer = p ? p.id : null; if (p && a.came !== R.day) msg(R, `${nameOf(R, p)} now looks after ${a.name}.`, 'info'); }
    const cap = Math.min(1, .42 + .6 * a.t.gentle + (a.care ? .12 : 0) + (a.gen ? .15 : a.raised ? .1 : 0)), pat = p && (p.traits || []).includes('patient') ? 1.3 : 1;
    if (a.trust < cap) a.trust = Math.min(cap, a.trust + (grown ? .02 : .05) * pat * (a.care ? 1.5 : 1) * (a.tied ? .5 : 1)); else a.trust -= .01; if (a.thin > .5) a.trust -= .04; a.trust = clamp(a.trust, 0, 1);
    if (p && typeof xp === 'function') { xp(p, 'nature', .25); if (a.trust > .6 && h(1) < .1) moodFx(R, p, .05, TICKS_PER_DAY * 2, `time with ${a.name}`); }
    if (a.wasYoung !== 0 && grown) { a.wasYoung = 0; if (A.noBreed) { msg(R, `${a.name} has grown up: taller than a child, with claws like knives. ${ANIMALS[a.k].wildPl} never become tame.`, 'warn'); } else if (a.came != null || h(2) < .5) msg(R, `${a.name} is fully grown now.`, 'info'); }
    if (a.tied && !hasCord(b)) a.tied = 0;
    if (a.thin >= 1) { aniDie(R, b, a, 'hunger'); continue; } if (aniAge(R, a) > A.old * 360 && h(3) < .06) { aniDie(R, b, a, 'old age'); continue; }
    if (grown && !a.tied && a.trust < (A.noBreed ? .95 : .5) && h(4) < (A.noBreed ? .1 : .05 + (.5 - a.trust) * .25)) { const t = a.gen ? `${a.name} went back to the wild.` : `${a.name} went back to the wild. It never quite trusted people.`; aniGone(R, b, a, true); msg(R, t, 'info'); if (p) moodFx(R, p, -.08, TICKS_PER_DAY * 3, `${a.name} is gone`); continue; }
    if (grown && !A.small && p && (isDog(a) || a.C > .02) && a.t.gentle < .25 && h(5) < .008 || A.noBreed && grown && p && h(5) < .05) { p.health = Math.max(.15, p.health - .15); msg(R, isDog(a) ? `${a.name} bit ${nameOf(R, p)}. It is still half wild.` : `${a.name} kicked ${nameOf(R, p)}. It is still half wild.`, 'warn'); }
    if (a.due && R.day >= a.due) aniBirth(R, b, a); else if (grown && a.sex === 'f' && !a.due && !A.noBreed) aniMate(R, b, a); }
  herdCull(R, b); }
function aniDie(R, b, a, why) { const p = b.people.find(q => q.id === a.carer), grief = a.trust > .6; R.litC[b.camp] += a.C; b.C -= a.C; a.C = 0; a.gone = 1; b.animals = b.animals.filter(x => x !== a); msg(R, why === 'hunger' ? `${a.name} died of hunger. ${isDog(a) ? 'There were no scraps left.' : 'The grass round camp is eaten bare: move to fresh ground.'}` : `${a.name} died of old age.`, 'bad');
  if (p && grief) { moodFx(R, p, isDog(a) ? -.35 : -.12, TICKS_PER_DAY * 8, `the death of ${a.name}`); lifeLog(R, p, `Lost ${a.name}.`); if (isDog(a)) aniMoment(R, b, p, a, `${a.name} is dead`, `${nameOf(R, p)} dug a small grave and laid a bone beside ${a.name}. Nobody laughed.`); } }
const herdPlan = (b, k) => { const P = b.herdPlan || (b.herdPlan = {}); return P[k] || (P[k] = { goal: 'gentle', keep: ANIMALS[k].small ? 8 : k === 'wolf' ? 5 : 6 }); };
const aniScore = (a, goal) => a.t[goal] + a.t.gentle * .15 + a.gen * .04;
const aniKin = (x, y) => x.mom === y.id || x.dad === y.id || y.mom === x.id || y.dad === x.id || (x.mom != null && x.mom === y.mom) || (x.dad != null && x.dad === y.dad);
const aniFathers = (R, b, f) => (b.animals || []).filter(m => m.k === f.k && m.sex === 'm' && aniGrown(R, m) && m.trust > .35);
function aniMate(R, b, f) {
  const A = aniDef(f), s = seasonOf(R), n = b.animals.filter(a => a.k === f.k).length, P = herdPlan(b, f.k), h = q => hash2(R.day, f.id, 891 + q); if (f.trust < .35 || f.thin > .5 || f.noYoung || b.animals.length >= HERD.max || n >= P.keep + 3) return;
  if (A.yearly ? s !== 2 : s === 3 || R.day - (f.lastYoung == null ? -999 : f.lastYoung) < 110) return;
  const F = aniFathers(R, b, f), far = F.filter(m => !aniKin(m, f)); let m = f.mate != null ? F.find(x => x.id === f.mate) : null, wild = null;
  if (!m) { if (f.mate === -1 || !far.length) wild = !f.tied && wildNear(R, f.k, b.camp, 26); const G = far.length ? far : !wild || R.day - (f.lastYoung == null ? f.born : f.lastYoung) > 200 ? F : []; // brothers and sisters only when there is nobody else
    if (f.mate !== -1) m = G.length ? herdKnows(b, 'choose') ? G.sort((x, y) => aniScore(y, P.goal) - aniScore(x, P.goal))[0] : G[Math.floor(h(1) * G.length)] : null; }
  if (m ? h(2) > .4 : !wild || h(2) > .25) return; // it takes a few days
  const w = m ? null : { gentle: .1 + h(3) * .3, strong: .4 + h(4) * .4, quick: .4 + h(5) * .4, giving: .15 + h(6) * .3 };
  f.sire = m ? { id: m.id, name: m.name, t: Object.assign({}, m.t), gen: m.gen, kin: aniKin(m, f) } : { id: null, t: w, gen: 0 }; f.due = A.yearly ? (Math.floor(R.day / 360) + 1) * 360 + Math.round(h(7) * 40) : R.day + 45;
  if (!m) msg(R, `${f.name} was gone all night and came back at dawn. There will be young, from a wild father.`, 'info'); else if (n < 6) msg(R, `${f.name} is expecting young. The father is ${m.name}.`, 'info'); }
function aniBirth(R, b, f) {
  const A = aniDef(f), S = f.sire, [lo, hi] = A.litter, many = A.good === 'young' ? Math.round((f.t.giving - .4) * 2) : 0, h = q => hash2(R.day, f.id, 901 + q), n = clamp(lo + Math.floor(h(1) * (hi - lo + 1)) + many, 1, hi + 2); f.due = null; f.lastYoung = R.day; f.milk = R.day + 200; const kids = [];
  for (let i = 0; i < n && b.animals.length < HERD.max + 4; i++) { const c = Math.min(A.C * .1, f.C * .1); f.C -= c; const a = aniNew(R, b, f.k, { C: c, gen: Math.floor((f.gen + S.gen) / 2) + 1, mom: f.id, dad: S.id, momN: f.name, dadN: S.name || null, carer: f.carer, trust: .4 }); // the mother's body gives the young theirs
    H_TRAITS.forEach((t, q) => { a.t[t] = clamp((f.t[t] + S.t[t]) / 2 + (h(10 + i * 5 + q) + h(40 + i * 5 + q) - 1) * .24 + (t === 'gentle' ? .02 : 0) - (S.kin && t !== 'gentle' ? .06 : 0), .02, 1); }); b.animals.push(a); kids.push(a); }
  if (!kids.length) return; // the camp is full of animals: none lived
  b.aniBorn = (b.aniBorn || 0) + kids.length; const p = b.people.find(q => q.id === f.carer), tame = kids.find(aniTame), names = kids.map(a => a.name).join(', ');
  msg(R, kids.length === 1 ? `${f.name} had one young: ${names}.` : `${f.name} had ${kids.length} young: ${names}.`, 'good');
  if (!(b.herdFirst = b.herdFirst || {})[f.k]) { b.herdFirst[f.k] = R.day; if (p) aniMoment(R, b, p, kids[0], 'Born among people', `${f.name} had her young inside the camp, a few steps from the fire. ${nameOf(R, p)} was allowed to hold ${kids[0].name}. They have never known anything but people.`); }
  if (tame && !(b.herdTame = b.herdTame || {})[f.k]) { b.herdTame[f.k] = R.day; if (p) aniMoment(R, b, p, tame, 'No longer a wild animal', `The old ones look at ${tame.name} and shake their heads. Softer face, new colours, no fear of the fire. This is no longer ${A.wild}. This is ${A.tame}.`); msg(R, `After ${tame.gen} generations with people, this is no longer ${A.wild}. This is ${A.tame}.`, 'good'); } }
// before winter the band eats the animals it does not want to feed; in hunger it eats them sooner. Dogs and protected ones are left alone
function herdCull(R, b) {
  if (b.fed < .7 && R.day % 36 === 12) { const a = b.animals.filter(a => !isDog(a) && !a.keep && !aniDef(a).noBreed && !a.due).sort((x, y) => (aniGrown(R, y) - aniGrown(R, x)) || x.t.gentle - y.t.gentle)[0]; if (a) { msg(R, 'The band is hungry and looks at its animals.', 'warn'); aniEat(R, b, a); } return; }
  { const D = b.animals.filter(isDog), P = D.length && herdPlan(b, 'wolf'); if (P && D.length > P.keep && R.day % 36 === 8) { const x = D.filter(a => aniGrown(R, a) && !a.keep && !a.due).sort((x, y) => aniScore(x, P.goal) - aniScore(y, P.goal) + ((y.sex === 'm') - (x.sex === 'm')) * .1)[0]; if (x && D.some(a => a !== x && a.sex === x.sex)) { msg(R, `There are too many mouths at the fire. They chased ${x.name} away.`, 'info'); aniGone(R, b, x, true); } } }
  const fall = R.day % 360 >= 190 && R.day % 360 < 270, by = {}; for (const a of b.animals) (by[a.k] = by[a.k] || []).push(a);
  for (const k in by) { if (k === 'wolf' || (!fall && ANIMALS[k].yearly)) continue; const P = herdPlan(b, k), L = by[k].filter(a => aniGrown(R, a)); if (by[k].length <= P.keep + (fall ? 0 : 1)) continue; const males = L.filter(a => a.sex === 'm').length, x = L.filter(a => !a.keep && !a.due && (a.sex === 'f' || males > 1)).sort((x, y) => ((y.sex === 'm') - (x.sex === 'm')) * .3 + aniScore(x, P.goal) - aniScore(y, P.goal))[0]; if (x) aniEat(R, b, x); } }
// ---------------------------------------------------------------- what animals do for the band
function herdHunt(R, b) { if (!herdKnows(b, 'hunt')) return 1; return 1 + Math.min(.6, herdDogs(R, b).slice(0, 4).reduce((s, a) => s + .22 * a.trust * (.4 + a.t.giving * .8 + a.t.quick * .5), 0)); }
function herdGuard(R, b) { return 1 - Math.min(.6, herdDogs(R, b).reduce((s, a) => s + .22 * a.trust * (.5 + a.t.strong), 0)); } // how much of the danger is left
function aniLoad(R, a) { const A = aniDef(a); return aniGrown(R, a) && a.trust >= .5 && a.thin < .6 ? A.load * (.7 + .4 * a.t.strong + (A.good === 'load' ? .4 * a.t.giving : 0)) * (a.due && A.yearly ? .5 : 1) : 0; }
function herdCarriers(R, b) { if (!herdKnows(b, 'pull')) return []; return (b.animals || []).filter(a => aniLoad(R, a) > 0).map(a => ({ p: { id: -1000 - a.id, name: a.name, ani: a, age: 20, health: 1 }, s: .5, way: isDog(a) ? 'dogdrag' : 'pack', cap: aniLoad(R, a), kg: 0, it: {} })); }
// the band sets off: the half-wild ones do not all come along
function herdMove(R, b, far) { if (b.stray) strayDecide(R, b, 'keep'); if (!far) return; const lost = []; for (const a of (b.animals || []).slice()) if (aniGrown(R, a) && !a.tied && a.trust < .55 && hash2(R.day, a.id, 911) < .65 - a.trust) { lost.push(a.name); aniGone(R, b, a, true); } if (lost.length) msg(R, `Not all animals came along on the walk: ${lost.join(', ')} stayed behind.`, 'warn'); }
// ---------------------------------------------------------------- ideas for the council, and the daily round
function herdIdeaStep(R, b) {
  const L = b.herdIdeas || (b.herdIdeas = []), grown = b.animals.filter(a => aniGrown(R, a)), able = {
    choose: (b.aniBorn || 0) > 0 || grown.some(x => !aniDef(x).noBreed && x.sex === 'f' && grown.some(y => y.k === x.k && y.sex === 'm')),
    hunt: herdDogs(R, b).length > 0 && b.stats.hunted > 0, milk: grown.some(a => a.milk > R.day && aniDef(a).good === 'milk' && a.trust > .5),
    pull: hasCord(b) && knowsFlag(b, 'lash') && grown.some(a => aniLoad(R, a) > 0 && (!isDog(a) || carryKnows(b, 'travois') || Object.keys(b.designs).some(k => haulOf(b, k) > 0))) };
  for (const w in HERD_WAYS) { if (!able[w] || herdKnows(b, w) || L.some(x => x.w === w && (!x.aside || R.day - x.aside < WONDER_COOLDOWN / 2)) || hash2(R.day, 921 + w.length, R.seed) > .2) continue;
    const a = grown[0], p = b.people.find(q => q.age >= 12 && a && q.id === a.carer) || b.people.filter(q => q.age >= 12).sort((x, y) => aniCarerScore(R, y) - aniCarerScore(R, x))[0]; if (!p) return;
    b.herdIdeas = L.filter(x => x.w !== w); b.herdIdeas.push({ w, who: nameOf(R, p), pid: p.id, day: R.day }); msg(R, `${nameOf(R, p)} has an idea about the animals: "${HERD_WAYS[w].name}". Talk it over at the council.`, 'good'); return; } }
function cDecideHerd(R, b, T, v) {
  const A = cAgree(R, b, T), W = HERD_WAYS[T.x.w]; if (v === 'yes' && A.yes * 2 < A.n) return { why: `Only ${A.yes} of ${A.n} agree. Most of the circle must agree.` };
  if (v === 'yes') { (b.herdWays = b.herdWays || {})[T.x.w] = { who: T.x.who, day: R.day }; const text = `The council took up ${T.x.who}'s idea: ${W.name}. ${W.fx}`; msg(R, text, 'good'); (b.wiseLog = b.wiseLog || []).unshift({ who: T.x.who, text, day: R.day }); }
  else { T.x.aside = R.day; msg(R, `The council set aside ${T.x.who}'s idea about the animals.`, 'info'); }
  cEnd(R, b, T, v); return { ok: true }; }
function herdStep(R, b) {
  if (b.gone) return; herdInit(R); const t = R.day % TICKS_PER_DAY; b.animals = b.animals || [];
  if (t === 6) for (const f of R.flocks) { const n = nbrs8(R, f.idx).filter(j => R.type[j] === 0 && dist(R, j, b.camp) > 3); if (n.length) f.idx = n[Math.floor(hash2(R.day, f.idx, 931) * n.length)]; }
  if (b.stray && R.day - b.stray.day >= HERD.wait * TICKS_PER_DAY) strayDecide(R, b, b.fed > .85 ? 'keep' : 'free'); // nobody said anything: the finder does as they feel
  if (t === 12) strayStep(R, b); if (t === 14) prowlStep(R, b);
  if (!b.animals.length) return; herdFeed(R, b); if (t === 8) herdDay(R, b); if (t === 15) herdIdeaStep(R, b);
  const K = b.know.herd || (b.know.herd = {}); if (t === 9) { if (herdDogs(R, b).length) K.dog = 1; const by = {}; for (const a of b.animals) if (!isDog(a)) by[a.k] = (by[a.k] || 0) + 1; if (Object.values(by).some(n => n >= 3) && (b.aniBorn || 0) > 0) K.herd = 1; if (herdKnows(b, 'milk')) K.milk = 1; if (herdKnows(b, 'pull')) K.pull = 1; } }
// ---------------------------------------------------------------- how people talk about a trait: compared with the wild ones
const H_WORDS = { gentle: ['bites and bolts', 'wary', 'calm', 'gentle', 'gentle as a child'], strong: ['weak', 'slight', 'sturdy', 'strong', 'very strong'], quick: ['slow', 'unhurried', 'lively', 'quick', 'quick as the wind'], nose: ['poor nose', 'fair nose', 'good nose', 'keen nose', 'smells everything'], milk: ['hardly any milk', 'little milk', 'some milk', 'much milk', 'milk for all'], young: ['few young', 'some young', 'many young', 'very many young', 'young everywhere'], load: ['tires fast', 'tires', 'steady', 'enduring', 'never tires'] };
const H_TNAME = { gentle: 'Character', strong: 'Strength', quick: 'Speed', nose: 'Nose', milk: 'Milk', young: 'Young', load: 'Endurance' };
const aniTraitKey = (k, t) => t === 'giving' ? ANIMALS[k].good : t;
const aniWord = (a, t) => H_WORDS[aniTraitKey(a.k, t)][Math.min(4, Math.floor(a.t[t] * 5))];
if (typeof module !== 'undefined') module.exports = { herdStep, strayDecide, herdKindsFor, herdInit };
