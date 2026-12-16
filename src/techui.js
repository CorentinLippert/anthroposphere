// ------------------------------------------------------------- the methods screen: a technique drawn as a strip of pictures, no words
// Drag a thing onto a picture: onto the middle it is what is worked, onto the round slot it is what you hold, onto the dish it is what lies under.
// Click the worked thing to choose where. Pick the action and the force below. Play watches it done well; the hand lets someone really try.
const TQ_W = 240, TQ_H = 196, TQ_C = { x: 128, y: 96 }, TQ_TOOL = { x: 38, y: 40 }, TQ_UNDER = { x: 128, y: 170 };
let tqAnim = null;
function openTech(id, place) { if (!R) return; const b = R.band; tqInit(b); ui.tq = ui.tq || { pid: null, sel: 0 };
  if (id != null) ui.tq.id = id; if (!b.techs.some(t => t.id === ui.tq.id)) ui.tq.id = b.techs.length ? b.techs[b.techs.length - 1].id : newTech(b, [tqStep()], { place: workPlace(R, b) }).id;
  if (place) { const t = tqCur(b); if (t && !t.who) t.place = place; }
  if (!$('tq').classList.contains('on')) { ui.wasSpeedT = ui.speed; setSpeed(0); } $('tq').classList.add('on'); renderTech(); }
