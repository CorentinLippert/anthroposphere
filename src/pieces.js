// ------------------------------------------------------------- real pieces: tree species, quality and dryness
// Raw wood and stone are no longer just counts. Each gathered piece comes from a real tree or outcrop: a straight
// hazel shoot, a crooked willow stick, a cracked flint. The band keeps them as lots (species, how many, average
// quality, average dryness), which stay in step with the plain counts in b.items that the rest of the game uses.
// Pieces dry in the sun and under shelter and soak up rain in the open: damp wood is poor for a fire drill.
// Randomness here uses hash2, never R.rnd, so the world's own dice roll exactly as before.
const WOODS = MATERIALS.woods, PIECES = MATERIALS.pieces, DRYING = MATERIALS.drying;
const WOOD_KEYS = Object.keys(WOODS), pLerp = (a, c, x) => a + (c - a) * x;
function regionSeed(R) { return R.seedW || (R.seedW = ((R.elev[R.N >> 1] * 1e7) ^ (R.elev[R.N >> 2] * 1e7)) >>> 0 || 7); }
// how much of each tree grows on a tile: the region's climate picks who can live there, the ground favours some,
// and slow noise makes groves rather than an even mix
function woodMix(R, i) {
  if (!R.woodMixC) R.woodMixC = {};
  if (R.woodMixC[i]) return R.woodMixC[i];
  const T0 = R.climate ? R.climate.baseT : 10, T = R.woodK ? tileT(R, i, T0) : T0, m = R.woodK ? R.rainY[i] / dryYear(T, R.climate.amp) + R.root[i] * .25 : 1, x = i % R.S, y = (i / R.S) | 0, s = regionSeed(R);
  const wet = tileTags(R, i).includes('wet') || R.type[i] === 2 ? 1 : 0, hill = clamp((R.elev[i] - .5) * 4, 0, 1), edge = clamp(1 - R.bioC[i] / (CFG.FOREST_K * .7), 0, 1);
  const out = []; let tot = 0;
  WOOD_KEYS.forEach((k, n) => { const w = WOODS[k].where;
    let f = clamp((T - w.tmin + 3) / 6, 0, 1) * clamp((w.tmax + 3 - T) / 6, 0, 1); // can it live in this climate at all
    f *= (w.wet ? .35 + .65 * wet * w.wet + (1 - w.wet) * .65 : 1) * (w.hill ? .3 + .7 * hill : 1 - hill * .5) * (w.open ? .6 + .6 * edge : 1);
    if (R.woodK) f *= clamp((m - (w.water || .3)) / .12 + 1, 0, 1) * (k === 'palm' && R.arid[i] < .9 && R.climate.desert > .4 ? 8 : 1); // does it get enough water; an oasis is palms above all
    f *= .25 + 1.5 * fbm(x / 7, y / 7, s + n * 131, 2); // groves
    if (f > .03) { out.push([k, f]); tot += f; } });
  if (!out.length) out.push(['willow', 1]), tot = 1;
  for (const o of out) o[1] /= tot; out.sort((a, b) => b[1] - a[1]);
  return (R.woodMixC[i] = out);
}
function woodsHere(R, i) { return woodMix(R, i).filter(([, f]) => f > .12).map(([k]) => WOODS[k].name.replace(/\s*\(.*\)/, '').toLowerCase()); }
// dice from the day, the tile and a counter, so the world's own random stream is left alone
function pDice(R, b, i) { b.pDice = (b.pDice || 0) + 1; return hash2(i + R.day * 7, b.pDice, regionSeed(R)); }
function lotAdd(R, b, k, src, n, kind) { // kind: the tree it was cut from, when that is known
  const P = PIECES[k]; if (!P || !(n > 0)) return;
  if (!b.lots) b.lots = {};
  const L = b.lots[k] || (b.lots[k] = {});
  // split what was brought back into at most two kinds, as one person picks up what is around
  const mix = kind && P.wooden ? [[kind, 1]] : P.wooden ? woodMix(R, src) : [['-', 1]], parts = n >= 2 && mix.length > 1 ? 2 : 1;
  for (let part = 0; part < parts; part++) {
    let r = pDice(R, b, src), sp = mix[0][0]; for (const [kk, f] of mix) { r -= f; if (r <= 0) { sp = kk; break; } }
    const m = n / parts, W = WOODS[sp];
    let q = P.q[0] + (P.q[1] - P.q[0]) * pDice(R, b, src);
    if (W && P.quality === 'straight') q = clamp(q * (.55 + .6 * W.straight), 0, 1);
    if (W && P.quality === 'fibre') q = clamp(q * (.5 + .7 * W.bastCord), 0, 1);
    const dry = P.dry * (rainHere(R) > 2 ? .7 : 1), o = L[sp] || (L[sp] = { n: 0, q, dry });
    const t = o.n + m; o.q = (o.q * o.n + q * m) / t; o.dry = (o.dry * o.n + dry * m) / t; o.n = t;
  }
}
// keep the lots in step with b.items: things used up anywhere in the game leave the lots evenly;
// things added without a source (the start, a sample, a trade) come from the woods around camp
function lotsSync(R, b) {
  if (!b.lots) b.lots = {};
  for (const k in PIECES) {
    const have = b.items[k] || 0, L = b.lots[k] || (b.lots[k] = {}); let tot = 0; for (const sp in L) tot += L[sp].n;
    if (tot > have + 1e-6) { const f = tot > 0 ? have / tot : 0; for (const sp in L) { L[sp].n *= f; if (L[sp].n < .01) delete L[sp]; } }
    else if (have > tot + 1e-6) lotAdd(R, b, k, b.camp, have - tot);
  }
}
function lotsDry(R, b) { // wood soaks up a downpour fast in the open and dries slowly; under a roof it keeps getting drier
  const w = clamp((rainHere(R) - 2) / 6, 0, 1), roof = R.cave && R.cave[b.camp] || (b.shelter || 0) >= 4; // w: how soaking today's rain is
  const target = roof ? pLerp(DRYING.roof, DRYING.wetRoof, w) : pLerp(DRYING.open, DRYING.wetOpen, w), rate = (roof ? DRYING.rateDry : pLerp(DRYING.rateDry, DRYING.rateWet, w)) * (R.T < 0 ? .4 : 1);
  for (const k in b.lots) if (PIECES[k].wooden) for (const sp in b.lots[k]) { const o = b.lots[k][sp]; o.dry += (target - o.dry) * rate; }
}
function piecesStep(R, b) { lotsSync(R, b); lotsDry(R, b); }
// words, not numbers: what a person would say about a heap of sticks
function qWord(k, q) { const how = (PIECES[k] || {}).quality;
  if (how === 'straight') return q > .75 ? 'straight' : q > .5 ? 'fairly straight' : 'crooked';
  if (how === 'sound') return q > .75 ? 'sound' : q > .5 ? 'a few cracks' : 'cracked';
  if (how === 'fibre') return q > .7 ? 'long strong fibres' : q > .45 ? 'fair fibres' : 'brittle';
  if (how === 'heft') return q > .7 ? 'good weight in the hand' : q > .45 ? 'fair' : 'awkward shapes';
  if (how === 'flawless') return q > .75 ? 'flawless' : q > .45 ? 'a few flaws' : 'full of cracks';
  return ''; }
function dryWord(d) { return d > .8 ? 'dry' : d > .5 ? 'half dry' : d > .25 ? 'damp' : 'green'; }
function lotList(b, k) { const L = b.lots && b.lots[k]; if (!L) return [];
  return Object.entries(L).filter(([, o]) => o.n >= .5).sort((a, c) => c[1].n - a[1].n).map(([sp, o]) => ({ sp, name: WOODS[sp] ? WOODS[sp].name : '', n: o.n, q: o.q, dry: o.dry })); }
function lotsText(b, k) {
  return lotList(b, k).map(o => { const w = [qWord(k, o.q), PIECES[k].wooden ? dryWord(o.dry) : ''].filter(Boolean).join(', ');
    return `${Math.round(o.n)}${o.name ? ' ' + o.name.split(' ')[0].toLowerCase() : ''}${w ? ' (' + w + ')' : ''}`; }).join(' · ');
}
// the best lot of a kind for a job, scored by a function of (species, quality, dryness); used by the bench later
function bestLot(b, k, score) { let best = null, bs = -1; for (const o of lotList(b, k)) { const s = score(WOODS[o.sp], o.q, o.dry); if (s > bs) { bs = s; best = o; } } return best; }
