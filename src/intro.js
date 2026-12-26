// ------------------------------------------------------------- the opening: the visionary's trip, then the choice at dawn
// Every scene is painted in code on one canvas: layered depth with atmospheric haze, light that glows and flickers,
// particles (embers, smoke, stars, dust), figures that walk and breathe, and a camera that pushes, drifts or dives.
// A generated score follows the epochs. "Skip intro" jumps to the choice; Escape or Space too.
(() => { // own scope: painting helpers must not clash with the game's names
const IN = { k: -1, t0: 0, raf: 0, done: false, W: 0, H: 0, g: null, au: null, prevK: -1, fadeT0: 0 };
const ease = x => x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
const lerp = (a, b, x) => a + (b - a) * x;
function irnd(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function inNoise(x, s) { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f), h = n => { const v = Math.sin(n * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); }; return lerp(h(i), h(i + 1), u); }
function inFbm(x, s) { return inNoise(x, s) * .55 + inNoise(x * 2.1, s + 3) * .28 + inNoise(x * 4.3, s + 7) * .17; }
// ---- painting helpers
function grad(g, W, H, stops, x0 = 0, y0 = 0, x1 = 0, y1 = H) { const l = g.createLinearGradient(x0, y0, x1, y1); for (const [o, c] of stops) l.addColorStop(o, c); g.fillStyle = l; g.fillRect(0, 0, W, H); }
function glow(g, x, y, r, col, a = 1) { const rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, col.replace('A', a)); rg.addColorStop(1, col.replace('A', 0)); g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
function stars(g, W, H, n, seed, t, top = 1) { const r = irnd(seed); for (let k = 0; k < n; k++) { const x = r() * W, y = r() * H * top, s = r() * 1.6 + .3, tw = .55 + .45 * Math.sin(t * (1 + r() * 2) + k); g.fillStyle = `rgba(255,248,230,${tw * (.35 + r() * .65)})`; g.fillRect(x, y, s, s); } }
function ridge(g, W, H, y0, amp, seed, col, freq = 3, top = null) { g.fillStyle = col; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 6) { const v = inFbm(x / W * freq, seed); g.lineTo(x, y0 - v * amp); } g.lineTo(W, H); g.closePath(); g.fill(); if (top) { g.strokeStyle = top; g.lineWidth = 1.5; g.stroke(); } }
function ridgeY(W, x, y0, amp, seed, freq = 3) { return y0 - inFbm(x / W * freq, seed) * amp; }
function forest(g, W, H, y0, amp, seed, col, size, freq = 3, density = 1) { const r = irnd(seed + 99); g.fillStyle = col; for (let x = -size; x < W + size; x += size * .55 / density) { const y = ridgeY(W, x, y0, amp, seed, freq) + size * .2, s = size * (.7 + r() * .6); if (r() < .35) { g.beginPath(); g.moveTo(x, y - s * 1.6); g.lineTo(x + s * .45, y); g.lineTo(x - s * .45, y); g.fill(); } else { g.beginPath(); g.arc(x, y - s * .6, s * .55, 0, 7); g.arc(x + s * .3, y - s * .35, s * .4, 0, 7); g.arc(x - s * .3, y - s * .35, s * .42, 0, 7); g.fill(); } } }
function haze(g, W, H, y, h, col) { const l = g.createLinearGradient(0, y - h, 0, y + h); l.addColorStop(0, col.replace('A', 0)); l.addColorStop(.5, col.replace('A', .55)); l.addColorStop(1, col.replace('A', 0)); g.fillStyle = l; g.fillRect(0, y - h, W, h * 2); }
function vignette(g, W, H, a = .55) { const rg = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .35, W / 2, H / 2, Math.max(W, H) * .75); rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(1, `rgba(0,0,0,${a})`); g.fillStyle = rg; g.fillRect(0, 0, W, H); }
let GRAIN = null;
function grain(g, W, H, t) { if (!GRAIN) { GRAIN = document.createElement('canvas'); GRAIN.width = GRAIN.height = 192; const c = GRAIN.getContext('2d'), im = c.createImageData(192, 192), r = irnd(7); for (let i = 0; i < im.data.length; i += 4) { const v = r() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 22; } c.putImageData(im, 0, 0); } g.save(); g.globalCompositeOperation = 'overlay'; const p = g.createPattern(GRAIN, 'repeat'); g.translate((t * 977) % 192, (t * 613) % 192); g.fillStyle = p; g.fillRect(-192, -192, W + 384, H + 384); g.restore(); }
function fire(g, x, y, s, t, light = true) {
  if (light) { g.save(); g.globalCompositeOperation = 'lighter'; glow(g, x, y - s * .3, s * 7, 'rgba(255,140,50,A)', .28 + .05 * Math.sin(t * 13)); glow(g, x, y - s * .2, s * 2.2, 'rgba(255,190,90,A)', .55); g.restore(); }
  for (let k = 0; k < 3; k++) { const ph = t * (7 + k * 2.3) + k * 2, w = s * (.55 - k * .14), h = s * (1.5 - k * .35) * (1 + .12 * Math.sin(ph)), sw = Math.sin(ph * .7) * s * .18;
    g.fillStyle = ['#d8461c', '#f29a2e', '#ffe3a0'][k]; g.beginPath(); g.moveTo(x - w, y); g.bezierCurveTo(x - w, y - h * .5, x + sw - w * .3, y - h * .7, x + sw, y - h); g.bezierCurveTo(x + sw + w * .3, y - h * .7, x + w, y - h * .5, x + w, y); g.closePath(); g.fill(); }
  g.fillStyle = '#2a1a10'; g.fillRect(x - s * .8, y - s * .08, s * 1.6, s * .16);
  const r = irnd(31); for (let k = 0; k < 26; k++) { const life = (t * (.4 + r() * .5) + r()) % 1, ex = x + (r() - .5) * s + Math.sin(t * 2 + k) * s * .5 * life, ey = y - s * .5 - life * s * 6; g.fillStyle = `rgba(255,${150 + r() * 80 | 0},60,${(1 - life) * .9})`; g.fillRect(ex, ey, 2, 2); }
}
function smoke(g, x, y, t, s, col = '200,200,200', n = 10, a = .18) { for (let k = 0; k < n; k++) { const life = (t * .12 + k / n) % 1, px = x + Math.sin(life * 5 + k) * s * 1.5 * life + life * s * 2, py = y - life * s * 10; g.fillStyle = `rgba(${col},${a * Math.sin(life * Math.PI)})`; g.beginPath(); g.arc(px, py, s * (.5 + life * 2.2), 0, 7); g.fill(); } }
// a person: head, body, limbs; pose 'walk', 'sit', 'lie', 'stand', 'haul', 'work'; ph = phase of the step or breath
function person(g, x, y, h, pose, ph, col, rim) {
  g.save(); g.translate(x, y); const u = h / 10; g.strokeStyle = col; g.fillStyle = col; g.lineCap = 'round';
  if (pose === 'lie') { g.beginPath(); g.ellipse(0, -u * .9, u * 4.4, u * 1.1, 0, 0, 7); g.fill(); g.beginPath(); g.arc(u * 4.6, -u * 1.3, u * 1.05, 0, 7); g.fill(); g.restore(); return; }
  const sit = pose === 'sit', walk = pose === 'walk' || pose === 'haul', sw = walk ? Math.sin(ph) : 0, br = Math.sin(ph * .5) * u * .08;
  const hip = sit ? -u * 1.8 : -u * 5, sh = hip - u * 3.6 + br, lean = pose === 'haul' ? u * 1.2 : pose === 'work' ? u * .8 * (1 + Math.sin(ph)) / 2 : 0;
  g.lineWidth = u * 1.25;
  if (sit) { g.beginPath(); g.moveTo(0, hip); g.lineTo(u * 2.4, hip - u * .3); g.lineTo(u * 2.6, 0); g.moveTo(0, hip); g.lineTo(u * 2, hip + u * .2); g.lineTo(u * 1.6, 0); g.stroke(); }
  else { g.beginPath(); g.moveTo(0, hip); g.lineTo(sw * u * 1.6, hip + u * 2.5); g.lineTo(sw * u * 2.2, 0); g.moveTo(0, hip); g.lineTo(-sw * u * 1.6, hip + u * 2.5); g.lineTo(-sw * u * 2.2, 0); g.stroke(); }
  g.beginPath(); g.moveTo(lean - u * 1.15, sh + u * .2); g.lineTo(lean + u * 1.2, sh + u * .2); g.lineTo(u * .95, hip + u * .6); // torso in a fur wrap with a ragged hem
  for (let k = 0; k <= 4; k++) g.lineTo(u * (.95 - k * .475), hip + u * (k % 2 ? 1.25 : .7)); g.closePath(); g.fill();
  g.lineWidth = u * .95; g.beginPath(); g.moveTo(lean, sh + u * .4);
  if (pose === 'haul') { g.lineTo(lean + u * 2.4, sh + u * 1.6); } else if (pose === 'work') { g.lineTo(lean + u * 2, sh + u * (1 + 2 * Math.sin(ph))); } else if (sit) { g.lineTo(lean + u * 1.6, sh + u * 1.8); g.lineTo(lean + u * .6, sh - u * .2); } else { g.lineTo(lean - sw * u * 1.4, sh + u * 3); }
  g.moveTo(lean, sh + u * .4); g.lineTo(lean + sw * u * 1.4 + (pose === 'haul' ? u * 2 : 0), sh + u * 3); g.stroke();
  g.beginPath(); g.arc(lean + u * .2, sh - u * 1.25, u * 1.15, 0, 7); g.fill(); g.beginPath(); g.ellipse(lean - u * .25, sh - u * 1.7, u * 1.15, u * .8, -.5, 0, 7); g.fill(); // head and a mane of hair
  if (rim) { g.strokeStyle = rim; g.lineWidth = u * .35; g.beginPath(); g.arc(lean + u * .2, sh - u * 1.25, u * 1.15, -1.2, 1.2); g.stroke(); }
  g.restore();
}
function sitter(g, x, y, h, t, col, rim) { // a hunched figure hugging his knees, facing +x, lit along the front by the fire
  const u = h / 10, b = Math.sin(t * 1.3) * u * .1; g.save(); g.translate(x, y); g.fillStyle = col;
  g.beginPath(); g.moveTo(-1.9 * u, 0); g.bezierCurveTo(-2.6 * u, -2.6 * u, -2.3 * u, -5.2 * u + b, -1.0 * u, -6.7 * u + b);
  g.lineTo(.5 * u, -6.5 * u + b); g.quadraticCurveTo(1.7 * u, -5.6 * u, 2.7 * u, -4.3 * u); g.quadraticCurveTo(3.9 * u, -3.7 * u, 3.4 * u, -2.2 * u);
  g.lineTo(3.6 * u, -.25 * u); g.lineTo(4.5 * u, 0); g.closePath(); g.fill();
  for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo((-2.2 + k * .35) * u, -2.6 * u); g.lineTo((-2.05 + k * .35) * u, -1.6 * u); g.lineTo((-1.9 + k * .35) * u, -2.6 * u); g.fill(); } // fur on the back
  const hx = .55 * u, hy = -7.7 * u + b; g.beginPath(); g.arc(hx, hy, 1.2 * u, 0, 7); g.fill(); g.beginPath(); g.ellipse(hx - .5 * u, hy - .3 * u, 1.3 * u, 1.05 * u, -.4, 0, 7); g.fill();
  g.beginPath(); g.ellipse(hx + 1.1 * u, hy + .25 * u, .35 * u, .25 * u, 0, 0, 7); g.fill(); // nose and brow lean toward the flames
  if (rim) { const a = .55 + .25 * Math.sin(t * 11) + .1 * Math.sin(t * 23); g.strokeStyle = rim.replace('A', a); g.lineWidth = u * .32; g.lineCap = 'round';
    g.beginPath(); g.arc(hx, hy, 1.2 * u, -1.1, 1.0); g.stroke(); g.beginPath(); g.moveTo(.5 * u, -6.5 * u + b); g.quadraticCurveTo(1.7 * u, -5.6 * u, 2.7 * u, -4.3 * u); g.quadraticCurveTo(3.9 * u, -3.7 * u, 3.4 * u, -2.2 * u); g.lineTo(3.6 * u, -.25 * u); g.stroke(); }
  g.restore();
}
function sun(g, x, y, r, a = 1) { g.save(); g.globalCompositeOperation = 'lighter'; glow(g, x, y, r * 9, 'rgba(255,190,120,A)', .35 * a); glow(g, x, y, r * 2.5, 'rgba(255,230,180,A)', .7 * a); g.restore(); g.fillStyle = `rgba(255,246,220,${a})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
function birds(g, W, H, t, n, y0, col) { g.strokeStyle = col; g.lineWidth = 1.5; for (let k = 0; k < n; k++) { const x = ((t * 30 + k * 97) % (W + 200)) - 100, y = y0 + Math.sin(k * 3 + t) * 20 + k * 6, f = Math.sin(t * 8 + k) * 4; g.beginPath(); g.moveTo(x - 7, y - f); g.quadraticCurveTo(x - 3, y - 4, x, y); g.quadraticCurveTo(x + 3, y - 4, x + 7, y - f); g.stroke(); } }
function blueprintBg(g, W, H, t) { grad(g, W, H, [[0, '#183a5e'], [1, '#0f2741']]); g.strokeStyle = 'rgba(190,220,255,.08)'; g.lineWidth = 1; const s = Math.max(W, H) / 40; for (let x = 0; x < W; x += s) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } for (let y = 0; y < H; y += s) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); } }
function drawPath(g, pts, prog, closed) { // a line that draws itself, as if by a hand on paper
  const segs = []; let L = 0; for (let i = 1; i < pts.length + (closed ? 1 : 0); i++) { const a = pts[i - 1], b = pts[i % pts.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]); segs.push([a, b, d]); L += d; }
  let left = L * clamp(prog, 0, 1); g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
  for (const [a, b, d] of segs) { if (left <= 0) break; const f = Math.min(1, left / d); g.lineTo(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f); left -= d; } g.stroke();
}
function label(g, txt, x, y, a, size) { g.fillStyle = `rgba(214,234,255,${a})`; g.font = `500 ${size}px Inter, system-ui, sans-serif`; g.fillText(txt, x, y); }
let EARTH = null;
function n2(x, y, s) { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), h = (a, b) => { const q = Math.sin(a * 127.1 + b * 311.7 + s * 74.7) * 43758.5453; return q - Math.floor(q); };
  return lerp(lerp(h(i, j), h(i + 1, j), u), lerp(h(i, j + 1), h(i + 1, j + 1), u), v); }
function f2(x, y, s) { return n2(x, y, s) * .5 + n2(x * 2.03, y * 2.03, s + 1) * .25 + n2(x * 4.1, y * 4.1, s + 2) * .15 + n2(x * 8.3, y * 8.3, s + 3) * .1; }
function earthTex(green) { // an equirectangular map: oceans, coasts, forest and grass, deserts, ice. The grey future turns forest to dust
  const Wt = 512, Ht = 256, d = new Uint8ClampedArray(Wt * Ht * 4);
  for (let j = 0; j < Ht; j++) for (let i = 0; i < Wt; i++) { const lat = j / Ht * 2 - 1, lon = i / Wt * 6.283, cx = Math.cos(lon) * 2.2, sx = Math.sin(lon) * 2.2; // sampled round the cylinder so it wraps
    const e = f2(cx + 9, sx + lat * 2.4 + 3, 3) * .8 + f2(cx * 2 + lat, sx * 2, 9) * .2, w = f2(cx * 3, sx * 3 + lat * 5, 21), ice = Math.abs(lat) + (f2(cx * 4, sx * 4, 5) - .5) * .12; let c;
    if (ice > .86) c = green ? [236, 242, 248] : [190, 184, 172];
    else if (e < .47) { const dp = (.47 - e) * 4; c = green ? [18 + 30 * (1 - dp), 70 + 60 * (1 - dp), 140 + 50 * (1 - dp)] : [70 - 20 * dp, 80 - 20 * dp, 86 - 10 * dp]; }
    else if (e < .49) c = green ? [196, 186, 140] : [150, 140, 120];
    else { const dry = Math.abs(Math.abs(lat) - .3) < .12 && w < .45; c = green ? (dry ? [196, 168, 110] : w > .5 ? [40, 96, 46] : [96, 134, 66]) : (dry || w < .55 ? [150, 128, 98] : [112, 98, 80]); if (e > .7) c = c.map(v => v * .85 + 30); }
    const k = (j * Wt + i) * 4; d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = 255; }
  return { d, Wt, Ht };
}
const GLOBE = {};
function globe(g, x, y, r, rot, tex, glowCol) { // each pixel of the disc is a point on the ball, lit by a sun from the upper left
  const N = Math.max(64, Math.min(320, Math.round(r * 1.4))), key = N + (tex === EARTH.g ? 'g' : 'd'); let o = GLOBE[key];
  if (!o) { const c = document.createElement('canvas'); c.width = c.height = N; o = GLOBE[key] = { c, x: c.getContext('2d') }; o.im = o.x.createImageData(N, N); }
  const D = o.im.data, L = [-.55, -.35, .76], { d, Wt, Ht } = tex;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const nx = (i + .5) / N * 2 - 1, ny = (j + .5) / N * 2 - 1, q = nx * nx + ny * ny, k = (j * N + i) * 4; if (q > 1) { D[k + 3] = 0; continue; }
    const nz = Math.sqrt(1 - q), lat = Math.asin(ny), lon = Math.atan2(nx, nz) + rot * 6.283; let u = ((lon / 6.283) % 1 + 1) % 1, v = lat / Math.PI + .5;
    const s = ((v * Ht | 0) * Wt + (u * Wt | 0)) * 4, lit = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]), sh = .08 + .92 * Math.pow(lit, .8), rim = Math.pow(1 - nz, 4) * .6;
    D[k] = d[s] * sh + 120 * rim; D[k + 1] = d[s + 1] * sh + 170 * rim; D[k + 2] = d[s + 2] * sh + 255 * rim; D[k + 3] = 255; }
  o.x.putImageData(o.im, 0, 0); g.save(); g.imageSmoothingEnabled = true; g.drawImage(o.c, x - r, y - r, 2 * r, 2 * r); g.restore();
  g.save(); g.globalCompositeOperation = 'lighter'; const at = g.createRadialGradient(x, y, r * .9, x, y, r * 1.12); at.addColorStop(0, 'rgba(0,0,0,0)'); at.addColorStop(.42, glowCol); at.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = at; g.beginPath(); g.arc(x, y, r * 1.12, 0, 7); g.fill(); g.restore();
}
// ---- the scenes. Each draws the whole frame from p (0..1 through the scene) and t (seconds since it began)
const IN_SCENES = [
 { d: 7, s: 'Night. The old clan sleeps. Only he stays awake by the fire, chewing the mushrooms nobody else will touch.', m: 0,
   f(g, W, H, p, t) { const z = 1 + ease(p) * .18; g.save(); g.translate(W * .56, H * .7); g.scale(z, z); g.translate(-W * .56, -H * .7);
     grad(g, W, H, [[0, '#060a18'], [.6, '#101a2c'], [1, '#1a1d22']]); stars(g, W, H, 260, 4, t, .7);
     ridge(g, W, H, H * .58, H * .2, 2, '#121a24'); forest(g, W, H, H * .66, H * .08, 5, '#0b120f', H * .05); ridge(g, W, H, H * .78, H * .04, 9, '#101410');
     const fx = W * .5, fy = H * .84; g.save(); g.globalCompositeOperation = 'lighter'; g.translate(fx, fy + H * .02); g.scale(1, .3); glow(g, 0, 0, W * .32, 'rgba(255,120,40,A)', .16); g.restore(); fire(g, fx, fy, H * .075, t);
     const rim = 'rgba(255,170,90,.75)'; person(g, W * .3, fy + H * .04, H * .16, 'lie', t, '#0a0807'); person(g, W * .14, fy + H * .1, H * .17, 'lie', t, '#0a0807'); person(g, W * .76, fy + H * .06, H * .16, 'lie', t, '#0a0807');
     g.save(); g.translate(W * .6, 0); g.scale(-1, 1); sitter(g, 0, fy + H * .03, H * .3, t, '#120c08', 'rgba(255,165,80,A)'); g.restore(); // he faces the fire smoke(g, fx + 4, fy - H * .1, t, H * .012, '150,140,140', 8, .12);
     g.restore(); } },
 { d: 8, s: 'The flames bend. His eyes open wide, and inside them the stars begin to turn.', m: 1,
   f(g, W, H, p, t) { const cx = W / 2, cy = H / 2, z = Math.pow(60, Math.pow(clamp(p * 1.25, 0, 1), 2.2)), R = Math.min(W, H) * .32;
     grad(g, W, H, [[0, '#2a1810'], [1, '#120a06']]);
     g.save(); g.translate(cx, cy); g.scale(z, z);
     g.fillStyle = '#e6d6c0'; g.beginPath(); g.moveTo(-R * 2.1, 0); g.quadraticCurveTo(0, -R * 1.5, R * 2.1, 0); g.quadraticCurveTo(0, R * 1.5, -R * 2.1, 0); g.fill();
     const ir = g.createRadialGradient(0, 0, R * .3, 0, 0, R); ir.addColorStop(0, '#6a4a22'); ir.addColorStop(.7, '#3a2612'); ir.addColorStop(1, '#1a0f06'); g.fillStyle = ir; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill();
     const r = irnd(12); g.strokeStyle = 'rgba(200,150,80,.25)'; g.lineWidth = 1 / z * 2; for (let k = 0; k < 120; k++) { const a = r() * 6.283; g.beginPath(); g.moveTo(Math.cos(a) * R * .38, Math.sin(a) * R * .38); g.lineTo(Math.cos(a + .05) * R * (.8 + r() * .2), Math.sin(a + .05) * R * (.8 + r() * .2)); g.stroke(); }
     g.fillStyle = '#020308'; g.beginPath(); g.arc(0, 0, R * .36, 0, 7); g.fill();
     g.save(); g.beginPath(); g.arc(0, 0, R * .36, 0, 7); g.clip(); const gr = irnd(77), gx = 0, gy = 0, gs = R * .3; g.globalCompositeOperation = 'lighter';
     glow(g, gx, gy, gs * .6, 'rgba(255,230,190,A)', .8); for (let k = 0; k < 1400; k++) { const arm = k % 2, d = Math.pow(gr(), .7), a = d * 7 + arm * Math.PI + t * .25 + (gr() - .5) * .5, x = gx + Math.cos(a) * d * gs, y = gy + Math.sin(a) * d * gs * .55; g.fillStyle = `rgba(${180 + gr() * 75 | 0},${170 + gr() * 60 | 0},255,${(1 - d) * .9})`; g.fillRect(x, y, 1.4 / z * 2, 1.4 / z * 2); }
     g.restore();
     g.save(); g.globalCompositeOperation = 'lighter'; glow(g, -R * .35, -R * .3, R * .14, 'rgba(255,170,90,A)', .7); g.restore(); // the fire, reflected
     g.fillStyle = '#1a100a'; g.beginPath(); g.moveTo(-R * 2.3, -R * .1); g.quadraticCurveTo(0, -R * 1.75, R * 2.3, -R * .1); g.lineTo(R * 2.3, -R * 3); g.lineTo(-R * 2.3, -R * 3); g.fill();
     g.restore(); if (p > .7) { g.fillStyle = `rgba(2,3,8,${clamp((p - .7) / .3, 0, 1)})`; g.fillRect(0, 0, W, H); } } },
 { d: 9, s: 'He sees his people crossing a ridge into a green valley, where rivers run and herds graze.', m: 2,
   f(g, W, H, p, t) { const z = lerp(5, 1, ease(clamp(p * 1.4, 0, 1))); g.save(); g.translate(W * .52, H * .62); g.scale(z, z); g.translate(-W * .52, -H * .62);
     grad(g, W, H, [[0, '#7fb0d6'], [.5, '#e9d6b4'], [1, '#d9c39a']]); sun(g, W * .78, H * .25, H * .04);
     ridge(g, W, H, H * .45, H * .22, 21, '#8fa3b2'); ridge(g, W, H, H * .55, H * .16, 23, '#6f8f8a'); haze(g, W, H, H * .55, H * .08, 'rgba(240,230,210,A)');
     forest(g, W, H, H * .62, H * .06, 25, '#4f7044', H * .04); ridge(g, W, H, H * .7, H * .05, 27, '#7fa253');
     g.strokeStyle = '#7cc0e6'; g.lineWidth = H * .025; g.lineCap = 'round'; g.beginPath(); g.moveTo(W * .2, H * 1.02); g.bezierCurveTo(W * .45, H * .85, W * .3, H * .74, W * .62, H * .66); g.stroke();
     g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; g.setLineDash([12, 18]); g.lineDashOffset = -t * 30; g.stroke(); g.setLineDash([]);
     forest(g, W, H, H * .86, H * .03, 29, '#3a5a33', H * .06, 5, .5); ridge(g, W, H, H * .93, H * .02, 31, '#5f8a3e');
     const r = irnd(5); for (let k = 0; k < 9; k++) { const hx = W * (.66 + r() * .2) + Math.sin(t * .3 + k) * 6, hy = H * (.72 + r() * .06); g.fillStyle = '#4a3a28'; g.beginPath(); g.ellipse(hx, hy, 6, 3.5, 0, 0, 7); g.fill(); }
     for (let k = 0; k < 8; k++) { const prog = clamp(p * 1.1 - k * .03, 0, 1), x = lerp(W * .08, W * .44, prog) - k * W * .022, y = ridgeY(W, x, H * .7, H * .05, 27) + 2; person(g, x, y, H * (k < 6 ? .045 : .03), prog < 1 ? 'walk' : 'stand', t * 6 + k, '#2a211a'); }
     if (p > .75) smoke(g, W * .47, H * .66, t, H * .008, '240,235,225', 8, .2 * (p - .75) * 4);
     g.restore(); } },
 { d: 6.5, s: 'He sees hands joining a stick, a stone and a cord into something new.', m: 2,
   f(g, W, H, p, t) { blueprintBg(g, W, H, t); const cx = W / 2, cy = H * .5, s = Math.min(W / 1150, H / 620); g.save(); g.translate(cx, cy); g.scale(s, s);
     g.strokeStyle = '#d6eaff'; g.lineWidth = 2.5 / s * .8; const j = ease(clamp((p - .45) / .35, 0, 1));
     const stick = [[-200, 0], [140, 0], [140, 14], [-200, 14]]; g.save(); g.translate(lerp(-60, 0, j), lerp(120, 0, j)); drawPath(g, stick, p * 3, true); g.restore();
     const stone = [[100, -60], [150, -80], [185, -40], [175, 20], [140, 50], [105, 20]]; g.save(); g.translate(lerp(160, 0, j), lerp(-70, 0, j)); drawPath(g, stone, p * 3 - .5, true); g.restore();
     g.save(); g.translate(lerp(-160, 0, j), lerp(-120, 0, j)); for (let k = 0; k < 4; k++) drawPath(g, [[118 + k * 8, -18], [138 + k * 8, 30]], p * 3 - 1 - k * .1, false); g.restore();
     const a = clamp((p - .2) * 3, 0, 1) * (1 - j * .7); label(g, 'stick', -180, 70, a, 22); label(g, 'flint', 200, -90, a, 22); label(g, 'cord', -120, -100, a, 22);
     if (j > .95) { label(g, 'axe', 210, 10, (j - .95) * 20, 30); g.save(); g.globalCompositeOperation = 'lighter'; glow(g, 150, -10, 140, 'rgba(160,210,255,A)', .25 * Math.sin((p - .8) * 15)); g.restore(); }
     g.restore(); } },
 { d: 6, s: 'Huts rise. Grain grows where forest stood.', m: 3,
   f(g, W, H, p, t) { const dx = lerp(0, -W * .05, p); g.save(); g.translate(dx, 0);
     grad(g, W * 1.1, H, [[0, '#9cc0d8'], [.6, '#f3d9a6'], [1, '#e7c27a']]); sun(g, W * .2, H * .3, H * .035, .9);
     ridge(g, W * 1.1, H, H * .5, H * .1, 41, '#9aa98a'); forest(g, W * 1.1, H, H * .56, H * .04, 43, '#5c7a46', H * .03);
     ridge(g, W * 1.1, H, H * .62, H * .03, 45, '#c9a64a'); g.strokeStyle = '#e0bd55'; g.lineWidth = 2; for (let y = H * .66; y < H; y += H * .028) { g.beginPath(); for (let x = 0; x < W * 1.1; x += 8) { const sw = Math.sin(x * .02 + t * 1.6 + y) * 3; g.lineTo(x, y + sw); } g.stroke(); }
     for (const [hx, hs] of [[.3, 1], [.42, .8], [.6, 1.1], [.74, .85]]) { const x = W * hx, y = H * .63, s = H * .07 * hs; g.fillStyle = '#7a5a36'; g.fillRect(x - s, y - s * .7, s * 2, s * .7); g.fillStyle = '#b08a4e'; g.beginPath(); g.moveTo(x - s * 1.25, y - s * .65); g.quadraticCurveTo(x, y - s * 2.1, x + s * 1.25, y - s * .65); g.fill(); g.fillStyle = '#2a1e12'; g.fillRect(x - s * .15, y - s * .45, s * .3, s * .45); smoke(g, x, y - s * 1.5, t + hx * 9, s * .1, '235,230,220', 6, .18); }
     for (let k = 0; k < 4; k++) person(g, W * (.2 + k * .17), H * (.8 + (k % 2) * .06), H * .06, 'work', t * 2.4 + k, '#3a2a1a');
     g.restore(); } },
 { d: 6, s: 'Stones are raised to count the days of the sun.', m: 3,
   f(g, W, H, p, t) { grad(g, W, H, [[0, '#2c2a4a'], [.45, '#d9764a'], [.7, '#f4b26a'], [1, '#3a3426']]); const sy = lerp(H * .74, H * .6, ease(p)); sun(g, W * .5, sy, H * .05);
     g.save(); g.globalCompositeOperation = 'lighter'; for (let k = -3; k <= 3; k++) { g.fillStyle = `rgba(255,210,150,${.06 * (1 - Math.abs(k) / 4)})`; g.beginPath(); g.moveTo(W * .5, sy); g.lineTo(W * .5 + k * W * .12 - W * .04, -H * .1); g.lineTo(W * .5 + k * W * .12 + W * .04, -H * .1); g.fill(); } g.restore();
     ridge(g, W, H, H * .72, H * .03, 51, '#2a2a22');
     for (const [x, h, w] of [[.2, .26, .05], [.31, .3, .055], [.42, .32, .05], [.58, .32, .05], [.69, .3, .055], [.8, .26, .05]]) { g.fillStyle = '#1e1c18'; g.fillRect(W * x - W * w / 2, H * (.74 - h), W * w, H * h); }
     g.fillRect(W * .395, H * .4, W * .21, H * .035);
     for (let k = 0; k < 7; k++) person(g, W * (.3 + k * .065), H * .92, H * .07, 'stand', t + k, '#15120e');
     haze(g, W, H, H * .75, H * .05, 'rgba(250,200,150,A)'); } },
 { d: 6.5, s: 'Fire is caged in clay and fed with air, until stone melts.', m: 4,
   f(g, W, H, p, t) { blueprintBg(g, W, H, t); const s = Math.min(W / 1150, H / 620); g.save(); g.translate(W / 2, H * .55); g.scale(s, s); g.strokeStyle = '#d6eaff'; g.lineWidth = 2;
     drawPath(g, [[-120, 120], [-120, 0], [-90, -70], [-30, -110], [30, -110], [90, -70], [120, 0], [120, 120]], p * 2.5, false); drawPath(g, [[-20, -110], [-20, -190], [20, -190], [20, -110]], p * 2.5 - .6, false);
     drawPath(g, [[-330, 60], [-120, 60]], p * 2.5 - .9, false); drawPath(g, [[-420, 20], [-330, 45], [-330, 75], [-420, 100]], p * 2.5 - 1.1, true);
     const heat = clamp((p - .35) / .55, 0, 1), T = Math.round(20 + heat * 1080); if (heat > 0) { g.save(); g.beginPath(); g.rect(-115, -100, 230, 215); g.clip(); fire(g, 0, 110, 40 + heat * 25, t, true); g.restore(); }
     const sq = 1 + .25 * Math.sin(t * 6) * (p > .4 ? 1 : 0); g.save(); g.translate(-375, 60); g.scale(sq, 1); g.translate(375, -60); g.restore();
     const a = clamp((p - .15) * 3, 0, 1); label(g, 'leather bellows', -470, 0, a, 20); label(g, 'clay pipe', -300, 45, a, 20); label(g, 'clay walls', 135, 20, a, 20); label(g, 'chimney', 30, -170, a, 20);
     g.fillStyle = `rgb(255,${lerp(220, 140, heat) | 0},${lerp(200, 60, heat) | 0})`; g.font = '700 46px Inter, system-ui, sans-serif'; g.fillText(`${T} °C`, 150, 110); g.restore(); } },
 { d: 6.5, s: 'Thousands haul stone for kings.', m: 4,
   f(g, W, H, p, t) { grad(g, W, H, [[0, '#e8b86a'], [.55, '#f6dca0'], [1, '#d8a85a']]); sun(g, W * .82, H * .18, H * .035, .8);
     const s = lerp(1, 1.08, p); g.save(); g.translate(W * .55, H * .7); g.scale(s, s); g.translate(-W * .55, -H * .7);
     g.fillStyle = '#c48a44'; g.beginPath(); g.moveTo(W * .3, H * .72); g.lineTo(W * .55, H * .18); g.lineTo(W * .8, H * .72); g.fill(); g.fillStyle = '#9a6430'; g.beginPath(); g.moveTo(W * .55, H * .18); g.lineTo(W * .8, H * .72); g.lineTo(W * .62, H * .72); g.fill();
     g.strokeStyle = 'rgba(80,50,20,.18)'; g.lineWidth = 1; for (let y = H * .22; y < H * .72; y += H * .02) { const w = (y - H * .18) / (H * .54) * W * .25; g.beginPath(); g.moveTo(W * .55 - w, y); g.lineTo(W * .55 + w, y); g.stroke(); }
     ridge(g, W, H, H * .74, H * .02, 61, '#d39a50'); haze(g, W, H, H * .7, H * .03, 'rgba(255,240,210,A)');
     const bx = lerp(W * .05, W * .28, p); g.fillStyle = '#8a7a66'; g.fillRect(bx, H * .8, W * .07, H * .05); g.fillStyle = '#5a4630'; g.fillRect(bx - W * .01, H * .85, W * .09, H * .008);
     for (let k = 0; k < 9; k++) person(g, bx + W * .08 + k * W * .028, H * .858, H * .055, 'haul', t * 5 + k * .7, '#3a2614');
     const r = irnd(8); for (let k = 0; k < 30; k++) { const life = (t * .5 + r()) % 1; g.fillStyle = `rgba(210,170,110,${.25 * (1 - life)})`; g.beginPath(); g.arc(bx + r() * W * .07, H * .85 - life * H * .05, 3 + life * 8, 0, 7); g.fill(); }
     g.restore(); } },
 { d: 7.5, s: 'The mountain is opened. Green stone becomes red metal, and nothing is lost: everything is transformed.', m: 5,
   f(g, W, H, p, t) { grad(g, W, H, [[0, '#4b5a6a'], [.6, '#a89880'], [1, '#5a4a3a']]); const dx = lerp(0, -W * .04, p); g.save(); g.translate(dx, 0);
     g.fillStyle = '#6e5e4a'; g.beginPath(); g.moveTo(0, H * .85); g.lineTo(0, H * .25); g.quadraticCurveTo(W * .2, H * .1, W * .45, H * .5); g.lineTo(W * .5, H * .85); g.fill();
     g.fillStyle = '#16110c'; g.beginPath(); g.ellipse(W * .26, H * .62, W * .05, H * .09, 0, Math.PI, 0); g.lineTo(W * .31, H * .7); g.lineTo(W * .21, H * .7); g.fill();
     const r = irnd(9); for (let k = 0; k < 14; k++) { g.fillStyle = r() < .5 ? '#3f9a6a' : '#2f7a52'; g.beginPath(); g.arc(W * (.34 + r() * .06), H * (.78 + r() * .03), 4 + r() * 4, 0, 7); g.fill(); }
     ridge(g, W * 1.1, H, H * .86, H * .02, 71, '#4a3c2e');
     const fx = W * .66, fy = H * .8; g.fillStyle = '#7a4a2e'; g.beginPath(); g.moveTo(fx - W * .05, fy); g.lineTo(fx - W * .035, fy - H * .2); g.lineTo(fx + W * .035, fy - H * .2); g.lineTo(fx + W * .05, fy); g.fill(); fire(g, fx, fy - H * .02, H * .03, t);
     smoke(g, fx, fy - H * .22, t, H * .02, '90,88,86', 12, .35);
     g.fillStyle = '#c87533'; g.save(); g.globalCompositeOperation = 'lighter'; glow(g, W * .8, fy, H * .05, 'rgba(255,140,60,A)', .5 + .2 * Math.sin(t * 3)); g.restore(); g.beginPath(); g.ellipse(W * .8, fy, H * .03, H * .015, 0, 0, 7); g.fill();
     g.fillStyle = '#3a3430'; g.beginPath(); g.moveTo(W * .86, fy + H * .02); g.quadraticCurveTo(W * .9, fy - H * .05, W * .95, fy + H * .02); g.fill();
     person(g, W * .4, H * .86, H * .07, 'walk', t * 5, '#22180f'); person(g, W * .56, H * .86, H * .07, 'work', t * 3, '#22180f');
     const a = clamp((p - .3) * 2.5, 0, 1); g.fillStyle = `rgba(255,248,230,${a})`; g.font = '600 18px Inter, system-ui, sans-serif'; g.fillText('ore', W * .34, H * .76); g.fillText('smoke', fx + W * .05, fy - H * .3); g.fillText('copper', W * .78, fy - H * .05); g.fillText('slag', W * .89, fy + H * .06);
     g.restore(); } },
 { d: 6, s: 'Water turns the wheels of a town.', m: 6,
   f(g, W, H, p, t) { grad(g, W, H, [[0, '#a8c8dc'], [1, '#dfe6d8']]); ridge(g, W, H, H * .5, H * .1, 81, '#8fa38a'); forest(g, W, H, H * .56, H * .04, 83, '#567250', H * .03);
     for (let k = 0; k < 8; k++) { const x = W * (.45 + k * .06), y = H * .58, s = H * (.05 + (k % 3) * .012); g.fillStyle = '#b5a68e'; g.fillRect(x, y - s, s * 1.2, s); g.fillStyle = '#8a4a34'; g.beginPath(); g.moveTo(x - s * .1, y - s); g.lineTo(x + s * .6, y - s * 1.6); g.lineTo(x + s * 1.3, y - s); g.fill(); }
     g.fillStyle = '#9a8f7c'; g.fillRect(W * .26, H * .42, W * .16, H * .3); g.fillStyle = '#6a3a28'; g.beginPath(); g.moveTo(W * .24, H * .42); g.lineTo(W * .34, H * .32); g.lineTo(W * .44, H * .42); g.fill();
     g.fillStyle = '#4a8ab8'; g.fillRect(0, H * .72, W, H * .28); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; for (let k = 0; k < 14; k++) { const y = H * (.75 + k * .018), o = (t * 60 + k * 40) % W; g.beginPath(); g.moveTo(o, y); g.lineTo(o + 40, y); g.stroke(); }
     const wx = W * .2, wy = H * .66, wr = H * .14, a0 = t * .9; g.strokeStyle = '#4a3420'; g.lineWidth = H * .012; g.beginPath(); g.arc(wx, wy, wr, 0, 7); g.stroke(); for (let k = 0; k < 10; k++) { const a = a0 + k / 10 * 6.283; g.beginPath(); g.moveTo(wx, wy); g.lineTo(wx + Math.cos(a) * wr * 1.1, wy + Math.sin(a) * wr * 1.1); g.stroke(); }
     birds(g, W, H, t, 5, H * .2, '#3a4048'); } },
 { d: 6.5, s: 'Fire learns to push, and the machines begin to breathe.', m: 6,
   f(g, W, H, p, t) { blueprintBg(g, W, H, t); const s = Math.min(W / 1150, H / 620); g.save(); g.translate(W / 2, H * .55); g.scale(s, s); g.strokeStyle = '#d6eaff'; g.lineWidth = 2;
     const q = p * 2.4; drawPath(g, [[-420, -60], [-140, -60], [-140, 60], [-420, 60]], q, true); drawPath(g, [[-100, -30], [40, -30], [40, 30], [-100, 30]], q - .5, true); drawPath(g, [[-140, 0], [-100, 0]], q - .8, false);
     const st = Math.sin(t * 5) * 40, ang = t * 5; g.fillStyle = 'rgba(214,234,255,.8)'; g.fillRect(-60 + st, -26, 18, 52);
     g.beginPath(); g.moveTo(-42 + st, 0); g.lineTo(260 + Math.cos(ang) * 90, Math.sin(ang) * 90); g.stroke();
     g.beginPath(); g.arc(260, 0, 150, 0, 6.283 * clamp(q - 1, 0, 1)); g.stroke(); for (let k = 0; k < 6; k++) { const a = ang + k * 1.047; g.beginPath(); g.moveTo(260, 0); g.lineTo(260 + Math.cos(a) * 150 * clamp(q - 1.2, 0, 1), Math.sin(a) * 150 * clamp(q - 1.2, 0, 1)); g.stroke(); }
     fire(g, -280, 100, 30, t, true); smoke(g, -380, -80, t, 14, '214,234,255', 8, .25);
     const a = clamp((p - .2) * 3, 0, 1); label(g, 'boiler', -410, -80, a, 20); label(g, 'piston', -80, -45, a, 20); label(g, 'flywheel', 200, 190, a, 20); label(g, 'coal', -300, 150, a, 20); g.restore(); } },
 { d: 6.5, s: 'Smoke darkens the sky.', m: 7,
   f(g, W, H, p, t) { grad(g, W, H, [[0, `rgb(${lerp(150, 70, p) | 0},${lerp(150, 66, p) | 0},${lerp(150, 62, p) | 0})`], [1, '#3e3a36']]);
     sun(g, W * .7, H * .25, H * .03, lerp(.6, .1, p));
     ridge(g, W, H, H * .62, H * .05, 91, '#4a4540');
     for (const [x, w, h] of [[.08, .14, .16], [.25, .18, .2], [.48, .12, .14], [.64, .2, .22], [.86, .12, .12]]) { g.fillStyle = '#3a2e28'; g.fillRect(W * x, H * (.75 - h), W * w, H * h + H * .25); }
     for (const [x, h] of [[.12, .32], [.3, .38], [.36, .3], [.68, .42], [.76, .34], [.9, .28]]) { g.fillStyle = '#2c2420'; g.fillRect(W * x, H * (.75 - h), W * .018, H * h); smoke(g, W * x + W * .009, H * (.74 - h), t + x * 7, H * .03, '60,58,56', 12, .5); }
     g.fillStyle = 'rgba(255,190,90,.75)'; const r = irnd(4); for (let k = 0; k < 40; k++) { if ((Math.sin(t * 2 + k * 9) > .2)) g.fillRect(W * r(), H * (.62 + r() * .12), 4, 6); }
     g.fillStyle = `rgba(40,36,34,${p * .45})`; g.fillRect(0, 0, W, H); } },
 { d: 6, s: 'Cities glow through the night.', m: 7,
   f(g, W, H, p, t) { grad(g, W, H, [[0, '#04061a'], [.7, '#16204a'], [1, '#2a1e3a']]); stars(g, W, H, 60, 3, t, .4);
     const dx = lerp(0, -W * .05, p); g.save(); g.translate(dx, 0); const r = irnd(14);
     for (let layer = 0; layer < 3; layer++) { const base = H * (.72 + layer * .08), col = ['#101634', '#0c1028', '#080a1a'][layer]; let x = -20; while (x < W * 1.1) { const w = W * (.03 + r() * .05), h = H * (.15 + r() * (.4 - layer * .1)); g.fillStyle = col; g.fillRect(x, base - h, w, h + H); for (let wy = base - h + 8; wy < base - 6; wy += 12) for (let wx = x + 5; wx < x + w - 5; wx += 9) if (r() < .45 && Math.sin(t * .5 + wx * wy) > -.6) { g.fillStyle = `rgba(255,${200 + r() * 40 | 0},120,${.5 + layer * .2})`; g.fillRect(wx, wy, 4, 6); } x += w + 4; } }
     g.save(); g.globalCompositeOperation = 'lighter'; for (let k = 0; k < 40; k++) { const x = ((t * 220 + k * 113) % (W * 1.3)) - W * .1, y = H * .97 + (k % 2) * 6; g.fillStyle = k % 2 ? 'rgba(255,80,60,.8)' : 'rgba(255,240,200,.9)'; g.fillRect(x, y, 26, 2); } g.restore();
     glow(g, W * .5, H * .9, W * .6, 'rgba(255,170,90,A)', .12); g.restore(); } },
 { d: 8, s: 'Then he sees the whole world, its water, its air and its life woven together.', m: 8,
   f(g, W, H, p, t) { grad(g, W, H, [[0, '#010208'], [1, '#05081a']]); stars(g, W, H, 400, 8, t); if (!EARTH) EARTH = { g: earthTex(true), d: earthTex(false) };
     const R = Math.min(W, H) * lerp(.26, .32, ease(p)), x = W / 2, y = H / 2; g.save(); g.globalCompositeOperation = 'lighter'; glow(g, x, y, R * 1.35, 'rgba(90,160,255,A)', .35); g.restore(); globe(g, x, y, R, t * .02, EARTH.g, 'rgba(140,200,255,.5)');
     g.save(); g.beginPath(); g.arc(x, y, R * 1.25, 0, 7); g.clip(); g.globalCompositeOperation = 'lighter'; g.lineWidth = 2.2;
     for (const [c, a, b, e, o] of [['rgba(120,210,255,.8)', -2.5, -.3, .9, 0], ['rgba(255,170,80,.75)', .3, 2.4, 1.05, 2], ['rgba(150,240,120,.75)', 1.2, 3.8, .78, 4]]) { g.strokeStyle = c; g.setLineDash([18, 14]); g.lineDashOffset = -t * 40 - o * 10; g.beginPath(); g.ellipse(x, y, R * e, R * e * .55, a, 0, Math.PI * clamp(p * 2.5, 0, 2)); g.stroke(); }
     g.setLineDash([]); g.restore();
     const sa = t * .5, sx = x + Math.cos(sa) * R * 1.4, sy = y + Math.sin(sa) * R * .35 - R * .2; g.fillStyle = '#c9ccd6'; g.fillRect(sx - 4, sy - 2, 8, 4); g.fillStyle = '#5a78b8'; g.fillRect(sx - 12, sy - 3, 7, 6); g.fillRect(sx + 5, sy - 3, 7, 6); } },
 { d: 8, s: 'And two futures: one green, one grey. He cannot tell which will come.', m: 9,
   f(g, W, H, p, t) { grad(g, W, H, [[0, '#010208'], [1, '#05081a']]); stars(g, W, H, 300, 9, t); if (!EARTH) EARTH = { g: earthTex(true), d: earthTex(false) };
     const R = Math.min(W, H) * .24, sp = ease(clamp(p * 1.6, 0, 1)) * W * .2, y = H / 2;
     g.save(); g.globalCompositeOperation = 'lighter'; glow(g, W / 2 - sp, y, R * 1.35, 'rgba(90,170,255,A)', .3 * (.5 + .5 * Math.sin(t * 1.3))); glow(g, W / 2 + sp, y, R * 1.35, 'rgba(200,120,60,A)', .25 * (.5 + .5 * Math.sin(t * 1.3 + 3))); g.restore();
     globe(g, W / 2 - sp, y, R, t * .02, EARTH.g, 'rgba(140,200,255,.5)');
     g.save(); g.globalAlpha = clamp(p * 2, 0, 1); globe(g, W / 2 + sp, y, R, t * .02, EARTH.d, 'rgba(230,160,100,.45)'); g.restore(); } },
 { d: 8, s: 'Dawn. He wakes by the cold ashes. “There is a better place,” he says. “Come with me.”', m: 10,
   f(g, W, H, p, t) { grad(g, W, H, [[0, '#3a4a6e'], [.5, '#e3966a'], [.72, '#f6c38a'], [1, '#2e2a22']]); sun(g, W * .78, H * .66, H * .04, .9);
     ridge(g, W, H, H * .6, H * .16, 2, '#5a5a6e'); haze(g, W, H, H * .6, H * .06, 'rgba(255,210,170,A)'); forest(g, W, H, H * .66, H * .08, 5, '#2e3328', H * .05); ridge(g, W, H, H * .78, H * .04, 9, '#2a2a20');
     const fx = W * .5, fy = H * .8; g.fillStyle = '#3a3330'; g.beginPath(); g.ellipse(fx, fy, H * .04, H * .012, 0, 0, 7); g.fill(); smoke(g, fx, fy - 4, t, H * .006, '200,200,205', 6, .3);
     const up = ease(clamp((p - .25) / .3, 0, 1)); person(g, W * .58, fy, H * .13, up > .5 ? 'stand' : 'sit', t, '#16100c', 'rgba(255,200,150,.7)');
     if (p > .55) g.save(), g.translate(W * .58, fy), g.strokeStyle = '#16100c', g.lineWidth = H * .012, g.lineCap = 'round', g.beginPath(), g.moveTo(0, -H * .1), g.lineTo(-H * .08 * ease(clamp((p - .55) * 4, 0, 1)), -H * .14), g.stroke(), g.restore();
     const st = k => clamp((p - .6 - k * .06) / .15, 0, 1); person(g, W * .36, fy + 6, H * .11, st(0) > .5 ? 'stand' : 'lie', t, '#14100c'); person(g, W * .43, fy + 8, H * .1, st(1) > .5 ? 'stand' : 'lie', t, '#14100c'); person(g, W * .7, fy + 10, H * .1, 'lie', t, '#14100c'); person(g, W * .28, fy + 14, H * .09, 'lie', t, '#14100c'); } },
 { d: 7, s: 'Some believe him. Eight of them leave with him, carrying the clan’s fire in a horn packed with smouldering fungus.', m: 2,
   f(g, W, H, p, t) { grad(g, W, H, [[0, '#2a3550'], [.55, '#d98a5a'], [1, '#3a2a22']]); sun(g, W * .2, H * .62, H * .04, .9);
     ridge(g, W, H, H * .58, H * .14, 71, '#4a4660'); haze(g, W, H, H * .62, H * .06, 'rgba(240,190,150,A)'); ridge(g, W, H, H * .7, H * .08, 73, '#2a2420');
     const dx = -p * W * .25; for (let k = 0; k < 8; k++) { const x = W * (.55 + k * .055) + dx, y = ridgeY(W, x, H * .7, H * .08, 73) + 1; person(g, x, y, H * (k === 2 || k === 6 ? .05 : .075), 'walk', t * 5 + k * .8, '#140e0a'); }
     const hx = W * .55 + dx + H * .02, hy = ridgeY(W, W * .55 + dx, H * .7, H * .08, 73) - H * .055; g.save(); g.globalCompositeOperation = 'lighter'; glow(g, hx, hy, H * .03, 'rgba(255,150,60,A)', .7 + .2 * Math.sin(t * 9)); g.restore(); smoke(g, hx, hy, t, H * .004, '220,200,180', 8, .25);
     birds(g, W, H, t, 5, H * .3, 'rgba(30,20,20,.6)'); } },
 { d: 7, s: 'Days later they come over a ridge, and there it is: the valley of the vision. That evening they light a fire and sleep, full and happy.', m: 3,
   f(g, W, H, p, t) { const z = 1 + ease(p) * .12; g.save(); g.translate(W * .5, H * .75); g.scale(z, z); g.translate(-W * .5, -H * .75);
     grad(g, W, H, [[0, '#1c2440'], [.5, '#c9805a'], [.75, '#e9b27a'], [1, '#2a2a20']]); stars(g, W, H, 60, 12, t, .35);
     ridge(g, W, H, H * .5, H * .16, 81, '#4f5a6a'); haze(g, W, H, H * .55, H * .05, 'rgba(250,210,170,A)'); forest(g, W, H, H * .62, H * .05, 83, '#2c3a2a', H * .04); ridge(g, W, H, H * .7, H * .04, 85, '#3a4a2c');
     g.strokeStyle = 'rgba(240,200,150,.7)'; g.lineWidth = H * .018; g.lineCap = 'round'; g.beginPath(); g.moveTo(W * .05, H * .78); g.bezierCurveTo(W * .3, H * .7, W * .5, H * .76, W * .95, H * .68); g.stroke();
     ridge(g, W, H, H * .86, H * .02, 87, '#20261a'); const fx = W * .5, fy = H * .88; fire(g, fx, fy, H * .04, t);
     g.save(); g.translate(W * .44, 0); sitter(g, 0, fy + 2, H * .13, t, '#120c08', 'rgba(255,165,80,A)'); g.restore(); g.save(); g.translate(W * .57, 0); g.scale(-1, 1); sitter(g, 0, fy + 2, H * .12, t + 1, '#120c08', 'rgba(255,165,80,A)'); g.restore();
     person(g, W * .36, fy + H * .03, H * .09, 'lie', t, '#0e0a08'); person(g, W * .63, fy + H * .04, H * .09, 'lie', t, '#0e0a08');
     g.restore(); } },
 { d: 8, s: 'In the night the sky opens. Phssss. Eight people stare at the wet ashes, and then, slowly, at him.', m: 0,
   f(g, W, H, p, t) { grad(g, W, H, [[0, '#1a2230'], [.55, '#3a4658'], [.8, '#4a5668'], [1, '#141614']]);
     ridge(g, W, H, H * .66, H * .1, 81, '#2a3240'); ridge(g, W, H, H * .86, H * .02, 87, '#0c0f0c');
     const fx = W * .5, fy = H * .86, life = clamp(1 - (p - .25) / .25, 0, 1);
     if (life > 0) fire(g, fx, fy, H * .045 * life, t, life > .3); else { g.fillStyle = '#1a1410'; g.fillRect(fx - H * .04, fy - H * .006, H * .08, H * .012); }
     if (p > .45 && p < .8) smoke(g, fx, fy - H * .01, (p - .45) * 20, H * .012, '200,200,210', 10, .5 * (1 - (p - .45) / .35));
     if (p > .47 && p < .62) { g.fillStyle = `rgba(230,236,245,${1 - (p - .47) / .15})`; g.font = `600 ${H * .07}px Inter, system-ui, sans-serif`; g.textAlign = 'center'; g.fillText('phssss…', fx, fy - H * .2); g.textAlign = 'left'; }
     const look = clamp((p - .7) / .2, 0, 1); for (let k = 0; k < 7; k++) { const x = W * (.2 + k * .1 + (k > 2 ? .1 : 0)), y = fy + H * .03; person(g, x, y, H * .12, 'stand', t + k, '#0b0d10'); if (look > 0) { g.fillStyle = `rgba(200,210,230,${look * .6})`; g.beginPath(); g.arc(x + (x < W * .5 ? 1 : -1) * H * .006, y - H * .11, H * .004, 0, 7); g.fill(); } }
     person(g, W * .555, fy + H * .03, H * .13, 'stand', t, '#0b0d10');
     g.strokeStyle = 'rgba(170,190,220,.35)'; g.lineWidth = 1.2; const r = irnd(5); for (let k = 0; k < 260; k++) { const x = (r() * W * 1.2 + t * 60) % (W * 1.2) - W * .1, y = (r() * H + t * H * 1.6 * (1 + r())) % H; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 4, y + 18); g.stroke(); }
     g.fillStyle = 'rgba(10,14,22,.12)'; g.fillRect(0, 0, W, H); } },
];
// ---- the score: a pad that follows the epochs, a slow heartbeat at the start, a shimmer in space
const IN_CHORDS = [[0, 7, 12, 15], [0, 7, 14, 19], [3, 10, 15, 19], [5, 12, 17, 21], [0, 7, 12, 16], [-2, 5, 10, 14], [2, 9, 14, 17], [-4, 3, 8, 12], [0, 7, 14, 19, 26], [1, 8, 13, 16], [0, 7, 12, 16, 19]];
function inAudio() {
  if (IN.au || !(window.AudioContext || window.webkitAudioContext)) return; try {
  const c = new (window.AudioContext || window.webkitAudioContext)(), out = c.createGain(); out.gain.value = 0; out.connect(c.destination); out.gain.setTargetAtTime(.32 * (typeof SND !== 'undefined' ? SND.vol : .7), c.currentTime, 2);
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.Q.value = .5; lp.connect(out);
  const dl = c.createDelay(1); dl.delayTime.value = .42; const fb = c.createGain(); fb.gain.value = .35; dl.connect(fb); fb.connect(dl); dl.connect(lp);
  const voices = []; for (let k = 0; k < 5; k++) { const o = c.createOscillator(), o2 = c.createOscillator(), gn = c.createGain(); o.type = 'sawtooth'; o2.type = 'triangle'; o2.detune.value = 7; gn.gain.value = 0; o.connect(gn); o2.connect(gn); gn.connect(lp); gn.connect(dl); o.start(); o2.start(); voices.push({ o, o2, gn }); }
  IN.au = { c, out, lp, voices, beat: 0 }; } catch (e) { IN.au = null; }
}
function inChord(m) {
  const A = IN.au; if (!A) return; const c = A.c, now = c.currentTime, ch = IN_CHORDS[m] || IN_CHORDS[0], root = 110;
  A.voices.forEach((v, k) => { const n = ch[k]; if (n == null) { v.gn.gain.setTargetAtTime(0, now, 1); return; } const f = root * Math.pow(2, n / 12); v.o.frequency.setTargetAtTime(f, now, .8); v.o2.frequency.setTargetAtTime(f * 2, now, .8); v.gn.gain.setTargetAtTime(m === 7 ? .05 : .035, now, 1.2); });
  A.lp.frequency.setTargetAtTime([500, 700, 1200, 1100, 1000, 900, 1300, 650, 2200, 800, 1400][m] || 900, now, 2);
}
function inBeat(t) { // a soft frame drum under the first scenes and the machines
  const A = IN.au; if (!A || !(IN.k <= 2 || IN.k === 10 || IN.k === 11)) return; const c = A.c; if (c.currentTime < A.beat) return; A.beat = c.currentTime + (IN.k >= 10 ? .5 : 1.1);
  const o = c.createOscillator(), gn = c.createGain(); o.frequency.setValueAtTime(90, c.currentTime); o.frequency.exponentialRampToValueAtTime(45, c.currentTime + .25); gn.gain.setValueAtTime(.0001, c.currentTime); gn.gain.linearRampToValueAtTime(.22, c.currentTime + .01); gn.gain.exponentialRampToValueAtTime(.0001, c.currentTime + .5); o.connect(gn); gn.connect(A.out); o.start(); o.stop(c.currentTime + .6);
}
function inAudioStop() { const A = IN.au; if (!A) return; A.out.gain.setTargetAtTime(0, A.c.currentTime, .8); setTimeout(() => { try { A.c.close(); } catch (e) { } }, 3500); IN.au = null; }
// ---- running it
function inResize() { const cv = $('inCanvas'), dpr = Math.min(2, devicePixelRatio || 1), r = cv.getBoundingClientRect(); cv.width = r.width * dpr; cv.height = r.height * dpr; IN.g = cv.getContext('2d'); IN.g.setTransform(dpr, 0, 0, dpr, 0, 0); IN.W = r.width; IN.H = r.height; }
function inFrame(now) {
  IN.raf = requestAnimationFrame(inFrame); const g = IN.g, W = IN.W, H = IN.H; if (!g) return;
  const S = IN_SCENES[IN.k], t = (now - IN.t0) / 1000, p = clamp(t / S.d, 0, 1);
  if (IN.k < IN_SCENES.length && t >= S.d && !IN.hold) return inGo(IN.k + 1, now);
  g.globalAlpha = 1; S.f(g, W, H, p, t);
  if (IN.prevK >= 0 && now - IN.fadeT0 < 1100) { const P = IN_SCENES[IN.prevK], pt = (IN.fadeT0 - IN.prevT0) / 1000 + (now - IN.fadeT0) / 1000; g.save(); g.globalAlpha = 1 - (now - IN.fadeT0) / 1100; P.f(g, W, H, 1, pt); g.restore(); }
  vignette(g, W, H); grain(g, W, H, t);
  if (IN.k === 0 && t < 1.5) { g.fillStyle = `rgba(0,0,0,${1 - t / 1.5})`; g.fillRect(0, 0, W, H); }
  inBeat(t);
}
function inGo(k, now) {
  now = now || performance.now();
  if (k >= IN_SCENES.length) { IN.hold = true; return introChoice(); }
  IN.prevK = IN.k; IN.prevT0 = IN.t0; IN.fadeT0 = now; IN.k = k; IN.t0 = now; inChord(IN_SCENES[k].m);
  const sub = $('inSub'); sub.classList.remove('on'); setTimeout(() => { if (IN.k === k) { sub.textContent = IN_SCENES[k].s; sub.classList.add('on'); } }, k ? 500 : 1400);
  $('inBar').style.width = `${(k + 1) / IN_SCENES.length * 100}%`;
}
function introChoice() { // the end of the intro (or Skip): the game starts with the visionary's band in its new valley
  if (IN.done) return; IN.hold = true; $('inSub').classList.remove('on'); $('inSkip').hidden = true; introPick('visionary');
}
function introPick(path) {
  ui.path = path; IN.done = true; inAudioStop();
  const el = $('intro'); el.classList.add('out'); setTimeout(() => { el.hidden = true; cancelAnimationFrame(IN.raf); }, 700);
  const lead = document.querySelector('#planet .lead'), h = document.querySelector('#planet h2');
  if (path === 'clan') { h.textContent = 'Where is the old clan\'s valley?'; lead.textContent = 'You stay with the clan, in the valley everyone knows. The springs are already lower than the elders remember. Pick the valley where the story starts. The visionary and those who follow him will walk off to find their own place.'; }
  else { h.textContent = 'Where did the old clan live?'; lead.textContent = 'You follow the visionary. Pick the region where the old clan lived. Your small group sets out from the edge of their valley, carrying only what fits in their arms, to find the place from the vision.'; }
}
function introBegin() { // the first click also unlocks sound in the browser
  $('inStart').hidden = true; $('inSkip').hidden = false; inAudio(); IN.hold = false; IN.k = -1; inGo(0);
}
function introInit() {
  const el = $('intro'); if (!el) return;
  el.hidden = false; inResize(); new ResizeObserver(inResize).observe($('inCanvas'));
  $('inBegin').onclick = introBegin; $('inStartSkip').onclick = () => { $('inStart').hidden = true; IN.k = IN_SCENES.length - 1; IN.t0 = performance.now(); introChoice(); };
  $('inSkip').onclick = introChoice;
  $('inClan').onclick = () => introPick('clan'); $('inVis').onclick = () => introPick('visionary');
  el.addEventListener('keydown', e => { if ((e.key === 'Escape' || e.key === ' ') && !IN.hold && IN.k >= 0) { e.preventDefault(); introChoice(); } });
  IN.k = 0; IN.t0 = performance.now(); IN.hold = true; IN.raf = requestAnimationFrame(inFrame); $('inBegin').focus();
}
ui.introEnd = () => { IN.done = IN.hold = true; inAudioStop(); cancelAnimationFrame(IN.raf); $('intro').hidden = true; }; // a saved game opens instead (savegame.js)
introInit();
})();
