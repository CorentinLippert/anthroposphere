// ------------------------------------------------------------- tools on the making bench
// Every tool works like the fire kits: someone sees a use happen at work, the council talks the idea over,
// and the bench fills its roles with real pieces and preparation steps. What the tool can do is judged by the
// same physics as before (craft.js evaluate), now fed with the species and quality of each piece.
// A made tool is an object of its version (b.designs['mk' + design id]); it wears out with use and is replaced.
Object.assign(PREP, {
  flake:   { name: 'Strike off thin sharp flakes', on: ['flint', 'pebble'], need: { pound: 10 }, op: 'knapThin', days: .2, fx: (pc, s) => { pc.q = clamp(pc.q * (.65 + .45 * s) + .05, 0, 1); } },
  edge:    { name: 'Knock a heavy edge all round', on: ['flint', 'pebble'], need: { pound: 10 }, op: 'knapHeavy', days: .4, fx: (pc, s) => { pc.q = clamp(pc.q * (.7 + .4 * s) + .05, 0, 1); } },
  grind:   { name: 'Grind it keen on a rough stone', on: ['flint', 'pebble', 'bone'], need: { pound: 10 }, op: 'grind', days: 2, fx: (pc, s) => { pc.q = clamp(pc.q + .04 + .08 * s, 0, 1); } },
  point:   { name: 'Whittle a point', on: ['stick', 'pole', 'bone'], need: { cut: 10 }, op: 'point', days: .3, fx: (pc, s) => { pc.q = clamp(pc.q * (.85 + .25 * s), 0, 1); } },
  harden:  { name: 'Harden the point in the fire', on: ['stick', 'pole'], needFire: 1, after: 'point', op: 'harden', days: .3, fx: pc => { pc.dry = Math.max(pc.dry, .95); } },
  slot:    { name: 'Split the end to take a head', on: ['stick', 'pole'], need: { cut: 10 }, op: 'split', days: .2, fx: () => {} },
  twist:   { name: 'Roll and twist into cord (3 strands)', on: ['grass', 'bark', 'sinew', 'reed'], op: 'twist', n: 3, days: .4, fx: (pc, s) => { pc.q = clamp(pc.q * (.7 + .4 * s) + .05, 0, 1); } },
  weave:   { name: 'Weave it over and under (6 pieces)', on: ['reed', 'grass', 'bark', '@cord'], op: 'weave', n: 6, days: 1, fx: (pc, s) => { pc.q = clamp(pc.q * (.7 + .4 * s) + .05, 0, 1); } },
  scrapeH: { name: 'Scrape off the fat and dry it', on: ['hide'], need: { cut: 10 }, op: 'scrape', days: 1, fx: (pc, s) => { pc.q = clamp(pc.q * (.75 + .35 * s) + .05, 0, 1); } },
  pinch:   { name: 'Pinch and coil it into a pot (2 lumps)', on: ['clay'], op: 'shapePot', n: 2, days: .5, fx: () => {} },
  kilnFire:{ name: 'Fire it in the kiln', on: ['clay'], after: 'pinch', op: 'fireClay', needKiln: 600, days: .5, fx: () => {} },
});
PREP.bowStr.op = 'string';
// tool ideas: roles, never materials. tie = a binding wrapped round the joint. uses = what seeing it work teaches.
const TOOL_CONCEPTS = {
  flake: { short: 'Sharp flake', name: 'Break a stone on purpose to get a sharp edge', goal: 'tool', uses: ['cut', 'scrape'],
    roles: { stone: { name: 'Stone', from: ['flint', 'pebble'], steps: ['flake', 'edge'] } } },
  digstick: { short: 'Digging stick', name: 'Give a stout stick a hard point', goal: 'tool', uses: ['dig', 'pierce'],
    roles: { stick: { name: 'Stick', from: ['stick', 'pole'], steps: ['strip', 'smooth', 'carve', 'point', 'harden'] } } },
  cord: { short: 'Cord', name: 'Twist fibres into a cord', goal: 'tool', uses: ['bind'], joints: ['lash'],
    roles: { fibre: { name: 'Fibre', from: ['bark', 'sinew', 'grass', 'reed'], steps: ['twist'] } } },
  handaxe: { short: 'Hand axe', name: 'Knock a heavy edge onto a fist-sized stone', goal: 'tool', uses: ['chop', 'cut', 'pound'],
    roles: { stone: { name: 'Stone', from: ['flint', 'pebble'], steps: ['edge', 'grind'] } } },
  hide: { short: 'Scraped hide', name: 'Clean a hide so it stays soft', goal: 'tool', uses: ['cover', 'contain'],
    roles: { hide: { name: 'Hide', from: ['hide'], steps: ['scrapeH'] } } },
  basket: { short: 'Basket', name: 'Weave stems into something to carry in', goal: 'tool', uses: ['contain', 'cover'],
    roles: { stems: { name: 'Stems', from: ['reed', 'grass', 'bark'], steps: ['weave'] } } },
  spear: { short: 'Spear', name: 'A long straight shaft with a sharp tip', goal: 'tool', uses: ['pierce', 'throw'], joint: 'wedgeLash',
    roles: { shaft: { name: 'Shaft', from: ['pole'], steps: ['strip', 'smooth', 'carve', 'point', 'harden', 'slot'] },
             tie: { name: 'Binding for a stone tip', from: ['@cord', 'sinew', 'bark'], opt: 1, tie: 1, steps: [] },
             tip: { name: 'Stone or bone tip', from: ['flint', 'bone'], opt: 1, steps: ['flake', 'point', 'grind'] } } },
  axe: { short: 'Hafted axe', name: 'Fix a heavy stone across a handle', goal: 'tool', uses: ['chop', 'pound', 'dig'], joint: 'wedgeLash', cross: true,
    roles: { handle: { name: 'Handle', from: ['stick', 'pole'], steps: ['strip', 'smooth', 'carve', 'slot'] },
             tie: { name: 'Binding', from: ['@cord', 'sinew', 'bark'], tie: 1, steps: [] },
             head: { name: 'Head', from: ['flint', 'pebble'], steps: ['edge', 'grind'] } } },
  bow: { short: 'Bow', name: 'Bend a springy stave and string it', goal: 'tool', uses: ['launch'],
    roles: { stave: { name: 'Stave', from: ['pole'], steps: ['strip', 'smooth', 'carve', 'bowStr'] } } },
  net: { short: 'Net', name: 'Knot cords into a mesh', goal: 'tool', uses: ['net'],
    roles: { mesh: { name: 'Cord', from: ['@cord'], steps: ['weave'] } } },
  pot: { short: 'Clay pot', name: 'Shape clay into a pot', goal: 'tool', uses: ['contain'],
    roles: { clay: { name: 'Clay', from: ['clay'], steps: ['pinch', 'kilnFire'] } } },
};
Object.assign(CONCEPTS, TOOL_CONCEPTS);
// ---- turning prepared pieces into a design the physics can judge
function toolDesign(c, parts) {
  const C = CONCEPTS[c], roles = Object.keys(C.roles).filter(r => parts[r]);
  let use = roles; const solid = roles.filter(r => !C.roles[r].tie); if (solid.length < 2) use = solid; // a binding with nothing to bind stays in the heap
  const ps = use.map(r => { const pc = parts[r]; return { src: pc.k, ops: pc.steps.map(s => PREP[s].op).filter(Boolean), sp: pc.sp && pc.sp !== '-' ? pc.sp : undefined, q: pc.q }; });
  const tied = use.length > solid.length;
  const slot = ps.some(p => p.ops.includes('split'));
  const joints = ps.slice(1).map(() => tied ? (C.joint || 'lash') : slot ? 'wedge' : 'none');
  return { parts: ps, joints, cross: !!C.cross && solid.length > 1 };
}
function toolPieces(b, d, skill) { const parts = {}; for (const r in d.parts) { const ch = designChoice(b, d, r); if (ch) parts[r] = preparePiece(b, ch, d.parts[r].steps, () => skill); } return parts; }
const CAP_WORD = { cut: 'cuts', chop: 'chops', dig: 'digs', pierce: 'stabs', throw: 'flies when thrown', launch: 'launches darts', pound: 'pounds', scrape: 'scrapes', contain: 'holds and carries', bind: 'ties', net: 'catches in its mesh', cover: 'covers and warms', hammer: 'knaps other stones', music: 'makes music', fire: 'makes fire' };
function toolProfile(R, b, d, skill) { // what the tool would be like if a maker of this skill made it today
  const C = CONCEPTS[d.concept], parts = toolPieces(b, d, skill), why = [];
  for (const r in C.roles) if (!C.roles[r].opt && !parts[r]) why.push(`It needs something for the ${C.roles[r].name.toLowerCase()}.`);
  if (!Object.keys(parts).length) return { caps: {}, why, life: 0, flaws: [], notes: [] };
  const ev = evaluate(b, toolDesign(d.concept, parts));
  for (const r in parts) { const pc = parts[r], W = pc.sp && WOODS[pc.sp], role = C.roles[r];
    if (W && /handle|shaft|stave/i.test(role.name) && W.tough < .7) why.push(`${W.name} is brittle for a ${role.name.toLowerCase()}. Ash, hazel or oak are tougher.`);
    if (W && /stave/i.test(role.name) && W.flex < .6) why.push(`${W.name} does not spring back well. Ash, hazel or yew-like springy wood make a better bow.`);
    if (/shaft|stave/i.test(role.name) && pc.q < .5) why.push(`The ${role.name.toLowerCase()} is crooked. Carve it out of a bigger piece or pick a straighter pole.`);
    if (pc.k === 'pebble' && pc.steps.some(s => s === 'flake' || s === 'edge')) why.push('A river cobble breaks into dull, crumbly edges. Flint gives far sharper ones.');
    if (pc.k === 'grass' && pc.steps.includes('twist')) why.push('Grass makes a weak cord. Inner bark or sinew twist into much stronger ones.');
    const sh = PREP; for (const s of d.parts[r].steps) if (!pc.steps.includes(s) && sh[s]) { const w = prepBlock(b, s); why.push(`${sh[s].name}: ${w || 'it has to come after another step'}.`); } }
  if (C.roles.tie && parts.tip && !parts.tie && C.joint) why.push('Without a binding the tip only sits wedged in the split and soon falls out.');
  return { caps: ev.caps, life: ev.life, flaws: ev.flaws, notes: ev.notes, why, weak: ev.weak, ev };
}
// the best hands for a tool: practised in its techniques, or else good with their hands
function toolOps(c) { const C = CONCEPTS[c], ops = new Set(); for (const r in C.roles) for (const s of C.roles[r].steps) if (PREP[s] && PREP[s].op) ops.add(PREP[s].op); return [...ops]; }
function toolSkill(p, c) { const ops = toolOps(c), enl = p.enl && (p.enl.craft || ((c === 'spear' || c === 'bow') && p.enl.weapons)) ? .15 : 0; // a wise maker's hands are better
  return clamp((ops.length ? ops.reduce((a, o) => a + skillOf(p, o), 0) / ops.length : skillOf(p, 'carve')) + enl, 0, 1); }
