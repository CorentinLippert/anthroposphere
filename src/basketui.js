// ---------------------------------------------------------------- a basket in somebody's hands
const BK_PLAIN = { mass: .6, vs: { m: 'weave', src: 'reed', fin: 0, ink: [], prof: Array.from({ length: VS.n }, (_, i) => [+(8.5 + 4.5 * i / (VS.n - 1)).toFixed(1), +(19 * i / (VS.n - 1)).toFixed(1)]) } }; // a basket nobody drew a shape for
const bkPiece = k => { const p = k && vsOf(k); return p && p.vs.m === 'weave' ? p : BK_PLAIN; };
// taken along when they leave camp, put back when they are home. Only those at work outside have one
const BK_CM = .036; // of the person's size, for each cm: a good deal larger than life, as the heaps at camp are, so its shape can be seen
const BK_OUT = { go: 1, work: 1, back: 1, ord: 1, oret: 1 };
function bkTake(b, p) { const v = p.v; if (b.trek) return; const at = BK_OUT[v.st] && (p.role === 'forage' || p.role === 'gather' || p.role === 'order' && p.ord && p.ord.kind === 'gather'), what = p.role === 'order' ? p.ord && p.ord.mat : p.role === 'gather' ? p.fetch : null;
  if (!at || what && !bkFits(what)) v.bk = v.bkOn = null; else { if (!v.bkOn) { v.bkOn = 1; const c = bkOf(b, p); v.bk = c && c.k; } if (v.bk && !(b.items[v.bk] >= 1)) v.bk = null; } }
// how many of them are on their way with somebody, so the heap at camp shows the others
function bkAway(b) { const n = {}; if (!b.trek) for (const p of b.people) if (p.v && p.v.bk) n[p.v.bk] = (n[p.v.bk] || 0) + 1; return n; }
const bkAwayN = b => Object.values(bkAway(b)).reduce((a, n) => a + n, 0);
// low and wide on the head, tall ones in both arms, the others on the hip
function bkHold(k) { const P = bkPiece(k).vs.prof, d = 2 * Math.max(...P.map(q => q[0])), h = P[VS.n - 1][1]; return h < d * .62 ? 'head' : h > d * .95 || d > 30 ? 'arms' : 'hip'; }
// the basket itself, its foot at x, y; fill 0..1 is how full it is. s: the size of the person, so both keep their proportion
function bkDraw(g, k, x, y, s, fill, col, tilt) { const p = bkPiece(k), S = vsSprite(p, 1.2, .35), P = p.vs.prof, c = s * BK_CM, q = c / 1.2, r = P[VS.n - 1][0] * c, H = P[VS.n - 1][1] * Math.cos(.35) * c; g.save(); g.translate(x, y); if (tilt) g.rotate(tilt); g.drawImage(S.cv, -S.w / 2 * q, -S.up * q, S.w * q, S.h * q);
  if (fill > 0) { g.fillStyle = shadeRGB(hexRGB(col), .72); g.beginPath(); g.ellipse(0, -H, r * .9, r * .33, 0, 0, 7); g.fill(); g.fillStyle = col; for (let i = 0; i < 7; i++) { const a = i * 2.4, e = Math.sqrt(i / 7) * .62; g.beginPath(); g.ellipse(Math.cos(a) * r * e, -H - r * .16 * fill + Math.sin(a) * r * e * .3, r * .3, r * .2, 0, 0, 7); g.fill(); } }
  g.restore(); }
// a hide gathered up round what lies in it, held against the chest
function bkPouch(g, x, y, s, col) { g.fillStyle = '#6e4c32'; g.beginPath(); g.moveTo(x - s * .22, y - s * .42); g.quadraticCurveTo(x - s * .62, y + s * .12, x - s * .3, y + s * .38); g.quadraticCurveTo(x, y + s * .5, x + s * .3, y + s * .38); g.quadraticCurveTo(x + s * .62, y + s * .12, x + s * .22, y - s * .42); g.closePath(); g.fill(); g.fillStyle = '#8a6040'; g.beginPath(); g.ellipse(x - s * .08, y + s * .02, s * .28, s * .26, 0, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.ellipse(x, y - s * .42, s * .22, s * .09, 0, 0, 7); g.fill(); }
// the colour of the food most of them are bringing home
function bkFood(b) { const it = b.haul && b.haul.forage && b.haul.forage.it || {}, k = Object.keys(it).filter(k => FOODS[k.slice(5)]).sort((x, y) => it[y] - it[x])[0]; return k ? FOODS[k.slice(5)].col : '#a8552f'; }
