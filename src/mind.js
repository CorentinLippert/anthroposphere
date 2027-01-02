'use strict';
// ================= What the band knows, talks about, and finds =================
// Nobody is handed a technique. Someone notices something while working, tells the
// others at the fire, and only then can the band design with it. Designs are talked
// over before anyone builds them. Foragers bring back things nobody understands yet.
const SYL1 = ['A', 'Ka', 'Mo', 'Ri', 'Tu', 'Ne', 'Sa', 'Lo', 'Bi', 'Ya', 'Ko', 'E', 'I', 'Du', 'Ma', 'Ze', 'Ho', 'U'];
const SYL2 = ['ra', 'ko', 'ni', 'sa', 'tu', 'la', 'me', 'ro', 'ki', 'na', 'li', 'mu', 'da', 'ye'];
function personName(id, seed) { const a = SYL1[Math.floor(hash2(id, 11, seed) * SYL1.length)], b2 = SYL2[Math.floor(hash2(id, 12, seed) * SYL2.length)], c = hash2(id, 13, seed) < .4 ? SYL2[Math.floor(hash2(id, 14, seed) * SYL2.length)] : ''; return a + b2 + c; }
function nameOf(R, p) { if (!p.name) p.name = personName(p.id, R.seed); return p.name; }
function someAdult(R, b) { const a = b.people.filter(p => p.age >= 12); return a.length ? a[Math.floor(R.rnd() * a.length)] : null; }

