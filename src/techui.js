// ------------------------------------------------------------- the methods screen: a technique drawn as a strip of pictures, no words
// Drag a thing onto a picture: onto the middle it is what is worked, onto the round slot it is what you hold, onto the dish it is what lies under.
// Click the worked thing to choose where. Pick the action and the force below. Play watches it done well; the hand lets someone really try.
let tqAnim = null;
function openTech(id, place) { if (!R) return; const b = R.band; tqInit(b); ui.tq = ui.tq || { pid: null, sel: 0, mode: 'place' };
  if (id != null) ui.tq.id = id; tqTidy(b, ui.tq.id); if (!b.techs.some(t => t.id === ui.tq.id)) ui.tq.id = b.techs.length ? b.techs[b.techs.length - 1].id : newTech(b, [tqStep()], { place: workPlace(R, b) }).id;
  if (place) { const t = tqCur(b); if (t && !t.who) t.place = place; }
  if (!$('tq').classList.contains('on')) { ui.wasSpeedT = ui.speed; setSpeed(0); } $('tq').classList.add('on'); renderTech(); }
function closeTech() { $('tq').classList.remove('on'); if (R && R.band) tqTidy(R.band); if (tqAnim) tqAnim.stop = 1; setSpeed(ui.wasSpeedT || 1); refreshPanels(true); }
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
let FIND_STREAK = '#3f9a6a'; // the colour a soft stone leaves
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
    case 'sewn': g.fillStyle = '#a77b52'; g.fillRect(-12, -9, 11, 18); g.fillRect(1, -9, 11, 18); g.strokeStyle = '#efe2c4'; g.lineWidth = 2; for (let k = -1; k <= 1; k++) { g.beginPath(); g.moveTo(-5, k * 6 + 2); g.lineTo(5, k * 6 - 2); g.stroke(); } break;
    case 'cord': case 'tied': g.strokeStyle = '#d8b884'; g.lineWidth = 3; g.beginPath(); for (let k = 0; k <= 20; k++) { const xx = -12 + k * 1.2, yy = Math.sin(k * 1.2) * 3; k ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } g.stroke(); if (res === 'tied') { g.fillStyle = '#9a9488'; g.beginPath(); g.arc(8, -6, 5, 0, 7); g.fill(); } break;
    case 'mat': case 'net': case 'basket': g.strokeStyle = '#d8b884'; g.lineWidth = 1.5; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(k * 4, -10); g.lineTo(k * 4, 10); g.moveTo(-10, k * 4); g.lineTo(10, k * 4); g.stroke(); } break;
    case 'dig': g.fillStyle = '#2a2018'; g.beginPath(); g.moveTo(-12, -2); g.quadraticCurveTo(0, 16, 12, -2); g.fill(); break;
    case 'ret': case 'beat': g.strokeStyle = res === 'ret' ? '#8cc8ec' : '#e8dcb0'; g.lineWidth = 1.5; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(-10, k * 3); g.quadraticCurveTo(0, k * 3 + (k % 2 ? 3 : -3), 10, k * 3); g.stroke(); } break;
    case 'steam': case 'dried': case 'soak': for (let k = 0; k < 3; k++) { g.strokeStyle = res === 'soak' ? '#8cc8ec' : '#d8d8d8'; g.lineWidth = 2; g.beginPath(); g.moveTo(-6 + k * 6, 8); g.bezierCurveTo(-10 + k * 6, 0, -2 + k * 6, -4, -6 + k * 6, -11); g.stroke(); } break;
    case 'fired': case 'shape': case 'slump': g.fillStyle = res === 'fired' ? '#c86a3a' : '#8a5a3e'; g.beginPath(); g.moveTo(-9, -8); g.lineTo(9, -8); g.lineTo(11, 2); g.lineTo(6, 9); g.lineTo(-6, 9); g.lineTo(-11, 2); g.closePath(); g.fill(); g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.ellipse(0, -7, 7, 2, 0, 0, 7); g.fill(); break;
    case 'melt': g.fillStyle = '#d89a30'; g.beginPath(); g.moveTo(-8, -6); g.quadraticCurveTo(0, -12, 8, -6); g.quadraticCurveTo(6, 4, 2, 10); g.quadraticCurveTo(-2, 4, -8, -6); g.fill(); break;
    case 'crack': g.strokeStyle = '#2a1a10'; g.lineWidth = 2; g.fillStyle = '#9a9488'; g.beginPath(); g.arc(0, 0, 10, 0, 7); g.fill(); g.beginPath(); g.moveTo(-3, -10); g.lineTo(2, -2); g.lineTo(-2, 4); g.lineTo(3, 10); g.stroke(); break;
    case 'hot': case 'treat': case 'roast': case 'harden': case 'smoked': case 'catch': g.fillStyle = '#e07a3a'; g.beginPath(); g.moveTo(-6, 8); g.quadraticCurveTo(-8, -2, 0, -11); g.quadraticCurveTo(8, -2, 6, 8); g.fill(); g.fillStyle = '#ffd070'; g.beginPath(); g.ellipse(0, 4, 3, 5, 0, 0, 7); g.fill(); break;
    case 'out': g.fillStyle = '#4a4a4a'; g.beginPath(); g.ellipse(0, 6, 11, 4, 0, 0, 7); g.fill(); g.strokeStyle = '#8cc8ec'; g.lineWidth = 2; g.beginPath(); g.moveTo(-4, -10); g.lineTo(-4, -2); g.moveTo(3, -12); g.lineTo(3, -4); g.stroke(); break;
    case 'loose': g.strokeStyle = '#b8a070'; g.lineWidth = 2; g.beginPath(); g.moveTo(-12, -6); g.quadraticCurveTo(-2, 10, 4, -4); g.quadraticCurveTo(8, -10, 12, 6); g.stroke(); break;
    case 'noTie': case 'oneTie': case 'fewTurns': { // why a knot does not hold: what is missing is dashed in red
      const bar = (y, no) => { g.setLineDash(no ? [3, 3] : []); g.strokeStyle = no ? '#d06a40' : '#a87c4c'; g.lineWidth = no ? 2 : 4; g.beginPath(); g.moveTo(-13, y); g.lineTo(13, y); g.stroke(); }, turn = (x, no) => { g.setLineDash(no ? [2.5, 2.5] : []); g.strokeStyle = no ? '#d06a40' : '#efe2c4'; g.lineWidth = 2; g.beginPath(); g.ellipse(x, 0, 3, 10, .25, 0, 7); g.stroke(); };
      bar(-5); bar(5, res === 'oneTie'); for (const k of [-1, 0, 1]) turn(k * 6, res === 'noTie' || (res === 'fewTurns' && k > -1)); g.setLineDash([]); } break;
    case 'travois': g.save(); g.translate(-15, -15); drawCarryWay(g, 'travois', .75); g.restore(); break;
    case 'knock': case 'rhythm': g.strokeStyle = '#c9a06a'; g.lineWidth = 3; g.beginPath(); g.moveTo(-12, 10); g.lineTo(4, -2); g.moveTo(12, 10); g.lineTo(-4, -2); g.stroke(); g.strokeStyle = '#ffe0a0'; g.lineWidth = 1.8; for (let k = 0; k < (res === 'rhythm' ? 3 : 1); k++) { g.beginPath(); g.arc(0, -2, 5 + k * 4, -2.3, -.85); g.stroke(); } break;
    case 'hole': case 'flute': g.fillStyle = '#e8e0cc'; g.beginPath(); g.roundRect(-13, -4, 26, 8, 4); g.fill(); g.fillStyle = '#3a2a1a'; for (const k of res === 'flute' ? [-6, 0, 6] : [0]) { g.beginPath(); g.arc(k, 0, 1.9, 0, 7); g.fill(); } break;
    case 'beads': case 'drum': case 'bellows': g.save(); g.scale(.36, .36); tqBody(g, { mat: 'tool', kind: res, n: 5, id: res }, 0, 0, 0); g.restore(); break;
    case 'bow': case 'shoot': g.save(); g.rotate(-1.57); g.scale(.24, .24); tqBody(g, { mat: 'tool', kind: 'bow', id: 'bow', over: 'stick', len: .8, draw: .8, binder: 'sinew', pull: res === 'shoot' ? 14 : 0 }, 0, 0, 0); g.restore(); if (res === 'shoot') tqArrow(g, -9, 0, 23, 0, 1.6, '#f2a43a'); break;
    case 'splinter': case 'splinterPoint': case 'needle': g.save(); g.scale(.55, .55); tqBody(g, { mat: 'bone', shape: 'splinter', id: res, point: res === 'splinter' ? .1 : 1, holes: res === 'needle' ? 1 : 0, mass: .04 }, 0, 0, -.6); g.restore(); break;
    case 'clothes': g.save(); g.scale(.36, .36); tqBody(g, { mat: 'tool', kind: 'clothes', id: res, over: 'hide', gm: gmPlain('hide', 'skin') }, 0, 0, 0); g.restore(); break;
    case 'tieEnd': case 'slack': g.strokeStyle = '#8a6a42'; g.lineWidth = 4; g.beginPath(); g.moveTo(-13, -4); g.lineTo(13, -4); g.stroke(); g.strokeStyle = '#efe2c4'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(-11, -4); if (res === 'slack') g.quadraticCurveTo(0, 16, 11, -4); else g.quadraticCurveTo(-8, 6, -3, 11); g.stroke(); break;
    case 'short': g.strokeStyle = '#8a6a42'; g.lineWidth = 4; g.beginPath(); g.moveTo(-13, 5); g.lineTo(13, 5); g.stroke(); g.strokeStyle = '#efe2c4'; g.lineWidth = 2; g.beginPath(); g.moveTo(-13, -4); g.lineTo(-3, -4); g.stroke(); g.strokeStyle = '#d06a40'; g.setLineDash([2, 3]); g.beginPath(); g.moveTo(-1, -4); g.lineTo(13, -4); g.stroke(); g.setLineDash([]); break;
    case 'tube': g.save(); g.scale(.4, .4); tqBody(g, { mat: 'clay', shape: 'tube', id: 'tube' }, 0, 0, -.5); g.restore(); break;
    case 'bandage': case 'salve': g.save(); g.translate(-1, 0); g.scale(.21, .3); tqBody(g, { mat: 'arm', id: 'arm', bound: res === 'bandage' ? 'bark' : null, salve: res === 'salve' ? 1 : 0 }, 0, 0, 0); g.restore(); break;
    case 'brew': g.fillStyle = '#8a5a3e'; g.beginPath(); g.moveTo(-11, -3); g.quadraticCurveTo(-9, 10, 0, 10); g.quadraticCurveTo(9, 10, 11, -3); g.closePath(); g.fill(); g.fillStyle = '#c08a3a'; g.beginPath(); g.ellipse(0, -3, 11, 3.2, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(235,235,225,.8)'; g.lineWidth = 1.6; for (const k of [-4, 3]) { g.beginPath(); g.moveTo(k, -6); g.bezierCurveTo(k - 3, -9, k + 3, -10, k, -14); g.stroke(); } break;
    case 'flare': case 'jet': { const gr = g.createRadialGradient(4, 3, 1, 4, 3, 12); gr.addColorStop(0, '#fffbe8'); gr.addColorStop(.4, '#ffc040'); gr.addColorStop(1, 'rgba(255,90,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(4, 3, 12, 0, 7); g.fill(); g.strokeStyle = res === 'jet' ? '#a8b060' : '#e6ecf0'; g.lineWidth = res === 'jet' ? 3 : 2; g.beginPath(); g.moveTo(-13, -8); g.lineTo(-3, -1); g.stroke(); } break;
    case 'streak': g.fillStyle = '#9a9488'; g.beginPath(); g.ellipse(0, 3, 13, 8, 0, 0, 7); g.fill(); g.strokeStyle = FIND_STREAK; g.lineWidth = 4; g.beginPath(); g.moveTo(-8, 4); g.lineTo(7, 0); g.stroke(); break;
    case 'noStone': g.fillStyle = '#7c776c'; g.beginPath(); g.ellipse(0, 3, 13, 5, 0, 0, 7); g.fill(); grey(); break;
    default: grey(); }
  g.restore(); }
const TQ_SKIN = { cobble: ['#9a9488', '#c2bcae'], flint: ['#e4ddcb', '#2d3037'], pyrite: ['#b9a04a', '#d8c070'], find: ['#999', '#bbb'] };
const TQ_Z = 1.35;
// the tools of the hand, in families: the bar shows one button for each family, with the tool of it used last; a click opens the others
const TQ_GROUPS = [
  { k: 'hand', name: 'Place, turn and hold', tools: ['place', 'spin', 'hold'] },
  { k: 'force', name: 'Move, press, rub, blow and dig', tools: ['move', 'press', 'rub', 'blow', 'dig'] }, // rub: palms rubbing, twirls a stick like a drill or twists fibres into cord
  { k: 'fibre', name: 'Tie, weave and stitch', tools: ['wrap', 'weave', 'sew'] },
  { k: 'draw', name: 'Draw a whole thing yourself', tools: ['pot', 'basket', 'garment'] },
  { k: 'erase', name: 'Rub out', tools: ['erase'] },
];
const TQ_OPENS = { pot: () => vsOpen('clay'), basket: () => vsOpen('weave'), garment: () => gmOpen() }; // tools that open a window of their own instead of working in the picture
const TQ_TOOL_SAY = { rub: 'rub between the palms: drag round a stick to twirl it like a drill (round a stone to grind it round), or scribble along fibres laid together to twist them into cord', place: 'place and turn things (wheel turns them)', move: 'draw a move: direction and speed', press: 'draw a press: which way and how hard', spin: 'turn a thing round: drag around it', hold: 'hold a thing where it is, or let it go', blow: 'blow: drag from where the breath starts', wrap: 'wrap: start on a cord or strip and wind it round the things to tie', weave: 'weave: go back and forth across three or more strands', sew: 'stitch: start on a cord or sinew and go back and forth over the edge where two hides or mats meet', dig: 'dig: scrape at the ground', pot: 'draw your own pot', basket: 'draw your own basket', garment: 'cut and sew your own clothes', erase: 'rub out a stroke or motion, then the hand, then the thing' };
const TQ_GCOL = { twist: '#f0c870', wrap: '#b8e08a', weave: '#8cc8ec', sew: '#f0a0b0', dig: '#e0a070' };
// a thing in the scene, drawn from its state
const TQ_COL = { reed: '#a8b060', sinew: '#e6d6b8', hide: '#8a6244', cord: '#b89a60', mat: '#b8a060', net: 'rgba(200,176,128,.35)', basket: '#a8884a', clay: '#8a5a3e', resin: 'rgba(216,140,40,.85)', charcoal: '#222', bone: '#e8e0cc' }; for (const k in FIBRE_PLANTS) TQ_COL[k] = FIBRE_PLANTS[k].col;
function tqBody(g, p, x, y, a, drape) { if (p.vs) return vsBody(g, p, x, y, a); const P = tqRot(tqShape(p), a, x, y), m = p.mat, M = TQ_MAT[m] || {}, F = p.src && p.src.startsWith('f:') ? FINDS[p.src.slice(2)] : null;
  const path = () => { g.beginPath(); P.forEach(([px, py], k) => k ? g.lineTo(px, py) : g.moveTo(px, py)); g.closePath(); };
  g.save();
  if (m === 'air') { for (let k = 0; k < 3; k++) { g.fillStyle = `rgba(230,236,240,${.5 - k * .12})`; g.beginPath(); g.arc(x - 6 + k * 7, y + (k % 2 ? -3 : 3), 7 - k, 0, 7); g.fill(); } g.strokeStyle = 'rgba(230,236,240,.7)'; g.lineWidth = 1.5; g.beginPath(); g.arc(x - 14, y, 4, -1, 1); g.stroke(); g.restore(); return; }
  const xs = P.map(q => q[0]), ys = P.map(q => q[1]); g.fillStyle = m === 'water' ? 'rgba(0,0,0,0)' : 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse((Math.min(...xs) + Math.max(...xs)) / 2 + 3, Math.max(...ys) + 2, (Math.max(...xs) - Math.min(...xs)) / 2, 3, 0, 0, 7); g.fill();
  if (m === 'arm') tqArm(g, p, x, y, a); else if (p.kind) tqKind(g, p, x, y, a);
  else if (m === 'bone' && p.shape === 'whole') { const at = (u, v) => tqRot([[u, v]], a, x, y)[0], gr = g.createLinearGradient(...at(0, -6), ...at(0, 6)); gr.addColorStop(0, '#f4ecd8'); gr.addColorStop(1, '#bfb394'); g.fillStyle = gr; g.strokeStyle = 'rgba(70,54,34,.55)'; g.lineWidth = 1;
    const shaft = [[-20, -3.2], [20, -3.2], [20, 3.2], [-20, 3.2]].map(q => at(...q)); g.beginPath(); for (const [u, v] of [[-22, -3.4], [-22, 3.4], [22, -3.4], [22, 3.4]]) { const c = at(u, v); g.moveTo(c[0] + 4.2, c[1]); g.arc(c[0], c[1], 4.2, 0, 7); } g.stroke(); g.fill(); g.beginPath(); shaft.forEach((q, k) => k ? g.lineTo(...q) : g.moveTo(...q)); g.closePath(); g.fill(); g.beginPath(); g.moveTo(...shaft[0]); g.lineTo(...shaft[1]); g.moveTo(...shaft[2]); g.lineTo(...shaft[3]); g.stroke();
    for (const u of p.holeAt || []) { const c = at(u, 0); g.fillStyle = '#2e2014'; g.beginPath(); g.arc(c[0], c[1], 2.1, 0, 7); g.fill(); } if (p.boreAt != null && p.bore > .1) { const c = at(p.boreAt, 0); g.fillStyle = 'rgba(90,66,40,.55)'; g.beginPath(); g.arc(c[0], c[1], 1 + p.bore, 0, 7); g.fill(); } }
  else if (m === 'bone') { const at = (u, v) => tqRot([[u, v]], a, x, y)[0], gr = g.createLinearGradient(...at(0, -4), ...at(0, 4)); gr.addColorStop(0, '#f8f1de'); gr.addColorStop(1, '#b8ab8a'); g.fillStyle = gr; path(); g.fill(); g.strokeStyle = 'rgba(70,54,34,.6)'; g.lineWidth = .9; g.stroke();
    if (p.holes) { const c = at(-19, 0); g.fillStyle = '#2e2014'; g.beginPath(); g.ellipse(c[0], c[1], 1.9, 1.2, a, 0, 7); g.fill(); } else if (p.bore > .1) { const c = at(-19, 0); g.fillStyle = 'rgba(90,66,40,.6)'; g.beginPath(); g.arc(c[0], c[1], .6 + p.bore, 0, 7); g.fill(); } }
  else if (M.stone) { const sk = TQ_SKIN[m] || TQ_SKIN.find; g.fillStyle = p.shape === 'flake' ? sk[1] : F ? F.col : sk[0]; path(); g.fill(); g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 1; g.stroke();
    if (p.shape !== 'flake') { g.save(); path(); g.clip(); g.fillStyle = 'rgba(255,255,255,.13)'; g.beginPath(); g.ellipse(x - 6, y - 6, 14, 6, a - .2, 0, 7); g.fill();
      for (const sc of p.scars || []) { const [qx, qy] = tqRot([sc], a, x, y)[0]; g.fillStyle = sk[1]; g.beginPath(); g.ellipse(qx, qy, 8, 6, 0, 0, 7); g.fill(); }
      if (p.shape === 'half' || p.shape === 'chunk') { g.fillStyle = sk[1]; const q = tqRot([[-2, -40], [3, -40], [3, 40], [-2, 40]], a, x, y); g.beginPath(); q.forEach(([px, py], k) => k ? g.lineTo(px, py) : g.moveTo(px, py)); g.fill(); } g.restore(); }
    if (p.edge > .2) { g.strokeStyle = `rgba(255,255,255,${.25 + .5 * p.edge})`; g.lineWidth = 1.2; path(); g.stroke(); } }
  else if (M.wood) { g.fillStyle = m === 'pole' ? '#8a6a42' : '#7b5a3a'; path(); g.fill(); g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 1; g.stroke(); const e = tqRot([[-Math.min(220, p.len * 145) / 2, 0]], a, x, y)[0]; g.fillStyle = '#d8b884'; g.beginPath(); g.ellipse(e[0], e[1], 1.5, m === 'pole' ? 4.5 : 3.5, a, 0, 7); g.fill();
    if (p.tie) { const h = Math.min(220, p.len * 145) / 2 * .93, at = (u, v) => tqRot([[u, v]], a, x, y)[0], q0 = at(p.tie.s * h, 0), q1 = at(p.tie.s * h * (p.slack ? -1 : .1), p.slack ? 0 : 26), qm = at(p.slack ? 0 : p.tie.s * h * .7, 30); g.strokeStyle = p.tie.mat === 'sinew' ? '#efe2c4' : '#d0b07a'; g.lineWidth = 1.8; g.lineCap = 'round'; g.beginPath(); g.moveTo(...q0); g.quadraticCurveTo(...qm, ...q1); g.stroke(); // the string that is tied there, hanging
      for (const e of p.slack ? [1, -1] : [p.tie.s]) for (const d of [-3, 0, 3]) { const u = at(e * h + d, -5), v = at(e * h + d, 5); g.beginPath(); g.moveTo(...u); g.lineTo(...v); g.stroke(); } }
    if (p.notch) { const n = tqRot([[p.notchAt * Math.min(220, p.len * 145) / 2, -3.5]], a, x, y)[0]; g.fillStyle = '#2a1c10'; g.beginPath(); g.moveTo(n[0] - 4, n[1]); g.lineTo(n[0], n[1] + 3 * p.notch + 1); g.lineTo(n[0] + 4, n[1]); g.fill(); } }
  else if (m === 'root') { g.fillStyle = p.smash >= 2 ? '#e8d8b0' : p.smash ? '#b08a58' : '#a07a4a'; path(); g.fill(); if (p.juice) { g.fillStyle = 'rgba(216,192,112,.8)'; g.beginPath(); g.ellipse(x + 30, Math.max(...ys) + 2, 18, 4, 0, 0, 7); g.fill(); } }
  else if (m === 'fungus' && p.powder) { g.fillStyle = '#9a7a58'; path(); g.fill(); for (let k = 0; k < 18; k++) { g.fillStyle = k % 2 ? '#c4a27a' : '#6e5640'; const q = P[0], z = hash2(k, 4, 9), w = Math.max(...P.map(v => v[0])) - Math.min(...P.map(v => v[0])); g.fillRect(Math.min(...P.map(v => v[0])) + 6 + z * (w - 12), Math.max(...P.map(v => v[1])) - 3 - hash2(k, 5, 9) * 6, 2, 2); } }
  else if (m === 'fungus') { g.fillStyle = '#7a6248'; path(); g.fill(); g.strokeStyle = '#5e4a36'; g.lineWidth = 1.5; for (let k = 1; k < 4; k++) { g.beginPath(); g.ellipse(x, y + 12, 22 - k * 5, 24 - k * 6, a, Math.PI, 0); g.stroke(); } }
  else if (m === 'grass' || m === 'bark') { g.save(); path(); g.clip(); g.fillStyle = m === 'grass' ? '#a89050' : '#6e5038'; path(); g.fill(); for (let k = 0; k < 14; k++) { g.strokeStyle = m === 'grass' ? (k % 2 ? '#d6be76' : '#b89a50') : '#8a6a4a'; g.lineWidth = m === 'grass' ? 1.5 : 2.5; const q = tqRot([[-36, -6 + k * .9], [36, -5 + k * .85]], a, x, y); g.beginPath(); g.moveTo(q[0][0], q[0][1]); g.quadraticCurveTo(x, y - 4 + hash2(k, 2, 3) * 8, q[1][0], q[1][1]); g.stroke(); } g.restore(); }
  else if (m === 'fire') { g.fillStyle = '#2e2018'; path(); g.fill(); for (let k = 0; k < 9; k++) { const z = hash2(k, 3, 17), w = .5 + .5 * Math.sin(performance.now() / 260 + k); g.fillStyle = `rgba(255,${120 + 80 * w | 0},40,${.6 + .4 * w})`; g.beginPath(); g.arc(x - 30 + z * 60, y + 2 - hash2(k, 4, 17) * 6, 2.5 + 2 * hash2(k, 5, 17), 0, 7); g.fill(); }
    tqFlame(g, x - 8, y - 3, .55); tqFlame(g, x + 10, y - 2, .45); }
  else if (m === 'water') { // a liquid: see-through, with a moving surface, drawn over what lies in it
    const xs0 = P.map(q => q[0]), x0 = Math.min(...xs0), x1 = Math.max(...xs0), yt = Math.min(...ys), yb = Math.max(...ys), tm = performance.now() / 500;
    g.beginPath(); g.moveTo(x0 + 2, yb); for (let k = 0; k <= 24; k++) { const xx = x0 + (x1 - x0) * k / 24; g.lineTo(xx, yt + 2 + Math.sin(tm + k * .9) * 1.2); } g.lineTo(x1 - 2, yb); g.closePath();
    const gr = g.createLinearGradient(0, yt, 0, yb); gr.addColorStop(0, p.brew ? 'rgba(176,120,50,.6)' : p.warm ? 'rgba(140,165,180,.55)' : 'rgba(70,140,190,.5)'); gr.addColorStop(1, p.brew ? 'rgba(110,66,24,.75)' : p.warm ? 'rgba(90,110,120,.65)' : 'rgba(30,80,130,.7)'); g.fillStyle = gr; g.fill();
    g.strokeStyle = 'rgba(210,235,250,.75)'; g.lineWidth = 1.4; g.beginPath(); for (let k = 0; k <= 24; k++) { const xx = x0 + (x1 - x0) * k / 24, yy = yt + 2 + Math.sin(tm + k * .9) * 1.2; k ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } g.stroke();
    if (p.warm) for (let k = 0; k < 3; k++) { g.strokeStyle = 'rgba(230,230,230,.5)'; g.beginPath(); g.moveTo(x - 14 + k * 14, yt - 2); g.bezierCurveTo(x - 20 + k * 14, yt - 10, x - 8 + k * 14, yt - 14, x - 14 + k * 14, yt - 22); g.stroke(); } }
  else if (m === 'tool' && p.parts) { for (const q of p.parts) { const [qx, qy] = tqRot([[q.dx || 0, q.dy || 0]], a, x, y)[0]; tqBody(g, Object.assign({}, q, { flame: 0, heat: 0 }), qx, qy, (q.a || 0) + a); }
    if ((TQ_MAT[p.binder] || {}).sheet && p.binder !== 'net') { const v = p.parts.map(q => q.dy || 0), h0 = Math.min(...v) - 6, h1 = Math.max(...v) + 6; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = TQ_COL[p.binder] || '#a89050'; g.beginPath(); g.roundRect(-26, h0, 52, h1 - h0, 3); g.fill(); g.strokeStyle = 'rgba(40,26,12,.5)'; g.lineWidth = 1; g.stroke(); g.clip(); for (let k = -26; k < 30; k += p.binder === 'mat' ? 5 : 17) { g.beginPath(); g.moveTo(k, h0); g.lineTo(k + 4, h1); g.stroke(); } g.restore(); } // a whole mat or hide wound round them
    else { g.strokeStyle = p.binder === 'sinew' ? '#efe2c4' : p.binder === 'hide' ? '#8a6244' : '#c8a870'; g.lineWidth = 2.2; for (let k = -1; k <= 1; k++) { const q = tqRot([[k * 4 - 2, -7], [k * 4 + 2, 7]], a, x, y); g.beginPath(); g.moveTo(q[0][0], q[0][1]); g.lineTo(q[1][0], q[1][1]); g.stroke(); } }
    if (p.glue) { g.fillStyle = 'rgba(216,154,48,.6)'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); } }
  else if (drape && drape.length > 1) { const th = Math.max(2.5, Math.min(...tqShape(p).map(q => Math.abs(q[1]))) * 2 || 4), col = TQ_COL[m] || '#a89050'; g.lineCap = g.lineJoin = 'round';
    g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = th + 1.5; g.beginPath(); drape.forEach(([px, py], k) => k ? g.lineTo(px, py) : g.moveTo(px, py)); g.stroke();
    g.strokeStyle = col; g.lineWidth = th; g.stroke(); g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 1; g.stroke(); }
  else if (TQ_COL[m]) { g.fillStyle = TQ_COL[m]; path(); g.fill(); g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 1; g.stroke(); g.save(); path(); g.clip();
    if (m === 'cord') { g.strokeStyle = '#7a6036'; g.lineWidth = 1; for (let k = -130; k < 130; k += 2.5 + 6 * (1 - (p.strength || .4))) { /* a tight, even twist shows close turns */ const q = tqRot([[k, -3], [k + 3, 3]], a, x, y); g.beginPath(); g.moveTo(q[0][0], q[0][1]); g.lineTo(q[1][0], q[1][1]); g.stroke(); } }
    else if (m === 'mat' || m === 'basket' || m === 'net') { g.strokeStyle = m === 'net' ? '#e6d2a0' : '#6e5a30'; g.lineWidth = m === 'net' ? 1 : 1.4; for (let k = -80; k < 80; k += m === 'net' ? 7 : 5) { const q = tqRot([[k, -30], [k + 10, 30]], a, x, y), q2 = tqRot([[k, 30], [k + 10, -30]], a, x, y); g.beginPath(); g.moveTo(q[0][0], q[0][1]); g.lineTo(q[1][0], q[1][1]); if (m !== 'mat') { g.moveTo(q2[0][0], q2[0][1]); g.lineTo(q2[1][0], q2[1][1]); } g.stroke(); } }
    else if (TQ_MAT[m] && TQ_MAT[m].plant) { if (p.retted) { g.fillStyle = 'rgba(70,60,30,.45)'; path(); g.fill(); } if (p.beaten) { g.strokeStyle = '#e8dcb0'; g.lineWidth = .8; for (let k = -46; k < 46; k += 3) { const q = tqRot([[k, -3], [k + 2, 3]], a, x, y); g.beginPath(); g.moveTo(q[0][0], q[0][1]); g.lineTo(q[1][0], q[1][1]); g.stroke(); } } }
    else if (m === 'reed') { g.fillStyle = '#6e7a38'; for (let k = -50; k < 60; k += 22) { const q = tqRot([[k, 0]], a, x, y)[0]; g.fillRect(q[0] - 1, q[1] - 3, 2, 6); } }
    else if (m === 'hide') { g.strokeStyle = '#5e4430'; g.lineWidth = 1; for (let k = -44; k < 44; k += 3) { const q = tqRot([[k, -3], [k + 1, -6]], a, x, y); g.beginPath(); g.moveTo(q[0][0], q[0][1]); g.lineTo(q[1][0], q[1][1]); g.stroke(); } }
    if (p.sewn > 1) { g.strokeStyle = '#f0e2bd'; g.lineWidth = 1.6; const L = Math.max(...tqShape(p).map(q => q[0])); for (let j = 1; j < p.sewn; j++) for (const d of [-4, 0, 4]) { const k = -L + 2 * L * j / p.sewn + d, q = tqRot([[k - 1, -4], [k + 1, 4]], a, x, y); g.beginPath(); g.moveTo(q[0][0], q[0][1]); g.lineTo(q[1][0], q[1][1]); g.stroke(); } }
    if (m === 'clay') { if (p.fired) { g.fillStyle = 'rgba(200,106,58,.9)'; path(); g.fill(); } else if (p.dried) { g.fillStyle = 'rgba(200,150,100,.5)'; path(); g.fill(); } if (p.shape === 'tube') { const e = tqRot([[27, 0]], a, x, y)[0]; g.fillStyle = 'rgba(255,255,255,.14)'; const q = tqRot([[-30, -4], [30, -4], [30, -1.5], [-30, -1.5]], a, x, y); g.beginPath(); q.forEach(([u, v], k) => k ? g.lineTo(u, v) : g.moveTo(u, v)); g.fill(); g.fillStyle = '#2a1810'; g.beginPath(); g.ellipse(e[0], e[1], 2.4, 4.4, a, 0, 7); g.fill(); }
      if (p.shape === 'pot') { g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(x, y - 13, 14, 3, a, 0, 7); g.fill(); }
      if (p.cracked) { g.strokeStyle = '#2a1a10'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x - 8, y - 12); g.lineTo(x - 2, y - 2); g.lineTo(x - 6, y + 6); g.moveTo(x + 6, y - 10); g.lineTo(x + 10, y + 4); g.stroke(); } }
    else if (m === 'resin' && p.molten) { g.fillStyle = 'rgba(255,220,140,.6)'; g.beginPath(); g.ellipse(x - 2, y - 2, 4, 2, 0, 0, 7); g.fill(); }
    else if (m === 'bone') { g.fillStyle = '#d6ccb4'; g.beginPath(); g.arc(tqRot([[-24, 0]], a, x, y)[0][0], tqRot([[-24, 0]], a, x, y)[0][1], 5, 0, 7); g.arc(tqRot([[24, 0]], a, x, y)[0][0], tqRot([[24, 0]], a, x, y)[0][1], 5, 0, 7); g.fill(); }
    g.restore(); }
  else { g.fillStyle = F ? F.col : '#999'; path(); g.fill(); }
  if (p.wet > .1 && m !== 'water' && !(drape && drape.length > 1)) { g.fillStyle = `rgba(20,44,80,${.35 * Math.min(1, p.wet)})`; path(); g.fill(); g.fillStyle = 'rgba(200,230,255,.7)'; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(x - 8 + k * 8, Math.max(...ys) + 1 + k % 2 * 2, 1.4, 0, 7); g.fill(); } }
  if (p.hardened > .1 && M.wood) { g.fillStyle = `rgba(30,18,8,${.45 * p.hardened})`; path(); g.fill(); }
  if (p.smoked > .1 && m === 'hide') { g.fillStyle = `rgba(40,26,12,${.4 * p.smoked})`; path(); g.fill(); }
  if (p.roast && m === 'root') { g.fillStyle = 'rgba(60,30,10,.45)'; path(); g.fill(); }
  if (p.treat && m === 'flint') { g.fillStyle = `rgba(150,60,40,${.25 * p.treat})`; path(); g.fill(); }
  if (p.flame) tqFlame(g, x, Math.min(...ys) + 4, .8); else if ((p.heat || 0) > .15 || p.ember) { const h = p.heat || (p.ember ? 1.2 : 0); g.save(); g.globalAlpha = clamp(h / 2, .12, 1); g.translate(x, (Math.min(...ys) + Math.max(...ys)) / 2); g.scale(.45 + .35 * Math.min(1.5, h), .45 + .35 * Math.min(1.5, h)); tqGlow(g, 0, 0, h >= 1 ? 1 : .3); g.restore(); }
  g.restore(); }
