// ---------------------------------------------------------------- villagers: every person is someone
// Each person has a sex, a family, two personality traits and six aptitudes they are born with.
// Aptitudes and traits change how fast they learn each discipline. The player can leave a person on
// autopilot (the band gives them the job they suit best), pin them to one job, or give a direct order.
const APT = ['str', 'hands', 'endu', 'eyes', 'mem', 'voice'];
const APT_NAME = { str: 'Strength', hands: 'Nimble hands', endu: 'Endurance', eyes: 'Keen eyes', mem: 'Memory', voice: 'Voice' };
const TRAITS = {
  curious:     { name: 'Curious', fx: 'Learns from nature faster, and notices unknown things when sent out' },
  patient:     { name: 'Patient', fx: 'Learns slow crafts and healing faster' },
  bold:        { name: 'Bold', fx: 'Learns hunting faster' },
  cautious:    { name: 'Cautious', fx: 'Learns gathering faster; walks slower when sent far' },
  sociable:    { name: 'Sociable', fx: 'Learns music and storytelling faster' },
  solitary:    { name: 'Solitary', fx: 'Learns fishing and nature watching faster' },
  storyteller: { name: 'Storyteller', fx: 'Learns storytelling much faster' },
  stubborn:    { name: 'Stubborn', fx: 'Hesitates before following an order' },
  playful:     { name: 'Playful', fx: 'Learns music faster' },
  thoughtful:  { name: 'Thoughtful', fx: 'Learns philosophy and spirituality faster' },
};
const TRAIT_XP = { curious: { nature: 1.3, thought: 1.1 }, patient: { craft: 1.2, heal: 1.25, weapons: 1.1 }, bold: { hunt: 1.25 }, cautious: { gather: 1.15 }, sociable: { music: 1.2, story: 1.2 }, solitary: { fish: 1.2, nature: 1.1 }, storyteller: { story: 1.5 }, playful: { music: 1.3 }, thoughtful: { thought: 1.3, spirit: 1.2 } };
// which aptitudes help each discipline
const DISC_APT = { craft: ['hands', 'mem'], weapons: ['hands', 'str'], build: ['str', 'hands'], hunt: ['str', 'eyes'], gather: ['eyes', 'endu'], fish: ['eyes', 'hands'], wood: ['str', 'endu'], music: ['voice'], story: ['voice', 'mem'], thought: ['mem'], nature: ['eyes', 'mem'], spirit: ['voice', 'mem'], heal: ['hands', 'mem'] };
// which discipline each daily job trains (used to choose who does what on autopilot)
const JOB_DISC = { forage: 'gather', hunt: 'hunt', fish: 'fish', gather: 'wood', craft: 'craft', fire: 'build' };
const ROLE_TRAINS = { forage: ['gather', 'nature'], gather: ['gather', 'wood'], hunt: ['hunt'], fish: ['fish'], craft: ['craft', 'weapons', 'build'], fire: ['build'] };
const JOB_NAME = { forage: 'Forager', hunt: 'Hunter', fish: 'Fisher', gather: 'Gatherer', craft: 'Maker', fire: 'Fire keeper' };
const JOB_ORDER = ['hunt', 'fish', 'forage', 'gather', 'craft', 'fire'];

function initVillager(R, b, p) {
  if (p.apt) return p;
  const h = k => hash2(p.id, 300 + k, folkSeed(R));
  p.sex = p.sex || (h(0) < .5 ? 'f' : 'm');
  p.apt = {}; for (let k = 0; k < APT.length; k++) p.apt[APT[k]] = 1 + Math.min(4, Math.floor((h(1 + k) + h(10 + k)) * 2.5));
  if (p.age < 12) p.apt.str = Math.max(1, p.apt.str - 1);
  const ks = Object.keys(TRAITS), a = Math.floor(h(20) * ks.length); let c = Math.floor(h(21) * (ks.length - 1)); if (c >= a) c++;
  p.traits = [ks[a], ks[c]];
  p.mode = p.mode || 'auto';
  p.life = p.life || [];
  nameOf(R, p);
  return p;
}
function aptScore(p, d) { const A = DISC_APT[d] || []; if (!A.length || !p.apt) return 3; return A.reduce((s, k) => s + p.apt[k], 0) / A.length; }
// how fast this person learns discipline d: aptitudes and traits
function xpMult(p, d) {
  if (!p.apt) return 1; let m = .4 + .2 * aptScore(p, d); // 1 star .6, 3 stars 1.0, 5 stars 1.4
  for (const t of p.traits || []) m *= (TRAIT_XP[t] || {})[d] || 1;
  if (p.mode === 'pin') m *= 1.5; // work the player chose for them, day after day, teaches more than odd jobs
  return m * (.75 + .4 * (p.mood == null ? .7 : p.mood)); // a happy person learns faster
}
function moment(R, b, p, kind, title, text) { (b.moments = b.moments || []).push({ day: R.day, kind, title, text, id: p.id, snap: { id: p.id, sex: p.sex, age: p.age, name: p.name, health: p.health, apt: p.apt, traits: p.traits } }); if (b.moments.length > 12) b.moments.shift(); }
function moodFx(R, p, v, ticks, why) { (p.moodFx = p.moodFx || []).push({ v, until: R.day + ticks, why }); }
function lifeLog(R, p, text) { (p.life = p.life || []).unshift({ day: R.day, text }); if (p.life.length > 12) p.life.length = 12; }
function pronoun(p, k) { const f = p.sex === 'f'; return { they: f ? 'she' : 'he', them: f ? 'her' : 'him', their: f ? 'her' : 'his' }[k]; }

