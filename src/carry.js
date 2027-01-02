// ---------------------------------------------------------------- new ways to carry
// Nobody hands these to the band. Once people know how to tie and have straight poles, the ones who had to leave good
// things behind start to think. Their idea goes to the council like a plan for the hunt. When most of the circle agrees,
// the band makes these by itself at every move, from the poles and cord it owns, as long as there is too much to carry.
// Randomness here uses hash2, never R.rnd, so the world's dice stay the same.
const CARRY_WAYS = {
  pole: { name: 'Hang the load from a pole between two', go: 'Carry this way',
    pitch: 'Two of us, one pole across our shoulders, and the load hangs in the middle. It swings, but the arms stay free and nobody breaks their back.',
    doubt: ['And when one stumbles, both fall.', 'Then two people cannot carry anything else.'],
    fx: 'Two grown people with one pole and a cord carry far more together. Even a log can come along.',
    took: n => `The council took up ${n}'s idea: from now on, two people carry a load hung from a pole.` },
  travois: { name: 'Drag the load on two poles', go: 'Carry this way',
    pitch: 'I tied two poles together at one end and let the other ends drag on the ground. The load lies across them, and the earth carries half of it.',
    doubt: ['It will catch on every root.', 'Good poles, only to scrape them along the ground?'],
    fx: 'One grown person drags about three times what fits in a tied bundle. Each frame takes two poles and a cord.',
    took: n => `The council took up ${n}'s idea: from now on, they drag loads on two poles tied together.` },
};
const CARRY_GEAR = { pole: { poles: 1, hands: 2 }, travois: { poles: 2, hands: 1 } };
const haulOf = (b, k) => (((b.designs[k] || {}).props || {}).caps || {}).haul || 0; // how good a thing made on the bench is for dragging a load
function carryKnows(b, w) { return !!(b.carryWays && b.carryWays[w]); }
// someone who had to leave things behind thinks of a better way; sooner if the band promised to look for one
function carryIdeaStep(R, b) {
  if (R.day % TICKS_PER_DAY !== 10 || b.trek) return; const L = b.carryIdeas || (b.carryIdeas = []);
  const asked = (b.questions || []).some(q => q.need === 'carry' && !q.answered && q.promised != null), felt = (b.leftShare || 0) > .1; if (!asked && !felt) return;
  if (!knowsFlag(b, 'lash') || !hasCord(b) || !((b.items.pole || 0) >= 1)) return; // they must have tied things, and have a straight pole to look at
  const w = !carryKnows(b, 'pole') ? 'pole' : !carryKnows(b, 'travois') && b.know.poleMoved && !Object.keys(b.designs).some(k => haulOf(b, k) > 0) ? 'travois' : null; if (!w || L.some(x => x.w === w && (!x.aside || R.day - x.aside < WONDER_COOLDOWN / 2))) return;
  if (hash2(R.day, 811, R.seed) > (asked ? .4 : .15)) return; const p = suffererOf(R, b, 'carry'); if (!p) return;
  b.carryIdeas = L.filter(x => x.w !== w); b.carryIdeas.push({ w, who: nameOf(R, p), pid: p.id, day: R.day });
  msg(R, `${nameOf(R, p)} has an idea for carrying: "${CARRY_WAYS[w].name}". Talk it over at the council.`, 'good');
}
function cDecideCarry(R, b, T, v) {
  const A = cAgree(R, b, T), W = CARRY_WAYS[T.x.w]; if (v === 'yes' && A.yes * 2 < A.n) return { why: `Only ${A.yes} of ${A.n} agree. Most of the circle must agree.` };
  if (v === 'yes') { (b.carryWays = b.carryWays || {})[T.x.w] = { who: T.x.who, day: R.day }; b.wish.pole = Math.max(b.wish.pole || 0, T.x.w === 'pole' ? 2 : 4); // they keep a few poles ready for the next move
    msg(R, W.took(T.x.who), 'good'); }
  else { T.x.aside = R.day; msg(R, `The council set aside ${T.x.who}'s idea for carrying.`, 'info'); }
  cEnd(R, b, T, v); return { ok: true };
}
// hand out poles until everything fits or the poles, the cord or the strong people run out. W: from carriers()
function carryGear(b, W, total, more = 0) { // more: poles that come free when the huts are taken down
  const use = { pole: 0, cord: 0, own: {} }, tie = hasCord(b); let cap = W.reduce((a, c) => a + c.cap, 0);
  const free = () => W.filter(c => c.s >= .7 && !c.gear).sort((x, y) => x.cap - y.cap || x.p.id - y.p.id); // those with the least in their hands first
  // frames made on the bench need no council and no loose poles: somebody drags one as soon as there is too much for their arms
  const mats = Object.keys(b.designs).filter(k => haulOf(b, k) > 0 && b.items[k] >= 1 && !((b.pack || {})[k] < 0)).sort((x, y) => haulOf(b, y) - haulOf(b, x));
  for (const k of mats) for (let n = Math.floor(b.items[k]); n > 0 && cap < total; n--) { const c = free()[0], now = c ? LOAD.travois * c.s * clamp(.5 + .01 * haulOf(b, k), .5, 1) : 0; if (!c || now <= c.cap) break;
    use.own[k] = (use.own[k] || 0) + 1; cap += now - c.cap; c.gear = c.way = 'travois'; c.lay = (b.designs[k].piece || {}).lay; c.cap = now; }
  if (!tie || (b.pack || {}).pole < 0) return use;
  let poles = Math.floor((b.items.pole || 0) + more), cords = Math.floor(b.items[tie] || 0); use.key = tie;
  const take = w => { const G = CARRY_GEAR[w], F = free(); if (!carryKnows(b, w) || poles < G.poles || cords < 1 || F.length < G.hands) return false;
    const T = F.slice(0, G.hands), was = T.reduce((a, c) => a + c.cap, 0), s = Math.min(...T.map(c => c.s)), now = LOAD[w] * s * G.hands; if (now <= was) return false;
    poles -= G.poles; cords--; use.pole += G.poles; use.cord++; cap += now - was; for (const c of T) { c.gear = c.way = w; c.cap = LOAD[w] * s; } if (T[1]) { T[0].mate = T[1].p.id; T[1].mate = T[0].p.id; } return true; };
  while (cap < total && (take('travois') || take('pole'))); return use;
}
if (typeof module !== 'undefined') module.exports = { carryIdeaStep, carryGear, cDecideCarry };