// an arm held out, with a wound on it: what lies on the wound, or is wound round it, shows
function tqArm(g, p, x, y, a) { g.save(); g.translate(x, y); g.rotate(a); const sk = g.createLinearGradient(0, -10, 0, 10); sk.addColorStop(0, '#c98f64'); sk.addColorStop(.5, '#a86e48'); sk.addColorStop(1, '#6f4229'); g.fillStyle = sk; g.strokeStyle = 'rgba(50,26,14,.5)'; g.lineWidth = 1;
  g.beginPath(); g.moveTo(-66, -8); g.bezierCurveTo(-46, -12, -20, -11, 4, -7); g.bezierCurveTo(16, -5, 24, -5, 31, -6); g.bezierCurveTo(38, -8, 44, -7, 48, -5); g.lineTo(62, -3); g.quadraticCurveTo(65, -1.5, 62, 0); g.lineTo(64, 1); g.quadraticCurveTo(66, 3, 62, 4); g.lineTo(60, 5.5); g.quadraticCurveTo(52, 8, 44, 7); g.quadraticCurveTo(34, 7, 28, 5); g.bezierCurveTo(10, 6, -8, 11, -30, 11); g.quadraticCurveTo(-52, 11, -66, 9); g.closePath(); g.fill(); g.stroke();
  g.strokeStyle = 'rgba(60,30,16,.55)'; g.lineWidth = .8; for (const [u, v] of [[0, 0], [1.4, 3]]) { g.beginPath(); g.moveTo(47, v - 1); g.lineTo(62 + u, v + .2); g.stroke(); } g.beginPath(); g.moveTo(36, -7); g.quadraticCurveTo(44, -11, 51, -8); g.quadraticCurveTo(50, -5.5, 43, -5.5); g.fill(); g.stroke();
  if (!p.bound) { g.strokeStyle = '#7c1f16'; g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(-26, -5); g.quadraticCurveTo(-18, -1, -8, -3); g.stroke(); g.strokeStyle = '#c4473a'; g.lineWidth = 1; g.stroke(); }
  if (p.salve) { g.fillStyle = 'rgba(222,150,44,.85)'; g.beginPath(); g.ellipse(-17, -3, 14, 4.5, .1, 0, 7); g.fill(); g.fillStyle = 'rgba(255,236,170,.7)'; g.beginPath(); g.ellipse(-20, -5, 5, 1.2, .1, 0, 7); g.fill(); }
  if (p.bound) { const c = p.bound === 'bark' ? '#8a6242' : p.bound === 'hide' ? '#a87a50' : TQ_COL[p.bound] || '#a89050'; for (let k = 0; k < 6; k++) { const u = -36 + k * 7.4; g.fillStyle = c; g.beginPath(); g.moveTo(u, -12.5 + k * .55); g.lineTo(u + 8.5, -12.2 + k * .6); g.lineTo(u + 6, 12.2 - k * .7); g.lineTo(u - 2.5, 12.6 - k * .7); g.closePath(); g.fill(); g.strokeStyle = 'rgba(30,18,8,.45)'; g.lineWidth = .9; g.stroke(); g.fillStyle = 'rgba(255,240,210,.13)'; g.fillRect(u, -9 + k * .5, 6, 3); } }
  g.restore(); }
