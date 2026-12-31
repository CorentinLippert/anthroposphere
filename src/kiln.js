// ---------------------------------------------------------------- fire technology: pits, kilns and furnaces
// The player designs a fire structure from parts. Physics stays fixed: how hot it gets follows from how much
// air goes through the fuel and how much heat the walls hold in; what happens inside follows real thresholds
// (clay turns to pottery from about 600 °C, copper melts at 1085 °C, charcoal forms in 400-700 °C with little air).
const MATTER = [ // fixed physical facts, shown on the thermometer
  [150, 'Meat cooks', 'Meat cooks'], [232, 'Tin melts', 'Tin melts'], [250, 'Wood chars; pointed wood hardens', 'Wood chars'], [327, 'Lead melts', 'Lead melts'], [400, 'Charcoal forms when air is kept out', 'Charcoal forms'],
  [600, 'Clay turns to pottery', 'Pottery'], [900, 'Hard-fired pottery; limestone burns to lime', 'Hard pottery, lime'], [962, 'Silver melts', 'Silver melts'], [1064, 'Gold melts', 'Gold melts'],
  [1085, 'Copper melts and runs together', 'Copper melts'], [1200, 'Stoneware; iron can be won as a spongy bloom', 'Stoneware, iron'], [1400, 'Sand and ash melt into glass', 'Glass'], [1538, 'Iron melts', 'Iron melts'],
];
const KPARTS = {
  base: {
    open: { name: 'Open ground', L: 3, sym: 'kOpen', why: 'A fire on bare ground loses heat on every side.' },
    ring: { name: 'Ring of stones', L: 2.7, sym: 'build', need: 'use:build', cost: { pebble: 8 }, days: .5, why: 'Stones shelter the embers from wind.' },
    pit:  { name: 'Dug pit', L: 2.07, sym: 'dig', need: 'cap:dig', days: 1.5, why: 'Earth all round holds the heat in.' },
  },
  wall: {
    none:  { name: 'No walls', mul: 1, sym: 'apart' },
    stone: { name: 'Stacked stone wall', mul: .85, sym: 'build', need: 'use:build', cost: { pebble: 14 }, days: 1, why: 'Stones block the wind but leak through the gaps.' },
    clay:  { name: 'Clay-plastered wall', mul: .69, sym: 'pinch', need: 'mat:clay', cost: { clay: 8 }, days: 1.5, why: 'Clay seals the gaps and bakes hard in place.' },
  },
  top: {
    none:    { name: 'Open top', mul: 1, P: 0, sym: 'apart' },
    dome:    { name: 'Clay dome', mul: .7, P: .3, sym: 'kDome', need: 'op:shapePot', wall: true, cost: { clay: 10 }, days: 2, why: 'A roof reflects the heat back down.' },
    chimney: { name: 'Dome with a chimney', mul: .7, P: .9, sym: 'kChim', need: 'op:shapePot', wall: true, cost: { clay: 14 }, days: 2.5, why: 'Hot air rises up the chimney and pulls fresh air in below.' },
  },
};
const KFUEL = { log: { name: 'Wood (logs, or 10 dead branches per log)', cap: 1150, P: 1, per: 2 }, charcoal: { name: 'Charcoal', cap: 1450, P: .6, per: 3 } };
function kSpec0() { return { base: 'open', wall: 'none', top: 'none', tunnels: 0, blowers: 0, tubes: 0, bellows: 0, fuel: 'log', seal: false }; }
function kNeedOk(b, need) {
  if (!need) return [true, ''];
  const [t, k] = need.split(':');
  if (t === 'use') return knowsUse(b, k) ? [true, ''] : [false, `first find out that things can be ${k === 'build' ? 'piled up to build' : k}`];
  if (t === 'cap') return knowsUse(b, k) ? [true, ''] : [false, `first find out that you can ${k} (at the council: talk a thing over for something)`];
  if (t === 'mat') return matState(b, k) >= 2 ? [true, ''] : [false, `nobody knows ${RAW[k].name.toLowerCase()} yet`];
  if (t === 'op') return knows(b, k) ? [true, ''] : [false, `first learn: ${techName0(k).toLowerCase()}`];
  if (t === 'k') return knows(b, k) ? [true, ''] : [false, `first discover: ${techName0(k).toLowerCase()}`];
  return [true, ''];
}
// can this spec be built and fired by this band? returns a list of problems
function kCheck(b, S) {
  const out = [];
  for (const g of ['base', 'wall', 'top']) { const P = KPARTS[g][S[g]]; const [ok, why] = kNeedOk(b, P.need); if (!ok) out.push(`${P.name}: ${why}`); if (P.wall && S.wall === 'none') out.push(`${P.name}: needs walls to rest on`); }
  if (S.tunnels) { if (!knows(b, 'draft')) out.push('Air tunnels: first find out that air makes fire hotter'); else if (!knowsUse(b, 'dig')) out.push('Air tunnels: first find out that you can dig'); }
  if (S.blowers && !knows(b, 'draft')) out.push('People blowing: first find out that air makes fire hotter');
  if (S.tubes && !knows(b, 'tube')) out.push('Clay pipes: first find out how to make a clay pipe');
  if (S.bellows && !knows(b, 'bellows')) out.push('Bellows: first find out how a hide bag can blow');
  if (S.fuel === 'charcoal' && !knows(b, 'charcoal')) out.push('Charcoal: nobody knows how to make it yet');
  return out;
}
// what it costs to build
function kCost(b, S) {
  const c = {}; let days = .2; const add = (k, n) => c[k] = (c[k] || 0) + n;
  for (const g of ['base', 'wall', 'top']) { const P = KPARTS[g][S[g]]; for (const k in P.cost || {}) add(k, P.cost[k]); days += P.days || 0; }
  days += S.tunnels * .6; if (S.tubes) add('clay', S.tubes * 2); days += S.tubes * .3;
  if (S.bellows) { const h = scrapedHide(b); add(h || 'hide', S.bellows); const cd = typeof bestCord === 'function' ? bestCord(b) : null; add(cd || 'cord', S.bellows); days += S.bellows; }
  return { items: c, days: Math.round(days * 10) / 10 };
}
function scrapedHide(b) { for (const k in b.designs) { const d = b.designs[k]; if (d.props.scraped && (b.items[k] || 0) > 0) return k; } for (const k in b.designs) if (b.designs[k].props.scraped) return k; return null; }
// how much air goes through the fuel, how much heat the structure holds, and the peak temperature that gives
function kPhysics(b, S) {
  const F = KFUEL[S.fuel] || KFUEL.log, base = KPARTS.base[S.base], wall = KPARTS.wall[S.wall], top = KPARTS.top[S.top];
  let L = base.L * wall.mul * top.mul;
  const pipe = S.tubes > 0 ? .45 : knows(b, 'blowpipe') ? .28 : .15; // breath through a clay pipe reaches the hot core; through a reed it must stay back
  let P = F.P + (top.P || 0) + S.tunnels * .3 + Math.min(S.blowers, 8) * pipe + S.bellows * 1.2 * (S.tubes > 0 ? 1 : .6);
  const air = P;
  if (S.seal) { P = .5; L = Math.min(L, 1.6); } // smothered under earth: it smoulders, and the earth cover holds the heat
  const T = 20 + (F.cap - 20) * (1 - Math.exp(-1.9 * P / L));
  const reducing = S.seal || (S.fuel === 'charcoal' && (S.base === 'pit' || S.wall !== 'none'));
  return { T, L, P, air, reducing, fuel: F, fuelN: F.per + (S.wall !== 'none' ? 1 : 0) + (S.top !== 'none' ? 1 : 0) };
}
function kUses(S) { const u = []; if (S.tunnels || S.blowers || S.bellows) u.push('draft'); if (S.blowers) u.push('blowpipe'); if (S.tubes) u.push('tube'); if (S.bellows) u.push('bellows'); return u; }
function kilnPutToUse(b, k) { return !!((b.kilnUsed || {})[k] || (b.kilns || []).some(x => x.built && kUses(x.spec).includes(k))); }
function kNear(R, b, k) { const S = R.S, x = k.tile % S, y = (k.tile / S) | 0, cx = b.camp % S, cy = (b.camp / S) | 0; return Math.abs(x - cx) + Math.abs(y - cy) <= 3; }
// firings a fire pit or kiln stands before it cracks: clay walls bake harder with use, stone spalls in the heat
function kLife(S) { return S.wall === 'clay' ? 50 : S.wall === 'stone' ? 30 : S.base === 'open' ? 1e9 : 80; }
function kilnWorn(R, b, k) { if ((k.wear || 0) < 1) return ''; if (k.in) madeCrack(R, b, k); b.kilns = b.kilns.filter(x => x !== k); b.C -= k.C || 0; R.litC[k.tile] += k.C || 0; return ` After ${k.runs} firings the walls cracked apart: "${k.name}" must be built again.`; }
function kilnBest(b) { let best = 0; for (const k of b.kilns || []) if (k.built && k.near && !k.spec.seal) best = Math.max(best, kPhysics(b, k.spec).T); return best; }
// build: materials are taken now, the makers then spend days on it
function kilnStart(R, b, S, name) {
  const pr = kCheck(b, S); if (pr.length) return { ok: false, text: pr[0] };
  const c = kCost(b, S); for (const k in c.items) if ((b.items[k] || 0) < c.items[k]) return { ok: false, text: `Not enough ${itemName0(b, k).toLowerCase()} (need ${c.items[k]}).` };
  let held = 0; for (const k in c.items) { held += itemC(b, k) * c.items[k]; useItem(b, k, c.items[k]); } // carbon in hide and cord stays with the structure
  b.kilns = b.kilns || []; const k = { id: 'k' + (b.nextId++), name: name || 'Fire pit', spec: Object.assign({}, S), tile: b.camp, left: c.days, built: false, C: held, day: R.day, runs: 0, paid: c.items };
  b.C += held; k.near = true; b.kilns.push(k);
  msg(R, `The band started building "${k.name}". It takes ${dur(c.days)} of work.`, 'info');
  return { ok: true, k };
}
// ---- who digs and builds it: people with a name, like the builders of a shelter (build.js). k.own: the player chose them
const KCREW = 2;
const kilnCrew = (b, k) => b.people.filter(p => p.ord && p.ord.kind === 'kiln' && p.ord.k === k.id);
const kilnOpen = b => (b.kilns || []).find(k => !k.built && k.near) || null; // the one being worked on now
function kilnAdd(R, b, k, p, auto) { if (!k || k.built) return 'It is finished already.'; if (b.trek) return 'They are still walking. Wait until they have made camp.'; if (!kNear(R, b, k)) return 'It is too far from camp.'; if (p.ord && p.ord.kind === 'kiln' && p.ord.k === k.id) return '';
  const why = giveOrder(R, b, p, { kind: 'kiln', k: k.id, idx: -1, auto: !!auto }); if (!why && !auto) k.own = true; return why; }
