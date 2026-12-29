// ---------------------------------------------------------------- rain on the map, a smoking fire, and wood that looks wet
const RAINV = { a: 0, t: 0 }; // how much of the rain shows now: it fades in and out, also when time runs fast
function drawRain(g, W, H, t) {
  const mm = R.band && !R.band.gone ? rainHere(R) : 0, want = mm >= 1 ? clamp(.45 + mm / 14, .5, 1) : 0, dt = Math.min(.2, Math.max(0, t - RAINV.t)); RAINV.t = t; RAINV.a += (want - RAINV.a) * Math.min(1, dt * 1.6); if (RAINV.a < .02) return;
  const a = RAINV.a, snow = R.T < 0, v = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : ui.speed ? 1 : .12, n = Math.round(Math.min(420, W * H / 3200) * a); RAINV.x = (RAINV.x || 0) + dt * v; const c = RAINV.x;
  g.save(); g.fillStyle = snow ? `rgba(210,222,236,${.1 * a})` : `rgba(26,38,54,${.2 * a})`; g.fillRect(0, 0, W, H); g.lineCap = 'round';
  if (snow) { g.fillStyle = `rgba(255,255,255,${.75 * a})`; g.beginPath(); for (let k = 0; k < n * .6; k++) { const f = (c * (.1 + .1 * hash2(k, 2, 31)) + hash2(k, 3, 31)) % 1, x = hash2(k, 1, 31) * W + Math.sin(c * 1.3 + k) * 14, y = f * (H + 20) - 10, r = 1 + 1.6 * hash2(k, 4, 31); g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); } g.fill(); }
  else { g.strokeStyle = `rgba(190,214,234,${.42 * a})`; g.lineWidth = 1.2; g.beginPath(); for (let k = 0; k < n; k++) { const L = 12 + 14 * hash2(k, 2, 31), f = (c * (1.3 + .7 * hash2(k, 5, 31)) + hash2(k, 3, 31)) % 1, y = f * (H + 60) - 30, x = hash2(k, 1, 31) * (W + H * .3) - H * .3 + y * .28; g.moveTo(x, y); g.lineTo(x + L * .28, y + L); } g.stroke();
    g.strokeStyle = `rgba(200,222,238,${.3 * a})`; g.beginPath(); for (let k = 0; k < n * .25; k++) { const f = (c * 2.2 + hash2(k, 6, 31)) % 1, q = Math.floor(c * 2.2 + hash2(k, 6, 31)), x = hash2(k, q, 32) * W, y = hash2(k, q, 33) * H, r = 1 + f * 4; if (WALL.k) { const M = RAINV.on || (RAINV.on = []); let o = M[k]; if (!o || o.q !== q) { const p = groundPick(x, y, .2); o = M[k] = { q, no: !p || wallSpot(p[0], p[1]) }; } if (o.no) continue; } /* no rings on a rock wall */ g.moveTo(x + r, y); g.ellipse(x, y, r, r * .45, 0, 0, 7); } g.stroke(); }
  g.restore(); }
function drawFireSmoke(g, x, y, z, t, s) { // s: 0 a clear flame, 1 nothing but wet wood
  if (s < .08) return; g.save(); const n = 9; for (let k = 0; k < n; k++) { const f = (t * .16 + k / n) % 1, px = x + z * (.04 * Math.sin(f * 6 + k) + f * .34), py = y - z * (.12 + f * 1.15), r = z * (.06 + .2 * f); const q = g.createRadialGradient(px, py, 0, px, py, r); q.addColorStop(0, `rgba(214,216,214,${Math.sin(f * Math.PI) * .6 * Math.min(1, s * 1.5)})`); q.addColorStop(1, 'rgba(214,216,214,0)'); g.fillStyle = q; g.beginPath(); g.arc(px, py, r, 0, 7); g.fill(); } g.restore(); }
// the same baked heap, darkened as by water, laid over the dry one
const WETIM = {};
function stampWet(g, name, px, py, z, sc, a) { const im = RESIM.img[name]; if (a < .05 || !im || !im.naturalWidth) return; let c = WETIM[name];
  if (!c) { c = WETIM[name] = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const q = c.getContext('2d'); q.drawImage(im, 0, 0); q.globalCompositeOperation = 'source-atop'; q.fillStyle = 'rgba(22,34,54,.62)'; q.fillRect(0, 0, c.width, c.height); }
  const d = BAKED_RES[name], f = z / RES_PPZ * sc; g.save(); g.globalAlpha *= a; g.drawImage(c, px - d.bx * f, py - d.by * f, c.width * f, c.height * f); g.restore(); }
function drawDrop(g, x, y, r) { g.fillStyle = '#7fc0e8'; g.strokeStyle = 'rgba(12,18,14,.8)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y - r * 1.5); g.bezierCurveTo(x + r * 1.5, y, x + r, y + r, x, y + r); g.bezierCurveTo(x - r, y + r, x - r * 1.5, y, x, y - r * 1.5); g.stroke(); g.fill(); }
const wetShare = (b, k) => FUELWOOD[k] && b.items[k] > 0 ? wetN(b, k) / b.items[k] : 0;
function woodWord(b, k, n) { const w = Math.round(wetShare(b, k) * n), room = woodRoom(R, b); // what lies there, in the people's words
  return `${w < 1 ? 'dry' : w >= n ? 'all wet' : `${w} of them wet`}, ${room >= 1e8 || woodOpen(R, b) < 1 ? 'under a roof' : room > 0 ? 'partly in the open' : 'in the open: rain soaks it'}`; }
