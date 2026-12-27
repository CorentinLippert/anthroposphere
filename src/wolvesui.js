// ------------------------------------------------------------- wolves and people face to face, on the map
// wolves.js weighs a meeting and settles what comes of it. Here they notice each other (whoever really stands close),
// stop, look, and then run, shout, feed, hunt or attack. pr.meet: { k, pids, vic, day, t, ph } with ph 'look', then 'act'.
const MEET_T = { shy: 2.2, watch: 4.5, feed: 5, drive: 3.2, hunt: 5, back: 4.5, attack: 4.8 };
const MEET_SAY = { look: ['Wolves!', 'Stand still…', 'There. Do you see them?'], shy: ['They are gone.'], watch: ['It is looking at me.', 'Easy. Easy now.'], feed: ['Here. Take it.'], drive: ['Get away! Go!', 'Throw stones!'], hunt: ['Now! All together!', 'Do not let them get behind us!'], back: ['Slowly. Do not run.', 'Back to the fire…'], attack: ['Help!', 'Hold on, I am coming!'] };
const packHome = L => { let x = 0, y = 0; for (const a of L) { x += a.v.x; y += a.v.y; } return [x / L.length, y / L.length]; };
const meetSay = (p, k, n) => { const s = MEET_SAY[k], now = performance.now(); if (p && s) p.thought = { t: s[Math.min(n, s.length - 1)], until: now + 3200 / Math.max(1, HURRY[ui.speed] || 1), next: now + 15000 }; };
const packOf = id => (R.preds || []).find(q => q.id === id && q.kind === 'wolf');
const meetFolk = (b, M) => M.pids.map(id => b.people.find(p => p.id === id)).filter(p => p && p.v);
function stepMeets(dt) {
  const b = R.band, rush = ui.speed > 0 ? HURRY[ui.speed] || 0 : 0; if (!b || b.gone || !rush) return; if (!ui.skip) R.wolfEyes = R.day; const [fx, fy] = firePos();
  for (const o of wolfPacks(R)) {
    wolfInit(R, o); const W = WILD.get(o); if (!W || !W.L.length) continue; const M = o.meet;
    if (b.trek) { o.meet = null; continue; }
    if (!M) {
      if (ui.skip || R.day < o.rest) continue; let who = null, bd = WOLF.near;
      for (const p of b.people) { if (!p.v || p.ord && p.ord.kind === 'visit') continue; for (const a of W.L) { const d = Math.hypot(a.v.x - p.v.x, a.v.y - p.v.y); if (d < bd) { bd = d; who = p; } } } if (!who) continue;
      const L = b.people.filter(p => p.v && !p.v.mt && !(p.ord && p.ord.kind === 'visit')).map(p => [Math.hypot(p.v.x - who.v.x, p.v.y - who.v.y), p]).filter(q => q[0] < 2.6).sort((x, y) => x[0] - y[0]).slice(0, 7).map(q => q[1]); if (!L.length) continue;
      const camp = Math.hypot(who.v.x - fx, who.v.y - fy) < 2, w = wolfWeigh(R, b, o, L, camp), [hx, hy] = packHome(W.L), i = clamp(Math.floor(hy), 0, R.S - 1) * R.S + clamp(Math.floor(hx), 0, R.S - 1); if (R.type[i] === 0) o.idx = i;
      let k = w.k; if (k === 'attack' && typeof herdGuard === 'function' && R.rnd() > herdGuard(R, b)) k = 'drive'; // the dogs bark in time
      const vic = k === 'attack' ? L.slice().sort((x, y) => (x.age < 14 ? 0 : x.health) - (y.age < 14 ? 0 : y.health))[0].id : null;
      o.meet = { k, pids: L.map(p => p.id), vic, day: R.day, t: 0, ph: 'look', camp }; for (const p of L) { p.v.mt = { id: o.id }; p.thought = null; } L.filter(p => p.age >= 12).slice(0, 1).forEach(p => meetSay(p, 'look', p.id % 3)); sfx(k === 'attack' || k === 'back' ? 'growl' : 'howl', 0, .6); continue; }
    M.t += dt * rush; const L = meetFolk(b, M);
    if (!L.length) { o.meet = null; o.rest = R.day + WOLF.rest; continue; }
    if (M.ph === 'look') { if (M.t >= WOLF.look) { M.ph = 'act'; M.t = 0; const v = M.vic != null && L.find(p => p.id === M.vic), up = L.filter(p => p !== v && p.age >= 14); if (v) { meetSay(v, 'attack', 0); if (up[0]) meetSay(up[0], 'attack', 1); } else up.slice(0, 2).forEach((p, n) => (n < MEET_SAY[M.k].length) && meetSay(p, M.k, n)); if (M.k === 'attack') sfx('growl', 0, 1); } continue; }
    if (M.t < MEET_T[M.k]) continue;
    // over: what came of it, and everybody goes on
    const [px, py] = packHome(L), from = clamp(Math.floor(py), 0, R.S - 1) * R.S + clamp(Math.floor(px), 0, R.S - 1), k = M.k, out = wolfSettle(R, b, o, M, M.camp); if (k !== 'watch' && k !== 'feed') o.idx = wolfAway(R, o, from);
    for (const p of L) { const v = p.v; v.opose = null; v.spear = 0; if (k === 'watch' || k === 'shy' || k === 'feed') v.mt = null; else v.mt = p.role === 'child' || p.age < 14 || k === 'back' || k === 'attack' || out.hurt === p.id ? { home: 6 } : null; if (p.role !== 'order' && !v.mt && k !== 'shy' && k !== 'watch') { v.st = 'back'; } }
    if (out.killed) { const h = L.find(p => p.age >= 14 && p.role !== 'order'); if (h) { h.v.mt = null; h.v.st = 'back'; h.v.carry = 'hunt'; } } ui.dirty = true; } }
