// ---------------------------------------------------------------- what is inside decides what a building is
// There is no list of building types to choose from. The player puts real things on the floor of a building: straw, firewood,
// food, stones, hides, weapons, instruments, a fire. Such a spot is where the band keeps that thing from then on, and what lies
// there is the band's own stock, neither more nor less. What the building is for follows from the nature of what is in it:
// empty it is a house, with dry plants in it a barn, with food beside a fire a smokehouse. When the straw is used up, the barn is a house again.
// A thing is a material (grass), 'food', a find ('f:ochre'), or everything the band made for one use ('u:pierce').
const FITS = { fire: { name: 'Open fire', need: { stick: 3 }, work: .1, like: 'hearth' } }; // the things that have to be built there; the player's own fire pits are in MADE.fit
const FIT_GAP = .4, FIT_MAX = 24, FIT_BY = 1.3; // metres between two things, things in one building, how close counts as beside
const THING_ROOM = { stick: 160, log: 32, pole: 24, grass: 60, food: 40 }; // how much lies in one spot; twice that with baskets or pots beside it
const thingUse = (b, k) => { const c = b.designs[k] && (b.designs[k].props || {}).caps || {}, t = Object.keys(c).sort((x, y) => c[y] - c[x])[0]; return t && c[t] > 0 ? t : ''; }; // what a made thing is best at
function thingItems(b, f) { const u = f.slice(2); return Object.keys(b.designs).filter(k => (b.items[k] || 0) >= 1 && thingUse(b, k) === u); }
const foodPortions = b => { let f = 0; for (const k in b.food) { let c = b.food[k]; for (const r in b.haul || {}) c -= b.haul[r].it['food:' + k] || 0; f += Math.max(0, c); } return f / (FOOD_PER_DAY * TICKS_PER_DAY); };
const madeN = b => Math.max(0, Object.keys(b.designs).reduce((n, k) => n + Math.floor(b.items[k] || 0), 0) - keptSpots(b).reduce((n, p) => n + (p.f.startsWith('u:') ? p.n : 0), 0)); // the things they made, less what lies in a building
function thingN(b, f) { return f === 'made' ? madeN(b) : f === 'food' ? foodPortions(b) : f.startsWith('f:') ? (b.finds[f.slice(2)] || {}).n || 0 : f.startsWith('u:') ? thingItems(b, f).reduce((n, k) => n + b.items[k], 0) : heapOf(b, f); }
const thingOk = f => typeof f === 'string' && (f === 'food' || (f.startsWith('f:') ? Object.prototype.hasOwnProperty.call(FINDS, f.slice(2)) : f.startsWith('u:') ? Object.prototype.hasOwnProperty.call(CAPS, f.slice(2)) : Object.prototype.hasOwnProperty.call(RAW, f)));
// everything the band knows and could put somewhere: seen once is enough, as with covers
function thingList(b) { const L = ['food'].concat(Object.keys(RAW).filter(k => matFound(b, k)), Object.keys(b.finds || {}).filter(k => FINDS[k]).map(k => 'f:' + k)), u = new Set(); for (const k in b.designs) if ((b.items[k] || 0) >= 1) { const c = thingUse(b, k); if (c) u.add('u:' + c); } return L.concat([...u]); }
// the nature of a thing, from what it is made of or what it can do
function thingKind(f) {
  if (f === 'food' || f === 'seeds' || f === 'f:salt') return 'food'; if (f === 'f:ochre') return 'rite';
  if (f.startsWith('f:')) return FINDS[f.slice(2)].C > 0 ? 'heal' : 'stone';
  if (f.startsWith('u:')) { const u = f.slice(2); return u === 'music' ? 'music' : u === 'contain' || u === 'keep' || u === 'serve' ? 'jar' : ['pierce', 'throw', 'launch', 'shot', 'net'].includes(u) ? 'weapon' : u === 'wear' ? 'hide' : 'tool'; }
  const M = RAW[f]; return f === 'sinew' || f === 'feather' || M.cls === 'hide' ? 'hide' : M.cls === 'bone' ? 'bone' : M.cls === 'clay' ? 'clay' : M.cls === 'stone' || M.cls === 'metal' ? 'stone' : M.cls === 'wood' || M.cls === 'charcoal' ? 'wood' : M.cls === 'resin' ? 'tool' : 'plant'; }
