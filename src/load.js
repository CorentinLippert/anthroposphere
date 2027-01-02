// ---------------------------------------------------------------- what everything weighs, and who can carry it
// Moving camp means carrying the camp. Everybody has only so much strength, and bare hands hold little: a tied bundle,
// a basket or a hide bag lets the same person bring far more. What does not fit stays at the old camp as a cache. It
// slowly rots, animals and other people help themselves, and whatever is left is found again when the band comes back.
// Left alone the band packs sensibly by itself; the player only says what must come (b.pack[k] = 1) or may stay (-1).
// Randomness here uses hash2, never R.rnd, so the world's dice stay the same.
const LOAD = { hands: 5, bundle: 12, basket: 18, bag: 22, pole: 20, travois: 36, near: 4 }; // kg one grown person carries (pole: each of the two under it, travois: dragged; see carry.js); a move of up to 'near' tiles is walked several times, so nothing stays
const PORTION = { meat: 1, fish: 1, greens: 1.3, berries: 1.2, roots: 1, nuts: .4, grain: .4, beans: .4, squash: 2, seedmeal: .35, fat: .25, milk: 1.5 }; // kg of one portion (one person, one day)
const PORTION_C = FOOD_PER_DAY * 18; // tC in a portion
const ROTS = { fiber: .06, reed: .06, hide: .05, wood: .012, bone: .01, resin: .01, seed: .1 }; // share lost per day in the open; stone, clay and metal stay
const HEAVY = { two: 12, hand: 1 }; // kg: from here it takes two people, or a whole hand
function kgOf(b, k) { if (k.startsWith('food:')) return PORTION[k.slice(5)] || 1; const d = b.designs[k]; return Math.max(.02, RAW[k] ? RAW[k].mass || .1 : d && d.props.mass || .5); }
function strengthOf(p) { return (p.age < 6 ? 0 : p.age < 12 ? .35 : p.age < 16 ? .75 : p.age < 55 ? 1 : .6) * (p.health < .4 ? .6 : p.health < .7 ? .85 : 1); }
// everyone with what they carry things in: the baskets and bags the band owns go to the strongest, the rest tie bundles or use their hands
function carriers(b) {
  const L = b.people.map(p => ({ p, s: strengthOf(p) })).sort((x, y) => y.s - x.s || x.p.id - y.p.id), gear = [];
  const tied = bkTied(b), least = tied ? LOAD.bundle : LOAD.hands; for (const { k } of bkAll(b)) { const cap = bkLoad(b, k); if (cap > least && gear.length < L.length) gear.push({ k, cap, way: bkWay(b, k) }); } // each basket holds what it holds: one smaller than a bundle stays with the goods
  gear.sort((x, y) => y.cap - x.cap); let hides = knowsUse(b, 'contain') ? Math.floor(b.items.hide || 0) : 0; // a hide gathered up by its corners is a bundle too
  return L.map(({ p, s }) => { const way = s <= 0 ? 'none' : gear.length ? gear[0].way : tied || hides-- > 0 ? 'bundle' : 'hands', G = s > 0 && gear.length ? gear.shift() : null; return { p, s, way, bk: G && G.k, cap: s * (G ? G.cap : LOAD[way] || 0), kg: 0, it: {} }; });
}
// what goes first when nobody says otherwise: food for the way, tools, wood to keep the embers alive, light and useful things, then the heavy rest
const PACK_ORDER = ['cord', 'grass', 'sinew', 'feather', 'hide', 'seeds', 'resin', 'flint', 'charcoal', 'copper', 'bark', 'bone'];
const PACK_LAST = ['stick', 'pebble', 'pole', 'clay', 'log'];
// the huts that come along (hutmove.js) ask for room too; the last one that does not fit for at least half stays standing
function packPlan(R, b, now) { const H = hutLoads(b, now); for (;;) { const P = packOnce(R, b, H), no = H.filter((h, i) => !h.down && !now && !b.trek && P.huts[i].share < HUT.least).pop(); if (!no) return P; H.splice(H.indexOf(no), 1); } }
function packOnce(R, b, H) {
  const W = carriers(b).concat(typeof herdCarriers === 'function' ? herdCarriers(R, b) : []), want = b.pack || {}, all = {}, take = {};
  for (const k in b.items) if (b.items[k] > 1e-6) all[k] = b.items[k]; for (const k in b.food) if (b.food[k] > 1e-9) all['food:' + k] = b.food[k] / PORTION_C;
  for (const h of H) for (const k in h.give) all[k] = (all[k] || 0) + h.give[k];
  let kg = 0, total = 0; for (const k in all) total += all[k] * kgOf(b, k);
  const gear = carryGear(b, W, total, H.reduce((n, h) => n + (h.give.pole || 0), 0)), cap = W.reduce((a, c) => a + c.cap, 0); let free = cap; // the poles and cords in use carry themselves
  if (gear.pole) take.pole = gear.pole; if (gear.cord) take[gear.key] = gear.cord; for (const k in gear.own) take[k] = gear.own[k]; const held = Object.assign({}, take);
  const whole = k => !k.startsWith('food:'), pin = k => want[whole(k) ? k : 'food'] || 0;
  const put = (k, max) => { const kg = kgOf(b, k), left = Math.min(all[k] - (take[k] || 0), max == null ? 1e9 : max); let n = Math.min(left, free / kg); if (whole(k) && n < left) n = Math.floor(n + 1e-9); if (n > 0) { take[k] = (take[k] || 0) + n; free -= n * kg; } };
  const foods = Object.keys(all).filter(k => !whole(k)).sort((x, y) => FOODS[x.slice(5)].rot - FOODS[y.slice(5)].rot), rank = k => { const i = PACK_ORDER.indexOf(k), j = PACK_LAST.indexOf(k); return b.designs[k] ? 0 : i >= 0 ? 1 + i : j >= 0 ? 100 + j : 50 + kgOf(b, k); };
  const goods = Object.keys(all).filter(whole).sort((x, y) => rank(x) - rank(y)), ok = k => pin(k) >= 0;
  for (const k of goods) if (pin(k) > 0) put(k); if (want.food > 0) for (const k of foods) put(k);
  if (!(want.food < 0)) { let days = 2 * b.people.length; for (const k of foods) { const was = take[k] || 0; put(k, days); days -= (take[k] || 0) - was; } }
  for (const k of goods) if (ok(k) && b.designs[k]) put(k);
  if (carriesFire(b) && ok('stick') && all.stick) put('stick', Math.max(0, 12 - (take.stick || 0)));
  const used = {}, huts = H.map(h => { let got = 0, want = 0; for (const k of Object.keys(h.need).sort((x, y) => kgOf(b, x) - kgOf(b, y))) { if (!all[k] || !ok(k)) continue; const u = used[k] || 0, n = Math.min(h.need[k], all[k] - u); if (n <= 0) continue; put(k, Math.max(0, u + n - (take[k] || 0))); const g = Math.min(n, (take[k] || 0) - u); used[k] = u + g; got += g * kgOf(b, k); want += n * kgOf(b, k); } return { uid: h.uid, share: want ? got / want : 0 }; }); // covers and poles of the huts, before the other goods
  if (!(want.food < 0)) for (const k of foods) put(k, 2 * b.people.length);
  for (const k of goods) if (ok(k)) put(k); if (!(want.food < 0)) for (const k of foods) put(k);
  // hand it out: the heaviest things to those with the most room, a log on two shoulders
  const L = Object.keys(take).sort((x, y) => kgOf(b, y) - kgOf(b, x));
  for (const k of L) { const u = kgOf(b, k); let n = take[k] - (held[k] || 0); kg += n * u; while (n > 1e-6) { const c = W.reduce((a, q) => (q.cap - q.kg > (a ? a.cap - a.kg : 1e-6) ? q : a), null); if (!c) break; const m = Math.min(n, Math.max(1e-3, Math.min((c.cap - c.kg) / u, Math.max(1, take[k] / W.length)))); c.it[k] = (c.it[k] || 0) + m; c.kg += m * u; n -= m; } }
  const stay = {}; for (const k in all) { const n = all[k] - (take[k] || 0); if (n > (whole(k) ? .5 : .1)) stay[k] = n; }
  return { W, huts, gear, cap, kg, total, take, stay, left: Object.keys(stay).reduce((a, k) => a + stay[k] * kgOf(b, k), 0) };
}
function cacheAt(b, i) { return (b.caches || []).find(c => c.i === i); }
// the moment they set off: what is not carried is laid down here. It still counts as the band's matter until it rots
function packUp(R, b, from) {
  const P = packPlan(R, b, true), out = P.stay; b.leftShare = P.total > 0 ? P.left / P.total : 0; if (P.gear.pole) b.know.poleMoved = 1; if (!Object.keys(out).length) return null;
  const roof = !!(R.cave && R.cave[from]) || (b.shelters || []).some(s => s.here && !s.isNew && s.cond > .4 && s.rain >= .5);
  let c = cacheAt(b, from); if (!c) (b.caches = b.caches || []).push(c = { i: from, day: R.day, it: {}, roof }); c.day = R.day; c.roof = roof; c.pit = !!pitAt(b, from); c.lost = 0;
  for (const k in out) { let n = out[k];
    if (k.startsWith('food:')) { const f = k.slice(5), C = Math.min(b.food[f] || 0, n * PORTION_C); b.food[f] -= C; b.foodC -= C; if (b.food[f] < 1e-12) delete b.food[f]; n = C / PORTION_C; } // b.C keeps it
    else { n = Math.min(n, b.items[k] || 0); b.items[k] -= n; if (b.wet && b.wet[k]) b.wet[k] = Math.max(0, b.wet[k] - n); }
    c.it[k] = (c.it[k] || 0) + n; }
  c.first = Object.values(c.it).reduce((a, n) => a + n, 0); return c;
}
function cacheC(b, k) { return k.startsWith('food:') ? PORTION_C : itemC(b, k); }
function cacheLose(R, b, c, k, n, at) { n = Math.min(n, c.it[k] || 0); if (!(n > 0)) return; const C = n * cacheC(b, k); c.it[k] -= n; b.C -= C; R.litC[at == null ? c.i : at] += C; if (c.it[k] < .05) { const r = c.it[k] * cacheC(b, k); b.C -= r; R.litC[c.i] += r; delete c.it[k]; } }
// once a day: rot, animals, other people. Nobody of the band is there to see it, so nothing is said until they return
function cacheStep(R, b) {
  if (!b.caches || !b.caches.length || R.day % TICKS_PER_DAY !== 7) return; const cold = R.T < 2 ? .4 : 1;
  for (const c of b.caches) {
    const safe = c.roof && R.day - c.day < 180 ? .3 : 1; // the roof falls in one day too
    for (const k of Object.keys(c.it)) { const food = k.startsWith('food:'), r = food ? .25 * FOODS[k.slice(5)].rot : b.designs[k] ? .008 : ROTS[RAW[k] && RAW[k].cls] || 0; if (r > 0) cacheLose(R, b, c, k, c.it[k] * Math.min(.9, r * safe * cold * (food && c.pit ? .2 : 1)) + (food && !c.pit ? .02 : 0)); } // in the pit food keeps through a season
    if (hash2(R.day, c.i, 701 + R.seed) < .15 * (c.roof ? .5 : 1) * (c.pit ? .15 : 1)) for (const k of Object.keys(c.it)) if (k.startsWith('food:')) { cacheLose(R, b, c, k, c.it[k] * .8); c.beasts = 1; }
    const o = (R.others || []).find(o => o.pop > 0 && dist(R, o.camp, c.i) <= 10); if (o && hash2(R.day, c.i, 702 + R.seed) < .08 * (c.pit ? .4 : 1)) { for (const k of Object.keys(c.it)) cacheLose(R, b, c, k, c.it[k] * .5, o.camp); c.people = 1; }
  }
  b.caches = b.caches.filter(c => Object.keys(c.it).length);
}
// back at an old camp: what is still there is theirs again
function cacheFind(R, b) {
  for (const c of (b.caches || []).slice()) { if (dist(R, c.i, b.camp) > LOAD.near) continue; let n = 0;
    for (const k in c.it) { n += c.it[k]; if (k.startsWith('food:')) { const f = k.slice(5), C = c.it[k] * PORTION_C; b.food[f] = (b.food[f] || 0) + C; b.foodC += C; } else b.items[k] = (b.items[k] || 0) + c.it[k]; }
    b.caches.splice(b.caches.indexOf(c), 1); const share = n / Math.max(1e-6, c.first || n);
    msg(R, `${share < .5 ? 'Less than half of the things' : share < .9 ? 'Most of the things' : 'The things'} left at the old camp are still here.${c.pit && Object.keys(c.it).some(k => k.startsWith('food:')) ? ' The food in the pit kept well.' : ''}${c.beasts ? ' Animals got to the food.' : ''}${c.people ? ' Other people have been here and helped themselves.' : ''}`, 'good'); }
}
function cacheKg(b, c) { let n = 0; for (const k in c.it) n += c.it[k] * kgOf(b, k); return n; }
// how much the things waiting at an old camp near there are worth, 0 (nothing) upwards
function cachePull(R, b, i) { let v = 0; for (const c of b.caches || []) if (dist(R, c.i, i) <= LOAD.near) v += Math.min(1, cacheKg(b, c) / 40); return v; }
if (typeof module !== 'undefined') module.exports = { packPlan, packUp, cacheStep, cacheFind };
