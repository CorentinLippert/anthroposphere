// ------------------------------------------------------------- making things from real pieces (fire kits first)
// A concept names roles (spindle, board, tinder...), never materials. A design fills each role with a kind of piece
// (a hazel stick, a lime branch, a strip of willow bark) and a list of preparation steps. Steps need abilities the
// band really has, take a maker's days and leave waste on the ground. The maker's skill sets how well it turns out.
// A made kit is one object with its own quality and wear. Trying it is a real attempt that can fail.
// Randomness uses hash2 through mDice, so the world's own dice stay untouched.
const MK = {
  dryF: d => Math.pow(clamp((d - .3) / .6, 0, 1), 1.3), // wetter than about a third: no ember at all
};
// what a band can do with its hands and what it holds: a sharp flake can be struck from any flint on the spot
function makeAbility(b, k) {
  const c = (b.caps && b.caps[k]) || 0, flint = (b.items.flint || 0) > 0, stone = flint || (b.items.pebble || 0) > 0;
  if (k === 'cut') return Math.max(c, flint ? 14 : 0);
  if (k === 'pierce') return Math.max(c, flint ? 10 : 0);
  if (k === 'pound') return Math.max(c, stone ? 15 : 0);
  return c;
}
const PREP = { // preparation steps: on = piece kinds, need = abilities, days = a maker's days, fx = what it changes
  strip:  { name: 'Strip the bark', on: ['stick', 'pole'], days: .05, fx: pc => { pc.stripped = 1; } },
  smooth: { name: 'Scrape it smooth and round', on: ['stick', 'pole'], need: { cut: 8 }, after: 'strip', days: .2, skill: 'carve', fx: (pc, s) => { pc.smooth = 1; pc.q = clamp(pc.q + .08 + .1 * s, 0, 1); } },
  carve:  { name: 'Carve it out of a bigger piece', on: ['pole', 'log'], need: { cut: 14 }, days: .8, skill: 'carve', waste: .6, fx: (pc, s) => { pc.carved = 1; pc.stripped = 1; pc.smooth = 1; pc.q = clamp(.62 + .36 * s + pc.q * .1, 0, 1); } },
  split:  { name: 'Split it flat', on: ['pole', 'log'], need: { pound: 10 }, days: .3, skill: 'carve', waste: .3, fx: (pc, s) => { pc.flat = 1; pc.q = clamp(pc.q * (.7 + .4 * s), 0, 1); } },
  notch:  { name: 'Cut a notch beside the hollow', on: ['stick', 'pole', 'log'], need: { cut: 12 }, days: .1, skill: 'carve', fx: (pc, s) => { pc.notch = .5 + .5 * s; } },
  pit:    { name: 'Bore a small starting hollow', on: ['stick', 'pole', 'log'], need: { pierce: 8 }, days: .05, fx: pc => { pc.pit = 1; } },
  groove: { name: 'Rub a groove along it', on: ['stick', 'pole', 'log'], days: .2, fx: pc => { pc.groove = 1; } },
  dryFire:{ name: 'Dry it beside the fire', on: ['stick', 'pole', 'log', 'bark', 'grass'], needFire: 1, days: .5, fx: pc => { pc.dry = Math.max(pc.dry, .95); } },
  shred:  { name: 'Shred into a fluffy nest', on: ['bark', 'grass'], days: .1, fx: (pc, s) => { pc.nest = .6 + .4 * s; } },
  bowStr: { name: 'Bend it and string it with cord', on: ['pole', 'stick'], needCord: 1, days: .3, fx: (pc, s, b) => { pc.bow = 1; pc.cord = typeof bestCord === 'function' && bestCord(b) ? (cordOf(b, bestCord(b)) || .4) : .4; } },
  hollow: { name: 'Peck a cup into it', on: ['pebble'], need: { pound: 12 }, days: .3, fx: pc => { pc.cup = 1; } },
  fungus: { name: 'Cut out the soft heart, dry and pound it', on: ['f:fungus'], days: .4, skill: 'fire', fx: (pc, s, b) => { pc.amadou = makeAbility(b, 'cut') >= 8 && makeAbility(b, 'pound') >= 8 ? .75 + .25 * s : .5; pc.dry = Math.max(pc.dry, .9); } },
};
function prepBlock(b, key) { const P = PREP[key]; // why a step cannot be done right now, or ''
  for (const c in (P.need || {})) if (makeAbility(b, c) < P.need[c]) return { cut: 'needs a sharp edge (a flint flake would do)', pierce: 'needs a sharp point', pound: 'needs a stone to hit with' }[c] || 'needs a better tool';
  if (P.needFire && !b.fire.lit) return 'needs a burning fire';
  if (P.needCord && !(typeof hasCord === 'function' && hasCord(b))) return 'needs a cord';
  if (P.needKiln) { const T = typeof kilnBest === 'function' ? kilnBest(b) : 0; if (T < P.needKiln) return `needs a kiln near camp that reaches ${P.needKiln} °C`; if (!knows(b, 'fireClay')) return 'nobody has seen clay turn to stone in a kiln yet (test a pot in one)'; }
  return '';
}
const CONCEPTS = { // fire first. roles: from = piece kinds that fit, steps = steps that make sense for it
  handDrill: { name: 'Spin a stick on wood until it smokes', short: 'Hand drill', goal: 'fire',
    roles: { spindle: { name: 'Spindle', from: ['stick', 'pole'], steps: ['strip', 'smooth', 'carve', 'dryFire'] },
             board: { name: 'Hearth board', from: ['stick', 'pole', 'log'], steps: ['split', 'pit', 'notch', 'dryFire'] },
             tinder: { name: 'Tinder', from: ['grass', 'bark', 'f:fungus'], steps: ['shred', 'fungus', 'dryFire'] } } },
  bowDrill: { name: 'Spin it with a bow and a cord', short: 'Bow drill', goal: 'fire',
    roles: { spindle: { name: 'Spindle', from: ['stick', 'pole'], steps: ['strip', 'smooth', 'carve', 'dryFire'] },
             board: { name: 'Hearth board', from: ['stick', 'pole', 'log'], steps: ['split', 'pit', 'notch', 'dryFire'] },
             bow: { name: 'Bow', from: ['pole', 'stick'], steps: ['strip', 'bowStr'] },
             block: { name: 'Bearing block', from: ['pebble', 'stick', 'log'], steps: ['hollow', 'pit'] },
             tinder: { name: 'Tinder', from: ['grass', 'bark', 'f:fungus'], steps: ['shred', 'fungus', 'dryFire'] } } },
  plough: { name: 'Push a stick hard along a groove', short: 'Fire plough', goal: 'fire',
    roles: { stick: { name: 'Plough stick', from: ['stick', 'pole'], steps: ['strip', 'smooth', 'dryFire'] },
             board: { name: 'Grooved board', from: ['stick', 'pole', 'log'], steps: ['split', 'groove', 'dryFire'] },
             tinder: { name: 'Tinder', from: ['grass', 'bark', 'f:fungus'], steps: ['shred', 'fungus', 'dryFire'] } } },
  strike: { name: 'Strike the firestone until it spits sparks', short: 'Firestone and flint', goal: 'fire',
    roles: { striker: { name: 'Striker', from: ['flint', 'pebble'], steps: [] },
             stone: { name: 'Firestone', from: ['f:pyrite'], steps: [] },
             tinder: { name: 'Tinder', from: ['f:fungus', 'bark', 'grass'], steps: ['fungus', 'shred', 'dryFire'] } } },
};
// ---- what is on hand for a role: lots of raw pieces, or finds
const kindOf = k => (k && k.startsWith('mk') ? '@cord' : k); // a made cord can go into a role that asks for '@cord'
const prepOn = (P, k) => P.on.includes(kindOf(k));
function pieceName(k) { if (k === '@cord') return 'Cord you made'; if (k.startsWith('mk')) return 'Cord'; return k.startsWith('f:') ? (typeof FIND_NAME !== 'undefined' && FIND_NAME[k.slice(2)]) || k.slice(2) : RAW[k] ? RAW[k].name : k; }
function choicesFor(b, role) { // [{k, sp, label, n, q, dry}]
  const out = [];
  for (const k of role.from) {
    if (k.startsWith('f:')) { const f = k.slice(2); if (knownFind(b, f)) out.push({ k, sp: '-', label: pieceName(k), n: b.finds[f].n, q: .7, dry: .8 }); continue; }
    if (k === '@cord') { for (const dk in b.designs) { const dd = b.designs[dk]; if (dd.props.isCord && (b.items[dk] || 0) >= 1) out.push({ k: dk, sp: '-', label: dd.name, n: b.items[dk], q: clamp(dd.props.dur || .6, 0, 1), dry: .9 }); } continue; }
    if (typeof matState === 'function' && matState(b, k) < 2) continue; // never looked at: not on the bench
    if (!PIECES[k]) { if ((b.items[k] || 0) >= 1) out.push({ k, sp: '-', label: RAW[k].name, n: b.items[k], q: .6, dry: .85 }); continue; } // no kinds of it (grass, hide, clay...)
    for (const o of lotList(b, k)) out.push({ k, sp: o.sp, label: (o.name ? o.name.split(' ')[0] + ' ' : '') + RAW[k].name.toLowerCase(), n: o.n, q: o.q, dry: o.dry });
  }
  return out;
}
// ---- the piece as it will come out, given the steps and a maker's skill
function preparePiece(b, ch, steps, skillFn) {
  const pc = { k: ch.k, sp: ch.sp, q: ch.q, dry: ch.dry, steps: [] };
  for (const s of steps) { const P = PREP[s]; if (!P || !prepOn(P, ch.k)) continue; if (P.after && !pc.steps.includes(P.after) && !(P.after === 'strip' && pc.stripped)) continue; if (prepBlock(b, s)) continue;
    P.fx(pc, skillFn(P.op || P.skill || 'carve'), b); pc.steps.push(s); }
  return pc;
}
function roleNeed(d, r) { return Math.max(1, ...d.parts[r].steps.map(s => (PREP[s] && PREP[s].n) || 1)); } // twisting a cord takes three strands, weaving takes six
function stepDays(design) { let d = 0; for (const r in design.parts) for (const s of design.parts[r].steps) d += PREP[s] ? PREP[s].days : 0; return d + .2; }
// ---- judging a kit: real reasons in plain words
function woodOf(pc) { return WOODS[pc.sp] || null; }
function tinderScore(pc) {
  if (!pc) return 0;
  if (pc.k === 'f:fungus') return pc.amadou || .45; // raw fungus catches poorly until its soft heart is cut out and dried
  if (pc.k === 'grass') return (pc.nest || .4) * 1.05;
  if (pc.k === 'bark') { const W = woodOf(pc); return (pc.nest || .35) * (W ? .7 + .5 * W.tinderBark : .9); }
  return .2;
}
function judgeKit(b, c, parts, skill, wet) { // returns profile: ember chance per try, catch chance, minutes, fires it lasts, reasons
  const C = CONCEPTS[c], why = [], dryF = pc => MK.dryF(Math.max(0, pc.dry - (wet ? .2 : 0)));
  let ember = 0, minutes = 0, lasts = 0;
  const t = parts.tinder, ts = tinderScore(t) * (t ? dryF(t) * .7 + .3 : 0);
  if (c === 'strike') {
    const st = parts.striker, ps = parts.stone; if (!st || !ps) return { ember: 0, catch: 0, ok: 0, minutes: 0, lasts: 0, why: ['It needs a striker and a firestone.'] };
    const hard = st.k === 'flint' ? .7 + .3 * st.q : .35 * st.q; ember = clamp(.9 * hard * (.5 + .5 * skill), 0, .95); // a spark every few blows
    const catchS = t ? (t.k === 'f:fungus' ? ts : ts * .35) : 0; // sparks are tiny: only prepared fungus really catches them
    if (st.k !== 'flint') why.push('A river cobble is too soft: the sparks are weak. Flint bites the firestone better.');
    if (t && t.k !== 'f:fungus') why.push('Sparks die on grass and bark. They need something that smoulders, like the soft heart of tinder fungus.');
    if (t && t.k === 'f:fungus' && !t.amadou) why.push('The fungus is still tough and raw. Its soft heart, dried and pounded, catches sparks far better.');
    minutes = 1 + 6 * (1 - ember); lasts = Math.round(40 + 60 * hard); // the firestone wears slowly
    return { ember, catch: catchS, ok: ember * catchS, minutes, lasts, why };
  }
  const drill = parts.spindle || parts.stick, board = parts.board;
  if (!drill || !board) return { ember: 0, catch: 0, ok: 0, minutes: 0, lasts: 0, why: ['It needs a stick to rub and a board to rub on.'] };
  const Wd = woodOf(drill), Wb = woodOf(board);
  let sp = (Wd ? Wd.spindle : .4) * (.45 + .55 * drill.q) * dryF(drill) * (drill.stripped ? 1 : .8) * (drill.smooth ? 1 : .85);
  let bd = (Wb ? Wb.board : .4) * dryF(board) * (board.flat || board.k === 'stick' ? 1 : .55) * (.6 + .4 * board.q);
  let power;
  if (c === 'plough') { power = .5; bd *= board.groove ? 1 : .35; sp = (Wd ? Wd.hard / 5 : .6) * (.5 + .5 * drill.q) * dryF(drill); if (!board.groove) why.push('Without a groove the stick skids off the board.'); }
  else {
    bd *= (board.notch ? .4 + .6 * board.notch : .18) * (board.pit ? 1 : .7);
    power = c === 'bowDrill' ? .55 + .5 * (parts.bow && parts.bow.bow ? Math.min(1, (woodOf(parts.bow) ? woodOf(parts.bow).flex : .5) * .6 + (parts.bow.cord || .4) * .6) : 0) * (parts.block ? (parts.block.cup || parts.block.pit ? 1 : .6) : .4) : .55;
    if (!board.notch) why.push('With no notch beside the hollow, the hot dust spreads out and never gathers into an ember.');
    if (c === 'bowDrill' && !(parts.bow && parts.bow.bow)) why.push('The bow is not strung yet.');
    if (c === 'bowDrill' && parts.block && !(parts.block.cup || parts.block.pit)) why.push('The spindle slips out of a bearing block with no cup in it.');
  }
  if (Wd && Wd.spindle < .45 && c !== 'plough') why.push(`${Wd.name} makes a poor spindle. Straight hazel, elder or ash spin better.`);
  if (Wb && Wb.board < .4) why.push(`${Wb.name} is too hard for a hearth board. Soft lime, willow or poplar wear into hot dust.`);
  if (drill.dry < .6 || board.dry < .6) why.push('The wood is still damp. Dry it first, ideally beside a fire or under a roof.');
  if (drill.q < .45 && c !== 'plough') why.push('A crooked spindle wobbles in the hollow and loses its heat.');
  const heat = power * Math.sqrt(Math.max(0, sp * bd));
  ember = clamp(4 * heat * (.3 + .7 * skill) - .04, 0, .95);
  minutes = Math.round(3 + 40 * (1 - Math.min(1, heat * 1.6)));
  const hardD = Wd ? Wd.hard : 3, boardLen = board.k === 'stick' ? 8 : board.k === 'pole' ? 14 : 24;
  lasts = Math.max(2, Math.round(Math.min(c === 'plough' ? 10 + hardD * 2 : 4 + hardD * 4 * (.5 + drill.q), boardLen)));
  if (!t) why.push('There is no tinder to blow the ember into flame.');
  else if (ts < .35) why.push('The tinder is poor: shred it into a fluffy nest and keep it dry.');
  return { ember, catch: ts, ok: ember * ts, minutes, lasts, why, heat };
}
// ---- designs (the plan) and kits (made objects)
function newDesign(b, concept) { b.mkDesigns = b.mkDesigns || []; const v = b.mkDesigns.filter(d => d.concept === concept).length + 1;
  const d = { id: 'md' + (b.mkSeq = (b.mkSeq || 0) + 1), concept, ver: v, parts: {} }; for (const r in CONCEPTS[concept].roles) d.parts[r] = { k: null, sp: null, steps: [] }; b.mkDesigns.push(d); return d; }
