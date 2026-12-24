// ---------------------------------------------------------------- workshops: a shelter becomes what is put inside it
// Nothing is named in advance. A hearth ringed with stones and a smoking rack make a fire house; spears on a rack and
// cord on pegs make a hunters' lodge; a flat knapping stone makes a maker's corner. A built shelter's fittings decide
// which work goes better there: those who do that work (as many as the shelter has room for) work faster and better,
// learn more, and some tools wear less. People can still do every job without one.
const FITS = {
  hearth:  { name: 'Stone hearth', need: { pebble: 6 }, work: .4, disc: { fire: .35 }, fx: 'keeps a fire with less wood, cooks, smokes' },
  smoke:   { name: 'Smoking rack', need: { pole: 3, stick: 6 }, work: .5, disc: { fire: .15 }, fx: 'meat and fish keep much longer over smoke' },
  weapons: { name: 'Weapon rack', need: { pole: 2, stick: 4 }, work: .3, disc: { hunt: .35 }, fx: 'spears and traps kept dry: hunters go out readier and weapons wear less' },
  knap:    { name: 'Knapping stone', need: { pebble: 3 }, work: .2, disc: { craft: .3 }, fx: 'a steady place to strike stone and shape tools' },
  shelf:   { name: 'Drying shelf', need: { stick: 8 }, work: .3, disc: { craft: .15 }, fx: 'clay pots and wood dry slowly without cracking' },
  frame:   { name: 'Hide frame', need: { pole: 4 }, work: .4, disc: { craft: .2 }, fx: 'hides stretched and scraped for clothes and covers' },
  drum:    { name: 'Log drum', need: { log: 1 }, work: .6, disc: { music: .4, story: .2 }, fx: 'rhythm and song bring the band together' },
  post:    { name: 'Ancestor post', need: { log: 1 }, work: .8, disc: { spirit: .4 }, fx: 'a place for the spirits, for births and deaths' },
  baskets: { name: 'Storage corner', need: { stick: 4, grass: 6 }, work: .3, disc: { gather: .25 }, fx: 'gatherers sort and keep what they bring, and firewood and straw stay dry' },
};
// what kind of place the fittings make, in the people's words (the strongest discipline wins)
const SHOP_NAME = { fire: 'Fire house', hunt: "Hunters' lodge", craft: "Makers' workshop", music: 'Song house', story: 'Song house', spirit: 'Spirit house', gather: 'Store house' };
function fitDiscs(fits) { const out = {}; for (const f of fits || []) { const F = fitOf(f.f); if (!F || f.out) continue; for (const d in F.disc) out[d] = (out[d] || 0) + F.disc[d]; } return out; }
function shopName(fits) { const D = fitDiscs(fits), ks = Object.keys(D).sort((a, b) => D[b] - D[a]); return ks.length ? SHOP_NAME[ks[0]] : ''; }
// the bonus a worker of discipline d gets from the workshops standing at camp (0 .. .5); only as many as there is room for
function shopBonus(b, p, d) {
  if (!b || !b.shelters || !p) return 0; let best = 0;
  for (const s of b.shelters) { if (!s.here || !s.fits || !s.fits.length) continue; const v = Math.min(.5, fitDiscs(s.fits)[d] || 0) * (s.cond >= .5 ? 1 : s.cond * 2); if (!v) continue;
    const room = Math.max(2, s.places + s.fits.length), who = b.people.filter(q => q.age >= 12 && ROLE_DISC_OF(q) === d).slice(0, room); if (who.includes(p)) best = Math.max(best, v); }
  return best; }
const ROLE_DISC_OF = q => ({ forage: 'gather', gather: 'gather', hunt: 'hunt', fish: 'hunt', craft: 'craft', fire: 'fire' })[q.role] || null;
// evenings at a song house or spirit house: drumming, telling and rites there train those who take part
function shopEvening(R, b) { if (typeof workXp !== 'function') return; if (hasFit(b, 'drum')) { workXp(R, b, 'music', 1, .6); workXp(R, b, 'story', 1, .3); } if (hasFit(b, 'post')) workXp(R, b, 'spirit', 1, .6); }
function hasFit(b, f) { return (b.shelters || []).some(s => s.here && s.cond > .2 && (s.fits || []).some(x => fitIs(x, f))); }
