// ---------------------------------------------------------------- big game and the ways of the hunt
// Mammoths walk the cold valleys in small herds: a mountain of meat, hide, sinew and bone, but a single hunter who
// goes near one is trampled. Only many hunters together, with a plan, bring one down. Plans are ideas: a hunter who
// has watched the herds long enough thinks of one, brings it to the council, and once agreed the band hunts that way.
const HUNT_WAYS = {
  ambush: { name: 'Wait for them at the water', short: 'Ambush at the water',
    pitch: 'Every evening they come down to drink at the same place. We hide downwind in the reeds and wait, and strike all together when they lower their heads.',
    doubt: ['Waiting all day while the children go hungry?', 'If the wind turns, they smell us and we have wasted the day.'],
    fx: 'Hunters bring down game more often, and three or more can take on a mammoth together.', min: 2 },
  drive: { name: 'Drive the herd over the edge', short: 'Drive hunt',
    pitch: 'We do not have to fight them. We spread out wide, shout and wave fire and branches, and drive the whole herd into the bog or over the drop. Then they cannot run.',
    doubt: ['Everyone must be there, even the young ones. Who keeps the camp?', 'We would kill more than we can eat. The rest rots.'],
    fx: 'With five or more hunters, a whole herd can be driven into a bog or over a steep edge: a huge kill, most of it lost unless the band can keep meat.', min: 5, needLand: 1 },
  pit: { name: 'Dig a pit with stakes in it', short: 'Pit traps',
    pitch: 'We dig a deep pit on their path, put sharp stakes in the bottom and hide it under branches. It hunts for us while we sleep.',
    doubt: ['Days of digging for an animal that walks around it?', 'And if one of our children falls in?'],
    fx: 'Pits on the game trails catch an animal now and then with nobody there. Needs something good to dig with.', min: 0, needDig: 15 },
};
function huntKnows(b, w) { return !!(b.huntWays && b.huntWays[w]); }
// the herds that live in this valley: mammoths only where the winters are long
function mammothInit(R) { if (R._mammothInit) return; R._mammothInit = 1; if (!R.herds || !R.climate || R.climate.baseT > 13) return;
  let i = -1; for (let t = 0; t < 600; t++) { const j = Math.floor(hash2(t, 77, R.seed) * R.N); if (R.type[j] === 0 && R.herbC[j] > .1 && R.bioC[j] < 15 && (!R.band || dist(R, j, R.band.camp) > 12)) { i = j; break; } }
  if (i >= 0) { const C = .45; R.herds.push({ idx: i, C, kind: 'mammoth' }); R.litC[i] -= C; if (R.litC[i] < 0) { R.somC[i] += R.litC[i]; R.litC[i] = 0; } } } // the herd's carbon was already in the valley's soil
// can the land around this herd trap it (a bog, a steep drop)?
function trapLand(R, i) { for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const x = i % R.S + dx, y = ((i / R.S) | 0) + dy; if (x < 0 || y < 0 || x >= R.S || y >= R.S) continue; const j = y * R.S + x;
  if (R.marsh && R.marsh[j]) return 'bog'; for (const k of nbrs8(R, j)) if (R.elev[j] - R.elev[k] > .07) return 'edge'; } return ''; }
