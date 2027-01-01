'use strict';
// ================= Free-form crafting =================
// Nothing here names a tool. Materials have physical properties, shaping changes
// them, joints hold parts together, and the result is judged only by what it can do.
const RAW = {
  stick:  { name: 'Dead branch', cls: 'wood', len: 1, mass: .4, hard: 3, tough: .6, flex: .3, C: .00025, note: 'Fallen wood from the forest floor. Dry enough to burn.' },
  pole:   { name: 'Sapling pole', cls: 'wood', len: 2.2, mass: 1.5, hard: 3.5, tough: .8, flex: .7, C: .0008, note: 'A long straight young tree. Springy.' },
  log:    { name: 'Log', cls: 'wood', len: 1.5, mass: 25, hard: 4, tough: .9, flex: 0, C: .012, note: 'A trunk section. Burns long.' },
  pebble: { name: 'River cobble', cls: 'stone', len: .1, mass: .6, hard: 6, tough: .7, knap: .35, C: 0, note: 'Rounded hard stone. Good for hammering, poor edges.' },
  flint:  { name: 'Flint nodule', cls: 'stone', len: .12, mass: .8, hard: 7, tough: .4, knap: .95, C: 0, note: 'Breaks in shells with razor edges.' },
  grass:  { name: 'Dry grass', cls: 'fiber', len: .6, mass: .1, hard: 0, tough: .2, cord: .25, tinder: .9, C: .00004, note: 'Weak fibre. Catches a spark easily.' },
  bark:   { name: 'Bark strips', cls: 'fiber', len: 1, mass: .2, hard: 1, tough: .5, cord: .6, tinder: .5, cover: .5, C: .0001, note: 'Inner bark (bast) twists into strong cord.' },
  birchbark: { name: 'Birch bark', cls: 'fiber', len: .6, mass: .15, hard: 1, tough: .5, cord: .2, weave: .5, tinder: .8, cover: .6, C: .0001, note: 'White and oily. Burns even when it is damp.' },
  reed:   { name: 'Reeds', cls: 'reed', len: 1.5, mass: .1, hard: 1, tough: .3, cord: .15, weave: .8, cover: .6, C: .00004, note: 'Hollow stems for weaving.' },
  clay:   { name: 'Wet clay', cls: 'clay', len: .2, mass: 2, hard: 1, tough: .1, C: 0, note: 'Plastic when wet. Fire changes it.' },
  resin:  { name: 'Pine resin', cls: 'resin', len: 0, mass: .1, hard: 0, tough: 0, glue: .7, tinder: .8, C: .00008, note: 'Sticky. Melts in fire into glue.' },
  hide:   { name: 'Raw hide', cls: 'hide', len: 1.2, mass: 3, hard: 1, tough: .8, cover: .5, C: .0006, note: 'From game. Rots unless scraped.' },
  sinew:  { name: 'Sinew', cls: 'fiber', len: .5, mass: .05, hard: 0, tough: .9, cord: .9, C: .00003, note: 'Tendon. Dries into very strong binding.' },
  feather: { name: 'Feathers', cls: 'feather', len: .2, mass: .004, hard: 0, tough: .2, C: .000003, note: 'Light and stiff. It rides on the air, and it is good to look at.' },
  bone:   { name: 'Bone', cls: 'bone', len: .3, mass: .3, hard: 5, tough: .6, C: .0002, note: 'Hard and grindable. There is fat inside.' },
  charcoal: { name: 'Charcoal', cls: 'charcoal', len: .1, mass: .2, hard: 1, tough: .1, tinder: .4, C: .002, note: 'Wood charred with little air. Burns far hotter than wood, without smoke.' },
  copper: { name: 'Copper', cls: 'metal', len: .12, mass: .5, hard: 3.5, tough: .95, C: 0, note: 'Soft red metal. Hammered cold it grows harder and holds an edge.' },
  seeds:  { name: 'Wild grass seed', cls: 'seed', len: 0, mass: .5, hard: 0, tough: 0, C: .0002, note: 'Edible. Some might grow if put in the ground.' },
};
// shaping operations: what they need and what they change
const OPS = {
  knapThin:  { name: 'Knap thin flakes', on: ['stone'], need: { hammer: 1 }, days: .2, f: p => { p.edge = p.knap * .95; p.mass *= .15; p.len = .08; p.shape = 'flake'; } },
  knapHeavy: { name: 'Knap a heavy edge', on: ['stone'], need: { hammer: 1 }, days: .4, f: p => { p.edge = p.knap * .6; p.mass *= .7; p.shape = 'core'; } },
  grind:     { name: 'Grind smooth on sandstone', on: ['stone', 'bone'], days: 2, f: p => { p.tough = Math.min(1, p.tough + .25); p.edge = Math.min(1, (p.edge || 0) * 1.12 + (p.cls === 'bone' ? .25 : 0)); p.ground = true; } },
  point:     { name: 'Whittle a point', on: ['wood', 'bone'], need: { cut: 10 }, days: .3, f: p => { p.point = p.cls === 'bone' ? .75 : .5; p.mass *= .9; } },
  harden:    { name: 'Fire-harden', on: ['wood'], need: { fire: 1 }, days: .3, f: p => { p.hard += 2; if (p.point) p.point = Math.min(1, p.point * 1.25); p.dry = 1; } },
  split:     { name: 'Split the end', on: ['wood', 'bone'], need: { cut: 10 }, days: .2, f: p => { p.slot = 1; } },
  string:    { name: 'Bend and string with cord', on: ['wood'], need: { item: 'cord' }, days: .4, f: p => { p.bow = p.flex * .9; } },
  twist:     { name: 'Twist into cord', on: ['fiber', 'reed'], qty: 3, days: .4, f: p => { p.isCord = 1; p.len = 2; p.cordS = p.cord; } },
  weave:     { name: 'Weave flat', on: ['reed', 'fiber', 'cordItem'], qty: 6, days: 1, f: p => { p.contain = .5 + (p.weave || .3) * .4; p.cover = Math.max(p.cover || 0, .7); if (p.isCord) { p.net = .8; } p.len = 1; } },
  scrape:    { name: 'Scrape and dry', on: ['hide'], need: { cut: 10 }, days: 1, f: p => { p.contain = .75; p.cover = .95; p.scraped = 1; } },
  shapePot:  { name: 'Shape a hollow', on: ['clay'], qty: 2, days: .5, f: p => { p.contain = .6; p.shape = 'hollow'; } },
  hammerOut: { name: 'Hammer cold into a blade', on: ['metal'], need: { hammer: 1 }, days: 1, f: p => { p.edge = .8; p.point = .7; p.hard = 5; p.tough = 1; p.shape = 'blade'; } },
  tubeClay:  { name: 'Roll into a pipe', on: ['clay'], qty: 2, days: .3, f: p => { p.isTube = 1; p.len = .4; } },
  hollow:    { name: 'Burn and scrape hollow', on: ['wood'], need: { cut: 15, fire: 1 }, days: 1.5, f: p => { p.contain = .55; p.hollow = 1; p.shape = 'hollow'; p.mass *= .6; } },
  bore:      { name: 'Bore finger holes', on: ['bone', 'reed'], need: { pierce: 15 }, days: .6, f: p => { p.holes = p.cls === 'bone' ? 1 : .75; } },
  fireClay:  { name: 'Fire in a kiln (600 °C or more)', on: ['clay'], need: { kiln: 600 }, days: .5, f: p => { p.hard = 5; p.tough = .3; p.fired = 1; if (p.contain) p.holdsWater = 1; } },
};
const JOINTS = {
  none:  { name: 'Separate pieces', s: .08 },
  lash:  { name: 'Lash with cord', need: 'cord', s: null },
  wedge: { name: 'Wedge into the split', s: .45 },
  glue:  { name: 'Glue with melted resin', need: 'resin', s: .4 },
  wedgeLash: { name: 'Wedge, then lash', need: 'cord', s: null },
  rub:   { name: 'Rub against each other (spin)', s: 0 },
};
const CAPS = {
  cut: 'Cutting', chop: 'Chopping', dig: 'Digging', pierce: 'Thrusting', throw: 'Throwing', launch: 'Launching', pound: 'Pounding', scrape: 'Scraping', fire: 'Making fire', contain: 'Carrying and holding', bind: 'Binding', net: 'Catching in mesh', cover: 'Covering', hammer: 'Knapping other stones', music: 'Making music', blow: 'Feeding a fire with air', adorn: 'Adorning people', keep: 'Keeping food', serve: 'Eating from', shot: 'Shooting with a bow', sew: 'Sewing', wear: 'Wearing', haul: 'Dragging loads', light: 'Giving light', trap: 'Catching fish by itself',
};
function itemProps(band, key) {
  if (RAW[key]) return Object.assign({ key, raw: true }, RAW[key]);
  const d = band.designs[key]; return d ? Object.assign({ key, raw: false, name: d.name }, d.props) : null;
}
// Shape one part from a material, applying operations in order
function shapePart(band, part) {
  const base = itemProps(band, part.src); if (!base) return null;
  const p = Object.assign({}, base); p.ops = part.ops.slice();
  // a real piece: its tree species and how good it is (from the making bench)
  if (part.sp && typeof WOODS !== 'undefined' && WOODS[part.sp] && p.cls === 'wood') { const W = WOODS[part.sp]; p.hard = W.hard; p.tough = W.tough; p.flex = W.flex; p.spName = W.name; }
  if (part.q != null) { p.tough = Math.min(1, (p.tough || .5) * (.7 + .45 * part.q)); if (p.knap) p.knap = Math.min(1, p.knap * (.75 + .35 * part.q)); if (p.cord) p.cord = Math.min(1, p.cord * (.75 + .35 * part.q)); }
  for (const o of part.ops) { const op = OPS[o]; if (op && opApplies(op, p)) op.f(p); }
  return p;
}
function opApplies(op, p) { return op.on.includes(p.cls) || (op.on.includes('cordItem') && p.isCord); }
function opOk(band, opKey, best) { // can the band do this operation now?
  const op = OPS[opKey]; if (!op.need) return [true, ''];
  if (op.need.hammer && !((band.items.pebble || 0) + (band.items.flint || 0) > 0 || best.hammer >= 20)) return [false, 'needs a loose stone to strike with'];
  if (op.need.cut && best.cut < op.need.cut) return [false, `needs something that cuts (${op.need.cut}+)`];
  if (op.need.pierce && best.pierce < op.need.pierce) return [false, `needs something with a sharp point (${op.need.pierce}+)`];
  if (op.need.fire && !band.fire.lit) return [false, 'needs a burning fire'];
  if (op.need.kiln) { const T = typeof kilnBest === 'function' ? kilnBest(band) : 0; if (T < op.need.kiln) return [false, `needs a kiln near camp that reaches ${op.need.kiln} °C (${T ? 'best so far ' + Math.round(T) + ' °C' : 'an open fire only reaches about 550 °C'})`]; }
  if (op.need.item === 'cord' && !hasCord(band)) return [false, 'needs a cord'];
  return [true, ''];
}
// a cord: a twisted cord design, or a raw strand strong enough to tie with (sinew, bark strips), weaker than twisted cord
const RAW_CORD = .75;
function cordOf(band, k) { if (RAW[k]) return RAW[k].cls === 'fiber' && (RAW[k].cord || 0) >= .5 && (typeof matState !== 'function' || matState(band, k) >= 2) ? RAW[k].cord * RAW_CORD : 0; const d = band.designs[k]; return d && d.props.isCord ? d.props.cordS || 0 : 0; }
function hasCord(band) { return bestCord(band); }
function bestCord(band) { let b = null, bs = 0; for (const k of Object.keys(band.designs).concat(Object.keys(RAW))) { const s = cordOf(band, k); if (s > bs && (band.items[k] || 0) >= 1) { bs = s; b = k; } } return b; }
const isBinder = p => p && (p.cls === 'fiber' || p.isCord) && !(p.cover >= .7 && !p.isCord);
// Evaluate a whole design: parts laid along one axis, optional crosswise head
function evaluate(band, design) {
  const parts = design.parts.map(p => shapePart(band, p)).filter(Boolean);
  const caps = {}, flaws = [], notes = [];
  if (!parts.length) return { caps, flaws: ['Put at least one material on the bench.'], parts, props: {}, days: 0, uses: {} };
  const joints = design.joints.slice(0, parts.length - 1);
  // a strand laid on the bench next to solid parts is wrapped round the joint, not used as a piece of its own
  const solid = parts.filter(p => !isBinder(p)), binders = parts.length > 1 && solid.length ? parts.filter(isBinder) : [];
  const binderAt = design.parts.map((p, i) => parts.length > 1 && solid.length && isBinder(parts[i]));
  let cordK = bestCord(band), cordS = cordK ? cordOf(band, cordK) : 0;
  design.parts.forEach((p, i) => { if (binderAt[i]) { const s = cordOf(band, p.src) || (parts[i].isCord ? parts[i].cordS || 0 : (parts[i].cord || 0) * RAW_CORD); if (s >= cordS) { cordS = s; cordK = null; } } });
  let J = 1, rubPair = false;
  joints.forEach((j, k) => {
    const a = parts[k], b = parts[k + 1]; let s = 0;
    if (binderAt[k] || binderAt[k + 1]) return;
    if (j === 'rub') { if (a.cls === 'wood' && b.cls === 'wood') rubPair = true; s = .08; }
    else if (j === 'lash') s = cordS ? .2 + .7 * cordS : 0;
    else if (j === 'wedgeLash') s = (a.slot || b.slot) && cordS ? .5 + .5 * cordS : cordS ? .2 + .7 * cordS : 0;
    else if (j === 'wedge') s = (a.slot || b.slot) ? .45 : .1;
    else if (j === 'glue') s = band.fire.lit ? .4 : .05;
    else s = .08;
    J = Math.min(J, s);
  });
  binderAt.forEach((isB, i) => { if (!isB || i === 0 || i >= parts.length - 1 || binderAt[i - 1] || binderAt[i + 1]) return; // a strand between two pieces: wrapped round them if tying is known
    const j = [joints[i - 1], joints[i]].find(x => x === 'lash' || x === 'wedgeLash'); J = Math.min(J, j ? (j === 'wedgeLash' && (parts[i - 1].slot || parts[i + 1].slot) ? .5 + .5 * cordS : .2 + .7 * cordS) : .08); });
  if (solid.length <= 1) J = 1;
  const P = binders.length ? solid : parts, head = P[P.length - 1], cross = !!design.cross && P.length > 1;
  const handle = P.slice(0, -1).filter(p => p.cls === 'wood' || p.cls === 'bone');
  const hLen = handle.reduce((a, p) => a + p.len, 0) + (P.length === 1 && (head.cls === 'wood' || head.cls === 'bone') ? head.len : 0);
  const totalMass = parts.reduce((a, p) => a + p.mass, 0), totalLen = parts.reduce((a, p) => a + (p.cls === 'fiber' || p.cls === 'resin' ? 0 : p.len), 0);
  const lever = hLen >= .35 ? Math.min(1, .55 + hLen * .5) : .35;
  const hardF = Math.min(1, (head.hard || 0) / 7);
  const sJ = Math.sqrt(J);
  const edge = head.edge || 0, point = head.point || (head.shape === 'flake' ? edge * .7 : 0);
  caps.cut = edge * hardF * 100 * sJ * (totalLen < 1.3 ? 1 : .5);
  caps.scrape = edge * 85 * sJ * (totalLen < 1.3 ? 1 : .4);
  if (cross) caps.chop = edge * Math.min(1, head.mass / .7) * lever * J * 100 * hardF;
  else caps.chop = edge * Math.min(1, head.mass / .7) * .3 * hardF * 100 * sJ;
  const digHead = cross ? (head.mass >= .35 && head.hard >= 4 ? .8 : .3) : point;
  caps.dig = digHead * Math.min(1, (head.hard || 0) / 6) * lever * (cross ? J : sJ) * 100;
  caps.pierce = !cross ? point * Math.min(1, totalLen / 1.6) * sJ * 100 * Math.min(1, (head.hard + 1) / 6) : 0;
  caps.throw = caps.pierce * (totalMass < 1.8 ? 1 : 1.8 / totalMass) * (totalLen >= 1.3 && totalLen <= 2.8 ? 1 : .4);
  const bowPart = parts.find(p => p.bow);
  if (bowPart && parts.length === 1) caps.launch = bowPart.bow * 100;
  caps.pound = Math.min(1, totalMass > 0 ? head.mass / .6 : 0) * hardF * (cross ? lever * J : .6) * 100;
  caps.hammer = head.cls === 'stone' && !head.edge ? Math.min(100, head.mass / .5 * 60) : 0;
  if (rubPair) { const dry = parts.every(p => p.cls !== 'wood' || (p.dry || .75) > .6); caps.fire = (bowPart ? 30 + bowPart.bow * 60 : 22) * (dry ? 1 : .4); }
  if (parts.length === 1) { caps.contain = (head.contain || 0) * 100; caps.bind = head.isCord ? head.cordS * 100 : 0; caps.net = (head.net || 0) * 100; caps.cover = (head.cover || 0) * 100; }
  // sound: the world decides what rings, booms or whistles (instruments are never named for the player)
  { let m = 0; const sound = [];
    const hardP = P.filter(p => (p.cls === 'wood' && (p.dry || .75) > .6) || p.cls === 'bone' || p.cls === 'stone');
    if (P.length >= 2 && J <= .1 && hardP.length >= 2) { m = Math.max(m, 18 + 4 * Math.min(6, Math.max(...hardP.map(p => p.hard || 0)))); sound.push('Struck together, the pieces click out a clear beat.'); }
    const body = P.find(p => p.contain >= .5 && (p.hollow || p.fired || p.shape === 'hollow' || p.weave)), skin = P.find(p => p.scraped);
    if (body && skin && body !== skin) { const tied = cordS > 0 && (binders.length || joints.some(j => j === 'lash' || j === 'wedgeLash')); m = Math.max(m, (tied ? 50 : 22) + 40 * body.contain * (body.fired ? 1 : body.hollow ? .9 : .5)); sound.push(tied ? 'The skin stretched over the hollow booms when struck.' : 'The skin flaps loose over the hollow. Tied down tight it would boom.'); }
    const pipe = P.find(p => p.holes); if (pipe) { m = Math.max(m, 35 + 35 * pipe.holes * (P.length === 1 ? 1 : .8)); sound.push('Blown across the end, it whistles, and the finger holes change the note.'); }
    if (bowPart && P.length === 1) { m = Math.max(m, 15 + 15 * bowPart.bow); sound.push('Plucked, the string hums.'); }
    if (m) { caps.music = m; notes.push(...sound); } }
  for (const k in caps) { caps[k] = Math.round(Math.max(0, Math.min(100, caps[k]))); if (!caps[k]) delete caps[k]; }
  // honest comments, never a name
  if (P.length > 1 && J < .15 && !rubPair) flaws.push('Nothing holds the parts together, so they work only as separate pieces.');
  if (joints.some(j => j === 'lash' || j === 'wedgeLash') && !cordS) flaws.push('You have no cord to lash with.');
  if (joints.includes('wedge') && !parts.some(p => p.slot)) flaws.push('A wedge joint needs a split end on one part.');
  if (joints.includes('glue') && !band.fire.lit) flaws.push('Resin only melts into glue over a fire.');
  if (head.cls === 'stone' && head.edge && head.knap < .5) flaws.push('This stone gives a dull, crumbly edge.');
  if (cross && hLen < .35) flaws.push('A crosswise head needs a handle to swing it.');
  if (rubPair && !bowPart) notes.push('Spinning one stick on another by hand is slow. Something that spins it faster would help.');
  // labour and materials
  let days = 0; const uses = {};
  design.parts.forEach(p => { const q = Math.max(1, ...p.ops.map(o => OPS[o].qty || 1)); uses[p.src] = (uses[p.src] || 0) + q; p.ops.forEach(o => { days += OPS[o].days; if (OPS[o].need && OPS[o].need.item === 'cord') { const c = bestCord(band); if (c) uses[c] = (uses[c] || 0) + 1; } }); days += .05; });
  joints.forEach((j, i) => { if (binderAt[i] || binderAt[i + 1]) return; if ((j === 'lash' || j === 'wedgeLash') && cordK) uses[cordK] = (uses[cordK] || 0) + 1; if (j === 'glue') uses.resin = (uses.resin || 0) + 1; days += j === 'none' ? 0 : .2; });
  // how long it lasts: the weakest material decides (a grass string snaps long before a sinew one)
  const weak = []; P.forEach(p => weak.push([p.tough || .5, (p.name || (RAW[p.key] && RAW[p.key].name) || 'part').toLowerCase()]));
  const cordT = k => k ? (RAW[k] ? RAW[k].tough : band.designs[k] ? band.designs[k].props.tough || .5 : .5) : 0, cordNm = k => k ? itemName0b(band, k).toLowerCase() : 'cord';
  const tieK = binders.length ? design.parts.find((q, i) => binderAt[i]).src : cordK;
  if (P.length > 1 && joints.some(j => j === 'lash' || j === 'wedgeLash') || binders.length && P.length > 1) weak.push([cordT(tieK) || .3, cordNm(tieK)]);
  if (design.parts.some(q => q.ops.includes('string'))) { const sk = binders.length ? tieK : bestCord(band); weak.push([cordT(sk) || .3, (sk ? cordNm(sk) : 'cord') + ' string']); }
  if (P.length > 1 && !rubPair) weak.push([.3 + .7 * J, 'joint']);
  weak.sort((x, y) => x[0] - y[0]); const durT = weak.length ? weak[0][0] : .5;
  // properties when this object is itself used as a part later
  const props = P.length === 1 && !binders.length ? Object.assign({}, head) : { cls: 'tool', len: totalLen, mass: totalMass, hard: head.hard, tough: Math.min(...parts.map(p => p.tough || .5)) * (.5 + J * .5), edge: head.edge, point: head.point };
  delete props.key; delete props.raw; delete props.note; delete props.name; delete props.ops;
  let C = 0; for (const k in uses) C += (itemC(band, k)) * uses[k];
  props.C = C; props.caps = caps; props.dur = durT; props.weak = weak.length ? weak[0][1] : '';
  return { caps, flaws, notes, parts, props, days: Math.round(days * 10) / 10, uses, J, dur: durT, weak: props.weak, life: usesOf(props) };
}
function itemName0b(band, k) { return RAW[k] ? RAW[k].name : band.designs[k] ? band.designs[k].name : k; }
// days of steady use before it breaks: 1 tick of wear per day it is used
function lifeOf(dur) { return 15 + 150 * Math.pow(Math.max(.05, dur), 1.5); }
// how many uses (one person working with it for a day) a thing survives
function usesOf(props) { return Math.round(lifeOf(props.dur != null ? props.dur : props.tough || .5)); }
function bestCaps(band) {
  const b = { cut: 0, chop: 0, dig: 0, pierce: 0, throw: 0, launch: 0, pound: 0, scrape: 0, fire: 0, contain: 0, bind: 0, net: 0, cover: 0, hammer: 0, music: 0, keep: 0, serve: 0, shot: 0, sew: 0, wear: 0, haul: 0, trap: 0, light: 0 };
  const src = {};
  // an object only counts for a use the band has thought of (see USES in mind.js)
  const ok = cap => typeof knowsUse !== 'function' || knowsUse(band, cap);
  for (const k in band.designs) { if (!(band.items[k] > 0)) continue; const c = band.designs[k].props.caps || {}; for (const cap in c) if (ok(cap) && c[cap] > b[cap]) { b[cap] = c[cap]; src[cap] = k; } }
  if (ok('pound')) { if ((band.items.pebble || 0) > 0 && b.hammer < 50) { b.hammer = 50; b.pound = Math.max(b.pound, 25); } if ((band.items.flint || 0) > 0) b.hammer = Math.max(b.hammer, 40); }
  if (b.launch && !b.shot) b.launch *= .15; // a bow with nothing to shoot is a bent stick
  b.src = src; return b;
}
if (typeof module !== 'undefined') module.exports = { RAW, OPS, JOINTS, CAPS, evaluate, bestCaps, shapePart, opOk };