function kilnDrop(R, b, p) { const k = (b.kilns || []).find(k => p.ord && k.id === p.ord.k); if (k) k.own = true; endOrder(R, b, p, true); }
function kilnHands(R, b, k) { // left to themselves: whoever is free comes, and if everybody has a job one of them leaves it for a while
  if (k.own) return; const team = kilnCrew(b, k), want = b.fed < .8 ? 1 : KCREW, fit = p => p.age >= 12 && p.health > .4 && p.mode !== 'order' && p.mode !== 'pin', by = (x, y) => sbXp(y) + aptScore(y, 'build') * 3 - sbXp(x) - aptScore(x, 'build') * 3;
  while (team.length < want) { assignRoles(b); const L = b.people.filter(fit).sort(by), of = r => L.find(p => p.role === r), p = of('idle') || (b.queue.length ? null : of('craft')) || (!team.length || b.jobs.gather > 1 ? of('gather') : null) || (!team.length ? of('craft') || of('forage') || of('fish') || of('hunt') || of('fire') : null); if (!p || kilnAdd(R, b, k, p, true)) return; team.push(p); } }
// the player changes their mind before it is finished: the materials go back to the pile
function kilnCancel(R, b, k) { if (k.built || k.in) return; for (const p of kilnCrew(b, k)) endOrder(R, b, p, true); let C = 0; const it = k.paid || {}; for (const i in it) { C += itemC(b, i) * it[i]; addItem(b, i, it[i]); } b.C -= C; const rest = Math.max(0, (k.C || 0) - C); b.C -= rest; R.litC[k.tile] += rest; b.kilns = b.kilns.filter(x => x !== k); }
function kilnBuildStep(R, b) {
  if ((b.kilns || []).some(k => k.in && !sbById(b, k.in))) b.kilns = b.kilns.filter(k => !k.in || sbById(b, k.in)); // the building over it is gone
  for (const k of b.kilns || []) k.near = kNear(R, b, k);
  const k = b.trek ? null : kilnOpen(b); for (const p of b.people) if (p.ord && p.ord.kind === 'kiln' && (!k || p.ord.k !== k.id)) endOrder(R, b, p, true);
  if (!k) return; kilnHands(R, b, k); if (nightTick(R)) return;
  for (const p of kilnCrew(b, k)) { const w = Math.min(k.left, workerSkill(p, 'build', b) * (p.health < .5 ? .6 : 1) * WORK_DAY); k.left -= w; xp(p, 'build', w * 1.5 * xpMult(p, 'build')); }
  if (k.left <= 1e-9) { for (const p of kilnCrew(b, k)) endOrder(R, b, p, true); kilnReady(R, b, k); }
}
// finished: it can be fired from now on
function kilnReady(R, b, k) { k.built = true; const ph = kPhysics(b, k.spec); k.T = ph.T;
  const u = b.kilnUsed = b.kilnUsed || {}; if (k.spec.tunnels || k.spec.blowers || k.spec.bellows) u.draft = 1; if (k.spec.blowers && knows(b, 'blowpipe')) u.blowpipe = 1; if (k.spec.tubes) u.tube = 1; if (k.spec.bellows) u.bellows = 1; if (k.spec.fuel === 'charcoal') u.charcoal = 1;
  msg(R, `"${k.name}" is built. Fired with ${ph.fuel.name.toLowerCase()} it should reach about ${Math.round(ph.T / 10) * 10} °C.`, 'good'); }