// things made of several: a hide drum, a string of beads, a bag that breathes
function tqKind(g, p, x, y, a) { g.save(); g.translate(x, y); g.rotate(a); g.lineCap = g.lineJoin = 'round'; const bind = p.binder === 'sinew' ? '#efe2c4' : '#d0b07a';
  if (p.kind === 'bow') { const L = Math.min(220, p.len * 145) / 2 * .93, pull = p.pull || 0, d = tqBowD(p) + pull * .25, w = p.over === 'pole' ? 6.5 : 5, l = L - pull * .12, curve = () => { g.beginPath(); g.moveTo(-l - 3, -d - 3); g.bezierCurveTo(-l * .55, d * .75, -l * .3, d, 0, d); g.bezierCurveTo(l * .3, d, l * .55, d * .75, l + 3, -d - 3); };
    curve(); g.strokeStyle = 'rgba(30,18,8,.55)'; g.lineWidth = w + 1.6; g.stroke(); g.strokeStyle = p.over === 'pole' ? '#8a6a42' : '#7b5a3a'; g.lineWidth = w; g.stroke(); g.strokeStyle = 'rgba(236,206,150,.45)'; g.lineWidth = 1.4; g.stroke();
    g.strokeStyle = bind; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-l, -d); g.lineTo(0, -d - pull); g.lineTo(l, -d); g.stroke(); g.lineWidth = 1.6; for (const s of [-1, 1]) for (const k of [0, 2.6]) { g.beginPath(); g.moveTo(s * (l - k) - 1, -d - 4 + k); g.lineTo(s * (l - k) + 1, -d + 3 + k); g.stroke(); }
    for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(k * 3 - 1, d - w / 2); g.lineTo(k * 3 + 1, d + w / 2); g.stroke(); } g.restore(); return; } // a grip wound round the middle
  if (p.kind === 'clothes' || p.kind === 'bag') { gmPut(g, p.gm, 0, 0, GM_PX); g.restore(); return; }
  if (p.kind === 'travois') { // seen from above: on the left the hands, on the right the end that drags
    const L = tqHalf(p), J = p.lay === 'joined', X = p.lay === 'crossed', c = -L * .15, w = p.wood === 'pole' ? 8 : 6.5, half = u => J ? 2 + 14 * (L - u) / (2 * L) : X ? 17 * (u - c) / (L - c) : 10, [b0, b1] = X ? [L * .28, L * .82] : J ? [-L * .55, L * .15] : [-L * .55, L * .55], line = (pts, col, lw) => { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); pts.forEach((q, k) => k ? g.lineTo(...q) : g.moveTo(...q)); g.stroke(); };
    const bar = (q0, q1, lw, col) => { line([q0, q1], 'rgba(30,18,8,.55)', lw + 1.4); line([q0, q1], col, lw); }, tie = (u, v) => { for (const k of [-3, 0, 3]) line([[u + k - 1.5, v - w / 2 - 1], [u + k + 1.5, v + w / 2 + 1]], bind, 1.6); };
    const wood = p.wood === 'pole' ? '#8a6a42' : '#7b5a3a', net = p.over === 'net', hide = p.over === 'hide';
    if (p.over && p.over !== 'stick') { g.fillStyle = TQ_COL[p.over] || '#b8a060'; g.beginPath(); g.moveTo(b0, -half(b0)); g.lineTo(b1, -half(b1)); g.lineTo(b1, half(b1)); g.lineTo(b0, half(b0)); g.closePath(); g.fill(); g.strokeStyle = hide ? 'rgba(40,24,12,.4)' : net ? '#e6d2a0' : '#6e5a30'; g.lineWidth = 1; g.stroke();
      if (!hide) { g.save(); g.clip(); for (let k = b0; k < b1 + 12; k += 6) { line([[k, -18], [k - 12, 18]], g.strokeStyle, 1); line([[k - 12, -18], [k, 18]], g.strokeStyle, 1); } g.restore(); } }
    for (const d of [-1, 1]) bar([-L, d * half(-L)], [L, d * half(L)], w, wood);
    if (p.over === 'stick') for (let k = 0, n = Math.max(2, p.n || 0); k < n; k++) { const u = b0 + (b1 - b0) * (n > 1 ? k / (n - 1) : .5), h = Math.abs(half(u)) + 8; bar([u, -h], [u, h], 5, '#7b5a3a'); }
    for (const d of [-1, 1]) if (p.over) for (let u = b0 + 4; u <= b1; u += p.over === 'stick' ? (b1 - b0 - 8) / Math.max(1, Math.max(2, p.n || 0) - 1) : (b1 - b0 - 8) / 3) tie(u, d * half(u)); if (X) for (const k of [-4, 0, 4]) line([[c + k - 1.5, -8], [c + k + 1.5, 8]], bind, 2); if (J) for (const k of [-5, 0, 5]) line([[L - 16 + k - 1.5, -8], [L - 16 + k + 1.5, 8]], bind, 2);
    g.restore(); return; }
  if (p.kind === 'drum') { const b0 = g.createLinearGradient(-24, 0, 24, 0), clay = p.over === 'clay'; b0.addColorStop(0, clay ? '#a4623e' : '#b08e50'); b0.addColorStop(1, clay ? '#5e3220' : '#6c5228'); g.fillStyle = b0; g.beginPath(); g.moveTo(-22, -12); g.quadraticCurveTo(-26, 4, -15, 15); g.lineTo(15, 15); g.quadraticCurveTo(26, 4, 22, -12); g.closePath(); g.fill();
    g.fillStyle = '#9a6c44'; g.beginPath(); g.moveTo(-23, -13); for (let k = 0; k <= 8; k++) g.lineTo(-23 + k * 5.75, -3 + (k % 2) * 4); g.lineTo(23, -13); g.closePath(); g.fill(); g.strokeStyle = bind; g.lineWidth = 1.8; g.beginPath(); g.moveTo(-23.5, -7); g.quadraticCurveTo(0, -1, 23.5, -7); g.stroke(); g.lineWidth = 1; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(-18 + k * 9, -4); g.lineTo(-14 + k * 7, 14); g.stroke(); }
    const hd = g.createRadialGradient(-5, -14, 2, 0, -13, 24); hd.addColorStop(0, '#f0dcb4'); hd.addColorStop(1, '#b98f60'); g.fillStyle = hd; g.beginPath(); g.ellipse(0, -13, 23.5, 5.5, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(60,36,18,.5)'; g.lineWidth = 1; g.stroke(); }
  else if (p.kind === 'beads') { const n = Math.max(1, Math.min(9, p.n || 1)); g.strokeStyle = bind; g.lineWidth = 1.6; g.beginPath(); g.ellipse(0, -2, 23, 9, 0, 0, 7); g.stroke();
    for (let k = 0; k < n; k++) { const t = Math.PI / 2 + (k - (n - 1) / 2) * .42, bx = Math.cos(t) * 23, by = -2 + Math.sin(t) * 9; g.save(); g.translate(bx, by + 2); g.rotate((k - (n - 1) / 2) * -.15); const bg = g.createLinearGradient(-3, 0, 4, 0); bg.addColorStop(0, '#f6eedb'); bg.addColorStop(1, '#b9ac8c'); g.fillStyle = bg; g.beginPath(); g.ellipse(0, 1.5, 3.2, 5.2, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(70,54,34,.6)'; g.lineWidth = .8; g.stroke(); g.fillStyle = '#33241a'; g.beginPath(); g.arc(0, -1.4, 1, 0, 7); g.fill(); g.restore(); } }
  else { const bg = g.createLinearGradient(0, -14, 0, 14); bg.addColorStop(0, '#b0804f'); bg.addColorStop(1, '#5e3e26'); const reed = p.over === 'reed'; g.fillStyle = reed ? '#a8b060' : '#8a5a3e'; g.beginPath(); g.moveTo(6, -4); g.lineTo(46, -2.8); g.lineTo(46, 2.8); g.lineTo(6, 4); g.closePath(); g.fill(); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1; g.stroke(); g.fillStyle = '#20140c'; g.beginPath(); g.ellipse(46, 0, 1.4, 2.7, 0, 0, 7); g.fill();
    g.fillStyle = bg; g.beginPath(); g.moveTo(12, -4.5); g.bezierCurveTo(0, -8, -6, -15, -20, -14); g.bezierCurveTo(-34, -13, -37, -4, -35, 1); g.bezierCurveTo(-36, 10, -28, 14, -16, 13); g.bezierCurveTo(-4, 13, 0, 7, 12, 4.5); g.closePath(); g.fill(); g.stroke(); g.strokeStyle = 'rgba(40,22,10,.45)'; for (const [u, v] of [[-3, -5], [-3, 0], [-3, 5]]) { g.beginPath(); g.moveTo(9, v * .5); g.quadraticCurveTo(-2, v, -14 + u, v * 1.7); g.stroke(); } g.strokeStyle = bind; g.lineWidth = 1.7; for (const u of [6, 8.5, 11]) { g.beginPath(); g.moveTo(u, -5.5); g.lineTo(u - 1, 5.5); g.stroke(); } }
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
  else if (m === 'rub') { g.strokeStyle = '#c9a56e'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(0, -13); g.lineTo(0, 13); g.stroke(); // a stick between two flat palms, sliding past each other
    g.fillStyle = '#e9c9a0'; g.strokeStyle = '#7a5a3a'; g.lineWidth = 1; for (const [sx, dy] of [[-1, -2], [1, 2]]) { g.beginPath(); g.ellipse(sx * 5.5, dy, 4, 8, sx * .15, 0, 7); g.fill(); g.stroke(); }
    g.strokeStyle = '#8fd07a'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(-12, -9); g.lineTo(-12, 1); g.moveTo(-14, -6); g.lineTo(-12, -9); g.lineTo(-10, -6); g.moveTo(12, 9); g.lineTo(12, -1); g.moveTo(14, 6); g.lineTo(12, 9); g.lineTo(10, 6); g.stroke(); }
  else if (m === 'press') { tqArrow(g, 0, -11, 0, 16, 5, '#e07a3a'); g.strokeStyle = '#efe6d0'; g.beginPath(); g.moveTo(-10, 10); g.lineTo(10, 10); g.stroke(); }
  else if (m === 'spin') { g.beginPath(); g.arc(0, 0, 9, -2.6, 1.9); g.stroke(); g.beginPath(); g.moveTo(-4, 9); g.lineTo(-10, 6); g.lineTo(-4, 2); g.stroke(); }
  else if (m === 'hold') tqHand(g, 0, 0, 1.1, '#efe6d0');
  else if (m === 'blow') { for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(-8 + k * 8, 0, 6 - k * 1.5, Math.PI * .7, Math.PI * 2.2); g.stroke(); } tqArrow(g, 4, 8, 10, 0, 2, '#efe6d0'); }
  else if (m === 'erase') { g.beginPath(); g.moveTo(-8, -8); g.lineTo(8, 8); g.moveTo(8, -8); g.lineTo(-8, 8); g.stroke(); }
  else if (m === 'twist') { g.strokeStyle = TQ_GCOL.twist; g.beginPath(); for (let k = 0; k <= 40; k++) { const t = k / 40, xx = -11 + 22 * t, yy = Math.sin(t * 18) * 5; k ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } g.stroke(); g.strokeStyle = '#efe6d0'; g.lineWidth = 1; g.beginPath(); g.moveTo(-12, -2); g.lineTo(12, -2); g.moveTo(-12, 2); g.lineTo(12, 2); g.stroke(); }
  else if (m === 'wrap') { g.fillStyle = '#efe6d0'; g.fillRect(-12, -3, 24, 6); g.strokeStyle = TQ_GCOL.wrap; for (let k = -1; k <= 1; k++) { g.beginPath(); g.ellipse(k * 5, 0, 3, 8, .3, 0, 7); g.stroke(); } }
  else if (m === 'weave') { g.lineWidth = 1.5; for (let k = -1; k <= 1; k++) { g.beginPath(); g.moveTo(k * 7, -11); g.lineTo(k * 7, 11); g.stroke(); } g.strokeStyle = TQ_GCOL.weave; g.lineWidth = 2; g.beginPath(); g.moveTo(-12, -6); g.lineTo(12, -6); g.lineTo(-12, 0); g.lineTo(12, 0); g.lineTo(-12, 6); g.lineTo(12, 6); g.stroke(); }
  else if (m === 'sew') { g.fillStyle = '#c4935e'; g.fillRect(-12, -3, 11, 13); g.fillRect(1, -3, 11, 13); g.strokeStyle = TQ_GCOL.sew; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(-5, k * 4.5 + .5); g.lineTo(5, k * 4.5 - 2); g.stroke(); } g.strokeStyle = '#efe6d0'; g.beginPath(); g.moveTo(1, -5); g.lineTo(10, -13); g.stroke(); }
  else if (m === 'garment') gmFit(g, gmPlainIcon, 0, 0, 26);
  else if (m === 'pot' || m === 'basket') { const pot = m === 'pot', side = d => { if (pot) { g.moveTo(d * 5, 12); g.bezierCurveTo(d * 15, 5, d * 11, -4, d * 5, -7); g.lineTo(d * 7, -12); } else { g.moveTo(d * 6, 11); g.quadraticCurveTo(d * 12, 6, d * 13, -7); } }; // the left half is the thing, the right half the line that is drawn
    g.save(); g.beginPath(); g.rect(-16, -16, 16, 32); g.clip(); g.beginPath(); side(-1); g.lineTo(0, pot ? -12 : -7); g.lineTo(0, pot ? 12 : 11); g.closePath(); g.fillStyle = pot ? '#a86a48' : '#8f7a40'; g.fill(); if (!pot) { g.clip(); g.strokeStyle = '#e0cc88'; g.lineWidth = 1.3; for (let k = 0; k < 5; k++) for (let i = 0; i < 4; i++) { const u = -14 + i * 4 + k % 2 * 2; g.beginPath(); g.moveTo(u, -5 + k * 3.6); g.lineTo(u + 2.4, -5 + k * 3.6); g.stroke(); } } g.restore();
    g.lineWidth = 1.2; g.setLineDash([2, 3]); g.beginPath(); g.moveTo(0, -14); g.lineTo(0, 14); g.stroke(); g.setLineDash([]); g.lineWidth = 2.6; g.strokeStyle = '#f0c870'; g.beginPath(); side(1); g.stroke(); }
  else if (m === 'dig') { g.beginPath(); g.moveTo(-12, 4); g.lineTo(-6, 4); g.quadraticCurveTo(0, 14, 6, 4); g.lineTo(12, 4); g.stroke(); g.strokeStyle = TQ_GCOL.dig; g.lineWidth = 2.5; g.beginPath(); g.moveTo(8, -12); g.lineTo(0, 6); g.stroke(); }
  g.restore(); }
// the hourglass: how long a moment lasts (a little while, a good while, a long time)
function tqHourglass(g, x, y, s, n) { g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = '#efe6d0'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-7, -10); g.lineTo(7, -10); g.lineTo(-7, 10); g.lineTo(7, 10); g.closePath(); g.stroke();
  g.fillStyle = '#f2b24a'; const h = [3, 6, 9][n - 1]; g.beginPath(); g.moveTo(-7 * h / 10, 10 - h); g.lineTo(7 * h / 10, 10 - h); g.lineTo(7, 10); g.lineTo(-7, 10); g.closePath(); g.fill(); g.restore(); }
