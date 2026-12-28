// ---------------------------------------------------------------- inside the cave: a small cut-open view, opened by tapping the rock
// Everybody's bed with their name (families side by side), the stores as they lie there, and outside the opening the fire with
// those who are at camp. It is a picture of the real state: nothing here is a new rule. Tap a bed or a person to open their card.
function openCave() { const w = $('wCave'); if (!w.classList.contains('on')) { w.style.left = '10px'; w.style.top = '58px'; } $('srcTip').style.display = 'none'; ui._cvT = 0; openWin('wCave', true); drawCaveIn(); }
const caveHome = (b, p) => { const [x, y] = firePos(); return !!p.v && Math.hypot(p.v.x - x, p.v.y - y) < 1.3; };
// who has a bed here: those without a place in a shelter, small children sleep beside their mother
function caveBeds(b) { const inn = typeof shPlacesAt === 'function' ? shPlacesAt(R, b, b.camp) : 0, L = [], put = p => { if (p && !L.includes(p) && b.people.includes(p)) { L.push(p); if (p.partner != null) put(personById(b, p.partner)); for (const c of b.people) if (c.mother === p.id && c.age < 16) put(c); } };
  for (const p of b.people.slice().sort((x, y) => y.age - x.age)) put(p); return L.slice(0, Math.max(0, b.people.length - inn)); }
function caveRock(W, H, N) { // the still part of the picture, drawn once per size
  const k = W + 'x' + H; if (ui._cvBg && ui._cvBg.k === k) return ui._cvBg.c; const dpr = Math.min(2, devicePixelRatio || 1), c = document.createElement('canvas'); c.width = W * dpr; c.height = H * dpr; const g = c.getContext('2d'); g.scale(dpr, dpr);
  const h = (a, s) => hash2(a, s, 5), cx = W / 2, cy = H * .43, blob = (rx, ry, n, j, seed, dy = 0) => { g.beginPath(); for (let i = 0; i <= n; i++) { const a = i % n / n * 6.2832, r = 1 + (h(i % n, seed) - .5) * j; g.lineTo(cx + Math.cos(a) * rx * r, cy + dy + Math.sin(a) * ry * r); } g.closePath(); };
  let q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#141d18'); q.addColorStop(.7, '#1d271c'); q.addColorStop(1, '#3a3524'); g.fillStyle = q; g.fillRect(0, 0, W, H);
  g.fillStyle = '#4c4230'; g.beginPath(); g.ellipse(cx, H * .93, W * .47, H * .1, 0, 0, 7); g.fill();
  blob(W * .485, H * .415, 46, .07, 1); g.fillStyle = '#8f887a'; g.fill(); g.save(); g.clip(); for (let i = 0; i < 260; i++) { const x = h(i, 2) * W, y = h(i, 3) * H, r = W * (.02 + h(i, 4) * .045); g.fillStyle = ['#9b9486', '#857e71', '#a8a192', '#7a7468'][i % 4]; g.beginPath(); for (let n = 0; n < 5; n++) { const a = n * 1.257 + h(i, 6) * 3; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * .7); } g.fill(); } g.restore();
  blob(W * .445, H * .362, 40, .05, 9, H * .008); g.fillStyle = '#2c2118'; g.fill(); g.save(); g.clip(); q = g.createLinearGradient(0, H * .08, 0, H * .4); q.addColorStop(0, '#15100c'); q.addColorStop(1, '#33271c'); g.fillStyle = q; g.fillRect(0, 0, W, H);
  g.fillStyle = '#4e3d2b'; g.beginPath(); g.ellipse(cx, H * .57, W * .5, H * (N ? .37 : .34), 0, 0, 7); g.fill(); g.fillStyle = '#5b4833'; g.beginPath(); g.ellipse(cx, H * .62, W * .42, H * .29, 0, 0, 7); g.fill();
  for (let i = 0; i < 150; i++) { const a = h(i, 11) * 6.28, d = Math.sqrt(h(i, 12)); g.fillStyle = i % 2 ? 'rgba(20,14,8,.18)' : 'rgba(190,160,120,.1)'; g.beginPath(); g.ellipse(cx + Math.cos(a) * d * W * .43, H * .58 + Math.sin(a) * d * H * .28, 2 + h(i, 13) * 4, 1.6, 0, 0, 7); g.fill(); } g.restore();
  // the way out
  const o = W * .13, y0 = H * .765; g.fillStyle = '#5b4833'; g.beginPath(); g.moveTo(cx - o * .85, y0); g.lineTo(cx + o * .85, y0); g.lineTo(cx + o * 1.05, H * .9); g.lineTo(cx - o * 1.05, H * .9); g.fill();
  ui._cvBg = { k, c }; return c; }