// burn a load of fuel in the best kiln (used when the makers fire pottery)
function kilnFuel(R, b) {
  let best = null, bt = 0; for (const k of b.kilns || []) if (k.built && kNear(R, b, k)) { const t = kPhysics(b, k.spec).T; if (t > bt) { bt = t; best = k; } }
  if (best) burnFuel(R, b, best.spec.fuel, kPhysics(b, best.spec).fuelN);
}
function burnFuel(R, b, fk, need) { // logs first, then dead branches (10 for a log); the carbon goes up as CO2
  const used = useItem(b, fk, Math.min(b.items[fk] || 0, need)); let C = used * itemC(b, fk);
  if (used < need && fk === 'log') C += useItem(b, 'stick', (need - used) * 10) * RAW.stick.C;
  R.co2[airOf(R, b.camp)] += C;
}
// fire it once with a load inside: real outcomes from temperature and air
function kilnRun(R, b, k, load, n) {
  if (!k.built) return { ok: false, text: 'It is not finished yet.' };
  if (!kNear(R, b, k)) return { ok: false, text: 'It is too far from camp.' };
  const ph = kPhysics(b, k.spec), fk = k.spec.fuel, need = ph.fuelN;
  const have = (b.items[fk] || 0) + (fk === 'log' ? Math.floor((b.items.stick || 0) / 10) : 0);
  if (have < need) return { ok: false, text: fk === 'log' ? `It needs ${need} logs' worth of wood to fire: ${need} logs, or ${need * 10} dead branches.` : `It needs ${need} charcoal to fire.` };
  if (k.spec.blowers > adults(b)) return { ok: false, text: 'There are not enough adults to blow.' };
  if (!b.fire.lit && !b.known.fireMade) return { ok: false, text: 'Nobody can light it: the band has no fire.' };
  if (load && !(load.startsWith('f:') ? (b.finds[load.slice(2)] || {}).n >= n : (b.items[load] || 0) >= n)) return { ok: false, text: 'You do not have that much of it.' };
  const damp = fk === 'log' && fuelHeld(b) > 0 ? fuelWet(b) / fuelHeld(b) : 0, a = airOf(R, b.camp); burnFuel(R, b, fk, need);
  k.runs++; const T = ph.T * (.95 + R.rnd() * .08) * (1 - .25 * damp); k.wear = (k.wear || 0) + (T > 1200 ? 2 : 1) / kLife(k.spec); const p = someAdult(R, b), who = p ? nameOf(R, p) : 'Someone';
  const t = Math.round(T / 10) * 10, atm = ph.reducing ? 'smoky, starved of air (reducing)' : 'bright, with plenty of air (oxidising)';
  let text = `${who} fired "${k.name}". It peaked near ${t} °C, ${atm}. `, hit = null; if (damp > .3) text += 'Much of the wood was wet and stole heat from the fire. ';
  const credit = key => { if (knows(b, key)) return; (b.know.kiln = b.know.kiln || {})[key] = 1; b.know.who[key] = who; b.know.from[key] = [k.id]; if (p) giveSkill(p, key, 1); (b.skillMax = b.skillMax || {})[key] = 1; (b.kilnUsed = b.kilnUsed || {})[key] = 1; hit = key; };
  if (!load) text += T >= 600 ? 'Hot enough to fire clay.' : 'Not hot enough for clay yet.';
  else if (load.startsWith('f:') && load.slice(2) === 'malachite') {
    useFind(R, b, 'malachite', n);
    if (ph.reducing && T >= 1085) { const cu = Math.floor(n / 2); addItem(b, 'copper', cu); b.mats.copper = 3; credit('smelt'); text += cu ? `The green stone gave up its metal: ${cu} lump${cu > 1 ? 's' : ''} of copper ran together in the charcoal.` : 'A little copper, too little to use. Put in more green stone.'; }
    else if (ph.reducing && T >= 700) text += 'Tiny red beads of metal are stuck in the slag: something is in there, but it needs to get hotter (copper only runs together at 1085 °C).';
    else if (T >= 700) text += 'The green stone turned black, nothing more. With this much air the metal stays locked in the stone. Charcoal in a closed pit eats the air.';
    else text += 'The green stone only darkened. Far too cool.';
  } else if (load === 'log' || load === 'stick') {
    const lc = useItem(b, load, n) * RAW[load].C;
    if (k.spec.seal && T >= 350 && T <= 750) { const per = load === 'log' ? 3 : .05, cc = Math.floor(n * per + 1e-9); addItem(b, 'charcoal', cc); b.mats.charcoal = 3; R.co2[a] += lc - cc * RAW.charcoal.C; credit('charcoal'); text += `Smothered under earth, the wood charred instead of burning: ${cc} charcoal. Most of the wood's carbon still went up as smoke.`; }
    else { R.co2[a] += lc; text += k.spec.seal ? 'It smouldered too cool and too long; the wood is spoiled.' : 'With air everywhere the wood simply burned away. To char it, cover it and keep the air out.'; }
  } else if (b.designs[load] && b.designs[load].design.parts.some(pt => RAW[pt.src] && RAW[pt.src].cls === 'clay')) {
    const d = b.designs[load]; useItem(b, load, n);
    if (T >= 600) { credit('fireClay'); text += T >= 900 ? `The ${d.name} came out hard-fired and rings when tapped. Now the makers can fire clay things in this kiln.` : `The ${d.name} came out as pottery: hard, and no longer soft in water. Hotter would be stronger.`; }
    else if (T >= 450) text += `The ${d.name} cracked and crumbles when wet: half-baked. It needs 600 °C or more.`;
    else text += `The ${d.name} came out dry but still raw clay.`;
  } else text += 'It came out scorched, nothing else.';
  if (hit) { const ins = INSIGHTS.find(i => i.k === hit); text += ' ' + ins.s.replace('{n}', who); msg(R, ins.s.replace('{n}', who), 'good'); }
  if (k.in) text += fbKiln(R, b, k); else { const got = pitSparks(R, b, k); if (got) { text += got; msg(R, `"${k.name}" was fired.${got}`, 'bad'); } }
  text += kilnWorn(R, b, k);
  k.last = { day: R.day, T, text }; (b.kilnLog = b.kilnLog || []).unshift({ day: R.day, k: k.name, T, text }); b.kilnLog.length = Math.min(b.kilnLog.length, 8);
  return { ok: true, text, hit, T };
}