function tqBg(g, place, holes) { const bg = g.createLinearGradient(0, 0, 0, TQ_PH); bg.addColorStop(0, '#2a3229'); bg.addColorStop(1, '#3a3226'); g.fillStyle = bg; g.fillRect(0, 0, TQ_PW, TQ_PH);
  g.fillStyle = '#4a3d2c'; g.fillRect(0, TQ_GY, TQ_PW, TQ_PH - TQ_GY); for (let k = 0; k < 40; k++) { g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(hash2(k, 1, 5) * TQ_PW, TQ_GY + 3 + hash2(k, 2, 5) * 20, 3, 2); }
  if (place === 'stone') { const S = TQ_SLAB; g.fillStyle = '#6e695e'; g.beginPath(); g.moveTo(S.x0, S.y + 6); g.lineTo(S.x0 + 14, S.y); g.lineTo(S.x1 - 14, S.y); g.lineTo(S.x1, S.y + 6); g.lineTo(S.x1, TQ_GY + 2); g.lineTo(S.x0, TQ_GY + 2); g.closePath(); g.fill(); g.fillStyle = '#878175'; g.fillRect(S.x0 + 14, S.y, S.x1 - S.x0 - 28, 3); }
  for (const h of holes || []) { g.fillStyle = '#231a12'; g.beginPath(); g.moveTo(h.x - h.w / 2 - 4, TQ_GY); g.lineTo(h.x - h.w / 2, TQ_GY + h.d); g.lineTo(h.x + h.w / 2, TQ_GY + h.d); g.lineTo(h.x + h.w / 2 + 4, TQ_GY); g.closePath(); g.fill();
    g.fillStyle = '#5a4630'; g.beginPath(); g.ellipse(h.x - h.w / 2 - 8, TQ_GY - 1, 7, 3, 0, Math.PI, 0); g.ellipse(h.x + h.w / 2 + 8, TQ_GY - 1, 7, 3, 0, Math.PI, 0); g.fill(); } }
// a soft thing lying on uneven things bends over them: where nothing holds it up, it hangs down as far as its length lets it
function tqDrape(o, p, polys) { const M = TQ_MAT[p.mat] || {}; if (!M.soft || p.mat === 'mat' || p.mat === 'net' || p.sewn > 1 || o.hold || o.mv || o.pr || o.tn) return null;
  const P = tqShape(p), xs = P.map(q => q[0]), L = (Math.max(...xs) - Math.min(...xs)) / 2, c = Math.cos(o.a || 0), sn = Math.sin(o.a || 0), th = Math.max(...P.map(q => q[1])), out = [], sup = [];
  for (let sx = -L; sx <= L + .1; sx += Math.max(4, L / 10)) { const wx = o.x + sx * c, wy = o.y + sx * sn; let ys = wy; while (ys < TQ_GY + 60 && !polys.some(Q => tqInside([wx, ys + th + 1], Q))) ys += 1; out.push([wx, wy, ys, sx]); }
  const held = out.map(q => q[2] - q[1] <= 3); if (!held.some(Boolean)) return null;
  if (Math.abs(sn) > .2 && (out.every((q, k) => !held[k] || q[3] > L * .1) || out.every((q, k) => !held[k] || q[3] < -L * .1))) return null; // stood on one end: it is seen as it was turned
  return out.map(([wx, wy, ys, sx], k) => { if (held[k]) return [wx, wy]; let d = 1e9; out.forEach((q, j) => { if (held[j]) d = Math.min(d, Math.abs(q[3] - sx)); }); return [wx, Math.min(ys, wy + d * .9)]; }); }
function tqPolysOf(t, i, r, skip, end) { const st = t.steps[i], pOf = ref => (end ? r.post[ref] : r && r.pre[ref]) || tqFresh(ref, true, () => .5), me = skip ? pOf(skip.ref) : null;
  const objs = end ? r.end.filter(o => !o.gone) : st.objs; return tqStatics(t.place, r ? (end ? r.holes : r.holes0) : []).map(x => x.poly).concat(objs.filter(q => q !== skip && q.ref !== 'air' && !tqPass(me, pOf(q.ref)) && pOf(q.ref).mat !== 'water').map(q => tqRot(tqShape(pOf(q.ref)), q.a || 0, q.x, q.y))); }
// one picture: the scene as placed (with its motions), or a frame of it being played
function tqStroke(g, gs, frac, pts0) { if (gs.k === 'shape') return vsStroke(g, gs, frac); if (gs.k === 'garment') return gmStroke(g, gs, frac); const pts = pts0 || gs.pts, n = Math.max(2, Math.ceil(pts.length * (frac == null ? 1 : frac))); if (pts.length < 2) return; g.save(); g.strokeStyle = TQ_GCOL[gs.k] || '#fff'; g.lineWidth = gs.k === 'dig' ? 3 : 2.2; g.lineCap = g.lineJoin = 'round'; if (frac == null) g.setLineDash([5, 4]);
  g.beginPath(); pts.slice(0, n).forEach(([x, y], k) => k ? g.lineTo(x, y) : g.moveTo(x, y)); const c0 = g.strokeStyle, w0 = g.lineWidth; g.strokeStyle = 'rgba(16,20,18,.8)'; g.lineWidth = w0 + 2.5; g.stroke(); g.strokeStyle = c0; g.lineWidth = w0; g.stroke(); g.setLineDash([]); const e = pts[n - 1];
  if (frac != null) tqHand(g, e[0] + 2, e[1] - 12, .8, 'rgba(239,230,208,.9)'); else { g.save(); g.translate(pts[0][0], pts[0][1]); g.fillStyle = 'rgba(20,26,22,.7)'; g.beginPath(); g.arc(0, 0, 9, 0, 7); g.fill(); g.restore(); tqModeIcon(g, gs.k, pts[0][0], pts[0][1], .42); } g.restore(); }
