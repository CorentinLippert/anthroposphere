// ------------------------------------------------------------- the methods screen: a technique drawn as a strip of pictures, no words
// Drag a thing onto a picture: onto the middle it is what is worked, onto the round slot it is what you hold, onto the dish it is what lies under.
// Click the worked thing to choose where. Pick the action and the force below. Play watches it done well; the hand lets someone really try.
let tqAnim = null;
function openTech(id, place) { if (!R) return; const b = R.band; tqInit(b); ui.tq = ui.tq || { pid: null, sel: 0, mode: 'place' };
  if (id != null) ui.tq.id = id; if (!b.techs.some(t => t.id === ui.tq.id)) ui.tq.id = b.techs.length ? b.techs[b.techs.length - 1].id : newTech(b, [tqStep()], { place: workPlace(R, b) }).id;
  if (place) { const t = tqCur(b); if (t && !t.who) t.place = place; }
  if (!$('tq').classList.contains('on')) { ui.wasSpeedT = ui.speed; setSpeed(0); } $('tq').classList.add('on'); renderTech(); }
function closeTech() { $('tq').classList.remove('on'); if (tqAnim) tqAnim.stop = 1; setSpeed(ui.wasSpeedT || 1); refreshPanels(true); }
const tqCur = b => (b.techs || []).find(t => t.id === ui.tq.id);
function tqIconInto(g, k, x, y, s) { if (!k) return; if (k.startsWith('o:')) return tqDrawPiece(g, { shape: 'flake', mat: 'flint', edge: .7 }, x, y, s * .45); const c = iconCanvas(k, s); g.drawImage(c, x - s / 2, y - s / 2, s, s); }
// ---------------------------------------------------------------- drawing
function tqGlow(g, x, y, k) { const t = performance.now() / 300, r = 10 + 3 * Math.sin(t) * k; const gr = g.createRadialGradient(x, y, 1, x, y, r * 2.2); gr.addColorStop(0, '#fff2a0'); gr.addColorStop(.3, '#ff8a20'); gr.addColorStop(1, 'rgba(255,80,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * 2.2, 0, 7); g.fill(); }
function tqFlame(g, x, y, s) { const t = performance.now() / 120; for (const [c, k] of [['#ff7a1a', 1], ['#ffc040', .65], ['#fff3b0', .35]]) { g.fillStyle = c; g.beginPath(); g.moveTo(x - 14 * s * k, y); g.quadraticCurveTo(x - 16 * s * k, y - 22 * s * k, x + Math.sin(t) * 4 * s, y - 44 * s * k); g.quadraticCurveTo(x + 16 * s * k, y - 22 * s * k, x + 14 * s * k, y); g.closePath(); g.fill(); } }
function tqDrawPiece(g, p, x, y, s) { const sk = TQ_SKIN[p.mat] || TQ_SKIN.find; g.save(); g.translate(x, y);
  if (p.shape === 'flake') { g.fillStyle = sk[1]; g.beginPath(); g.moveTo(-18 * s, 6 * s); g.lineTo(-4 * s, -12 * s); g.lineTo(18 * s, -6 * s); g.lineTo(10 * s, 10 * s); g.closePath(); g.fill(); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-18 * s, 6 * s); g.lineTo(-4 * s, -12 * s); g.lineTo(18 * s, -6 * s); g.stroke(); }
  else if (p.shape === 'half' || p.shape === 'chunk') { g.fillStyle = sk[0]; g.beginPath(); g.arc(0, 0, 18 * s, Math.PI / 2, Math.PI * 1.5); g.closePath(); g.fill(); g.fillStyle = sk[1]; g.fillRect(-2 * s, -18 * s, 5 * s, 36 * s); }
  else if (p.shape === 'snapped') { g.fillStyle = '#7b5a3a'; g.fillRect(-26 * s, -5 * s, 48 * s, 10 * s); g.fillStyle = '#d8b884'; g.beginPath(); g.moveTo(22 * s, -5 * s); g.lineTo(28 * s, 0); g.lineTo(22 * s, 5 * s); g.fill(); }
  g.restore(); }
// small pictures for what a step gives
function tqResIcon(g, res, x, y, s) { g.save(); g.translate(x, y); g.scale(s, s); g.lineCap = 'round';
  const grey = () => { g.strokeStyle = '#8a8676'; g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, 9, 0, 7); g.moveTo(-7, 7); g.lineTo(7, -7); g.stroke(); };
  switch (res) {
    case 'flake': tqDrawPiece(g, { shape: 'flake', mat: 'flint' }, 0, 0, .7); break;
    case 'split': case 'shatter': g.fillStyle = '#c2bcae'; g.beginPath(); g.arc(-3, 0, 10, Math.PI / 2, Math.PI * 1.5); g.fill(); g.beginPath(); g.arc(3, 0, 10, -Math.PI / 2, Math.PI / 2); g.fill(); if (res === 'shatter') { g.fillStyle = '#2d3037'; for (let i = 0; i < 5; i++) g.fillRect(-12 + i * 6, 10, 3, 3); } break;
    case 'sparks': case 'fewSparks': for (let i = 0; i < (res === 'sparks' ? 9 : 3); i++) { const a = i / 9 * 6.283; g.strokeStyle = '#ffd070'; g.lineWidth = 2; g.beginPath(); g.moveTo(Math.cos(a) * 3, Math.sin(a) * 3); g.lineTo(Math.cos(a) * 12, Math.sin(a) * 12); g.stroke(); } break;
    case 'ember': case 'glow': tqGlow(g, 0, 0, 0); break;
    case 'powder': for (let k = 0; k < 14; k++) { g.fillStyle = k % 2 ? '#c4a27a' : '#8a6a4a'; g.fillRect(-9 + hash2(k, 1, 4) * 18, 6 - hash2(k, 2, 4) * hash2(k, 3, 4) * 12, 3, 3); } break;
    case 'flame': tqFlame(g, 0, 10, .45); break;
    case 'smash': g.fillStyle = '#e8d8b0'; g.beginPath(); g.ellipse(0, 4, 13, 4, 0, 0, 7); g.fill(); break;
    case 'juice': g.fillStyle = '#d8c070'; g.beginPath(); g.moveTo(0, -11); g.quadraticCurveTo(9, 2, 0, 9); g.quadraticCurveTo(-9, 2, 0, -11); g.fill(); break;
    case 'point': g.fillStyle = '#7b5a3a'; g.beginPath(); g.moveTo(-14, -3); g.lineTo(6, -3); g.lineTo(14, 0); g.lineTo(6, 3); g.lineTo(-14, 3); g.fill(); break;
    case 'snap': tqDrawPiece(g, { shape: 'snapped' }, 0, 0, .5); break;
    case 'smoke': case 'warm': g.strokeStyle = res === 'smoke' ? '#bcb8ae' : '#d06a40'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, 10); g.bezierCurveTo(-8, 2, 8, -2, 0, -12); g.stroke(); break;
    case 'bruise': g.fillStyle = '#9a9488'; g.beginPath(); g.arc(0, 0, 10, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(2, -1, 3, 0, 7); g.fill(); break;
    case 'grit': case 'crumble': g.fillStyle = '#c2bcae'; for (let i = 0; i < 7; i++) g.fillRect(-10 + hash2(i, 1, 2) * 20, -6 + hash2(i, 3, 2) * 14, 2.5, 2.5); break;
    case 'shavings': case 'peel': g.strokeStyle = '#d8b884'; g.lineWidth = 2; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(-8 + i * 8, 0, 4, 0, 5); g.stroke(); } break;
    case 'smooth': g.strokeStyle = '#d8d2c2'; g.lineWidth = 3; g.beginPath(); g.moveTo(-12, 4); g.lineTo(12, 4); g.stroke(); break;
    case 'noStone': g.fillStyle = '#7c776c'; g.beginPath(); g.ellipse(0, 3, 13, 5, 0, 0, 7); g.fill(); grey(); break;
    default: grey(); }
  g.restore(); }