// the band at the start: pairs of adults become couples, children get parents
function initFamilies(R, b) {
  if (b._fam) return; b._fam = true;
  for (const p of b.people) initVillager(R, b, p);
  const ad = b.people.filter(p => p.age >= 18), kids = b.people.filter(p => p.age < 18);
  const f = ad.filter(p => p.sex === 'f'), m = ad.filter(p => p.sex === 'm');
  for (let k = 0; k < Math.min(f.length, m.length) - 1; k++) { f[k].partner = m[k].id; m[k].partner = f[k].id; }
  kids.forEach((c, k) => { const mo = f.length ? f[k % f.length] : ad[k % Math.max(1, ad.length)]; if (!mo) return; c.mother = mo.id; if (mo.partner != null) c.father = mo.partner; });
}
function personById(b, id) { return id == null ? null : b.people.find(q => q.id === id) || null; }
function familyLine(R, b, p) {
  const out = [], mo = personById(b, p.mother), fa = personById(b, p.father), pa = personById(b, p.partner);
  const kids = b.people.filter(q => q.mother === p.id || q.father === p.id);
  if (p.age < 16 && (mo || fa)) out.push((p.sex === 'f' ? 'Daughter of ' : 'Son of ') + [mo, fa].filter(Boolean).map(q => nameOf(R, q)).join(' and '));
  if (pa) out.push('Partner of ' + nameOf(R, pa));
  if (kids.length) out.push((p.sex === 'f' ? 'Mother of ' : 'Father of ') + kids.slice(0, 3).map(q => nameOf(R, q)).join(', ') + (kids.length > 3 ? '…' : ''));
  if (!out.length && p.age >= 50) out.push('An elder of the band');
  return out.join(' · ');
}

// Who does what. Pinned people keep their job; ordered people are away from the daily jobs;
// everyone else on autopilot is given the open job they suit best (aptitude and experience).
function assignRoles(b) {
  const ad = b.people.filter(p => p.age >= 12);
  const sig = JSON.stringify(b.jobs) + ad.map(p => p.id + (p.mode || 'a')[0] + (p.pin || '')).join(',') + b.people.length;
  if (b._roleSig === sig) return; b._roleSig = sig;
  const left = {}; for (const j of JOB_ORDER) left[j] = b.jobs[j] || 0;
  const free = [];
  for (const p of ad) {
    if (p.mode === 'order' && p.ord) { p.role = 'order'; continue; }
    if (p.mode === 'pin' && p.pin && left[p.pin] > 0) { p.role = p.pin; left[p.pin]--; continue; }
    if (p.mode === 'pin' && p.pin) { p.role = p.pin; continue; } // pinned beyond the count still does the job
    free.push(p);
  }
  for (const j of JOB_ORDER) while (left[j] > 0 && free.length) {
    let bi = 0, bs = -1e9;
    free.forEach((p, k) => { const d = JOB_DISC[j], s = aptScore(p, d) + ((p.xp || {})[d] || 0) / 60 + (p.role === j ? .8 : 0) + (p.health < .5 ? -3 : 0); if (s > bs) { bs = s; bi = k; } });
    free[bi].role = j; free.splice(bi, 1); left[j]--;
  }
  for (const p of free) p.role = 'idle';
  for (const p of b.people) if (p.age < 12) p.role = 'child';
}
function pinPerson(R, b, p, job) { // the player keeps this person on one job
  initVillager(R, b, p); endOrder(R, b, p, true);
  if (!job) { p.mode = 'auto'; p.pin = null; p.area = null; b._roleSig = null; return; }
  if (p.area) p.area.job = job;
  if (p.role !== job) { // move one place in the job counts so the band's totals still add up
    const n = adults(b); let sum = 0; for (const k in b.jobs) sum += b.jobs[k];
    if (sum >= n) { const from = p.role in b.jobs && b.jobs[p.role] > 0 ? p.role : JOB_ORDER.filter(j => j !== job && b.jobs[j] > 0).sort((x, y) => b.jobs[y] - b.jobs[x])[0]; if (from) b.jobs[from]--; }
    b.jobs[job] = (b.jobs[job] || 0) + 1;
  }
  p.mode = 'pin'; p.pin = job; b._roleSig = null;
}
// a job count went down: people pinned beyond it go back to autopilot
function syncPins(b) {
  for (const j of JOB_ORDER) { const pins = b.people.filter(p => p.mode === 'pin' && p.pin === j); while (pins.length > (b.jobs[j] || 0)) { const p = pins.pop(); p.mode = 'auto'; p.pin = null; } }
  b._roleSig = null;
}