function tqPanel(cv, t, i, r, view) {
  const st = t.steps[i], dpr = (devicePixelRatio || 1) * TQ_Z; if (cv.width !== Math.round(TQ_PW * dpr)) { cv.width = Math.round(TQ_PW * dpr); cv.height = Math.round(TQ_PH * dpr); } const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const cam = view && view.cam; if (cam) g.setTransform(dpr * cam.z, 0, 0, dpr * cam.z, dpr * (TQ_PW / 2 - cam.x * cam.z), dpr * (TQ_PH / 2 - cam.y * cam.z)); // closer to what happens
  const frame = view && view.f != null ? r.frames[Math.min(view.f, r.frames.length - 1)] : null, after = view && view.after, late = frame && view.f > TQ_N + 2;
  tqBg(g, t.place, r ? (after || late ? r.holes : r.holes0) : []);
  if (after && r) { const polys = tqPolysOf(t, i, r, null, true); const ws = []; for (const o of r.end) { const p = r.post[o.ref]; if (!p || o.gone || p.gone) continue; if (p.mat === 'water') { ws.push([p, o]); continue; } tqBody(g, p, o.x, o.y, o.a, tqDrape(o, p, tqPolysOf(t, i, r, o, true))); } for (const [p, o] of ws) tqBody(g, p, o.x, o.y, o.a); }
  else { const pre = view && view.fresh ? {} : (r && r.pre) || {}; let late0 = null;
    st.objs.forEach((o, k) => { const at = r ? tqChangeAt(r, o.ref) : 99, p0 = (frame && view.f >= at ? r.post : pre)[o.ref] || tqFresh(o.ref, true, () => .5);
      if (frame && r && r.ev.some(e => e.k === 'gone' && e.on === o.ref && e.f <= view.f)) return; // twisted, woven, tied or burnt away by now
      let p = p0; if (frame && r) { const b0 = pre[o.ref] || {}, hs = r.ev.filter(e => e.k === 'heat' && e.on === o.ref && e.f <= view.f), fl = r.ev.some(e => e.k === 'flame' && e.on === o.ref && e.f <= view.f), h = hs.length ? hs[hs.length - 1].h : b0.heat || 0; // warmth, glow and flame come when their own moment comes
        p = Object.assign({}, p0, { heat: h, ember: h >= 1 ? 1 : 0, flame: fl || b0.flame ? 1 : 0, burnt: fl ? p0.burnt : b0.burnt }); } const pos = frame && frame[k] ? frame[k] : [o.x, o.y, o.a || 0]; if (frame && p.kind === 'bow') { const e = r.ev.find(e => e.k === 'pull' && e.on === o.ref); if (e && view.f < 20) p = Object.assign({}, p, { pull: view.f <= 16 ? e.d * view.f / 16 : view.f === 18 ? 6 : 0 }); }
      if (p.mat === 'water') { (late0 = late0 || []).push([p, pos]); return; } tqBody(g, p, pos[0], pos[1], pos[2], !frame || view.f <= 0 ? tqDrape(o, p, tqPolysOf(t, i, r, o)) : null);
      if (frame && o.tn && tqTwirls(p)) tqTwirlMarks(g, p, pos, view.f * o.tn);
      if (!frame) { if (o.hold && o.ref !== 'air') tqHand(g, o.x + 4, o.y - 26, .9, 'rgba(239,230,208,.85)'); if (o.mv) tqForceArrow(g, o.x, o.y, o.mv.dx, o.mv.dy, 'move'); if (o.pr) tqForceArrow(g, o.x, o.y, o.pr.dx * .6, o.pr.dy * .6, 'press'); if (o.tn) { if (tqTwirls(p)) tqZig(g, p, [o.x, o.y, o.a || 0], o.tn); else tqLoops(g, o.x, o.y, o.tn); } } });
    for (const [p, pos] of late0 || []) tqBody(g, p, pos[0], pos[1], pos[2]);
    for (const gs of st.g || []) if (!frame) tqStroke(g, gs); else if (view.f <= TQ_N || ((gs.k === 'shape' || gs.k === 'garment') && view.f < TQ_N + 2)) tqStroke(g, gs, view.f / TQ_N); }
  if (frame && r) { // things that came off or were made, and what flies
    for (const nb of r.born) { const e = nb.e || r.ev.find(x => x.k === 'flake' || x.k === 'split' || x.k === 'snap'); if (!e || view.f < e.f) continue; if (r.ev.some(x => x.k === 'gone' && x.on === nb.p.id && x.f <= view.f)) continue; const q = Math.min(1, (view.f - e.f) / 10); tqBody(g, nb.p, e.x + (nb.x - e.x) * q, e.y + (nb.y - e.y) * q - (nb.e ? 0 : Math.sin(q * Math.PI) * 30), nb.a * q); }
    for (const e of r.ev) { const q = view.f - e.f; if (q < 0) continue;
      if (e.k === 'spark' && q < 30) { const k = Math.min(e.path.length - 1, Math.floor(q * 1.6)); for (let j = Math.max(0, k - 3); j <= k; j++) { g.fillStyle = `rgba(255,${200 + j * 2},110,${(j - k + 4) / 4})`; g.beginPath(); g.arc(e.path[j][0], e.path[j][1], 1.8, 0, 7); g.fill(); } }
      if ((e.k === 'hit' || e.k === 'bruise' || e.k === 'crack') && e.x != null && q < 6) { g.strokeStyle = `rgba(255,255,255,${1 - q / 6})`; g.lineWidth = 2; g.beginPath(); g.arc(e.x, e.y, 4 + q * 3, 0, 7); g.stroke(); }
      if (e.k === 'beat' && q < 14) { g.strokeStyle = `rgba(255,224,160,${1 - q / 14})`; g.lineWidth = 2; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(e.x, e.y, 6 + k * 6 + q * 1.6, -2.4, -.75); g.stroke(); } }
      if (e.k === 'twang' && q < 12) { g.strokeStyle = `rgba(255,240,190,${1 - q / 12})`; g.lineWidth = 1.5; for (const s of [-1, 1]) { g.beginPath(); g.arc(e.x, e.y, 24 + q * 2, s > 0 ? -.5 : 2.6, s > 0 ? .5 : 3.7); g.stroke(); } }
      if (e.k === 'hole' && q < 12) { g.strokeStyle = `rgba(255,240,190,${1 - q / 12})`; g.lineWidth = 2; g.beginPath(); g.arc(e.x, e.y, 3 + q * 1.4, 0, 7); g.stroke(); }
      if (e.k === 'flare') { const z = (e.s || 1) * (1 - Math.min(1, q / 60) * .5) * (.9 + .1 * Math.sin(view.f)), rr = 26 * z, gr = g.createRadialGradient(e.x, e.y, 1, e.x, e.y, rr); gr.addColorStop(0, 'rgba(255,253,240,.95)'); gr.addColorStop(.35, 'rgba(255,210,110,.7)'); gr.addColorStop(1, 'rgba(255,110,10,0)'); g.fillStyle = gr; g.beginPath(); g.arc(e.x, e.y, rr, 0, 7); g.fill(); tqFlame(g, e.x, e.y + 4, .7 * z); }
      if (e.k === 'made' && q < 12) { g.strokeStyle = `rgba(255,240,190,${1 - q / 12})`; g.lineWidth = 2; for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; g.beginPath(); g.moveTo(e.x + Math.cos(a) * (8 + q), e.y + Math.sin(a) * (8 + q)); g.lineTo(e.x + Math.cos(a) * (13 + q * 1.5), e.y + Math.sin(a) * (13 + q * 1.5)); g.stroke(); } }
      if ((e.k === 'steam' || e.k === 'hiss') && e.x != null && q < 24) for (let k = 0; k < 3; k++) { g.strokeStyle = `rgba(235,235,235,${.6 * (1 - q / 24)})`; g.lineWidth = 3; g.beginPath(); g.moveTo(e.x - 6 + k * 6, e.y); g.bezierCurveTo(e.x - 12 + k * 6, e.y - q, e.x + k * 6, e.y - q * 1.4, e.x - 6 + k * 6, e.y - q * 2); g.stroke(); }
      if (e.k === 'dust' && e.x != null && q < 20) for (let k = 0; k < 10; k++) { g.fillStyle = `rgba(196,162,122,${1 - q / 20})`; g.fillRect(e.x + (hash2(k, 7, 9) - .5) * 5 * q, e.y - q * .6 + q * q * .04 * hash2(k, 8, 9), 2.5, 2.5); }
      if (e.k === 'dig' && q < 16) for (let k = 0; k < 10; k++) { g.fillStyle = '#6a5236'; g.fillRect(e.x + (hash2(k, 5, 19) - .5) * 6 * q, e.y - 2 - q * 1.5 * hash2(k, 6, 19) + q * q * .08, 3, 3); }
      if ((e.k === 'grit' || e.k === 'shave') && q < 16) for (let k = 0; k < 8; k++) { g.fillStyle = e.k === 'shave' ? '#d8b884' : '#c2bcae'; g.fillRect(e.x + (hash2(k, 5, 9) - .5) * 4 * q, e.y + q * q * .3 * hash2(k, 6, 9), 2.5, 2.5); }
      if ((e.k === 'smoke' || e.k === 'ember') && e.x != null) for (let k = 0; k < 3; k++) { g.strokeStyle = `rgba(200,196,186,${.6 * Math.max(0, 1 - q / 30)})`; g.lineWidth = 3; g.beginPath(); g.moveTo(e.x + k * 5, e.y); g.bezierCurveTo(e.x - 8 + k * 5, e.y - q, e.x + 8 + k * 5, e.y - q * 1.5, e.x + k * 5, e.y - q * 2.2); g.stroke(); }
      if (e.k === 'puff' && q < 26) for (let k = 0; k < 5; k++) { const z = ((q / 26) + k / 5) % 1; g.fillStyle = `rgba(230,236,240,${.45 * (1 - z)})`; g.beginPath(); g.arc(e.x + e.dx * z * 1.3, e.y + e.dy * z * 1.3 + Math.sin(k + z * 6) * 4, 3 + z * 6, 0, 7); g.fill(); } } }
  if (cam) g.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (st.dur > 1 && !frame) tqHourglass(g, 18, TQ_PH - 18, .8, st.dur);
  if (r && r.res && (after || !frame) && view && view.badge) { g.fillStyle = 'rgba(20,26,22,.75)'; g.beginPath(); g.arc(TQ_PW - 22, 22, 17, 0, 7); g.fill(); if (!vsBadge(g, r, TQ_PW - 22, 22, 26) && !gmBadge(g, r, TQ_PW - 22, 22, 26)) tqResIcon(g, r.res, TQ_PW - 22, 22, .9); }
  g.fillStyle = 'rgba(239,230,208,.45)'; g.font = 'bold 13px system-ui'; g.fillText(String(i + 1), 8, 18); }
// where to look while a picture plays, on a phone: at what moves and what happens, up to twice as close, never past the edge of the picture
const TQ_FULL = { x: TQ_PW / 2, y: TQ_PH / 2, z: 1 };
function tqAim(t, i, r) { const st = t.steps[i]; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const grow = (x, y, d) => { x0 = Math.min(x0, x - d); y0 = Math.min(y0, y - d); x1 = Math.max(x1, x + d); y1 = Math.max(y1, y + d); };
  const size = o => { let m = 8; for (const q of tqShape(r.pre[o.ref] || tqFresh(o.ref, true, () => .5))) m = Math.max(m, Math.hypot(q[0], q[1])); return m; };
  st.objs.forEach((o, k) => { const F = r.frames.map(f => f[k]).filter(Boolean), a = F[0]; if (!a) return; const moved = o.mv || o.pr || o.tn || F.some(q => Math.hypot(q[0] - a[0], q[1] - a[1]) > 3 || Math.abs(q[2] - a[2]) > .1); if (!moved && !r.ev.some(e => e.on === o.ref)) return; const d = o.ref === 'air' ? 10 : size(o); for (const q of F) grow(q[0], q[1], d); });
  for (const e of r.ev) { if (e.x != null) { grow(e.x, e.y, 26); grow(e.x, Math.min(e.y + 24, TQ_GY), 20); } for (const q of e.path || []) grow(q[0], q[1], 8); }
  for (const n of r.born) grow(n.x, n.y, 18); for (const gs of st.g || []) for (const q of gs.pts) grow(q[0], q[1], 14);
  if (x1 < x0) return TQ_FULL; const z = clamp(Math.min(TQ_PW / (x1 - x0 + 16), TQ_PH / (y1 - y0 + 16)), 1, 2), hw = TQ_PW / 2 / z, hh = TQ_PH / 2 / z;
  return { x: clamp((x0 + x1) / 2, hw, TQ_PW - hw), y: clamp((y0 + y1) / 2, hh, TQ_PH - hh), z }; }
// when a thing changes during the scene: at the event that concerns it (an ember, a flame, dust), else at the first knock it takes, else at the end
function tqChangeAt(r, ref) { const own = r.ev.filter(e => e.on === ref && !/heat|ember|flame|gone|beat|pull/.test(e.k)).map(e => e.f); if (own.length) return Math.min(...own);
  const strip = q => q && Object.assign({}, q, { heat: 0, ember: 0, flame: 0, burnt: 0, gone: 0, fromFire: 0, ash: 0 }), pre = strip(r.pre[ref]), post = strip(r.post[ref]); if (pre && post && JSON.stringify(pre) === JSON.stringify(post)) return 0;
  const hits = r.ev.filter(e => /hit|flake|split|bruise|grit|shave|smash|tock/.test(e.k)).map(e => e.f); return hits.length ? Math.min(...hits) + 1 : TQ_N; }
// where things are, for clicking: their outlines as placed
function tqHitObj(t, i, r, x, y) { const st = t.steps[i]; for (let k = st.objs.length - 1; k >= 0; k--) { const o = st.objs[k], p = (r && r.pre[o.ref]) || tqFresh(o.ref, true, () => .5), P = tqRot(tqShape(p), o.a || 0, o.x, o.y);
  if (tqInside([x, y], P) || Math.hypot(x - o.x, y - o.y) < 12) return o; } return null; }
function tqSettleIn(t, i, r, o) { tqSettle(o, tqShape((r && r.pre[o.ref]) || tqFresh(o.ref, true, () => .5)), tqPolysOf(t, i, r, o)); }
// a thing stays where it is put: if it would fall from there, a hand holds it; close to resting, it settles
// a pole laid well across another, or a stick across a pole, stays that way: one lies in front of the other, a hand keeps them there.
// Two sticks do not: there the one on top is a drill or a rubbing stick, and rests on the other
function tqLaidOver(t, i, r, o) { const pOf = q => (r && r.pre[q.ref]) || tqFresh(q.ref, true, () => .5), long = p => (TQ_MAT[p.mat] || {}).wood && p.len >= .8, p = pOf(o); if (!long(p)) return false;
  return t.steps[i].objs.some(q => { if (q === o || q.ref === 'air') return false; const s = pOf(q), A = { p, x: o.x, y: o.y, a: o.a }, B = { p: s, x: q.x, y: q.y, a: q.a }; if (!long(s) || Math.max(p.len, s.len) < 1.2) return false; const X = tqCross(A, B); return !!X && [[X[0], p], [X[1], s]].every(([f, e]) => Math.min(f, 1 - f) * 2 * tqHalf(e) > 20); }); }
function tqPut(t, i, r, o) { if (o.ref === 'air' || o.mv || o.tn || o.pr) return; if (tqLaidOver(t, i, r, o)) { o.hold = 1; return; } const y0 = o.y, h = o.hold; o.hold = null; tqSettleIn(t, i, r, o); if (o.y - y0 > 8) { o.y = y0; o.hold = 1; } else if (h && o.y - y0 > 8) o.hold = 1; }
function tqHand(g, x, y, s, col) { g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = col; g.lineWidth = 1.8; g.lineCap = g.lineJoin = 'round'; g.beginPath();
  g.moveTo(-6, 9); g.lineTo(-7, 0); for (let k = 0; k < 4; k++) { const fx = -6 + k * 4; g.lineTo(fx, -9 + Math.abs(k - 1.5) * 1.5); g.lineTo(fx + 3, -9 + Math.abs(k - 1.5) * 1.5); g.lineTo(fx + 3, -2); } g.lineTo(9, 1); g.lineTo(11, -3); g.lineTo(7, 9); g.closePath(); g.stroke(); g.restore(); }
// on a phone there is no drag and drop: a finger drags a ghost of the thing onto the trying place
const tqCap = (el, e) => { try { el.setPointerCapture(e.pointerId); } catch (x) {} };
function tqTouchDrag(el, k) { el.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; const x0 = e.clientX, y0 = e.clientY; let gh = null;
  const mv = ev => { if (!gh && Math.hypot(ev.clientX - x0, ev.clientY - y0) > 10) { gh = el.cloneNode(true); gh.className = 'tqghost ic tqi'; document.body.appendChild(gh); el._dragged = 1; } if (gh) { gh.style.left = ev.clientX + 'px'; gh.style.top = ev.clientY + 'px'; ev.preventDefault(); } };
  const up = ev => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); if (!gh) return; gh.remove(); const Q = ui.tq, r = Q.dropCv && Q.dropCv.getBoundingClientRect();
    if (r && ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom) Q.dropAt(k, ev.clientX, ev.clientY); setTimeout(() => { el._dragged = 0; }, 50); };
  window.addEventListener('pointermove', mv, { passive: false }); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up); }); el.style.touchAction = 'pan-x'; }
// how many pieces of a kind the method already uses (each new piece in any picture is one more from the heap)
function tqUsed(t, k) { const s = new Set(); for (const st of t.steps) for (const o of st.objs) if (tqBase(o.ref) === k) s.add(o.ref); return s.size; }
// a method can be drawn with anything the band has seen; doing it for real takes the material
function tqCanAdd(b, t, k) { if (k === 'air' || k === 'fire' || k === 'water' || k.startsWith('o:')) return (k !== 'fire' && k !== 'water') || tqHave(b, k) > 0; if (k === 'arm') return tqHave(b, k) > 0; return true; }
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
  for (const gs of st.g || []) for (const q of gs.pts) grow(q[0], q[1]);
  const s = Math.min(TQ_VW / (x1 - x0), TQ_VH / (y1 - y0), .85), mx = (x0 + x1) / 2, my = (y0 + y1) / 2, X = x => cx + (x - mx) * s, Y = y => cy + (y - my) * s;
  const ground = TQ_GY - 4; if (ground < y1 + 10) tqScratch(g, [[X(x0) - 4, Y(ground) + 4], [X(x1) + 4, Y(ground) + 4]], ink, 1, false, ink.dark, i + 40);
  st.objs.forEach((o, k) => { const p = (r && r.pre[o.ref]) || tqFresh(o.ref, true, () => .5); tqSketchThing(g, p, X(o.x), Y(o.y), o.a || 0, s, ink, i * 10 + k); if (o.hold && o.ref !== 'air') tqHand(g, X(o.x) + 3, Y(o.y) - 22 * s - 6, .7, ink.dark); });
  st.objs.forEach(o => { if (o.mv) { const f = tqForce('move', Math.hypot(o.mv.dx, o.mv.dy)); tqSketchArrow(g, X(o.x), Y(o.y), o.mv.dx * s, o.mv.dy * s, ink, 1.5 + f.lvl * .8, ink.dark); }
    if (o.pr) { const f = tqForce('press', Math.hypot(o.pr.dx, o.pr.dy) * .6); tqSketchArrow(g, X(o.x), Y(o.y), o.pr.dx * .6 * s, o.pr.dy * .6 * s, ink, 2.5 + f.lvl * 1.4, ink.dark); }
    if (o.tn) { g.strokeStyle = ink.dark; g.lineWidth = 1.8; for (let j = 0; j < Math.min(3, Math.ceil(Math.abs(o.tn))); j++) { g.beginPath(); g.ellipse(X(o.x), Y(o.y), 12 + j * 4, 4 + j * 1.2, 0, .4, 5.9, o.tn < 0); g.stroke(); } } });
  (st.g || []).forEach((gs, k) => tqScratch(g, gs.pts.filter((_, j) => j % 2 === 0 || j === gs.pts.length - 1).map(([x, y]) => [X(x), Y(y)]), ink, 1.4, false, ink.dark, 60 + k));
  if (st.dur > 1) { g.save(); g.globalAlpha = ink.a; tqScratch(g, [[cx + TQ_VW / 2 - 14, cy + TQ_VH / 2 - 18], [cx + TQ_VW / 2 - 4, cy + TQ_VH / 2 - 18], [cx + TQ_VW / 2 - 14, cy + TQ_VH / 2 - 4], [cx + TQ_VW / 2 - 4, cy + TQ_VH / 2 - 4]], ink, 1.4, true, ink.dark, 70); g.restore(); } }