// one person in a meeting; false when it is over for them
function meetPerson(b, p, v, goTo, goRaw, walk, moving, dt) {
  const m = v.mt; if (!moving) return true; const home = seatOf(p, b.people.indexOf(p), b.people.length);
  if (m.home != null) { m.home -= dt; v.opose = 'walk'; if (goTo(home[0], home[1], walk * (p.age < 14 ? 2 : 1.5)) || m.home <= 0) { v.mt = null; v.opose = null; if (p.role !== 'order') { v.st = 'rest'; v.t = 5; v.carry = null; } } return true; }
  const o = packOf(m.id), M = o && o.meet; if (!M || !M.pids.includes(p.id)) { v.mt = null; v.opose = null; return false; }
  const W = WILD.get(o); if (!W || !W.L.length) return true; let a = null, bd = 1e9; for (const q of W.L) { const d = Math.hypot(q.v.x - v.x, q.v.y - v.y); if (d < bd) { bd = d; a = q; } }
  const face = () => { const s = a.v.x - v.x - a.v.y + v.y; if (Math.abs(s) > .03) v.dir = s > 0 ? 1 : -1; }, act = M.ph === 'act', up = p.age >= 14; v.opose = 'stand';
  const weap = Math.max((b.caps || {}).pierce || 0, (b.caps || {}).throw || 0) >= 20; v.spear = up && weap && ['drive', 'hunt', 'attack'].includes(M.k) && p.role !== 'hunt' ? 1 : 0;
  if (!up && M.k !== 'watch') { v.opose = 'walk'; if (goTo(home[0], home[1], walk * 2)) v.opose = 'stand'; return true; } // children run to the fire
  if (!act) { face(); return true; }
  if (M.k === 'drive') { if (M.t < 1 && bd > 1.1) { v.opose = 'walk'; goTo(a.v.x, a.v.y, walk * 1.1); } else v.opose = 'throw'; face(); }
  else if (M.k === 'feed') { v.opose = M.pids[0] === p.id && M.t < 1.4 ? 'throw' : 'stand'; face(); }
  else if (M.k === 'hunt') { if (bd > .9 && M.t < 3.6) { v.opose = 'walk'; goTo(a.v.x, a.v.y, walk * 2.1); } else v.opose = 'throw'; face(); }
  else if (M.k === 'back') { v.opose = 'walk'; if (goTo(home[0], home[1], walk * .8)) v.opose = 'stand'; face(); } // never turn your back on them
  else if (M.k === 'attack') { const w = M.vic === p.id ? null : b.people.find(q => q.id === M.vic); if (!w || !w.v) { if (M.t < 1.2) { v.opose = 'walk'; goTo(home[0], home[1], walk * 1.3); } else v.opose = M.t < 3.4 ? 'crouch' : 'stand'; } else if (Math.hypot(w.v.x - v.x, w.v.y - v.y) > .55) { v.opose = 'walk'; goTo(w.v.x, w.v.y, walk * 2); } else v.opose = 'throw'; face(); }
  else face();
  return true; }