// ---------------------------------------------------------------- insights
// p = chance per day while the condition holds. {n} is the person who noticed it.
const has = (b, k, n = 1) => (b.items[k] || 0) >= n;
const OP_ALIAS = { tubeClay: 'tube', hammerOut: 'smelt' }; // shaping steps that come with a fire-technology discovery
const knowsFlag = (b, k) => OP_ALIAS[k] ? knowsFlag(b, OP_ALIAS[k]) : !!(b.know.ops[k] || b.know.joints[k] || (b.know.food && b.know.food[k]) || (b.know.misc && b.know.misc[k]) || (b.know.kiln && b.know.kiln[k]) || (k === 'cross' && b.know.cross));
const INSIGHTS = [
  { k: 'knapHeavy', t: 'op', p: .04, c: (b) => has(b, 'pebble') || has(b, 'flint'), s: '{n} struck two stones hard together. One split and left a sharp edge: stones can be broken on purpose.' },
  { k: 'knapThin', t: 'op', p: .05, c: (b) => knows(b, 'knapHeavy') && has(b, 'flint'), s: '{n} struck flint with glancing blows. It peels off thin flakes, sharper than anything in camp.' },
  { k: 'twist', t: 'op', p: .03, c: (b) => has(b, 'grass') || has(b, 'bark') || has(b, 'sinew'), s: '{n} rolled the fibres and twisted them. They became a string that holds.' },
  { k: 'point', t: 'op', p: .05, c: (b, cp) => cp.cut >= 10 && has(b, 'stick'), s: '{n} scraped a stick with a sharp edge until it came to a point.' },
  { k: 'split', t: 'op', p: .03, c: (b, cp) => cp.cut >= 10, s: '{n} worked a sharp edge into the end of a stick. It split along the grain: something could sit in that gap.' },
  { k: 'rub', t: 'joint', p: .012, c: (b) => has(b, 'stick', 2), boost: (b) => b.know.sawFire ? 3 : 1, s: '{n} rubbed two dry sticks hard together. They grew hot and smelled of smoke.' },
  { k: 'harden', t: 'op', p: .06, c: (b) => b.fire.lit && knows(b, 'point'), s: '{n} held a pointed stick in the fire. The tip came out darker and much harder.' },
  { k: 'lash', t: 'joint', p: .08, c: (b) => !!hasCord(b), s: '{n} wrapped a cord tightly round something and it stayed put. Things can be tied together.' },
  { k: 'wedge', t: 'joint', p: .05, c: (b) => knows(b, 'split'), s: '{n} pushed it into the split end. It holds, a little.' },
  { k: 'wedgeLash', t: 'joint', p: .05, c: (b) => knows(b, 'lash') && knows(b, 'wedge'), s: '{n} wedged it into a split, then wrapped cord over it. It barely moves now.' },
  { k: 'cross', t: 'cross', p: .04, c: (b) => knows(b, 'lash'), s: '{n} tied a stone across the end of a stick instead of along it. It swings down like a fist.' },
  { k: 'string', t: 'op', p: .03, c: (b) => !!hasCord(b) && (has(b, 'pole') || has(b, 'stick')), s: '{n} bent a springy stick and tied its ends with cord. It snaps back hard when plucked.' },
  { k: 'weave', t: 'op', p: .03, c: (b) => has(b, 'reed') || !!hasCord(b), s: '{n} passed the stems over and under each other into a flat sheet that holds together.' },
  { k: 'scrape', t: 'op', p: .06, c: (b, cp) => has(b, 'hide') && cp.cut >= 10, s: '{n} scraped the fat off a hide and dried it. It stays soft and does not rot.' },
  { k: 'glue', t: 'joint', p: .05, c: (b) => has(b, 'resin') && b.fire.lit, s: '{n} warmed pine resin by the fire. It went runny, then set hard on whatever it touched.' },
  { k: 'grind', t: 'op', p: .008, c: (b) => has(b, 'pebble') || has(b, 'bone'), s: '{n} rubbed it on a rough stone for a long time. It came out smooth and keen.' },
  { k: 'smoke', t: 'food', p: .04, c: (b) => b.fire.lit && (b.stats.hunted > 0 || b.stats.fished > 0), s: '{n} hung food above the fire. Days later it was still good: smoke keeps food.' },
  { k: 'dry', t: 'food', p: .015, c: (b, cp, R) => seasonOf(R) === 1 || seasonOf(R) === 2, s: '{n} laid food out in the sun and wind. It shrivelled but did not rot: dried food keeps.' },
  { k: 'pit', t: 'food', s: '{n} buried roots and nuts in cool dry ground. They kept.' },
  { k: 'sow', t: 'food', s: '{n} set a root back into the ground. It grew again.' },
  { k: 'seedmeal', t: 'food', s: '{n} crushed wild seed between two stones. The meal is good to eat, and seed keeps for months: something to live on in winter.' },
  { k: 'poultice', t: 'med', s: '{n} smeared pine resin into a cut. It stayed clean and closed quickly.' },
  { k: 'tea', t: 'med', s: '{n} soaked the bitter bark in water and drank it. Aches and fever ease: the band has its first medicine.' },
  { k: 'bandage', t: 'med', s: '{n} wrapped a wound tightly with soft bark. The bleeding stopped.' },
  { k: 'paint', t: 'spirit', s: '{n} rubbed red earth onto the rock and left the shape of a hand. People stand in front of it a long time.' },
  { k: 'ornament', t: 'spirit', s: '{n} threaded pieces of bone onto a cord and wore them. Others want one too: it says who belongs to the band.' },
  { k: 'plumes', t: 'spirit', s: '{n} tied feathers to a cord and put it on. When the wind moves them, everyone looks up.' },
  { k: 'rhythm', t: 'spirit', s: '{n} beat two sticks together in a steady rhythm. Everyone joined in, and the evening became a song.' },
  { k: 'hollow', t: 'op', s: '{n} burned a pit into a log with embers and scraped out the char, again and again, until it was hollow.' },
  { k: 'bore', t: 'op', s: '{n} twisted a sharp point into a hollow bone until it went through. Blowing across it, the note changes with every hole covered.' },
  { k: 'needle', t: 'op', s: '{n} ground a splinter of bone to a point and made an eye in its blunt end. The thread follows the point through the hide, and the seam closes tight.' },
  { k: 'haft', t: 'op', s: '{n} tied a stone with a long keen edge to the end of a stick. The arm is longer now, and the blow lands much harder: an axe.' },
  { k: 'till', t: 'op', s: '{n} tied a head to a long handle, and the ground opened in one pull. What used to take a morning on the knees is done standing up.' },
  { k: 'drag', t: 'op', s: '{n} tied two long poles together and pulled them along by one end. What lay on them came along, without anybody carrying it.' },
  { k: 'fletch', t: 'op', s: '{n} tied feathers to the tail of an arrow. It no longer swims through the air: it flies straight, and it hits where they look.' },
  { k: 'fishtrap', t: 'op', s: '{n} set one basket into the mouth of another and tied them. Whatever swims in finds no way out again: it can lie in the river and wait, while they do other things.' },
  { k: 'fatBoil', t: 'op', s: '{n} dropped stones from the fire into the water until it steamed, and a layer of white fat rose out of the broken bones. It is rich food, and it keeps.' },
  { k: 'tar', t: 'op', s: '{n} baked birch bark without letting the air in. It did not burn: a black, thick drop ran out of it, which sticks to everything and lets no water through.' },
  { k: 'torch', t: 'op', s: '{n} held a stick with a wrapped head in the fire and lifted it out again. The flame came along: now light can walk through the night.' },
  { k: 'shapePot', t: 'op', p: .06, c: (b) => has(b, 'clay'), s: '{n} pinched wet clay up into a little bowl.' },
  { k: 'fireClay', t: 'op', s: '{n} took the shaped clay out of the hot kiln. It rang like stone and no longer softens in water: pottery.' },
  // fire technology: hotter fires come from holding the heat in and pushing more air through
  { k: 'draft', t: 'kiln', s: '{n} blew hard on the embers. They glowed white and the heat doubled: air makes fire hotter.' },
  { k: 'blowpipe', t: 'kiln', s: '{n} blew through a hollow reed straight into the embers. A small fierce flame roared where it pointed.' },
  { k: 'tube', t: 'kiln', s: '{n} rolled wet clay round a stick and slid the stick out: a clay pipe that will not burn, even inside the fire.' },
  { k: 'bellows', t: 'kiln', s: '{n} tied a soft hide bag to a pipe and squeezed it. It breathes into the fire like a giant.' },
  { k: 'charcoal', t: 'kiln', s: '{n} buried burning wood under earth. Days later it came out black, light and clean: it burns hotter than wood, with no smoke.' },
  { k: 'smelt', t: 'kiln', s: '{n} dug in the ashes of the hottest fire anyone had made and found a lump of red metal where the green stone had been.' },
];
// A technique is only of use while someone alive can do it (b.skillMax is refreshed daily by skillStep)
const knows = (b, k) => OP_ALIAS[k] ? knows(b, OP_ALIAS[k]) : knowsFlag(b, k) && (!b.skillMax || k === 'none' || (b.skillMax[k] || 0) >= SKILL_MIN);
const SKILL_MIN = .15;
// ---------------------------------------------------------------- skills belong to people
// Whoever finds a technique can do it well. Others learn it from them at the fire gatherings, faster when
// the band is fed, warm, sheltered, safe and healthy. When the last person who knows it dies, it is lost.
function skillOf(p, k) { return (p.skills && p.skills[k]) || 0; }
function giveSkill(p, k, v) { p.skills = p.skills || {}; p.skills[k] = Math.max(p.skills[k] || 0, v); }
function skillKeys(b) { const ks = INSIGHTS.map(i => i.k).filter(k => knowsFlag(b, k)); if (typeof TASTE !== 'undefined') for (const f in TASTE) if (b.finds[f] && b.finds[f].known) ks.push('f:' + f); if (b.known.fireMade) ks.push('fire'); for (const t of b.techs || []) if (t.who && (typeof tqAccepted !== 'function' || tqAccepted(t))) ks.push('tq:' + t.id); return ks; }
function bestOf(b, k) { let best = null, v = 0; for (const p of b.people) if (skillOf(p, k) > v) { v = skillOf(p, k); best = p; } return [best, v]; }
function skillStep(R, b) {
  const prev = b.skillMax || {}, now = {};
  for (const p of b.people) for (const k in (p.skills || {})) now[k] = Math.max(now[k] || 0, p.skills[k]);
  for (const k in prev) if (!k.startsWith('f:') && prev[k] >= SKILL_MIN && !((now[k] || 0) >= SKILL_MIN)) {
    const name = k === 'fire' ? 'make fire' : techName0(k).toLowerCase();
    msg(R, `Nobody left alive knows how to ${name}. ${k === 'fire' ? 'Keep the fire burning, or find out again how to make it.' : 'It must be found again in the council.'}`, 'bad');
  }
  b.skillMax = now;
}
const techName0 = k => k.startsWith('f:') && TASTE[k.slice(2)] ? TASTE[k.slice(2)].know : k.startsWith('tq:') && typeof tqName === 'function' ? tqName(k) : (typeof SIGN_WAYS !== 'undefined' && SIGN_WAYS[k] && SIGN_WAYS[k].can) || (typeof TECH_EXTRA !== 'undefined' && TECH_EXTRA[k]) || (OPS[k] || JOINTS[k] || { name: k }).name;
// how well basic needs are met (0..1) and what that does to thinking and learning
function needsOf(R, b) {
  const pop = Math.max(1, b.people.length), health = b.people.reduce((a, p) => a + clamp(p.health, 0, 1), 0) / pop;
  const n = { food: clamp(b.fed, 0, 1), warmth: clamp(b.warm, 0, 1), shelter: clamp((b.shelter || 0) / pop, 0, 1), safety: 1 - clamp(b.harm || 0, 0, 1), health };
  n.all = n.food * .3 + n.warmth * .2 + n.shelter * .15 + n.safety * .15 + n.health * .2;
  n.music = typeof musicLevel === 'function' ? musicLevel(b) : 0; n.all = Math.min(1, n.all + .08 * n.music + ((b.feastUntil || 0) > (R ? R.day : 0) ? .1 : 0) + (typeof monumentPower === 'function' ? .05 * monumentPower(R, b) : 0)); // songs at the fire lift the mood
  n.m = clamp(.15 + 1.1 * (n.all - .35) / .55, .15, 1.25); // multiplier on new ideas, learning and talking things over
  return n;
}
// at a gathering the skilled show the others how; children and the well-fed learn fastest
function teachStep(R, b) {
  const m = (b.needs || needsOf(R, b)).m, fire = (b.fire.lit ? 1.3 : 1) * (typeof hasWise === 'function' && hasWise(b, 'story') ? 1.3 : 1) * (knows(b, 'paint') ? 1.25 : 1); // pictures on the rock help show the young how a hunt goes
  for (const k of skillKeys(b)) {
    const [t, tv] = bestOf(b, k); if (!t || tv < .5) continue;
    const learners = b.people.filter(p => p !== t && p.age >= 6 && skillOf(p, k) < tv - .05).sort((x, y) => skillOf(y, k) - skillOf(x, k) || R.rnd() - .5).slice(0, 2);
    if (!learners.length) continue;
    for (const p of learners) giveSkill(p, k, Math.min(tv - .05, skillOf(p, k) + .15 * m * fire * tv * (p.age < 16 ? 1.3 : 1)));
    b.taught = b.taught || {}; if (!b.taught[k]) { b.taught[k] = 1; msg(R, `At the gathering, ${nameOf(R, t)} showed ${learners.map(p => nameOf(R, p)).join(' and ')} how to ${k === 'fire' ? 'make fire' : techName0(k).toLowerCase()}.`, 'info'); }
  }
}
function knowInit(b) { b.know = { ops: {}, joints: { none: 1 }, food: {}, misc: {}, cross: false, who: {}, from: {}, order: [], sawFire: false }; b.ideas = []; b.talks = []; b.finds = {}; }
function insightStep(R, b, caps) {
  const n = adults(b); if (!n) return;
  const talk = councilPower(b); // more people and a fire = more ideas shared
  for (const ins of INSIGHTS) {
    if (knows(b, ins.k) || !ins.c(b, caps, R)) continue;
    if (R.rnd() < ins.p * talk * (ins.boost ? ins.boost(b) : 1)) {
      const p = someAdult(R, b), who = p ? nameOf(R, p) : 'Someone';
      if (ins.t === 'op') b.know.ops[ins.k] = 1; else if (ins.t === 'joint') b.know.joints[ins.k] = 1; else if (ins.t === 'food') b.know.food[ins.k] = 1; else b.know.cross = true;
      b.know.from[ins.k] = inspiredBy(b, ins.k, caps);
      b.know.who[ins.k] = who;
      msg(R, ins.s.replace('{n}', who) + (b.fire && b.fire.lit ? ' Everyone heard about it at the fire.' : ' Everyone heard about it that evening.'), 'good');
    }
  }
}
// all techniques the band could ever think of, to show how much is still unknown
function unknownCount(b) { return INSIGHTS.filter(i => !knows(b, i.k)).length + Object.keys(USES).filter(c => !knowsUse(b, c)).length; }
// the council: everyone who sits together in the evening. A fire keeps them talking longer.
function councilPower(b) { const n = adults(b); return Math.min(1.5, n / 9) * (b.fire.lit ? 1.5 : .8) * (1 + .12 * spiritCount(b) + (typeof hasWise === 'function' ? .15 * (hasWise(b, 'music') + hasWise(b, 'spirit')) : 0)) * (1 + .3 * (typeof musicLevel === 'function' ? musicLevel(b) : 0)) * (1 + .25 * (b.monuments && typeof monumentPower === 'function' ? monumentPower(null, b) : 0)) * (b.needs ? b.needs.m : 1) * (typeof hasFit === 'function' ? (hasFit(b, 'drum') ? 1.1 : 1) * (hasFit(b, 'post') ? 1.1 : 1) : 1); }
function spiritCount(b) { return ['paint', 'ornament', 'plumes', 'rhythm'].filter(k => knows(b, k)).length; }
function medCount(b) { return ['poultice', 'tea', 'bandage'].filter(k => knows(b, k)).length; }
// what led to a discovery, for the tech tree: materials and techniques it grew from, and the tool that made it possible
const PRE = { drag: ['pole', '@cut'], knapHeavy: ['pebble'], knapThin: ['knapHeavy', 'flint'], twist: ['grass'], point: ['stick', '@cut'], split: ['@cut'], rub: ['stick'], harden: ['point', '@fire'], lash: ['@cord'], wedge: ['split'], wedgeLash: ['lash', 'wedge'], cross: ['lash'], string: ['@cord', 'pole'], weave: ['reed'], scrape: ['hide', '@cut'], glue: ['resin', '@fire'], grind: ['pebble'], shapePot: ['clay'], fireClay: ['shapePot', '@fire'], smoke: ['@fire'], dry: [], pit: ['stick'], sow: ['stick'], seedmeal: ['seeds', 'pebble'], poultice: ['resin'], tea: ['f:willow'], bandage: ['bark'], paint: ['f:ochre'], ornament: ['bone', '@cord'], rhythm: ['stick'], hollow: ['@fire', '@cut'], bore: ['bone'], needle: ['bone', 'hide'], fishtrap: ['weave', '@cord'], fatBoil: ['bone', 'pebble', '@fire'], tar: ['birchbark', '@fire'], torch: ['stick', '@fire'] };
function inspiredBy(b, k, caps) {
  return (PRE[k] || []).map(x => x === '@cut' ? (caps.src && caps.src.cut) : x === '@cord' ? hasCord(b) : x === '@fire' ? 'fire' : x).filter(Boolean);
}
// how long food keeps: day by day at first, longer with each way of keeping it
function foodKeeping(R, b) {
  let r = .1; const m = []; // per tick: fresh food is gone in a day or so of play
  const kept = typeof keptFood === 'function' ? keptFood(b) : { dry: 0, smoke: 0 }, open = !b.fire.lit ? 1 : b.know.food.smoke ? .2 : .8; // what hangs beside a fire under a roof keeps longest
  r *= open + ((b.know.food.smoke ? .12 : .3) - open) * kept.smoke; if (kept.smoke >= .05) m.push('smoked beside the fire inside'); else if (b.fire.lit) m.push(b.know.food.smoke ? 'smoked over the fire' : 'cooked');
  if (kept.dry - kept.smoke >= .05) { r *= 1 - .25 * (kept.dry - kept.smoke); m.push('kept dry under a roof'); }
  if (b.know.food.dry && R.rainToday < 2 && R.T > 8) { r *= .45; m.push('dried in sun and wind'); }
  if (knownFind(b, 'salt')) { r *= .4; m.push('salted'); }
  if (R.dug[b.camp] || pitAt(b, b.camp)) { r *= .6; m.push('kept in a pit'); }
  if (((b.caps && b.caps.contain) || 0) >= 40) { r *= .8; m.push('kept in containers'); }
  const shut = vsKept(b); if (shut >= .08) { r *= 1 - .4 * shut; m.push('closed away in narrow jars'); }
  if (R.T < 0) { r *= .4; m.push('frozen by the cold'); }
  return { r, m };
}

