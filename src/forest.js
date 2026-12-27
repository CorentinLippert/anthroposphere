// ------------------------------------------------------------- forests: real species, ages and layers
// A wooded tile is a stand, not a clump of lollipops. The species are the ones woodMix (pieces.js) says grow
// here for this region's climate and ground: pine on hills and in the cold, birch at edges, oak, lime and ash in
// mild lowland, willow by the water, hazel and elder as shrubs. Each tree has an age (sapling, young, grown,
// old), so a regrowing wood is low and even and an old wood has giants, gaps, dead snags and fallen logs.
// Layers, back to front: floor (litter, moss, ferns, logs; drawn with the ground), shrubs and saplings, canopy.
// Proportions follow Banished: a grown tree is about four people tall and slim, so a forest reads as many trees.
// Every tree is a sprite drawn once per species, age, variant and season, then stamped; randomness is hash2 only.
const TREE_LOOK = {
  pine:   { leaf: ['#22472f', '#2f5c3b', '#4d7a52'], bark: '#8a5a3a', barkD: '#4e3220', top: '#b8703e', ever: 1, h: 1.08 },
  birch:  { leaf: ['#4f8a34', '#6fa646', '#a2cc6c'], aut: ['#b98d24', '#d8b03a', '#f0d670'], bark: '#ece6d8', barkD: '#2a2622', h: .92 },
  oak:    { leaf: ['#29502a', '#3a6a31', '#62904a'], aut: ['#7d4e22', '#a0662a', '#c78f46'], bark: '#5c4632', barkD: '#36291c', h: .9 },
  lime:   { leaf: ['#346228', '#4a7f34', '#78a850'], aut: ['#a88026', '#c99c34', '#e4c25a'], bark: '#5e4e3e', barkD: '#3a3026', h: 1.0 },
  ash:    { leaf: ['#41703a', '#5a8a44', '#8cb866'], aut: ['#7f8a36', '#a3a446', '#cfc972'], bark: '#8f897c', barkD: '#5c574e', h: 1.02 },
  willow: { leaf: ['#56744a', '#76955e', '#a9c28c'], aut: ['#9a9446', '#bab25a', '#d9d088'], bark: '#6a5a44', barkD: '#433628', h: .74 },
  hazel:  { leaf: ['#3a6a2a', '#528838', '#80ae58'], aut: ['#a98a2a', '#c6a23a', '#e2c464'], bark: '#7a5a3e', barkD: '#4a3424', h: .42, shrub: 1 },
  spruce: { leaf: ['#1d3e30', '#28503c', '#41705a'], bark: '#6a4a34', barkD: '#3e2a1e', ever: 1, h: 1.12, cone: 1 },
  holmoak: { leaf: ['#2a4426', '#3a5a32', '#62804c'], bark: '#4e4236', barkD: '#2e271f', ever: 1, h: .82 },
  stonepine: { leaf: ['#284c2c', '#36603a', '#5c8656'], bark: '#7a5236', barkD: '#4a3020', ever: 1, h: 1.0 },
  fig:    { leaf: ['#23502a', '#326a34', '#5c944c'], bark: '#8a8070', barkD: '#5a5246', ever: 1, h: .9 },
  palm:   { leaf: ['#3a6a2a', '#4f8a34', '#86b65a'], bark: '#8a7458', barkD: '#5c4a36', ever: 1, h: 1.0 },
  elder:  { leaf: ['#36642e', '#4c7e3e', '#78a45a'], aut: ['#6f6436', '#8e7f3e', '#b09e5a'], bark: '#8a7a62', barkD: '#584c3c', h: .4, shrub: 1, flower: 1 },
};
const AGE_H = [.36, .78, 1.3, 1.62];
const TREE_SCALE = 1.35; // trees are stamped this much bigger: a grown tree stands about six people tall, an old one eight // sapling, young, grown, old: height in tile units (a person is about .37)
const FOREST = { m: new Map(), dpr: 0, season: -1, snow: -1 };
const fRand = (a, b, c) => hash2(a * 7 + 3, b * 13 + 5, c + 4242);
function hexRGB(h) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
function rgbMix(a, b, t) { const A = hexRGB(a), B = hexRGB(b); return `rgb(${A.map((v, k) => Math.round(v + (B[k] - v) * t)).join(',')})`; }
// leaf colours for a season: fresh in spring, full in summer, turning in autumn (each tree at its own pace)
function leafCols(L, season, v) {
  if (season === 0) return L.leaf.map(c => rgbMix(c, '#b6dc6a', .28));
  if (season === 2 && L.aut) { const t = [.35, .7, 1, .85][v & 3]; return L.leaf.map((c, k) => rgbMix(c, L.aut[k], t)); }
  return L.leaf;
}
// a sprite: U is the size of one tile unit in the sprite, the tree stands at (U*.65, U*2.05)
function treeSprite2(sp, age, v, season, snow, U) {
  const dpr = Math.min(2, devicePixelRatio || 1);
  if (FOREST.dpr !== dpr || FOREST.season !== season || FOREST.snow !== snow) { FOREST.m.clear(); FOREST.dpr = dpr; FOREST.season = season; FOREST.snow = snow; }
  const key = sp + age + '|' + v + '|' + U; let cv = FOREST.m.get(key); if (cv) return cv;
  cv = document.createElement('canvas'); cv.width = Math.ceil(U * 1.3 * dpr); cv.height = Math.ceil(U * 2.15 * dpr);
  const g = cv.getContext('2d'); g.scale(dpr, dpr); g.lineCap = 'round'; g.lineJoin = 'round';
  const L = TREE_LOOK[sp] || TREE_LOOK.oak, bx = U * .65, by = U * 2.05, seed = (sp.charCodeAt(0) * 31 + sp.charCodeAt(1)) * 10 + age * 4 + v;
  const r = k => fRand(seed, k, 77), bare = season === 3 && !L.ever, h = U * (L.shrub ? .42 + age * .07 : AGE_H[age] * L.h) * (.92 + r(1) * .16);
  const cols = leafCols(L, season, v);
  // shadow on the ground, cast to the lower right like the rest of the map
  g.fillStyle = 'rgba(20,30,15,.28)'; g.beginPath(); g.ellipse(bx + U * .1, by + U * .01, U * (L.shrub ? .26 : .12 + age * .05), U * (L.shrub ? .09 : .05 + age * .018), 0, 0, 7); g.fill();
  if (sp === 'dead') drawSnag(g, bx, by, h, U, r);
  else if (sp === 'pine') drawPine(g, L, bx, by, h, U, age, r, snow);
  else if (L.cone) drawCone(g, L, bx, by, h, U, age, snow);
  else if (sp === 'palm') drawPalm(g, L, cols, bx, by, h, U, age, r);
  else if (L.shrub) drawShrub(g, L, cols, bx, by, h, U, age, r, bare, season, snow);
  else drawBroadleaf(g, sp, L, cols, bx, by, h, U, age, r, bare, snow);
  FOREST.m.set(key, cv); return cv;
}
function trunk(g, L, x0, y0, x1, y1, w0, w1, birch) {
  const a = Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2, c = Math.cos(a), s = Math.sin(a);
  g.fillStyle = L.bark; g.beginPath(); g.moveTo(x0 - c * w0, y0 - s * w0); g.lineTo(x1 - c * w1, y1 - s * w1); g.lineTo(x1 + c * w1, y1 + s * w1); g.lineTo(x0 + c * w0, y0 + s * w0); g.closePath(); g.fill();
  g.fillStyle = birch ? 'rgba(120,110,95,.35)' : 'rgba(0,0,0,.25)'; g.beginPath(); g.moveTo(x0 + c * w0 * .1, y0 + s * w0 * .1); g.lineTo(x1 + c * w1 * .1, y1 + s * w1 * .1); g.lineTo(x1 + c * w1, y1 + s * w1); g.lineTo(x0 + c * w0, y0 + s * w0); g.closePath(); g.fill(); // shaded side
  if (birch) { g.fillStyle = L.barkD; const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / (w0 * 2.2))); for (let k = 1; k < n; k++) { const t = k / n, xx = x0 + (x1 - x0) * t, yy = y0 + (y1 - y0) * t, ww = w0 + (w1 - w0) * t; g.fillRect(xx - ww * (k % 2 ? 1 : .2), yy, ww * (k % 2 ? .8 : 1.1), Math.max(.8, ww * .35)); } }
}
function branch(g, col, x, y, len, ang, w, depth, r, k0) { // bare branches for winter and for open crowns
  const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
  g.strokeStyle = col; g.lineWidth = Math.max(.6, w); g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
  if (depth <= 0) return;
  for (let k = 0; k < 2; k++) branch(g, col, x2, y2, len * (.62 + r(k0 + k) * .2), ang + (k ? .45 : -.45) + (r(k0 + k + 7) - .5) * .4, w * .62, depth - 1, r, k0 * 2 + k + 3);
}
// a crown of leaf clusters: a dark rim, the body, then light on the upper left where the sun comes from
function crown(g, cols, cx, cy, rx, ry, n, br, r, k0, gap) {
  const P = []; for (let k = 0; k < n; k++) { const a = r(k0 + k) * Math.PI * 2, d = Math.sqrt(r(k0 + k + 50)) * .78; P.push([cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d, br * (.75 + r(k0 + k + 90) * .5)]); }
  P.sort((a, b) => a[1] - b[1]);
  g.fillStyle = 'rgba(15,28,12,.55)'; for (const [x, y, b] of P) { g.beginPath(); g.arc(x + b * .1, y + b * .12, b * 1.08, 0, 7); g.fill(); }
  g.fillStyle = cols[0]; for (const [x, y, b] of P) { g.beginPath(); g.arc(x, y, b, 0, 7); g.fill(); }
  g.fillStyle = cols[1]; for (const [x, y, b] of P) { if (y > cy + ry * .35) continue; g.beginPath(); g.arc(x - b * .18, y - b * .2, b * .78, 0, 7); g.fill(); }
  g.fillStyle = cols[2]; for (const [x, y, b] of P) { if ((x - cx) / rx + (y - cy) / ry > -.15) continue; g.beginPath(); g.arc(x - b * .3, y - b * .32, b * .42, 0, 7); g.fill(); }
  if (gap) { g.fillStyle = 'rgba(25,35,20,.6)'; for (let k = 0; k < gap; k++) { const x = cx + (r(k0 + k + 200) - .5) * rx, y = cy + (r(k0 + k + 210) - .2) * ry * .8; g.beginPath(); g.arc(x, y, br * .28, 0, 7); g.fill(); } } // small holes where the sky shows through
}
function snowOn(g, cx, cy, rx, ry) { g.fillStyle = 'rgba(244,248,250,.92)'; g.beginPath(); g.ellipse(cx - rx * .1, cy - ry * .55, rx * .7, ry * .3, 0, Math.PI, 0); g.fill(); }
function drawBroadleaf(g, sp, L, cols, bx, by, h, U, age, r, bare, snow) {
  // shape per species: where the crown starts, how wide and tall it is, how many clusters
  const S = { oak: [.3, .78, .62, 15, .14], lime: [.32, .56, .72, 14, .13], ash: [.42, .54, .52, 10, .12], birch: [.4, .36, .62, 11, .085], willow: [.26, .9, .6, 13, .13], holmoak: [.3, .72, .62, 17, .11], stonepine: [.62, 1.05, .28, 16, .1], fig: [.32, 1.0, .5, 18, .13] }[sp] || [.35, .6, .6, 12, .12];
  const young = age === 0, lean = (r(3) - .5) * (sp === 'birch' || sp === 'willow' ? .3 : .12) * U;
  const tw = U * (sp === 'birch' ? .022 : .028) * (age + 1) * (sp === 'oak' && age === 3 ? 1.35 : 1), topX = bx + lean, topY = by - h * (bare ? .9 : 1 - S[2] * .45);
  const rx = h * S[1] * .4 * (age === 3 ? 1.12 : 1) * (young ? .8 : 1), ry = h * S[2] * .44, cx = bx + lean * .9, cy = by - h + ry * 1.02;
  trunk(g, L, bx, by, topX, topY, tw, tw * .45, sp === 'birch');
  if (bare) { // winter: the branching skeleton and a faint haze of twigs that keeps the crown's shape
    g.fillStyle = sp === 'birch' ? 'rgba(140,100,90,.3)' : 'rgba(120,100,90,.26)'; g.beginPath(); g.ellipse(cx, cy, rx * .95, ry * .95, 0, 0, 7); g.fill();
    const col = sp === 'birch' ? '#7a5e52' : rgbMix(L.barkD, '#9a8a7c', .35), nb = age < 2 ? 3 : 4;
    for (let k = 0; k < nb; k++) { const t = .4 + k / nb * .6, x = bx + (topX - bx) * t, y = by + (topY - by) * t, side = k % 2 ? 1 : -1; branch(g, col, x, y, h * (sp === 'oak' ? .24 : .18), -Math.PI / 2 + side * (sp === 'oak' ? .95 : sp === 'willow' ? 1.1 : .55) + (r(k + 20) - .5) * .3, tw * .32, age < 2 ? 1 : 2, r, k * 5 + 30); }
    g.fillStyle = 'rgba(150,125,110,.18)'; g.beginPath(); g.ellipse(cx, cy - ry * .1, rx * .8, ry * .75, 0, 0, 7); g.fill(); // the haze of fine twigs
    if (snow) { g.strokeStyle = 'rgba(245,248,250,.8)'; g.lineWidth = Math.max(.8, tw * .4); g.beginPath(); g.ellipse(cx, cy - ry * .2, rx * .7, ry * .5, 0, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); }
    return;
  }
  // a few limbs show below and inside the crown
  if (!young) { g.strokeStyle = L.bark; g.lineWidth = tw * .6; for (let k = 0; k < 3; k++) { const side = k - 1; g.beginPath(); g.moveTo(topX, topY + h * .05 * k); g.lineTo(topX + side * rx * .55, cy + ry * (.1 - k * .15)); g.stroke(); } }
  const n = Math.round(S[3] * (young ? .6 : age === 3 ? 1.3 : 1)), br = h * S[4] * .8 * (young ? 1.15 : 1);
  if (sp === 'oak' || sp === 'ash') { // irregular, lumpy crowns made of a few sub-crowns
    const m = age < 2 ? 1 : age === 2 ? 3 : 4;
    for (let c = 0; c < m; c++) { const a = m === 1 ? 0 : (c / (m - 1) - .5) * 1.8, ox = Math.sin(a) * rx * .45, oy = (1 - Math.cos(a)) * ry * .5 + (c === Math.floor(m / 2) ? -ry * .15 : 0); crown(g, cols, cx + ox, cy + oy, rx * (m === 1 ? 1 : .62), ry * (m === 1 ? 1 : .7), Math.ceil(n / m) + 2, br, r, 100 + c * 37, sp === 'ash' ? 2 : 0); }
  } else crown(g, cols, cx, cy, rx, ry, n, br, r, 100, sp === 'birch' ? 2 : 0);
  if (sp === 'willow') { g.strokeStyle = cols[1]; g.lineWidth = Math.max(1, U * .018); for (let k = 0; k < 9; k++) { const x = cx + (k / 8 - .5) * rx * 1.7, y0 = cy + ry * (.2 + r(k + 300) * .4); g.beginPath(); g.moveTo(x, y0); g.quadraticCurveTo(x + U * .02, y0 + ry * .4, x - U * .01, y0 + ry * (.55 + r(k + 310) * .35)); g.stroke(); } }
  if (sp === 'birch') { g.fillStyle = L.bark; g.fillRect(bx + lean * .5 - tw * .5, cy + ry * .55, tw, ry * .4); } // the white trunk shows through the airy crown
  if (snow) snowOn(g, cx, cy, rx, ry);
}
function drawPine(g, L, bx, by, h, U, age, r, snow) {
  const tw = U * .022 * (age + 1), lean = (r(3) - .5) * .06 * U, topX = bx + lean, topY = by - h;
  const [d0, d1, d2] = L.leaf;
  if (age < 2) { // young pines are cones of whorled branches
    trunk(g, L, bx, by, topX, topY + h * .1, tw, tw * .4);
    const tiers = age ? 4 : 3, w = h * .3;
    for (let t = 0; t < tiers; t++) { const yb = by - h * (.18 + t * .2), yt = yb - h * .34, ww = w * (1 - t * .2);
      g.fillStyle = 'rgba(12,26,14,.55)'; g.beginPath(); g.moveTo(topX + ww * .1, yt - 1); g.lineTo(bx + ww + 1.2, yb + 1.2); g.lineTo(bx - ww - 1, yb + 1.2); g.closePath(); g.fill();
      g.fillStyle = d0; g.beginPath(); g.moveTo(topX, yt); g.lineTo(bx + ww, yb); g.lineTo(bx - ww, yb); g.closePath(); g.fill();
      g.fillStyle = d1; g.beginPath(); g.moveTo(topX, yt); g.lineTo(bx - ww * .15, yb - h * .03); g.lineTo(bx - ww, yb); g.closePath(); g.fill();
      if (snow) { g.fillStyle = 'rgba(244,248,250,.9)'; g.beginPath(); g.moveTo(topX, yt); g.lineTo(bx - ww * .5, yb - h * .14); g.lineTo(bx + ww * .3, yb - h * .2); g.closePath(); g.fill(); } }
    return;
  }
  // grown Scots pine: a tall bare trunk, orange near the top, and flat clumps of needles up high
  trunk(g, L, bx, by, topX, topY + h * .12, tw, tw * .5);
  g.strokeStyle = L.top; g.lineWidth = tw * .9; g.beginPath(); g.moveTo(bx + lean * .5, by - h * .55); g.lineTo(topX, topY + h * .14); g.stroke();
  const n = age === 3 ? 6 : 5, P = [];
  for (let k = 0; k < n; k++) { const t = k / (n - 1), y = by - h * (.5 + t * .45), side = k % 2 ? 1 : -1, w = h * (.13 + (1 - t) * .1) * (age === 3 ? 1.25 : 1); P.push([bx + lean * t + side * w * (.4 + r(k + 40) * .5) * (k === n - 1 ? 0 : 1), y, w]); }
  g.strokeStyle = L.barkD; g.lineWidth = tw * .45; for (const [x, y] of P) { g.beginPath(); g.moveTo(bx + lean * .7, y + h * .04); g.lineTo(x, y); g.stroke(); }
  for (const [x, y, w] of P) { g.fillStyle = 'rgba(10,22,12,.6)'; g.beginPath(); g.ellipse(x + w * .06, y + w * .12, w * 1.04, w * .5, 0, 0, 7); g.fill(); }
  for (const [x, y, w] of P) { g.fillStyle = d0; g.beginPath(); g.ellipse(x, y, w, w * .45, 0, 0, 7); g.fill(); g.fillStyle = d1; g.beginPath(); g.ellipse(x - w * .15, y - w * .12, w * .75, w * .28, 0, 0, 7); g.fill(); g.fillStyle = d2; g.beginPath(); g.ellipse(x - w * .35, y - w * .2, w * .3, w * .12, 0, 0, 7); g.fill();
    if (snow) { g.fillStyle = 'rgba(244,248,250,.92)'; g.beginPath(); g.ellipse(x - w * .1, y - w * .22, w * .8, w * .2, 0, 0, 7); g.fill(); } }
}
function drawCone(g, L, bx, by, h, U, age, snow) { // spruce: a dark, narrow cone of drooping tiers at every age
  const tw = U * .02 * (age + 1), tiers = 3 + age * 2, w = h * .2, [d0, d1, d2] = L.leaf;
  trunk(g, L, bx, by, bx, by - h * .3, tw, tw * .7);
  for (let t = 0; t < tiers; t++) { const f = t / tiers, yb = by - h * (.1 + f * .78), yt = yb - h * (.26 - f * .08), ww = w * (1 - f * .82) + U * .01;
    g.fillStyle = 'rgba(8,20,14,.6)'; g.beginPath(); g.moveTo(bx + ww * .1, yt - 1); g.lineTo(bx + ww + 1.2, yb + 1.4); g.lineTo(bx - ww - 1, yb + 1.4); g.closePath(); g.fill();
    g.fillStyle = d0; g.beginPath(); g.moveTo(bx, yt); g.quadraticCurveTo(bx + ww * .5, yb - h * .05, bx + ww, yb + h * .015); g.lineTo(bx - ww, yb + h * .015); g.quadraticCurveTo(bx - ww * .5, yb - h * .05, bx, yt); g.fill();
    g.fillStyle = d1; g.beginPath(); g.moveTo(bx, yt); g.lineTo(bx - ww * .1, yb); g.lineTo(bx - ww, yb + h * .015); g.closePath(); g.fill();
    if (t === tiers - 1) { g.fillStyle = d2; g.fillRect(bx - .6, yt - h * .05, 1.2, h * .06); }
    if (snow) { g.fillStyle = 'rgba(244,248,250,.92)'; g.beginPath(); g.moveTo(bx, yt + 1); g.lineTo(bx - ww * .75, yb - h * .01); g.lineTo(bx + ww * .5, yb - h * .03); g.closePath(); g.fill(); } }
}
function drawPalm(g, L, cols, bx, by, h, U, age, r) { // a ringed, curving trunk and a crown of arching fronds
  const lean = (r(3) - .5) * h * .35, tx = bx + lean, ty = by - h * .92, tw = U * .028;
  g.strokeStyle = L.bark; g.lineWidth = tw * 2; g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo(bx, by - h * .5, tx, ty); g.stroke();
  g.strokeStyle = L.barkD; g.lineWidth = Math.max(.7, tw * .4); for (let k = 1; k < 8; k++) { const t = k / 8, x = (1 - t) * (1 - t) * bx + 2 * (1 - t) * t * bx + t * t * tx, y = by - h * .92 * t; g.beginPath(); g.moveTo(x - tw, y); g.lineTo(x + tw, y + tw * .3); g.stroke(); }
  const n = age < 2 ? 6 : 9, Lf = h * (age < 2 ? .5 : .42);
  for (let k = 0; k < n; k++) { const a = Math.PI * (k / (n - 1)) * 1.3 - Math.PI * 1.15 + (r(k + 900) - .5) * .2, ex = tx + Math.cos(a) * Lf, ey = ty + Math.sin(a) * Lf * .55 + Lf * .35, mx = tx + Math.cos(a) * Lf * .55, my = ty + Math.sin(a) * Lf * .55 - Lf * .12;
    g.fillStyle = k % 2 ? cols[0] : cols[1]; g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(mx, my - Lf * .1, ex, ey); g.quadraticCurveTo(mx, my + Lf * .06, tx, ty); g.fill();
    g.strokeStyle = cols[2]; g.lineWidth = .8; g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(mx, my - Lf * .03, ex, ey); g.stroke(); }
  g.fillStyle = '#6a4a2a'; g.beginPath(); g.arc(tx, ty + tw, tw * 1.1, 0, 7); g.fill(); // the knot of dates or coconuts
}
function drawShrub(g, L, cols, bx, by, h, U, age, r, bare, season, snow) {
  // hazel and elder: many thin stems from the ground and a low, wide dome
  g.strokeStyle = L.bark; g.lineWidth = Math.max(.8, U * .012);
  for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + (k / 5 - .5) * 1.1; g.beginPath(); g.moveTo(bx + (k - 2.5) * U * .012, by); g.lineTo(bx + Math.cos(a) * h * .9, by + Math.sin(a) * h * .9); g.stroke(); }
  const rx = h * .62, ry = h * .45, cx = bx, cy = by - h * .55;
  if (bare) { g.fillStyle = 'rgba(70,55,45,.16)'; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, 7); g.fill(); if (snow) snowOn(g, cx, cy, rx * .8, ry * .8); return; }
  crown(g, cols, cx, cy, rx, ry, 9, h * .2, r, 500, 0);
  if (L.flower && season === 1 && r(640) < .6) { g.fillStyle = '#ece6c4'; for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(cx + (r(k + 600) - .5) * rx * 1.3, cy + (r(k + 610) - .7) * ry, Math.max(1.2, U * .03), Math.max(.8, U * .018), 0, 0, 7); g.fill(); } } // flat umbels of elderflower
  if (season === 2) { g.fillStyle = L.flower ? '#2a1e2e' : '#8a6a3a'; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(cx + (r(k + 620) - .5) * rx * 1.4, cy + (r(k + 630) - .4) * ry, Math.max(.8, U * .014), 0, 7); g.fill(); } } // elderberries or hazelnuts
  if (snow) snowOn(g, cx, cy, rx, ry);
}
function drawSnag(g, bx, by, h, U, r) { // a standing dead tree: grey, broken off, a few bare limbs
  const L = { bark: '#8c8478', barkD: '#5e574c' }, tw = U * .05, top = by - h * .7;
  trunk(g, L, bx, by, bx + U * .02, top, tw, tw * .55);
  g.fillStyle = '#5e574c'; g.beginPath(); g.moveTo(bx + U * .02 - tw * .55, top); g.lineTo(bx + U * .01, top - U * .06); g.lineTo(bx + U * .03 + tw * .55, top); g.closePath(); g.fill();
  for (let k = 0; k < 3; k++) branch(g, L.barkD, bx + U * .01, by - h * (.35 + k * .1), h * .14, -Math.PI / 2 + (k % 2 ? 1 : -1) * .9, tw * .35, 1, r, k * 9 + 3);
}
// ------------------------------------------------------------- a tile's stand
// The stand is laid out on a jittered 4x4 grid, so trees spread evenly instead of piling up.
function standOf(i, bio, spot) {
  const x = i % R.S, y = (i / R.S) | 0, cover = clamp(bio / CFG.FOREST_K, 0, 1), mix = typeof woodMix === 'function' ? woodMix(R, i) : [['oak', 1]];
  const canopy = mix.filter(([k]) => !TREE_LOOK[k] || !TREE_LOOK[k].shrub), shrubs = mix.filter(([k]) => TREE_LOOK[k] && TREE_LOOK[k].shrub);
  const pick = (list, u) => { let tot = 0; for (const [, f] of list) tot += f; let t = u * tot; for (const [k, f] of list) { t -= f; if (t <= 0) return k; } return list[0][0]; };
  const nTree = spot ? Math.min(3, Math.ceil(cover * 4)) : Math.max(1, Math.round(cover * 7)), nShrub = spot ? 1 : Math.round((cover * (1 - cover) * 10 + cover * 2 + (bio < 10 ? 2 : 0)) * (R.woodK ? clamp(R.rainY[i] / 500 - .1, 0, 1) : 1)); // little undergrowth where it is dry
  const cells = []; for (let k = 0; k < 16; k++) cells.push([hash2(x, y, k + 700), k]); cells.sort((a, b) => a[0] - b[0]);
  const out = [], room = spot ? .5 : 1;
  for (let n = 0; n < Math.min(16, nTree + nShrub); n++) {
    const c = cells[n][1], u = ((c & 3) + .15 + hash2(x, y, n * 5 + 710) * .7) / 4 * room * .9 + .05, v = (((c >> 2) & 3) + .15 + hash2(y, x, n * 5 + 711) * .7) / 4 * room * .9 + .05, hh = hash2(x + n, y, 720);
    let sp, age;
    if (n < nTree) {
      sp = canopy.length ? pick(canopy, hash2(x, y, n + 730)) : pick(shrubs, hash2(x, y, n + 730));
      const a = hh * .6 + cover * .62; age = bio < 8 ? (hh < .5 ? 0 : 1) : a < .38 ? 0 : a < .62 ? 1 : a < 1.03 ? 2 : 3;
      if (cover > .75 && hash2(x, y, n + 740) < .05) sp = 'dead', age = 2;
    } else { sp = shrubs.length && hash2(x, y, n + 750) < .75 ? pick(shrubs, hash2(x, y, n + 760)) : (canopy.length ? pick(canopy, hash2(x, y, n + 760)) : 'hazel'); age = TREE_LOOK[sp] && TREE_LOOK[sp].shrub ? (hh < .4 ? 1 : 2) : 0; }
    out.push([u, v, sp, age, (hash2(x, y, n + 770) * 4) | 0, .9 + hash2(y, x, n + 780) * .2]);
  }
  return out.sort((a, b) => (a[0] + a[1]) - (b[0] + b[1]));
}
// Trees baked from 3D models (baked.js) are the default; the drawn ones remain for palms, stone pines, dead snags
// and as a fallback. ?trees=drawn or the T key switches to the drawn ones.
const BAKED = { on: !/trees=drawn/.test(location.search), img: {} };
if (typeof BAKED_TREES !== 'undefined') { let left = Object.keys(BAKED_TREES).length; for (const k in BAKED_TREES) { const im = BAKED.img[k] = new Image(); im.onload = im.onerror = () => { if (--left === 0) ui.staticV = (ui.staticV || 0) + 1; }; im.src = BAKED_TREES[k].u; } } // decode them all at start, redraw once ready
function bakedTree(sp, age, v, season, snow) {
  if (!BAKED.on || typeof BAKED_TREES === 'undefined') return null;
  const T = BAKED_TREES, base = sp + age + '_' + (v & 1) + '_';
  const k = [snow ? 'snow' : null, season === 3 ? 'winter' : season === 2 ? 'autumn' : null, 'summer'].filter(Boolean).map(s => base + s).find(x => T[x]), d = k && T[k]; if (!d) return null;
  let im = BAKED.img[k]; if (!im) { im = BAKED.img[k] = new Image(); im.onload = () => { ui.staticV = (ui.staticV || 0) + 1; }; im.src = d.u; }
  return im.complete && im.naturalWidth ? [im, d, k.endsWith('_snow') || k.endsWith('_winter')] : null;
}
addEventListener('keydown', e => { if ((e.key === 't' || e.key === 'T') && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement && document.activeElement.tagName)) { BAKED.on = !BAKED.on; ui.staticV = (ui.staticV || 0) + 1; toast(BAKED.on ? 'Trees baked from 3D models (test). Press T to switch back.' : 'Hand-drawn trees. Press T for the 3D-baked test.'); } });
// Each baked tree gets sunlight on the crown and its own shadow, made once per picture (from ChatGPT's living-terrain branch)
let forestLight = new WeakMap(), forestContact = null;
const TREE_SUN = { reach: .5, opacity: .34 }; // the sun stands where the slopes are lit from in ground.js
function canopyLayers(im, cold) {
  let L = forestLight.get(im); if (L) return L; const w = im.naturalWidth, h = im.naturalHeight;
  const layer = () => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d'); c.drawImage(im, 0, 0); c.globalCompositeOperation = 'source-atop'; return c; };
  const shade = layer(); shade.fillStyle = '#0c2527'; shade.fillRect(0, 0, w, h);
  const sun = layer(), li = sun.createLinearGradient(w * .23, 0, w * .7, h * .85);
  li.addColorStop(0, cold ? '#eefaff80' : '#ffec8590'); li.addColorStop(.28, cold ? '#bed6fe20' : '#d7dc641f'); li.addColorStop(.55, '#163c400f'); li.addColorStop(1, '#062a37ac'); sun.fillStyle = li; sun.fillRect(0, 0, w, h);
  for (let k = 0; k < (cold ? 0 : w * .6); k++) { const x = hash2(k, w, 3) * w, y = hash2(k, h, 4) * h * .64; sun.fillStyle = y < h * .3 ? '#fff5a65c' : '#f3ed9b33'; // leaves catching the light
    for (let j = 0; j < 4; j++) { sun.beginPath(); sun.ellipse(x + hash2(k, j, 7) * w * .065, y + hash2(k, j, 8) * h * .035, w * .014, h * .005, -.55, 0, 7); sun.fill(); } }
  L = { crown: sun.canvas, shade: shade.canvas }; forestLight.set(im, L); return L;
}
function contactShade() { // the dark spot where a trunk meets the ground
  if (forestContact) return forestContact; const cv = document.createElement('canvas'); cv.width = 96; cv.height = 48; const c = cv.getContext('2d'); c.scale(1, .5);
  const s = c.createRadialGradient(48, 48, 0, 48, 48, 48); s.addColorStop(0, '#0a1d1acc'); s.addColorStop(1, '#11251f00'); c.fillStyle = s; c.fillRect(0, 0, 96, 96); return forestContact = cv;
}
// one tree stamped at (px, py): baked from 3D when there is one, else drawn. Also used for trees that are resource spots.
function stampTree(g, sp, age, vr, px, py, z, sc) {
  const season = R.T < 0 && R.climate && R.climate.baseT < 4 ? 3 : seasonOf(R) /* in cold lands no leaves come out while it freezes */, snow = R.T < 0 ? 1 : 0, bk = bakedTree(sp, age, vr, season, snow), L = TREE_LOOK[sp] || TREE_LOOK.oak;
  if (bk) { const [im, d] = bk, hh = (L.shrub ? .42 + age * .07 : AGE_H[age] * L.h) * (L.shrub ? 1.1 : TREE_SCALE), f = hh * z * sc / d.ph, sw = L.shrub ? .26 : .12 + age * .05;
    const { crown, shade } = canopyLayers(im, bk[2]), breadth = vr & 2 ? .89 : 1.05, height = L.shrub ? 1 : [1.32, 1.14, 1, 1][age], w = im.naturalWidth * f * breadth, h = im.naturalHeight * f * height, left = -d.bx * f * breadth, top = -d.by * f * height, rad = z * sw * sc * 1.65;
    g.save(); g.translate(px, py);
    if (!cam.noShade) { g.drawImage(contactShade(), -rad, -rad * .5, rad * 2, rad);
      if (z >= 20) { g.save(); g.globalAlpha *= TREE_SUN.opacity * (L.shrub ? .64 : 1); g.transform(1, 0, -TREE_SUN.reach, -.16 - .22 * TREE_SUN.reach, 0, 0); g.drawImage(shade, left, top, w, h); g.restore(); } }
    g.transform(1, 0, ((vr & 3) - 1.5) * .045, 1, 0, 0); g.drawImage(crown, left, top, w, h); g.restore(); return; }
  const U = z >= 60 ? 150 : z >= 30 ? 72 : 44, cv = treeSprite2(sp, age, vr, season, snow, U), dp = Math.min(2, devicePixelRatio || 1), f = z / U * sc * (L.shrub ? 1.1 : TREE_SCALE);
  g.drawImage(cv, px - U * .65 * f, py - U * 2.05 * f, cv.width / dp * f, cv.height / dp * f);
}
function drawForest(g, i, x, y, cx, cy, z, bio, spot, clear) {
  let st = standOf(i, bio, spot).filter(([u, v]) => !wetSpot(x + u, y + v, 0) && !(R.tall && cliffAt(R, i) > .1 && wallSpot(x + u, y + v))); // no trunk stands in the river
  if (clear) st = st.filter(([u, v]) => clear.every(([cu, cv, r]) => Math.hypot(u - cu, v - cv) > r * (u + v > cu + cv ? 2 : 1) * (.8 + .4 * hash2(Math.round(u * 50), Math.round(v * 50), 990)))) // a camp clearing: the trees step back from the hearth (further in front, so the camp can be seen)
    .map(t => clear.some(([cu, cv, r]) => Math.hypot(t[0] - cu, t[1] - cv) < r * (t[0] + t[1] > cu + cv ? 3 : 1.6)) && t[3] > 1 ? [t[0], t[1], t[2], 1, t[4], t[5]] : t); // and only young growth at its edge
  if (z < 16) st = st.filter((t, n) => n % 2 === 0 || t[3] >= 2); // far away: fewer, so it stays light and readable
  for (const [u, v, sp, age, vr, sc] of st) { const [px, py] = footAt(x + u, y + v), k = sc * (z < 16 ? 1.15 : 1), L = TREE_LOOK[sp] || TREE_LOOK.oak, hh = (L.shrub ? .8 : AGE_H[age] * L.h * TREE_SCALE * 1.35) * z * k; stand(g, x + u + y + v, g => stampTree(g, sp, age, vr, px, py, z, k), px, py, hh * .55 + z * .1, hh); }
}
// what lies on the ground where no forest grows: thorn scrub and pebbles in the desert, cushions of moss and lichen on the tundra
function landDecor(g, i, x, y, cx, cy, z, wet) {
  const cl = R.climate || {}; if (z < 12 || !R.lush || R.arid[i] < .35 && R.chill[i] < .35) return; const cold = R.chill[i] > R.arid[i], snow = R.T < 0;
  for (let k = 0; k < (cold ? 6 : 4); k++) { if (hash2(x, y, k + 950) > (cold ? .6 : .34)) continue; const u = hash2(x, k, 951), v = hash2(y, k, 952); if (wet(u, v)) continue; const [px, py] = tp(cx, cy, z, u, v), r = z * (.03 + .05 * hash2(x + k, y, 953)), c = hash2(y + k, x, 954);
    if (cold) { g.fillStyle = 'rgba(40,40,24,.25)'; g.beginPath(); g.ellipse(px + r * .2, py + r * .25, r * 1.5, r * .75, 0, 0, 7); g.fill(); g.fillStyle = snow ? '#dfe5e6' : c < .3 ? '#a4552f' : c < .65 ? '#7d8246' : '#c3bf9c'; g.beginPath(); g.ellipse(px, py, r * 1.4, r * .65, 0, 0, 7); g.fill(); }
    else if (c < .55) { g.fillStyle = 'rgba(70,48,20,.22)'; g.beginPath(); g.ellipse(px + r * .5, py + r * .15, r * 1.3, r * .5, 0, 0, 7); g.fill(); g.strokeStyle = c < .25 ? '#8a7a48' : '#77803f'; g.lineWidth = Math.max(1, z * .012); g.beginPath(); for (let q = 0; q < 7; q++) { const a = -Math.PI * (.12 + .76 * q / 6), l = r * (1.3 + .7 * hash2(q, x + k, 955)); g.moveTo(px, py); g.quadraticCurveTo(px + Math.cos(a) * l * .7, py + Math.sin(a) * l * .4, px + Math.cos(a) * l, py + Math.sin(a) * l); } g.stroke(); }
    else { g.fillStyle = '#8f7650'; g.beginPath(); g.ellipse(px, py + r * .15, r * .8, r * .45, 0, 0, 7); g.fill(); g.fillStyle = '#c9ae80'; g.beginPath(); g.ellipse(px - r * .1, py, r * .65, r * .32, 0, 0, 7); g.fill(); } }
}
// the forest floor, drawn with the ground: leaf litter, moss, ferns and fallen trunks under the canopy
function forestFloor(g, i, x, y, cx, cy, z) {
  const bio = R.bioC[i], cover = clamp(bio / CFG.FOREST_K, 0, 1); if (cover < .25 || R.field[i]) return;
  const season = seasonOf(R), snow = R.T < 0, n = Math.round(cover * (z >= 30 ? 10 : 5));
  for (let k = 0; k < n; k++) { const [px, py] = tp(cx, cy, z, hash2(x, y, k + 800), hash2(y, x, k + 801)), r = z * (.04 + hash2(x, k, 802) * .05);
    g.fillStyle = snow ? 'rgba(255,255,255,.25)' : k % 3 === 0 ? 'rgba(60,90,40,.35)' : season === 2 ? 'rgba(170,100,40,.3)' : 'rgba(95,70,40,.25)'; g.beginPath(); g.ellipse(px, py, r * 1.6, r * .7, 0, 0, 7); g.fill(); }
  if (z >= 22 && !snow) { const nf = Math.round(cover * (z >= 40 ? 6 : 3)), fc = season === 3 ? '#8a6a3e' : season === 2 ? '#b0843a' : '#4f8a3a';
    g.strokeStyle = fc; g.lineWidth = Math.max(1, z / 70);
    for (let k = 0; k < nf; k++) { const [px, py] = tp(cx, cy, z, hash2(x, y, k + 820), hash2(y, x, k + 821)), s = z * (.07 + hash2(k, x, 822) * .05); g.beginPath(); for (let f = 0; f < 5; f++) { const a = -Math.PI / 2 + (f - 2) * .5; g.moveTo(px, py); g.quadraticCurveTo(px + Math.cos(a) * s * .6, py + Math.sin(a) * s * .9, px + Math.cos(a) * s * 1.2, py + Math.sin(a) * s * .5 + s * .2); } g.stroke(); } }
  if (z >= 14 && (R.litC[i] > 2 || cover > .8) && hash2(x, y, 840) < .35) { // a fallen trunk, slowly turning back into soil
    const [px, py] = tp(cx, cy, z, .3 + hash2(x, y, 841) * .4, .3 + hash2(y, x, 842) * .4), a = hash2(x, y, 843) * Math.PI, L = z * .35, dx = Math.cos(a) * L, dy = Math.sin(a) * L * .5;
    g.strokeStyle = '#3e2c1c'; g.lineWidth = z * .07; g.beginPath(); g.moveTo(px - dx, py - dy); g.lineTo(px + dx, py + dy); g.stroke(); g.strokeStyle = '#6e5236'; g.lineWidth = z * .045; g.stroke();
    g.fillStyle = 'rgba(80,120,50,.7)'; g.beginPath(); g.ellipse(px + dx * .2, py + dy * .2 - z * .02, z * .06, z * .025, a * .5, 0, 7); g.fill(); g.fillStyle = '#c9a77a'; g.beginPath(); g.ellipse(px + dx, py + dy, z * .03, z * .022, 0, 0, 7); g.fill(); }
}