// the pack in a meeting. When it is over (W.met still set), they go on from where they stand
function meetWolves(o, W, dt) {
  const M = o.meet, S = R.S, tile = v => clamp(Math.floor(v.y), 0, S - 1) * S + clamp(Math.floor(v.x), 0, S - 1);
  if (!M) { W.met = 0; const c = tile(W.L[0].v), P = c !== o.idx && typeof routeTiles === 'function' ? routeTiles(R, c, o.idx) : null; W.way = [c].concat((P || []).filter(i => i !== c)); if (W.way[W.way.length - 1] !== o.idx) W.way.push(o.idx); W.off = 0; for (const a of W.L) { a.at = Math.min(1, W.way.length - 1); a.wait = Math.random() * .3; } return; }
  W.met = 1; const L = meetFolk(R.band, M); if (!L.length) return; const t = M.t, vic = L.find(p => p.id === M.vic) || L[0], [cx, cy] = M.k === 'attack' ? [vic.v.x, vic.v.y] : packHome(L.filter(p => p.age >= 14).length ? L.filter(p => p.age >= 14) : L), size = ANIMALS.wolf.size;
  W.L.forEach((a, n) => { const v = a.v, dx = v.x - cx, dy = v.y - cy, d = Math.hypot(dx, dy) || .01; v.on = 0;
    const go = (tx, ty, sp) => { const ex = tx - v.x, ey = ty - v.y, e = Math.hypot(ex, ey); if (e < .05) return; const m = Math.min(e, sp * a.pace * dt), nx = v.x + ex / e * m, ny = v.y + ey / e * m; if (R.type[tile({ x: nx, y: ny })] !== 0 && R.type[tile(v)] === 0) return; v.x = clamp(nx, .1, S - .1); v.y = clamp(ny, .1, S - .1); v.ph += m / (.38 * size); v.on = 1; const s = ex - ey; if (Math.abs(s) > .03) v.dir = s > 0 ? 1 : -1; };
    const run = sp => { const o2 = (n - (W.L.length - 1) / 2) * .22, c = Math.cos(o2), s = Math.sin(o2); go(v.x + (dx * c - dy * s) / d, v.y + (dx * s + dy * c) / d, sp); }, face = () => { const s = -dx + dy; if (Math.abs(s) > .03) v.dir = s > 0 ? 1 : -1; };
    if (M.ph === 'look') { if (M.k === 'attack' && d > 1.6) go(cx, cy, .3); else face(); return; }
    if (M.k === 'shy') return t > n * .12 ? run(1.05) : face();
    if (M.k === 'drive') return t > .9 + n * .15 ? run(1.05) : face();
    if (M.k === 'hunt') return t > .4 + n * .2 ? run(n === 0 ? .5 : .8) : face();
    if (M.k === 'back') return d > 1.9 ? go(cx, cy, .22) : face();
    if (M.k === 'feed') { const o2 = n / W.L.length * 1.6 - .8, bx = Math.atan2(dy, dx); return t > 1.6 && d > .95 ? go(cx + Math.cos(bx + o2 * .3) * .9, cy + Math.sin(bx + o2 * .3) * .9, .28) : face(); }
    if (M.k === 'attack') { if (t > 3.7) return run(1.05); const o2 = n / W.L.length * 6.28 + t * .35, r = t > 1.1 && Math.sin(t * 4 + n * 2.1) > .3 ? .24 : .62; go(cx + Math.cos(o2) * r, cy + Math.sin(o2) * r, 1.1); if (!v.on) face(); return; }
    face(); }); }