function closeTech() { $('tq').classList.remove('on'); if (tqAnim) tqAnim.stop = 1; setSpeed(ui.wasSpeedT || 1); refreshPanels(true); }
const tqCur = b => (b.techs || []).find(t => t.id === ui.tq.id);
function tqIconInto(g, k, x, y, s) { if (!k) return; if (k.startsWith('o:')) return tqDrawPiece(g, { shape: 'flake', mat: 'flint', edge: .7 }, x, y, s * .45); const c = iconCanvas(k, s); g.drawImage(c, x - s / 2, y - s / 2, s, s); }
// ---------------------------------------------------------------- drawing
function tqOutline(seed, n) { const pts = []; for (let i = 0; i < n; i++) { const a = i / n * 6.283; pts.push([Math.cos(a) * (1 + (hash2(seed, i, 7) - .5) * .16), Math.sin(a) * (1 + (hash2(seed, i, 9) - .5) * .16)]); } return pts; }
function tqPoly(g, pts, cx, cy, rx, ry) { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(cx + x * rx, cy + y * ry) : g.moveTo(cx + x * rx, cy + y * ry)); g.closePath(); }
const TQ_SKIN = { cobble: ['#9a9488', '#c2bcae'], flint: ['#e4ddcb', '#2d3037'], pyrite: ['#b9a04a', '#d8c070'], find: ['#999', '#bbb'] };
function tqTarget(g, k, st, seed) { // the thing being worked, big, in the middle
  const m = tqMatOf(k), { x: cx, y: cy } = TQ_C, F = k.startsWith('f:') ? FINDS[k.slice(2)] : null;
  g.save(); g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(cx + 6, cy + 30, 60, 12, 0, 0, 7); g.fill();
  if (m === 'stick' || m === 'pole') { const L = m === 'pole' ? 92 : 80, r = m === 'pole' ? 8 : 6, pt = st && st.point ? st.point : 0; g.fillStyle = '#7b5a3a'; g.beginPath(); g.moveTo(cx - L, cy - r); g.lineTo(cx + L - 30 * pt, cy - r); g.lineTo(cx + L + 6 * pt, cy); g.lineTo(cx + L - 30 * pt, cy + r); g.lineTo(cx - L, cy + r); g.closePath(); g.fill();
    g.fillStyle = '#d8b884'; g.beginPath(); g.ellipse(cx - L, cy, 3, r, 0, 0, 7); g.fill(); if (st && st.snap) { g.strokeStyle = '#1b1408'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx - 4, cy - r - 2); g.lineTo(cx + 3, cy); g.lineTo(cx - 3, cy + r + 2); g.stroke(); } }
  else if (m === 'root') { const s = st && st.smash ? [1, .7, .45, .3][st.smash] : 1; g.fillStyle = st && st.smash >= 2 ? '#e8d8b0' : '#a07a4a'; g.beginPath(); g.ellipse(cx, cy + (1 - s) * 18, 70 * (1 + (1 - s) * .3), 16 * s, .1, 0, 7); g.fill(); if (st && st.juice) { g.fillStyle = 'rgba(216,192,112,.8)'; g.beginPath(); g.ellipse(cx + 50, cy + 26, 24, 7, 0, 0, 7); g.fill(); } }
  else if (m === 'fungus') { g.fillStyle = '#7a6248'; g.beginPath(); g.moveTo(cx - 54, cy + 22); g.quadraticCurveTo(cx - 50, cy - 40, cx, cy - 42); g.quadraticCurveTo(cx + 50, cy - 40, cx + 54, cy + 22); g.closePath(); g.fill(); for (let i = 0; i < 4; i++) { g.strokeStyle = '#5e4a36'; g.lineWidth = 2; g.beginPath(); g.ellipse(cx, cy + 22, 50 - i * 10, 50 - i * 12, 0, Math.PI, 0); g.stroke(); } }
  else if (m === 'grass' || m === 'bark') { for (let i = 0; i < 22; i++) { g.strokeStyle = m === 'grass' ? (i % 2 ? '#cbb26a' : '#b89a50') : (i % 2 ? '#8a6a4a' : '#9a7a52'); g.lineWidth = m === 'grass' ? 2 : 5; g.beginPath(); g.moveTo(cx - 60 + hash2(i, 1, 3) * 20, cy + (hash2(i, 2, 3) - .5) * 40); g.quadraticCurveTo(cx, cy + (hash2(i, 4, 3) - .5) * 50, cx + 60 - hash2(i, 5, 3) * 20, cy + (hash2(i, 6, 3) - .5) * 40); g.stroke(); } }
  else { const sk = TQ_SKIN[m] || TQ_SKIN.find, pts = tqOutline(seed, 16), rx = m === 'flint' ? 70 : m === 'pyrite' || m === 'find' ? 48 : 64, ry = m === 'flint' ? 46 : m === 'pyrite' || m === 'find' ? 36 : 44;
    g.fillStyle = F ? F.col : sk[0]; tqPoly(g, pts, cx, cy, rx, ry); g.fill(); g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1.5; g.stroke();
    g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.ellipse(cx - rx * .25, cy - ry * .35, rx * .45, ry * .25, -.2, 0, 7); g.fill();
    if (st && st.scars) for (const sc of st.scars) { g.fillStyle = sk[1]; g.beginPath(); g.ellipse(cx + sc.x * rx * .92, cy + sc.y * ry * .92, 13, 9, Math.atan2(sc.y, sc.x), 0, 7); g.fill(); }
    if (st && st.split) { g.strokeStyle = sk[1]; g.lineWidth = 5; g.beginPath(); g.moveTo(cx + 4, cy - ry - 2); g.lineTo(cx - 4, cy); g.lineTo(cx + 2, cy + ry + 2); g.stroke(); }
    if (st && st.bruise) { g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(cx + st.bruise.x * rx, cy + st.bruise.y * ry, 4, 0, 7); g.fill(); } }
  if (st && st.ember && st.on === 'target') tqGlow(g, cx, cy, 1);
  g.restore(); return { rx: m === 'stick' || m === 'pole' ? 90 : m === 'root' ? 70 : m === 'pyrite' || m === 'find' ? 48 : 68, ry: m === 'stick' || m === 'pole' ? 14 : m === 'root' ? 18 : 44, wood: m === 'stick' || m === 'pole' };
}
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
// the action symbols
function tqActIcon(g, a, x, y, s) { g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = '#efe6d0'; g.fillStyle = '#efe6d0'; g.lineWidth = 2.2; g.lineCap = 'round'; g.lineJoin = 'round';
  if (a === 'hit') { for (let i = 0; i < 8; i++) { const an = i / 8 * 6.283; g.beginPath(); g.moveTo(Math.cos(an) * 4, Math.sin(an) * 4); g.lineTo(Math.cos(an) * (i % 2 ? 8 : 12), Math.sin(an) * (i % 2 ? 8 : 12)); g.stroke(); } }
  else if (a === 'press') { g.beginPath(); g.moveTo(-10, 9); g.lineTo(10, 9); g.stroke(); for (const dx of [-5, 5]) { g.beginPath(); g.moveTo(dx, -11); g.lineTo(dx, 3); g.moveTo(dx - 3, 0); g.lineTo(dx, 4); g.lineTo(dx + 3, 0); g.stroke(); } }
  else if (a === 'scrape') { g.beginPath(); g.moveTo(-12, 4); for (let i = 0; i < 6; i++) g.lineTo(-10 + i * 4.5, i % 2 ? 4 : -4); g.stroke(); g.beginPath(); g.moveTo(-12, 10); g.lineTo(12, 10); g.stroke(); }
  else if (a === 'twirl') { g.beginPath(); g.moveTo(0, -12); g.lineTo(0, 10); g.stroke(); g.beginPath(); g.ellipse(0, -2, 10, 4, 0, .3, 5.6); g.stroke(); g.beginPath(); g.moveTo(9, 0); g.lineTo(11, -4); g.lineTo(6, -3); g.fill(); }
  else if (a === 'blow') { g.beginPath(); g.arc(-8, 0, 4, 0, 7); g.stroke(); for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(-2 + i * 6, (i - 1) * 4, 1.6 + i * .6, 0, 7); g.fill(); } }
  g.restore(); }
