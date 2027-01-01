// ---------------------------------------------------------------- bedding, in the buildings and beside the fire; the window for taking one down
// A bed is wide enough for two. The hides go to the beds under a roof first. The rules are in homes.js.
const BED_FOR = 2;
const bedsIn = (b, s) => s.here && !s.strip ? Math.ceil(sleepersIn(b, s).length / BED_FOR) : 0;
const bedHides = b => Math.floor((b.items.hide || 0) / 1.5); // beds the band can lay with hides
function bedHidesFor(b, s) { let n = bedHides(b); for (const x of b.shelters || []) { if (x === s) return clamp(n, 0, bedsIn(b, s)); n -= bedsIn(b, x); } return Math.max(0, n); } // s null: what is left for the beds outside
const bedDry = () => R.day % 360 > 230 || R.T < 0;
// one bed: at(du, dv) gives the place on the screen, in tiles from its middle; a: which way it lies; k: its shape
function drawBed(g, at, a, hide, dry, k, z, w = 1) {
  const ta = a + 1.57, tu = Math.cos(ta), tv = Math.sin(ta), ru = Math.cos(a), rv = Math.sin(a), L = .19, W = .1 * w, pts = [];
  for (let q = 0; q < 14; q++) { const s = q / 14 * 6.283, w = W * (1 + .12 * Math.sin(s * 3 + k)); pts.push(at(Math.cos(s) * L * tu + Math.sin(s) * w * ru, Math.cos(s) * L * tv + Math.sin(s) * w * rv)); }
  const shape = dy => { g.beginPath(); pts.forEach(([px, py], q) => q ? g.lineTo(px, py + dy) : g.moveTo(px, py + dy)); g.closePath(); };
  g.fillStyle = 'rgba(40,30,20,.25)'; shape(z * .02); g.fill();
  g.fillStyle = hide ? '#8a5e3a' : dry ? '#b8a462' : '#9cab5a'; shape(0); g.fill();
  const [mx, my] = at(0, 0); g.strokeStyle = hide ? '#b7895c' : dry ? '#d6c486' : '#c3c97a'; g.lineWidth = Math.max(1, z / 80);
  g.beginPath(); for (let q = 0; q < 7; q++) { const [px, py] = pts[(q * 2 + k) % 14]; g.moveTo(px * .55 + mx * .45, py * .55 + my * .45); g.lineTo(px * .3 + mx * .7 + z * .01, py * .3 + my * .7 - z * .02); } g.stroke();
  const [hx, hy] = at(tu * L * .7, tv * L * .7); g.fillStyle = hide ? '#a77b52' : dry ? '#a08e50' : '#87964c'; g.beginPath(); g.ellipse(hx, hy - z * .015, z * .05, z * .03, 0, 0, 7); g.fill(); } // a rolled-up bundle for a pillow
// where the beds lie on the floor of a building: clear of what is kept in it and of each other, as far as that goes. In metres: [x, y, way]
const BEDS = new WeakMap();
function bedPlaces(s, n) {
  const k = [s.v, s.parts.length, s.fits.length, n].join(), c = BEDS.get(s); if (c && c.k === k) return c.L; const pts = []; for (const p of s.parts) { if (p.k === 'tie' || p.k === 'site' || p.k === 'dig' || (s.down || {})[p.id]) continue; if (p.k === 'ridge') { for (const q of [p.a, p.b]) if (q[2] < .3) pts.push(q); } else { pts.push([p.x, p.y]); if (p.k === 'hoop') pts.push([p.x2, p.y2]); } }
  const on = pcOn(s), H = on === 'rock' ? pcCave(s).hull : on ? shHull(pcFloors(s, shFrameOf(s)).faces.flatMap(f => f.pts)) : shHull(pts), L = []; if (H.length >= 3) { const cx = H.reduce((a, p) => a + p[0], 0) / H.length, cy = H.reduce((a, p) => a + p[1], 0) / H.length; let long = 0, way = 0; for (let i = 0; i < H.length; i++) { const p = H[i], q = H[(i + 1) % H.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l > long + .05) { long = l; way = Math.atan2(q[1] - p[1], q[0] - p[0]); } }
    const at = (x, y) => [cx + Math.cos(way) * x - Math.sin(way) * y, cy + Math.sin(way) * x + Math.cos(way) * y], cand = [];
    for (const turn of [0, 1]) for (let x = -3; x <= 3; x += .2) for (let y = -3; y <= 3; y += .2) { const [hl, hw] = turn ? [.8, .4] : [.4, .8], C = [[-hl, -hw], [hl, -hw], [hl, hw], [-hl, hw]]; if (C.every(([u, v]) => { const q = at(x + u * .8, y + v * .8); return shInside(q, H) && (on !== 'rock' || pcInside(s, q)); })) { const q = at(x, y), f = Math.min(9, ...s.fits.map(f => Math.hypot(f.x - q[0], f.y - q[1]))); cand.push({ x, y, hl, hw, q, turn, f }); } }
    const lap = (a, c) => Math.max(0, a.hl + c.hl - Math.abs(a.x - c.x)) * Math.max(0, a.hw + c.hw - Math.abs(a.y - c.y)), got = [];
    for (let i = 0; i < n && cand.length; i++) { let best = null, bv = -1e9; for (const c of cand) { const v = -got.reduce((t, o) => t + lap(c, o), 0) * 6 - Math.max(0, .7 - c.f) * 5 + Math.hypot(c.x, c.y) * .25 - c.turn * .05; if (v > bv) { bv = v; best = c; } } got.push(best); L.push([best.q[0], best.q[1], way + (best.turn ? 1.571 : 0)]); } } // along the walls first, the middle stays free
  BEDS.set(s, { k, L }); return L; }