// the ground mark tells their mood: red when they attack, amber when hungry, green once they know people, nothing otherwise
function wolfMark(g, a, px, py, z) {
  const o = wolfPacks(R).find(q => { const W = WILD.get(q); return W && W.L.includes(a); }); if (!o || o.n == null) return; const M = o.meet, c = M && M.ph === 'act' && M.k === 'attack' ? 'rgba(200,40,30,.5)' : o.trust >= WOLF.calm ? 'rgba(120,190,110,.28)' : o.hunger > .7 ? 'rgba(225,140,40,.32)' : null; if (!c) return;
  const r = z * .3 * ANIMALS.wolf.size; g.fillStyle = c; g.beginPath(); g.ellipse(px, py, r, r * .36, 0, 0, 7); g.fill(); }
// stones and scraps in the air
function drawMeets(g) {
  const b = R.band; if (!b || b.gone) return; const z = cam.z; for (const o of wolfPacks(R)) { const M = o.meet, W = WILD.get(o); if (!M || !W || !W.L.length || M.ph !== 'act' || !['drive', 'feed', 'hunt', 'attack'].includes(M.k)) continue;
    meetFolk(b, M).forEach((p, n) => { const feed = M.k === 'feed'; if (p.age < 14 || (feed ? p.id !== M.pids[0] : p.v.opose !== 'throw')) return; const w = W.L[n % W.L.length].v, f = feed ? clamp((M.t - .5) / .7, 0, 1) : (M.t * 1.1 + n * .37) % 1; if (feed && M.t < .5) return;
      const tx = feed ? p.v.x + (w.x - p.v.x) * .55 : w.x, ty = feed ? p.v.y + (w.y - p.v.y) * .55 : w.y, x = p.v.x + (tx - p.v.x) * f, y = p.v.y + (ty - p.v.y) * f, [sx, sy] = gpt(x, y); g.fillStyle = feed ? '#9a4a34' : '#8d887c'; g.beginPath(); g.arc(sx, sy - z * (.32 * (1 - f) + .5 * f * (1 - f)), Math.max(1.5, z * .025), 0, 7); g.fill(); }); } }
// ---- the wolves in Population > Animals: what this pack is like, and what the people do when they meet
function wolfAtScreen(mx, my) { const z = cam.z, h = Math.max(9, z * .3 * ANIMALS.wolf.size); for (const o of wolfPacks(R)) { const W = WILD.get(o); if (W) for (const a of W.L) { const v = a.v; if (!ui.noFog && !fog().seen[clamp(Math.floor(v.y), 0, R.S - 1) * R.S + clamp(Math.floor(v.x), 0, R.S - 1)]) continue; const [x, y] = gpt(v.x, v.y); if (Math.abs(mx - x) < h && my > y - h * 1.5 && my < y + h * .4) return o; } } return null; }
function openWolves() { ui.asel = null; pplSub('ani'); openWin('wPeople', true); const el = $('pAni').querySelector('.wolfbox'); if (el) el.scrollIntoView({ block: 'start' }); }
function wolfBox(b) {
  const L = wolfPacks(R).filter(o => o.n != null && (o.met || o.seen || dist(R, o.idx, b.camp) < 9 && b.seenPred && b.seenPred.wolf)); if (!L.length) return ''; const way = b.wolfWay || 'own', row = (t, v, c) => `<div class="cap"><span>${t}</span><div class="bar"><i style="width:${Math.round(v * 100)}%;background:${c}"></i></div></div>`;
  return `<div class="akind wolfbox"><h3>Wolves around us</h3>${L.map(o => `<div class="council"><p><b>${o.n === 1 ? 'A lone wolf' : `A pack of ${o.n}`}</b>, ${wolfHungry(o)}. ${wolfWord(o)}</p>${row('Fear of people', o.fear, 'var(--bad)')}${row('Trust', o.trust, 'var(--good)')}</div>`).join('')}
  <div class="agoal"><small>When people meet wolves:</small><div>${Object.keys(WOLF_WAYS).map(k => `<button data-ww="${k}" class="${way === k ? 'on' : ''}">${WOLF_WAYS[k].name}</button>`).join('')}</div></div><p class="note">${WOLF_WAYS[way].fx}</p></div>`; }
function wolfWire(b, el, redo) { el.querySelectorAll('[data-ww]').forEach(x => x.onclick = () => { b.wolfWay = x.dataset.ww; redo(); }); }
if (window.__game) Object.assign(window.__game, { WILD, stepMeets, wolfPacks, openWolves, wolfWeigh });
