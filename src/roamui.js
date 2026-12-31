// ------------------------------------------------------------- moving on: looking at a place, the walk and the marker on the map
// The band goes only when the player says so. Whoever picks a place first sees what the people know of it, beside the
// camp they have now: food, water, wood, a roof, and what they left there. Then the player decides.
function moveTarget(b) { if (!b || b.gone || b.trek) return -1; if (ui.mvBand !== b) { ui.mvBand = b; ui.mv = -1; } if (ui.mv >= 0 && ui.mv !== b.camp) return ui.mv; const L = b.plan; return L && L.ready && !L.hush ? L.i : -1; }
function askMove(i) { const b = R.band, why = R.type[i] !== 0 ? 'Pick dry land.' : b.trek ? 'They are still walking. Wait until they have made camp.' : i === b.camp ? 'They are already there.' : !reachable(R, i) && R.tall && R.elev[i] - R.elev[b.camp] > .6 ? 'Your people cannot get there: walls of rock are in the way.' : !reachable(R, i) ? 'Your people cannot get there: a river is in the way. Find a shallow ford, or build a crossing (right-click the river).' : '';
  if (why) return toast(why); ui.mv = i; if (smallScreen()) closeWins(); ui.dirty = true; roamBox(); }
function setOff(to) { const b = R.band; toast(moveCamp(R, b, to)); if (b.trek) { ui.mv = -1; if (b.plan && (b.plan.ready || b.plan.i === to)) b.plan = null; } ui.dirty = true; roamBox(); }
const FOOD_SAY = d => d < .5 ? 'nothing' : dur(d * TICKS_PER_DAY), WATER_SAY = d => d <= 3 ? 'close by' : d <= 6 ? 'a walk' : 'none near', WOOD_SAY = v => v > .7 ? 'close by' : v > 0 ? 'a walk' : 'none known';
function moveTable(b, i) {
  const A = placeFacts(R, b, b.camp), B = placeFacts(R, b, i), seen = !b.seen || !!b.seen[i], n = SEASONS[(seasonOf(R) + 1) % 4], here = A.food, row = (ic, l, x, y, up) => `<tr><td>${gi(ic)}</td><td>${l}</td><td>${x}</td><td class="${up > 0 ? 'up' : up < 0 ? 'dn' : ''}">${y}</td></tr>`, sg = (a, c) => Math.abs(a - c) < .6 ? 0 : c > a ? 1 : -1, q = v => seen ? v : '?';
  return `<table class="mvt"><tr><th></th><th></th><th>Here</th><th>There</th></tr>${row('leaf', 'Food around', FOOD_SAY(here), q(FOOD_SAY(B.food)), seen ? sg(here, B.food) : 0)}${row('leaf', `In ${n.toLowerCase()}`, FOOD_SAY(A.next), q(FOOD_SAY(B.next)), seen ? sg(A.next, B.next) : 0)}${row('drop', 'Water', WATER_SAY(A.water), q(WATER_SAY(B.water)), seen ? (B.water > 6) * -1 : 0)}${row('logs', 'Dead wood', WOOD_SAY(A.wood), q(WOOD_SAY(B.wood)), seen ? sg(A.wood * 2, B.wood * 2) : 0)}${row('hut', 'A roof', A.cave ? 'a cave' : A.roof ? 'yes' : 'no roof', q(B.cave ? 'a cave' : B.roof ? 'yes' : 'no roof'), 0)}</table>${B.left.length ? `<div class="pkleft"><span>Left there, if nobody took it:</span>${leftIcons(b, B.left)}</div>` : ''}`; }