// ---------------------------------------------------------------- ideas people propose
const NEEDS = { dig: 1.3, cut: 1.3, pierce: 1, throw: 1.2, fire: 1.5, contain: 1, bind: 1.1, chop: 1, net: .8, scrape: .6, launch: .7, cover: .8 };
function randomDesign(R, b, mats) {
  const np = 1 + Math.floor(R.rnd() * 3), parts = [], joints = [];
  const jks = Object.keys(b.know.joints);
  for (let k = 0; k < np; k++) {
    const src = mats[Math.floor(R.rnd() * mats.length)], base = itemProps(b, src);
    const ops = Object.keys(b.know.ops).filter(o => opApplies(OPS[o], base) && opOk(b, o, b.caps || bestCaps(b))[0] && R.rnd() < .45);
    // an order that makes sense: shaping before hardening or firing
    ops.sort((x, y) => (x === 'harden' || x === 'fireClay') - (y === 'harden' || y === 'fireClay'));
    parts.push({ src, ops }); if (k) joints.push(jks[Math.floor(R.rnd() * jks.length)]);
  }
  return { parts, joints, cross: np > 1 && b.know.cross && R.rnd() < .35 };
}
function proposeIdea(R, b) {
  const caps = b.caps || bestCaps(b);
  const mats = Object.keys(b.items).filter(k => (b.items[k] || 0) >= 1 && (RAW[k] || b.designs[k]));
  if (!mats.length) return null;
  const owned = new Set(Object.values(b.designs).map(d => JSON.stringify(d.design)));
  b.ideas.forEach(i => owned.add(JSON.stringify(i.design)));
  let best = null, bs = 6;
  for (let t = 0; t < 80; t++) {
    const d = randomDesign(R, b, mats), key = JSON.stringify(d); if (owned.has(key)) continue;
    if (d.parts.length === 1 && !d.parts[0].ops.length) continue; // a bare material is not an idea
    const ev = evaluate(b, d); if (ev.flaws.length) continue;
    let sc = 0, top = null, tv = 0;
    for (const c in ev.caps) { const gain = (ev.caps[c] - (caps[c] || 0)) * (NEEDS[c] || .4); if (gain > 0) { sc += gain; if (gain > tv) { tv = gain; top = c; } } }
    sc -= ev.days * 2 + d.parts.length; // simpler ideas win
    if (b.ideas.some(i => i.cap === top && i.v >= ev.caps[top])) continue; // someone already suggested something as good
    if (sc > bs && top) { bs = sc; best = { design: d, cap: top, v: ev.caps[top] }; }
  }
  if (!best) return null;
  const p = someAdult(R, b); best.who = p ? nameOf(R, p) : 'Someone'; best.day = R.day;
  return best;
}
const CAP_WHY = { dig: 'digging up roots and clay', cut: 'cutting bark and meat', pierce: 'spearing fish and game', throw: 'hunting from a distance', fire: 'making fire', contain: 'carrying food home', bind: 'tying things together', chop: 'chopping wood', net: 'catching fish', scrape: 'cleaning hides', launch: 'shooting', cover: 'keeping the rain off', pound: 'pounding', hammer: 'breaking stones' };
function ideaStep(R, b) {
  b.ideas = b.ideas.filter(i => R.day - i.day < 120); // ideas nobody took up are forgotten
  if (b.ideas.length >= 3) return;
  if (R.rnd() < .04 * councilPower(b)) { const i = proposeIdea(R, b); if (i) { b.ideas.push(i); msg(R, `${i.who} has an idea that could help with ${CAP_WHY[i.cap] || CAPS[i.cap].toLowerCase()}.`, 'info'); } }
}
// ---------------------------------------------------------------- talking a design over before building it
function talkDays(design, proposed) { const ops = design.parts.reduce((a, p) => a + p.ops.length, 0); return (.6 + design.parts.length * .4 + ops * .25 + (design.cross ? .3 : 0)) * (proposed ? .6 : 1); }
function talkStep(R, b) {
  if (!b.talks.length) return;
  const rate = councilPower(b) * .8; // evenings, round the fire if there is one
  const t = b.talks[0]; t.left -= rate;
  if (t.left <= 0) {
    b.talks.shift(); const d = b.designs[t.key]; if (!d) return; d.agreed = true; for (const p of d.design.parts) learnUse(R, b, p.src);
    if (t.repeat) b.queue.push({ key: t.key, repeat: t.repeat }); d.keep = Math.max(d.keep || 0, 1);
    msg(R, `After talking it over, the band agreed how to make "${d.name}". ${b.jobs.craft ? 'The makers have started.' : 'Nobody is assigned to make things yet.'}`, 'good');
  }
}

