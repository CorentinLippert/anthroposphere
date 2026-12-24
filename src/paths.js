// ---------------------------------------------------------------- the two openings
// The opening scene ends with a choice. "clan": the player stays with the old clan in its valley, where a drought
// slowly sets in. "visionary": the player follows the visionary and a few young people who leave the valley with
// almost nothing. The group the player did not choose lives on as a camp of its own on the map.
// Both start knowing what every ape knows: hitting things with a stone, digging with a stick.
const DROUGHT_YEARS = 3, DROUGHT_MAX = .6, DROUGHT_RAD = 13;
function siteScore(R, i) { // the same taste bandInit has for a camp: water close by, food on open ground, not too high
  return campScore(R, i);
}
function bestSite(R, ok) {
  const S = R.S; let best = -1, bs = -1e9;
  for (let i = 0; i < R.N; i++) { if (R.type[i] !== 0) continue; const x = i % S, y = (i / S) | 0; if (x < 6 || y < 6 || x > S - 7 || y > S - 7 || !ok(i)) continue;
    const sc = siteScore(R, i) + hash2(i, 7, R.seed) * 2; if (sc > bs) { bs = sc; best = i; } }
  return best;
}
const DIRS = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'];
function dirName(R, from, to) { // the map is drawn isometric: screen right is +x -y, screen down is +x +y
  const dx = (to % R.S) - (from % R.S), dy = ((to / R.S) | 0) - ((from / R.S) | 0), sx = dx - dy, sy = (dx + dy) * .5;
  return DIRS[((Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) % 8) + 8) % 8];
}
function ancestorUse(b, cap, from) { (b.uses = b.uses || {})[cap] = { who: 'the ancestors', from, day: 0 }; }
function moveStock(R, b, tile, add) { // a band's opening stock of carbon comes from the land around its camp
  let c = 0; for (const k in add) { b.items[k] = (b.items[k] || 0) + add[k]; c += RAW[k].C * add[k]; } b.C += c;
  R.litC[tile] -= c; if (R.litC[tile] < 0) { R.somC[tile] += R.litC[tile]; R.litC[tile] = 0; }
}
function pathInit(R) {
  const b = R.band, path = R.path || 'visionary', valley = b.camp, S = R.S;
  b.path = path; R.drought = { c: valley, rad: DROUGHT_RAD, k: 0 };
  ancestorUse(b, 'pound', 'pebble'); ancestorUse(b, 'dig', 'stick');
  b.nextMeet = nextDusk(R, TICKS_PER_DAY * 2); // a few quiet days to watch the people before the first council
  const far = bestSite(R, i => dist(R, i, valley) >= 26); // where the other group ends up, well away from the drought
  if (path === 'clan') {
    for (let k = 14; k < 24; k++) { const elder = k < 17; b.people.push({ id: k, age: elder ? 46 + Math.floor(hash2(k, 3, R.seed) * 9) : k < 21 ? 17 + Math.floor(hash2(k, 1, R.seed) * 20) : 2 + Math.floor(hash2(k, 2, R.seed) * 10), health: 1, x: valley % S + .5, y: ((valley / S) | 0) + .5, tx: 0, ty: 0, job: 'idle' }); }
    for (const p of b.people) nameOf(R, p);
    ancestorUse(b, 'throw', 'pebble');
    b.fire.lit = true; b.known.fireFound = 1; b.know.sawFire = true; b.miles = { fire: 0 }; // the clan has always kept a fire: no 'Fire!' moment for them
    moveStock(R, b, valley, { stick: 8, pebble: 4, grass: 6, hide: 2 });
    const fc = .03; b.foodC += fc; b.food.nuts = (b.food.nuts || 0) + fc; b.C += fc; R.litC[valley] -= fc; if (R.litC[valley] < 0) { R.somC[valley] += R.litC[valley]; R.litC[valley] = 0; }
    b.jobs = { forage: 12, hunt: 0, fish: 0, gather: 2, craft: 1, fire: 1 };
    R.others = [{ kind: 'visionary', name: "The visionary's people", camp: far, pop: 8, fire: false, fed: 1, hungry: 0, born: 0 }];
    R.msgs = [];
    msg(R, 'You stayed with the old clan, in the valley everyone knows. At dawn the visionary walked away with a few of the young ones. The elders say the springs run lower than they remember.', 'info');
  } else {
    // the visionary's band has already walked for days and found its valley: the land the player picked. The old clan
    // stays far behind in the valley everyone knew, where the drought now sets in. The first night's rain drowned the
    // fire they carried all the way: getting fire back is the first goal.
    const kids = b.people.filter(p => p.age < 16).slice(0, 2), keep = b.people.filter(p => p.age >= 16).sort((x, y) => x.age - y.age).slice(0, 8 - kids.length).concat(kids);
    const left = b.people.length - keep.length; b.people = keep;
    const seer = keep[0]; seer.visionary = true; seer.age = 27; seer.sex = 'm';
    const old = far >= 0 ? far : bestSite(R, i => dist(R, i, valley) >= 18); R.drought.c = old >= 0 ? old : valley;
    for (const k in b.items) { const n = Math.max(0, b.items[k] - ({ stick: 1, pebble: 1 }[k] || 0)); b.items[k] -= n; b.C -= RAW[k].C * n; R.litC[valley] += RAW[k].C * n; }
    const fk = b.foodC * .6; for (const k in b.food) { const f = b.food[k] * .6; b.food[k] -= f; } b.foodC -= fk; b.C -= fk; R.litC[valley] += fk;
    if (typeof FINDS !== 'undefined' && FINDS.fungus) { const e = b.finds.fungus || (b.finds.fungus = { n: 0, tests: {}, known: false, day: 0 }); e.n += 1; e.known = true; e.C = (e.C || 0) + FINDS.fungus.C; b.C += FINDS.fungus.C; R.litC[valley] -= FINDS.fungus.C; } // the soaked fungus from the fire horn
    b.jobs = { forage: 4, hunt: 0, fish: 0, gather: 2, craft: 0, fire: 0 };
    b.fire.lit = false; b.know.sawFire = true; b.known.fireLost = 1; b.goal = -1; b.foundPlace = true;
    R.others = [{ kind: 'clan', name: 'The old clan', camp: old, pop: 16 + left, fire: true, fed: 1, hungry: 0, born: 0 }];
    R.msgs = [];
    msg(R, `${b.people.length} people followed ${nameOf(R, seer)} to the valley of his vision. On the first night the rain drowned the fire they had carried all the way. Nobody here knows how to make fire: it was always kept, never made. There is no going back to the old clan. Find fire after a storm, or keep your eyes open while you work.`, 'warn');
  }
}
// rain falls less over the drying valley; the vapour that does not fall there drifts on and rains elsewhere
function droughtRain(R, a) {
  const D = R.drought; if (!D || D.k <= 0) return 1;
  if (!D.f || D.fk !== D.k) { const A = CFG.AIR, AS = R.AS; D.f = new Float32Array(AS * AS); D.fk = D.k;
    for (let q = 0; q < AS * AS; q++) { const cx = (q % AS) * A + A / 2, cy = ((q / AS) | 0) * A + A / 2, d = Math.hypot(cx - D.c % R.S, cy - ((D.c / R.S) | 0)); D.f[q] = 1 - D.k * clamp(1.15 - d / D.rad, 0, 1); } }
  return D.f[a];
}
// the group the player did not choose eats from the land around its camp, grows or dwindles, and moves when starving
function othersStep(R) {
  if (!R.others) return;
  for (const o of R.others) {
    if (o.pop <= 0) continue;
    const need = o.pop * FOOD_PER_DAY, S = R.S, cx = o.camp % S, cy = (o.camp / S) | 0; let got = 0;
    for (let t = 0; t < 10 && got < need; t++) {
      const x = cx + Math.round((hash2(R.day, t, 41) - .5) * 10), y = cy + Math.round((hash2(t, R.day, 43) - .5) * 10); if (x < 0 || y < 0 || x >= S || y >= S) continue;
      const i = y * S + x; if (R.type[i] !== 0) continue;
      const h = Math.min(R.herbC[i] * .004, need - got); if (h > 0) { const fr = h / R.herbC[i]; R.minN[i] += R.herbN[i] * fr; R.herbN[i] -= R.herbN[i] * fr; R.herbC[i] -= h; got += h; }
      const w = Math.min(R.bioC[i] * .00004, need - got); if (w > 0) { const fr = w / R.bioC[i]; R.minN[i] += R.bioN[i] * fr; R.bioN[i] -= R.bioN[i] * fr; R.bioC[i] -= w; got += w; }
    }
    R.co2[airOf(R, o.camp)] += got; // eaten and breathed out
    o.fed = o.fed * .97 + (need > 0 ? got / need : 1) * .03;
    if (o.fed < .6) o.hungry++; else o.hungry = Math.max(0, o.hungry - 1);
    if (o.hungry > 120 && hash2(R.day, o.pop, 47) < .02) { o.pop--; if (o.pop <= 0 && (!o.id || o.met)) msg(R, `Nobody is left of the ${o.name}.`, 'bad'); }
    if (o.fed > .95 && hash2(R.day, o.pop, 49) < o.pop / 4 / 360 * .4) o.pop++;
    if (typeof tribeMove === 'function') { if (o.hungry > 160 && o.pop > 1 && !o.trek && !(R.day - o.moved < 300)) tribeMove(R, o); } // hungry: they pack up and look for better ground (tribes.js)
    else if (o.hungry > 200 && o.pop > 2 && !o.moved) { // starving: they leave for better land, away from the drought
      const to = bestSite(R, i => dist(R, i, o.camp) >= 12 && (!R.drought || dist(R, i, R.drought.c) > R.drought.rad) && (!R.band || dist(R, i, R.band.camp) > 8));
      if (to >= 0) { o.camp = to; o.moved = R.day; o.hungry = 0; msg(R, o.kind === 'clan' ? 'Travellers say the old clan has left the dry valley in search of water.' : "Travellers say the visionary's people have moved on.", 'info'); }
    }
  }
}
function pathStep(R, b) {
  if (R.drought) { const k = Math.min(DROUGHT_MAX, R.day / (360 * DROUGHT_YEARS) * DROUGHT_MAX); if (k - R.drought.k > .01 || k === DROUGHT_MAX) R.drought.k = k;
    if (b.path === 'clan' && !b.warnDrought && R.drought.k > .25 && dist(R, b.camp, R.drought.c) < R.drought.rad) { b.warnDrought = true; msg(R, 'The rains are failing over the old valley. Springs dry up, the grass is thin and the herds are leaving. The elders say the clan may have to move.', 'warn'); } }
  othersStep(R); if (typeof tribesStep === 'function') tribesStep(R, b); // the other peoples: visits, swaps, promises and raids (tribes.js)
  // the visionary dreams of the better place while the band has not found good land
  const seer = b.people.find(p => p.visionary);
  if (seer && b.goal >= 0 && R.day >= (b.dreamAt || 0)) {
    b.dreamAt = R.day + TICKS_PER_DAY * 20;
    const d = dist(R, b.camp, b.goal);
    if (d > 6) msg(R, `${nameOf(R, seer)} dreamed of the place again: ${d > 20 ? 'far to the' : 'not far to the'} ${dirName(R, b.camp, b.goal)}, ${['where a river bends through open grass', 'where herds drink at dawn', 'below the hills, out of the wind'][Math.floor(hash2(R.day, 3, R.seed) * 3)]}.`, 'info');
    else if (!b.foundPlace) { b.foundPlace = true; msg(R, `${nameOf(R, seer)} stops and looks around for a long time. "This is it," he says. "This is the place I saw."`, 'good'); }
  }
}
// the elders of the clan hold on to the old ways: one topic fewer at each council while any of them lives
function elderDrag(b) { return b.path === 'clan' && b.people.some(p => p.age >= 45) ? 1 : 0; }
if (typeof module !== 'undefined') module.exports = { pathInit, pathStep, droughtRain, othersStep };
