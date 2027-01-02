// ---------------------------------------------------------------- what stands on burnt land, for the eye (rules in regrow.js)
// The pictures come from tools/bake-resources. Each place on a tile always grows the same plant, so nothing jumps about as the years pass.
const FIRELOOK = { N: 6, size: { bigleaf: 1.5, broom: 1.15, raspberry: 1.1, cistus: 1.05, charstub: 1.25 } };
// what a plant wears today; '' = nothing to see above the ground
function regrowWear(k, d, cold, warm) { if (k.startsWith('char')) return k; if (k === 'bigleaf') return k; if (k === 'firelily') return d < 200 ? k : '';
  if (k === 'cogon') return d > 200 && d < 330 ? 'cogondry' : 'cogon'; if (k === 'broom' || k === 'cistus') return d > 25 && d < 105 && !cold ? k + 'bloom' : k; if (k === 'asphodel') return d < 110 ? k : d < 240 ? 'asphodeldry' : '';
  if (k === 'bracken') return warm || d > 20 && d < 225 ? k : d < 20 ? '' : 'brackendry'; if (k === 'raspberry') return cold || d > 235 || d < 15 ? 'canesbare' : d > 110 && d < 185 ? 'raspberryfruit' : k;
  return d < 15 || cold && d < 180 ? '' : d < 85 ? 'fireweedgreen' : d < 185 ? 'fireweed' : d < 290 ? 'fireweeddry' : ''; }
function drawRegrowth(g, i, x, y, z, bio, clear) {
  if (z < 12 || !RESIM.ready || R.burn[i]) return; const F = fireFlora(R, i); if (!F) return; const N = FIRELOOK.N, [H, B] = fireKinds(R, i), d = R.day % 360, T = R.woodK ? tileT(R, i, R.T) : R.T, cold = T < 0, warm = R.climate && R.climate.baseT > 18, spot = R.srcs && srcOf(R, i);
  const dry = byWater(i), wall = nearWall(i), bog = bogHere(i);
  for (let c = 0; c < N * N; c++) { const h = s => hash2(x * 43 + c, y * 47 + c * 5, 870 + s), u = (c % N + .1 + .8 * h(0)) / N, v = (((c / N) | 0) + .1 + .8 * h(1)) / N, p = h(2) * .75 + .25 * vnoise((x + u) * 2.2, (y + v) * 2.2, 871); if (z < 20 && c % 2) continue;
    // patches: shrubs take the places from one end, flowers from the other, and charred stubs stand where neither has come yet
    let k = p < F.shrub * .36 ? B[h(3) < .62 ? 0 : B.length - 1] : p > 1 - F.herb * .62 ? H[vnoise((x + u) * 1.3, (y + v) * 1.3, 872) < .52 ? 0 : H.length - 1] : h(4) < F.stub * .3 ? h(5) < .3 ? 'charlog' : 'charstub' : ''; if (k === 'firelily' && F.a > 1.6) k = 'cogon'; if (!k) continue;
    if (spot && u < .62 && v < .62 && u + v > .3) { if (!k.startsWith('char')) continue; } if (dry && wetSpot(x + u, y + v, .02) || wall && wallSpot(x + u, y + v) || bog && bogPool(x + u, y + v) > -.1) continue; if (clear && clear.some(([cu, cv, r]) => Math.hypot(u - cu, v - cv) < r * 1.15)) continue;
    const name = regrowWear(k, d, cold, warm); if (!name) continue; const [px, py] = footAt(x + u, y + v), young = k.startsWith('char') ? 1 : k === 'bigleaf' || k === 'broom' ? .55 + .45 * clamp((F.a - .8) / 4, 0, 1) : .75 + .25 * clamp(F.a / 1.5, 0, 1), sc = (FIRELOOK.size[k] || 1) * young * (.85 + .35 * h(6)), n = k === 'charstub' ? 3 : 2;
    stand(g, x + u + y + v, g => stampVar(g, name, n, c * 7 + x * 3 + y, px, py, z, sc), px, py, z * .3, z * (k === 'bigleaf' ? .95 : .6)); } }
if (window.__game) Object.assign(window.__game, { fireFlora, fireKinds, scarYears, regrowSay, burnTrees, woodMix, treeAt, treeH, treeKind, TREE_N }); // for tests