function designChoice(b, d, r) { const p = d.parts[r]; if (!p.k) return null; return choicesFor(b, CONCEPTS[d.concept].roles[r]).find(c => c.k === p.k && c.sp === p.sp) || null; }
function designProfile(R, b, d, skill) { // what the kit would be like if a maker of this skill made it today
  const parts = {}; for (const r in d.parts) { const ch = designChoice(b, d, r); if (ch) parts[r] = preparePiece(b, ch, d.parts[r].steps, () => skill); }
  return judgeKit(b, d.concept, parts, skill, R.rainToday > 4);
}
function fireMaker(b) { // the adult most practised at making fire, or else at carving
  let best = null, v = -1; for (const p of b.people) if (p.age >= 14 && !p.ord) { const s = skillOf(p, 'fire') * 2 + skillOf(p, 'carve') + (p.apt && p.apt.craft || 0) * .1; if (s > v) { v = s; best = p; } } return best;
}
function mDice(R, b) { b.mkDice = (b.mkDice || 0) + 1; return hash2(R.day, b.mkDice, 4242 + regionSeed(R) % 100000); }
function makerFor(b, c) { return CONCEPTS[c].goal === 'tool' && typeof toolMaker === 'function' ? toolMaker(b, c) : fireMaker(b); }
function startMaking(R, b, d) { // take the pieces now; the maker works on it for some days
  const C = CONCEPTS[d.concept], who = makerFor(b, d.concept); if (!who) return 'Nobody old enough to make it.';
  for (const r in d.parts) { const role = C.roles[r]; if (!d.parts[r].k) { if (role.opt) continue; return `Pick something for the ${role.name.toLowerCase()}.`; }
    const ch = designChoice(b, d, r), need = roleNeed(d, r); if (!ch || ch.n < need - .5 || (!ch.k.startsWith("f:") && (b.items[ch.k] || 0) < need - .5)) return `Not enough ${pieceName(d.parts[r].k).toLowerCase()} for the ${role.name.toLowerCase()}${need > 1 ? ` (it takes ${need})` : ''}.`; }
  const sk = k => skillOf(who, k), parts = {}; let held = 0;
  for (const r in d.parts) { if (!d.parts[r].k) continue; const ch = designChoice(b, d, r), need = roleNeed(d, r); parts[r] = preparePiece(b, ch, d.parts[r].steps, k => clamp(sk(k) + (mDice(R, b) - .5) * .2, 0, 1));
    if (ch.k.startsWith('f:')) useFind(R, b, ch.k.slice(2), 1); else { const L = b.lots && b.lots[ch.k] && b.lots[ch.k][ch.sp], c0 = itemC(b, ch.k), got = useItem(b, ch.k, need); if (L) L.n = Math.max(0, L.n - got);
      const waste = Math.min(.9, d.parts[r].steps.reduce((a, s) => a + (PREP[s] && PREP[s].waste || 0), 0)); if (waste) R.litC[b.camp] += c0 * got * waste; /* shavings and chips go back to the ground */
      held += c0 * got * (1 - waste); } }
  if (C.goal === 'tool') b.C += held; // what goes into a tool stays with the band while it is being made
  b.making = b.making || []; b.making.push({ did: d.id, who: who.id, left: Math.max(1, Math.ceil(stepDays(d) * (C.goal === 'tool' ? 2 : 3))), parts, held });
  lifeLog(R, who, `Started making ${C.short.toLowerCase()} version ${d.ver}.`);
  msg(R, `${nameOf(R, who)} starts making ${C.short.toLowerCase()} version ${d.ver}.`); return '';
}
function makeStep(R, b) {
  if (typeof fireQuestStep === 'function') fireQuestStep(R, b);
  if (typeof toolStep === 'function') toolStep(R, b); // tools seen at work, and broken tools replaced
  if (!b.making) return;
  for (const m of b.making) { if (!b.people.some(p => p.id === m.who)) { m.left = 0; m.lost = 1; if (m.held) { b.C -= m.held; R.litC[b.camp] += m.held; } continue; } m.left--; }
  for (const m of b.making.filter(m => m.left <= 0)) {
    if (m.lost) continue; const d = b.mkDesigns.find(x => x.id === m.did), who = b.people.find(p => p.id === m.who);
    if (CONCEPTS[d.concept].goal === 'tool') { finishTool(R, b, m, d, who); continue; }
    b.kits = b.kits || []; b.kits.push({ id: 'k' + (b.mkSeq = (b.mkSeq || 0) + 1), did: m.did, concept: d.concept, ver: d.ver, parts: m.parts, used: 0, tries: 0, made: R.day, maker: m.who });
    msg(R, `${nameOf(R, who)} finished ${CONCEPTS[d.concept].short.toLowerCase()} version ${d.ver}.`, 'good');
  }
  b.making = b.making.filter(m => m.left > 0);
  // fire on demand: when the fire is out, the fire-maker lights it again at dusk with the best kit the band has
  if (!b.fire.lit && b.makeFire !== false && b.known.fireMadeBy && (b.kits || []).length && R.day % TICKS_PER_DAY === DUSK_TICK) {
    const who = fireMaker(b), sk = who ? skillOf(who, 'fire') : 0, kit = b.kits.slice().sort((x, y) => judgeKit(b, y.concept, y.parts, sk, R.rainToday > 4).ok - judgeKit(b, x.concept, x.parts, sk, R.rainToday > 4).ok)[0];
    if (kit && kit.lastTry !== R.day) { kit.lastTry = R.day; tryKit(R, b, kit, who); } }
  for (const k of b.kits || []) for (const r in k.parts) { const pc = k.parts[r]; if (pc.k !== 'f:pyrite' && pc.k !== 'flint' && pc.k !== 'pebble') lotDryOne(R, b, pc); }
}
function lotDryOne(R, b, pc) { const w = clamp((R.rainToday - 2) / 6, 0, 1), roof = R.cave && R.cave[b.camp] || (b.shelter || 0) >= 4; const target = roof ? .97 - .07 * w : .8 - .55 * w; pc.dry += (target - pc.dry) * (roof ? .04 : .04 + .08 * w); }
// one real attempt with a kit: the result names what happened
function tryKit(R, b, kit, who) {
  who = who || fireMaker(b); if (!who) return { ok: false, text: 'Nobody is there to try it.' };
  const s = skillOf(who, 'fire'), P = judgeKit(b, kit.concept, kit.parts, s, R.rainToday > 4), nm = nameOf(R, who);
  kit.tries++; kit.used++;
  const e = mDice(R, b) < P.ember, c = e && mDice(R, b) < P.catch;
  giveSkill(who, 'fire', Math.min(1, s + (c ? .08 : e ? .05 : .025)));
  let text;
  if (c) text = `${nm} worked the ${CONCEPTS[kit.concept].short.toLowerCase()} for ${P.minutes} minutes. Smoke, a glowing ember, then a flame in the tinder: fire, made by their own hands!`;
  else if (e) text = `${nm} got an ember after ${P.minutes} minutes, but it died in the tinder.${P.why.find(w => /tinder|fungus|Sparks/.test(w)) ? ' ' + P.why.find(w => /tinder|fungus|Sparks/.test(w)) : ''}`;
  else text = `${nm} worked until ${pronounOf(who)} hands were sore. ${kit.concept === 'strike' ? 'Sparks, but nothing caught.' : 'Smoke, but no ember.'}${P.why.length ? ' ' + P.why[0] : ''}`;
  if (kit.used >= P.lasts) { text += ` The ${CONCEPTS[kit.concept].short.toLowerCase()} is worn out now.`; b.kits = b.kits.filter(k => k !== kit); }
  if (c) { b.fire.lit = true; b.fire.fuel = Math.max(b.fire.fuel || 0, 1); if (!b.known.fireMade) { b.known.fireMade = 1; b.known.fireMadeBy = kit.concept; } kit.fires = (kit.fires || 0) + 1; }
  lifeLog(R, who, c ? 'Made fire.' : 'Tried to make fire and failed.');
  (b.fireLog = b.fireLog || []).unshift({ day: R.day, text, ok: c, kit: kit.id }); if (b.fireLog.length > 20) b.fireLog.length = 20;
  msg(R, text, c ? 'good' : 'info'); return { ok: c, text };
}
function pronounOf(p) { return typeof pronoun === 'function' ? pronoun(p, 'their') : 'their'; }
// ---- the council talks over how fire could be made: an agreed idea becomes something to build on the bench
function proposableConcepts(b) { // only what someone has actually seen happen can be talked over
  const out = [], has = k => (b.mkIdeas || []).includes(k), found = [...new Set(b.mkFound || [])];
  for (const k of ['strike', 'handDrill', 'plough']) if (found.includes(k) && !has(k)) out.push(k);
  if (!has('bowDrill') && has('handDrill') && typeof hasCord === 'function' && hasCord(b)) out.push('bowDrill');
  for (const k of found) if (CONCEPTS[k] && CONCEPTS[k].goal === 'tool' && !has(k)) out.push(k);
  return out;
}
const CONCEPT_TALK = {
  handDrill: who => `${who} rubs a stick between their palms against a dead branch. "Feel how hot it gets. If we spin it long enough on soft wood, maybe it smokes like the sky fire."`,
  plough: who => `${who} pushes a stick hard along a log, back and forth. "Fast and hard, and the wood gets hot. Hot enough to burn?"`,
  strike: who => `${who} knocks the firestone against a flint in the dark. Tiny sparks jump. "These are little fires. If they fell on something that loves to burn..."`,
  bowDrill: who => `${who} winds a cord around a stick and pulls. The stick spins by itself, fast. "A bent pole with a cord would spin it for us, and our hands would not tire."`,
};
function agreeConcept(R, b, k) {
  const first = !(b.mkIdeas || []).length; // the first fire idea is talked over at once: nothing matters more
  if (!first && (b.tries || 0) < 1) return 'No topics left tonight. The council meets again ' + meetWhen(R, b) + '.';
  if (!first) b.tries--; (b.mkIdeas = b.mkIdeas || []).push(k); const p = (b.mkSeer && b.mkSeer[k] && b.people.find(q => q.id === b.mkSeer[k])) || makerFor(b, k), who = p ? nameOf(R, p) : 'Someone';
  const t = CONCEPT_TALK[k] ? CONCEPT_TALK[k](who) : typeof toolTalk === 'function' ? toolTalk(k, who) : '';
  if (CONCEPTS[k].goal === 'tool' && typeof toolAgreed === 'function') toolAgreed(R, b, k, p, who);
  msg(R, `${t} The band agrees to try: ${CONCEPTS[k].name.toLowerCase()}.${CONCEPTS[k].goal === 'tool' ? ' Work it out on the making bench.' : ''}`, 'good'); if (p) lifeLog(R, p, `Brought the idea: ${CONCEPTS[k].name.toLowerCase()}.`);
  return '';
}
// ================= the fire quest: the rain drowned the fire they carried; three ways back to it =================
// 1. ask the old clan far away (a gift, days of walking, and the embers can still die in the rain on the way home)
// 2. find a lightning fire after a storm and carry it home (the wildfire and 'Carry fire home' already exist)
// 3. stumble on it at work: sparks while knapping with a firestone, a smoking drill, a stick rubbed hard along a log.
//    An accident becomes an idea the council can talk over; then the making bench is for perfecting it.
function oldClan(R) { return (R.others || []).find(o => o.kind === 'clan' && o.pop > 0) || null; }
function errandDays(R, b, o) { return 2 * Math.ceil(dist(R, b.camp, o.camp) / 12) + 1; }
function giftFor(R, o) { return FOOD_PER_DAY * (o.fed > .8 ? 8 : o.fed > .6 ? 14 : 24); } // food (tC: person-days)  they ask for: more when the drought bites
function errandBlock(R, b) {
  const o = oldClan(R); if (!o) return 'The old clan is gone.';
  if (!o.fire) return 'The old clan has no fire either.';
  if (b.errand) return 'Your people are already on their way.';
  if (b.fire.lit) return 'Your fire is burning.';
  if (b.people.filter(p => p.age >= 14).length < 4) return 'Too few adults to send two away.';
  if (b.foodC < giftFor(R, o)) return 'You have no food to bring as a gift.';
  return '';
}
function qPick(R, b, salt, adult = true) { const a = b.people.filter(p => !adult || p.age >= 14); return a.length ? a[Math.floor(hash2(R.day, salt, regionSeed(R)) * a.length)] : null; }
function sendErrand(R, b) {
  const why = errandBlock(R, b); if (why) return why;
  const o = oldClan(R), gift = giftFor(R, o), who = qPick(R, b, 11);
  let left = gift; for (const k of ['nuts', 'roots', 'meat', 'berries', 'greens', 'fish', 'grain', 'seedmeal']) { const t = Math.min(left, b.food[k] || 0); b.food[k] = (b.food[k] || 0) - t; left -= t; }
  b.foodC -= gift - left; b.C -= gift - left; o.gift = (o.gift || 0) + gift - left; // the gift is theirs now: they eat it
  b.errand = { who: who.id, back: R.day + errandDays(R, b, o), asked: (b.errandsDone || 0) };
  msg(R, `${nameOf(R, who)} and another set out for the old clan, ${errandDays(R, b, o)} days there and back, with food as a gift.`);
  lifeLog(R, who, 'Walked back to the old clan to ask for fire.'); return '';
}
function errandStep(R, b) {
  const e = b.errand; if (!e) return;
  const who = b.people.find(p => p.id === e.who), o = oldClan(R);
  if (R.day < e.back) { if (R.day === e.back - 1 && R.rainToday > 9 && e.embers && hash2(R.day, 5, regionSeed(R)) < .5) { e.embers = false; e.drowned = true; } if (!e.answered && R.day >= e.back - Math.ceil(errandDays(R, b, o || { camp: b.camp }) / 2)) { e.answered = true; e.embers = !!(o && o.fire && o.fed > .45); } return; }
  b.errand = null; b.errandsDone = (b.errandsDone || 0) + 1; const nm = who ? nameOf(R, who) : 'Your messengers';
  if (e.drowned) return msg(R, `${nm} came back soaked. The old clan gave them embers in a horn, but a cloudburst on the way home killed them. All that walking for wet ash.`, 'bad');
  if (!e.embers) return msg(R, `${nm} came back empty-handed. The old clan is hungry from the drought and would not share even a coal. "Ask your visionary," they laughed.`, 'bad');
  b.fire.lit = true; b.fire.fuel = Math.max(b.fire.fuel || 0, 1); b.known.fireBegged = 1;
  msg(R, `${nm} came back with embers glowing in a horn packed with fungus. The elders of the old clan laughed: "The vision did not tell you how to keep a fire?" But you have fire again. Keep it alive this time.`, 'good');
}
// accidents at work: each one shows a way to make fire, once
const ACCIDENTS = {
  strike: { odds: (R, b) => (b.finds.pyrite && b.finds.pyrite.n > 0 ? 1 : 0) * ((b.items.flint || 0) > 0 ? 1.4 : .7) * (b.jobs.craft + .3 * b.jobs.gather + (b.making || []).length) * .006,
    text: (who, b) => `${who} was knapping with the heavy yellow stone as a hammer. Bright sparks jumped from it${knownFind(b, 'fungus') ? ' onto the dry fungus lying beside the stones. It smoked for a moment' : ', tiny and hot, and died on the ground'}.`,
    q: 'Could the sparks of the yellow stone feed a fire?' },
  handDrill: { odds: (R, b) => (b.jobs.craft + (b.making || []).length + .2 * b.jobs.gather) * (b.uses && (b.uses.pierce || b.uses.dig) ? 1 : .5) * .008,
    text: who => `${who} was boring a hole into a dry branch, twirling a stick between both palms. The tip turned black, and a thin thread of smoke rose from the hole.`,
    q: 'If we twirl a stick long enough on dry wood, could it burn?' },
  plough: { odds: (R, b) => (b.jobs.craft + .4 * b.jobs.gather + .1 * b.jobs.forage) * .0015,
    text: who => `${who} was rubbing a stick hard along a log to scrape it clean. The groove went brown and hot, and smelled of burning.`,
    q: 'Could rubbing wood hard enough make it burn?' },
};
function accidentStep(R, b) {
  b.mkFound = b.mkFound || []; const keen = b.fire.lit ? 1 : 2; // with the fire gone, people notice every wisp of smoke
  for (const k in ACCIDENTS) { if (b.mkFound.includes(k)) continue; const A = ACCIDENTS[k];
    if (hash2(R.day, k.length * 13 + 7, regionSeed(R)) >= A.odds(R, b) * keen) continue;
    const p = qPick(R, b, k.length + 3); if (!p) continue; const nm = nameOf(R, p);
    b.mkFound.push(k); lifeLog(R, p, 'Saw something strange at work: ' + A.q.toLowerCase()); if (typeof tqDraft === 'function') tqDraft(R, b, k, nm);
    let t = A.text(nm, b);
    if (k === 'strike' && knownFind(b, 'fungus') && !b.fire.lit && R.rainToday < 2 && hash2(R.day, 99, regionSeed(R)) < .25) { // sometimes the accident itself gives fire
      b.fire.lit = true; b.fire.fuel = Math.max(b.fire.fuel || 0, 1); b.known.fireMade = 1; b.known.fireMadeBy = 'strike'; (b.mkIdeas = b.mkIdeas || []).push('strike'); giveSkill(p, 'fire', .3);
      t += ` ${nm} blew on it without thinking. It glowed, then a flame! Everyone shouts. Can it be done again?`;
    } else t += ` "${A.q}"`;
    msg(R, t, 'good'); (b.fireLog = b.fireLog || []).unshift({ day: R.day, text: t, ok: !!b.known.fireMadeBy && k === 'strike' }); if (typeof moment === 'function') moment(R, b, p, 'wise', b.known.fireMadeBy && k === 'strike' ? 'Fire from a stone!' : 'Something strange at work', t);
    return;
  }
}
function lightningStep(R, b) { // smoke on the horizon while the band has no fire
  if (R.lastStrike == null || R.lastStrike === b.seenStrike) return; b.seenStrike = R.lastStrike;
  if (b.fire.lit) return; const d = Math.round(dist(R, b.camp, R.lastStrike));
  msg(R, `Smoke on the horizon, ${d} tiles to the ${dirName(R, b.camp, R.lastStrike)}: lightning set the woods alight. Right-click the burning place to carry fire home before the rain puts it out.`, 'warn');
}
function fireQuestStep(R, b) { errandStep(R, b); accidentStep(R, b); lightningStep(R, b); }