function tqDrawing(cv, t, out, hi, seen) { seen = seen || tqSeen(t); const dpr = devicePixelRatio || 1; if (cv.width !== TQ_DW * dpr) { cv.width = TQ_DW * dpr; cv.height = TQ_DH * dpr; } const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const b = R.band, surf = tqSurface(t), ink = tqInk(surf, tqFade(R, b, t)); tqSurfaceBg(g, surf);
  const n = t.steps.length, at = t.steps.map((_, i) => tqSpot(t, i));
  for (let i = 0; i < n; i++) { const [x, y] = at[i], r = out.log[i], nx = i + 1 < n ? at[i + 1] : [x + TQ_VW / 2 + 46, y]; // the path to what comes next, with what happened on it
    const ax = x + (nx[0] > x ? TQ_VW / 2 + 4 : nx[0] < x ? -TQ_VW / 2 - 4 : 0), ay = y + (nx[0] === x ? TQ_VH / 2 + 4 : 0), bx = nx[0] + (i + 1 < n ? (nx[0] > x ? -TQ_VW / 2 - 4 : nx[0] < x ? TQ_VW / 2 + 4 : 0) : 0), by = nx[1] + (i + 1 < n && nx[0] === x ? -TQ_VH / 2 - 4 : 0);
    const mxp = (ax + bx) / 2, myp = (ay + by) / 2 - 10; tqScratch(g, [[ax, ay], [mxp, myp], [bx, by]], ink, 1.6, false, null, 90 + i); const L = Math.hypot(bx - mxp, by - myp) || 1, ux = (bx - mxp) / L, uy = (by - myp) / L;
    tqScratch(g, [[bx - ux * 7 - uy * 5, by - uy * 7 + ux * 5], [bx, by], [bx - ux * 7 + uy * 5, by - uy * 7 - ux * 5]], ink, 1.6, false, null, 95 + i);
    if (r && r.res && seen.has(i)) { g.save(); g.globalAlpha = ink.a; g.fillStyle = surf === 'wall' ? 'rgba(60,52,44,.55)' : 'rgba(40,28,18,.5)'; g.beginPath(); g.arc(mxp, myp, 13, 0, 7); g.fill(); if (!vsBadge(g, r, mxp, myp, 19) && !gmBadge(g, r, mxp, myp, 19)) tqResIcon(g, r.res, mxp, myp, .65); g.restore(); } }
  for (let i = 0; i < n; i++) { const [x, y] = at[i]; if (i === hi) { g.strokeStyle = surf === 'wall' ? 'rgba(255,240,200,.8)' : 'rgba(255,236,190,.75)'; g.lineWidth = 2; g.setLineDash([6, 5]); g.beginPath(); g.ellipse(x, y, TQ_VW / 2 + 8, TQ_VH / 2 + 8, 0, 0, 7); g.stroke(); g.setLineDash([]); }
    tqVignette(g, t, i, tqAllSeenBefore(seen, i) ? out.log[i] : null, x, y, ink); }
  const all = n && tqAllSeenBefore(seen, n);
  if (all && out.fire) { const [x, y] = at[n - 1]; g.save(); g.globalAlpha = ink.a; tqFlame(g, x + TQ_VW / 2 + 60, y + 14, .7); g.restore(); }
  else if (all && out.prods.length) { const [x, y] = at[n - 1], p = out.prods[out.prods.length - 1]; tqSketchThing(g, p, x + TQ_VW / 2 + 62, y, p.mat === 'stick' || p.mat === 'pole' ? -.6 : 0, .55, ink, 77); }
  if (tqFar(R, b, t)) { g.fillStyle = 'rgba(20,18,16,.45)'; g.fillRect(0, 0, TQ_DW, TQ_DH); } }
// ---------------------------------------------------------------- the tools
function tqToolbar(Q) { const bar = $('tqModes'); bar.innerHTML = ''; Q.last = Q.last || {};
  const button = (m, say) => { const x = document.createElement('button'), c = document.createElement('canvas'); c.width = c.height = 64; c.style.width = c.style.height = '32px'; tqModeIcon(c.getContext('2d'), m, 32, 32, 1.6); x.appendChild(c); x.title = say; x.setAttribute('aria-label', say); return x; };
  for (const G of TQ_GROUPS) { const tools = G.tools.filter(n => n !== 'garment' || gmNeedle(R.band)), on = tools.includes(Q.mode), m = on ? Q.mode : Q.last[G.k] || tools[0], many = tools.length > 1, open = many && Q.fly === G.k, box = document.createElement('div'); box.className = 'tqgrp' + (many ? ' many' : '') + (open ? ' open' : '');
    const x = button(m, many ? G.name : TQ_TOOL_SAY[m]); x.classList.toggle('on', on); if (many) { x.setAttribute('aria-haspopup', 'true'); x.setAttribute('aria-expanded', open); }
    x.onclick = () => { if (!TQ_OPENS[m]) Q.last[G.k] = Q.mode = m; Q.fly = Q.fly === G.k || !many ? null : G.k; renderTech(); const b = $('tqModes').children[TQ_GROUPS.indexOf(G)]; if (b) b.firstChild.focus({ preventScroll: true }); }; box.appendChild(x); // the tool that shows is in the hand at once; its family opens under it
    if (open) { const fly = document.createElement('div'); fly.className = 'tqfly'; for (const n of tools) { const y = button(n, TQ_TOOL_SAY[n]); y.classList.toggle('on', n === Q.mode); y.onclick = () => { Q.last[G.k] = n; Q.fly = null; if (!TQ_OPENS[n]) Q.mode = n; renderTech(); if (TQ_OPENS[n]) TQ_OPENS[n](); }; fly.appendChild(y); } box.appendChild(fly); }
    bar.appendChild(box); } }
function tqFlyClose() { if (!ui.tq || !ui.tq.fly) return false; ui.tq.fly = null; const o = document.querySelector('#tqModes .open'); if (o) { o.classList.remove('open'); o.querySelector('.tqfly').remove(); o.firstChild.setAttribute('aria-expanded', false); } return true; }
document.addEventListener('pointerdown', e => { if (!e.target.closest || !e.target.closest('#tqModes .open')) tqFlyClose(); }, true); // working on closes the family, and the same touch already works
window.addEventListener('keydown', e => { if (e.key === 'Escape' && $('tq').classList.contains('on') && !$('vs').classList.contains('on') && tqFlyClose()) e.stopPropagation(); }, true);
// ---------------------------------------------------------------- the screen
// on a phone the picture, the shelf and the play buttons stay put, and the drawing, the result and the rest scroll between them
const TQ_SMALL = matchMedia('(max-width:900px)'); TQ_SMALL.addEventListener('change', () => { if (R && $('tq').classList.contains('on')) renderTech(); });
function tqLayout() { const phone = TQ_SMALL.matches, box = document.querySelector('#tq .tqbox'), k = phone ? 'phone' : 'wide'; if (box.dataset.lay === k) return phone; box.dataset.lay = k; const bot = box.querySelector('.tqbot');
  if (phone) { $('tqHold').append($('tqShelf')); $('tqRest').prepend($('tqProd')); $('tqMore').append($('tqKeepB'), $('tqSurfB')); }
  else { bot.prepend($('tqShelf')); bot.append($('tqProd')); $('tqList').after($('tqKeepB')); $('tqClose').before($('tqSurfB')); }
  return phone; }