const TQ_SKIN = { cobble: ['#9a9488', '#c2bcae'], flint: ['#e4ddcb', '#2d3037'], pyrite: ['#b9a04a', '#d8c070'], find: ['#999', '#bbb'] };
const TQ_Z = 1.35;
const TQ_MODES = ['place', 'spin', 'hold', 'move', 'turn', 'press', 'blow', 'erase'];
// a thing in the scene, drawn from its state
function tqBody(g, p, x, y, a) { const P = tqRot(tqShape(p), a, x, y), m = p.mat, M = TQ_MAT[m] || {}, F = p.src && p.src.startsWith('f:') ? FINDS[p.src.slice(2)] : null;
  const path = () => { g.beginPath(); P.forEach(([px, py], k) => k ? g.lineTo(px, py) : g.moveTo(px, py)); g.closePath(); };
  g.save();
  if (m === 'air') { for (let k = 0; k < 3; k++) { g.fillStyle = `rgba(230,236,240,${.5 - k * .12})`; g.beginPath(); g.arc(x - 6 + k * 7, y + (k % 2 ? -3 : 3), 7 - k, 0, 7); g.fill(); } g.strokeStyle = 'rgba(230,236,240,.7)'; g.lineWidth = 1.5; g.beginPath(); g.arc(x - 14, y, 4, -1, 1); g.stroke(); g.restore(); return; }
  g.fillStyle = 'rgba(0,0,0,.22)'; const xs = P.map(q => q[0]), ys = P.map(q => q[1]); g.beginPath(); g.ellipse((Math.min(...xs) + Math.max(...xs)) / 2 + 3, Math.max(...ys) + 2, (Math.max(...xs) - Math.min(...xs)) / 2, 3, 0, 0, 7); g.fill();
  if (M.stone) { const sk = TQ_SKIN[m] || TQ_SKIN.find; g.fillStyle = p.shape === 'flake' ? sk[1] : F ? F.col : sk[0]; path(); g.fill(); g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 1; g.stroke();
    if (p.shape !== 'flake') { g.save(); path(); g.clip(); g.fillStyle = 'rgba(255,255,255,.13)'; g.beginPath(); g.ellipse(x - 6, y - 6, 14, 6, a - .2, 0, 7); g.fill();
      for (const sc of p.scars || []) { const [qx, qy] = tqRot([sc], a, x, y)[0]; g.fillStyle = sk[1]; g.beginPath(); g.ellipse(qx, qy, 8, 6, 0, 0, 7); g.fill(); }
      if (p.shape === 'half' || p.shape === 'chunk') { g.fillStyle = sk[1]; const q = tqRot([[-2, -40], [3, -40], [3, 40], [-2, 40]], a, x, y); g.beginPath(); q.forEach(([px, py], k) => k ? g.lineTo(px, py) : g.moveTo(px, py)); g.fill(); } g.restore(); }
    if (p.edge > .2) { g.strokeStyle = `rgba(255,255,255,${.25 + .5 * p.edge})`; g.lineWidth = 1.2; path(); g.stroke(); } }
  else if (M.wood) { g.fillStyle = m === 'pole' ? '#8a6a42' : '#7b5a3a'; path(); g.fill(); g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 1; g.stroke(); const e = tqRot([[-Math.min(220, p.len * 145) / 2, 0]], a, x, y)[0]; g.fillStyle = '#d8b884'; g.beginPath(); g.ellipse(e[0], e[1], 1.5, m === 'pole' ? 4.5 : 3.5, a, 0, 7); g.fill();
    if (p.notch) { const n = tqRot([[p.notchAt * Math.min(220, p.len * 145) / 2, -3.5]], a, x, y)[0]; g.fillStyle = '#2a1c10'; g.beginPath(); g.moveTo(n[0] - 4, n[1]); g.lineTo(n[0], n[1] + 3 * p.notch + 1); g.lineTo(n[0] + 4, n[1]); g.fill(); } }
  else if (m === 'root') { g.fillStyle = p.smash >= 2 ? '#e8d8b0' : p.smash ? '#b08a58' : '#a07a4a'; path(); g.fill(); if (p.juice) { g.fillStyle = 'rgba(216,192,112,.8)'; g.beginPath(); g.ellipse(x + 30, Math.max(...ys) + 2, 18, 4, 0, 0, 7); g.fill(); } }
  else if (m === 'fungus' && p.powder) { g.fillStyle = '#9a7a58'; path(); g.fill(); for (let k = 0; k < 18; k++) { g.fillStyle = k % 2 ? '#c4a27a' : '#6e5640'; const q = P[0], z = hash2(k, 4, 9), w = Math.max(...P.map(v => v[0])) - Math.min(...P.map(v => v[0])); g.fillRect(Math.min(...P.map(v => v[0])) + 6 + z * (w - 12), Math.max(...P.map(v => v[1])) - 3 - hash2(k, 5, 9) * 6, 2, 2); } }
  else if (m === 'fungus') { g.fillStyle = '#7a6248'; path(); g.fill(); g.strokeStyle = '#5e4a36'; g.lineWidth = 1.5; for (let k = 1; k < 4; k++) { g.beginPath(); g.ellipse(x, y + 12, 22 - k * 5, 24 - k * 6, a, Math.PI, 0); g.stroke(); } }
  else if (m === 'grass' || m === 'bark') { g.save(); path(); g.clip(); g.fillStyle = m === 'grass' ? '#a89050' : '#6e5038'; path(); g.fill(); for (let k = 0; k < 14; k++) { g.strokeStyle = m === 'grass' ? (k % 2 ? '#d6be76' : '#b89a50') : '#8a6a4a'; g.lineWidth = m === 'grass' ? 1.5 : 2.5; const q = tqRot([[-36, -6 + k * .9], [36, -5 + k * .85]], a, x, y); g.beginPath(); g.moveTo(q[0][0], q[0][1]); g.quadraticCurveTo(x, y - 4 + hash2(k, 2, 3) * 8, q[1][0], q[1][1]); g.stroke(); } g.restore(); }
  else { g.fillStyle = F ? F.col : '#999'; path(); g.fill(); }
  if (p.flame) tqFlame(g, x, Math.min(...ys) + 4, .8); else if ((p.heat || 0) > .15 || p.ember) { const h = p.heat || (p.ember ? 1.2 : 0); g.save(); g.globalAlpha = clamp(h / 2, .12, 1); g.translate(x, (Math.min(...ys) + Math.max(...ys)) / 2); g.scale(.45 + .35 * Math.min(1.5, h), .45 + .35 * Math.min(1.5, h)); tqGlow(g, 0, 0, h >= 1 ? 1 : .3); g.restore(); }
  g.restore(); }
function tqArrow(g, x, y, dx, dy, w, col) { const L = Math.hypot(dx, dy); if (L < 1) return; const ux = dx / L, uy = dy / L; g.strokeStyle = col; g.fillStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + dx - ux * w * 2, y + dy - uy * w * 2); g.stroke();
  g.beginPath(); g.moveTo(x + dx, y + dy); g.lineTo(x + dx - ux * (8 + w * 2) - uy * (5 + w), y + dy - uy * (8 + w * 2) + ux * (5 + w)); g.lineTo(x + dx - ux * (8 + w * 2) + uy * (5 + w), y + dy - uy * (8 + w * 2) - ux * (5 + w)); g.closePath(); g.fill(); }
// how strong an arrow is: 0..1 along its scale, and 1-3 marks (light, medium, hard)
// move: length is speed (hit energy grows with its square); press: full strength at 54 scene px (tech.js: P = min(3, L/30))
function tqForce(kind, L) { const f = kind === 'press' ? Math.min(1, L / 54) : Math.min(1, L / 160); return { f, lvl: f < .38 ? 1 : f < .72 ? 2 : 3 }; }
function tqForceArrow(g, x, y, dx, dy, kind) { const L = Math.hypot(dx, dy); if (L < 1) return; const { f, lvl } = tqForce(kind, L);
  const col = `rgb(${Math.round(242 - 22 * f)},${Math.round(196 - 140 * f)},${Math.round(70 - 30 * f)})`, w = kind === 'press' ? 4 + 5 * f : 1.8 + 2.8 * f;
  tqArrow(g, x, y, dx, dy, w, col); const ux = dx / L, uy = dy / L; g.save(); g.strokeStyle = '#fff3dc'; g.lineWidth = 2; g.lineCap = 'round';
  for (let k = 0; k < lvl; k++) { const t = Math.min(L * .45, 14 + k * 7), cx = x + ux * t, cy = y + uy * t, h = w / 2 + 4; g.beginPath(); g.moveTo(cx - uy * h - ux * 3, cy + ux * h - uy * 3); g.lineTo(cx, cy); g.lineTo(cx + uy * h - ux * 3, cy - ux * h - uy * 3); g.stroke(); }
  g.restore(); }
function tqLoops(g, x, y, n) { const k = Math.min(5, Math.abs(n)), dir = Math.sign(n) || 1; g.strokeStyle = '#8fd07a'; g.lineWidth = 2; for (let j = 0; j < Math.ceil(k); j++) { g.beginPath(); g.ellipse(x, y, 16 + j * 4, 6 + j * 1.5, 0, .4, 5.9, dir < 0); g.stroke(); }
  const r = 16 + (Math.ceil(k) - 1) * 4, ex = x + Math.cos(dir < 0 ? .4 : 5.9) * r, ey = y + Math.sin(dir < 0 ? .4 : 5.9) * (6 + (Math.ceil(k) - 1) * 1.5); g.fillStyle = '#8fd07a'; g.beginPath(); g.arc(ex, ey, 3.5, 0, 7); g.fill(); }
