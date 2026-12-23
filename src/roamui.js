// ------------------------------------------------------------- moving on: the notice, the walk and the marker on the map
function roamBox() {
  const b = R && R.band, el = $('roam'); if (!el) return; const L = b && !b.gone && b.leave, T = b && !b.gone && b.trek;
  const pk = L && (b._pk && b._pk.day === R.day ? b._pk : (b._pk = Object.assign(packLine(b), { day: R.day }))), sig = L ? 'L' + L.day + ':' + L.to + (L.at - R.day > TICKS_PER_DAY) + pk.sig : T ? 'T' + T.day : ''; if (el.dataset.sig === sig) return; el.dataset.sig = sig; el.classList.toggle('on', !!sig); if (!sig) return;
  if (L) {
    $('roamT').textContent = `The food here is running out. ${L.who} wants to lead the band ${L.dir} ${L.at - R.day > TICKS_PER_DAY ? 'the day after tomorrow' : 'at dawn'}.`;
    const half = (b.shelters || []).some(s => s.here && s.isNew); $('roamN').textContent = half ? 'The unfinished shelter will stay behind.' : L.loseFire ? 'They cannot carry embers: the fire will stay behind.' : 'Do nothing and they will go by themselves.'; renderPackLine(b, pk.S);
  } else { $('roamT').textContent = 'The band is walking to a new camp.'; $('roamN').textContent = 'They pick what grows along the way.'; $('roamLeft').style.display = 'none'; }
  for (const k of ['roamGo', 'roamPack', 'roamPick', 'roamStay', 'roamOff']) $(k).style.display = L ? '' : 'none';
}
$('roamGo').onclick = () => { const b = R.band; if (!b.leave) return; toast(moveCamp(R, b, b.leave.to)); ui.dirty = true; roamBox(); };
$('roamPick').onclick = () => { setTool('move'); toast('Click the place where the band should make camp.'); };
$('roamStay').onclick = () => { if (R.band.leave) roamStay(R, R.band); roamBox(); };
$('roamOff').onclick = e => { e.preventDefault(); R.band.leave = null; R.band.stayPut = true; toast('From now on the band moves only when you say so. You can change this in the Population tab.'); roamBox(); refreshPanels(true); };
$('roamSee').onclick = () => { const b = R.band; centerOn(b.leave ? b.leave.to : b.trek ? trekTile(R, b) : b.camp); ui.dirty = true; };
// where they are going: a ring and a dotted line, drawn over the land
function drawRoam(g, z, t) {
  const b = R.band; if (!b || b.gone) return; const S = R.S, L = b.leave, T = b.trek; if (!L && !T) return;
  const at = i => iso(i % S + .5, ((i / S) | 0) + .5, i), to = L ? L.to : T.to;
  if (L && (L.pathFrom !== b.camp || !L.path)) { L.path = routeTiles(R, b.camp, to) || [b.camp, to]; L.pathFrom = b.camp; }
  const P = L ? L.path : T.path.slice(Math.floor(T.k));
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
function trekLoads(b) { const T = b.trek; if (T.loads) return T.loads; T.loads = {}; T.rank = {}; let n = 0; const W = packPlan(R, b).W, put = p => { if (p && T.rank[p.id] == null) { T.rank[p.id] = n; const c = W.find(q => q.p === p); n += c && c.way === 'travois' && T.loads[p.id] ? 1.8 : 1; } }; // a dragged frame needs room behind it
  for (const c of W) { const k = Object.keys(c.it).sort((x, y) => c.it[y] * kgOf(b, y) - c.it[x] * kgOf(b, x))[0]; if (k) T.loads[c.p.id] = { k, way: c.way, mate: c.mate }; }
  for (const p of b.people) { put(p); const c = W.find(q => q.p === p); if (c && c.mate != null) put(b.people.find(q => q.id === c.mate)); } return T.loads; } // the two under one pole walk one behind the other
function trekLoad(b, p) { const l = trekLoads(b)[p.id]; if (!l) return null; p.v.tway = l.way; p.v.tmate = l.mate; p.v.tk = l.k; p.v.tcol = l.k.startsWith('food:') ? FOODS[l.k.slice(5)].col : (HEAP_COL[l.k] || ['', '#8a6a3c'])[1]; return 'trek'; }
const LOAD_PIC = {};
function loadPic(k) { return LOAD_PIC[k] || (RESIM.ready ? (LOAD_PIC[k] = iconCanvas(k, 48)) : iconCanvas(k, 48)); } // the thing itself, held in both arms