// ---- direct orders. The walking happens in the view (people.js); the effects are here.
// kinds: go (walk to a tile and look around), gather (bring back an armful from a tile), scout (walk out
// into the unknown and come back), learn (work beside a master), rest (stay by the fire and heal)
const ORDER_NAME = { go: 'Go there', gather: 'Gather there', scout: 'Scout the land', learn: 'Learn from', rest: 'Rest by the fire', build: 'Help to build', visit: 'Visit the neighbours', haul: 'Move a heap', fell: 'Cut down a tree', plant: 'Plant', work: 'Help with the great work' };
function giveOrder(R, b, p, o) {
  initVillager(R, b, p);
  if (p.ord && p.ord.kind === 'build' && b.shBuild) { b.shBuild.own = true; sbLetGo(R, b, p); } // the player calls a builder away
  if (p.age < 12 && o.kind !== 'rest') return 'Children stay near the camp.';
  if (o.idx >= 0 && typeof reachable === 'function' && !reachable(R, o.idx)) return `${nameOf(R, p)} cannot get there: a river is in the way. Find a shallow ford, or build a crossing (right-click the river).`;
  if (p.mode === 'order' && p.ord) endOrder(R, b, p, true);
  const from = p.mode === 'pin' ? null : (p.role in b.jobs ? p.role : null);
  if (from && b.jobs[from] > 0) b.jobs[from]--; // they leave their daily job while they do it
  p.ord = Object.assign({ day: R.day, from, prevMode: p.mode, prevPin: p.pin, st: 'start' }, o);
  p.mode = 'order'; b._roleSig = null;
  if (p.v) { p.v.st = 'ord'; p.v.carry = null; p.v.wait = (p.traits || []).includes('stubborn') ? 1.5 : 0; }
  return '';
}
function endOrder(R, b, p, quiet) {
  const o = p.ord; if (!o) return; if (o.kind === 'haul') heapDrop(b, o); p.ord = null;
  p.mode = o.prevMode && o.prevMode !== 'order' ? o.prevMode : 'auto'; p.pin = o.prevPin;
  if (o.from) { const n = adults(b); let sum = 0; for (const k in b.jobs) sum += b.jobs[k]; if (sum < n) b.jobs[o.from]++; }
  b._roleSig = null; if (p.v) { p.v.st = 'back'; p.v.carry = null; }
}
// what can be taken from a tile by hand
function gatherOptions(R, b, i) {
  const tags = tileTags(R, i), caps = b.caps || {}, out = [], sp = typeof srcOf === 'function' && R.srcs ? srcOf(R, i) : null;
  for (const k in GATHER) { const g = GATHER[k]; if (R.srcs ? !((sp && SRC_KINDS[sp.k].gives && SRC_KINDS[sp.k].gives[k] || treeRoom(R, i, k) >= 1) && srcRoom(R, i, k) >= 1) : !tags.includes(g.src)) continue; if (!growsHere(R, k)) continue;
    const ms = matState(b, k);
    let why = ms === 3 ? '' : ms ? 'nobody has found a use for it yet' : '';
    if (!why && g.need) for (const c in g.need) if ((caps[c] || 0) < g.need[c] && !g.slow) why = `needs something good at ${CAPS[c].toLowerCase()} (${g.need[c]}+)`;
    out.push({ k, known: ms >= 1, sample: !ms, why }); }
  return out;
}
function carryMult(b, p) { const c = p && bkOf(b, p); return Math.max(c ? 1 + 1.5 * Math.min(1, c.v / 60) : 1, bkTied(b) ? 1.6 : 1); } // their own basket (basket.js), or a tied bundle
// one load: what a grown person holds in both arms. Dry grass weighs little but fills the arms; stones are the other way round.
const ARMFUL = { stick: 6, pole: 2, log: 1, pebble: 4, flint: 3, grass: 5, bark: 6, birchbark: 6, reed: 6, clay: 2, resin: 3, seeds: 2 }, LONG = { stick: 1, pole: 1, log: 0 }; // LONG: too long for a basket, but it can be tied in a bundle
function armful(b, k, p) { const m = LONG[k] == null ? carryMult(b, p) : LONG[k] ? Math.min(1.6, carryMult(b)) : 1; return Math.max(1, Math.round((ARMFUL[k] || 5) * m * (p ? strengthOf(p) * (.7 + .1 * aptScore(p, 'gather')) : 1))); }
// how much slower the picking goes without the right tool
function handSlow(b, k) { const g = GATHER[k]; if (g && g.need) for (const c in g.need) if (((b.caps || {})[c] || 0) < g.need[c]) return g.slow || 0; return 1; }
// somebody sent to gather puts one load down at camp. They go back and forth for a day, or until the spot is empty: false means they stop
function orderLoad(R, b, p) {
  const o = p.ord; if (!o || o.kind !== 'gather' || !o.mat || !matState(b, o.mat)) return null; const had = o.got; o.got = false;
  const n = had ? takeFromWorld(R, o.mat, o.idx, armful(b, o.mat, p)) : 0;
  if (n > 0) { addItem(b, o.mat, n); if (typeof lotAdd === 'function') lotAdd(R, b, o.mat, o.idx, n); o.n = (o.n || 0) + n; o.loads = (o.loads || 0) + 1; xp(p, 'gather', .2 * xpMult(p, 'gather')); }
  const room = typeof srcRoom !== 'function' || srcRoom(R, o.idx, o.mat) >= 1;
  if (o.keep && had && !o.last) { // the player said: this. They go on until nothing is left, there or a short walk further
    if (n > 0 && room && srcRoom(R, o.idx, o.mat) >= armful(b, o.mat, p) / 2) return { k: o.mat, n, again: true };
    const here = R.srcs && srcOf(R, o.idx), left = here ? here.n : 0; if (here) here.n = 0; const [j] = srcNear(R, o.idx, o.mat, 5); if (here) here.n = left; // the nearest other spot
    if (j >= 0 && j !== o.idx && (!b.seen || b.seen[j]) && srcRoom(R, j, o.mat) >= 1 && reachable(R, j)) { o.idx = j; return { k: o.mat, n, again: true }; }
    if (n > 0 && room) return { k: o.mat, n, again: true }; }
  return { k: o.mat, n, again: n > 0 && !o.last && !o.keep && R.day - o.day < TICKS_PER_DAY && room };
}
// the person is back at camp for good
function deliverOrder(R, b, p) {
  const o = p.ord; if (!o) return '';
  const nm = nameOf(R, p); let text = '';
  if (o.kind === 'gather' && o.mat) {
    const ms = matState(b, o.mat);
    if (!ms) { if (o.got && takeFromWorld(R, o.mat, o.idx, 1) >= 1) { addItem(b, o.mat, 1); noticeSample(R, b, o.mat, nm); text = `${nm} brought back a sample of something new.`; lifeLog(R, p, `Brought the band its first ${SAMPLE[o.mat] ? SAMPLE[o.mat].look : o.mat}.`); } }
    else { const n = Math.round((o.n || 0) * 10) / 10, w = typeof itemName === 'function' ? itemName(o.mat).toLowerCase() : o.mat;
      if (n > 0) text = o.loads > 1 ? `${nm} brought back ${n} ${w} in ${o.loads} loads.` : `${nm} brought back ${n} ${w}.`;
      else if (!o.last) text = `${nm} found nothing left to take there.`; }
  }
  if ((o.kind === 'scout' || o.kind === 'go') && typeof reveal === 'function') { const n = o.idx >= 0 ? reveal(R, b, o.idx, o.kind === 'scout' ? 9 : 4) : scoutOut(R, b, null, 8) >= 0 ? 1 : 0; if (o.kind === 'scout' && n > 0) text = `${nm} is back from scouting and tells of new land.`; }
  if (o.kind === 'scout') { xp(p, 'nature', (o.kind === 'scout' ? 1.5 : .5) * xpMult(p, 'nature'));
    const curious = (p.traits || []).includes('curious') ? 2 : 1;
    if (R.rnd() < (o.kind === 'scout' ? .35 : .12) * curious) { const ks = Object.keys(GATHER).filter(m => !matState(b, m) && growsHere(R, m) && matNear(R, o.idx >= 0 ? o.idx : b.camp, m, 6)[0] >= 0);
      if (ks.length) { const m = ks[Math.floor(R.rnd() * ks.length)], [src] = matNear(R, o.idx >= 0 ? o.idx : b.camp, m, 6); if (takeFromWorld(R, m, src, 1) >= 1) { addItem(b, m, 1); noticeSample(R, b, m, nm); lifeLog(R, p, `Found ${SAMPLE[m] ? SAMPLE[m].look : m} while out ${o.kind === 'scout' ? 'scouting' : 'walking'}.`); } } }
    if (o.kind === 'scout') { p._scouted = R.day; text = text || `${nm} is back from scouting.`; lifeLog(R, p, 'Went scouting into unknown land.'); }
  }
  endOrder(R, b, p, true);
  return text;
}
// orders that last over time (learning, resting) and the life story, once per tick
function villagerStep(R, b) {
  if (!b || b.gone) return;
  initFamilies(R, b);
  for (const p of b.people) {
    if (!p.apt) { initVillager(R, b, p); if (p.age < 1) { const mos = b.people.filter(q => q.sex === 'f' && q.age >= 16 && q.age < 45); const mo = mos.length ? mos[Math.floor(hash2(p.id, 9, folkSeed(R)) * mos.length)] : null; if (mo) { p.mother = mo.id; if (mo.partner != null) p.father = mo.partner; lifeLog(R, mo, `Gave birth to ${nameOf(R, p)}.`); moodFx(R, mo, .25, TICKS_PER_DAY * 4, 'a newborn'); if (mo.partner != null) { const fa = personById(b, mo.partner); if (fa) moodFx(R, fa, .2, TICKS_PER_DAY * 4, 'a newborn'); } } moment(R, b, p, 'birth', 'A child is born', mo ? `${nameOf(R, mo)} gave birth to ${nameOf(R, p)}, a ${p.sex === 'f' ? 'daughter' : 'son'}.` : `${nameOf(R, p)} was born in the band.`); lifeLog(R, p, mo ? `Born to ${nameOf(R, mo)}.` : 'Born in the band.'); } }
    const o = p.ord;
    if (o && o.kind === 'learn') { const m = personById(b, o.master); if (!m) { endOrder(R, b, p, true); continue; }
      const d = o.disc; xp(p, d, .12 * xpMult(p, d) * (enl(m, d) ? 2 : 1));
      for (const k in m.skills || {}) if ((m.skills[k] || 0) > ((p.skills || {})[k] || 0)) { p.skills = p.skills || {}; p.skills[k] = Math.min(m.skills[k], (p.skills[k] || 0) + .006 * (.6 + .1 * aptScore(p, 'craft'))); }
      if (R.day - o.day >= TICKS_PER_DAY * 3) { lifeLog(R, p, `Spent three days learning ${DISC[d].name.toLowerCase()} beside ${nameOf(R, m)}.`); lifeLog(R, m, `Taught ${nameOf(R, p)} ${DISC[d].name.toLowerCase()}.`); endOrder(R, b, p, true); } }
    if (o && o.kind === 'rest') { if (p.health < 1) p.health = Math.min(1, p.health + .004); if (p.health >= .95 || R.day - o.day >= TICKS_PER_DAY * 4) endOrder(R, b, p, true); }
    // the life story: noticed from what changed since yesterday
    const L = p._lw || (p._lw = { h: p.health, sk: Object.assign({}, p.skills || {}), enl: Object.assign({}, p.enl || {}), lvl: Object.assign({}, p.lvl || {}), age: Math.floor(p.age) });
    if (p.health < L.h - .15) { lifeLog(R, p, p.health < .5 ? 'Was badly hurt or fell very ill.' : 'Was hurt or fell ill.'); if (p.health < .5) moment(R, b, p, 'wound', `${nameOf(R, p)} is badly hurt`, `${nameOf(R, p)} can barely walk. Send ${pronoun(p, 'them')} to rest by the fire, and keep the band fed and warm.`); }
    for (const k in p.skills || {}) if ((p.skills[k] || 0) >= .15 && !((L.sk[k] || 0) >= .15)) lifeLog(R, p, (p.skills[k] >= .99 && !L.sk[k] ? 'Discovered how to ' : 'Learned how to ') + (k === 'fire' ? 'make fire' : (typeof techName0 === 'function' ? techName0(k) : k).toLowerCase()) + '.');
    for (const d in p.enl || {}) if (!L.enl[d]) { lifeLog(R, p, `Became the band's ${DISC[d].who}.`); moodFx(R, p, .25, TICKS_PER_DAY * 5, 'respected'); moment(R, b, p, 'wise', `${nameOf(R, p)} sees further`, `The band now listens to ${nameOf(R, p)} as its ${DISC[d].who}.`); }
    for (const d in p.lvl || {}) if ((p.lvl[d] || 1) > (L.lvl[d] || 1)) lifeLog(R, p, `Grew into a ${MASTERY[p.lvl[d]]} ${DISC[d].who}.`);
    if (p.age >= 12 && L.age < 12) lifeLog(R, p, 'Old enough to work beside the adults.');
    if (p.age >= 16 && L.age < 16 && p.partner == null) { const c = b.people.find(q => q !== p && q.age >= 16 && q.partner == null && q.sex && q.sex !== p.sex && Math.abs(q.age - p.age) < 12); if (c && hash2(p.id, R.day, 812) < .5) { p.partner = c.id; c.partner = p.id; lifeLog(R, p, `Became the partner of ${nameOf(R, c)}.`); lifeLog(R, c, `Became the partner of ${nameOf(R, p)}.`); } }
    p._lw = { h: p.health, sk: Object.assign({}, p.skills || {}), enl: Object.assign({}, p.enl || {}), lvl: Object.assign({}, p.lvl || {}), age: Math.floor(p.age) };
  }
  // the dead are remembered by their family
  const ids = new Set(b.people.map(q => q.id));
  for (const id of b._alive || []) if (!ids.has(id)) { const dead = (b._names || {})[id] || 'a loved one', kin = (b._kin || {})[id] || [];
    let mourners = 0; for (const q of b.people) if (q.partner === id || q.mother === id || q.father === id || kin.includes(q.id)) { mourners++; lifeLog(R, q, `Mourned ${dead}.`); moodFx(R, q, -.35, TICKS_PER_DAY * 4, 'grief:' + dead); if (q.partner === id) q.partner = null; }
    for (const q of b.people) if (!(q.moodFx || []).some(f => f.why === 'grief:' + dead)) moodFx(R, q, -.08, TICKS_PER_DAY * 2, 'loss');
    const sn = (b._snap || {})[id]; if (sn) (b.moments = b.moments || []).push({ day: R.day, kind: 'death', title: `${dead} has died`, text: `${dead} is gone${sn.age ? `, at ${Math.floor(sn.age)} years` : ''}. ${mourners ? `${mourners === 1 ? 'One person' : mourners + ' people'} of ${sn.sex === 'f' ? 'her' : 'his'} family mourn.` : 'The band mourns.'}`, id, snap: Object.assign({}, sn, { health: 0 }), dead: true }); }
  if (R.day % 6 === 0 || !b._snap || b.people.some(q => !(q.id in b._snap))) { b._alive = [...ids]; b._names = {}; b._kin = {}; b._snap = {}; for (const q of b.people) { b._names[q.id] = q.name; b._snap[q.id] = { id: q.id, sex: q.sex, age: q.age, name: q.name, apt: q.apt, traits: q.traits }; b._kin[q.id] = b.people.filter(r => r.mother === q.id || r.father === q.id).map(r => r.id); } } else b._alive = [...ids];
  moodStep(R, b); wishStep(R, b);
  crossingStep(R, b);
  if (typeof fellAuto === 'function') fellAuto(R, b);
  assignRoles(b);
}