function toolMaker(b, c) { let best = null, v = -1; for (const p of b.people) if (p.age >= 12 && !p.ord) { const s = toolSkill(p, c) * 2 + skillOf(p, 'carve') * .5 + (p.apt && p.apt.craft || 0) * .1; if (s > v) { v = s; best = p; } } return best; }
// the idea person works out the techniques the idea needs, and everyone now sees the uses in it
function toolAgreed(R, b, k, p, who) {
  const C = CONCEPTS[k]; b.know.who = b.know.who || {};
  const teach = (kind, key) => { if (kind === 'op') b.know.ops[key] = 1; else if (kind === 'joint') b.know.joints[key] = 1; else b.know.cross = true; if (!b.know.who[key]) b.know.who[key] = who;
    if (p) giveSkill(p, key, Math.max(.6, skillOf(p, key))); (b.skillMax = b.skillMax || {})[key] = Math.max(b.skillMax[key] || 0, p ? skillOf(p, key) : .6); };
  for (const o of toolOps(k)) teach('op', o);
  for (const j of (C.joints || []).concat(C.joint ? [C.joint, 'lash', 'wedge'] : [])) teach('joint', j);
  if (C.cross) teach('cross', 'cross');
  for (const cap of C.uses) if (!USE_VIA[cap] && !(b.uses && b.uses[cap])) (b.uses = b.uses || {})[cap] = { who, from: k, day: R.day };
  if (p && typeof xp === 'function') xp(p, 'craft', 6);
}
function toolTalk(k, who) { const S = TOOL_SEEN[k]; return S ? `${who} tells what happened: ${S.q.charAt(0).toLowerCase() + S.q.slice(1)}` : `${who} has an idea.`; }
// a made tool: one more of its version in the band's things
function toolKey(d) { return 'mk' + d.id; }
function finishTool(R, b, m, d, who) {
  const C = CONCEPTS[d.concept], des = toolDesign(d.concept, m.parts), ev = evaluate(b, des), key = toolKey(d), nm = `${C.short} v${d.ver}`;
  const old = b.designs[key];
  b.designs[key] = Object.assign(old || { keep: 1 }, { name: nm, design: des, props: Object.assign(ev.props, { C: old ? old.props.C : m.held }), agreed: true, made: true, bench: true, concept: d.concept, ver: d.ver, by: who ? nameOf(R, who) : '' });
  const diff = b.designs[key].props.C - (m.held || 0); b.C += diff; R.litC[b.camp] -= diff; // the object's carbon is what went into it
  b.items[key] = (b.items[key] || 0) + 1;
  for (const r in m.parts) { const k = m.parts[r].k; if (RAW[k]) learnUse(R, b, k); }
  for (const x of b.mkDesigns) if (x.concept === d.concept && x.ver < d.ver && b.designs[toolKey(x)]) b.designs[toolKey(x)].keep = 0; // the newer version replaces the older ones
  if (who) { for (const o of toolOps(d.concept)) giveSkill(who, o, Math.min(1, skillOf(who, o) + .04)); if (typeof xp === 'function') xp(who, 'craft', 3); lifeLog(R, who, `Made ${nm}.`); }
  const best = Object.entries(ev.caps).sort((x, y) => y[1] - x[1]).slice(0, 2).map(([c, v]) => `${CAP_WORD[c] || c} ${v}`).join(', ');
  msg(R, `${who ? nameOf(R, who) : 'Someone'} finished ${nm}${best ? ': ' + best : ''}. It should last about ${ev.life} days of use.`, 'good');
  if (!d.made) { d.made = 1; if (typeof moment === 'function' && who && d.ver === 1) moment(R, b, who, 'wise', `The first ${C.short.toLowerCase()}`, `${nameOf(R, who)} holds up the first ${C.short.toLowerCase()} the band ever made. ${best ? 'It ' + best.replace(/ \d+/g, '') + '.' : ''}`); }
}
// ---- uses seen at work: each one, once, becomes an idea the council can talk over
const hasIt = (b, k) => (b.items[k] || 0) >= 1 && (typeof matState !== 'function' || matState(b, k) >= 2 || !RAW[k]);
const agreedIdea = (b, k) => (b.mkIdeas || []).includes(k);
const atWork = b => b.jobs.craft + .4 * b.jobs.gather + .2 * b.jobs.forage + .3 * (b.jobs.hunt || 0) + (b.making || []).length;
const TOOL_SEEN = {
  flake: { c: b => (b.items.flint || 0) >= 1 || (b.items.pebble || 0) >= 1, odds: b => .012 * atWork(b),
    text: who => `${who} was cracking nuts on a cobble. The stone split, and its broken edge sliced a thumb open. Everyone looks at that edge.`, q: 'Could we break stones on purpose to get edges like that?' },
  digstick: { c: b => makeAbility(b, 'cut') >= 10 && ((b.items.stick || 0) >= 1 || (b.items.pole || 0) >= 1), odds: b => .008 * (atWork(b) + .3 * b.jobs.forage),
    text: who => `${who} shaved the end of a digging stick with a sharp stone. It went into the hard ground far more easily.`, q: 'Should every digging stick get a point?' },
  cord: { c: b => hasIt(b, 'grass') || hasIt(b, 'bark') || hasIt(b, 'sinew'), odds: b => .008 * atWork(b),
    text: who => `${who} sat rolling grass on their thigh while the others talked. The strands wound into a string that would not snap.`, q: 'Could we twist fibres into cords to tie things?' },
  handaxe: { c: b => agreedIdea(b, 'flake'), odds: b => .006 * atWork(b),
    text: who => `${who} kept knocking flakes off a big stone until what was left had an edge all round. It split a branch with one blow.`, q: 'Could a big stone with an edge all round chop wood?' },
  hide: { c: b => hasIt(b, 'hide') && makeAbility(b, 'cut') >= 10, odds: b => .01 * atWork(b),
    text: who => `${who} scraped the fat off a fresh hide to keep the flies away. Dried, it stayed soft and warm instead of rotting.`, q: 'Should we clean every hide like that?' },
  basket: { c: b => hasIt(b, 'reed') || hasIt(b, 'grass') || hasIt(b, 'bark'), odds: b => .004 * (atWork(b) + .5 * b.jobs.forage),
    text: who => `${who} folded a sheet of bark to carry berries home. Half of them fell out on the way, but twice as many came back.`, q: 'Could we weave stems into something that holds?' },
  spear: { c: b => agreedIdea(b, 'digstick') && hasIt(b, 'pole'), odds: b => .005 * (atWork(b) + (b.jobs.hunt || 0) + (b.jobs.fish || 0)),
    text: who => `${who} jabbed at a fish with a pointed digging stick, and it stayed on the point.`, q: 'A long pole with a hard point: could it reach the game?' },
  axe: { c: b => agreedIdea(b, 'handaxe') && agreedIdea(b, 'cord'), odds: b => .005 * atWork(b),
    text: who => `${who} tied a heavy stone to a stick to knock down a high branch. It swung with far more force than an arm.`, q: 'Could a stone fixed across a handle chop harder?' },
  bow: { c: b => agreedIdea(b, 'cord') && (agreedIdea(b, 'spear') || agreedIdea(b, 'bowDrill')) && hasIt(b, 'pole'), odds: b => .003 * (atWork(b) + (b.jobs.hunt || 0)),
    text: who => `${who} bent a green pole and tied its ends with cord to carry it. Let go, it sprang back and flung a stick across the camp.`, q: 'Could a bent pole throw darts for us?' },
  net: { c: b => agreedIdea(b, 'cord') && !!hasCord(b), odds: b => .003 * (atWork(b) + (b.jobs.fish || 0)),
    text: who => `${who} left a tangle of cords in the stream overnight. In the morning a fish was caught in it.`, q: 'Could knotted cords catch fish?' },
  pot: { c: b => hasIt(b, 'clay') && b.fire.lit, odds: b => .006 * atWork(b),
    text: who => `${who} pressed wet clay round the hearth to wall it in. Next day the clay was hard and rang like stone.`, q: 'Could we shape clay into pots?' },
};
function toolSeenStep(R, b) {
  b.mkFound = b.mkFound || []; const wt = typeof wonderTargets === 'function' ? wonderTargets(b) : {};
  for (const k in TOOL_SEEN) { if (b.mkFound.includes(k)) continue; const S = TOOL_SEEN[k]; if (!S.c(b)) continue;
    const asked = (toolOps(k).some(o => wt[o]) ? 3 : 1) * (b.people.some(p => p.enl && p.enl.craft) ? 1.5 : 1); // when people keep asking for something, they notice what answers it
    if (hash2(R.day, k.length * 31 + k.charCodeAt(0), regionSeed(R) + 77) >= S.odds(b) * asked) continue;
    const p = qPick(R, b, k.charCodeAt(1) + 5); if (!p) continue; const nm = nameOf(R, p);
    b.mkFound.push(k); (b.mkSeer = b.mkSeer || {})[k] = p.id; lifeLog(R, p, 'Saw something at work: ' + S.q.toLowerCase());
    const t = `${S.text(nm)} "${S.q}"`; msg(R, t, 'good');
    if (typeof moment === 'function') moment(R, b, p, 'wise', 'Something seen at work', t + ' Talk it over at the council.');
    return; // one thing at a time
  }
}
// broken or missing tools: the makers replace them, one at a time per person making things
function toolReplaceStep(R, b) {
  const busy = (b.making || []).length; if (busy >= Math.max(0, b.jobs.craft)) return;
  for (const d of (b.mkDesigns || [])) { const C = CONCEPTS[d.concept]; if (C.goal !== 'tool') continue; const des = b.designs[toolKey(d)]; if (!des || !(des.keep > 0)) continue;
    const have = (b.items[toolKey(d)] || 0) + (b.making || []).filter(m => m.did === d.id).length; if (have >= des.keep) continue;
    if (R.day % 3) return; // they look at what is missing every few days
    for (const r in d.parts) { const p = d.parts[r]; if (p.k && !designChoice(b, d, r)) { const alt = choicesFor(b, C.roles[r]).filter(c => c.k === p.k).sort((x, y) => y.n - x.n)[0]; if (alt) p.sp = alt.sp; } } // the same plan with whatever is on hand
    if (!startMaking(R, b, d)) return; }
}
function toolStep(R, b) { toolSeenStep(R, b); toolReplaceStep(R, b); }
// the council box: tool ideas people saw at work
function toolIdeas(b) { return proposableConcepts(b).filter(k => CONCEPTS[k].goal === 'tool'); }
