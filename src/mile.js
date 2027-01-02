// ------------------------------------------------------------- big moments: a small illustrated scene that explains a major discovery
const MILES = [
  { k: 'firemade', test: b => !!b.known.fireMadeBy, title: 'Fire at will',
    text: b => `For the first time, your people made fire when they wanted it, with a ${CONCEPTS[b.known.fireMadeBy] ? CONCEPTS[b.known.fireMadeBy].short.toLowerCase() : 'kit'} they prepared themselves. No more waiting for lightning, no more grief when the rain drowns the flames. This is the beginning of civilisation. Fire now opens new questions: roasting and smoking food, hardening wooden points, baking clay, gluing with tar, keeping beasts and cold away. When the fire goes out, the fire-maker lights it again at dusk.` },
  { k: 'fire', test: b => b.fire.lit && !!(b.known.fireFound || (b.known.fireMade && !b.known.fireMadeBy)), title: 'Fire!',
    text: b => `${b.known.fireMade ? 'Your people made fire with their own hands.' : 'Your people carried fire home from the wildfire.'} That night nobody sleeps. They dance around the flames, the old ones tell stories, and someone beats out a rhythm. Fire keeps the cold and the beasts away, cooks food so it goes further, and keeps the band talking late into the night: the council grows stronger and meets every evening. Now it must never go out.` },
  { k: 'cave', test: () => !!caveSeen(), title: 'A cave!', at: () => caveSeen(),
    text: () => 'Scouts found a cave in the rock. Inside it is dry and out of the wind, with room for the whole band. A fire lit in a cave does not drown in the rain, the cold bites less, and beasts think twice before coming in. Caves are rare: move camp here (Move camp, then click the cave) and it becomes a place to come back to, season after season.' },
  { k: 'tool', test: b => Object.values(b.designs).some(d => d.made && !d.props.isCord), title: 'The first tool',
    text: b => { const d = Object.values(b.designs).find(x => x.made && !x.props.isCord); return `The makers finished the first ${d ? d.name : 'tool'}. Everyone wants to hold it. What a thing can do is decided by the world, not by its name: look at what it is good for on the making bench. Your people will make more when they need them.`; } },
  { k: 'wise', test: b => (b.wiseLog || []).some(w => w.d), title: 'Someone sees further',
    text: b => { const w = (b.wiseLog || []).filter(w => w.d).pop(); return `${w ? w.text.split('. ').slice(0, 2).join('. ').replace(/\.$/, '') + '.' : ''} People who do the same work for a long time may become wise in it. Find them in the Population tab: through them you open the workbench and the fire designer.`; } },
  { k: 'music', test: b => typeof musicLevel === 'function' && musicLevel(b) > 0, title: 'Music',
    text: () => 'The first instrument is played at the fire. Beat sticks, a drum or a flute: the evenings fill with song. Music lifts the mood when life is hard, makes the council stronger, and helps people learn from their work, so the wise appear sooner. Better instruments, and more of them, do more.' },
  { k: 'paint', test: b => knows(b, 'paint'), title: 'Pictures on the rock',
    text: () => 'Red ochre on stone: a hand, then a deer, then the whole hunt. The young can now see how a hunt goes before they ever join one. Teaching at the gatherings goes faster, and the dead can be buried with ochre.' },
  { k: 'feast', test: b => (b.feasts || 0) > 0, title: 'A feast',
    text: () => 'The hunters came home with a big kill while everyone was well fed. Instead of letting the meat rot, everyone eats their fill around the fire, and the best hunter acts out the chase. A feast lifts everyone\'s spirits for days and gives the storytellers and musicians something to sing about.' },
  { k: 'burial', test: b => (b.burials || 0) > 0, title: 'Remembering the dead',
    text: () => 'For the first time the band buries one of its own with red ochre and keeps watch at the fire. They tell what the dead person did and go over the skills they had, so that what their hands knew is not lost with them. From now on, the skills of those who die pass partly to others.' },
  { k: 'proposition', test: b => projOn(b), title: 'Working together',
    text: b => `${b.know.who.proposition || 'A thinker'} asked the band a new question: what if, instead of each making small things alone, they planned one great thing together, each doing what they know best? From now on you can choose a place in the open and draw a great work there (Buildings, Culture): stones, timber, earth, in any shape you like. Whoever carries the plan has to teach it to the young, because some works take longer than a lifetime.` },
  { k: 'monument', test: b => (b.projects || []).some(p => p.done && p.pw > .05), title: 'A great work stands', at: () => { const P = R.band.projects.find(p => p.done); return P ? P.tile : null; },
    text: b => { const P = b.projects.find(p => p.done), y = Math.round((P.done - P.day) / 36) / 10, n = Object.keys(P.hands).length; return `"${wkName(P)}" stands. ${n} people worked on it, over ${y} years. It strengthens the council and lifts spirits, most of all while the band camps nearby, and on the longest day people come together there. You can always go on with it: draw something new, and let the council talk about it.`; } },
  { k: 'sunstone', test: b => (b.projects || []).some(p => p.lit), title: 'The sun keeps its promise', at: () => { const P = R.band.projects.find(p => p.lit); return P ? P.tile : null; },
    text: b => { const P = b.projects.find(p => p.lit); return `They stood there in the dark, and nobody said a word. Then the light came, exactly where the stones of "${wkName(P)}" said it would: ${TURNS[P.lit.k].name}. A pile of rocks now knows something about the sky. From today your people can count the days, and they know when to be where.`; } },
  { k: 'return', test: b => (b.returns || 0) > 0 && !b.trek, title: 'We know this place',
    text: () => 'The band has come back to a place where it lived before. The old camp still shows, and so does whatever they could not carry and nobody took. Nobody has to search for water. From now on, look in the Notebook before you move: it holds the places they remember, and what each season is good for there.' },
  { k: 'planted', test: b => (b.planted || 0) > 0 || b.fields.length > 0, title: 'Food put into the ground',
    text: b => (b.hearthPlanted && HEARTHS[R.hearth] ? `${SRC_KINDS[b.hearthPlanted].name}. In ${HEARTHS[R.hearth].where}, about ${HEARTHS[R.hearth].years} years ago, people began with the same plant. ` : '') + 'Every animal takes from the ground. Today, for the first time, someone put food back in and walked away hungry, trusting next year. In a few places on Earth, after the ice, this small thing changed everything. Come back when the plants bear, or the birds will eat for you.' },
  { k: 'winter', test: b => (b.winters || 0) > 0, title: 'A whole winter in one place',
    text: () => 'The cold came and the band did not walk. It stayed in its camp and lived on what it had carried in while the days were long. Now it knows that this can be done. A camp to return to every winter is almost a home.' },
  { k: 'settle', test: b => !!b.settled, title: 'They stopped walking',
    text: () => 'Nobody decided it on one day. There were fields to tend, and roofs to keep, and when the others used to pack, nobody did. Now the same people wake up on the same ground every morning. They can own more than they can carry, and the land around them will feel it.' },
  { k: 'herd', test: b => !!(b.know.herd && b.know.herd.herd), title: 'The first herd',
    text: () => 'The young ones were born among people, and they do not run. For as long as anyone remembers, meat was something you ran after. Now it walks home in the evening. Animals need grass and care, every day, also when people are tired.' },
  { k: 'pottery', test: b => knowsFlag(b, 'fireClay'), title: 'Pottery',
    text: () => 'Clay that went into the kiln soft came out hard and ringing like stone, and water no longer melts it. Fired pots hold water and food, and keep them safe from mice and damp.' },
  { k: 'copper', test: b => knowsFlag(b, 'smelt'), title: 'Metal',
    text: () => 'Green stone went into the sealed furnace, and red metal came out. Copper can be hammered into blades and bent without breaking. Only the hottest fires, fed with charcoal and air, can do this.' },
];
function caveSeen() { const F = R._fog; if (!F || !R.cave) return null; for (let i = 0; i < R.N; i++) if (R.cave[i] && F.explored[i]) return i; return null; }
function mileWatch() {
  if (!R || !R.band || R.band.gone) return; const b = R.band; b.miles = b.miles || {}; histStep(R, b);
  ui.mileQ = ui.mileQ || [];
  for (const m of MILES) if (!(m.k in b.miles) && m.test(b)) { b.miles[m.k] = R.day; ui.mileQ.push(m.k); }
  const busy = ['planet', 'tq', 'lab', 'kiln', 'mile', 'proj', 'built', 'hi'].some(id => $(id) && $(id).classList.contains('on'));
  if (!busy && ui.mileQ.length) openMile(ui.mileQ.shift()); else if (!busy) builtWatch();
}
function openMile(k) {
  const m = MILES.find(x => x.k === k); if (!m) return;
  ui.mile = { k, t0: performance.now() }; ui.wasSpeedM = ui.speed; setSpeed(0); if (m.at) { const i = m.at(); if (i != null) centerOn(i); }
  histStep(R, R.band); const gi0 = R.band.hist.e.findIndex(e => (HIST_SCENE[e.k] || e.k) === k), ge = R.band.hist.e[gi0];
  if (ge && greatOf(ge.k).era) { const fast = ui.wasSpeedM; ui.mile = null; HU.say = m.text(R.band); openHist(gi0, true); HU.speed = fast; return; } // a new time: the whole history so far opens instead (historyui.js)
  $('mileH').hidden = !ge || !histReady(R.band);
  $('mileT').textContent = m.title; $('mileP').textContent = m.text(R.band);
  $('mile').classList.add('on'); mileAnim();
}
function closeMile() { $('mile').classList.remove('on'); ui.mile = null; setSpeed(ui.wasSpeedM || 1); }
function mileAnim() {
  if (!ui.mile) return; requestAnimationFrame(mileAnim);
  const cv = $('mileC'), g = cv.getContext('2d'), W = cv.width, H = cv.height, t = (performance.now() - ui.mile.t0) / 1000;
  drawScene(g, W, H, t, ui.mile.k);
}
// --- the scene: night, a fire in the middle, figures in silhouette lit from the fire
function drawScene(g, W, H, t, k, was) { // was: whether a fire burned on that day, for a day long past
  const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#0b0f22'); sky.addColorStop(.6, '#2a1a2a'); sky.addColorStop(1, '#3a2418');
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 60; i++) { const x = hash2(i, 1, 7) * W, y = hash2(i, 2, 7) * H * .5, a = .4 + .6 * Math.abs(Math.sin(t * .8 + i)); g.fillStyle = `rgba(255,250,230,${a * .7})`; g.fillRect(x, y, 1.4, 1.4); }
  // hills and ground
  g.fillStyle = '#1a1410'; g.beginPath(); g.moveTo(0, H * .62); for (let x = 0; x <= W; x += 20) g.lineTo(x, H * .6 - Math.sin(x / 90) * 14 - Math.sin(x / 37) * 5); g.lineTo(W, H); g.lineTo(0, H); g.fill();
  const gy = H * .78, fx = W / 2, fy = gy + 6;
  if (k === 'monument' || k === 'sunstone') { const P = R && R.band && (R.band.projects || []).find(p => k === 'monument' ? p.done : p.lit); if (P) { wkScene(g, P, W, H, k === 'sunstone' ? { turn: P.lit.k, t } : { doy: 90, hour: .12, t }); return; } }
  if (k === 'monument') { for (let i = 0; i < 9; i++) { const a = Math.PI * (.05 + i / 8 * .9), x = W / 2 + Math.cos(a) * W * .38, h = 70 + (i % 2) * 12; g.fillStyle = '#3a3630'; g.fillRect(x - 13, gy - h - 6, 26, h); g.fillStyle = 'rgba(255,170,90,.25)'; g.fillRect(x + 4, gy - h - 6, 7, h); }
    g.fillStyle = 'rgba(255,220,150,.9)'; g.beginPath(); g.arc(W * .5, gy - 120, 16, 0, 7); g.fill(); }
  if (k === 'cave') { // a cliff with a dark mouth, fire glow inside
    g.fillStyle = '#4a4038'; g.beginPath(); g.moveTo(W * .12, gy); g.lineTo(W * .16, H * .2); g.quadraticCurveTo(W * .5, H * .02, W * .84, H * .22); g.lineTo(W * .9, gy); g.fill();
    g.fillStyle = '#5e544a'; g.beginPath(); g.moveTo(W * .2, H * .25); g.quadraticCurveTo(W * .45, H * .08, W * .7, H * .2); g.lineTo(W * .6, H * .3); g.quadraticCurveTo(W * .4, H * .2, W * .2, H * .25); g.fill();
    g.fillStyle = '#0c0806'; g.beginPath(); g.moveTo(W * .36, gy); g.quadraticCurveTo(W * .36, H * .3, W * .5, H * .28); g.quadraticCurveTo(W * .64, H * .3, W * .64, gy); g.fill();
    const cg = g.createRadialGradient(W * .5, gy - 20, 4, W * .5, gy - 20, 90); cg.addColorStop(0, `rgba(255,150,60,${.35 + Math.sin(t * 7) * .05})`); cg.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = cg; g.fillRect(W * .36, H * .28, W * .28, gy - H * .28);
  }
  if (k === 'paint') { // a rock face behind, with pictures
    g.fillStyle = '#4a3a30'; g.beginPath(); g.moveTo(0, H * .12); g.quadraticCurveTo(W * .3, H * .02, W * .55, H * .18); g.lineTo(W * .62, gy); g.lineTo(0, gy); g.fill();
    const n = Math.min(6, Math.floor(t / .8) + 1);
    for (let i = 0; i < n; i++) { const x = 40 + i * 52, y = 70 + (i % 2) * 40; g.fillStyle = 'rgba(179,64,42,.85)';
      if (i % 3 === 0) { blobHand(g, x, y); } else { g.beginPath(); g.ellipse(x, y, 16, 8, 0, 0, 7); g.fill(); g.fillRect(x - 12, y + 4, 3, 12); g.fillRect(x + 9, y + 4, 3, 12); g.fillRect(x + 12, y - 14, 3, 10); g.fillRect(x + 14, y - 16, 8, 3); } }
  }
  // with no fire yet the band sits by a cold hearth under the moon
  let lit = true; try { lit = k === 'fire' || k === 'firemade' || !R || !R.band || (was != null ? was : !!R.band.fire.lit); } catch (e) { lit = true; }
  if (!lit && !['pottery', 'copper', 'cave'].includes(k)) {
    g.fillStyle = 'rgba(240,236,214,.95)'; g.beginPath(); g.arc(W * .82, H * .16, 18, 0, 7); g.fill();
    const mg = g.createRadialGradient(fx, fy, 5, fx, fy, 300); mg.addColorStop(0, 'rgba(150,170,210,.22)'); mg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = mg; g.fillRect(0, 0, W, H);
    const cast = SCENES[k] || SCENES.fire, ring = cast.map((pose, i) => { const a = Math.PI * 2 * i / cast.length + .3, c = Math.cos(a); const front = Math.sin(a) > 0; return { pose, i, x: fx + c * 210 + (front && Math.abs(c) < .45 ? (c < 0 ? -1 : 1) * 110 : 0), y: fy + Math.sin(a) * 40, back: !front }; });
    sceneBack(g, W, gy, k);
    for (const f of ring.filter(f => f.back)) fig(g, f.x, f.y, 34, f.pose, t * .3, f.i);
    g.fillStyle = '#4a4640'; for (let i = 0; i < 7; i++) { const a = Math.PI * 2 * i / 7; g.beginPath(); g.ellipse(fx + Math.cos(a) * 26, fy + Math.sin(a) * 8, 8, 5, 0, 0, 7); g.fill(); }
    g.fillStyle = '#2a2622'; g.beginPath(); g.ellipse(fx, fy, 18, 5, 0, 0, 7); g.fill();
    for (const f of ring.filter(f => !f.back)) fig(g, f.x, f.y, 44, f.pose, t * .3, f.i);
    return;
  }
  // the ground lit by the fire
  sceneBack(g, W, gy, k);
  const glow = 1 + Math.sin(t * 9) * .05 + Math.sin(t * 13.7) * .04;
  const lg = g.createRadialGradient(fx, fy, 5, fx, fy, 260 * glow); lg.addColorStop(0, 'rgba(255,160,60,.55)'); lg.addColorStop(.4, 'rgba(200,90,30,.18)'); lg.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = lg; g.fillRect(0, 0, W, H);
  // figures behind the fire, then the fire, then figures in front
  const cast = SCENES[k] || SCENES.fire, ring = cast.map((pose, i) => { const a = Math.PI * 2 * i / cast.length + .3; const c = Math.cos(a), front = Math.sin(a) > 0; return { pose, i, x: fx + c * 210 + (front && Math.abs(c) < .45 ? (c < 0 ? -1 : 1) * 110 : 0), y: fy + Math.sin(a) * 40, back: !front }; });
  if (k === 'burial') { g.fillStyle = '#5a3a28'; g.beginPath(); g.ellipse(fx + 120, gy + 8, 46, 12, 0, Math.PI, 0); g.fill(); g.fillStyle = 'rgba(179,64,42,.9)'; for (let i = 0; i < 9; i++) g.fillRect(fx + 84 + i * 8, gy + 2 - Math.sin(i / 8 * Math.PI) * 9, 4, 3); }
  for (const f of ring.filter(f => f.back)) fig(g, f.x, f.y, 34, f.pose, t, f.i);
  if (k === 'pottery' || k === 'copper') kilnGlow(g, fx, fy, t, k); else if (k === 'cave') fireAt(g, fx, gy - 4, t * .8, false); else fireAt(g, fx, fy, t, k === 'feast');
  if (k === 'dog') sceneWolf(g, W, gy);
  for (const f of ring.filter(f => !f.back)) fig(g, f.x, f.y, 44, f.pose, t, f.i);
}
// what stands behind the people, in the last light: huts, a herd, young plants
function sceneBack(g, W, gy, k) {
  const el = (x, y, a, b) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); };
  if (k === 'settle') for (const [x, s] of [[.1, 62], [.24, 78], [.77, 80], [.92, 60]]) { const X = W * x, Y = gy - 18; g.fillStyle = '#3b2a1c'; g.beginPath(); g.moveTo(X - s * .8, Y); g.quadraticCurveTo(X - s * .5, Y - s * .8, X, Y - s * 1.1); g.quadraticCurveTo(X + s * .5, Y - s * .8, X + s * .8, Y); g.fill(); g.strokeStyle = 'rgba(255,170,90,.18)'; g.lineWidth = 1.5; for (let q = -3; q <= 3; q++) { g.beginPath(); g.moveTo(X + q * 2, Y - s * 1.08); g.quadraticCurveTo(X + q * s * .14, Y - s * .6, X + q * s * .24, Y); g.stroke(); } g.fillStyle = 'rgba(255,160,70,.8)'; g.beginPath(); g.moveTo(X - s * .16, Y); g.quadraticCurveTo(X, Y - s * .62, X + s * .16, Y); g.fill(); }
  if (k === 'herd') for (const [x, s, d] of [[.08, 34, 1], [.19, 26, 1], [.3, 38, -1], [.72, 30, 1], [.83, 40, -1], [.94, 28, -1]]) { const X = W * x, Y = gy - 16; g.fillStyle = '#2c2018'; el(X, Y - s * .75, s * .62, s * .34); el(X + s * .72 * d, Y - s * 1.02, s * .24, s * .15); for (const q of [-.42, -.28, .28, .42]) g.fillRect(X + q * s - 1.5, Y - s * .6, s * .09, s * .6); g.strokeStyle = '#2c2018'; g.lineWidth = s * .2; g.beginPath(); g.moveTo(X + s * .45 * d, Y - s * .8); g.lineTo(X + s * .68 * d, Y - s); g.stroke(); g.lineWidth = s * .06; g.beginPath(); g.moveTo(X + s * .66 * d, Y - s * 1.12); g.quadraticCurveTo(X + s * .5 * d, Y - s * 1.5, X + s * .34 * d, Y - s * 1.28); g.stroke(); g.strokeStyle = 'rgba(255,150,60,.4)'; g.lineWidth = 1.2; g.beginPath(); g.ellipse(X, Y - s * .75, s * .62, s * .34, 0, x < .5 ? -1 : 2.2, x < .5 ? .6 : 4); g.stroke(); }
}
// a wolf lying down beside the people, its back lit by the fire
function sceneWolf(g, W, gy) { const X = W * .4, Y = gy + 46, body = new Path2D(); body.moveTo(X - 44, Y); body.quadraticCurveTo(X - 46, Y - 22, X - 20, Y - 22); body.quadraticCurveTo(X + 6, Y - 24, X + 16, Y - 32); body.lineTo(X + 18, Y - 46); body.lineTo(X + 25, Y - 38); body.lineTo(X + 31, Y - 45); body.lineTo(X + 34, Y - 34); body.lineTo(X + 48, Y - 27); body.lineTo(X + 46, Y - 22); body.quadraticCurveTo(X + 32, Y - 20, X + 28, Y - 12); body.lineTo(X + 40, Y); body.closePath();
  g.fillStyle = '#1c120c'; g.fill(body); g.strokeStyle = '#1c120c'; g.lineWidth = 8; g.beginPath(); g.moveTo(X - 40, Y - 4); g.quadraticCurveTo(X - 62, Y - 2, X - 66, Y - 10); g.stroke(); g.strokeStyle = 'rgba(255,160,70,.75)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(X - 20, Y - 22); g.quadraticCurveTo(X + 6, Y - 24, X + 16, Y - 32); g.lineTo(X + 18, Y - 46); g.lineTo(X + 25, Y - 38); g.lineTo(X + 31, Y - 45); g.lineTo(X + 34, Y - 34); g.lineTo(X + 48, Y - 27); g.stroke(); }
const SCENES = {
  start: ['walk', 'hold', 'walk', 'story', 'walk', 'child', 'walk', 'walk'],
  settle: ['sit', 'story', 'eat', 'sit', 'dance', 'child', 'child'],
  herd: ['sit', 'clap', 'story', 'sit', 'child'],
  dog: ['sit', 'sit', 'story', 'child', 'eat'],
  trade: ['hold', 'sit', 'story', 'hold', 'sit', 'hold', 'sit'],
  marry: ['dance', 'clap', 'dance', 'flute', 'dance', 'clap', 'drum', 'child'],
  ally: ['story', 'eat', 'hold', 'eat', 'story', 'eat', 'sit'],
  war: ['hunt', 'hunt', 'mourn', 'hunt', 'hunt'],
  land: ['walk', 'walk', 'hold', 'walk', 'child', 'walk'],
  loss: ['mourn', 'mourn', 'sit', 'mourn'],
  proposition: ['story', 'sit', 'hold', 'sit', 'sit', 'story', 'child'],
  sunstone: ['mourn', 'story', 'child'],
  monument: ['dance', 'mourn', 'story', 'dance', 'drum', 'mourn', 'child'],
  cave: ['walk', 'hold', 'walk', 'sit', 'child', 'walk', 'story'],
  fire: ['dance', 'sit', 'story', 'dance', 'drum', 'clap', 'dance', 'sit', 'child'],
  tool: ['sit', 'hold', 'knap', 'sit', 'hold', 'sit', 'child'],
  wise: ['sit', 'sit', 'story', 'sit', 'sit', 'sit', 'child'],
  music: ['drum', 'dance', 'flute', 'clap', 'dance', 'sit', 'dance', 'child'],
  paint: ['sit', 'paint', 'sit', 'story', 'child', 'sit'],
  feast: ['eat', 'dance', 'hunt', 'eat', 'drum', 'eat', 'dance', 'child'],
  burial: ['mourn', 'mourn', 'sit', 'story', 'mourn', 'sit', 'mourn'],
  return: ['dance', 'sit', 'story', 'sit', 'dance', 'child'],
  planted: ['sit', 'hold', 'sit', 'story', 'child'],
  winter: ['eat', 'sit', 'story', 'clap', 'sit', 'child'],
  pottery: ['sit', 'hold', 'sit', 'blow', 'sit', 'child'],
  copper: ['blow', 'sit', 'hold', 'blow', 'sit', 'sit'],
};
function blobHand(g, x, y) { g.beginPath(); g.ellipse(x, y + 6, 9, 11, 0, 0, 7); g.fill(); for (let f = 0; f < 5; f++) { const a = -2.4 + f * .45; g.beginPath(); g.ellipse(x + Math.cos(a) * 15, y + 4 + Math.sin(a) * 15, 2.6, 6, a + Math.PI / 2, 0, 7); g.fill(); } }
function fireAt(g, x, y, t, spit) {
  g.strokeStyle = '#3a2414'; g.lineWidth = 5; g.lineCap = 'round'; for (const a of [-.5, .5, 0]) { g.beginPath(); g.moveTo(x - Math.cos(a) * 26, y + 4); g.lineTo(x + Math.cos(a) * 26, y - 2 + a * 4); g.stroke(); }
  for (let i = 0; i < 7; i++) { const ph = t * 6 + i * 1.7, h = 40 + Math.sin(ph) * 12 + i * 3, w = 9 + (i % 3) * 3, ox = (i - 3) * 5 + Math.sin(ph * .7) * 3;
    const fg = g.createLinearGradient(0, y - h, 0, y); fg.addColorStop(0, 'rgba(255,220,120,0)'); fg.addColorStop(.4, 'rgba(255,170,50,.85)'); fg.addColorStop(1, 'rgba(230,80,20,.95)');
    g.fillStyle = fg; g.beginPath(); g.moveTo(x + ox - w, y); g.quadraticCurveTo(x + ox - w * .6, y - h * .5, x + ox + Math.sin(ph) * 4, y - h); g.quadraticCurveTo(x + ox + w * .6, y - h * .5, x + ox + w, y); g.fill(); }
  for (let i = 0; i < 8; i++) { const p = (t * .6 + i / 8) % 1; g.fillStyle = `rgba(255,200,90,${1 - p})`; g.fillRect(x + Math.sin(i * 3 + t * 2) * 14 * p, y - 40 - p * 90, 2, 2); }
  if (spit) { g.strokeStyle = '#2a1a10'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 40, y - 60); g.lineTo(x - 36, y + 2); g.moveTo(x + 40, y - 60); g.lineTo(x + 36, y + 2); g.moveTo(x - 44, y - 56); g.lineTo(x + 44, y - 56); g.stroke(); g.fillStyle = '#8a3a22'; g.beginPath(); g.ellipse(x, y - 52, 22, 10, Math.sin(t) * .05, 0, 7); g.fill(); }
}
function kilnGlow(g, x, y, t, k) {
  const r = 34, hot = .75 + Math.sin(t * 5) * .1; g.fillStyle = '#7a4a2e'; g.beginPath(); g.ellipse(x, y, r + 8, 10, 0, 0, 7); g.fill();
  g.beginPath(); g.moveTo(x - r, y); g.quadraticCurveTo(x - r, y - 70, x, y - 74); g.quadraticCurveTo(x + r, y - 70, x + r, y); g.fill();
  g.fillStyle = `rgba(255,${k === 'copper' ? 230 : 160},80,${hot})`; g.beginPath(); g.ellipse(x, y - 6, 12, 9, 0, Math.PI, 0); g.fill();
  if (k === 'copper') { g.fillStyle = '#d9824a'; g.beginPath(); g.ellipse(x + 60, y + 2, 10, 4, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,240,200,.9)'; g.fillRect(x + 56, y - 1, 3, 2); }
  else for (let i = 0; i < 3; i++) { g.fillStyle = '#b8693f'; g.beginPath(); g.moveTo(x + 52 + i * 20, y - 14); g.lineTo(x + 64 + i * 20, y - 14); g.quadraticCurveTo(x + 68 + i * 20, y + 2, x + 58 + i * 20, y + 3); g.quadraticCurveTo(x + 48 + i * 20, y + 2, x + 52 + i * 20, y - 14); g.fill(); }
  for (let i = 0; i < 6; i++) { const p = (t * .4 + i / 6) % 1; g.fillStyle = `rgba(120,110,100,${.5 * (1 - p)})`; g.beginPath(); g.arc(x + Math.sin(i + t) * 8 * p, y - 78 - p * 70, 4 + p * 10, 0, 7); g.fill(); }
}
// one figure in silhouette; s = height scale
function fig(g, x, y, s, pose, t, i) {
  const ph = t * 4 + i * 1.3, sw = Math.sin(ph), d = x < g.canvas.width / 2 ? 1 : -1, child = pose === 'child';
  if (child) { s *= .65; pose = 'dance'; }
  const col = '#1c120c', rim = 'rgba(255,150,60,.55)';
  let hip = y - s * 1.0, sit = false, aF = .2, aB = -.2, lF = .15, lB = -.15, bob = 0, head = 0;
  if (pose === 'dance') { bob = Math.abs(sw) * s * .12; aF = 2.4 + sw * .6; aB = 2.4 - sw * .6; lF = sw * .5; lB = -sw * .5; }
  if (pose === 'sit' || pose === 'drum' || pose === 'clap' || pose === 'knap' || pose === 'eat' || pose === 'blow') { sit = true; hip = y - s * .35; }
  if (pose === 'drum') { aF = 1.2 + Math.max(0, Math.sin(ph * 2)) * .7; aB = 1.2 + Math.max(0, -Math.sin(ph * 2)) * .7; }
  if (pose === 'clap') { aF = 1.3 + Math.abs(Math.sin(ph * 2)) * .4; aB = 1.3 - Math.abs(Math.sin(ph * 2)) * .3; }
  if (pose === 'knap') { aF = .9 + Math.abs(Math.sin(ph * 2.5)) * .9; aB = .8; }
  if (pose === 'eat') { aF = 1.6 + Math.sin(ph) * .5; aB = .5; }
  if (pose === 'blow') { aF = 1.5; aB = 1.3; head = .3; }
  if (pose === 'story') { aF = 2.2 + Math.sin(t * 1.6 + i) * .7; aB = .9 + Math.sin(t * 1.1) * .4; }
  if (pose === 'hunt') { const c = (t * .8 + i * .3) % 2; aF = c < 1.4 ? 2.6 : 1.2; aB = .6; lF = .4; lB = -.35; }
  if (pose === 'walk') { lF = sw * .45; lB = -sw * .45; aF = -sw * .5; aB = sw * .5; bob = Math.abs(sw) * s * .04; }
  if (pose === 'flute') { aF = 1.55; aB = 1.45; }
  if (pose === 'hold') { aF = 2.9; aB = .3; }
  if (pose === 'paint') { aF = 1.7 + Math.sin(ph * .5) * .2; aB = .3; }
  if (pose === 'mourn') { aF = .1; aB = -.1; head = .5; }
  const T = s * .95, shX = x, shY = hip - bob - T, hr = s * .22;
  g.lineCap = 'round';
  const limb = (x1, y1, x2, y2, w) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
  const arm = a => [shX + Math.sin(a) * s * .7 * d, shY + Math.cos(a) * s * .7];
  // legs
  if (sit) { limb(x, hip, x + s * .45 * d, hip - s * .12, s * .2); limb(x + s * .45 * d, hip - s * .12, x + s * .5 * d, y, s * .17); limb(x - s * .1 * d, hip, x - s * .1 * d, y, s * .2); }
  else { limb(x, hip - bob, x + Math.sin(lF) * s * d, y - bob * .3, s * .19); limb(x, hip - bob, x + Math.sin(lB) * s * d, y - bob * .3, s * .19); }
  // body and head
  limb(x, hip - bob, shX, shY, s * .42); g.fillStyle = col; g.beginPath(); g.ellipse(x, hip - bob + s * .05, s * .24, s * .16, 0, 0, 7); g.fill();
  const hx = shX + Math.sin(head) * hr * d, hy = shY - hr * 1.2 + Math.abs(Math.sin(head)) * hr * .6;
  g.fillStyle = col; g.beginPath(); g.arc(hx, hy, hr, 0, 7); g.fill();
  const [ax, ay] = arm(aF), [bx, by] = arm(aB);
  limb(shX, shY, bx, by, s * .15); limb(shX, shY, ax, ay, s * .15);
  // rim light on the side facing the fire
  g.strokeStyle = rim; g.lineWidth = 1.2; g.beginPath(); g.arc(hx, hy, hr, d > 0 ? -1.2 : 1.9, d > 0 ? 1.2 : 4.3); g.stroke();
  // what they hold
  if (pose === 'drum') { g.fillStyle = '#5a3a24'; g.fillRect(x + s * .55 * d - s * .14, hip - s * .45, s * .28, s * .45); g.fillStyle = '#d9c7a0'; g.beginPath(); g.ellipse(x + s * .55 * d, hip - s * .45, s * .15, s * .05, 0, 0, 7); g.fill(); }
  if (pose === 'flute') { limb(ax - s * .05 * d, ay, hx + hr * d, hy + hr * .4, s * .05); g.strokeStyle = '#e8e0cc'; g.lineWidth = s * .05; g.beginPath(); g.moveTo(hx + hr * d, hy + hr * .3); g.lineTo(hx + s * .7 * d, hy + s * .2); g.stroke(); const n = (t * 2 + i) % 1; g.fillStyle = `rgba(255,230,180,${1 - n})`; g.font = `${Math.round(s * .4)}px serif`; g.fillText('♪', hx + s * .8 * d, hy - n * s); }
  if (pose === 'hunt') { g.strokeStyle = '#6a4a2a'; g.lineWidth = s * .05; g.beginPath(); g.moveTo(ax - s * .6 * d, ay + s * .3); g.lineTo(ax + s * .5 * d, ay - s * .25); g.stroke(); }
  if (pose === 'hold') { g.fillStyle = '#9d988c'; g.beginPath(); g.ellipse(ax, ay - s * .1, s * .12, s * .08, .4, 0, 7); g.fill(); }
  if (pose === 'paint') { g.fillStyle = '#b3402a'; g.beginPath(); g.arc(ax, ay, s * .05, 0, 7); g.fill(); }
  if (pose === 'drum' || pose === 'clap') { const n = (t * 1.5 + i * .4) % 1; g.fillStyle = `rgba(255,230,180,${.8 * (1 - n)})`; g.font = `${Math.round(s * .35)}px serif`; g.fillText('♫', hx - s * .2 * d, hy - s * .4 - n * s * .8); }
}