// what a building can be: its word, and which work goes better there
const ROLES = {
  house: { name: 'House', disc: {} }, barn: { name: 'Barn', disc: { gather: .3 } }, wood: { name: 'Wood store', disc: { gather: .2, fire: .2 } }, larder: { name: 'Food store', disc: { gather: .3 } }, smoke: { name: 'Smokehouse', disc: { fire: .25, gather: .2 } },
  store: { name: 'Store house', disc: { gather: .25 } }, fire: { name: 'Fire house', disc: { fire: .35 } }, stone: { name: 'Stone store', disc: { craft: .15 } }, knap: { name: "Stone knapper's workshop", disc: { craft: .4 } }, make: { name: "Makers' workshop", disc: { craft: .4 } }, weave: { name: "Weavers' workshop", disc: { craft: .35 } }, pots: { name: 'Pottery', disc: { craft: .35, fire: .1 } },
  farm: { name: 'Farming house', disc: { gather: .35 } }, hides: { name: 'Hide house', disc: { craft: .3 } }, hunt: { name: "Hunters' lodge", disc: { hunt: .4 } }, music: { name: 'Song house', disc: { music: .4, story: .2 } }, spirit: { name: 'Spirit house', disc: { spirit: .4 } }, heal: { name: "Healers' house", disc: { heal: .4 } } };
const beside = (a, c, d) => Math.hypot(a.x - c.x, a.y - c.y) <= (d || FIT_BY);
// how strongly the things in it make it each of these. much(x) says how full a spot is, 0 .. 1
const STRUCK = ['u:cut', 'u:scrape', 'u:chop', 'u:pound', 'u:hammer']; // what stones are struck for
function rolesOf(fits, much, woven) {
  const out = {}, add = (r, v) => { if (v > 0) out[r] = (out[r] || 0) + v; }, fires = (fits || []).filter(x => fitIs(x, 'hearth')), L = (fits || []).filter(x => !fitOf(x.f)).map(x => ({ x, k: thingKind(x.f), v: much(x) })).filter(t => t.v > 0), has = k => L.some(t => t.k === k), rock = t => t.k === 'stone' && (RAW[t.x.f] || {}).cls === 'stone', farm = L.some(t => t.x.f === 'u:dig') && has('food'), knap = L.some(rock) && L.some(t => STRUCK.includes(t.x.f));
  for (const { x, k, v } of L) { const hot = fires.some(q => beside(q, x));
    if (k === 'plant') add('barn', v); else if (k === 'wood') add(has('plant') ? 'barn' : 'wood', v * .8); else if (k === 'food') { add(farm ? 'farm' : 'larder', v); if (hot) add('smoke', v * 1.3); }
    else if (k === 'stone') { if (!(x.f === 'pebble' && hot)) add(knap && rock({ x, k }) ? 'knap' : has('tool') ? 'make' : 'stone', v * .8); } // stones beside a fire are its hearth
    else if (x.f === 'u:dig' && farm) add('farm', v * 1.3); else if (k === 'tool') add(knap && STRUCK.includes(x.f) ? 'knap' : 'make', v * 1.2); else if (k === 'clay') add('pots', v * (fires.length ? 1.4 : .9)); else if (k === 'weapon') add('hunt', v * 1.2); else if (k === 'hide') add('hides', v); else if (k === 'bone') add(has('hide') ? 'hides' : 'spirit', v * .7);
    else if (k === 'rite') add('spirit', v * 1.3); else if (k === 'heal') add('heal', v); else if (k === 'music') add('music', v * 1.4); else if (k === 'jar') add('store', v * .7); }
  const reeds = L.filter(t => t.k === 'plant' && vsStuff(t.x.f) === 'weave').map(t => t.v), mats = L.filter(t => t.x.f === 'u:net' || ['u:cover', 'u:contain'].includes(t.x.f) && (!woven || woven(t.x))).map(t => t.v); if (reeds.length && mats.length) add('weave', .9 * Math.max(...reeds) + 1.1 * Math.max(...mats)); // strands beside something woven
  if (fires.length) add('fire', .75 + .1 * (fires.length - 1)); return out; }
const roleTop = o => Object.keys(o).sort((a, c) => o[c] - o[a])[0] || 'house';
const planRole = fits => roleTop(rolesOf(fits, () => 1)); // what a plan will be, once its things are there
// ---- the stock, spread over the spots kept for it in the buildings at camp
function keptSpots(b) { const by = {}, out = [];
  for (const s of b.shelters || []) if (s.here && !s.isNew && !s.strip && s.fits) for (const x of s.fits) if (!fitOf(x.f)) (by[x.f] = by[x.f] || []).push({ s, x, f: x.f });
  let jars = null; for (const f in by) { const L = by[f]; let n = Math.max(0, thingN(b, f)); jars = jars || Object.keys(by).filter(k => thingKind(k) === 'jar' && thingN(b, k) >= 1).flatMap(k => by[k]);
    for (const p of L) p.room = (THING_ROOM[f] || (f.startsWith('u:') ? 12 : 40)) * (jars.some(j => j !== p && j.s === p.s && beside(j.x, p.x)) ? 2 : 1);
    L.sort((p, q) => p.room - q.room).forEach((p, i) => { p.n = Math.min(p.room, n / (L.length - i)); n -= p.n; out.push(p); }); }
  return out; }
