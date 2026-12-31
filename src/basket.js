// ---------------------------------------------------------------- the baskets go along
// A basket is only worth something in somebody's hands. Whoever goes out for food or materials takes a free one from
// camp, the best first, and brings it back full: more comes home with them, and only with them. Only a bag that
// somebody sewed straps to goes on the back; the rest is carried as it is: in the arms, on the hip or on the head. Pots stay at camp, they are heavy.
const BK = { min: 15, litre: .65 }; // at least so good at holding things to be worth taking; kg a litre of basket lets one carry beyond bare hands
const bkGood = (b, k) => { const P = (b.designs[k] || {}).props || {}, v = (P.caps || {}).contain || 0; return P.cls !== 'clay' && v >= BK.min ? v + 12 * (P.straps || 0) : 0; }; // with straps both hands stay free
const bkWay = (b, k) => { const P = (b.designs[k] || {}).props || {}; return P.straps ? 'sack' : P.scraped || P.straps === 0 ? 'bag' : 'basket'; }; // sack: on the back, by its straps
const bkFits = k => LONG[k] == null; // branches and poles stick out of every basket
// every single basket and bag the band owns, the best first
function bkAll(b) { const L = []; if (!knowsUse(b, 'contain')) return L; for (const k in b.designs) { const v = bkGood(b, k); if (v) for (let n = Math.floor((b.items[k] || 0) + 1e-6); n > 0 && L.length < 40; n--) L.push({ k, v }); } return L.sort((x, y) => y.v - x.v || (x.k < y.k ? -1 : 1)); }
// who has which: those sent out by the player first, then who looks for food, then who gathers. Map: person's id -> { k, v }
function bkCrew(b) { const M = new Map(), L = bkAll(b); if (!L.length) return M; const at = p => p.age < 12 ? 0 : p.role === 'order' ? p.ord && p.ord.kind === 'gather' && p.ord.mat && bkFits(p.ord.mat) ? 3 : 0 : p.role === 'forage' ? 2 : p.role === 'gather' ? 1 : 0;
  for (const p of b.people.filter(at).sort((x, y) => at(y) - at(x) || x.id - y.id)) { if (!L.length) break; M.set(p.id, L.shift()); } return M; }
const bkOf = (b, p) => bkCrew(b).get(p.id) || null;
const bkTied = b => !!hasCord(b) && knowsFlag(b, 'lash');
// how much more comes home than in bare arms, for one person at the daily work
const bkMore = c => 1 + (c ? c.v : 0) / 120;
// the same for the gatherers together: some may have to go without
function bkGather(b, crew) { const L = b.people.filter(p => p.role === 'gather' && p.age >= 12); return L.length ? L.reduce((a, p) => a + bkMore(crew.get(p.id)), 0) / L.length : 1; }
// kg one grown person moves camp with, in this very basket
function bkLoad(b, k) { const l = b.designs[k].props.litres, s = b.designs[k].props.straps; return s != null ? gbKg(l, s) : bkWay(b, k) === 'bag' ? LOAD.bag : l == null ? LOAD.basket : Math.min(LOAD.basket, LOAD.hands + l * BK.litre); }
// what this person carries things in right now: v.bk is the basket they took when they left camp
function carryWay(b, p) { const k = p && p.v && p.v.bk; return k && b.designs[k] ? bkWay(b, k) : bkTied(b) ? 'bundle' : 'hands'; }
if (typeof module !== 'undefined') module.exports = { bkAll, bkCrew, bkOf, bkMore, bkGather, bkLoad, carryWay };