// ---------------------------------------------------------------- rivers are obstacles
// Small streams can be waded (fords); a real river needs a crossing the band builds: logs laid across, or
// poles lashed together. What lies on the far side cannot be reached until then: no gathering, hunting or
// moving camp over there. People walk around water, to the nearest ford or crossing.
function riverUp(R) {
  if (R._up) return R._up; const up = new Uint16Array(R.N), S = R.S;
  const order = []; for (let i = 0; i < R.N; i++) if (R.type[i] !== 1) order.push(i);
  order.sort((a, c) => R.elev[c] - R.elev[a]); // from high ground down
  for (const i of order) { up[i] += 1; const d = R.down[i]; if (d >= 0) up[d] = Math.min(65000, up[d] + up[i]); }
  R._up = up; return up;
}
function fordLimit(R) { if (R._fordLim != null) return R._fordLim; const up = riverUp(R), v = []; for (let i = 0; i < R.N; i++) if (R.type[i] === 2 && !(R.lake && R.lake[i])) v.push(up[i]); v.sort((a, c) => a - c); R._fordLim = v.length ? v[Math.floor(v.length * .3)] : 0; return R._fordLim; }
function isFord(R, i) { return R.type[i] === 2 && !(R.lake && R.lake[i]) && riverUp(R)[i] <= fordLimit(R) && !(R.tall && fallsOf(R).some(f => f[0] === i || f[1] === i)); } // the smallest third of the streams (a lake is never waded, nor a waterfall)
function passable(R, i) { return R.type[i] === 0 || R.type[i] === 2 && (isFord(R, i) || !!(R.cross && R.cross[i])); }
// a wall of rock stops people: they go round to where the slope is gentle
const stepOk = (R, i, j) => !R.tall || Math.abs(R.elev[i] - R.elev[j]) <= CLIFF;
// how many steps it takes to walk from camp to every tile (65535: no way there at all)
function reachMap(R) {
  const b = R.band; if (!b) return null; const key = b.camp + ':' + (R.crossN || 0);
  if (R._reach && R._reachKey === key) return R._reach;
  const S = R.S, m = new Uint16Array(R.N).fill(65535), q = [b.camp]; m[b.camp] = 0; let h = 0;
  while (h < q.length) { const i = q[h++], x = i % S, y = (i / S) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= S || ny >= S) continue; const j = ny * S + nx; if (m[j] !== 65535 || !passable(R, j) || !stepOk(R, i, j)) continue; m[j] = m[i] + 1; q.push(j); } }
  R._reach = m; R._reachKey = key; return m;
}
function walkDist(R, i) { const m = reachMap(R); if (!m) return 0; let d = m[i]; if (R.type[i] === 2) for (const o of [1, -1, R.S, -R.S]) if (i + o >= 0 && i + o < R.N) d = Math.min(d, m[i + o] + 1); return d; } // water itself (fish, reeds) is reached from its bank
// lim: how far people will walk for daily work (in steps); without it, anywhere they can get to at all
function reachable(R, i, lim) { return walkDist(R, i) <= (lim == null ? 65000 : lim); }
// a walking route over passable tiles (breadth first, 8 neighbours without cutting corners), as tile centres
function routeTiles(R, from, to, noFire) { // noFire: a map of tiles to keep out of (fhHot in scorch.js)
  if (from === to) return [to]; const S = R.S, prev = new Int32Array(R.N).fill(-1), q = [from]; prev[from] = from; let h = 0;
  const ok = j => (passable(R, j) || j === to) && !(noFire && noFire[j]);
  while (h < q.length) { const i = q[h++]; if (i === to) break; const x = i % S, y = (i / S) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= S || ny >= S) continue; const j = ny * S + nx; if (prev[j] >= 0 || !ok(j) || !stepOk(R, i, j)) continue;
      if (dx && dy && (!ok(y * S + nx) || !ok(ny * S + x))) continue; prev[j] = i; q.push(j); } }
  if (prev[to] < 0) return null; const path = []; for (let i = to; i !== from; i = prev[i]) path.push(i); path.reverse(); return path;
}
// the band plans a crossing; gatherers build it from logs, or from poles lashed with cord
function crossingNeeds(R, b) {
  if ((b.items.log || 0) >= 2) return { log: 2 };
  if ((b.items.pole || 0) >= 6 && hasCord(b) && knowsFlag(b, 'lash')) return { pole: 6 };
  return null;
}
function planCrossing(R, b, i) {
  if (R.type[i] !== 2) return 'Pick a stretch of river.';
  if (isFord(R, i)) return 'This stream is shallow: people can already wade across here.';
  if (R.cross && R.cross[i]) return 'There is already a crossing here.';
  if (riverUp(R)[i] > 160) return 'The river is too wide here for logs or poles. Look upstream, where it is narrower.';
  if (!reachable(R, i)) return 'Your people cannot reach this bank yet.';
  if (b.orders.some(o => o.kind === 'cross' && o.idx === i)) return 'A crossing is already planned here.';
  const need = crossingNeeds(R, b);
  if (!need) return 'A crossing needs 2 logs, or 6 poles and cord to lash them (and knowing how to lash). Logs need something that chops (30+).';
  for (const k in need) b.items[k] -= need[k];
  b.orders.push({ kind: 'cross', idx: i, done: 0, used: need });
  return '';
}
function crossingStep(R, b) {
  for (const o of b.orders) { if (o.kind !== 'cross' || o.finished) continue;
    o.done += (1 + (b.jobs.gather || 0)) * .05;
    if (o.done >= 3) { R.cross = R.cross || new Uint8Array(R.N); R.cross[o.idx] = 1; R.crossN = (R.crossN || 0) + 1; o.finished = true;
      const who = b.people.filter(p => p.role === 'gather').slice(0, 2); for (const p of who) lifeLog(R, p, 'Helped lay a crossing over the river.');
      msg(R, `A crossing over the river is finished${o.used && o.used.log ? ': two logs laid side by side' : ': poles lashed into a narrow bridge'}. The land on the far side can now be reached.`, 'good'); } }
}