function tqModeIcon(g, m, x, y, s) { g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = '#efe6d0'; g.fillStyle = '#efe6d0'; g.lineWidth = 2; g.lineCap = 'round'; g.lineJoin = 'round';
  if (m === 'place') { g.beginPath(); g.moveTo(-6, 10); g.lineTo(-6, -4); g.lineTo(-3, -10); g.lineTo(0, -4); g.lineTo(3, -10); g.lineTo(6, -4); g.lineTo(6, 10); g.closePath(); g.stroke(); }
  else if (m === 'move') tqArrow(g, -11, 6, 22, -12, 2.5, '#f2a43a');
  else if (m === 'turn') tqLoops(g, 0, 0, 1.5);
  else if (m === 'press') { tqArrow(g, 0, -11, 0, 16, 5, '#e07a3a'); g.strokeStyle = '#efe6d0'; g.beginPath(); g.moveTo(-10, 10); g.lineTo(10, 10); g.stroke(); }
  else if (m === 'spin') { g.beginPath(); g.arc(0, 0, 9, -2.6, 1.9); g.stroke(); g.beginPath(); g.moveTo(-4, 9); g.lineTo(-10, 6); g.lineTo(-4, 2); g.stroke(); }
  else if (m === 'hold') tqHand(g, 0, 0, 1.1, '#efe6d0');
  else if (m === 'blow') { for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(-8 + k * 8, 0, 6 - k * 1.5, Math.PI * .7, Math.PI * 2.2); g.stroke(); } tqArrow(g, 4, 8, 10, 0, 2, '#efe6d0'); }
  else if (m === 'erase') { g.beginPath(); g.moveTo(-8, -8); g.lineTo(8, 8); g.moveTo(8, -8); g.lineTo(-8, 8); g.stroke(); }
  g.restore(); }
function tqBg(g, place) { const bg = g.createLinearGradient(0, 0, 0, TQ_PH); bg.addColorStop(0, '#2a3229'); bg.addColorStop(1, '#3a3226'); g.fillStyle = bg; g.fillRect(0, 0, TQ_PW, TQ_PH);
  g.fillStyle = '#4a3d2c'; g.fillRect(0, TQ_GY, TQ_PW, TQ_PH - TQ_GY); for (let k = 0; k < 40; k++) { g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(hash2(k, 1, 5) * TQ_PW, TQ_GY + 3 + hash2(k, 2, 5) * 20, 3, 2); }
  if (place === 'stone') { const S = TQ_SLAB; g.fillStyle = '#6e695e'; g.beginPath(); g.moveTo(S.x0, S.y + 6); g.lineTo(S.x0 + 14, S.y); g.lineTo(S.x1 - 14, S.y); g.lineTo(S.x1, S.y + 6); g.lineTo(S.x1, TQ_GY + 2); g.lineTo(S.x0, TQ_GY + 2); g.closePath(); g.fill(); g.fillStyle = '#878175'; g.fillRect(S.x0 + 14, S.y, S.x1 - S.x0 - 28, 3); } }
// one picture: the scene as placed (with its motions), or a frame of it being played
function tqPanel(cv, t, i, r, view) {
  const st = t.steps[i], dpr = (devicePixelRatio || 1) * TQ_Z; if (cv.width !== Math.round(TQ_PW * dpr)) { cv.width = Math.round(TQ_PW * dpr); cv.height = Math.round(TQ_PH * dpr); } const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); tqBg(g, t.place);
  const frame = view && view.f != null ? r.frames[Math.min(view.f, r.frames.length - 1)] : null, after = view && view.after, firstEv = r && r.ev.length ? Math.min(...r.ev.map(e => e.f)) : 99;
  if (after && r) { for (const o of r.end) { const p = r.post[o.ref]; if (p) tqBody(g, p, o.x, o.y, o.a); } }
  else st.objs.forEach((o, k) => { const pre = view && view.fresh ? {} : (r && r.pre) || {}, at = r ? tqChangeAt(r, o.ref) : 99, p0 = (frame && view.f >= at ? r.post : pre)[o.ref] || tqFresh(o.ref, true, () => .5);
    let p = p0; if (frame && r) { const b0 = pre[o.ref] || {}, hs = r.ev.filter(e => e.k === 'heat' && e.on === o.ref && e.f <= view.f), fl = r.ev.some(e => e.k === 'flame' && e.on === o.ref && e.f <= view.f), h = hs.length ? hs[hs.length - 1].h : b0.heat || 0; // warmth, glow and flame come when their own moment comes
      p = Object.assign({}, p0, { heat: h, ember: h >= 1 ? 1 : 0, flame: fl || b0.flame ? 1 : 0, burnt: fl ? p0.burnt : b0.burnt }); } const pos = frame && frame[k] ? frame[k] : [o.x, o.y, o.a || 0]; tqBody(g, p, pos[0], pos[1], pos[2]);
    if (!frame) { if (o.hold && o.ref !== 'air') tqHand(g, o.x + 4, o.y - 26, .9, 'rgba(239,230,208,.85)'); if (o.mv) tqForceArrow(g, o.x, o.y, o.mv.dx, o.mv.dy, 'move'); if (o.pr) tqForceArrow(g, o.x, o.y, o.pr.dx * .6, o.pr.dy * .6, 'press'); if (o.tn) tqLoops(g, o.x, o.y, o.tn); } });
  if (frame && r) { // things that came off, and what flies
    for (const nb of r.born) { const e = r.ev.find(x => x.k === 'flake' || x.k === 'split' || x.k === 'snap'); if (!e || view.f < e.f) continue; const q = Math.min(1, (view.f - e.f) / 10); tqBody(g, nb.p, e.x + (nb.x - e.x) * q, e.y + (nb.y - e.y) * q - Math.sin(q * Math.PI) * 30, nb.a * q); }
    for (const e of r.ev) { const q = view.f - e.f; if (q < 0) continue;
      if (e.k === 'spark' && q < 30) { const k = Math.min(e.path.length - 1, Math.floor(q * 1.6)); for (let j = Math.max(0, k - 3); j <= k; j++) { g.fillStyle = `rgba(255,${200 + j * 2},110,${(j - k + 4) / 4})`; g.beginPath(); g.arc(e.path[j][0], e.path[j][1], 1.8, 0, 7); g.fill(); } }
      if ((e.k === 'hit' || e.k === 'bruise') && q < 6) { g.strokeStyle = `rgba(255,255,255,${1 - q / 6})`; g.lineWidth = 2; g.beginPath(); g.arc(e.x, e.y, 4 + q * 3, 0, 7); g.stroke(); }
      if (e.k === 'dust' && e.x != null && q < 20) for (let k = 0; k < 10; k++) { g.fillStyle = `rgba(196,162,122,${1 - q / 20})`; g.fillRect(e.x + (hash2(k, 7, 9) - .5) * 5 * q, e.y - q * .6 + q * q * .04 * hash2(k, 8, 9), 2.5, 2.5); }
      if ((e.k === 'grit' || e.k === 'shave') && q < 16) for (let k = 0; k < 8; k++) { g.fillStyle = e.k === 'shave' ? '#d8b884' : '#c2bcae'; g.fillRect(e.x + (hash2(k, 5, 9) - .5) * 4 * q, e.y + q * q * .3 * hash2(k, 6, 9), 2.5, 2.5); }
      if ((e.k === 'smoke' || e.k === 'ember') && e.x != null) for (let k = 0; k < 3; k++) { g.strokeStyle = `rgba(200,196,186,${.6 * Math.max(0, 1 - q / 30)})`; g.lineWidth = 3; g.beginPath(); g.moveTo(e.x + k * 5, e.y); g.bezierCurveTo(e.x - 8 + k * 5, e.y - q, e.x + 8 + k * 5, e.y - q * 1.5, e.x + k * 5, e.y - q * 2.2); g.stroke(); }
      if (e.k === 'puff' && q < 26) for (let k = 0; k < 5; k++) { const z = ((q / 26) + k / 5) % 1; g.fillStyle = `rgba(230,236,240,${.45 * (1 - z)})`; g.beginPath(); g.arc(e.x + e.dx * z * 1.3, e.y + e.dy * z * 1.3 + Math.sin(k + z * 6) * 4, 3 + z * 6, 0, 7); g.fill(); } } }
  if (r && r.res && (after || !frame) && view && view.badge) { g.fillStyle = 'rgba(20,26,22,.75)'; g.beginPath(); g.arc(TQ_PW - 22, 22, 17, 0, 7); g.fill(); tqResIcon(g, r.res, TQ_PW - 22, 22, .9); }
  g.fillStyle = 'rgba(239,230,208,.45)'; g.font = 'bold 13px system-ui'; g.fillText(String(i + 1), 8, 18); }
// when a thing changes during the scene: at the event that concerns it (an ember, a flame, dust), else at the first knock it takes, else at the end
function tqChangeAt(r, ref) { const own = r.ev.filter(e => e.on === ref && e.k === 'dust').map(e => e.f); if (own.length) return Math.min(...own);
  const strip = q => q && Object.assign({}, q, { heat: 0, ember: 0, flame: 0, burnt: 0 }), pre = strip(r.pre[ref]), post = strip(r.post[ref]); if (pre && post && JSON.stringify(pre) === JSON.stringify(post)) return 0;
  const hits = r.ev.filter(e => /hit|flake|split|bruise|grit|shave|smash|tock/.test(e.k)).map(e => e.f); return hits.length ? Math.min(...hits) + 1 : TQ_N; }