const keptMuch = p => p.n < 1 ? 0 : .5 + .5 * Math.min(1, p.n / (p.f.startsWith('u:') || p.f.startsWith('f:') ? 2 : 10));
function shopRoles(b, s, K) { if (!s.here || s.isNew || !(s.fits || []).length) return {}; const M = new Map((K || keptSpots(b)).filter(p => p.s === s).map(p => [p.x, keptMuch(p)])); return rolesOf(s.fits, x => M.get(x) || 0, x => thingItems(b, x.f).some(k => { const d = b.designs[k], m = d.piece ? d.piece.mat : d.props.cls; return m === 'fiber' && !d.piece || m === 'mat' || m === 'basket'; })); }
const shopRole = (b, s) => roleTop(shopRoles(b, s)); // what it is right now
const keptOf = (b, f) => keptSpots(b).reduce((n, p) => n + (p.f === f ? p.n : 0), 0); // how much of it lies inside
const keptRoom = (L, fs) => L.reduce((n, p) => n + (fs.includes(p.f) ? THING_ROOM.stick * p.room / (THING_ROOM[p.f] || 40) : 0), 0); // room for firewood, in branches
// how much of the food lies dry inside, and how much of it hangs in the smoke
function keptFood(b) { let dry = 0, smoke = 0; for (const p of keptSpots(b)) if (p.f === 'food' && p.s.rain >= .5) { dry += p.n; if (b.fire.lit && p.s.fits.some(q => fitIs(q, 'hearth') && beside(q, p.x))) smoke += p.n; } const all = foodPortions(b) || 1; return { dry: Math.min(1, dry / all), smoke: Math.min(1, smoke / all) }; }
// a fire under a roof is sheltered; with stones lying round it, or built as a pit, it also needs less wood
function fireInside(b) { return hasFit(b, 'hearth'); }
function fireRinged(b) { if (!fireInside(b)) return false; let K = null; return b.shelters.some(s => s.here && s.cond > .2 && s.fits.some(q => fitIs(q, 'hearth') && (fitOf(q.f).spec || (K = K || keptSpots(b)).some(p => p.s === s && p.f === 'pebble' && p.n >= 6 && beside(q, p.x))))); }
const weaponsDry = b => keptSpots(b).some(p => p.n >= 1 && thingKind(p.f) === 'weapon');
// ---- moving things in and out of a building that stands needs no builders. d is the plan opened on it: its things are the building's things
function fitSync(b, d) { const s = sbById(b, d.ext); if (!s) return; const same = (a, c) => a.f === c.f && a.x === c.x && a.y === c.y, was = JSON.stringify(s.fits), built = s.fits.filter(x => fitOf(x.f)), more = d.fits.filter(x => fitOf(x.f) && !built.some(q => same(q, x)));
  s.fits = built.concat(d.fits.filter(x => !fitOf(x.f)).map(x => s.fits.find(q => same(q, x)) || Object.assign({}, x))); d.fits = JSON.parse(JSON.stringify(s.fits)).concat(more); d.base.fits = s.fits.length;
  if (JSON.stringify(s.fits) !== was) { s.v = (s.v || 0) + 1; sbRefresh(b, s); } }
// the bonus a worker of discipline d gets from the buildings at camp (0 .. .5); only as many as there is room for
function shopBonus(b, p, d) {
  if (!b || !b.shelters || !p) return 0; let best = 0, K = null;
  for (const s of b.shelters) { if (!s.here || !s.fits || !s.fits.length) continue; const o = shopRoles(b, s, K = K || keptSpots(b)); let v = 0; for (const r in o) v += (ROLES[r].disc[d] || 0) * Math.min(1, o[r]); v = Math.min(.5, v) * (s.cond >= .5 ? 1 : s.cond * 2); if (!v) continue;
    const room = Math.max(2, s.places + s.fits.length), who = b.people.filter(q => q.age >= 12 && ROLE_DISC_OF(q) === d).slice(0, room); if (who.includes(p)) best = Math.max(best, v); }
  return best; }
const ROLE_DISC_OF = q => ({ forage: 'gather', gather: 'gather', hunt: 'hunt', fish: 'hunt', craft: 'craft', fire: 'fire' })[q.role] || null;
// evenings among instruments, ochre and bones, or healing plants train those who take part
function shopEvening(R, b) { if (typeof workXp !== 'function') return; const K = keptSpots(b), on = r => b.shelters.some(s => shopRoles(b, s, K)[r] > 0);
  if (on('music')) { workXp(R, b, 'music', 1, .6); workXp(R, b, 'story', 1, .3); } if (on('spirit')) workXp(R, b, 'spirit', 1, .6); if (on('heal')) workXp(R, b, 'heal', 1, .4); }
function hasFit(b, f) { return (b.shelters || []).some(s => s.here && !s.strip && s.cond > .2 && (s.fits || []).some(x => fitIs(x, f))); }