function renderTech() {
  const b = R.band, t = tqCur(b), Q = ui.tq; if (!t) return; if (!t.steps.length) t.steps.push(tqStep()); /* there is always a picture to draw in */ Q.mode = Q.mode === 'turn' || Q.mode === 'twist' ? 'rub' : Q.mode || 'place';
  const ideal = tqSim(b, t, { ideal: true }); Q.ideal = ideal; const seen = tqSeen(t); const run = Q.run && Q.run.id === t.id && Q.run.v === JSON.stringify(t.steps) ? Q.run.out : null;
  const list = $('tqList'); list.innerHTML = '';
  for (const m of b.techs) { const bt = document.createElement('button'); bt.className = 'tqm' + (m.id === t.id ? ' on' : '') + (m.draft && !m.who ? ' seen' : ''); const cv = document.createElement('canvas'); cv.width = cv.height = 44 * (devicePixelRatio || 1); cv.style.width = cv.style.height = '44px';
    const g = cv.getContext('2d'); g.scale(devicePixelRatio || 1, devicePixelRatio || 1); const o = tqSim(b, m, { ideal: true }), sn = tqSeen(m); if (!tqAllSeenBefore(sn, m.steps.length) || !m.steps.length) o.fire = 0, o.prods = []; if (o.fire) tqFlame(g, 22, 38, .7); else if (o.prods.length) { const p = o.prods[o.prods.length - 1]; g.save(); g.translate(22, 22); { const z = p.kind === 'travois' ? 20 / Math.max(...tqShape(p).map(q => q[0])) : .5; g.scale(z, z); } tqBody(g, p, 0, 0, p.mat === 'stick' || p.mat === 'pole' ? -.6 : 0); g.restore(); } else { const lr = tqAllSeenBefore(sn, m.steps.length) && o.log.filter(r => r.sg.length || r.rub).pop(); if (lr) tqResIcon(g, lr.res, 22, 22, 1.3); else { g.fillStyle = '#a9a48f'; g.font = 'bold 22px system-ui'; g.textAlign = 'center'; g.fillText('?', 22, 30); } }
    const kn = tqKnowers(b, m).length; bt.appendChild(cv); if (kn) bt.insertAdjacentHTML('beforeend', `<i>${'●'.repeat(Math.min(5, kn))}</i>`); bt.title = m.who ? `${m.name || 'a method'}, first done by ${m.who}` : m.seenBy ? `${m.seenBy} saw this happen at work` : m.from === 'file' ? 'From another game: nobody here has done it yet' : 'Not done yet';
    bt.onclick = () => { ui.tq.id = m.id; ui.tq.run = null; tqTidy(b, m.id); renderTech(); }; list.appendChild(bt); }
  const nb = document.createElement('button'); nb.className = 'tqm add'; nb.textContent = '+'; nb.title = 'A new method'; nb.onclick = () => { tqTidy(b); ui.tq.id = newTech(b, [tqStep()], { place: workPlace(R, b) }).id; ui.tq.run = null; renderTech(); }; list.appendChild(nb);
  // the tools of the hand: place things, draw a move, a turn, a press, or rub out
  tqToolbar(Q);
  const phone = tqLayout(), strip = $('tqStrip'), slid = ['tqShelf', 'tqWho', 'tqList'].map(id => [$(id), $(id).scrollLeft]); strip.innerHTML = ''; $('tqHold').querySelectorAll('.tqp').forEach(x => x.remove()); Q.sel = clamp(Q.sel || 0, 0, Math.max(0, t.steps.length - 1)); const far = tqFar(R, b, t);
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
    const tools = document.createElement('div'); tools.className = 'tqtools'; tools.innerHTML = `<button title="watch what happens" data-see>◎</button><button title="how long this moment lasts: a little while, a good while, a long time" data-dur></button><button title="copy this picture" data-dup>⧉</button><button title="move left" data-l>←</button><button title="move right" data-r>→</button><button title="remove this picture" data-x>✕</button>`;
    tools.querySelector('[data-see]').onclick = () => tqPlay(t, run || ideal, i);
    { const hb = tools.querySelector('[data-dur]'), hc = document.createElement('canvas'); hc.width = hc.height = 40; hc.style.width = hc.style.height = '20px'; tqHourglass(hc.getContext('2d'), 20, 20, 1.6, st.dur || 1); hb.appendChild(hc); hb.onclick = () => { st.dur = ((st.dur || 1) % 3) + 1; tqEdited(t); }; }
    tools.querySelector('[data-dup]').onclick = () => { t.steps.splice(i + 1, 0, JSON.parse(JSON.stringify(st))); Q.sel = i + 1; tqEdited(t); };
    tools.querySelector('[data-l]').onclick = () => { if (i) { t.steps.splice(i - 1, 0, t.steps.splice(i, 1)[0]); Q.sel = i - 1; tqEdited(t); } };
    tools.querySelector('[data-r]').onclick = () => { if (i < t.steps.length - 1) { t.steps.splice(i + 1, 0, t.steps.splice(i, 1)[0]); Q.sel = i + 1; tqEdited(t); } };
    tools.querySelector('[data-l]').disabled = !i; tools.querySelector('[data-r]').disabled = i >= t.steps.length - 1; tools.querySelector('[data-x]').disabled = t.steps.length < 2 && tqBare(t);
    tools.querySelector('[data-x]').onclick = () => { t.steps.splice(i, 1); Q.sel = Math.max(0, i - 1); tqEdited(t); }; card.appendChild(tools);
    const at = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * TQ_PW / r.width, y: (e.clientY - r.top) * TQ_PH / r.height }; };
    let drag = null; const preR = ideal.log[i];
    const redraw = () => { tqPanel(cv, t, i, preR, { fresh: !tqAllSeenBefore(seen, i) }); tqDrawing(cvD, t, ideal, i); };
    cv.addEventListener('pointerdown', e => { if (e.button !== 0 || far) return; Q.sel = i; const p = at(e);
      if (Q.mode === 'rub') { st.g = st.g || []; const gs = { k: 'twist', pts: [[Math.round(p.x), Math.round(p.y)]] }; st.g.push(gs); tqCap(cv, e); if (Q.run) Q.run = null; drag = { gs, rub: 1 }; return; } // the palms: a zigzag or circles; on fibres it twists cord, on a stick it twirls it (decided when the hand lifts)
      if (TQ_GCOL[Q.mode]) { st.g = st.g || []; const gs = { k: Q.mode, pts: [[Math.round(p.x), Math.round(p.y)]] }; st.g.push(gs); tqCap(cv, e); if (Q.run) Q.run = null; drag = { gs }; return; } // a stroke of the hand: twist, wrap, weave, dig
      if (Q.mode === 'erase' && st.g && st.g.length) { let bk = -1, bd = 12; st.g.forEach((gs, k) => { for (const q of gs.pts) { const d = Math.hypot(q[0] - p.x, q[1] - p.y); if (d < bd) { bd = d; bk = k; } } }); if (bk >= 0) { st.g.splice(bk, 1); return tqEdited(t); } }
      let o = tqHitObj(t, i, preR, p.x, p.y);
      if (Q.mode === 'blow') { if (!o || o.ref !== 'air') { o = { ref: 'air', x: Math.round(p.x), y: Math.round(p.y), a: 0 }; st.objs.push(o); } tqCap(cv, e); if (Q.run) Q.run = null; drag = { o, x0: p.x, y0: p.y, ox: o.x, oy: o.y, blow: 1 }; return; }
      if (!o && Q.mode === 'place') { const gs = (st.g || []).find(q => q.k === 'shape' && tqInside([p.x, p.y], q.pts)); if (gs) return vsOpen(gs.m, gs); const gw = (st.g || []).find(q => q.k === 'garment' && tqInside([p.x, p.y], q.pts)); if (gw) return gmOpen(gw); } // touch the shape to change it
      if (!o) return; tqCap(cv, e);
      if (Q.mode === 'erase') { if (o.mv || o.tn || o.pr) { o.mv = o.tn = o.pr = null; if (o.ref === 'air') st.objs.splice(st.objs.indexOf(o), 1); } else if (o.hold) { o.hold = null; tqSettleIn(t, i, preR, o); } else st.objs.splice(st.objs.indexOf(o), 1); return tqEdited(t); }
      if (Q.mode === 'hold') { if (o.ref === 'air') return; o.hold = o.hold ? null : 1; if (!o.hold) tqSettleIn(t, i, preR, o); return tqEdited(t); }
      if (Q.run) Q.run = null; drag = { o, x0: p.x, y0: p.y, ox: o.x, oy: o.y, ang: Math.atan2(p.y - o.y, p.x - o.x), sweep: 0 }; });
    cv.addEventListener('pointermove', e => { if (!drag) return; const p = at(e), o = drag.o;
      if (drag.gs) { const pts = drag.gs.pts, l = pts[pts.length - 1]; if (Math.hypot(p.x - l[0], p.y - l[1]) > 4 && pts.length < 80) pts.push([Math.round(p.x), Math.round(p.y)]); return redraw(); }
      if (Q.mode === 'place') { const ox = o.x, oy = o.y; o.x = clamp(drag.ox + p.x - drag.x0, 8, TQ_PW - 8); o.y = clamp(drag.oy + p.y - drag.y0, 8, TQ_GY); if (o.mv) { o.mv.dx = Math.round(o.mv.dx + ox - o.x); o.mv.dy = Math.round(o.mv.dy + oy - o.y); } } // a move keeps aiming at the same place
      else if (Q.mode === 'move' || Q.mode === 'blow') { let dx = p.x - o.x, dy = p.y - o.y; const L = Math.hypot(dx, dy); if (L > 160) { dx *= 160 / L; dy *= 160 / L; } o.mv = { dx: Math.round(dx), dy: Math.round(dy) }; }
      else if (Q.mode === 'press') { let dx = (p.x - o.x) / .6, dy = (p.y - o.y) / .6; const L = Math.hypot(dx, dy); if (L > 90) { dx *= 90 / L; dy *= 90 / L; } o.pr = { dx: Math.round(dx), dy: Math.round(dy) }; }
      else if (Q.mode === 'spin') { const a = Math.atan2(p.y - o.y, p.x - o.x); let d = a - drag.ang; if (d > Math.PI) d -= 6.283; if (d < -Math.PI) d += 6.283; drag.ang = a; o.a = ((o.a || 0) + d) % 6.283; }
      else if (Q.mode === 'turn' || Q.mode === 'rub') { const a = Math.atan2(p.y - o.y, p.x - o.x); let d = a - drag.ang; if (d > Math.PI) d -= 6.283; if (d < -Math.PI) d += 6.283; drag.sweep += d; drag.ang = a; o.tn = Math.round(drag.sweep / 6.283 * 4) / 2 || null; }
      redraw(); });
    cv.addEventListener('pointerup', () => { if (!drag) return; if (drag.gs) { const gs = drag.gs, rub = drag.rub; drag = null; if (rub && tqRubTwirl(t, i, preR, st, gs)) return tqEdited(t); if (gs.pts.length < 3 || tqStrokeLen(gs.pts) < 14) st.g.splice(st.g.indexOf(gs), 1); return tqEdited(t); } const o = drag.o; drag = null; if (o.ref === 'air' && (!o.mv || Math.hypot(o.mv.dx, o.mv.dy) < 8)) { st.objs.splice(st.objs.indexOf(o), 1); return tqEdited(t); }
      if (Q.mode === 'place') tqPut(t, i, preR, o);
      if (Q.mode === 'spin' && !o.mv && !o.tn && !o.pr && !o.hold) tqSettleIn(t, i, preR, o);
      if (o.mv && Math.hypot(o.mv.dx, o.mv.dy) < 8) o.mv = null; if (o.pr && Math.hypot(o.pr.dx, o.pr.dy) < 10) o.pr = null; if (o.tn) o.tn = clamp(o.tn, -12, 12);
      tqEdited(t); });
    cv.addEventListener('wheel', e => { if (far) return; const p = at(e), o = tqHitObj(t, i, preR, p.x, p.y); if (!o) return; e.preventDefault(); o.a = ((o.a || 0) + Math.sign(e.deltaY) * .13) % 6.283; if (!o.mv && !o.tn && !o.pr && !o.hold) tqSettleIn(t, i, preR, o); Q.run = null; redraw(); clearTimeout(cv._w); cv._w = setTimeout(() => tqEdited(t), 350); }, { passive: false });
    cv.addEventListener('dragover', e => { e.preventDefault(); card.classList.add('drop'); }); cv.addEventListener('dragleave', () => card.classList.remove('drop'));
    Q.dropAt = (k, cx, cy) => { if (far || !k || !tqCanAdd(b, t, k)) return; const p = at({ clientX: cx, clientY: cy }), o = { ref: tqNewRef(t, i, k), x: p.x, y: Math.min(p.y, TQ_GY - 4), a: 0 }; st.objs.push(o); if (k !== 'air') tqPut(t, i, preR, o); Q.sel = i; tqEdited(t); }; Q.dropCv = cv;
    cv.addEventListener('drop', e => { e.preventDefault(); card.classList.remove('drop'); if (far) return; const k = e.dataTransfer.getData('text/plain'); if (!k || !tqCanAdd(b, t, k)) return; const p = at(e), o = { ref: tqNewRef(t, i, k), x: p.x, y: Math.min(p.y, TQ_GY - 4), a: 0 }; st.objs.push(o); if (k !== 'air') tqPut(t, i, preR, o); Q.sel = i; tqEdited(t); });
    if (phone) $('tqHold').prepend(card); else strip.appendChild(card); });
  const add = document.createElement('button'); add.className = 'tqadd'; add.textContent = '+'; add.title = 'what comes next: it starts where the last one ended'; add.disabled = far; add.onclick = () => { const last = ideal.log[ideal.log.length - 1];
    const tn = tqTriedN(t); t.steps.push({ objs: last ? last.end.filter(o => o.ref !== 'air' && !o.gone && !(last.post[o.ref] && last.post[o.ref].gone) && (!o.ref.startsWith('o:') || tn >= t.steps.length)).map(o => ({ ref: o.ref, x: Math.round(o.x), y: Math.round(o.y), a: +o.a.toFixed(3) })) : [] }); Q.sel = t.steps.length - 1; tqEdited(t); }; if (phone) $('tqHold').querySelector('.tqtools').appendChild(add); else strip.querySelector('.tqp').after(add);
  // the heaps, things that came off in earlier pictures, and a puff of air
  const shelf = $('tqShelf'); shelf.innerHTML = ''; const outs = [], triedN = tqTriedN(t); ideal.log.forEach((r, i) => { if (i < triedN) r.born.forEach(nb => outs.push(nb.p)); }); // what came off shows up only once someone has really done it
  for (const k of tqShelf(b, t).concat(outs.map(p => p.id))) { const el = document.createElement('button'); el.className = 'ic tqi'; const c = document.createElement('canvas'); c.width = c.height = 84; c.style.width = c.style.height = '42px'; const g = c.getContext('2d'); g.scale(2, 2);
    if (k === 'arm') { g.translate(21, 21); g.scale(.3, .42); tqBody(g, { mat: 'arm', id: 'arm', shape: 'whole', mass: 99 }, 0, 0, 0); el.appendChild(c); el.title = 'somebody who is hurt holds out an arm'; }
    else if (k === 'air' || k === 'fire' || k === 'water' || k.startsWith('o:')) { const p = k === 'air' || k === 'fire' || k === 'water' ? { mat: k, shape: 'whole', id: k, mass: 1 } : outs.find(q => q.id === k); g.translate(21, k === 'fire' || k === 'water' ? 24 : 21); g.scale(k === 'fire' || k === 'water' ? .42 : .55, k === 'fire' || k === 'water' ? .42 : .55); tqBody(g, p, 0, 0, 0); el.appendChild(c);
      el.title = k === 'air' ? 'a puff of air: draw a move on it to blow' : k === 'fire' ? 'the camp fire: put things in it or hold them over it' : k === 'water' ? 'water: things put in it soak' : `made in picture ${k.slice(2).split('.')[0] * 1 + 1}`; if (k.startsWith('o:')) el.insertAdjacentHTML('beforeend', `<b>${k.slice(2).split('.')[0] * 1 + 1}</b>`); }
    else { const n = tqHave(b, k), left = k === 'fire' || k === 'water' ? n : n - tqUsed(t, k); el.appendChild(iconCanvas(k, 42)); if (left >= 1) el.insertAdjacentHTML('beforeend', `<b>${left}</b>`); el.title = itemName(k); }
    makeDraggable(el, k); tqTouchDrag(el, k); el.onclick = () => { if (el._dragged) { el._dragged = 0; return; } if (!tqCanAdd(b, t, k)) return; const i = Math.min(Q.sel || 0, t.steps.length - 1); if (i < 0 || far) return; const o = { ref: tqNewRef(t, i, k), x: 60 + (t.steps[i].objs.length * 47) % 220, y: 40, a: 0 }; t.steps[i].objs.push(o); tqSettleIn(t, i, ideal.log[i], o); tqEdited(t); }; shelf.appendChild(el); }
  const who = $('tqWho'); who.innerHTML = ''; const ad = b.people.filter(p => p.age >= 12); if (!ad.some(p => p.id === Q.pid)) Q.pid = (tqKnowers(b, t)[0] || ad.slice().sort((x, y) => (y.apt ? y.apt.hands : 0) - (x.apt ? x.apt.hands : 0))[0] || {}).id;
  for (const p of ad) { const sk = skillOf(p, 'tq:' + t.id), el = document.createElement('button'); el.className = 'tqf' + (p.id === Q.pid ? ' on' : ''); const c = document.createElement('canvas'); c.width = c.height = 88; c.style.width = c.style.height = '44px'; drawFace(c, p);
    const g = c.getContext('2d'); g.lineWidth = 6; g.strokeStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(44, 44, 40, 0, 7); g.stroke(); if (sk > 0) { g.strokeStyle = sk >= .15 ? '#f2a43a' : '#8a8676'; g.beginPath(); g.arc(44, 44, 40, -Math.PI / 2, -Math.PI / 2 + 6.283 * sk); g.stroke(); }
    el.appendChild(c); el.insertAdjacentHTML('beforeend', `<i>${'•'.repeat(tqTriesLeft(R, b, p))}</i>`); el.title = `${nameOf(R, p)}${sk >= .15 ? ' knows this' : sk > 0 ? ' has tried this' : ''}`; el.onclick = () => { Q.pid = p.id; renderTech(); }; who.appendChild(el); }
  for (const [el, x] of slid) el.scrollLeft = x; if (phone && Q.whoSeen !== Q.pid) { const f = who.querySelector('.on'); if (f) who.scrollLeft = f.offsetLeft - who.offsetLeft - 40; } Q.whoSeen = Q.pid; // rows keep their place when the screen is drawn again
  const okStone = tqPlaceOk(R, b, 'stone'); $('tqGround').classList.toggle('on', t.place !== 'stone'); $('tqStone').classList.toggle('on', t.place === 'stone'); $('tqStone').disabled = !okStone; $('tqStone').title = okStone ? 'on a big flat stone' : 'no flat stone near camp';
  for (const [id, surf] of [['tqDirt', 'ground'], ['tqWall', 'wall']]) { const bt = $(id); if (bt.dataset.drawn) continue; bt.dataset.drawn = 1; bt.textContent = ''; const c = document.createElement('canvas'); c.width = c.height = 56; c.style.width = c.style.height = '28px'; const g = c.getContext('2d'); g.scale(56 / TQ_DW * 1, 56 / TQ_DH); tqSurfaceBg(g, surf); g.setTransform(1, 0, 0, 1, 0, 0);
    const ink = tqInk(surf, 0); if (surf === 'wall') { g.fillStyle = ink.line; g.beginPath(); g.ellipse(28, 33, 9, 11, 0, 0, 7); g.fill(); for (let k = 0; k < 5; k++) { g.save(); g.translate(28, 30); g.rotate(-1.2 + k * .55); g.fillRect(-2.5, -24, 5, 14); g.restore(); } }
    else tqScratch(g, [[8, 38], [18, 18], [30, 34], [42, 14], [50, 28]], ink, 3, false, null, 3); bt.appendChild(stillPic(c)); }
  const wallOk = tqWallOk(R, b), onWall = tqSurface(t) === 'wall'; $('tqDirt').classList.toggle('on', !onWall); $('tqWall').classList.toggle('on', onWall); $('tqWall').disabled = !onWall && !wallOk;
  $('tqWall').title = onWall ? (far ? 'painted on a cave wall far from here: go back there to change it' : 'painted on the cave wall: it stays, and others can learn from it') : wallOk ? 'paint it on the cave wall: it stays, and others can learn from it' : !(R.cave && R.cave[b.camp]) ? 'only in a cave' : 'nobody has thought of painting on rock yet';
  $('tqDirt').title = onWall ? 'scratch a copy in the dirt here' : 'scratched in the dirt: it fades unless someone keeps it in their head';
  $('tqDirt').onclick = () => { if (!onWall) return; if (far) { const c = newTech(b, JSON.parse(JSON.stringify(t.steps)), { place: t.place, keep: 0, touch: tqDay(R), copyOf: t.id }); ui.tq.id = c.id; } else { t.medium = null; t.wall = null; t.touch = tqDay(R); } tqEdited(t); };
  $('tqWall').onclick = () => { if (onWall || !wallOk) return; t.medium = 'wall'; t.wall = b.camp; tqEdited(t); };
  $('tqGround').onclick = () => { t.place = 'ground'; tqEdited(t); }; $('tqStone').onclick = () => { t.place = 'stone'; tqEdited(t); };
  const P = b.people.find(p => p.id === Q.pid), miss = tqMissing(b, t), tired = P && !tqTriesLeft(R, b, P), placeBad = !tqPlaceOk(R, b, t.place), empty = !t.steps.some(s => s.objs.length);
  $('tqPlay').onclick = () => tqPlay(t, ideal); $('tqPlay').disabled = empty;
  $('tqTry').disabled = !P || tired || placeBad || empty; $('tqTry').title = miss.length ? 'still to be fetched: ' + miss.map(k => itemName(k).toLowerCase()).join(', ') : tired ? `${P ? nameOf(R, P) : ''} has tried enough today` : placeBad ? 'no flat stone near camp' : `${P ? nameOf(R, P) : ''} tries it for real`;
  $('tqTry').classList.toggle('miss', !!miss.length); $('tqTry').onclick = () => { if (miss.includes('arm')) return toast('Nobody is hurt or ill right now. That is good.'); if (miss.length) { t.want = R.day + 4 * TICKS_PER_DAY; return toast(`Still missing: ${miss.map(k => itemName(k).toLowerCase()).join(', ')}. It will be gathered or made.`); } const out = tqTry(R, b, t, Q.pid); if (out.why) return renderTech(); Q.run = { id: t.id, v: JSON.stringify(t.steps), out }; tqPlay(t, out, null, () => { $('tqRest').scrollTop = 0; /* what came of it */ if ((out.found || []).length) toast(out.found.join(' ')); }); };
  const prod = $('tqProd'); prod.innerHTML = ''; const known = tqAllSeenBefore(seen, t.steps.length), pr = known ? ideal.prods[ideal.prods.length - 1] : null;
  if (known && ideal.fire) { const c = document.createElement('canvas'); c.width = c.height = 96; c.style.width = c.style.height = '48px'; const g = c.getContext('2d'); g.scale(2, 2); tqFlame(g, 24, 44, .9); prod.appendChild(c); }
  else if (pr) { const c = document.createElement('canvas'); c.width = c.height = 96; c.style.width = c.style.height = '48px'; const g = c.getContext('2d'); g.scale(2, 2); g.translate(24, 24); { const z = pr.kind === 'travois' ? 22 / Math.max(...tqShape(pr).map(q => q[0])) : .6; g.scale(z, z); } tqBody(g, pr, 0, 0, pr.mat === 'stick' || pr.mat === 'pole' ? -.6 : 0); prod.appendChild(c);
    const gd = tqGood(pr); for (const [cap, sym] of [['cut', 'flake'], ['scrape', 'scrape'], ['chop', 'chop'], ['pound', 'strike'], ['dig', 'dig'], ['pierce', 'point'], ['bind', 'wrap'], ['cover', 'cover'], ['contain', 'carry'], ['haul', 'carry'], ['net', 'weave'], ['build', 'build'], ['music', 'music'], ['adorn', 'thread'], ['blow', 'blow'], ['launch', 'bend'], ['shot', 'arrow'], ['sew', 'needle'], ['wear', 'clothes'], ['keep', 'keep'], ['serve', 'serve']]) if (gd[cap] > 0) { const r = document.createElement('div'); r.className = 'tqbar'; r.title = cap; r.appendChild(symCanvas(sym, 18)); r.insertAdjacentHTML('beforeend', `<span><i style="width:${Math.min(100, gd[cap])}%"></i></span>`); prod.appendChild(r); }
    if (!tqAccepted(t)) prod.appendChild(tqCouncilBtn(t)); else {
    const k = document.createElement('div'); k.className = 'tqkeep'; k.innerHTML = `<button data-k="-1" title="fewer">−</button><output title="they make it when it is needed; ask for a number if you always want some at hand">${Math.floor(tqHas(b, t))} · ${tqKeepWord(t)}</output><button data-k="1" title="more">+</button>`;
    k.querySelectorAll('[data-k]').forEach(x => x.onclick = () => { tqAsk(t, +x.dataset.k); renderTech(); }); prod.appendChild(k); prod.appendChild(tqCouncilBtn(t)); } }
  if (known && ideal.fire && t.who) prod.appendChild(tqCouncilBtn(t));
  if (known && !prod.children.length) { const r = ideal.log.filter(r => r.sg.length || r.rub).pop(); if (r) { const c = document.createElement('canvas'); c.width = c.height = 96; c.style.width = c.style.height = '48px'; const g = c.getContext('2d'); g.scale(2, 2); tqResIcon(g, r.res, 24, 24, 1.5); prod.appendChild(c); } } // nothing to keep, but something was learnt
  if (!prod.children.length) prod.innerHTML = '<span class="q" title="nothing comes of it yet">?</span>';
  vsNext(t, ideal, known);
}
// the council's mark on a method: three people round a fire, with how they decided
function tqCouncilIcon(g, x, y, s, st) { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = '#ff9a3a'; g.beginPath(); g.moveTo(-3, 6); g.quadraticCurveTo(0, -4, 3, 6); g.fill();
  g.fillStyle = '#efe6d0'; for (const [hx, hy] of [[-10, 2], [0, -8], [10, 2]]) { g.beginPath(); g.arc(hx, hy, 3.2, 0, 7); g.fill(); g.beginPath(); g.ellipse(hx, hy + 7, 4, 3, 0, Math.PI, 0); g.fill(); }
  if (st === 'yes') { g.strokeStyle = '#8fd07a'; g.lineWidth = 3; g.beginPath(); g.moveTo(4, 10); g.lineTo(8, 14); g.lineTo(15, 5); g.stroke(); }
  else if (st === 'better') { g.fillStyle = '#f2b24a'; g.font = 'bold 13px system-ui'; g.fillText('?', 8, 15); }
  else if (st === 'aside') { g.strokeStyle = '#a9a48f'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(5, 6); g.lineTo(14, 15); g.moveTo(14, 6); g.lineTo(5, 15); g.stroke(); }
  g.restore(); }