// where things are, for clicking: their outlines as placed
function tqHitObj(t, i, r, x, y) { const st = t.steps[i]; for (let k = st.objs.length - 1; k >= 0; k--) { const o = st.objs[k], p = (r && r.pre[o.ref]) || tqFresh(o.ref, true, () => .5), P = tqRot(tqShape(p), o.a || 0, o.x, o.y);
  if (tqInside([x, y], P) || Math.hypot(x - o.x, y - o.y) < 12) return o; } return null; }
function tqSettleIn(t, i, r, o) { const st = t.steps[i], polys = tqStatics(t.place).map(s => s.poly).concat(st.objs.filter(q => q !== o && q.ref !== 'air').map(q => tqRot(tqShape((r && r.pre[q.ref]) || tqFresh(q.ref, true, () => .5)), q.a || 0, q.x, q.y)));
  tqSettle(o, tqShape((r && r.pre[o.ref]) || tqFresh(o.ref, true, () => .5)), polys); }
// a thing stays where it is put: if it would fall from there, a hand holds it; close to resting, it settles
function tqPut(t, i, r, o) { if (o.ref === 'air' || o.mv || o.tn || o.pr) return; const y0 = o.y, h = o.hold; o.hold = null; tqSettleIn(t, i, r, o); if (o.y - y0 > 8) { o.y = y0; o.hold = 1; } else if (h && o.y - y0 > 8) o.hold = 1; }
function tqHand(g, x, y, s, col) { g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = col; g.lineWidth = 1.8; g.lineCap = g.lineJoin = 'round'; g.beginPath();
  g.moveTo(-6, 9); g.lineTo(-7, 0); for (let k = 0; k < 4; k++) { const fx = -6 + k * 4; g.lineTo(fx, -9 + Math.abs(k - 1.5) * 1.5); g.lineTo(fx + 3, -9 + Math.abs(k - 1.5) * 1.5); g.lineTo(fx + 3, -2); } g.lineTo(9, 1); g.lineTo(11, -3); g.lineTo(7, 9); g.closePath(); g.stroke(); g.restore(); }
// on a phone there is no drag and drop: a finger drags a ghost of the thing onto the trying place
const tqCap = (el, e) => { try { el.setPointerCapture(e.pointerId); } catch (x) {} };
function tqTouchDrag(el, k) { el.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; const x0 = e.clientX, y0 = e.clientY; let gh = null;
  const mv = ev => { if (!gh && Math.hypot(ev.clientX - x0, ev.clientY - y0) > 10) { gh = el.cloneNode(true); gh.className = 'tqghost ic tqi'; document.body.appendChild(gh); el._dragged = 1; } if (gh) { gh.style.left = ev.clientX + 'px'; gh.style.top = ev.clientY + 'px'; ev.preventDefault(); } };
  const up = ev => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); if (!gh) return; gh.remove(); const Q = ui.tq, r = Q.dropCv && Q.dropCv.getBoundingClientRect();
    if (r && ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom) Q.dropAt(k, ev.clientX, ev.clientY); setTimeout(() => { el._dragged = 0; }, 50); };
  window.addEventListener('pointermove', mv, { passive: false }); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up); }); el.style.touchAction = 'pan-x'; }