// ---------------------------------------------------------------- unknown finds
// Each find has a look (all you see at first) and hidden truths that tests reveal.
const FINDS = {
  ochre:   { look: 'Crumbly red earth', src: 'stony', C: 0, col: '#a8432a', tests: { taste: 'Gritty and earthy. Nothing else happens.', rub: 'It stains skin a deep red that does not wash off easily.', fire: 'It darkens to a richer red.', strike: 'It just crumbles to powder.', soak: 'It turns the water red, then settles.' }, key: 'rub', use: 'Red paint for skin and hides.' },
  pyrite:  { look: 'Heavy brassy stone', src: 'stony', C: 0, col: '#b9a04a', tests: { taste: 'Metallic and nasty. Nothing happens.', rub: 'It leaves a dark smear.', fire: 'It stinks like rotten eggs.', strike: 'Struck with flint it throws bright hot sparks! Against a soft river stone, only a few weak ones.', soak: 'Nothing happens.' }, key: 'strike', use: 'Struck on flint it throws sparks into tinder: a way to make fire.' },
  fungus:  { look: 'Hoof-shaped tree fungus', src: 'forest', C: .00005, col: '#7a6248', tests: { taste: 'Like chewing old wood.', rub: 'Its inside is soft and felty.', fire: 'An ember on it smoulders for hours and does not go out.', strike: 'Nothing happens.', soak: 'It soaks up water like a sponge.' }, key: 'fire', use: 'The best tinder, and it carries a glowing ember for a day when camp moves.' },
  redberry: { look: 'Shiny red berries', src: 'forest', C: .00002, food: true, col: '#c4202a', poison: .35, tests: { taste: 'Bitter. The taster vomits all night.', rub: 'Nothing happens.', fire: 'They burst and hiss.', strike: 'They squash.', soak: 'They float.' }, key: 'taste', use: 'Poisonous: foragers now leave them alone.' },
  blueberry: { look: 'Dusky blue berries', src: 'open', C: .00002, food: true, col: '#3a4a8a', tests: { taste: 'Sweet. The taster asks for more and stays well.', rub: 'They stain blue.', fire: 'They burst and hiss.', strike: 'They squash.', soak: 'They float.' }, key: 'taste', use: 'Good food: foragers gather them in summer and autumn.', bonus: .12, seasons: [1, 2] },
  palecap: { look: 'Pale white mushroom', src: 'forest', C: .00003, food: true, col: '#e8e4d8', poison: .75, tests: { taste: 'Mild and pleasant... then, a day later, terrible cramps.', rub: 'Nothing happens.', fire: 'It shrivels.', strike: 'It squashes.', soak: 'Nothing happens.' }, key: 'taste', use: 'Deadly: foragers now leave it alone.' },
  browncap: { look: 'Brown fleshy mushroom', src: 'forest', C: .00003, food: true, col: '#8a5a32', tests: { taste: 'Nutty and filling. The taster is fine.', rub: 'Nothing happens.', fire: 'It roasts and smells good.', strike: 'It squashes.', soak: 'Nothing happens.' }, key: 'taste', use: 'Good food: foragers gather them in autumn.', bonus: .1, seasons: [2] },
  willow:  { look: 'Bitter bark from riverside trees', src: 'wet', C: .00004, col: '#9a8a5a', tests: { taste: 'Very bitter. The taster\'s aching tooth eases.', rub: 'Nothing happens.', fire: 'It burns.', strike: 'Nothing happens.', soak: 'The water turns bitter.' }, key: 'taste', use: 'A medicine: the sick and injured recover faster.' },
  malachite: { look: 'Green banded stone', src: 'stony', C: 0, col: '#3f9a6a', tests: { taste: 'Bitter and metallic. The taster spits it out.', rub: 'It leaves a green streak, like crushed leaves that never fade.', fire: 'In the campfire it only turns black.', strike: 'It breaks easily; inside it is banded in greens.', soak: 'Nothing happens.' }, key: 'rub', use: 'A green colour, and maybe more: in a very hot, smoky fire something might come out of it.', mineral: true },
  salt:    { look: 'White crust on rocks', src: 'stony', C: 0, col: '#f0eee6', tests: { taste: 'Sharply salty. Meat rubbed with it stops smelling.', rub: 'It stings small cuts.', fire: 'It crackles.', strike: 'It crumbles.', soak: 'It vanishes into the water.' }, key: 'taste', use: 'Rubbed into food it keeps much longer.' },
};
const TESTS = { taste: 'Taste it', rub: 'Rub it on skin', fire: 'Put it in the fire', strike: 'Strike it against stone', soak: 'Soak it in water' };
// the nearest place a find comes from: a real spot (sources.js), or the right kind of ground in old worlds
function findNear(R, from, f) { return typeof srcNear === 'function' ? srcNear(R, from, 'f:' + f, 8) : nearestSrc(R, from, FINDS[f].src, 8); }
function findStep(R, b) {
  // foragers sometimes come back with something nobody recognises
  const s = seasonOf(R);
  for (let k = 0; k < b.jobs.forage; k++) {
    if (R.rnd() > .03) continue;
    const keys = Object.keys(FINDS).filter(f => findNear(R, b.camp, f)[0] >= 0 && !(FINDS[f].seasons && !FINDS[f].seasons.includes(s)) && !(FINDS[f].food && b.finds[f] && (b.finds[f].known || b.finds[f].shun)));
    if (!keys.length) continue;
    const f = keys[Math.floor(R.rnd() * keys.length)], F = FINDS[f];
    const n = 1 + Math.floor(R.rnd() * 3), c = F.C * n;
    if (c > b.foodC) continue; // organic finds are part of what was foraged
    if (typeof srcUse === 'function') srcUse(R, findNear(R, b.camp, f)[0], 'f:' + f, n); // it came from that ochre scar, that berry patch
    takeFood(b, c); b.C += c; // carbon stays with the band, moved from food to the find
    const e = b.finds[f] || (b.finds[f] = { n: 0, tests: {}, known: false, day: R.day });
    e.n += n; e.C = (e.C || 0) + c;
    if (!e.seen) { e.seen = true; const p = someAdult(R, b); msg(R, `${p ? nameOf(R, p) : 'A forager'} brought back something nobody knows: ${F.look.toLowerCase()}.`, 'info'); }
  }
  // once a stone find is understood, gatherers pick it up when they pass the right ground
  for (const f in b.finds) { const F = FINDS[f], e = b.finds[f]; if (!e.known || F.food || F.C || !b.jobs.gather) continue;
    if (R.rnd() < .05 * b.jobs.gather) { const [i] = findNear(R, b.camp, f); if (i >= 0) { e.n += 1; if (typeof srcUse === 'function') srcUse(R, i, 'f:' + f, 1); } } }
  // until people know better, poisonous finds get eaten by mistake
  for (const f in b.finds) {
    const F = FINDS[f], e = b.finds[f]; if (!F.poison || e.shun || !b.jobs.forage) continue;
    if (R.rnd() < .006) { const p = someAdult(R, b); if (p && !tsAvoid(b, p, f)) { p.health -= F.poison * .4; e.ill = (e.ill || 0) + 1; const nm = nameOf(R, p);
      if (e.ill >= 3 || e.known) { const had = e.known; tsLearn(R, b, p, f); if (!had) msg(R, `${nm} fell ill again after eating ${F.look.toLowerCase()}. The band learned the hard way: ${F.use}`, 'warn'); }
      if (e.ill < 3 || e.who !== nm) msg(R, `${nm} fell ill after eating ${F.look.toLowerCase()} while foraging.`, 'bad'); } }
  }
}
function useFind(R, b, f, n) { const e = b.finds[f]; if (!e || e.n < n) return 0; const c = e.n ? e.C * n / e.n : 0; e.n -= n; e.C -= c; b.C -= c; R.co2[airOf(R, b.camp)] += c; return n; } // used up: any carbon returns to the air
const knownFind = (b, f, min = 1) => b.finds && b.finds[f] && b.finds[f].known && b.finds[f].n >= min;
function findLabel(b, f) { const e = b.finds[f]; return e && e.known ? FINDS[f].look + ' (' + FINDS[f].use.split(':')[0].split('.')[0].toLowerCase() + ')' : FINDS[f].look; }

// ---------------------------------------------------------------- how the average person looks
function clothing(b) {
  let cloak = 0, mat = 0, raw = b.items.hide || 0, cord = 0, bone = b.items.bone || 0; const plumes = [];
  for (const k in b.designs) { const n = b.items[k] || 0, p = b.designs[k].props, pc = b.designs[k].piece; if (!n) continue; if (pc && pc.kind === 'plumes') for (let q = 0; q < Math.floor(n); q++) plumes.push(pc.n || 1); if (p.wear) continue; if (p.scraped) cloak += n; else if (p.cover >= .7 && p.cls !== 'tool') mat += n; if (p.isCord) cord += n; }
  const pop = Math.max(1, b.people.length);
  const out = gmOutfits(b), sewn = out.filter(o => o.keys.length).length, warmS = out.reduce((a, o) => a + o.warm, 0);
  const clothed = Math.min(1, (warmS + cloak + mat * .7 + raw * .4) / pop);
  return { out, plumes, sewn: Math.min(1, sewn / pop), tight: Math.min(1, warmS / pop), cloak: Math.min(1, cloak / pop), mat: Math.min(1, mat / pop), raw: Math.min(1, raw / pop), cord: cord > 0, bone: bone >= 3, clothed, grass: (b.items.grass || 0) + (b.items.bark || 0) >= pop * .5 };
}
function looksLine(b) {
  const c = clothing(b), bits = [];
  const thin = b.fed < .85 ? 'thin and hungry-eyed' : b.fed > .97 ? 'well fed' : 'lean';
  bits.push(thin);
  if (c.sewn > .5) bits.push('in sewn clothes that fit close'); else if (c.sewn > 0) bits.push('a few wear sewn clothes');
  if (c.cloak > .5) bits.push('wrapped in a scraped hide cloak'); else if (c.cloak > 0) bits.push('a few wear scraped hide cloaks');
  if (c.mat > .3) bits.push('a woven cape or skirt');
  if (c.raw > .3 && c.cloak < .5) bits.push('stiff, smelly raw hides over the shoulders');
  if (c.clothed < .2) bits.push(c.grass ? 'little more than a grass skirt' : 'almost naked');
  if (knownFind(b, 'ochre')) bits.push('red ochre on the face');
  if (c.bone) bits.push('a bone necklace');
  if (c.plumes.length) bits.push('feathers in the hair');
  if (c.cord) bits.push('hair tied back with cord');
  const caps = b.caps || {}; const tool = caps.src && (caps.src.throw || caps.src.pierce || caps.src.chop || caps.src.cut || caps.src.dig);
  if (tool) bits.push('carries a ' + b.designs[tool].name);
  return bits.join(', ') + '.';
}
if (typeof module !== 'undefined') module.exports = { INSIGHTS, FINDS };

// ---------------------------------------------------------------- experiments: the player nudges the band
// Nothing is discovered by itself. You pick materials and a plain action; if it reveals
// something, a member of the band gets the credit, as if they had thought of it.
// ---------------------------------------------------------------- uses: a stone is just a stone until someone thinks of hitting with it
// Each use is a concept the band invents once, from one material; after that every object good at it counts,
// and it grows into a lineage (stone hammer -> hafted hammer -> ... -> a mill is an elaborated stone).
const USES = {
  pound: { verb: 'useHit', name: 'Hitting with things', short: 'hammer', s: '{n} picked up {m} and cracked a nut open with it. Now everyone sees a hammer in it.' },
  throw: { verb: 'useThrow', name: 'Throwing things', short: 'thrown weapon', s: '{n} threw {m} at a bird and knocked it down. Things can strike from afar.' },
  dig:   { verb: 'useDig', name: 'Digging with things', short: 'digging tool', s: '{n} dug for roots with {m}, deeper than fingers ever could.' },
  cut:   { verb: 'useCut', name: 'Cutting with things', short: 'cutting edge', s: '{n} drew {m} across a hide and it parted. An edge is a cutter.' },
  pierce:{ verb: 'useStab', name: 'Stabbing with things', short: 'stabbing weapon', s: '{n} stabbed at a fish with {m}. A point goes in.' },
  chop:  { verb: 'useChop', name: 'Chopping with things', short: 'chopper', s: '{n} swung {m} at a branch, again and again, until it fell.' },
  contain: { verb: 'useCarry', name: 'Carrying things in things', short: 'container', s: '{n} gathered berries into {m} instead of a fist. More comes home.' },
  cover: { verb: 'useCover', name: 'Covering with things', short: 'cover', s: '{n} pulled {m} over their shoulders against the wind. Warm, and dry.' },
  bind:  { verb: 'useTie', name: 'Tying things', short: 'binding', s: '{n} tied a bundle of sticks with {m}. It held them all together.' },
  build: { verb: 'useBuild', name: 'Building with things', short: 'building', s: '{n} piled up {m} into a ring around the hearth. Things can be built.' },
};
const USE_OF_VERB = Object.fromEntries(Object.entries(USES).map(([c, u]) => [u.verb, c]));
// which uses come with other knowledge: fire with the fire drill, launching with the bow, nets with weaving
const USE_VIA = { music: 'rhythm', blow: 'draft', adorn: 'ornament', fire: 'rub', launch: 'string', shot: 'string', net: 'weave', hammer: 'pound' };
function knowsUse(b, cap) { if (cap === 'keep' || cap === 'serve' || cap === 'sew' || cap === 'wear' || cap === 'haul' || cap === 'trap' || cap === 'light') return true; /* whoever has made one sees it */ if (cap === 'contain' && Object.values(b.designs).some(d => d.piece && (d.piece.vs && d.piece.vs.m === 'weave' || d.piece.kind === 'bag'))) return true; /* woven to hold things */ if (cap === 'adorn' && knows(b, 'plumes')) return true; if (cap === 'music') return knows(b, 'rhythm') || knows(b, 'bore'); if (USE_VIA[cap]) return cap === 'hammer' ? knowsUse(b, 'pound') : knows(b, USE_VIA[cap]); return !!(b.uses && b.uses[cap]); }
// what a thing could do if anyone had the idea (a lone, unshaped piece)
// what an unworked piece is naturally good for, beyond what the workbench physics gives a lone part
const NATURAL = { pebble: { throw: 30 }, flint: { throw: 25, cut: 15, chop: 10 }, stick: { throw: 12, dig: 20, pierce: 10 }, pole: { dig: 25, pierce: 15 }, bone: { throw: 12, dig: 15, pierce: 12 },
  hide: { contain: 25, cover: 50 }, bark: { contain: 15, bind: 25 }, grass: { bind: 12 }, sinew: { bind: 40 }, reed: { bind: 8 } };