function tqForceIcon(g, f, x, y, s) { g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = '#f2a43a'; g.lineWidth = 2.2; g.lineCap = 'round'; for (let i = 0; i < f; i++) { g.beginPath(); g.arc(-6 - i * 6, 0, 8 + i * 3, -.8, .8); g.stroke(); } g.restore(); }
// one picture of the strip; st: the state after it was played (or the ideal outcome when not yet played)
function tqPanel(cv, t, i, st, anim) {
  const s = t.steps[i], dpr = devicePixelRatio || 1; if (cv.width !== TQ_W * dpr) { cv.width = TQ_W * dpr; cv.height = TQ_H * dpr; } const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  // the place: bare ground or a big flat stone
  const bg = g.createLinearGradient(0, 0, 0, TQ_H); bg.addColorStop(0, '#3a3024'); bg.addColorStop(1, '#4a3d2c'); g.fillStyle = bg; g.fillRect(0, 0, TQ_W, TQ_H);
  for (let k = 0; k < 40; k++) { g.fillStyle = 'rgba(255,255,255,.04)'; g.fillRect(hash2(k, 1, 5) * TQ_W, hash2(k, 2, 5) * TQ_H, 3, 2); }
  if (t.place === 'stone') { g.fillStyle = '#6e695e'; g.beginPath(); g.ellipse(TQ_C.x, TQ_C.y + 34, 112, 34, 0, 0, 7); g.fill(); g.fillStyle = '#827c70'; g.beginPath(); g.ellipse(TQ_C.x, TQ_C.y + 28, 106, 28, 0, 0, 7); g.fill(); }
  // what lies under
  g.save(); g.setLineDash([4, 4]); g.strokeStyle = s.under ? 'rgba(242,164,58,.5)' : 'rgba(239,230,208,.25)'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(TQ_UNDER.x, TQ_UNDER.y, 30, 12, 0, 0, 7); g.stroke(); g.restore();
  if (s.under) { tqIconInto(g, s.under, TQ_UNDER.x, TQ_UNDER.y - 6, 34); if (st && st.ember && st.on === 'under') tqGlow(g, TQ_UNDER.x, TQ_UNDER.y - 6, 1); if (st && st.flame) tqFlame(g, TQ_UNDER.x, TQ_UNDER.y, .9); }
  // the thing worked
  let geo = { rx: 68, ry: 44 };
  if (s.target) geo = tqTarget(g, s.target, st, t.id * 31 + i);
  else { g.save(); g.setLineDash([6, 5]); g.strokeStyle = 'rgba(239,230,208,.3)'; g.lineWidth = 2; g.beginPath(); g.ellipse(TQ_C.x, TQ_C.y, 60, 40, 0, 0, 7); g.stroke(); g.restore(); }
  if (s.target && !geo.wood && TQ_MAT[tqMatOf(s.target)] && TQ_MAT[tqMatOf(s.target)].stone && !anim) { g.save(); g.setLineDash([3, 5]); g.lineWidth = 1.5; for (const [r, c] of [[.86, 'rgba(143,208,122,.55)'], [.57, 'rgba(242,208,106,.45)']]) { g.strokeStyle = c; g.beginPath(); g.ellipse(TQ_C.x, TQ_C.y, geo.rx * r, geo.ry * r, 0, 0, 7); g.stroke(); } g.restore(); }
  const sp = { x: TQ_C.x + s.spot.x * geo.rx, y: TQ_C.y + s.spot.y * geo.ry };
  // the hand: what is held, the arrow to where it lands, how hard
  g.save(); g.setLineDash([4, 4]); g.strokeStyle = s.tool ? 'rgba(242,164,58,.5)' : 'rgba(239,230,208,.25)'; g.lineWidth = 1.5; g.beginPath(); g.arc(TQ_TOOL.x, TQ_TOOL.y, 24, 0, 7); g.stroke(); g.restore();
  let tp = { x: TQ_TOOL.x, y: TQ_TOOL.y }, rot = 0;
  if (anim && s.tool) { const a = anim.t; const E = q => q < .5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2, hitAt = anim.spot ? { x: TQ_C.x + anim.spot.x * geo.rx, y: TQ_C.y + anim.spot.y * geo.ry } : sp;
    if (s.act === 'hit') { if (a < .3) tp = { x: TQ_TOOL.x, y: TQ_TOOL.y - 26 * E(a / .3) }; else if (a < .5) { const q = E((a - .3) / .2); tp = { x: TQ_TOOL.x + (hitAt.x - 14 - TQ_TOOL.x) * q, y: TQ_TOOL.y - 26 + (hitAt.y - 14 - TQ_TOOL.y + 26) * q }; } else tp = { x: hitAt.x - 14 + (TQ_TOOL.x - hitAt.x + 14) * E(Math.min(1, (a - .5) / .5)), y: hitAt.y - 14 + (TQ_TOOL.y - hitAt.y + 14) * E(Math.min(1, (a - .5) / .5)) }; rot = a < .5 ? -.6 * a : 0; }
    else if (s.act === 'scrape') { const q = Math.min(1, a / .2); tp = { x: TQ_TOOL.x + (hitAt.x - 10 - TQ_TOOL.x) * q + (a > .2 && a < .85 ? Math.sin(a * 60) * 12 : 0), y: TQ_TOOL.y + (hitAt.y - 14 - TQ_TOOL.y) * q }; }
    else if (s.act === 'press') { const q = Math.min(1, a / .2); tp = { x: TQ_TOOL.x + (TQ_C.x - TQ_TOOL.x) * q, y: TQ_TOOL.y + (TQ_C.y - 30 - TQ_TOOL.y) * q + (a > .2 && a < .85 ? Math.abs(Math.sin(a * 18)) * 10 : 0) }; }
    else if (s.act === 'twirl') { const q = Math.min(1, a / .2); tp = { x: TQ_TOOL.x + (hitAt.x - TQ_TOOL.x) * q, y: TQ_TOOL.y + (hitAt.y - 34 - TQ_TOOL.y) * q }; rot = Math.PI / 2 * q; } }
  if (s.tool && !(anim && s.act === 'twirl' && anim.t > .2)) { g.save(); g.translate(tp.x, tp.y); g.rotate(rot); tqIconInto(g, s.tool, 0, 0, 40); g.restore(); }
  if (anim && s.act === 'twirl' && anim.t > .2 && s.tool) { const w = Math.sin(anim.t * 90) * 6; g.strokeStyle = '#7b5a3a'; g.lineWidth = 6; g.beginPath(); g.moveTo(tp.x - w * .3, tp.y - 30); g.lineTo(tp.x, tp.y + 30); g.stroke(); g.strokeStyle = '#d8b884'; g.lineWidth = 2; g.beginPath(); g.moveTo(tp.x + w - 8, tp.y - 22); g.lineTo(tp.x + w + 8, tp.y - 22); g.stroke(); }
  if (anim && s.act === 'blow' && anim.t < .8) { for (let k = 0; k < 4; k++) { const q = (anim.t * 3 + k / 4) % 1; g.fillStyle = `rgba(239,230,208,${.5 - q * .5})`; g.beginPath(); g.arc(20 + q * (TQ_C.x - 30), TQ_C.y - 10 + Math.sin(k + q * 5) * 6, 3 + q * 5, 0, 7); g.fill(); } }
  if (!anim && s.target) { // the arrow and the chosen spot
    if (s.tool && s.act !== 'blow') { g.strokeStyle = '#f2a43a'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(TQ_TOOL.x + 18, TQ_TOOL.y + 10); g.quadraticCurveTo((TQ_TOOL.x + sp.x) / 2 + 10, Math.min(TQ_TOOL.y, sp.y) - 24, sp.x, sp.y - 4); g.stroke();
      const an = Math.atan2(sp.y - 4 - (Math.min(TQ_TOOL.y, sp.y) - 24), sp.x - ((TQ_TOOL.x + sp.x) / 2 + 10)); g.fillStyle = '#f2a43a'; g.beginPath(); g.moveTo(sp.x, sp.y - 2); g.lineTo(sp.x - 10 * Math.cos(an - .4), sp.y - 2 - 10 * Math.sin(an - .4)); g.lineTo(sp.x - 10 * Math.cos(an + .4), sp.y - 2 - 10 * Math.sin(an + .4)); g.fill(); }
    g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(sp.x, sp.y, 6, 0, 7); g.moveTo(sp.x - 10, sp.y); g.lineTo(sp.x - 3, sp.y); g.moveTo(sp.x + 3, sp.y); g.lineTo(sp.x + 10, sp.y); g.stroke();
    if (st && st.hitAt && (Math.abs(st.hitAt.x - s.spot.x) + Math.abs(st.hitAt.y - s.spot.y)) > .05) { const h = { x: TQ_C.x + st.hitAt.x * geo.rx, y: TQ_C.y + st.hitAt.y * geo.ry }; g.strokeStyle = '#e0806a'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(h.x - 5, h.y - 5); g.lineTo(h.x + 5, h.y + 5); g.moveTo(h.x + 5, h.y - 5); g.lineTo(h.x - 5, h.y + 5); g.stroke(); } }
  // effects while playing
  if (anim && anim.t > .5) { const q = (anim.t - .5) / .5, at = anim.spot ? { x: TQ_C.x + anim.spot.x * geo.rx, y: TQ_C.y + anim.spot.y * geo.ry } : sp, res = anim.res;
    if (res === 'sparks' || res === 'fewSparks' || (anim.spk && res === 'ember')) for (let k = 0; k < (res === 'fewSparks' ? 5 : 16); k++) { const a2 = hash2(k, 3, 9) * 6.283, v = 30 + hash2(k, 4, 9) * 50; g.fillStyle = `rgba(255,210,110,${1 - q})`; g.beginPath(); g.arc(at.x + Math.cos(a2) * v * q, at.y + Math.sin(a2) * v * q * .6 + 60 * q * q, 2.2, 0, 7); g.fill(); }
    if (res === 'flake' || res === 'shatter') tqDrawPiece(g, { shape: 'flake', mat: tqMatOf(s.target) }, at.x + (s.spot.x >= 0 ? 1 : -1) * 50 * q, at.y - 40 * Math.sin(q * Math.PI) + 20 * q, .8);
    if (res === 'smoke' || res === 'warm' || res === 'ember') for (let k = 0; k < 3; k++) { g.strokeStyle = `rgba(200,196,186,${.6 * (1 - q)})`; g.lineWidth = 3; g.beginPath(); g.moveTo(at.x + k * 6, at.y); g.bezierCurveTo(at.x - 10 + k * 6, at.y - 20 * q, at.x + 10 + k * 6, at.y - 30 * q, at.x + k * 6, at.y - 50 * q); g.stroke(); }
    if (res === 'grit' || res === 'crumble') for (let k = 0; k < 12; k++) { g.fillStyle = '#c2bcae'; g.fillRect(at.x + (hash2(k, 5, 9) - .5) * 60 * q, at.y + 40 * q * q * hash2(k, 6, 9), 3, 3); }
    if (res === 'shavings' || res === 'point') for (let k = 0; k < 4; k++) { g.strokeStyle = '#d8b884'; g.lineWidth = 2; g.beginPath(); g.arc(at.x + 10 + k * 8 * q, at.y + 20 * q * q + k * 3, 4, 0, 5); g.stroke(); } }
  // corner marks: the action, the force, and what it gives
  tqActIcon(g, s.act, TQ_W - 22, 20, .9); if (s.act !== 'blow' || s.force) tqForceIcon(g, s.force, TQ_W - 46, 20, .8);
  if (st && st.res && (!anim || anim.t >= 1)) { g.fillStyle = 'rgba(20,26,22,.75)'; g.beginPath(); g.arc(TQ_W - 24, TQ_H - 24, 18, 0, 7); g.fill(); tqResIcon(g, st.res, TQ_W - 24, TQ_H - 24, .95); }
  g.fillStyle = 'rgba(239,230,208,.5)'; g.font = 'bold 13px system-ui'; g.fillText(String(i + 1), 8, TQ_H - 10);
}
// the state each picture shows: from a sim log
function tqStates(t, out) { const st = []; const scars = {}; let flame = false;
  t.steps.forEach((s, i) => { const r = out.log[i] || { res: 'empty' }, k = s.target || ''; scars[k] = scars[k] || [];
    if (r.res === 'flake' || r.res === 'grit') scars[k].push(r.spot);
    const x = { res: r.res, hitAt: r.spot, scars: scars[k].slice(), split: r.res === 'split' || r.res === 'shatter', bruise: r.res === 'bruise' ? r.spot : null, snap: r.res === 'snap', ember: r.res === 'ember' || r.res === 'glow', on: r.on || 'target', spk: r.spk };
    if (r.res === 'flame') { flame = true; x.flame = 1; } const P = out.pieces.find(p => p.src === s.target && !String(p.id).startsWith('o')); if (P) { x.point = r.res === 'point' ? P.point : 0; x.smash = r.res === 'smash' ? P.smash : 0; x.juice = r.res === 'juice'; } st.push(x); });
  return st; }