function tqNewRef(t, i, k) { if (k === 'air' || k.startsWith('o:')) return k; const st = t.steps[i], used = st.objs.map(o => o.ref); if (!used.includes(k)) return k; let n = 2; while (used.includes(k + '#' + n)) n++; return k + '#' + n; }
// ---------------------------------------------------------------- the drawing: the method as one picture, sketched from what was tried
// The surface follows what the band knows: scratched in the dirt (it fades, so the method lives only in heads),
// or painted on a cave wall once they know paint (it stays there, and whoever comes by can learn from it).
const TQ_DW = 600, TQ_DH = 430, TQ_VW = 168, TQ_VH = 120;
// where each moment sits on the drawing: where the player dragged it, or along a path that winds like a furrow
function tqSpot(t, i) { const st = t.steps[i]; if (st.at) return st.at; const cols = 3, r = Math.floor(i / cols), c = r % 2 ? cols - 1 - i % cols : i % cols; return [18 + TQ_VW / 2 + c * (TQ_VW + 30), 22 + TQ_VH / 2 + r * (TQ_VH + 34)]; }
function tqInk(surf, fade) { const a = 1 - .85 * fade; return surf === 'wall' ? { line: `rgba(168,67,42,${.9 * a})`, dark: `rgba(42,36,32,${.85 * a})`, fill: `rgba(168,67,42,${.18 * a})`, hi: null, a } : { line: `rgba(52,36,22,${.95 * a})`, dark: `rgba(40,28,18,${.9 * a})`, fill: `rgba(40,28,18,${.12 * a})`, hi: `rgba(214,184,138,${.45 * a})`, a }; }
function tqSurfaceBg(g, surf) { g.save(); if (surf === 'wall') { const gr = g.createLinearGradient(0, 0, 0, TQ_DH); gr.addColorStop(0, '#8d8476'); gr.addColorStop(1, '#6f665a'); g.fillStyle = gr; g.fillRect(0, 0, TQ_DW, TQ_DH);
    for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(${hash2(k, 1, 7) < .5 ? '255,250,240' : '30,26,22'},${.025 + .03 * hash2(k, 2, 7)})`; g.beginPath(); g.ellipse(hash2(k, 3, 7) * TQ_DW, hash2(k, 4, 7) * TQ_DH, 20 + 60 * hash2(k, 5, 7), 10 + 30 * hash2(k, 6, 7), hash2(k, 8, 7) * 3, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(30,26,22,.22)'; g.lineWidth = 1; for (let k = 0; k < 4; k++) { let x = hash2(k, 9, 7) * TQ_DW, y = hash2(k, 10, 7) * TQ_DH; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 6; j++) { x += (hash2(k, j, 11) - .5) * 40; y += 8 + hash2(k, j, 12) * 14; g.lineTo(x, y); } g.stroke(); } }
  else { const gr = g.createLinearGradient(0, 0, 0, TQ_DH); gr.addColorStop(0, '#8a6f4e'); gr.addColorStop(1, '#76603f'); g.fillStyle = gr; g.fillRect(0, 0, TQ_DW, TQ_DH);
    for (let k = 0; k < 700; k++) { g.fillStyle = hash2(k, 1, 3) < .5 ? 'rgba(60,44,28,.35)' : 'rgba(210,186,150,.3)'; g.fillRect(hash2(k, 2, 3) * TQ_DW, hash2(k, 3, 3) * TQ_DH, 1 + hash2(k, 4, 3) * 2, 1 + hash2(k, 5, 3) * 1.5); }
    for (let k = 0; k < 9; k++) { g.fillStyle = 'rgba(150,140,120,.55)'; g.beginPath(); g.ellipse(hash2(k, 6, 3) * TQ_DW, hash2(k, 7, 3) * TQ_DH, 2 + 3 * hash2(k, 8, 3), 1.5 + 2 * hash2(k, 9, 3), 0, 0, 7); g.fill(); } }
  g.restore(); }
// a wobbly hand-drawn line through points; scratched lines get a pale lip beside the groove
function tqScratch(g, pts, ink, w, closed, col, seed) { const go = (dx, dy, c, lw) => { g.strokeStyle = c; g.lineWidth = lw; g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], k) => { const jx = (hash2(k, seed, 21) - .5) * 1.6, jy = (hash2(k, seed, 22) - .5) * 1.6; k ? g.lineTo(x + jx + dx, y + jy + dy) : g.moveTo(x + jx + dx, y + jy + dy); }); if (closed) g.closePath(); g.stroke(); };
  if (ink.hi) go(1.2, 1.2, ink.hi, w * .8); go(0, 0, col || ink.line, w); }
function tqSketchThing(g, p, x, y, a, s, ink, seed) { if (p.mat === 'air') { for (let k = 0; k < 3; k++) { g.strokeStyle = ink.line; g.lineWidth = 1.6; g.beginPath(); g.arc(x - 8 * s + k * 8 * s, y, (6 - k) * s, Math.PI * .8, Math.PI * 2.1); g.stroke(); } return; }
  const P = tqRot(tqShape(p), a, 0, 0).map(([px, py]) => [x + px * s, y + py * s]); g.fillStyle = ink.fill; g.beginPath(); P.forEach(([px, py], k) => k ? g.lineTo(px, py) : g.moveTo(px, py)); g.closePath(); g.fill(); tqScratch(g, P, ink, 2, true, null, seed);
  const M = TQ_MAT[p.mat] || {}; // a few marks that say what it is
  if (p.mat === 'pyrite') for (let k = 0; k < 4; k++) { g.fillStyle = ink.line; g.fillRect(x + (hash2(k, seed, 5) - .5) * 14 * s, y + (hash2(k, seed, 6) - .5) * 10 * s, 2, 2); }
  else if (p.mat === 'flint') tqScratch(g, [[x - 10 * s, y - 4 * s], [x + 2 * s, y + 2 * s], [x + 12 * s, y - 2 * s]], ink, 1.2, false, null, seed + 1);
  else if (p.mat === 'fungus' && p.powder) for (let k = 0; k < 6; k++) { g.fillStyle = ink.line; g.fillRect(x + (hash2(k, seed, 5) - .5) * 30 * s, y + 4 * s + hash2(k, seed, 6) * 6 * s, 2, 2); }
  else if (p.mat === 'fungus') for (let k = 1; k < 3; k++) { g.strokeStyle = ink.line; g.lineWidth = 1.2; g.beginPath(); g.ellipse(x, y + 10 * s, (22 - k * 6) * s, (22 - k * 6) * s * .9, a, Math.PI, 0); g.stroke(); }
  else if (p.mat === 'grass' || p.mat === 'bark') for (let k = 0; k < 4; k++) tqScratch(g, [[x - 26 * s, y - 3 * s + k * 2 * s], [x + 26 * s, y - 2 * s + k * 2 * s]], ink, 1, false, null, seed + k);
  else if (M.wood && p.point > .3) { const e = tqRot([[Math.min(220, p.len * 145) / 2, 0]], a, 0, 0)[0]; g.fillStyle = ink.line; g.beginPath(); g.arc(x + e[0] * s, y + e[1] * s, 2.5, 0, 7); g.fill(); }
  if (p.ember || p.flame) { g.fillStyle = 'rgba(255,140,40,.9)'; g.beginPath(); g.arc(x, y - 6 * s, 4, 0, 7); g.fill(); } }
function tqSketchArrow(g, x, y, dx, dy, ink, w, col) { const L = Math.hypot(dx, dy); if (L < 2) return; const ux = dx / L, uy = dy / L, h = 5 + w * 1.5;
  tqScratch(g, [[x, y], [x + dx * .5 + uy * 2, y + dy * .5 - ux * 2], [x + dx, y + dy]], ink, w, false, col, 7);
  tqScratch(g, [[x + dx - ux * h - uy * h * .7, y + dy - uy * h + ux * h * .7], [x + dx, y + dy], [x + dx - ux * h + uy * h * .7, y + dy - uy * h - ux * h * .7]], ink, w, false, col, 8); }
// one moment of the method, drawn small: the things where they start, and the motions on them
function tqVignette(g, t, i, r, cx, cy, ink) { const st = t.steps[i]; if (!st.objs.length) { tqScratch(g, [[cx - 14, cy], [cx + 14, cy]], ink, 1.5, false, null, i); return; }
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const grow = (x, y) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); };
  for (const o of st.objs) { grow(o.x - 30, o.y - (o.hold ? 48 : 24)); grow(o.x + 30, o.y + 18); if (o.mv) grow(o.x + o.mv.dx, o.y + o.mv.dy); if (o.pr) grow(o.x + o.pr.dx * .6, o.y + o.pr.dy * .6); }
  const s = Math.min(TQ_VW / (x1 - x0), TQ_VH / (y1 - y0), .85), mx = (x0 + x1) / 2, my = (y0 + y1) / 2, X = x => cx + (x - mx) * s, Y = y => cy + (y - my) * s;
  const ground = TQ_GY - 4; if (ground < y1 + 10) tqScratch(g, [[X(x0) - 4, Y(ground) + 4], [X(x1) + 4, Y(ground) + 4]], ink, 1, false, ink.dark, i + 40);
  st.objs.forEach((o, k) => { const p = (r && r.pre[o.ref]) || tqFresh(o.ref, true, () => .5); tqSketchThing(g, p, X(o.x), Y(o.y), o.a || 0, s, ink, i * 10 + k); if (o.hold && o.ref !== 'air') tqHand(g, X(o.x) + 3, Y(o.y) - 22 * s - 6, .7, ink.dark); });
  st.objs.forEach(o => { if (o.mv) { const f = tqForce('move', Math.hypot(o.mv.dx, o.mv.dy)); tqSketchArrow(g, X(o.x), Y(o.y), o.mv.dx * s, o.mv.dy * s, ink, 1.5 + f.lvl * .8, ink.dark); }
    if (o.pr) { const f = tqForce('press', Math.hypot(o.pr.dx, o.pr.dy) * .6); tqSketchArrow(g, X(o.x), Y(o.y), o.pr.dx * .6 * s, o.pr.dy * .6 * s, ink, 2.5 + f.lvl * 1.4, ink.dark); }
    if (o.tn) { g.strokeStyle = ink.dark; g.lineWidth = 1.8; for (let j = 0; j < Math.min(3, Math.ceil(Math.abs(o.tn))); j++) { g.beginPath(); g.ellipse(X(o.x), Y(o.y), 12 + j * 4, 4 + j * 1.2, 0, .4, 5.9, o.tn < 0); g.stroke(); } } }); }
function tqDrawing(cv, t, out, hi, seen) { seen = seen || tqSeen(t); const dpr = devicePixelRatio || 1; if (cv.width !== TQ_DW * dpr) { cv.width = TQ_DW * dpr; cv.height = TQ_DH * dpr; } const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const b = R.band, surf = tqSurface(t), ink = tqInk(surf, tqFade(R, b, t)); tqSurfaceBg(g, surf);
  const n = t.steps.length, at = t.steps.map((_, i) => tqSpot(t, i));
  for (let i = 0; i < n; i++) { const [x, y] = at[i], r = out.log[i], nx = i + 1 < n ? at[i + 1] : [x + TQ_VW / 2 + 46, y]; // the path to what comes next, with what happened on it
    const ax = x + (nx[0] > x ? TQ_VW / 2 + 4 : nx[0] < x ? -TQ_VW / 2 - 4 : 0), ay = y + (nx[0] === x ? TQ_VH / 2 + 4 : 0), bx = nx[0] + (i + 1 < n ? (nx[0] > x ? -TQ_VW / 2 - 4 : nx[0] < x ? TQ_VW / 2 + 4 : 0) : 0), by = nx[1] + (i + 1 < n && nx[0] === x ? -TQ_VH / 2 - 4 : 0);
    const mxp = (ax + bx) / 2, myp = (ay + by) / 2 - 10; tqScratch(g, [[ax, ay], [mxp, myp], [bx, by]], ink, 1.6, false, null, 90 + i); const L = Math.hypot(bx - mxp, by - myp) || 1, ux = (bx - mxp) / L, uy = (by - myp) / L;
    tqScratch(g, [[bx - ux * 7 - uy * 5, by - uy * 7 + ux * 5], [bx, by], [bx - ux * 7 + uy * 5, by - uy * 7 - ux * 5]], ink, 1.6, false, null, 95 + i);
    if (r && r.res && seen.has(i)) { g.save(); g.globalAlpha = ink.a; g.fillStyle = surf === 'wall' ? 'rgba(60,52,44,.55)' : 'rgba(40,28,18,.5)'; g.beginPath(); g.arc(mxp, myp, 13, 0, 7); g.fill(); tqResIcon(g, r.res, mxp, myp, .65); g.restore(); } }
  for (let i = 0; i < n; i++) { const [x, y] = at[i]; if (i === hi) { g.strokeStyle = surf === 'wall' ? 'rgba(255,240,200,.8)' : 'rgba(255,236,190,.75)'; g.lineWidth = 2; g.setLineDash([6, 5]); g.beginPath(); g.ellipse(x, y, TQ_VW / 2 + 8, TQ_VH / 2 + 8, 0, 0, 7); g.stroke(); g.setLineDash([]); }
    tqVignette(g, t, i, tqAllSeenBefore(seen, i) ? out.log[i] : null, x, y, ink); }
  const all = n && tqAllSeenBefore(seen, n);
  if (all && out.fire) { const [x, y] = at[n - 1]; g.save(); g.globalAlpha = ink.a; tqFlame(g, x + TQ_VW / 2 + 60, y + 14, .7); g.restore(); }
  else if (all && out.prods.length) { const [x, y] = at[n - 1], p = out.prods[out.prods.length - 1]; tqSketchThing(g, p, x + TQ_VW / 2 + 62, y, p.mat === 'stick' || p.mat === 'pole' ? -.6 : 0, .55, ink, 77); }
  if (tqFar(R, b, t)) { g.fillStyle = 'rgba(20,18,16,.45)'; g.fillRect(0, 0, TQ_DW, TQ_DH); } }
// ---------------------------------------------------------------- the screen
function renderTech() {
  const b = R.band, t = tqCur(b), Q = ui.tq; if (!t) return; Q.mode = Q.mode || 'place';
  const ideal = tqSim(b, t, { ideal: true }); Q.ideal = ideal; const seen = tqSeen(t); const run = Q.run && Q.run.id === t.id && Q.run.v === JSON.stringify(t.steps) ? Q.run.out : null;
  const list = $('tqList'); list.innerHTML = '';
  for (const m of b.techs) { const bt = document.createElement('button'); bt.className = 'tqm' + (m.id === t.id ? ' on' : '') + (m.draft && !m.who ? ' seen' : ''); const cv = document.createElement('canvas'); cv.width = cv.height = 44 * (devicePixelRatio || 1); cv.style.width = cv.style.height = '44px';
    const g = cv.getContext('2d'); g.scale(devicePixelRatio || 1, devicePixelRatio || 1); const o = tqSim(b, m, { ideal: true }), sn = tqSeen(m); if (!tqAllSeenBefore(sn, m.steps.length) || !m.steps.length) o.fire = 0, o.prods = []; if (o.fire) tqFlame(g, 22, 38, .7); else if (o.prods.length) { const p = o.prods[o.prods.length - 1]; g.save(); g.translate(22, 22); g.scale(.5, .5); tqBody(g, p, 0, 0, p.mat === 'stick' || p.mat === 'pole' ? -.6 : 0); g.restore(); } else { g.fillStyle = '#a9a48f'; g.font = 'bold 22px system-ui'; g.textAlign = 'center'; g.fillText('?', 22, 30); }
    const kn = tqKnowers(b, m).length; bt.appendChild(cv); if (kn) bt.insertAdjacentHTML('beforeend', `<i>${'●'.repeat(Math.min(5, kn))}</i>`); bt.title = m.who ? `${m.name || 'a method'}, first done by ${m.who}` : m.seenBy ? `${m.seenBy} saw this happen at work` : 'Not done yet';
    bt.onclick = () => { ui.tq.id = m.id; ui.tq.run = null; renderTech(); }; list.appendChild(bt); }
  const nb = document.createElement('button'); nb.className = 'tqm add'; nb.textContent = '+'; nb.title = 'A new method'; nb.onclick = () => { ui.tq.id = newTech(b, [tqStep()], { place: workPlace(R, b) }).id; ui.tq.run = null; renderTech(); }; list.appendChild(nb);
  // the tools of the hand: place things, draw a move, a turn, a press, or rub out
  const modes = $('tqModes'); modes.innerHTML = ''; for (const m of TQ_MODES) { const x = document.createElement('button'); x.className = Q.mode === m ? 'on' : ''; x.title = { place: 'place and turn things (wheel turns them)', move: 'draw a move: direction and speed', turn: 'draw turns around the thing', press: 'draw a press: which way and how hard', spin: 'turn a thing round: drag around it', hold: 'hold a thing where it is, or let it go', blow: 'blow: drag from where the breath starts', erase: 'rub out a motion, then the hand, then the thing' }[m];
    const c = document.createElement('canvas'); c.width = c.height = 64; c.style.width = c.style.height = '32px'; tqModeIcon(c.getContext('2d'), m, 32, 32, 1.6); x.appendChild(c); x.onclick = () => { Q.mode = m; renderTech(); }; modes.appendChild(x); }
  const strip = $('tqStrip'), shelfEl = $('tqShelf'), botEl = document.querySelector('#tq .tqbot'); if (shelfEl.parentElement !== botEl) botEl.prepend(shelfEl); strip.innerHTML = ''; Q.sel = clamp(Q.sel || 0, 0, Math.max(0, t.steps.length - 1)); const far = tqFar(R, b, t);
  // the drawing: every moment of the method as a small sketch on the ground or the wall, linked by the path of what happens
  const dw = document.createElement('div'); dw.className = 'tqdraw' + (tqSurface(t) === 'wall' ? ' wall' : ''); const cvD = document.createElement('canvas'); cvD.style.width = TQ_DW + 'px'; cvD.style.height = TQ_DH + 'px'; dw.appendChild(cvD); strip.appendChild(dw); Q.cvD = cvD;
  tqDrawing(cvD, t, run || ideal, Q.sel);
  { let dd = null; const atD = e => { const r = cvD.getBoundingClientRect(); return [(e.clientX - r.left) * TQ_DW / r.width, (e.clientY - r.top) * TQ_DH / r.height]; };
    const hitV = ([x, y]) => { for (let i = t.steps.length - 1; i >= 0; i--) { const [vx, vy] = tqSpot(t, i); if (Math.abs(x - vx) < TQ_VW / 2 + 6 && Math.abs(y - vy) < TQ_VH / 2 + 6) return i; } return -1; };
    cvD.addEventListener('pointerdown', e => { const p = atD(e), i = hitV(p); if (i < 0) return; tqCap(cvD, e); const at = tqSpot(t, i); dd = { i, p0: p, at0: at.slice(), moved: 0 }; });
    cvD.addEventListener('pointermove', e => { if (!dd || far) return; const p = atD(e), dx = p[0] - dd.p0[0], dy = p[1] - dd.p0[1]; if (Math.hypot(dx, dy) > 4) dd.moved = 1; if (!dd.moved) return;
      t.steps[dd.i].at = [clamp(Math.round(dd.at0[0] + dx), TQ_VW / 2, TQ_DW - TQ_VW / 2), clamp(Math.round(dd.at0[1] + dy), TQ_VH / 2, TQ_DH - TQ_VH / 2)]; tqDrawing(cvD, t, run || ideal, dd.i); });
    cvD.addEventListener('pointerup', () => { if (!dd) return; const i = dd.i; dd = null; Q.sel = i; renderTech(); }); }
  t.steps.forEach((st, i) => { if (i !== Q.sel) return; const card = document.createElement('div'); card.className = 'tqp' + (Q.sel === i ? ' sel' : ''); const cv = document.createElement('canvas'); cv.style.width = TQ_PW * TQ_Z + 'px'; cv.style.height = TQ_PH * TQ_Z + 'px'; card.appendChild(cv);
    const R0 = (run || ideal).log[i]; tqPanel(cv, t, i, R0, run ? { after: 1, badge: 1 } : { badge: seen.has(i), fresh: !tqAllSeenBefore(seen, i) }); cv.dataset.i = i; cv.classList.add('m-' + Q.mode);
    const tools = document.createElement('div'); tools.className = 'tqtools'; tools.innerHTML = `<button title="watch what happens" data-see>◎</button><button title="copy this picture" data-dup>⧉</button><button title="move left" data-l>◀</button><button title="move right" data-r>▶</button><button title="remove this picture" data-x>✕</button>`;
    tools.querySelector('[data-see]').onclick = () => tqPlay(t, run || ideal, i);
    tools.querySelector('[data-dup]').onclick = () => { t.steps.splice(i + 1, 0, JSON.parse(JSON.stringify(st))); Q.sel = i + 1; tqEdited(t); };
    tools.querySelector('[data-l]').onclick = () => { if (i) { t.steps.splice(i - 1, 0, t.steps.splice(i, 1)[0]); Q.sel = i - 1; tqEdited(t); } };
    tools.querySelector('[data-r]').onclick = () => { if (i < t.steps.length - 1) { t.steps.splice(i + 1, 0, t.steps.splice(i, 1)[0]); Q.sel = i + 1; tqEdited(t); } };
    tools.querySelector('[data-x]').onclick = () => { t.steps.splice(i, 1); Q.sel = Math.max(0, i - 1); tqEdited(t); }; card.appendChild(tools);
    const at = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * TQ_PW / r.width, y: (e.clientY - r.top) * TQ_PH / r.height }; };
    let drag = null; const preR = ideal.log[i];
    const redraw = () => { tqPanel(cv, t, i, preR, { fresh: !tqAllSeenBefore(seen, i) }); tqDrawing(cvD, t, ideal, i); };
    cv.addEventListener('pointerdown', e => { if (e.button !== 0 || far) return; Q.sel = i; const p = at(e); let o = tqHitObj(t, i, preR, p.x, p.y);
      if (Q.mode === 'blow') { if (!o || o.ref !== 'air') { o = { ref: 'air', x: Math.round(p.x), y: Math.round(p.y), a: 0 }; st.objs.push(o); } tqCap(cv, e); if (Q.run) Q.run = null; drag = { o, x0: p.x, y0: p.y, ox: o.x, oy: o.y, blow: 1 }; return; }
      if (!o) return; tqCap(cv, e);
      if (Q.mode === 'erase') { if (o.mv || o.tn || o.pr) { o.mv = o.tn = o.pr = null; if (o.ref === 'air') st.objs.splice(st.objs.indexOf(o), 1); } else if (o.hold) { o.hold = null; tqSettleIn(t, i, preR, o); } else st.objs.splice(st.objs.indexOf(o), 1); return tqEdited(t); }
      if (Q.mode === 'hold') { if (o.ref === 'air') return; o.hold = o.hold ? null : 1; if (!o.hold) tqSettleIn(t, i, preR, o); return tqEdited(t); }
      if (Q.run) Q.run = null; drag = { o, x0: p.x, y0: p.y, ox: o.x, oy: o.y, ang: Math.atan2(p.y - o.y, p.x - o.x), sweep: 0 }; });
    cv.addEventListener('pointermove', e => { if (!drag) return; const p = at(e), o = drag.o;
      if (Q.mode === 'place') { const ox = o.x, oy = o.y; o.x = clamp(drag.ox + p.x - drag.x0, 8, TQ_PW - 8); o.y = clamp(drag.oy + p.y - drag.y0, 8, TQ_GY); if (o.mv) { o.mv.dx = Math.round(o.mv.dx + ox - o.x); o.mv.dy = Math.round(o.mv.dy + oy - o.y); } } // a move keeps aiming at the same place
      else if (Q.mode === 'move' || Q.mode === 'blow') { let dx = p.x - o.x, dy = p.y - o.y; const L = Math.hypot(dx, dy); if (L > 160) { dx *= 160 / L; dy *= 160 / L; } o.mv = { dx: Math.round(dx), dy: Math.round(dy) }; }
      else if (Q.mode === 'press') { let dx = (p.x - o.x) / .6, dy = (p.y - o.y) / .6; const L = Math.hypot(dx, dy); if (L > 90) { dx *= 90 / L; dy *= 90 / L; } o.pr = { dx: Math.round(dx), dy: Math.round(dy) }; }
      else if (Q.mode === 'spin') { const a = Math.atan2(p.y - o.y, p.x - o.x); let d = a - drag.ang; if (d > Math.PI) d -= 6.283; if (d < -Math.PI) d += 6.283; drag.ang = a; o.a = ((o.a || 0) + d) % 6.283; }
      else if (Q.mode === 'turn') { const a = Math.atan2(p.y - o.y, p.x - o.x); let d = a - drag.ang; if (d > Math.PI) d -= 6.283; if (d < -Math.PI) d += 6.283; drag.sweep += d; drag.ang = a; o.tn = Math.round(drag.sweep / 6.283 * 4) / 2 || null; }
      redraw(); });
    cv.addEventListener('pointerup', () => { if (!drag) return; const o = drag.o; drag = null; if (o.ref === 'air' && (!o.mv || Math.hypot(o.mv.dx, o.mv.dy) < 8)) { st.objs.splice(st.objs.indexOf(o), 1); return tqEdited(t); }
      if (Q.mode === 'place') tqPut(t, i, preR, o);
      if (Q.mode === 'spin' && !o.mv && !o.tn && !o.pr && !o.hold) tqSettleIn(t, i, preR, o);
      if (o.mv && Math.hypot(o.mv.dx, o.mv.dy) < 8) o.mv = null; if (o.pr && Math.hypot(o.pr.dx, o.pr.dy) < 10) o.pr = null; if (o.tn) o.tn = clamp(o.tn, -12, 12);
      tqEdited(t); });
    cv.addEventListener('wheel', e => { if (far) return; const p = at(e), o = tqHitObj(t, i, preR, p.x, p.y); if (!o) return; e.preventDefault(); o.a = ((o.a || 0) + Math.sign(e.deltaY) * .13) % 6.283; if (!o.mv && !o.tn && !o.pr && !o.hold) tqSettleIn(t, i, preR, o); Q.run = null; redraw(); clearTimeout(cv._w); cv._w = setTimeout(() => tqEdited(t), 350); }, { passive: false });
    cv.addEventListener('dragover', e => { e.preventDefault(); card.classList.add('drop'); }); cv.addEventListener('dragleave', () => card.classList.remove('drop'));
    Q.dropAt = (k, cx, cy) => { if (far || !k) return; const p = at({ clientX: cx, clientY: cy }), o = { ref: tqNewRef(t, i, k), x: p.x, y: Math.min(p.y, TQ_GY - 4), a: 0 }; st.objs.push(o); if (k !== 'air') tqPut(t, i, preR, o); Q.sel = i; tqEdited(t); }; Q.dropCv = cv;
    cv.addEventListener('drop', e => { e.preventDefault(); card.classList.remove('drop'); if (far) return; const k = e.dataTransfer.getData('text/plain'); if (!k) return; const p = at(e), o = { ref: tqNewRef(t, i, k), x: p.x, y: Math.min(p.y, TQ_GY - 4), a: 0 }; st.objs.push(o); if (k !== 'air') tqPut(t, i, preR, o); Q.sel = i; tqEdited(t); });
    strip.appendChild(card); });
  const add = document.createElement('button'); add.className = 'tqadd'; add.textContent = '+'; add.title = 'what comes next: it starts where the last one ended'; add.disabled = far; add.onclick = () => { const last = ideal.log[ideal.log.length - 1];
    t.steps.push({ objs: last ? last.end.filter(o => o.ref !== 'air').map(o => ({ ref: o.ref, x: Math.round(o.x), y: Math.round(o.y), a: +o.a.toFixed(3) })) : [] }); Q.sel = t.steps.length - 1; tqEdited(t); }; strip.querySelector('.tqp').after(add); if (matchMedia('(max-width:900px)').matches) add.before(shelfEl); // on a phone the shelf sits right under the trying place
  // the heaps, things that came off in earlier pictures, and a puff of air
  const shelf = $('tqShelf'); shelf.innerHTML = ''; const outs = []; ideal.log.forEach(r => r.born.forEach(nb => outs.push(nb.p)));
  for (const k of tqShelf(b).concat(outs.map(p => p.id))) { const el = document.createElement('button'); el.className = 'ic tqi'; const c = document.createElement('canvas'); c.width = c.height = 84; c.style.width = c.style.height = '42px'; const g = c.getContext('2d'); g.scale(2, 2);
    if (k === 'air' || k.startsWith('o:')) { const p = k === 'air' ? { mat: 'air', shape: 'whole', id: 'air' } : outs.find(q => q.id === k); g.translate(21, 21); g.scale(.55, .55); tqBody(g, p, 0, 0, 0); el.appendChild(c); el.title = k === 'air' ? 'a puff of air: draw a move on it to blow' : `what came off in picture ${k.slice(2).split('.')[0] * 1 + 1}`; if (k !== 'air') el.insertAdjacentHTML('beforeend', `<b>${k.slice(2).split('.')[0] * 1 + 1}</b>`); }
    else { const n = tqHave(b, k); el.appendChild(iconCanvas(k, 42, n < 1)); el.insertAdjacentHTML('beforeend', `<b>${n}</b>`); el.title = itemName(k); }
    makeDraggable(el, k); tqTouchDrag(el, k); el.onclick = () => { if (el._dragged) { el._dragged = 0; return; } const i = Math.min(Q.sel || 0, t.steps.length - 1); if (i < 0 || far) return; const o = { ref: tqNewRef(t, i, k), x: 60 + (t.steps[i].objs.length * 47) % 220, y: 40, a: 0 }; t.steps[i].objs.push(o); tqSettleIn(t, i, ideal.log[i], o); tqEdited(t); }; shelf.appendChild(el); }
  const who = $('tqWho'); who.innerHTML = ''; const ad = b.people.filter(p => p.age >= 12); if (!ad.some(p => p.id === Q.pid)) Q.pid = (tqKnowers(b, t)[0] || ad.slice().sort((x, y) => (y.apt ? y.apt.hands : 0) - (x.apt ? x.apt.hands : 0))[0] || {}).id;
  for (const p of ad) { const sk = skillOf(p, 'tq:' + t.id), el = document.createElement('button'); el.className = 'tqf' + (p.id === Q.pid ? ' on' : ''); const c = document.createElement('canvas'); c.width = c.height = 88; c.style.width = c.style.height = '44px'; drawFace(c, p);
    const g = c.getContext('2d'); g.lineWidth = 6; g.strokeStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(44, 44, 40, 0, 7); g.stroke(); if (sk > 0) { g.strokeStyle = sk >= .15 ? '#f2a43a' : '#8a8676'; g.beginPath(); g.arc(44, 44, 40, -Math.PI / 2, -Math.PI / 2 + 6.283 * sk); g.stroke(); }
    el.appendChild(c); el.insertAdjacentHTML('beforeend', `<i>${'•'.repeat(tqTriesLeft(R, b, p))}</i>`); el.title = `${nameOf(R, p)}${sk >= .15 ? ' knows this' : sk > 0 ? ' has tried this' : ''}`; el.onclick = () => { Q.pid = p.id; renderTech(); }; who.appendChild(el); }
  const okStone = tqPlaceOk(R, b, 'stone'); $('tqGround').classList.toggle('on', t.place !== 'stone'); $('tqStone').classList.toggle('on', t.place === 'stone'); $('tqStone').disabled = !okStone; $('tqStone').title = okStone ? 'on a big flat stone' : 'no flat stone near camp';
  for (const [id, surf] of [['tqDirt', 'ground'], ['tqWall', 'wall']]) { const bt = $(id); if (bt.dataset.drawn) continue; bt.dataset.drawn = 1; bt.textContent = ''; const c = document.createElement('canvas'); c.width = c.height = 56; c.style.width = c.style.height = '28px'; const g = c.getContext('2d'); g.scale(56 / TQ_DW * 1, 56 / TQ_DH); tqSurfaceBg(g, surf); g.setTransform(1, 0, 0, 1, 0, 0);
    const ink = tqInk(surf, 0); if (surf === 'wall') { g.fillStyle = ink.line; g.beginPath(); g.ellipse(28, 33, 9, 11, 0, 0, 7); g.fill(); for (let k = 0; k < 5; k++) { g.save(); g.translate(28, 30); g.rotate(-1.2 + k * .55); g.fillRect(-2.5, -24, 5, 14); g.restore(); } }
    else tqScratch(g, [[8, 38], [18, 18], [30, 34], [42, 14], [50, 28]], ink, 3, false, null, 3); bt.appendChild(c); }
  const wallOk = tqWallOk(R, b), onWall = tqSurface(t) === 'wall'; $('tqDirt').classList.toggle('on', !onWall); $('tqWall').classList.toggle('on', onWall); $('tqWall').disabled = !onWall && !wallOk;
  $('tqWall').title = onWall ? (far ? 'painted on a cave wall far from here: go back there to change it' : 'painted on the cave wall: it stays, and others can learn from it') : wallOk ? 'paint it on the cave wall: it stays, and others can learn from it' : !(R.cave && R.cave[b.camp]) ? 'only in a cave' : 'nobody has thought of painting on rock yet';
  $('tqDirt').title = onWall ? 'scratch a copy in the dirt here' : 'scratched in the dirt: it fades unless someone keeps it in their head';
  $('tqDirt').onclick = () => { if (!onWall) return; if (far) { const c = newTech(b, JSON.parse(JSON.stringify(t.steps)), { place: t.place, keep: 0, touch: tqDay(R), copyOf: t.id }); ui.tq.id = c.id; } else { t.medium = null; t.wall = null; t.touch = tqDay(R); } tqEdited(t); };
  $('tqWall').onclick = () => { if (onWall || !wallOk) return; t.medium = 'wall'; t.wall = b.camp; tqEdited(t); };
  $('tqGround').onclick = () => { t.place = 'ground'; tqEdited(t); }; $('tqStone').onclick = () => { t.place = 'stone'; tqEdited(t); };
  const P = b.people.find(p => p.id === Q.pid), miss = tqMissing(b, t), tired = P && !tqTriesLeft(R, b, P), placeBad = !tqPlaceOk(R, b, t.place), empty = !t.steps.some(s => s.objs.length);
  $('tqPlay').onclick = () => tqPlay(t, ideal); $('tqPlay').disabled = empty;
  $('tqTry').disabled = !P || !!miss.length || tired || placeBad || empty; $('tqTry').title = miss.length ? 'not enough ' + miss.map(k => itemName(k).toLowerCase()).join(', ') : tired ? `${P ? nameOf(R, P) : ''} has tried enough today` : placeBad ? 'no flat stone near camp' : `${P ? nameOf(R, P) : ''} tries it for real`;
  $('tqTry').onclick = () => { const out = tqTry(R, b, t, Q.pid); if (out.why) return renderTech(); Q.run = { id: t.id, v: JSON.stringify(t.steps), out }; tqPlay(t, out); };
  const prod = $('tqProd'); prod.innerHTML = ''; const known = tqAllSeenBefore(seen, t.steps.length), pr = known ? ideal.prods[ideal.prods.length - 1] : null;
  if (known && ideal.fire) { const c = document.createElement('canvas'); c.width = c.height = 96; c.style.width = c.style.height = '48px'; const g = c.getContext('2d'); g.scale(2, 2); tqFlame(g, 24, 44, .9); prod.appendChild(c); }
  else if (pr) { const c = document.createElement('canvas'); c.width = c.height = 96; c.style.width = c.style.height = '48px'; const g = c.getContext('2d'); g.scale(2, 2); g.translate(24, 24); g.scale(.6, .6); tqBody(g, pr, 0, 0, pr.mat === 'stick' || pr.mat === 'pole' ? -.6 : 0); prod.appendChild(c);
    const gd = tqGood(pr); for (const [cap, sym] of [['cut', 'flake'], ['scrape', 'scrape'], ['chop', 'chop'], ['pound', 'strike'], ['dig', 'dig'], ['pierce', 'point']]) if (gd[cap] > 0) { const r = document.createElement('div'); r.className = 'tqbar'; r.title = cap; r.appendChild(symCanvas(sym, 18)); r.insertAdjacentHTML('beforeend', `<span><i style="width:${Math.min(100, gd[cap])}%"></i></span>`); prod.appendChild(r); }
    const k = document.createElement('div'); k.className = 'tqkeep'; k.innerHTML = `<button data-k="-1" title="fewer">−</button><output title="the makers keep this many">${tqHas(b, t)} / ${t.keep || 0}</output><button data-k="1" title="more">+</button>`;
    k.querySelectorAll('[data-k]').forEach(x => x.onclick = () => { t.keep = Math.max(0, Math.min(20, (t.keep || 0) + +x.dataset.k)); renderTech(); }); prod.appendChild(k); }
  else prod.innerHTML = '<span class="q" title="nothing comes of it yet">?</span>';
}
function clackSound() { try { const ac = window.__tqAC || (window.__tqAC = new AudioContext()), n = ac.createBufferSource(), bf = ac.createBuffer(1, 2400, 48000), d = bf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / 260); n.buffer = bf; const g = ac.createGain(); g.gain.value = .35; const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2400; n.connect(bp).connect(g).connect(ac.destination); n.start(); } catch (e) {} }
// what has been watched since the method was last changed: results stay hidden until then, so nothing shows before it happens
function tqSeen(t) { return t.seenV === JSON.stringify(t.steps) ? new Set(t.seenS || []) : new Set(); }
function tqMarkSeen(t, i) { const v = JSON.stringify(t.steps); if (t.seenV !== v) { t.seenV = v; t.seenS = []; } if (!t.seenS.includes(i)) t.seenS.push(i); }
const tqAllSeenBefore = (seen, i) => { for (let k = 0; k < i; k++) if (!seen.has(k)) return false; return true; };
function tqEdited(t) { t.touch = tqDay(R); ui.tq.run = null; renderTech(); }
// play the strip (or one picture): every frame of the scene, with sparks, chips, smoke and flame
function tqPlay(t, out, only) { if (tqAnim) tqAnim.stop = 1; const cv = document.querySelector('#tqStrip .tqp > canvas'), cvD = ui.tq.cvD; if (!cv) return; const A = tqAnim = { stop: 0 }; let i = only != null ? only : 0, f = 0, last = 0, clacked = {};
  const END = TQ_N + 30; if (cvD) tqDrawing(cvD, t, out, i);
  (function step(now) { if (A.stop || !$('tq').classList.contains('on')) return; if (i >= t.steps.length || (only != null && i > only)) { A.stop = 1; renderTech(); return; }
    if (now - last > 30) { last = now; const r = out.log[i]; if (!r) { i++; f = 0; if (cvD && i < t.steps.length) tqDrawing(cvD, t, out, i); } else { tqPanel(cv, t, i, r, f > TQ_N ? { f: Math.min(f, END), badge: f >= END } : { f }); cv.parentElement.classList.add('play');
      for (const e of r.ev) if (e.f === f && /hit|flake|split|bruise/.test(e.k) && !clacked[i + e.k]) { clacked[i + e.k] = 1; clackSound(); }
      f++; if (f > END) { cv.parentElement.classList.remove('play'); tqMarkSeen(t, i); i++; f = 0; if (cvD) tqDrawing(cvD, t, out, Math.min(i, t.steps.length - 1)); } } }
    requestAnimationFrame(step); })(performance.now()); }
// ---------------------------------------------------------------- the fire box Around the fire
function fireBoxHtml(b) {
  const o = typeof oldClan === 'function' ? oldClan(R) : null, out = !b.fire.lit, made = !!b.known.fireMadeBy, drafts = (b.techs || []).filter(t => t.draft && !t.who);
  if (made && !out) return '';
  let h = `<div class="council cFire"><div class="clab"><span>${out ? 'Get fire back' : 'Fire is burning'}</span><b>${out ? 'no fire' : 'keep it alive'}</b></div>`;
  if (out) {
    if (o) { const why = errandBlock(R, b); h += `<p class="try"><b>Ask the old clan.</b> ${o.fire ? `${errandDays(R, b, o)} days there and back, with food as a gift. ${o.fed < .6 ? 'The drought makes them stingy.' : ''}` : 'They have no fire either.'} ${b.errand ? `<i>On the way: back ${dur(Math.max(0, b.errand.back - R.day))} from now.</i>` : why ? `<small>(${esc(why)})</small>` : `<a href="#" id="cErrand">Send two people</a>`}</p>`; }
    const lit = R.fires && R.fires.length ? R.fires.map(f => f.idx).sort((x, y) => dist(R, b.camp, x) - dist(R, b.camp, y))[0] : -1;
    h += `<p class="try"><b>Fire from the sky.</b> ${lit >= 0 ? `Something is burning ${Math.round(dist(R, b.camp, lit))} tiles to the ${dirName(R, b.camp, lit)}. Right-click it to carry fire home.` : 'Lightning sometimes sets the woods alight on hot summer days. Watch for smoke.'}</p>`;
  } else h += `<p class="note">Keep it fed, and keep it out of the rain: if it dies, you are back to wet ashes. Nobody knows yet how to make fire.</p>`;
  if (!made) h += `<p class="try"><b>Keep your eyes open at work.</b> ${drafts.length ? drafts.map(t => `${esc(t.seenBy)} saw something strange. <a href="#" data-tq="${t.id}">See what happened</a>`).join('<br>') : 'People who knap stone, bore holes and shape wood may see something strange. Put someone to making things.'}</p>`;
  if (made && out) h += `<p class="note">Someone knows how to make fire: they will light it again at dusk.</p>`;
  return h + '</div>';
}