// ---------------------------------------------------------------- mood and wishes
// Everyone's mood follows how well the band lives, plus what happened to them: grief, a newborn, a wish granted or ignored.
function moodStep(R, b) {
  const base = clamp(((b.needs || {}).m || 1) / 1.25, 0, 1);
  for (const p of b.people) {
    let fx = 0; if (p.moodFx) { p.moodFx = p.moodFx.filter(f => f.until > R.day); for (const f of p.moodFx) fx += f.v; }
    const own = base - (p.health < .6 ? (.6 - p.health) * .8 : 0) + fx, m = p.mood == null ? .7 : p.mood;
    p.mood = clamp(m + (clamp(own, 0, 1) - m) * .08, 0, 1);
  }
}
const WISH_TEXT = {
  job: (R, b, p, w) => ({ hunt: 'wants to join the hunters', fish: 'would like to fish', forage: 'would rather forage', gather: 'wants to gather wood and stone', craft: 'wants to make things at camp', fire: 'wants to keep the fire' })[w.job],
  learn: (R, b, p, w) => { const m = personById(b, w.master); return `wants to learn ${DISC[w.disc].name.toLowerCase()} from ${m ? nameOf(R, m) : 'a master'}`; },
  scout: () => 'wants to see what lies beyond the camp',
  rest: () => 'needs rest to heal',
};
function wishText(R, b, p) { const w = p.wish; return w && WISH_TEXT[w.kind] ? WISH_TEXT[w.kind](R, b, p, w) : ''; }
function wishMet(R, b, p) { const w = p.wish, o = p.ord;
  if (w.kind === 'job') return p.role === w.job;
  if (w.kind === 'learn') return !!(o && o.kind === 'learn' && o.master === w.master);
  if (w.kind === 'scout') return (p._scouted || -1) >= w.day || !!(o && o.kind === 'scout');
  if (w.kind === 'rest') return !!(o && o.kind === 'rest') || p.health > .9;
  return false; }