function rawUseValue(b, k, cap) {
  if (cap === 'build') { const p = expProps(b, k); return p && ['stone', 'wood', 'clay'].includes(p.cls) ? 40 : 0; }
  if (b.designs[k]) return (b.designs[k].props.caps || {})[cap] || 0;
  if (!RAW[k]) return 0; const ev = evaluate(b, { parts: [{ src: k, ops: [] }], joints: [], cross: false }); return Math.max((ev.caps || {})[cap] || 0, (NATURAL[k] || {})[cap] || 0);
}
const VERBS = {
  strike: { name: 'Strike hard against', two: true },
  glance: { name: 'Strike with glancing blows against', two: true },
  rub:    { name: 'Rub hard against', two: true },
  scrape: { name: 'Scrape with', two: true },
  press:  { name: 'Work into the end of', two: true },
  push:   { name: 'Push into', two: true },
  wrap:   { name: 'Wrap around', two: true },
  across: { name: 'Tie across the end of', two: true },
  bend:   { name: 'Bend, and tie the ends with', two: true },
  twist:  { name: 'Roll and twist', two: false },
  weave:  { name: 'Pass over and under itself', two: false },
  pinch:  { name: 'Pinch and press into shape', two: false },
  fire:   { name: 'Hold in the fire', two: false },
  sun:    { name: 'Lay out in the sun and wind', two: false },
  thread: { name: 'Thread onto', two: true },
  smear:  { name: 'Smear into a cut', two: false },
  soak:   { name: 'Soak in water and drink', two: false },
  blow:   { name: 'Blow into the embers with', two: false },
  bury:   { name: 'Bury in embers under earth', two: false },
  useHit:   { name: 'Hit things with it', two: false, use: true },
  useThrow: { name: 'Throw it at something', two: false, use: true },
  useDig:   { name: 'Dig with it', two: false, use: true },
  useCut:   { name: 'Cut with it', two: false, use: true },
  useStab:  { name: 'Stab with it', two: false, use: true },
  useChop:  { name: 'Chop with it', two: false, use: true },
  useCarry: { name: 'Carry things in it', two: false, use: true },
  useCover: { name: 'Cover yourself with it', two: false, use: true },
  useTie:   { name: 'Tie things with it', two: false, use: true },
  useBuild: { name: 'Pile up and build with it', two: false, use: true },
};
function expProps(b, k) { if (k.startsWith('food:')) return { cls: 'food', food: k.slice(5), name: FOODS[k.slice(5)].name }; if (k.startsWith('f:')) return { cls: 'find', find: k.slice(2), name: FINDS[k.slice(2)].look }; const p = itemProps(b, k); if (!p) return null; p.cut = (p.caps && p.caps.cut) || (p.edge ? p.edge * 60 : 0); return p; }
function expHas(b, k) { if (k.startsWith('f:')) { const e = b.finds[k.slice(2)]; return !!e && e.n >= 1; } return k.startsWith('food:') ? (b.food[k.slice(5)] || 0) > 1e-6 : (b.items[k] || 0) >= 1; }
function expMaterials(b) { const l = Object.keys(b.items).filter(k => (b.items[k] || 0) >= 1 && ((RAW[k] && matState(b, k) >= 2) || b.designs[k])); for (const k in b.food) if (b.food[k] > 1e-6) l.push('food:' + k); for (const f in b.finds) if (b.finds[f].n >= 1) l.push('f:' + f); return l; }
const stoneLike = p => p && p.cls === 'stone';
const woodLike = p => p && (p.cls === 'wood' || p.cls === 'bone');
// returns [technique found or null, what happened]
function judge(b, R, v, a, c) {
  const A = expProps(b, a), C = c ? expProps(b, c) : null, either = f => (f(A, C) ? [A, C] : C && f(C, A) ? [C, A] : null);
  const sharp = p => p && p.cut >= 10;
  if (USE_OF_VERB[v]) { const cap = USE_OF_VERB[v], val = rawUseValue(b, a, cap);
    if (knowsUse(b, cap)) return [null, `They already know ${USES[cap].name.toLowerCase()}. ${val >= 8 ? 'This one works too.' : 'This one is poor at it.'}`];
    if (val >= 8) return ['use:' + cap, ''];
    return [null, { pound: 'It is too soft or light to hit anything with.', throw: 'It flutters or falls short. Something heavier and compact would fly.', dig: 'It bends or breaks in the soil. Something stiff and long would dig.', cut: 'It has no edge. Maybe a stone could be broken to give one.', pierce: 'It has no point to go in.', chop: 'Too light, or no edge to bite.', contain: 'Nothing stays in it.', cover: 'It is too small or stiff to wrap around anyone.', bind: 'It snaps or will not bend round. Something long and pliant would tie.', build: 'It will not stack or stand up.' }[cap] || 'Nothing comes of it.']; }
  switch (v) {
    case 'strike': if (A.cls === 'wood' && C && C.cls === 'wood') return knows(b, 'rhythm') ? [null, 'Tock, tock. Everyone knows the song now.'] : ['rhythm', ''];
      if (stoneLike(A) && stoneLike(C)) return knows(b, 'knapHeavy') ? [null, 'Chips fly off, as expected.'] : ['knapHeavy', '']; if (stoneLike(A) || stoneLike(C)) return [null, 'The softer one just gets dented.']; return [null, 'A dull thud. Nothing breaks.'];
    case 'glance': if (!(stoneLike(A) && stoneLike(C))) return [null, 'That does nothing useful.']; if (!knows(b, 'knapHeavy')) return [null, 'The stone skids off. Maybe first find out how stones break at all.']; if (a !== 'flint' && c !== 'flint') return [null, 'Cobbles only crumble. A glassier stone might peel instead.']; return knows(b, 'knapThin') ? [null, 'More thin flakes. You know this already.'] : ['knapThin', ''];
    case 'rub': { if (woodLike(A) && woodLike(C) && A.cls === 'wood' && C.cls === 'wood') return knows(b, 'rub') ? [null, 'Warm again. You know this.'] : ['rub', ''];
      if (either((x, y) => x.cls === 'seed' && y.cls === 'stone')) return knows(b, 'seedmeal') ? [null, 'More meal. You know this.'] : ['seedmeal', ''];
      if (either((x, y) => x.find === 'ochre' && (y.cls === 'stone' || y.cls === 'hide'))) return knows(b, 'paint') ? [null, 'Red marks again. You know this.'] : ['paint', ''];
      const g = either((x, y) => (x.cls === 'bone' || x.cls === 'stone') && y.cls === 'stone'); if (g) return knows(b, 'grind') ? [null, 'Smoother. You know this.'] : ['grind', ''];
      return [null, 'Nothing much happens.']; }
    case 'scrape': { const w = either((x, y) => woodLike(x) && sharp(y)); if (w) return knows(b, 'point') ? [null, 'Shavings curl off. You know this.'] : ['point', ''];
      const h = either((x, y) => x.cls === 'hide' && sharp(y)); if (h) return knows(b, 'scrape') ? [null, 'Clean hide. You know this.'] : ['scrape', ''];
      if (either((x, y) => woodLike(x) || x.cls === 'hide')) return [null, 'It only bruises the surface. Something with a sharp edge would cut.'];
      return [null, 'Nothing comes of it.']; }
    case 'press': { if (sharp(A) && woodLike(C)) return knows(b, 'split') ? [null, 'It splits again. You know this.'] : ['split', '']; if (woodLike(C)) return [null, 'It will not go in. It needs a sharp edge.']; return [null, 'Nothing.']; }
    case 'push': { if (!woodLike(C)) return [null, 'There is nothing to push it into.']; if (!C.slot) return [null, knows(b, 'split') ? 'It will not go in. Split the end first.' : 'It will not go in. If only the end were open.']; return knows(b, 'wedge') ? [null, 'It sits in the split. You know this.'] : ['wedge', '']; }
    case 'wrap': { if (A && A.cls === 'clay' && C && woodLike(C)) return knows(b, 'tube') ? [null, 'Another clay pipe. You know this.'] : ['tube', ''];
      if (A && A.cls === 'clay') return [null, 'It sticks to itself. Wrapped round something long and slid off, it might leave a hollow.'];
      if (A && (a === 'bark' || A.cls === 'hide' || A.scraped) && !A.isCord) return knows(b, 'bandage') ? [null, 'A neat wrapping. You know this: it binds wounds.'] : ['bandage', ''];
      if (!A || !A.isCord) return [null, 'Too stiff to wrap around anything. Something long and thin and bendy might.']; if (C && C.slot && knows(b, 'lash') && knows(b, 'wedge') && !knows(b, 'wedgeLash')) return ['wedgeLash', '']; return knows(b, 'lash') ? [null, 'It holds. You know this.'] : ['lash', '']; }
    case 'across': { if (!knows(b, 'lash')) return [null, 'There is no way to make it stay. Something to tie with first.']; if (!hasCord(b)) return [null, 'You need a cord to tie with.']; if (stoneLike(A) && woodLike(C)) return knows(b, 'cross') ? [null, 'A head across a handle. You know this.'] : ['cross', '']; return [null, 'It flops about. A heavy stone across a stick might be more interesting.']; }
    case 'bend': { if (!(A && A.cls === 'wood' && (A.flex || 0) >= .3)) return [null, 'It does not bend, it breaks.']; if (!(C && C.isCord)) return [null, 'It springs back. Something to tie the ends with would hold the bend.']; return knows(b, 'string') ? [null, 'It twangs. You know this.'] : ['string', '']; }
    case 'twist': { if (A && (A.cls === 'fiber' || A.cls === 'reed') && !A.isCord) return knows(b, 'twist') ? [null, 'More cord. You know this.'] : ['twist', '']; return [null, 'It does not twist into anything.']; }
    case 'weave': { if (A && (A.cls === 'reed' || A.isCord || A.cls === 'fiber')) return knows(b, 'weave') ? [null, 'A flat sheet. You know this.'] : ['weave', '']; return [null, 'It is too stiff.']; }
    case 'pinch': { if (A && A.cls === 'clay') return knows(b, 'shapePot') ? [null, 'A little bowl. You know this.'] : ['shapePot', '']; return [null, 'It will not take a shape.']; }
    case 'fire': { if (!b.fire.lit) return [null, 'You have no fire to hold it in.'];
      if (A.cls === 'food') return knows(b, 'smoke') ? [null, 'Smoked. You know this.'] : ['smoke', ''];
      if (A.cls === 'wood' && A.point) return knows(b, 'harden') ? [null, 'Hardened. You know this.'] : ['harden', ''];
      if (A.cls === 'wood') return [null, 'It just burns. A thin pointed end might come out different.'];
      if (A.cls === 'clay') return !knows(b, 'shapePot') ? [null, 'The lump cracks apart. Maybe give it a shape first.'] : knows(b, 'fireClay') ? [null, 'Hard as stone. You know this.'] : [null, 'It comes out crumbly and soft again in water. An open fire is not hot enough for clay (about 550 °C; it needs 600 °C or more). Hold the heat in and push air through: design a fire pit or kiln.'];
      if (A.find === 'malachite') return [null, knows(b, 'smelt') ? 'Copper comes out of it in a hot, charcoal-filled kiln. You know this.' : 'It turns black and nothing more. Something much hotter, packed in glowing charcoal with little fresh air, might pull something out of it.'];
      if (A.cls === 'resin') return knows(b, 'glue') ? [null, 'Runny glue. You know this.'] : ['glue', ''];
      return [null, 'It blackens. Nothing else.']; }
    case 'blow': { if (!b.fire.lit) return [null, 'There are no embers to blow on. First have a fire.'];
      if (!knows(b, 'draft')) return ['draft', ''];
      if (A && A.cls === 'reed') return knows(b, 'blowpipe') ? [null, 'The reed glows at the tip. You know this.'] : ['blowpipe', ''];
      if (A && (A.scraped || A.cls === 'hide')) { if (!(knows(b, 'blowpipe') || knows(b, 'tube'))) return [null, 'The air puffs out everywhere. If it went through a pipe it would go where you want.']; if (!A.scraped) return [null, 'Raw hide is stiff and stinks. Scraped soft, it might squeeze like a bag.']; return knows(b, 'bellows') ? [null, 'It breathes into the fire. You know this.'] : ['bellows', '']; }
      if (A && A.isTube) return [null, 'Air through the clay pipe goes deep into the fire. Build it into a kiln.'];
      return [null, 'The embers glow brighter, then fade. A hollow stem would aim the breath.']; }
    case 'bury': { if (!b.fire.lit) return [null, 'There are no embers to bury it in.'];
      if (A && (a === 'log' || a === 'stick' || a === 'pole')) return knows(b, 'charcoal') ? [null, 'Black, light charcoal. You know this.'] : ['charcoal', ''];
      if (A && A.cls === 'clay') return [null, 'It comes out a little harder, but not much. Buried embers are not hot enough for clay.'];
      return [null, 'It comes out hot and dirty.']; }
    case 'sun': { if (A.cls !== 'food') return [null, A.cls === 'clay' ? 'It dries and cracks.' : 'It just dries.']; if (R.T < 8 || R.rainToday > 2) return [null, 'Too cold and damp: it goes mouldy. Try on a warm dry day.']; return knows(b, 'dry') ? [null, 'Dried. You know this.'] : ['dry', '']; }
    case 'thread': { if (A && A.cls === 'bone' && C && C.isCord) return knows(b, 'ornament') ? [null, 'Another necklace. You know this.'] : ['ornament', '']; if (A && A.cls === 'bone') return [null, 'There is nothing to thread it onto. A cord would do.']; return [null, 'It will not thread.']; }
    case 'smear': { if (A && A.cls === 'resin') return knows(b, 'poultice') ? [null, 'Clean and closed. You know this.'] : ['poultice', '']; if (A && A.find) return [null, A.find === 'willow' ? 'It eases the sting a little. Maybe it works better from the inside.' : 'It does nothing for the cut.']; return [null, 'It only makes the cut dirty.']; }
    case 'soak': { if (A && A.find === 'willow') return knows(b, 'tea') ? [null, 'Bitter tea. You know this.'] : ['tea', '']; if (A && A.food || (A && A.find && FINDS[A.find].poison)) return [null, 'The drinker feels sick. Careful.']; return [null, 'Just wet.']; }
  }
  return [null, 'Nothing.'];
}
// show and tell: the band passes a new sample around and imagines uses for it (costs one evening try)
function discussSample(R, b, k) { const r = examineThing(R, b, k); return r.ok ? { ok: true, text: 'The council looked at it together.' } : r; }
function discussSampleOld(R, b, k) {
  const i = (b.samples || []).findIndex(x => x.k === k); if (i < 0 || matState(b, k) !== 1) return { ok: false, text: 'Nothing new to look at.' };
  if ((b.tries || 0) <= 0) return { ok: false, text: 'Nobody has the energy for it until the band gathers again.' };
  b.tries--; b.samples.splice(i, 1); b.mats[k] = 2; const S = SAMPLE[k], p = someAdult(R, b), who = p ? nameOf(R, p) : 'Someone';
  const text = `They passed ${S.look} around the circle. ${S.saw}${S.hint ? ' ' + who + ' wonders: ' + S.hint.charAt(0).toLowerCase() + S.hint.slice(1) : ''}`;
  msg(R, `The band talked over ${RAW[k].name.toLowerCase()}. It can now be used in the council.`, 'info'); return { ok: true, text };
}
// After a discovery the band wants to see it work before talking about anything new.
// Tools, shaping steps and joints must be used in something the makers have built; food, medicine and
// spirit ideas are put into practice over a few days.
const usesTech = (d, k) => d.design.parts.some(p => p.ops.includes(k)) || d.design.joints.includes(k) || (k === 'cross' && d.design.cross);
const PRACTICE_DAYS = 4;
function pendingState(R, b) {
  const P = b.pending; if (!P) return null;
  if (['op', 'joint', 'cross'].includes(P.t)) {
    const ds = Object.entries(b.designs).filter(([, d]) => usesTech(d, P.k));
    const built = ds.find(([, d]) => d.made);
    return { build: true, done: !!built, ds, built };
  }
  if (P.t === 'kiln') return { kiln: true, done: kilnPutToUse(b, P.k) };
  const need = P.t === 'use' ? 2 : PRACTICE_DAYS;
  return { build: false, done: R.day - P.day >= need, left: Math.max(0, need - (R.day - P.day)) };
}
const ASIDE_DAYS = 12, FADE_DAYS = 45;
function pendingStep(R, b) {
  const st = pendingState(R, b); if (!st) return;
  if (!st.done && R.day - b.pending.day >= FADE_DAYS) { // nobody managed to build it: the band moves on, the idea is not forgotten
    msg(R, `Nobody has managed to use ${b.pending.who}'s idea yet. The band sets it aside for now and is ready to talk about other things.`, 'info'); b.pending = null; b.nextMeet = nextDusk(R); return; }
  if (!st.done) return;
  const P = b.pending; b.pending = null; b.nextMeet = nextDusk(R); // they gather tonight to celebrate, and to talk about what is next
  msg(R, st.kiln ? `The fire builders put ${P.who}'s idea to work. The band is ready to talk about something new.` : st.build ? `The makers finished ${st.built[1].name}, the first thing made with ${P.who}'s idea. The band is ready to talk about something new.` : `${P.who}'s idea is now part of everyday life. The band is ready to talk about something new.`, 'good');
}
function itemName0(b, k) { if (k.startsWith('sd:')) return sowName(k); if (k.startsWith('food:')) return FOODS[k.slice(5)].name; if (k.startsWith('f:')) return FINDS[k.slice(2)].look; return RAW[k] ? RAW[k].name : b.designs[k] ? b.designs[k].name : MADE.cov[k] ? MADE.cov[k].name : (MADE.fit[k] || {}).of || k; }
// tools and the ways of making them are now seen at work and worked out on the making bench, not combined here
const BENCH_TECH = new Set(['knapHeavy', 'knapThin', 'point', 'split', 'rub', 'harden', 'lash', 'wedge', 'wedgeLash', 'cross', 'string', 'weave', 'scrape', 'grind', 'twist', 'shapePot']);
const benchTech = k => BENCH_TECH.has(k);
const BENCH_SAYS = 'They nod, but it is work for the hands, not for talk: ways of making things show themselves at work and are worked out on the making bench.';
function experiment(R, b, v, a, c) { const t0 = b.tries || 0, r = experiment0(R, b, v, a, c); if (t0 > 0 && (b.tries || 0) <= 0) { const e = councilEnd(R, b, null); if (r && r.text) r.text += ' ' + e; } return r; }
function experiment0(R, b, v, a, c) {
  if (b.pending) return { ok: false, text: `First they want to put ${b.pending.who}'s idea into practice.` };
  if ((b.tries || 0) <= 0) return { ok: false, text: 'Nobody has the energy for new ideas until the band gathers again.' };
  if ((RAW[a] && matState(b, a) < 2) || (c && RAW[c] && matState(b, c) < 2)) return { ok: false, text: 'Talk it over together first.' };
  if (!expHas(b, a) || (VERBS[v].two && !(c && expHas(b, c)))) return { ok: false, text: 'You do not have that.' };
  b.tries--; const p = someAdult(R, b), who = p ? nameOf(R, p) : 'Someone';
  let [k, why] = judge(b, R, v, a, c);
  if (k && benchTech(k)) { why = BENCH_SAYS; k = null; }
  if (k && p) { giveSkill(p, k, 1); (b.skillMax = b.skillMax || {})[k] = Math.max(b.skillMax[k] || 0, 1); }
  const what = `${VERBS[v].name.toLowerCase()}${c ? ' ' : ''}`;
  b.tried = b.tried || []; b.tried.unshift({ who, v, a, c, k, day: R.day }); b.tried.length = Math.min(b.tried.length, 12);
  if (!k) { b.tried[0].text = why; return { ok: false, text: `${who} tried it. ${why}` }; }
  if (k.startsWith('use:')) { const cap = k.slice(4), u = USES[cap], m = itemName0(b, a).toLowerCase();
    (b.uses = b.uses || {})[cap] = { who, from: a, day: R.day }; learnUse(R, b, a);
    const text = u.s.replace('{n}', who).replace('{m}', /^[aeiou]/.test(m) ? 'an ' + m : 'a ' + m); b.tried[0].text = text;
    b.pending = { k, t: 'use', who, day: R.day }; msg(R, text, 'good'); return { ok: true, text, k }; }
  const ins = INSIGHTS.find(i => i.k === k);
  if (ins.t === 'kiln') (b.know.kiln = b.know.kiln || {})[k] = 1; else if (ins.t === 'op') b.know.ops[k] = 1; else if (ins.t === 'joint') b.know.joints[k] = 1; else if (ins.t === 'food') b.know.food[k] = 1; else if (ins.t === 'cross') b.know.cross = true; else (b.know.misc = b.know.misc || {})[k] = 1;
  b.know.who[k] = who; b.know.from[k] = inspiredBy(b, k, b.caps || bestCaps(b)).concat([a, c].filter(x => x && !x.startsWith('food:')));
  const text = ins.s.replace('{n}', who); b.tried[0].text = text; learnUse(R, b, a); if (c) learnUse(R, b, c);
  b.pending = { k, t: ins.t, who, day: R.day }; // no new concepts until this one is put to use
  if (['op', 'joint', 'cross'].includes(ins.t)) firstDesign(R, b, k, a, c, who); // the finder makes the first one the plain way
  if (p) xp(p, ['op', 'joint', 'cross'].includes(ins.t) ? 'craft' : ins.t === 'kiln' ? 'build' : ins.t === 'med' ? 'heal' : ins.t === 'spirit' ? 'spirit' : 'nature', 8);
  msg(R, text, 'good'); return { ok: true, text, k };
}
// When the player is stuck: an elder notices which things might be worth trying together (the verb stays the player's to find)
function hintNext(R, b) {
  if (b.pending) return null;
  const keys = [];
  for (const k in RAW) if ((b.items[k] || 0) >= 1 && matState(b, k) >= 2) keys.push(k);
  for (const k in b.designs) if ((b.items[k] || 0) >= 1) keys.push(k);
  for (const f in b.finds) if (b.finds[f].n >= 1) keys.push('f:' + f);
  for (const f in FOODS) if ((b.food[f] || 0) > 1e-6) keys.push('food:' + f);
  const p = someAdult(R, b), who = p ? nameOf(R, p) : 'An elder', nm = k => itemName0(b, k).toLowerCase();
  const order = Object.keys(VERBS).sort((x, y) => (VERBS[y].use ? 1 : 0) - (VERBS[x].use ? 1 : 0));
  const wt = typeof wonderTargets === 'function' ? wonderTargets(b) : {}; let first = null;
  for (const v of order) for (const a of keys) for (const c of (VERBS[v].two ? keys : [null])) {
    if (c === a && !(b.items[a] >= 2)) continue;
    const [k] = judge(b, R, v, a, c); if (!k || benchTech(k)) continue;
    const q = wt[k]; if (!q && first) continue; // an idea that answers what people keep asking comes first
    const lead = q ? `Thinking about ${q.who === who ? 'their own' : q.who + "'s"} question ("${needQuestion(q.need)}"), ` : '';
    const text = lead + (VERBS[v].use ? `${who} keeps weighing the ${nm(a)} in one hand, wondering what it could be good for. Talk it over at the council.` : c ? `${who} keeps putting the ${nm(a)} and the ${nm(c)} side by side, thinking about what one could do to the other.` : `${who} keeps turning the ${nm(a)} over, thinking about what could be done to it.`);
    const r = { text: lead ? text.charAt(0).toUpperCase() + text.slice(1) : text, v, a, c, q }; if (q) return r; first = r;
  }
  if (first) return first;
  if ((b.samples || []).some(x => matState(b, x.k) === 1)) return { text: `${who} says: first talk over what the foragers brought back. New things bring new ideas.` };
  return null;
}
// ---------------------------------------------------------------- the council talks a thing over
// Bringing something new to the council is a conversation: first they look at it from every side, then the
// player suggests uses one at a time and the band argues each one out. Anything not found now can be raised again later.
const USE_MISS = { pound: 'It is too soft or light to hit anything with.', throw: 'It flutters or falls short. Something heavier and compact would fly.', dig: 'It bends or breaks in the soil. Something stiff and long would dig.', cut: 'It has no edge. Maybe a stone could be broken to give one.', pierce: 'It has no point to go in.', chop: 'Too light, or no edge to bite.', contain: 'Nothing stays in it.', cover: 'It is too small or stiff to wrap around anyone.', bind: 'It snaps or will not bend round. Something long and pliant would tie.', build: 'It will not stack or stand up.' };
const USE_ASK = { pound: 'could we hit things with it, crack nuts, pound roots?', throw: 'could we throw it at game?', dig: 'could we dig with it?', cut: 'could it cut meat or bark?', pierce: 'could we stab with it?', chop: 'could we chop branches with it?', contain: 'could we carry things in it?', cover: 'could we wrap ourselves in it?', bind: 'could we tie things with it?', build: 'could we pile it up and build with it?' };
const USE_YES = { pound: 'It is heavy and hard. Nuts crack under it.', throw: 'It is compact and flies true.', dig: 'It is stiff enough to push into the soil.', cut: 'The edge bites.', pierce: 'The point goes in.', chop: 'It is heavy and bites when swung.', contain: 'It holds what you put in it.', cover: 'It is wide and soft enough to wrap around a body.', bind: 'It is long and pliant and holds a knot.', build: 'It stacks, and stays where it is put.' };
function aspectsOf(b, k) { // what the band notices by looking, weighing, bending and sniffing
  if (k.startsWith('f:')) { const F = FINDS[k.slice(2)]; return [`It is ${F.look.toLowerCase()}.`, 'Nobody has seen anything like it. Testing it might tell more (Research, Discoveries).']; }
  if (k.startsWith('food:')) return ['It is food. The question is how to keep it or prepare it.'];
  const p = expProps(b, k); if (!p) return []; const o = [];
  if (RAW[k] && SAMPLE[k]) o.push(SAMPLE[k].saw);
  o.push(p.mass < .15 ? 'It weighs almost nothing.' : p.mass < .7 ? 'It sits well in the hand, with some weight to it.' : p.mass < 4 ? 'It is heavy.' : 'It is very heavy: it takes two to lift.');
  o.push(p.hard >= 6 ? 'It is hard: it rings when knocked on rock.' : p.hard >= 3 ? 'It is firm; a fingernail barely marks it.' : p.hard > 0 ? 'It is soft and dents when pressed.' : 'It has no hardness at all.');
  if (p.edge >= .3 || p.cut >= 10) o.push('Along one side it has a sharp edge. Careful with fingers.'); else if ((p.knap || 0) >= .8) o.push('Where it is chipped, the break is glassy and keen.'); else if ((p.knap || 0) > .2) o.push('It might chip if struck hard.');
  if (p.point) o.push('It ends in a point.');
  if ((p.len || 0) >= 1.3) o.push('It is long, longer than an arm.');
  if ((p.flex || 0) >= .5) o.push('It bends and springs back.'); else if ((p.flex || 0) >= .25) o.push('It bends a little before it would break.');
  if ((p.cord || 0) >= .5 || p.isCord) o.push('It pulls into long, strong strands.'); else if (p.strips) o.push('It has long threads that are hard to tear, but they cling to the stem.'); else if ((p.cord || 0) > 0) o.push('It has fibres, but they tear easily.');
  if ((p.cover || 0) >= .5) o.push('It is wide enough to wrap around a body.');
  if ((p.contain || 0) >= .4) o.push('It is hollow: things could sit inside it.');
  if ((p.tinder || 0) >= .5) o.push('It is very dry and would catch a spark.');
  if ((p.glue || 0) > 0) o.push('It sticks to the fingers.');
  if (p.cls === 'clay') o.push('It keeps the print of a thumb, and could be pressed into any shape.');
  return o;
}
function talkLine(R, b, D, t, kind) { const p = someAdult(R, b); D.lines.push({ who: p ? nameOf(R, p) : 'Someone', t, kind: kind || 'say', day: R.day }); if (D.lines.length > 40) D.lines.splice(0, D.lines.length - 40); }
function talkOf(b, k) { return (b.disc = b.disc || {})[k]; }
// open a talk; looking at a new sample costs one evening try
function examineThing(R, b, k) { const t0 = b.tries || 0, r = examineThing0(R, b, k); if (r.ok && t0 > 0 && (b.tries || 0) <= 0) councilEnd(R, b, r.D); return r; }
function examineThing0(R, b, k) {
  b.disc = b.disc || {}; let D = b.disc[k];
  const isNew = RAW[k] && matState(b, k) === 1;
  if (D && !isNew) return { ok: true, D };
  if (isNew && (b.tries || 0) <= 0) return { ok: false, text: 'Nobody has the energy for it until the band gathers again.' };
  D = b.disc[k] = { lines: [], tried: {}, day: R.day };
  if (isNew) { b.tries--; const i = (b.samples || []).findIndex(x => x.k === k); const S = (b.samples || [])[i]; if (i >= 0) b.samples.splice(i, 1); b.mats[k] = 2;
    D.lines.push({ who: S && S.who || 'Someone', t: `I found this: ${SAMPLE[k].look}.`, kind: 'show', day: R.day });
    msg(R, `The council looked at ${RAW[k].name.toLowerCase()} together. Suggest what it could be used for.`, 'info'); }
  else talkLine(R, b, D, `Let us look at the ${itemName0(b, k).toLowerCase()} again.`, 'show');
  for (const a of aspectsOf(b, k)) talkLine(R, b, D, a, 'obs');
  for (const cap in USES) if (knowsUse(b, cap) && rawUseValue(b, k, cap) >= 8 && RAW[k] && matState(b, k) < 3) { talkLine(R, b, D, `We already know ${USES[cap].name.toLowerCase()}. Could this do it too?`, 'say'); break; }
  return { ok: true, D };
}
// the player suggests one use; the band argues it out
function suggestUse(R, b, k, cap) { const t0 = b.tries || 0, r = suggestUse0(R, b, k, cap); if (t0 > 0 && (b.tries || 0) <= 0) councilEnd(R, b, talkOf(b, k)); return r; }
function suggestUse0(R, b, k, cap) {
  const D = talkOf(b, k); if (!D) return { ok: false, text: 'Bring it to the council first.' };
  if ((b.tries || 0) <= 0) return { ok: false, text: 'The evening is over. The band will talk again at the next gathering.' };
  b.tries--; const val = rawUseValue(b, k, cap), m = itemName0(b, k).toLowerCase(), known = knowsUse(b, cap), u = USES[cap];
  const p = someAdult(R, b), who = p ? nameOf(R, p) : 'Someone';
  D.lines.push({ who, t: USE_ASK[cap].charAt(0).toUpperCase() + USE_ASK[cap].slice(1), kind: 'you', day: R.day });
  if (val >= 8) {
    talkLine(R, b, D, USE_YES[cap] + (val >= 30 ? ' It is good at it.' : ' Not great, but it works.'), 'yes');
    learnUse(R, b, k);
    if (!known) { (b.uses = b.uses || {})[cap] = { who, from: k, day: R.day }; const text = u.s.replace('{n}', who).replace('{m}', /^[aeiou]/.test(m) ? 'an ' + m : 'a ' + m); D.lines.push({ who, t: text.startsWith(who + ' ') ? 'I ' + text.slice(who.length + 1) : text, kind: 'found', day: R.day }); D.tried[cap] = 'new';
      b.tried = b.tried || []; b.tried.unshift({ who, v: u.verb, a: k, k: 'use:' + cap, day: R.day, text }); b.tried.length = Math.min(b.tried.length, 12); msg(R, text, 'good'); return { ok: true, text, k: 'use:' + cap }; }
    D.tried[cap] = 'yes'; const text = `The ${m} works for ${u.name.toLowerCase()} too.`; talkLine(R, b, D, `Then it is one more ${u.short}.`, 'yes'); return { ok: true, text };
  }
  D.tried[cap] = 'no'; talkLine(R, b, D, USE_MISS[cap], 'no');
  if (val > 0 || (RAW[k] && RAW[k].knap)) talkLine(R, b, D, 'Not as it is. Maybe once it is worked into a different shape.', 'say');
  return { ok: false, text: USE_MISS[cap] };
}
// Before anyone is enlightened in crafting, a discovery still gives one plain thing: the way the finder first did it.
const FIRST = { knapHeavy: ['Knapped cobble', 'stone'], knapThin: ['Flint flake', 'stone'], point: ['Pointed stick', 'wood'], split: ['Split stick', 'wood'], twist: ['Twisted cord', 'fiber'], weave: ['Woven mat', 'reed'], scrape: ['Scraped hide', 'hide'], grind: ['Ground stone', 'stone'], shapePot: ['Pinched pot', 'clay'], harden: ['Fire-hardened stick', 'wood'], string: ['Bent bow', 'wood'],
  lash: ['Lashed sticks'], wedge: ['Wedged stone'], rub: ['Fire drill'], glue: ['Glued stone'], wedgeLash: ['Wedged and lashed stone'], cross: ['Hafted stone'] };