// ---------------------------------------------------------------- the screen
function renderTech() {
  const b = R.band, t = tqCur(b), Q = ui.tq; if (!t) return;
  const ideal = tqSim(b, t, { ideal: true }), states = Q.run && Q.run.id === t.id && Q.run.n === t.steps.length ? Q.run.states : tqStates(t, ideal);
  // the methods the band has, as pictures of what they give
  const list = $('tqList'); list.innerHTML = '';
  for (const m of b.techs) { const bt = document.createElement('button'); bt.className = 'tqm' + (m.id === t.id ? ' on' : '') + (m.draft && !m.who ? ' seen' : ''); const cv = document.createElement('canvas'); cv.width = cv.height = 44 * (devicePixelRatio || 1); cv.style.width = cv.style.height = '44px';
    const g = cv.getContext('2d'); g.scale(devicePixelRatio || 1, devicePixelRatio || 1); const o = tqSim(b, m, { ideal: true }); if (o.fire) tqFlame(g, 22, 38, .7); else if (o.prods.length) tqDrawPiece(g, o.prods[o.prods.length - 1].shape === 'pointed' ? { shape: 'snapped' } : o.prods[o.prods.length - 1], 22, 22, .9); else { g.fillStyle = '#a9a48f'; g.font = 'bold 22px system-ui'; g.textAlign = 'center'; g.fillText('?', 22, 30); }
    const kn = tqKnowers(b, m).length; bt.appendChild(cv); if (kn) bt.insertAdjacentHTML('beforeend', `<i>${'●'.repeat(Math.min(5, kn))}</i>`); bt.title = m.who ? `${m.name || 'a method'}, first done by ${m.who}` : m.seenBy ? `${m.seenBy} saw this happen at work` : 'Not done yet';
    bt.onclick = () => { ui.tq.id = m.id; ui.tq.run = null; renderTech(); }; list.appendChild(bt); }
  const nb = document.createElement('button'); nb.className = 'tqm add'; nb.textContent = '+'; nb.title = 'A new method'; nb.onclick = () => { ui.tq.id = newTech(b, [tqStep()], { place: workPlace(R, b) }).id; ui.tq.run = null; renderTech(); }; list.appendChild(nb);
  // the strip
  const strip = $('tqStrip'); strip.innerHTML = '';
  t.steps.forEach((s, i) => { const card = document.createElement('div'); card.className = 'tqp' + (Q.sel === i ? ' sel' : ''); const cv = document.createElement('canvas'); cv.style.width = TQ_W + 'px'; cv.style.height = TQ_H + 'px'; card.appendChild(cv);
    tqPanel(cv, t, i, states[i]); cv.dataset.i = i;
    const row = document.createElement('div'); row.className = 'tqrow';
    for (const a of TQ_ACTS) { const x = document.createElement('button'); x.className = s.act === a ? 'on' : ''; x.title = { hit: 'hit', press: 'press and grind (on a flat stone)', scrape: 'scrape or rub along', twirl: 'twirl between the palms', blow: 'blow on it' }[a]; const c = document.createElement('canvas'); c.width = c.height = 52; c.style.width = c.style.height = '26px'; tqActIcon(c.getContext('2d'), a, 26, 26, 1.6); x.appendChild(c); x.onclick = () => { s.act = a; tqEdited(t); }; row.appendChild(x); }
    row.insertAdjacentHTML('beforeend', '<span class="sp"></span>');
    for (const f of [1, 2, 3]) { const x = document.createElement('button'); x.className = s.force === f ? 'on' : ''; x.title = ['gently', 'firmly', 'as hard as they can'][f - 1]; const c = document.createElement('canvas'); c.width = 56; c.height = 52; c.style.width = '28px'; c.style.height = '26px'; tqForceIcon(c.getContext('2d'), f, 46, 26, 1.4); x.appendChild(c); x.onclick = () => { s.force = f; tqEdited(t); }; row.appendChild(x); }
    card.appendChild(row);
    const tools = document.createElement('div'); tools.className = 'tqtools'; tools.innerHTML = `<button title="copy this step" data-dup>⧉</button><button title="move left" data-l>◀</button><button title="move right" data-r>▶</button><button title="remove this step" data-x>✕</button>`;
    tools.querySelector('[data-dup]').onclick = () => { t.steps.splice(i + 1, 0, JSON.parse(JSON.stringify(s))); Q.sel = i + 1; tqEdited(t); };
    tools.querySelector('[data-l]').onclick = () => { if (i) { t.steps.splice(i - 1, 0, t.steps.splice(i, 1)[0]); Q.sel = i - 1; tqEdited(t); } };
    tools.querySelector('[data-r]').onclick = () => { if (i < t.steps.length - 1) { t.steps.splice(i + 1, 0, t.steps.splice(i, 1)[0]); Q.sel = i + 1; tqEdited(t); } };
    tools.querySelector('[data-x]').onclick = () => { t.steps.splice(i, 1); Q.sel = Math.max(0, i - 1); tqEdited(t); }; card.appendChild(tools);
    // clicking: choose the spot, or pick this picture; dropping: what goes where
    const at = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * TQ_W / r.width, y: (e.clientY - r.top) * TQ_H / r.height }; };
    const slotAt = p => Math.hypot(p.x - TQ_TOOL.x, p.y - TQ_TOOL.y) < 32 ? 'tool' : Math.hypot((p.x - TQ_UNDER.x) / 1.6, p.y - TQ_UNDER.y) < 22 ? 'under' : 'target';
    cv.onclick = e => { Q.sel = i; const p = at(e), sl = slotAt(p); if (sl === 'target' && s.target) { const m = tqMatOf(s.target), wood = m === 'stick' || m === 'pole', rx = wood ? 90 : m === 'root' ? 70 : m === 'pyrite' || m === 'find' ? 48 : 68, ry = wood ? 14 : m === 'root' ? 18 : 44;
      let x = (p.x - TQ_C.x) / rx, y = (p.y - TQ_C.y) / ry; const h = Math.hypot(x, y); if (h > 1.15) return renderTech(); if (h > 1) { x /= h; y /= h; } s.spot = { x: +x.toFixed(2), y: +y.toFixed(2) }; } tqEdited(t); };
    cv.oncontextmenu = e => { e.preventDefault(); const sl = slotAt(at(e)); s[sl] = null; tqEdited(t); };
    cv.addEventListener('dragover', e => { e.preventDefault(); card.classList.add('drop'); }); cv.addEventListener('dragleave', () => card.classList.remove('drop'));
    cv.addEventListener('drop', e => { e.preventDefault(); card.classList.remove('drop'); const k = e.dataTransfer.getData('text/plain'); if (!k) return; s[slotAt(at(e))] = k; Q.sel = i; tqEdited(t); });
    strip.appendChild(card); });
  const add = document.createElement('button'); add.className = 'tqadd'; add.textContent = '+'; add.title = 'add a step'; add.onclick = () => { const last = t.steps[t.steps.length - 1]; t.steps.push(last ? Object.assign(tqStep(), { tool: last.tool, target: last.target, place: last.place }) : tqStep()); Q.sel = t.steps.length - 1; tqEdited(t); }; strip.appendChild(add);
  // the heaps: drag onto a picture, or click to fill the chosen picture
  const shelf = $('tqShelf'); shelf.innerHTML = ''; const outs = ideal.log.map((r, i) => r.res === 'flake' || r.res === 'split' || r.res === 'shatter' || r.res === 'snap' ? 'o:' + i : null).filter(Boolean);
  for (const k of tqShelf(b).concat(outs)) { const el = document.createElement('button'); el.className = 'ic tqi'; const n = k.startsWith('o:') ? null : tqHave(b, k);
    if (k.startsWith('o:')) { const c = document.createElement('canvas'); c.width = c.height = 84; c.style.width = c.style.height = '42px'; const g = c.getContext('2d'); g.scale(2, 2); const P = ideal.pieces.find(p => p.id === 'o' + k.slice(2)); tqDrawPiece(g, P || { shape: 'flake', mat: 'flint' }, 21, 21, .8); el.appendChild(c); el.insertAdjacentHTML('beforeend', `<b>${+k.slice(2) + 1}</b>`); el.title = `what came off in picture ${+k.slice(2) + 1}`; }
    else { el.appendChild(iconCanvas(k, 42, n < 1)); el.insertAdjacentHTML('beforeend', `<b>${n}</b>`); el.title = itemName(k); }
    makeDraggable(el, k); el.onclick = () => { const s = t.steps[Q.sel]; if (!s) return; if (!s.target) s.target = k; else if (!s.tool && s.act !== 'blow') s.tool = k; else s.under = k; tqEdited(t); }; shelf.appendChild(el); }
  // hands: who tries it, and how well each one knows it
  const who = $('tqWho'); who.innerHTML = ''; const ad = b.people.filter(p => p.age >= 12); if (!ad.some(p => p.id === Q.pid)) Q.pid = (tqKnowers(b, t)[0] || ad.slice().sort((x, y) => (y.apt ? y.apt.hands : 0) - (x.apt ? x.apt.hands : 0))[0] || {}).id;
  for (const p of ad) { const sk = skillOf(p, 'tq:' + t.id), el = document.createElement('button'); el.className = 'tqf' + (p.id === Q.pid ? ' on' : ''); const c = document.createElement('canvas'); c.width = c.height = 88; c.style.width = c.style.height = '44px'; drawFace(c, p);
    const g = c.getContext('2d'); g.lineWidth = 6; g.strokeStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(44, 44, 40, 0, 7); g.stroke(); if (sk > 0) { g.strokeStyle = sk >= .15 ? '#f2a43a' : '#8a8676'; g.beginPath(); g.arc(44, 44, 40, -Math.PI / 2, -Math.PI / 2 + 6.283 * sk); g.stroke(); }
    el.appendChild(c); const left = tqTriesLeft(R, b, p); el.insertAdjacentHTML('beforeend', `<i>${'•'.repeat(left)}</i>`); el.title = `${nameOf(R, p)}${sk >= .15 ? ' knows this' : sk > 0 ? ' has tried this' : ''}`; el.onclick = () => { Q.pid = p.id; renderTech(); }; who.appendChild(el); }
  // where, play, try
  const okStone = tqPlaceOk(R, b, 'stone'); $('tqGround').classList.toggle('on', t.place !== 'stone'); $('tqStone').classList.toggle('on', t.place === 'stone'); $('tqStone').disabled = !okStone; $('tqStone').title = okStone ? 'on a big flat stone' : 'no flat stone near camp';
  $('tqGround').onclick = () => { t.place = 'ground'; tqEdited(t); }; $('tqStone').onclick = () => { t.place = 'stone'; tqEdited(t); };
  const P = b.people.find(p => p.id === Q.pid), miss = tqMissing(b, t), tired = P && !tqTriesLeft(R, b, P), placeBad = !tqPlaceOk(R, b, t.place);
  $('tqPlay').onclick = () => tqPlay(t, tqStates(t, ideal), ideal.log); $('tqPlay').disabled = !t.steps.length;
  $('tqTry').disabled = !P || !!miss.length || tired || placeBad || !t.steps.length; $('tqTry').title = miss.length ? 'not enough ' + miss.map(k => itemName(k).toLowerCase()).join(', ') : tired ? `${P ? nameOf(R, P) : ''} has tried enough today` : placeBad ? 'no flat stone near camp' : `${P ? nameOf(R, P) : ''} tries it for real`;
  $('tqTry').onclick = () => { const out = tqTry(R, b, t, Q.pid); if (out.why) return renderTech(); const st = tqStates(t, out); Q.run = { id: t.id, n: t.steps.length, states: st }; tqPlay(t, st, out.log, true); };
  // what it gives, and how many the makers keep
  const prod = $('tqProd'); prod.innerHTML = ''; const pr = ideal.prods[ideal.prods.length - 1];
  if (ideal.fire) { const c = document.createElement('canvas'); c.width = c.height = 96; c.style.width = c.style.height = '48px'; const g = c.getContext('2d'); g.scale(2, 2); tqFlame(g, 24, 44, .9); prod.appendChild(c); }
  else if (pr) { const c = document.createElement('canvas'); c.width = c.height = 96; c.style.width = c.style.height = '48px'; const g = c.getContext('2d'); g.scale(2, 2); tqDrawPiece(g, pr.shape === 'pointed' ? { shape: 'snapped' } : pr, 24, 24, .9); prod.appendChild(c);
    const gd = tqGood(pr); for (const [cap, sym] of [['cut', 'flake'], ['scrape', 'scrape'], ['chop', 'chop'], ['pound', 'strike'], ['dig', 'dig'], ['pierce', 'point']]) if (gd[cap] > 0) { const r = document.createElement('div'); r.className = 'tqbar'; r.title = cap; r.appendChild(symCanvas(sym, 18)); r.insertAdjacentHTML('beforeend', `<span><i style="width:${Math.min(100, gd[cap])}%"></i></span>`); prod.appendChild(r); }
    const k = document.createElement('div'); k.className = 'tqkeep'; k.innerHTML = `<button data-k="-1" title="fewer">−</button><output title="the makers keep this many">${tqHas(b, t)} / ${t.keep || 0}</output><button data-k="1" title="more">+</button>`;
    k.querySelectorAll('[data-k]').forEach(x => x.onclick = () => { t.keep = Math.max(0, Math.min(20, (t.keep || 0) + +x.dataset.k)); renderTech(); }); prod.appendChild(k); }
  else prod.innerHTML = '<span class="q" title="nothing comes of it yet">?</span>';
}
function tqEdited(t) { ui.tq.run = null; renderTech(); }
function tqPlay(t, states, log, real) { if (tqAnim) tqAnim.stop = 1; const cvs = [...document.querySelectorAll('#tqStrip .tqp > canvas')]; const A = tqAnim = { stop: 0 }; let i = 0, t0 = performance.now();
  cvs.forEach((cv, k) => tqPanel(cv, t, k, null)); // clear outcomes first
  (function step(now) { if (A.stop || !$('tq').classList.contains('on')) return; if (i >= t.steps.length) { renderTech(); return; }
    const q = Math.min(1, (now - t0) / 1150), r = log[i] || {}; tqPanel(cvs[i], t, i, states[i], { t: q, res: r.res, spot: r.spot, spk: r.spk }); cvs[i].parentElement.classList.add('play');
    if (q >= .5 && !A['c' + i]) { A['c' + i] = 1; if (/flake|split|shatter|bruise|tock|grit|sparks/.test(r.res || '') && typeof clackSound === 'function') clackSound(); }
    if (q >= 1) { cvs[i].parentElement.classList.remove('play'); tqPanel(cvs[i], t, i, states[i]); i++; t0 = now; }
    requestAnimationFrame(step); })(t0); }
function clackSound() { try { const ac = window.__tqAC || (window.__tqAC = new AudioContext()), n = ac.createBufferSource(), bf = ac.createBuffer(1, 2400, 48000), d = bf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / 260); n.buffer = bf; const g = ac.createGain(); g.gain.value = .35; const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2400; n.connect(bp).connect(g).connect(ac.destination); n.start(); } catch (e) {} }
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
