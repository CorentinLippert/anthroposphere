// ---------------------------------------------------------------- showers, and firewood that gets wet
// The water model lets rain fall as a steady regional flow. At camp it comes in showers: some days stay dry, others
// bring one to three spells, and over a season they add up to about the same amount. The water cycle itself is untouched.
// Randomness here uses hash2, never R.rnd, so the world's dice stay the same.
const SHOWER = { len: 6, share: .7, heavy: 9 }; // ticks a spell lasts, chance of each spell on a rainy day, mm that count as a downpour
function showerAt(R, day) { // mm falling at camp in this tick
  const d = Math.floor(day / TICKS_PER_DAY), k = Math.floor(day / SHOWER.len), r = R.rainToday, p = clamp(.21 * r * Math.min(1, r * 1.1), .008, .75), D = R.climate && R.climate.desert > .55; // dry lands: rain comes seldom, but then it pours
  const S = R.band && R.band.storm; if (S && !D && S.w != null && day >= S.day && day <= S.day + 6) return 6 + 6 * S.w; // a storm always brings rain, but in a desert only sand
  return r > .02 && hash2(d, 611, R.seed) < p && hash2(k, 612, R.seed) < SHOWER.share ? Math.min(16, r / (p * SHOWER.share)) * (.5 + hash2(k, 613, R.seed)) : 0; }
function rainHere(R) { return R.shower == null ? R.rainToday : R.shower; }
// ---- wet and dry firewood. b.wet[k] = how many of the b.items[k] are wet; the rest is dry
const FUELWOOD = { stick: { u: 1, room: 1, soak: 1 }, log: { u: 20, room: 5, soak: .5 } }; // fuel in branches' worth, room it takes, how fast rain gets into it
const WET = { roof: 40, heat: .45, max: 1.3, dry: .025, roofDry: .03, fireDry: .2 }; // branches any tight shelter keeps dry, heat in wet wood, how much of it a fire takes at most, share that dries per tick in the open and under a roof, branches' worth that dries beside the fire per tick
function wetOf(b) { return b.wet || (b.wet = { stick: 0, log: 0, prev: {}, ground: 0 }); }
function wetN(b, k) { return Math.min(b.items[k] || 0, b.wet && b.wet[k] || 0); }
function dryRoof(R, b) { return (R.cave && R.cave[b.camp]) ? null : (b.shelters || []).filter(s => s.here && !s.isNew && s.cond > .4 && s.rain >= .5); } // null: a cave, room for everything
function woodRoom(R, b) { const L = dryRoof(R, b); return L ? L.length * WET.roof + keptRoom(keptSpots(b).filter(p => L.includes(p.s)), ['stick', 'log']) : 1e9; }
function fuelWet(b) { let n = 0; for (const k in FUELWOOD) n += wetN(b, k) * FUELWOOD[k].u; return n; } // wet firewood, in branches' worth
function fuelGood(b) { return fuelHeld(b) - fuelWet(b) * (1 - WET.heat); } // what all the firewood is worth as heat
function woodOpen(R, b) { let room = woodRoom(R, b), out = 0; for (const k in FUELWOOD) { const n = b.items[k] || 0, f = FUELWOOD[k], inn = Math.min(n, room / f.room); room -= inn * f.room; out += (n - inn) * f.u; } return out; }
function woodStep(R, b) {
  const W = wetOf(b), mm = rainHere(R), snow = R.T < 0; W.ground = mm > 1 ? W.ground + (1 - W.ground) * (snow ? .04 : .15) : W.ground * .92;
  for (const k in FUELWOOD) { const n = b.items[k] || 0, was = W.prev[k] == null ? n : W.prev[k]; W[k] = clamp(W[k] + Math.max(0, n - was) * W.ground * .85 * FUELWOOD[k].soak, 0, n); } // picked up from wet ground
  if (!b.trek) { let room = woodRoom(R, b);
    for (const k in FUELWOOD) { const f = FUELWOOD[k], n = b.items[k] || 0, dry = n - W[k], dryIn = Math.min(dry, room / f.room); room -= dryIn * f.room; const wetIn = Math.min(W[k], room / f.room); room -= wetIn * f.room; // the dry wood goes under the roof first
      if (mm >= 1) W[k] += (dry - dryIn) * clamp(mm / 25, .04, .4) * f.soak * (snow ? .3 : 1); else W[k] -= (W[k] - wetIn) * WET.dry * f.soak * (snow ? .3 : R.T > 15 ? 1.5 : 1);
      W[k] = Math.max(0, W[k] - wetIn * WET.roofDry * f.soak); }
    if (b.fire.lit) { let u = WET.fireDry; for (const k in FUELWOOD) { const d = Math.min(W[k], u / FUELWOOD[k].u); W[k] -= d; u -= d * FUELWOOD[k].u; } } } // stacked close to the flames
  for (const k in FUELWOOD) { const n = b.items[k] || 0; if (W[k] < .01) W[k] = 0; W.prev[k] = n; // the bench sees the same wood: a soaked branch is a poor fire drill
    const w = n > 0 ? W[k] / n : 0, L = b.lots && b.lots[k]; for (const sp in L || {}) { const top = pLerp(PIECES[k].dry, DRYING.wetOpen, w); if (L[sp].dry > top) L[sp].dry += (top - L[sp].dry) * .4; else if (w < .1 && k === 'stick') L[sp].dry += (top - L[sp].dry) * .15; } }
  const wet = fuelWet(b), all = fuelHeld(b); b.woodOut = b.trek ? 0 : woodOpen(R, b);
  if (mm >= 1 && !snow && wet >= 8 && wet > all * .4 && R.day - (b.warnWet == null ? -1e9 : b.warnWet) > 12 * TICKS_PER_DAY) { b.warnWet = R.day; msg(R, 'Rain is soaking the firewood that lies in the open. Wet wood smokes and gives little heat. Under a tight roof it stays dry, and beside the fire it slowly dries again.', 'warn'); }
}
// one tick of feeding the fire: dry wood first, then wet wood, which gives less than half the heat and chokes the fire
function feedFire(R, b, need) {
  const W = wetOf(b); let C = 0, units = 0, heat = 0;
  const burn = (wet, want) => { for (const k in { log: 1, stick: 1 }) { const u = FUELWOOD[k].u, have = wet ? wetN(b, k) : (b.items[k] || 0) - wetN(b, k), n = useItem(b, k, Math.min(have, want / u)); if (wet) W[k] = Math.max(0, W[k] - n); C += n * RAW[k].C; units += n * u; heat += n * u * (wet ? WET.heat : 1); want -= n * u; if (W.prev[k] != null) W.prev[k] = Math.max(0, W.prev[k] - n); } };
  burn(false, need); const short = need - heat, dry = heat; if (short > 1e-9) burn(true, Math.min(short / WET.heat, need * WET.max));
  const share = heat > 0 ? (heat - dry) / heat : 0, was = b.fire.smoke || 0; b.fire.smoke = was + (share - was) * .2; // 0 a clear flame, 1 nothing but wet wood
  if (b.fire.smoke > .5 && R.day - (b.warnSmoke == null ? -1e9 : b.warnSmoke) > 8 * TICKS_PER_DAY) { b.warnSmoke = R.day; msg(R, 'The fire smokes and burns low: there is hardly any dry wood left to feed it.', 'warn'); }
  return { C, units, heat, wet: share };
}
if (typeof module !== 'undefined') module.exports = { showerAt, rainHere, woodStep, feedFire, woodRoom, fuelWet };