function tqCouncilBtn(t) { const st = tqCouncilState(t), bt = document.createElement('button'); bt.className = 'tqcouncil ' + st; const c = document.createElement('canvas'); c.width = c.height = 64; c.style.width = c.style.height = '32px'; tqCouncilIcon(c.getContext('2d'), 30, 30, 1.6, st); bt.appendChild(c);
  bt.title = { none: 'Someone must do it for real before the council can talk it over', new: 'Not talked over yet: only those who tried it know it. Bring it to the council', better: 'The council asked for a better way: change it or show it works, then bring it again', aside: 'The council set it aside', yes: 'The council accepted it: the makers can do it, and it is taught at gatherings' }[st];
  bt.onclick = () => { closeTech(); openLab(); }; return bt; }
// in the council: the ways of doing things that people have worked out, to be talked over
function tqCouncilBox(el, b) { const ts = (b.techs || []).filter(t => t.who && tqCouncilState(t) !== 'aside'); if (!ts.length) return;
  const d = document.createElement('div'); d.className = 'pend tqcbox'; d.innerHTML = '<h3>Ways of doing things</h3><p class="note">A way someone worked out at the bench spreads only once the council accepts it: then the makers do it every day and those who know it show the others.</p>';
  for (const t of ts) { const st = tqCouncilState(t), row = document.createElement('div'); row.className = 'st'; const c = document.createElement('canvas'); c.width = c.height = 64; c.style.width = c.style.height = '32px'; tqCouncilIcon(c.getContext('2d'), 30, 30, 1.6, st); row.appendChild(c);
    const name = t.name || tqLabel(b, t), how = st === 'yes' ? 'accepted' : st === 'better' ? 'they asked for a surer or better way' : `worked out by ${t.who}, ${t.okN || 0} of ${t.tries || 0} tries worked`;
    row.insertAdjacentHTML('beforeend', `<span><b>${esc(name[0].toUpperCase() + name.slice(1))}</b> <small>${esc(how)}</small></span>`);
    if (st !== 'yes') { const go = document.createElement('button'); go.className = 'primary'; go.textContent = 'Talk it over'; go.disabled = (b.tries || 0) <= 0; go.title = go.disabled ? 'no topics left tonight' : 'costs one topic'; go.onclick = () => { const r = tqCouncilTalk(R, b, t); if (r.text) { ui.lab.last = { ok: r.v === 'yes', text: r.text }; } renderLab(); if (typeof refreshTalk === 'function') refreshTalk(true); }; row.appendChild(go); }
    const ab = document.createElement('button'); ab.textContent = 'Set aside'; ab.onclick = () => { tqSetAside(b, t); renderLab(); }; row.appendChild(ab);
    const op = document.createElement('button'); op.textContent = 'See it'; op.onclick = () => { closeLab(); openTech(t.id); }; row.appendChild(op); d.appendChild(row); }
  el.appendChild(d); }
function clackSound() { try { const ac = window.__tqAC || (window.__tqAC = new AudioContext()), n = ac.createBufferSource(), bf = ac.createBuffer(1, 2400, 48000), d = bf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / 260); n.buffer = bf; const g = ac.createGain(); g.gain.value = .35; const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2400; n.connect(bp).connect(g).connect(ac.destination); n.start(); } catch (e) {} }
// the picture of an idea about something new, for the council
function signIcon(w, s) { const cv = document.createElement('canvas'), dpr = Math.min(2, devicePixelRatio || 1); cv.width = cv.height = s * dpr; cv.style.width = cv.style.height = s + 'px'; const g = cv.getContext('2d'), u = s / 40; g.scale(dpr, dpr); if (w === 'green' || w === 'tea') return iconCanvas(w === 'tea' ? 'f:willow' : 'f:malachite', s);
  g.fillStyle = '#4a3a2a'; g.beginPath(); g.arc(20 * u, 20 * u, 18 * u, 0, 7); g.fill(); tqResIcon(g, { poultice: 'salve', bore: 'flute', ornament: 'beads', draft: 'flare', blowpipe: 'jet', string: 'bow' }[w] || w, 20 * u, 20 * u, 1.15 * u); return cv; }
// what has been watched since the method was last changed: results stay hidden until then, so nothing shows before it happens
// (moments that somebody really did stay seen, also when more moments are drawn after them)
function tqSeen(t) { const S = t.seenV === JSON.stringify(t.steps) ? new Set(t.seenS || []) : new Set(); for (let i = tqTriedN(t) - 1; i >= 0; i--) S.add(i); return S; }
function tqMarkSeen(t, i) { const v = JSON.stringify(t.steps); if (t.seenV !== v) { t.seenV = v; t.seenS = []; } if (!t.seenS.includes(i)) t.seenS.push(i); }
const tqAllSeenBefore = (seen, i) => { for (let k = 0; k < i; k++) if (!seen.has(k)) return false; return true; };
function tqEdited(t) { t.touch = tqDay(R); ui.tq.run = null; renderTech(); }
// play the strip (or one picture): every frame of the scene, with sparks, chips, smoke and flame
function tqPlay(t, out, only, done) { if (tqAnim) tqAnim.stop = 1; const cv = document.querySelector('#tq .tqp > canvas'), cvD = ui.tq.cvD; if (!cv) return; const A = tqAnim = { stop: 0 }; let i = only != null ? only : 0, f = 0, last = 0, clacked = {};
  const END = TQ_N + 30, close = TQ_SMALL.matches, cam = Object.assign({}, TQ_FULL); let look = null; if (cvD) tqDrawing(cvD, t, out, i);
  (function step(now) { if (A.stop || !$('tq').classList.contains('on')) return; if (i >= t.steps.length || (only != null && i > only)) { A.stop = 1; renderTech(); if (done) done(); return; }
    if (now - last > (close ? 46 : 30)) { last = now; const r = out.log[i]; if (close && r) { if (!f) look = tqAim(t, i, r); for (const k in cam) cam[k] += (look[k] - cam[k]) * .22; } // on a phone slower and closer
      if (!r) { i++; f = 0; if (cvD && i < t.steps.length) tqDrawing(cvD, t, out, i); } else { tqPanel(cv, t, i, r, Object.assign(f > TQ_N ? { f: Math.min(f, END), badge: f >= END } : { f }, close ? { cam } : null)); cv.parentElement.classList.add('play');
      for (const e of r.ev) if (e.f === f && /hit|flake|split|bruise|beat|twang/.test(e.k) && !clacked[i + e.k + (e.k === 'beat' ? f : '')]) { clacked[i + e.k + (e.k === 'beat' ? f : '')] = 1; clackSound(); }
      f++; if (f > END) { cv.parentElement.classList.remove('play'); tqMarkSeen(t, i); i++; f = 0; if (cvD) tqDrawing(cvD, t, out, Math.min(i, t.steps.length - 1)); } } }
    requestAnimationFrame(step); })(performance.now()); }
// ---------------------------------------------------------------- the fire box Around the fire
function fireBoxHtml(b) {
  const out = !b.fire.lit, made = !!b.known.fireMadeBy, drafts = (b.techs || []).filter(t => t.draft && !t.who);
  if (made && !out) return '';
  let h = `<div class="council cFire"><div class="clab"><span>${out ? 'Get fire back' : 'Fire is burning'}</span><b>${out ? 'no fire' : 'keep it alive'}</b></div>`;
  if (out) {
    const lit = R.fires && R.fires.length ? R.fires.map(f => f.idx).sort((x, y) => dist(R, b.camp, x) - dist(R, b.camp, y))[0] : -1;
    h += `<p class="try"><b>Fire from the sky.</b> ${lit >= 0 ? `Something is burning ${Math.round(dist(R, b.camp, lit))} tiles to the ${dirName(R, b.camp, lit)}. Right-click it to carry fire home.` : 'Lightning sometimes sets the woods alight on hot summer days. Watch for smoke.'}</p>`;
  } else h += `<p class="note">Keep it fed, and keep it out of the rain: if it dies, you are back to wet ashes. Nobody knows yet how to make fire.</p>`;
  if (!made) h += `<p class="try"><b>Keep your eyes open at work.</b> ${drafts.length ? drafts.map(t => `${esc(t.seenBy)} saw something strange. <a href="#" data-tq="${t.id}">See what happened</a>`).join('<br>') : 'People who knap stone, bore holes and shape wood may see something strange. Put someone to making things.'}</p>`;
  if (made && out) h += `<p class="note">Someone knows how to make fire: they will light it again at dusk.</p>`;
  return h + '</div>';
}
// a stick twirled between the palms: bands run round it, so it reads as spinning on its length
function tqTwirlMarks(g, p, pos, ph) { const P = tqShape(p); let L = 0; for (const q of P) L = Math.max(L, Math.abs(q[0])); const c = Math.cos(pos[2]), s = Math.sin(pos[2]);
  g.save(); g.strokeStyle = 'rgba(255,240,200,.75)'; g.lineWidth = 2; g.lineCap = 'round';
  for (let j = 0; j < 5; j++) { const u = ((j / 5 + ph * .02) % 1 + 1) % 1, x = -L * .8 + u * L * 1.6, w = 3.5 * Math.sin(u * Math.PI * 2 + ph * .4);
    const ax = pos[0] + x * c, ay = pos[1] + x * s; g.beginPath(); g.moveTo(ax - s * w - c * 2, ay + c * w - s * 2); g.lineTo(ax + s * w + c * 2, ay - c * w + s * 2); g.stroke(); }
  tqLoops(g, pos[0], pos[1], ph > 0 ? 1 : -1); g.restore(); }
// palms rubbed along or round a hard thing (a stick, a stone) twirl it: the number of back-and-forths or circles sets how long
function tqRubTwirl(t, i, preR, st, gs) {
  const pc = o => o && o.ref !== 'air' ? ((preR && preR.pre[o.ref]) || tqFresh(o.ref, true, () => .5)) : null, kind = o => { const q = pc(o), M = q && TQ_MAT[q.mat] || {}; return !q ? 0 : M.soft || M.fibre ? 1 : 2; }, P = gs.pts;
  if (P.length < 3) return false; let soft = 0; for (const [x, y] of P) if (kind(tqHitObj(t, i, preR, x, y)) === 1) soft++; if (soft > P.length * .3) return false; // over fibres: it stays a twist
  let best = null, bf = .6;
  for (const o of st.objs) { if (kind(o) !== 2) continue; const q = pc(o), sh = tqShape(q); let L = 6; for (const v of sh) L = Math.max(L, Math.abs(v[0])); const c = Math.cos(o.a || 0), sn = Math.sin(o.a || 0);
    let n = 0; for (const [x, y] of P) { const dx = x - o.x, dy = y - o.y, al = dx * c + dy * sn, pe = -dx * sn + dy * c; if (Math.abs(al) < L + 12 && Math.abs(pe) < 32) n++; } if (n / P.length > bf) { bf = n / P.length; best = o; } }
  if (!best) return false;
  // back-and-forths across the thing, or turns round it
  const c = Math.cos(best.a || 0), sn = Math.sin(best.a || 0); let rev = 0, last = 0, sweep = 0;
  for (let k = 1; k < P.length; k++) { const dx = P[k][0] - P[k - 1][0], dy = P[k][1] - P[k - 1][1], pe = -dx * sn + dy * c, sg = Math.abs(pe) > 1.5 ? Math.sign(pe) : 0; if (sg && last && sg !== last) rev++; if (sg) last = sg;
    let d = Math.atan2(P[k][1] - best.y, P[k][0] - best.x) - Math.atan2(P[k - 1][1] - best.y, P[k - 1][0] - best.x); if (d > Math.PI) d -= 6.283; if (d < -Math.PI) d += 6.283; sweep += d; }
  const turns = Math.max(rev / 2, Math.abs(sweep) / 6.283); best.tn = clamp(Math.round(turns * 2) / 2 || 1, 1, 12) * (sweep < -3 ? -1 : 1);
  st.g.splice(st.g.indexOf(gs), 1); return true;
}
// the palms' zigzag drawn along a twirled stick: more back-and-forths, longer twirling
function tqZig(g, p, pos, n) { const P = tqShape(p); let L = 6; for (const q of P) L = Math.max(L, Math.abs(q[0])); const c = Math.cos(pos[2]), s = Math.sin(pos[2]), k = Math.max(2, Math.round(Math.abs(n) * 2));
  g.save(); g.strokeStyle = TQ_GCOL.twist; g.lineWidth = 2.2; g.lineCap = g.lineJoin = 'round'; g.beginPath();
  for (let j = 0; j <= k; j++) { const al = -L * .75 + 1.5 * L * j / k, pe = j % 2 ? 11 : -11, x = pos[0] + al * c - pe * s, y = pos[1] + al * s + pe * c; j ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); g.restore(); }
