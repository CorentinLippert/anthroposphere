// ---------------------------------------------------------------- fire places on the map, from the 3D models of tools/bake-resources
// One fire place is a stack of pictures round one centre: scorched earth, a bed of ash (or a pit), the ring of stones, the wood; then the flame,
// and the stones before it. While it burns, the same things lit only by the fire are laid over them as light, and that light flickers.
const FP_R = .155; // how far the ring lies from the middle, in tiles (FR in bake.js)
const fpFlick = t => .86 + .09 * Math.sin(t * 7.3) + .05 * Math.sin(t * 13.1 + 1);
function fpGlow(g, name, x, y, z, k, t, a = 1) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha *= a * fpFlick(t) * (.45 + .55 * darkness(dayPhase())); stampRes(g, name, x, y, z, k); g.restore(); }
// what lies on the ground. o: base 'open' | 'ring' | 'pit', lit, k size, wood false for a dead hearth, life 0..1 how long they have used it
function firePlace(g, x, y, z, t, o) {
  const k = o.k || 1, pit = o.base === 'pit', ring = o.base === 'ring', life = o.life == null ? .5 : o.life;
  softPatch(g, x, y, z * .3 * k, z * .15 * k, '44,33,24', .22 + .2 * life, 17); // the ground is baked dark all round
  stampRes(g, pit ? 'fp_pit' : 'fp_bed', x, y, z, k * (pit ? 1 : .88 + .14 * life)); if (ring) stampRes(g, 'fp_ring', x, y, z, k); if (o.wood !== false) stampRes(g, 'fp_wood', x, y, z, k);
  if (!o.lit) return; fpGlow(g, pit ? 'fp_glowpit' : ring ? 'fp_glow' : 'fp_glow0', x, y, z, k, t);
  const f = .8 + .2 * Math.sin(t * 2.6) * Math.sin(t * 1.1 + 1), r = z * .12 * k, q = g.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, `rgba(255,190,90,${.85 * f})`); q.addColorStop(.4, `rgba(255,96,26,${.55 * f})`); q.addColorStop(1, 'rgba(180,40,8,0)'); // embers
  g.save(); g.globalCompositeOperation = 'lighter'; g.translate(x, y - z * .015 * k); g.scale(1, .5); g.fillStyle = q; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.restore(); }
function fireFront(g, x, y, z, t, k = 1) { stampRes(g, 'fp_front', x, y, z, k); fpGlow(g, 'fp_glowfront', x, y, z, k, t); } // the near stones hide the foot of the flame
// a fire place or oven the player designed (spec as in kiln.js), whole: on the ground, in a building, or standing by the camp
const specLow = S => !S.seal && S.top === 'none' && S.wall === 'none';
function hearthLies(g, S, x, y, z, t, k, lit) { firePlace(g, x, y, z, t, { base: S.base, lit, k }); }
function ovenStands(g, S, x, y, z, k) { stampRes(g, S.seal ? 'oven_seal' : `oven_${S.wall === 'clay' ? 'clay' : 'stone'}_${S.top}`, x, y, z, k); }
function hearthFire(g, S, x, y, z, t, k) { // the fire in it: over the wood, or behind the mouth of the oven and out at the top
  if (S.seal) return; if (specLow(S)) { flame(g, x, y - z * .03 * k, z * .42 * k, t); if (S.base === 'ring') fireFront(g, x, y, z, t, k); return; }
  const my = y + z * .075 * k, r = z * .13 * k; g.save(); g.globalCompositeOperation = 'lighter'; const q = g.createRadialGradient(x, my, 0, x, my, r); q.addColorStop(0, `rgba(255,150,50,${.8 * fpFlick(t)})`); q.addColorStop(1, 'rgba(255,80,20,0)'); g.fillStyle = q; g.beginPath(); g.arc(x, my, r, 0, 7); g.fill(); g.restore();
  flame(g, x, my + z * .02 * k, z * .15 * k, t); if (S.top === 'none') flame(g, x, y - z * .14 * k, z * .3 * k, t + 3); }