function leftIcons(b, L) { const all = {}; for (const c of L) for (const k in c.it) all[k] = (all[k] || 0) + c.it[k]; return Object.keys(all).filter(k => all[k] >= .5).sort((x, y) => (y.startsWith('food:') - x.startsWith('food:')) || all[y] * kgOf(b, y) - all[x] * kgOf(b, x)).slice(0, 6).map(k => `<i data-ic="${esc(k)}" data-s="24" title="${esc(itemName(k))}"></i>`).join(''); }
function roamBox() {
  const b = R && R.band, el = $('roam'); if (!el) return; const T = b && !b.gone && b.trek, to = b ? moveTarget(b) : -1, h6 = Math.floor(R ? R.day / 6 : 0);
  const pk = to >= 0 ? (b._pk && b._pk.h === h6 && b._pk.to === to && b._pk.pack === JSON.stringify(b.pack || 0) ? b._pk : (b._pk = Object.assign(packLine(b), { h: h6, to, pack: JSON.stringify(b.pack || 0) }))) : null;
  const sig = to >= 0 ? 'L' + to + ':' + h6 + pk.sig + (b.plan ? b.plan.go : '') + (b.douse ? 'd' : '') + wfRisky(R, b) : T ? 'T' + T.day : ''; if (el.dataset.sig === sig) return; el.dataset.sig = sig; el.classList.toggle('on', !!sig); if (!sig) return;
  if (to >= 0) { const P = placeNear(b, to, R), wait = ui.mv !== to && b.plan, L = placeFacts(R, b, to).walk, near = (routeTiles(R, b.camp, to) || []).length <= LOAD.near;
    $('roamT').textContent = wait ? `They are ready to go back to ${planWord(R, b, b.plan)}, and wait for your word.` : P && P.i !== b.camp && dist(R, P.i, b.camp) > ROUND.near ? `Move camp to ${placeWord(P)}?` : 'Move camp to this place?';
    $('roamN').textContent = `To the ${dirName(R, b.camp, to)}, ${dur(L)} of walking.${b.fire.lit && !fireGoes(R, b, to) ? ' They cannot carry embers: the fire will stay behind.' : ''}${(b.shelters || []).some(s => s.here && s.isNew && !shNear(R, s, to)) ? ' The unfinished shelter will stay behind.' : ''}${wfRisky(R, b) ? b.douse ? ' They put the fire out before they go.' : ' The land is dry: embers left behind can set it alight.' : ''}`; $('roamOut').textContent = b.douse ? 'Leave the fire burning' : 'Put the fire out first';
    $('roamD').innerHTML = moveTable(b, to); icons($('roamD')); renderPackLine(b, near ? [] : pk.S); }
  else { $('roamT').textContent = 'The band is walking to a new camp.'; $('roamN').textContent = 'They pick what grows along the way.'; $('roamD').innerHTML = ''; $('roamLeft').style.display = 'none'; }
  for (const k of ['roamGo', 'roamPack', 'roamPick', 'roamStay']) $(k).style.display = to >= 0 ? '' : 'none'; $('roamOut').style.display = to >= 0 && wfRisky(R, b) ? '' : 'none';
}
$('roamGo').onclick = () => { const i = moveTarget(R.band); if (i >= 0) setOff(i); };
$('roamPick').onclick = () => { ui.mv = -1; if (R.band.plan && R.band.plan.ready) R.band.plan.hush = 1; setTool('move'); toast('Click the place where the band should make camp.'); roamBox(); };
$('roamOut').onclick = () => { R.band.douse = !R.band.douse; roamBox(); };
$('roamStay').onclick = () => { const b = R.band; if (ui.mv >= 0) ui.mv = -1; else if (b.plan) b.plan.hush = 1; ui.dirty = true; roamBox(); };
$('roamSee').onclick = () => { const b = R.band, i = moveTarget(b); centerOn(i >= 0 ? i : b.trek ? trekTile(R, b) : b.camp); ui.dirty = true; };
// where they are going: a ring and a dotted line, drawn over the land; and the names of the places they know, while the player is choosing
function drawRoam(g, z, t) {
  const b = R.band; if (!b || b.gone) return; const S = R.S, T = b.trek, to = T ? T.to : moveTarget(b), at = i => iso(i % S + .5, ((i / S) | 0) + .5, i);
  if (!T && (ui.tool === 'move' || to >= 0 || $('wNotes').classList.contains('on'))) for (const P of b.places || []) { if (dist(R, P.i, b.camp) <= ROUND.near) continue; const [x, y] = at(P.i), s = clamp(z * .26, 11, 15); g.save(); g.font = `500 ${s}px Rubik, sans-serif`; g.textAlign = 'center'; const w = g.measureText(placeWord(P)).width / 2 + 7, yy = y - z * .7 - s; g.fillStyle = 'rgba(20,18,30,.82)'; g.beginPath(); g.roundRect(x - w, yy - s, w * 2, s * 1.55, 7); g.fill(); g.fillStyle = '#ffe3a6'; g.fillText(placeWord(P), x, yy + s * .15); g.restore(); }
  if (to < 0) return; let P; if (T) P = T.path.slice(Math.floor(T.k)); else { if (!ui.mvPath || ui.mvPath.a !== b.camp || ui.mvPath.b !== to) ui.mvPath = { a: b.camp, b: to, p: routeTiles(R, b.camp, to) || [b.camp, to] }; P = ui.mvPath.p; }
  g.save(); g.setLineDash([z * .14, z * .16]); g.lineDashOffset = -t * z * .15; g.lineWidth = Math.max(1.5, z * .05); g.strokeStyle = 'rgba(255,226,150,.75)'; g.beginPath(); P.forEach((i, k) => { const [x, y] = at(i); k ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); g.setLineDash([]);
  const [x, y] = at(to), r = z * (.55 + .06 * Math.sin(t * 3)); g.strokeStyle = '#ffd98a'; g.beginPath(); g.ellipse(x, y, r, r * .5, 0, 0, 7); g.stroke(); g.restore();
}
// the walkers in a long line along the route, the oldest who knows the way in front
function trekWalk(b, p, k, dt, goRaw) {
  const T = b.trek; trekLoads(b); if (T.rank) k = T.rank[p.id] == null ? k : T.rank[p.id]; const S = R.S, f = clamp(T.k + (ui.acc % 1) * T.v - k * .32, 0, T.path.length - 1), i = Math.floor(f), a = T.path[i], c = T.path[Math.min(T.path.length - 1, i + 1)], u = f - i; { const wx = (c % S - a % S) - (((c / S) | 0) - ((a / S) | 0)), wy = ((c % S - a % S) + (((c / S) | 0) - ((a / S) | 0))) * .5, l = Math.hypot(wx, wy); if (l) { p.v.wx = wx / l; p.v.wy = wy / l; } }
  const tx = (a % S) * (1 - u) + (c % S) * u + .5 + (hash2(p.id, 71, 1) - .5) * .2, ty = ((a / S) | 0) * (1 - u) + ((c / S) | 0) * u + .5 + (hash2(p.id, 72, 1) - .5) * .2;
  p.v.st = 'go'; p.v.carry = strengthOf(p) > 0 ? trekLoad(b, p) : null; p.v.tx = tx; p.v.ty = ty; goRaw(tx, ty, Math.max(.4, Math.hypot(tx - p.v.x, ty - p.v.y) * 2.5));
}
// what each walker has on their back: worked out once, when they set off
function trekLoads(b) { const T = b.trek; if (T.loads) return T.loads; T.loads = {}; T.rank = {}; let n = 0; const W = packPlan(R, b).W, put = p => { if (p && T.rank[p.id] == null) { T.rank[p.id] = n; const c = W.find(q => q.p === p); n += c && c.way === 'travois' && T.loads[p.id] ? 3.4 : 1; } }; // a dragged frame needs room behind it
  for (const c of W) { const k = Object.keys(c.it).sort((x, y) => c.it[y] * kgOf(b, y) - c.it[x] * kgOf(b, x))[0]; if (k) T.loads[c.p.id] = { k, way: c.way, bk: c.bk, mate: c.mate, lay: c.lay }; }
  for (const p of b.people) { put(p); const c = W.find(q => q.p === p); if (c && c.mate != null) put(b.people.find(q => q.id === c.mate)); } return T.loads; } // the two under one pole walk one behind the other
function trekLoad(b, p) { const l = trekLoads(b)[p.id]; if (!l) return null; p.v.tway = l.way; p.v.tlay = l.lay; p.v.tbk = l.bk; p.v.tmate = l.mate; p.v.tk = l.k; p.v.tcol = l.k.startsWith('food:') ? FOODS[l.k.slice(5)].col : (HEAP_COL[l.k] || ['', '#8a6a3c'])[1]; return 'trek'; }
const LOAD_PIC = {};
function loadPic(k) { return LOAD_PIC[k] || (RESIM.ready ? (LOAD_PIC[k] = iconCanvas(k, 48)) : iconCanvas(k, 48)); } // the thing itself, held in both arms