function drawCaveIn() {
  const b = R && R.band, el = $('cvC'); if (!inCave(b)) { $('wCave').classList.remove('on'); syncMenu(); return; }
  const W = Math.round(Math.min(740, $('pCave').clientWidth - 22)); if (W < 200) return; const N = W < 560, L = caveBeds(b), rows = Math.max(1, Math.ceil(L.length / (N ? L.length > 16 ? 5 : 4 : 7))), per = Math.ceil(L.length / rows), H = Math.round(Math.max(W * (N ? 1.12 : .66), rows * (N ? 45 : 52) / .33)), // a big band needs a deeper cave
     g = shCv(el, W, H), cx = W / 2, t = performance.now() / 1000, hits = ui.caveHits = [], fs = N ? 11 : 13;
  g.drawImage(caveRock(W, H, N), 0, 0, W, H); g.save();
  const lit = b.fire.lit, glow = lit ? .9 + .1 * Math.sin(t * 6) : 0; if (lit) { const q = g.createRadialGradient(cx, H * .8, 4, cx, H * .74, W * .45); q.addColorStop(0, `rgba(255,170,80,${.5 * glow})`); q.addColorStop(.5, `rgba(255,140,60,${.17 * glow})`); q.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = q; g.fillRect(0, 0, W, H); }
  else { g.fillStyle = 'rgba(10,14,24,.28)'; g.fillRect(0, 0, W, H); }
  const label = (a, x, y, n, dim) => { g.font = `600 ${fs}px Rubik, sans-serif`; const w1 = g.measureText(a).width, w = w1 + (n ? g.measureText(n).width + 6 : 0) + 12, x0 = clamp(x - w / 2, 2, W - w - 2); g.globalAlpha = dim ? .62 : 1; g.fillStyle = 'rgba(12,18,14,.82)'; g.beginPath(); g.roundRect(x0, y - fs * .85, w, fs * 1.7, 6); g.fill(); g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = '#f3e6c4'; g.fillText(a, x0 + 6, y + 1); if (n) { g.fillStyle = '#d9b46a'; g.fillText(n, x0 + 12 + w1, y + 1); } g.globalAlpha = 1; };
  // hands of red earth on the wall
  if ((b.places || []).some(P => P.i === b.camp && P.paint)) for (let k = 0; k < 7; k++) { const x = cx + (k - 3) * W * .055, y = H * (.135 + .03 * hash2(k, 3, 8)), s = W * .009; g.fillStyle = 'rgba(176,64,40,.75)'; g.beginPath(); g.ellipse(x, y, s, s * 1.2, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(176,64,40,.75)'; g.lineWidth = s * .5; g.lineCap = 'round'; g.beginPath(); for (let f = -2; f <= 2; f++) { g.moveTo(x + f * s * .4, y - s * .7); g.lineTo(x + f * s * .75, y - s * (2.2 - Math.abs(f) * .25)); } g.stroke(); }
  // the beds, in rows from the back wall
  const rh = Math.min(H * .33 / rows, H * .17), hides = Math.floor((b.items.hide || 0) / 1.5) * 2;
  L.forEach((p, k) => { const r = Math.floor(k / per), n = Math.min(per, L.length - r * per), i = k % per, y = H * (N ? .22 : .25) + r * rh + Math.pow((i - (n - 1) / 2) / per, 2) * H * (rows > 2 ? .03 : .12) * (r ? 0 : 1), half = W * .41 * Math.sqrt(Math.max(.2, 1 - Math.pow((y - H * .44) / (H * .37), 2))) * .84, x = cx + (n > 1 ? (i / (n - 1) * 2 - 1) * Math.min(half, n * W * (N ? .115 : .068)) : 0);
    const w = Math.min(W * (N ? .092 : .054), rh * .8) * (p.age < 12 ? .8 : 1), hh = w * .42, hide = k < hides, sd = p.id; g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(x, y + hh * .22, w, hh, 0, 0, 7); g.fill();
    g.fillStyle = hide ? '#7d5232' : '#a8934f'; g.beginPath(); for (let q = 0; q <= 22; q++) { const a = q / 22 * 6.283, s = 1 + (hash2(q % 22, sd, 30) - .5) * .16; g.lineTo(x + Math.cos(a) * w * s, y + Math.sin(a) * hh * s); } g.fill();
    g.strokeStyle = hide ? '#a77b52' : '#d0ba78'; g.lineWidth = 1; g.beginPath(); for (let q = 0; q < 20; q++) { const a = hash2(q, sd, 50) * 6.28, d = Math.sqrt(hash2(q, sd, 51)) * .82, X = x + Math.cos(a) * d * w, Y = y + Math.sin(a) * d * hh; g.moveTo(X, Y); g.lineTo(X + (hash2(q, sd, 52) - .5) * w * .3, Y + (hash2(q, sd, 53) - .5) * hh * .3); } g.stroke();
    g.fillStyle = hide ? '#b58a5e' : '#8f7d42'; g.beginPath(); g.ellipse(x - w * .66, y - hh * .25, w * .23, hh * .34, 0, 0, 7); g.fill();
    label(nameOf(R, p), x, y + hh + fs * .75, '', !caveHome(b, p)); hits.push([x, y + 4, Math.max(20, w), p]); });
  // the stores: the biggest first, the rest in words under the picture
  const S = caveList(b).sort((x, y) => y.n - x.n), max = 6, show = S.slice(0, max), y1 = N ? .6 : .65, cols = N ? 3 : show.length;
  show.forEach((h, k) => { const r = Math.floor(k / cols), n = Math.min(cols, show.length - r * cols), i = k % cols, u = n > 1 ? i / (n - 1) * 2 - 1 : 0, y = H * (y1 + (N ? r * .115 : i % 2 * .05)), x = cx + u * W * (N ? r ? .25 : .33 : n > 4 ? .3 : .25), z = W * (N ? .25 : n > 5 ? .19 : .23); if (RESIM.ready) drawHeapBaked(g, h.k, h.n, x, y, z * (h.k === 'grass' ? .8 : 1), 7);
    label(h.k === 'food' ? 'Food' : itemName(h.k), x, y + fs * 1.5, String(h.n)); });
  // outside: the fire, and those who are at camp, sitting or standing around it
  const fy = H * .93, hz = W * (N ? .4 : .27); if (lit) { const q = g.createRadialGradient(cx, fy, 3, cx, fy, W * .24); q.addColorStop(0, `rgba(255,170,80,${.45 * glow})`); q.addColorStop(1, 'rgba(255,170,80,0)'); g.fillStyle = q; g.fillRect(0, H * .72, W, H * .28); }
  firePlace(g, cx, fy, hz * .8, t, { base: campRing(b) ? 'ring' : 'open', lit, life: campLife(b) }); if (lit) { g.save(); g.beginPath(); g.rect(cx - hz * .3, fy - hz * .5, hz * .6, hz * .55); g.clip(); flame(g, cx, fy, hz * .36, t); g.restore(); }
  const at = b.people.filter(p => caveHome(b, p)), cap = N ? 6 : 10, sp = Math.min(W * (N ? .115 : .082), W * .37 / Math.ceil(Math.min(cap, at.length) / 2 || 1));
  at.slice(0, cap).forEach((p, k) => { const side = k % 2 ? 1 : -1, j = k >> 1, x = cx + side * (hz * .3 + j * sp), y = fy - (j % 2 ? H * .012 : -H * .02), v = p.v, L2 = personLook(b, p, b.people.indexOf(p)), I = walkSheet(p, L2), low = v.low && !(v.sitA < 1), F = I.f[low ? 'sit' : 'stand'], s = (p.age < 12 ? .095 : .135) * hz, q = s * 1.98 / BAKED_WALK.u;
    g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(x, y, s, s * .32, 0, 0, 7); g.fill(); if (I.im) { g.save(); g.translate(x, y); g.scale(-side * q, q); g.drawImage(I.im, F[0], F[1], F[2], F[3], F[4], F[5], F[2], F[3]); g.restore(); } hits.push([x, y - s * 1.2, Math.max(16, s * 1.3), p]); });
  g.restore();
  const n = L.length, rest = S.slice(max).map(h => `${itemName(h.k)}: ${h.n}`), made = Object.keys(b.designs).filter(k => (b.items[k] || 0) >= 1).map(k => `${itemName(k)}: ${Math.floor(b.items[k])}`), out = b.people.length - at.length;
  htmlIf($('cvT'), `<p class="note">${n === 1 ? '1 person sleeps here' : `${n} people sleep here`}. ${out > 0 ? `<span>${out} ${out === 1 ? 'is away from camp' : 'are away from camp'}.</span> ` : ''}<span>Everything inside stays dry.</span></p>${rest.concat(made).length ? `<p class="note"><b>Also inside</b> ${rest.concat(made).map(x => `<span>${esc(x)}</span>`).join(' · ')}</p>` : ''}`);
}
$('cvC').onclick = e => { const r = e.target.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best = null, bd = 1e9; for (const [hx, hy, hr, p] of ui.caveHits || []) { const d = Math.hypot(hx - x, hy - y) / hr; if (d < 1.15 && d < bd) { bd = d; best = p; } } if (best && R.band.people.includes(best)) selectVillager(best); };
setInterval(() => { if ($('wCave').classList.contains('on') && !document.hidden && R) try { drawCaveIn(); } catch (e) { showErr('cave', e); } }, 100);