function wishStep(R, b) {
  for (const p of b.people) { if (p.age < 14) continue;
    if (p.wish) { if (p.wish.kind === 'learn' && !personById(b, p.wish.master)) { p.wish = null; continue; }
      if (wishMet(R, b, p)) { if (p.wish.kind !== 'rest' || p.health <= .9) { moodFx(R, p, .2, TICKS_PER_DAY * 3, 'wish'); lifeLog(R, p, 'Got what ' + pronoun(p, 'they') + ' wished for: ' + wishText(R, b, p).replace(/^wants to |^would like to |^would rather |^needs /, '') + '.'); p.thanks = R.day; } p.wish = null; continue; }
      if (R.day - p.wish.day > TICKS_PER_DAY * 3) { moodFx(R, p, -.1, TICKS_PER_DAY * 2, 'unheard'); p.wish = null; p.wishRest = R.day; } continue; }
    const rr = k => hash2(p.id * 7 + k, R.day, 811); // its own dice, so the world's random stream stays as it was
    if (R.day - (p.wishRest || -99) < TICKS_PER_DAY * 2 || rr(0) > 1 / (TICKS_PER_DAY * 5)) continue;
    const c = [], tr = p.traits || [];
    if (p.health < .7) c.push([{ kind: 'rest' }, 3]);
    if (p.age >= 16 && p.mode !== 'order') { let bj = null, bs = 0; for (const j of JOB_ORDER) { const sc = aptScore(p, JOB_DISC[j]) + (j === 'hunt' && tr.includes('bold') ? 1 : 0) + (j === 'fish' && tr.includes('solitary') ? .7 : 0) + (j === 'craft' && tr.includes('patient') ? .7 : 0); if (sc > bs) { bs = sc; bj = j; } }
      if (bj && bj !== p.role && bs >= 3.5) c.push([{ kind: 'job', job: bj }, 2]); }
    const masters = b.people.filter(q => q !== p && q.enl); if (masters.length && p.age < 40) { const m = masters[Math.floor(rr(1) * masters.length)], ds = Object.keys(m.enl), d = ds[Math.floor(rr(2) * ds.length)]; if (aptScore(p, d) >= 3) c.push([{ kind: 'learn', master: m.id, disc: d }, 2]); }
    if (tr.includes('curious') || tr.includes('solitary') || tr.includes('bold')) c.push([{ kind: 'scout' }, 1]);
    if (!c.length) continue; let tot = c.reduce((a, x) => a + x[1], 0), r = rr(3) * tot; for (const [w, k] of c) { r -= k; if (r <= 0) { p.wish = Object.assign({ day: R.day }, w); break; } }
  }
}