function firstDesign(R, b, k, a, c, who) {
  const F = FIRST[k]; if (!F) return null; let d;
  const pick = (cls, def) => [a, c].find(x => x && RAW[x] && (RAW[x].cls === cls || (cls === 'reed' && RAW[x].cls === 'fiber') || (cls === 'stone' && RAW[x].cls === 'bone'))) || def;
  const stone = pick('stone', 'pebble');
  if (FIRST[k][1]) { const src = pick(F[1], { stone: 'pebble', wood: k === 'string' ? 'pole' : 'stick', fiber: 'grass', reed: 'reed', hide: 'hide', clay: 'clay' }[F[1]]); d = { parts: [{ src: k === 'weave' && a && !RAW[a] ? a : src, ops: k === 'harden' ? ['point', 'harden'] : [k] }], joints: [], cross: false }; }
  else if (k === 'lash') d = { parts: [{ src: 'stick', ops: [] }, { src: 'stick', ops: knows(b, 'point') ? ['point'] : [] }], joints: ['lash'], cross: false };
  else if (k === 'rub') d = { parts: [{ src: 'stick', ops: [] }, { src: 'stick', ops: [] }], joints: ['rub'], cross: false };
  else if (k === 'cross') d = { parts: [{ src: 'stick', ops: [] }, { src: stone, ops: [] }], joints: ['lash'], cross: true };
  else d = { parts: [{ src: 'stick', ops: k === 'glue' ? [] : ['split'] }, { src: stone, ops: knows(b, 'knapHeavy') ? ['knapHeavy'] : [] }], joints: [k], cross: false };
  const key = 'd' + (b.nextId++), ev = evaluate(b, d);
  b.designs[key] = { name: F[0], design: d, props: ev.props, by: who, first: true, keep: 1 };
  b.talks.push({ key, left: talkDays(d) * .5 });
  return key;
}
// How many things one council can talk over: few when people are hungry, cold or afraid, more when their needs are met
function councilCap(b) { const m = (b.needs || { m: 1 }).m; if (m < .3) return 1; /* even hungry people sit together and talk one thing over */ const n = adults(b);
  return Math.max(1, Math.round(1 + 4 * Math.min(1, (m - .3) / .9)) + (b.fire.lit ? 1 : 0) + (n < 5 ? -1 : n >= 12 ? 1 : 0) + (typeof hasWise === 'function' && hasWise(b, 'thought') ? 1 : 0) + (typeof wonderTries === 'function' ? wonderTries(b) : 0) - (typeof elderDrag === 'function' ? elderDrag(b) : 0)); }
function councilEnd(R, b, D) {
  const p = someAdult(R, b), who = p ? nameOf(R, p) : 'An elder';
  const t = `${b.fire.lit ? 'The fire burns low.' : 'It is late and dark, and people huddle closer for warmth.'} "We have talked well tonight," says ${who}. "Let us sleep on it." The council meets again ${meetWhen(R, b)}.`;
  if (D) D.lines.push({ who, t: `We have talked well tonight. Let us sleep on it.`, kind: 'end', day: R.day });
  b.councilEnded = R.day; msg(R, t, 'info'); return t;
}
function meetWhen(R, b) { const d = Math.floor((b.nextMeet || 0) / TICKS_PER_DAY) - Math.floor(R.day / TICKS_PER_DAY); return d <= 0 ? (R.day >= (b.nextMeet || 0) ? 'now' : 'tonight at dusk') : d === 1 ? 'tomorrow at dusk' : `in ${d} days, at dusk`; }