// hunters who have watched the game long enough think of a better way; it waits for the council
function huntIdeaStep(R, b) {
  if (R.day % TICKS_PER_DAY !== 9) return; b.huntIdeas = b.huntIdeas || [];
  const hunters = b.people.filter(p => p.age >= 14 && ((p.xp || {}).hunt || 0) >= 6); if (!hunters.length) return;
  const sawBig = (R.herds || []).some(h => h.kind === 'mammoth' && b.seen && b.seen[h.idx]);
  if (sawBig && !b.know.sawMammoth) { b.know.sawMammoth = 1; msg(R, 'Far off, a herd of mammoths: huge, shaggy, with long curved tusks. Nobody goes near them alone.', 'warn'); }
  for (const w in HUNT_WAYS) { if (huntKnows(b, w) || b.huntIdeas.some(x => x.w === w && !x.aside)) continue; const H = HUNT_WAYS[w];
    if (w === 'drive' && !(huntKnows(b, 'ambush') && sawBig)) continue; if (w === 'pit' && ((b.caps || {}).dig || 0) < H.needDig) continue;
    if (R.rnd() > .12) continue; const p = hunters.sort((x, y) => (y.xp.hunt || 0) - (x.xp.hunt || 0))[0];
    b.huntIdeas.push({ w, who: nameOf(R, p), pid: p.id, day: R.day }); msg(R, `${nameOf(R, p)} has an idea for the hunt: "${H.name}". Talk it over at the council.`, 'good'); return; }
}
// the hunt for the giants: only many hunters together, with a plan and weapons that reach
function bigHuntStep(R, b, hunters, reach, hurt) {
  const n = hunters.length; if (!n) return; const mam = (R.herds || []).find(h => h.kind === 'mammoth' && h.C > .08 && b.seen && b.seen[h.idx]); if (!mam) return;
  const d = dist(R, mam.idx, b.camp); if (d > 22 || (typeof reachable === 'function' && !reachable(R, mam.idx, 60))) return;
  const need = huntKnows(b, 'drive') ? 3 : huntKnows(b, 'ambush') ? 3 : 4; if (n < need || reach < 15) return; // too few: they keep away from the herd
  if (R.day % TICKS_PER_DAY !== 4) return; // one try a day
  const land = huntKnows(b, 'drive') && n >= HUNT_WAYS.drive.min ? trapLand(R, mam.idx) : '';
  let p = .06 + .04 * (n - need) + reach / 400; if (huntKnows(b, 'ambush')) p *= 1.5; if (land) p *= 2.2;
  p *= hunters.reduce((s, q) => s + (q ? workerSkill(q, 'hunt') : 1), 0) / n;
  if (R.rnd() < .25 / (land ? 3 : 1) * ((b.caps || {}).launch > 30 ? .5 : 1)) { const q = hunters.filter(Boolean)[Math.floor(R.rnd() * hunters.filter(Boolean).length)]; if (q) hurt(q, .35 + R.rnd() * .4, 'a mammoth that turned on the hunters'); }
  if (R.rnd() > p) { if (!b.know.mamTried) { b.know.mamTried = 1; msg(R, 'The hunters circled the mammoths all day, but could not bring one down.', 'info'); } return; }
  const kill = Math.min(mam.C - .02, land ? .2 : .09); mam.C -= kill;
  const by = RAW.hide.C * 4 + RAW.sinew.C * 6 + RAW.bone.C * 12; addItem(b, 'hide', 4); addItem(b, 'sinew', 6); addItem(b, 'bone', 12);
  const carry = Math.min(kill - by, .03 + .004 * n), meat = Math.max(0, carry); addFood(b, 'meat', meat); R.litC[mam.idx] += kill - by - meat; b.lastKill = { day: R.day, meat };
  b.stats.hunted++; b.stats.mammoths = (b.stats.mammoths || 0) + 1;
  for (const q of hunters) if (q) { xp(q, 'hunt', 3 * xpMult(q, 'hunt')); lifeLog(R, q, 'Helped bring down a mammoth.'); moodFx(R, q, .3, TICKS_PER_DAY * 5, 'a great hunt'); }
  msg(R, land ? `The hunters drove the mammoths into the ${land === 'bog' ? 'bog' : 'drop'}. More meat than the band can eat, hides, sinew and great bones. Much of it will rot unless they find a way to keep meat.` : `${n} hunters brought down a mammoth together! Meat for many days, four hides, sinew and great bones.`, 'good');
}
// pits on the game trails catch something now and then, with nobody there
function pitStep(R, b) { if (!huntKnows(b, 'pit') || R.day % TICKS_PER_DAY !== 11) return; let pits = 0; for (let i = 0; i < R.N; i++) if (R.dug[i] && i !== b.camp && dist(R, i, b.camp) <= 18 && !R.clay[i]) pits++; b.pits = pits; if (!pits) return; // every pit dug away from camp is a trap
  if (R.rnd() > .08 * pits) return; const h = (R.herds || []).filter(x => x.kind !== 'mammoth' && x.C > .03).sort((x, y) => dist(R, x.idx, b.camp) - dist(R, y.idx, b.camp))[0]; if (!h || dist(R, h.idx, b.camp) > 18) return;
  const kill = .006; h.C -= kill; addItem(b, 'hide', 1); addItem(b, 'bone', 2); const by = RAW.hide.C + RAW.bone.C * 2, meat = (kill - by) * .8; addFood(b, 'meat', meat); R.litC[h.idx] += kill - by - meat;
  if (!b.know.pitCaught) { b.know.pitCaught = 1; msg(R, `${wildOne(h.kind)[0].toUpperCase() + wildOne(h.kind).slice(1)} fell into one of the pits. Food, with nobody hunting.`, 'good'); } }
