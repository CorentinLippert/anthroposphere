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
  const h = k => hash2(p.id, 300 + k, R.seed);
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
  return m;
}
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
  if (!job) { p.mode = 'auto'; p.pin = null; b._roleSig = null; return; }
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
const ORDER_NAME = { go: 'Go there', gather: 'Gather there', scout: 'Scout the land', learn: 'Learn from', rest: 'Rest by the fire' };
function giveOrder(R, b, p, o) {
  initVillager(R, b, p);
  if (p.age < 12 && o.kind !== 'rest') return 'Children stay near the camp.';
  if (o.idx >= 0 && typeof reachable === 'function' && !reachable(R, o.idx)) return `${nameOf(R, p)} cannot get there: a river is in the way. Find a shallow ford, or build a crossing.`;
  if (p.mode === 'order' && p.ord) endOrder(R, b, p, true);
  const from = p.mode === 'pin' ? null : (p.role in b.jobs ? p.role : null);
  if (from && b.jobs[from] > 0) b.jobs[from]--; // they leave their daily job while they do it
  p.ord = Object.assign({ day: R.day, from, prevMode: p.mode, prevPin: p.pin, st: 'start' }, o);
  p.mode = 'order'; b._roleSig = null;
  if (p.v) { p.v.st = 'ord'; p.v.carry = null; p.v.wait = (p.traits || []).includes('stubborn') ? 1.5 : 0; }
  return '';
}
function endOrder(R, b, p, quiet) {
  const o = p.ord; if (!o) return; p.ord = null;
  p.mode = o.prevMode && o.prevMode !== 'order' ? o.prevMode : 'auto'; p.pin = o.prevPin;
  if (o.from) { const n = adults(b); let sum = 0; for (const k in b.jobs) sum += b.jobs[k]; if (sum < n) b.jobs[o.from]++; }
  b._roleSig = null; if (p.v) { p.v.st = 'back'; p.v.carry = null; }
}
// what can be taken from a tile by hand
function gatherOptions(R, b, i) {
  const tags = tileTags(R, i), caps = b.caps || {}, out = [];
  for (const k in GATHER) { const g = GATHER[k]; if (!tags.includes(g.src)) continue;
    const ms = matState(b, k);
    let why = ms === 3 ? '' : ms ? 'nobody has found a use for it yet' : '';
    if (!why && g.need) for (const c in g.need) if ((caps[c] || 0) < g.need[c] && !g.slow) why = `needs something good at ${CAPS[c].toLowerCase()} (${g.need[c]}+)`;
    out.push({ k, known: ms >= 1, sample: !ms, why }); }
  return out;
}
function carryMult(b) { const c = b.caps || {}; return (c.contain || 0) >= 30 ? 2.5 : (hasCord(b) && knowsFlag(b, 'lash') ? 1.6 : 1); }
// the person is back at camp with what they carried
function deliverOrder(R, b, p) {
  const o = p.ord; if (!o) return '';
  const nm = nameOf(R, p); let text = '';
  if (o.kind === 'gather' && o.mat) {
    const ms = matState(b, o.mat);
    if (!ms) { if (takeFromWorld(R, o.mat, o.idx, 1) >= 1) { addItem(b, o.mat, 1); noticeSample(R, b, o.mat, nm); text = `${nm} brought back a sample of something new.`; lifeLog(R, p, `Brought the band its first ${SAMPLE[o.mat] ? SAMPLE[o.mat].look : o.mat}.`); } }
    else { const g = GATHER[o.mat]; let got = g.rate * 2.5 * carryMult(b) * (.7 + .1 * aptScore(p, 'gather'));
      if (g.need) for (const c in g.need) if (((b.caps || {})[c] || 0) < g.need[c]) got *= g.slow || 0;
      got = takeFromWorld(R, o.mat, o.idx, Math.round(got * 10) / 10); if (got > 0) { addItem(b, o.mat, got); text = `${nm} brought back ${Math.round(got * 10) / 10} ${typeof itemName === 'function' ? itemName(o.mat).toLowerCase() : o.mat}.`; xp(p, 'gather', .5 * xpMult(p, 'gather')); }
      else text = `${nm} found nothing left to take there.`; }
  }
  if (o.kind === 'scout') { xp(p, 'nature', (o.kind === 'scout' ? 1.5 : .5) * xpMult(p, 'nature'));
    const curious = (p.traits || []).includes('curious') ? 2 : 1;
    if (R.rnd() < (o.kind === 'scout' ? .35 : .12) * curious) { const ks = Object.keys(GATHER).filter(m => !matState(b, m) && nearestSrc(R, o.idx >= 0 ? o.idx : b.camp, GATHER[m].src, 6)[0] >= 0);
      if (ks.length) { const m = ks[Math.floor(R.rnd() * ks.length)], [src] = nearestSrc(R, o.idx >= 0 ? o.idx : b.camp, GATHER[m].src, 6); if (takeFromWorld(R, m, src, 1) >= 1) { addItem(b, m, 1); noticeSample(R, b, m, nm); lifeLog(R, p, `Found ${SAMPLE[m] ? SAMPLE[m].look : m} while out ${o.kind === 'scout' ? 'scouting' : 'walking'}.`); } } }
    if (o.kind === 'scout') { text = text || `${nm} is back from scouting.`; lifeLog(R, p, 'Went scouting into unknown land.'); }
  }
  endOrder(R, b, p, true);
  return text;
}
// orders that last over time (learning, resting) and the life story, once per tick
function villagerStep(R, b) {
  if (!b || b.gone) return;
  initFamilies(R, b);
  for (const p of b.people) {
    if (!p.apt) { initVillager(R, b, p); if (p.age < 1) { const mos = b.people.filter(q => q.sex === 'f' && q.age >= 16 && q.age < 45); const mo = mos.length ? mos[Math.floor(hash2(p.id, 9, R.seed) * mos.length)] : null; if (mo) { p.mother = mo.id; if (mo.partner != null) p.father = mo.partner; lifeLog(R, mo, `Gave birth to ${nameOf(R, p)}.`); } lifeLog(R, p, mo ? `Born to ${nameOf(R, mo)}.` : 'Born in the band.'); } }
    const o = p.ord;
    if (o && o.kind === 'learn') { const m = personById(b, o.master); if (!m) { endOrder(R, b, p, true); continue; }
      const d = o.disc; xp(p, d, .12 * xpMult(p, d) * (enl(m, d) ? 2 : 1));
      for (const k in m.skills || {}) if ((m.skills[k] || 0) > ((p.skills || {})[k] || 0)) { p.skills = p.skills || {}; p.skills[k] = Math.min(m.skills[k], (p.skills[k] || 0) + .006 * (.6 + .1 * aptScore(p, 'craft'))); }
      if (R.day - o.day >= TICKS_PER_DAY * 3) { lifeLog(R, p, `Spent three days learning ${DISC[d].name.toLowerCase()} beside ${nameOf(R, m)}.`); lifeLog(R, m, `Taught ${nameOf(R, p)} ${DISC[d].name.toLowerCase()}.`); endOrder(R, b, p, true); } }
    if (o && o.kind === 'rest') { if (p.health < 1) p.health = Math.min(1, p.health + .004); if (p.health >= .95 || R.day - o.day >= TICKS_PER_DAY * 4) endOrder(R, b, p, true); }
    // the life story: noticed from what changed since yesterday
    const L = p._lw || (p._lw = { h: p.health, sk: Object.assign({}, p.skills || {}), enl: Object.assign({}, p.enl || {}), lvl: Object.assign({}, p.lvl || {}), age: Math.floor(p.age) });
    if (p.health < L.h - .15) lifeLog(R, p, p.health < .5 ? 'Was badly hurt or fell very ill.' : 'Was hurt or fell ill.');
    for (const k in p.skills || {}) if ((p.skills[k] || 0) >= .15 && !((L.sk[k] || 0) >= .15)) lifeLog(R, p, (p.skills[k] >= .99 && !L.sk[k] ? 'Discovered how to ' : 'Learned how to ') + (k === 'fire' ? 'make fire' : (typeof techName0 === 'function' ? techName0(k) : k).toLowerCase()) + '.');
    for (const d in p.enl || {}) if (!L.enl[d]) lifeLog(R, p, `Became the band's ${DISC[d].who}.`);
    for (const d in p.lvl || {}) if ((p.lvl[d] || 1) > (L.lvl[d] || 1)) lifeLog(R, p, `Grew into a ${MASTERY[p.lvl[d]]} ${DISC[d].who}.`);
    if (p.age >= 12 && L.age < 12) lifeLog(R, p, 'Old enough to work beside the adults.');
    if (p.age >= 16 && L.age < 16 && p.partner == null) { const c = b.people.find(q => q !== p && q.age >= 16 && q.partner == null && q.sex && q.sex !== p.sex && Math.abs(q.age - p.age) < 12); if (c && R.rnd() < .5) { p.partner = c.id; c.partner = p.id; lifeLog(R, p, `Became the partner of ${nameOf(R, c)}.`); lifeLog(R, c, `Became the partner of ${nameOf(R, p)}.`); } }
    p._lw = { h: p.health, sk: Object.assign({}, p.skills || {}), enl: Object.assign({}, p.enl || {}), lvl: Object.assign({}, p.lvl || {}), age: Math.floor(p.age) };
  }
  // the dead are remembered by their family
  const ids = new Set(b.people.map(q => q.id));
  for (const id of b._alive || []) if (!ids.has(id)) { const dead = (b._names || {})[id] || 'a loved one', kin = (b._kin || {})[id] || [];
    for (const q of b.people) if (q.partner === id || q.mother === id || q.father === id || kin.includes(q.id)) { lifeLog(R, q, `Mourned ${dead}.`); if (q.partner === id) q.partner = null; } }
  b._alive = [...ids]; b._names = {}; b._kin = {}; for (const q of b.people) { b._names[q.id] = q.name; b._kin[q.id] = b.people.filter(r => r.mother === q.id || r.father === q.id).map(r => r.id); }
  crossingStep(R, b);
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
function fordLimit(R) { if (R._fordLim != null) return R._fordLim; const up = riverUp(R), v = []; for (let i = 0; i < R.N; i++) if (R.type[i] === 2) v.push(up[i]); v.sort((a, c) => a - c); R._fordLim = v.length ? v[Math.floor(v.length * .3)] : 0; return R._fordLim; }
function isFord(R, i) { return R.type[i] === 2 && riverUp(R)[i] <= fordLimit(R); } // the smallest third of the streams
function passable(R, i) { return R.type[i] === 0 || R.type[i] === 2 && (isFord(R, i) || !!(R.cross && R.cross[i])); }
// how many steps it takes to walk from camp to every tile (65535: no way there at all)
function reachMap(R) {
  const b = R.band; if (!b) return null; const key = b.camp + ':' + (R.crossN || 0);
  if (R._reach && R._reachKey === key) return R._reach;
  const S = R.S, m = new Uint16Array(R.N).fill(65535), q = [b.camp]; m[b.camp] = 0; let h = 0;
  while (h < q.length) { const i = q[h++], x = i % S, y = (i / S) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= S || ny >= S) continue; const j = ny * S + nx; if (m[j] !== 65535 || !passable(R, j)) continue; m[j] = m[i] + 1; q.push(j); } }
  R._reach = m; R._reachKey = key; return m;
}
function walkDist(R, i) { const m = reachMap(R); if (!m) return 0; let d = m[i]; if (R.type[i] === 2) for (const o of [1, -1, R.S, -R.S]) if (i + o >= 0 && i + o < R.N) d = Math.min(d, m[i + o] + 1); return d; } // water itself (fish, reeds) is reached from its bank
// lim: how far people will walk for daily work (in steps); without it, anywhere they can get to at all
function reachable(R, i, lim) { return walkDist(R, i) <= (lim == null ? 65000 : lim); }
// a walking route over passable tiles (breadth first, 8 neighbours without cutting corners), as tile centres
function routeTiles(R, from, to) {
  if (from === to) return [to]; const S = R.S, prev = new Int32Array(R.N).fill(-1), q = [from]; prev[from] = from; let h = 0;
  const ok = j => passable(R, j) || j === to;
  while (h < q.length) { const i = q[h++]; if (i === to) break; const x = i % S, y = (i / S) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= S || ny >= S) continue; const j = ny * S + nx; if (prev[j] >= 0 || !ok(j)) continue;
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