function bedItems(g, s, P, z) { const b = R.band; if (!b || !(s.uid > 0) || s.isNew) return []; const n = bedsIn(b, s), hides = n ? bedHidesFor(b, s) : 0, dry = bedDry();
  return bedPlaces(s, n).map(([x, y, way], k) => [P([x, y, 0])[2] - .6, () => drawBed(g, (du, dv) => P([x + du / SB.m, y + dv / SB.m, .02]), way, k < hides, dry, k + s.uid, z, .85)]).concat(innSleepers(b, s).map(p => { const B = p.v.bed, [px, py, d] = P([(B.x - s.x) / SB.m, (B.y - s.y) / SB.m, .05]); return [d - .3, () => drawSleeper(g, p, performance.now() / 1000, px, py, B, z)]; })); }
// ------------------------------------------------------------------ in the window of a building
const homeSig = (b, s) => sleepersIn(b, s).map(p => p.id).join() + '/' + sleepersOut(b).length + (s.strip ? 'd' : '') + (ui.tdAsk === s.uid ? 'a' : '');
function homeHtml(b, s) { if (!s.here || s.strip || s.isNew) return ''; const L = sleepersIn(b, s), out = sleepersOut(b).length, taken = Math.floor((s.fits || []).length / 2), cave = inCave(b), left = s.places - L.length;
  return `<h3>Who sleeps here</h3><div class="hmin">${L.map(p => `<span data-hm="${p.id}" title="${esc(nameOf(R, p))}"><i></i><small>${esc(nameOf(R, p))}</small></span>`).join('') || `<p class="note">${s.burn ? 'Nobody: it is burning.' : s.places ? 'Nobody yet.' : s.rain < .3 ? 'Nobody: the rain comes in.' : 'Nobody: there is no room for a bed.'}</p>`}</div>
  <p class="note">${s.places ? `<span>${L.length} of ${s.places} places taken.</span> ` : ''}${taken ? `<span>The things inside take the room of ${taken} ${taken === 1 ? 'sleeper' : 'sleepers'}.</span> ` : ''}${out && left <= 0 ? `<span>${out} ${out === 1 ? 'person still sleeps' : 'people still sleep'} ${cave ? 'in the cave' : 'beside the fire'}.</span>` : ''}</p>`; }
function tdHtml(b, s) { if (s.strip) return s.strip.was ? '<button id="tdUndo">Stop, and put it back up</button>' : ''; if (!s.here || s.burn || b.trek) return '';
  if (ui.tdAsk !== s.uid) return `<div class="acts" style="margin-top:12px"><button id="tdAsk">${s.isNew ? 'Give up building it' : 'Take it down'}</button></div>`;
  const E = Object.entries(tdExpect(b, s)), n = sleepersIn(b, s).length, free = bedRooms(b).filter(x => x !== s).reduce((a, x) => a + x.places - sleepersIn(b, x).length, 0), out = Math.max(0, n - free);
  return `<div class="tdbox"><b>Take down ${esc(sbName(s))}?</b><p class="note">${E.length ? 'About this much can be used again:' : 'Nothing of it can be used again.'}</p>${E.length ? `<div class="sbin">${E.map(([k, v]) => `<span><i data-in="${esc(k)}"></i><b>${v}</b><small>${esc(itemName(k))}</small></span>`).join('')}</div>` : ''}${n ? `<p class="note">${out ? out === n ? `Those who sleep here will have to sleep ${inCave(b) ? 'in the cave' : 'beside the fire'}.` : `${out} of those who sleep here will have to sleep ${inCave(b) ? 'in the cave' : 'beside the fire'}.` : 'Those who sleep here find a bed in another building.'}</p>` : ''}${!s.isNew && (s.fits || []).some(x => !fitOf(x.f)) ? '<p class="note">What lies inside goes back to the heaps outside.</p>' : ''}<div class="acts"><button class="primary" id="tdGo">Take it down</button><button id="tdNo">Leave it standing</button></div></div>`; }
function homeWire(b, s, el, again) {
  el.querySelectorAll('[data-hm]').forEach(x => { const p = personById(b, +x.dataset.hm); if (p) { x.querySelector('i').appendChild(faceCanvas(p, 34)); x.onclick = () => selectVillager(p); } });
  const on = (id, f) => { const x = $(id); if (x) x.onclick = f; }; on('tdAsk', () => { ui.tdAsk = s.uid; again(); const x = $('tdGo'); if (x) x.scrollIntoView({ block: 'nearest' }); }); on('tdNo', () => { ui.tdAsk = null; again(); });
  on('tdGo', () => { ui.tdAsk = null; const why = shTakeDown(R, b, s); ui.staticV = (ui.staticV || 0) + 1; ui.dirty = true; if (why) toast(why); else if (!sbById(b, s.uid)) { openWin('wShel', false); toast('What was brought for it lies on the heaps again.'); return; } else toast('They start with the covers.'); again(); });
  on('tdUndo', () => { toast(tdUndo(R, b, s) || 'They put back what they took off.'); again(); }); }
const homeLine = (b, p) => { if (b.trek) return ''; const s = homeOf(b, p); return s && s.here ? `Sleeps in ${esc(sbName(s))}` : inCave(b) ? 'Sleeps in the cave' : 'Sleeps beside the fire'; };
if (window.__game) Object.assign(window.__game, { shTakeDown, tdUndo, tdExpect, homesStep, sleepersIn, sleepersOut, bedPlaces, addItem, sbDone, sbFinish, shJudge, svStartOf: k => SV_START[k][1] }); // for tests
