// ------------------------------------------------------------- the fire designer: pits, kilns and furnaces
// Two halves, like the old oven screen: build it from parts (left and middle), then fire it with something inside (right).
const KAIR = [
  ['tunnels', 'Air tunnels dug under the wall', 'tunnel', 4, 'Dug channels let fresh air in under the fuel.'],
  ['blowers', 'People blowing', 'blower', 8, 'Each blower kneels at the fire and blows: through a reed or a clay pipe once known.'],
  ['tubes', 'Clay pipes into the fire', 'pipe', 4, 'Clay pipes carry the breath or bellows into the hottest part without burning.'],
  ['bellows', 'Hide bellows', 'bellows', 2, 'A scraped hide bag on a pipe pushes far more air than a mouth.'],
];
function openKiln(selId) { if (!R) return; $('kWho').textContent = ui.designer ? 'with ' + ui.designer : ''; if (!$('kiln').classList.contains('on')) { ui.wasSpeedK = ui.speed; setSpeed(0); }
  ui.kiln = ui.kiln || { spec: kSpec0(), name: '', sel: null, load: '', n: 1 }; if (selId !== undefined) ui.kiln.sel = selId; $('kiln').classList.add('on'); renderKiln(); }
function closeKiln() { $('kiln').classList.remove('on'); setSpeed(ui.wasSpeedK || 1); refreshPanels(true); }
$('kClose').onclick = closeKiln;
function kLoads(b) { // what can go in to be fired
  const out = [{ k: '', name: 'Nothing: just measure the heat' }];
  for (const k in b.designs) if ((b.items[k] || 0) >= 1 && b.designs[k].design.parts.some(p => RAW[p.src] && RAW[p.src].cls === 'clay') && !b.designs[k].design.parts.some(p => p.ops.includes('fireClay'))) out.push({ k, name: b.designs[k].name });
  if ((b.items.stick || 0) >= 1) out.push({ k: 'stick', name: RAW.stick.name });
  if ((b.items.log || 0) >= 1) out.push({ k: 'log', name: RAW.log.name });
  for (const f in b.finds) if (b.finds[f].n >= 1 && FINDS[f].mineral) out.push({ k: 'f:' + f, name: FINDS[f].look });
  return out;
}
function renderKiln() {
  const b = R.band, K = ui.kiln, sel = (b.kilns || []).find(k => k.id === K.sel), S = sel ? sel.spec : K.spec, ph = kPhysics(b, S);
  drawKilnScene($('kSec'), S, sel ? (sel.built ? (sel.last && R.day - sel.last.day < 1 ? sel.last.T : ph.T) : null) : ph.T, ph);
  $('kHead').innerHTML = sel ? `<b>${esc(sel.name)}</b> · ${sel.built ? `built, reaches about <b>${Math.round(ph.T / 10) * 10} °C</b> with ${esc(ph.fuel.name.split(' (')[0].toLowerCase())}` : `being built, ${dur(sel.left)} of work left`}${sel.near ? '' : ' · <span style="color:var(--bad)">too far from camp to use</span>'}`
    : `New design · peak about <b>${Math.round(ph.T / 10) * 10} °C</b> · ${ph.reducing ? 'smoky, starved of air (reducing)' : 'plenty of air (oxidising)'}`;
  // left: what the band has built, and the fixed physics
  let h = '';
  for (const k of b.kilns || []) h += `<button class="kcard ${K.sel === k.id ? 'sel' : ''}" data-kid="${k.id}"><canvas data-kmini="${k.id}" width="56" height="40"></canvas><span><b>${esc(k.name)}</b><small>${k.built ? `${Math.round(kPhysics(b, k.spec).T / 10) * 10} °C · fired ${k.runs} ${k.runs === 1 ? 'time' : 'times'}${kLife(k.spec) < 1e8 ? `, about ${Math.max(0, Math.round((1 - (k.wear || 0)) * kLife(k.spec)))} firings left` : ''}` : `building: ${dur(k.left)} left`}${k.near ? '' : ' · far away'}</small></span></button>`;
  $('kList').innerHTML = (h || '<p class="note">Nothing built yet. An open fire only reaches about 550 °C: hot enough to cook and harden wood, too cool for clay.</p>') + `<button class="${K.sel ? '' : 'on'} kcard" id="kNew"><span><b>+ Design a new one</b><small>change the parts in the middle</small></span></button>`;
  $('kList').querySelectorAll('[data-kid]').forEach(x => x.onclick = () => { K.sel = x.dataset.kid; K.load = ''; renderKiln(); });
  $('kList').querySelectorAll('[data-kmini]').forEach(cv => { const k = b.kilns.find(z => z.id === cv.dataset.kmini); drawKilnScene(cv, k.spec, null, null, true); });
  $('kNew').onclick = () => { if (sel) K.spec = Object.assign({}, sel.spec); K.sel = null; renderKiln(); };
  const T = ph.T;
  $('kPhys').innerHTML = MATTER.map(([t, s]) => `<div class="mt ${T >= t ? 'ok' : ''}"><b>${t} °C</b><span>${esc(s)}</span></div>`).join('');
  // middle: parts
  const lock = !!sel, chip = (g, k, P) => { const [ok, why] = kNeedOk(b, P.need), needWall = P.wall && S.wall === 'none';
    return `<button class="jc kc ${S[g] === k ? 'on' : ''}" data-g="${g}" data-k="${k}" data-sym="${P.sym}" ${lock || !ok || needWall ? 'disabled' : ''} title="${esc(!ok ? why : needWall ? 'needs walls to rest on' : P.why || '')}"><span>${esc(P.name)}${!ok ? ' <i>?</i>' : ''}</span></button>`; };
  h = '';
  for (const [g, lab] of [['base', 'Where the fire sits'], ['wall', 'Walls'], ['top', 'Roof']]) h += `<p class="vh">${lab}</p><div class="krow">` + Object.entries(KPARTS[g]).map(([k, P]) => chip(g, k, P)).join('') + '</div>';
  h += `<p class="vh">Air</p>`;
  for (const [k, name, sym, max, why] of KAIR) { const need = { tunnels: 'draft', blowers: 'draft', tubes: 'tube', bellows: 'bellows' }[k], known = knows(b, need) && (k !== 'tunnels' || knowsUse(b, 'dig'));
    h += `<div class="kair ${known ? '' : 'dim'}" title="${esc(known ? why : 'Not yet: ' + (k === 'tunnels' && knows(b, 'draft') ? 'first find out that you can dig' : 'first discover ' + techName(need).toLowerCase() + ' in the council'))}"><span data-sym="${sym}">${esc(name)}${known ? '' : ' <i>?</i>'}</span><button data-a="${k}" data-d="-1" ${lock || !S[k] ? 'disabled' : ''} aria-label="fewer">−</button><output>${S[k]}</output><button data-a="${k}" data-d="1" ${lock || !known || S[k] >= max ? 'disabled' : ''} aria-label="more">+</button></div>`; }
  h += `<p class="vh">Fuel</p><div class="krow">` + Object.entries(KFUEL).map(([k, F]) => { const ok = k === 'log' || knows(b, 'charcoal'); return `<button class="jc kc ${S.fuel === k ? 'on' : ''}" data-fuel="${k}" ${lock || !ok ? 'disabled' : ''} title="${ok ? '' : 'nobody knows how to make charcoal yet'}"><span class="pi" data-ic="${k}"></span><span>${esc(F.name.split(' (')[0])}${ok ? '' : ' <i>?</i>'}</span></button>`; }).join('');
  h += `<button class="jc kc ${S.seal ? 'on' : ''}" id="kSeal" data-sym="seal" ${lock ? 'disabled' : ''} title="Cover the fire with earth so it smoulders without air: wood chars into charcoal."><span>Cover with earth</span></button></div>`;
  $('kParts').innerHTML = h; addSyms($('kParts'), 22); $('kParts').querySelectorAll('[data-ic]').forEach(x => x.appendChild(iconCanvas(x.dataset.ic, 24)));
  $('kParts').querySelectorAll('[data-g]').forEach(x => x.onclick = () => { S[x.dataset.g] = x.dataset.k; if (x.dataset.g === 'wall' && x.dataset.k === 'none') S.top = 'none'; renderKiln(); });
  $('kParts').querySelectorAll('[data-a]').forEach(x => x.onclick = () => { const k = x.dataset.a; S[k] = Math.max(0, S[k] + +x.dataset.d); renderKiln(); });
  $('kParts').querySelectorAll('[data-fuel]').forEach(x => x.onclick = () => { S.fuel = x.dataset.fuel; renderKiln(); });
  if ($('kSeal')) $('kSeal').onclick = () => { S.seal = !S.seal; renderKiln(); };
  $('kWhy').innerHTML = `Air through the fuel <b>${fmt(ph.air, 1)}</b> · heat lost: <b>${fmt(ph.L / 3 * 100, 0)}%</b> of an open fire's · ${S.seal ? 'covered: it smoulders' : ph.reducing ? 'the glowing charcoal eats the air: metal can be pulled out of stone' : 'plenty of air: stone and clay stay as they are'}.`;
  // right: build it, or fire it
  if (!sel) {
    const pr = kCheck(b, S), c = kCost(b, S), short = Object.entries(c.items).filter(([k, n]) => (b.items[k] || 0) < n);
    h = `<h3>Build it at camp</h3><input id="kName" placeholder="Name it (e.g. pottery pit)" value="${esc(K.name)}" maxlength="28">`;
    h += `<div class="kcost">${Object.entries(c.items).map(([k, n]) => `<span class="${(b.items[k] || 0) >= n ? '' : 'short'}"><i class="pi" data-ic="${k}"></i>${n} ${esc(itemName(k).toLowerCase())} <small>(have ${fmt(b.items[k] || 0)})</small></span>`).join('') || '<span>No materials, only work.</span>'}<span>${dur(c.days).replace('about', 'About')} of work.</span><span>Each firing burns ${ph.fuelN} ${S.fuel === 'log' ? "logs' worth of wood (or 10 dead branches per log)" : 'charcoal'}.</span></div>`;
    if (pr.length) h += `<p class="kprob">${pr.map(esc).join('<br>')}</p>`; else if (short.length) h += `<p class="kprob">Short of ${short.map(([k]) => esc(itemName(k).toLowerCase())).join(', ')}. Ask gatherers for more in the Stores window.</p>`;
    h += `<button class="primary big" id="kBuild" ${pr.length || short.length ? 'disabled' : ''}>Build it here</button>${pr.length ? '' : kInside(b, null)}<p class="note">It stays where you build it. If the band moves on, it is left behind.</p>`;
  } else if (!sel.built) { const team = kilnCrew(b, sel), free = b.people.filter(p => p.age >= 12 && !team.includes(p) && p.health > .35).sort((x, y) => sbXp(y) - sbXp(x));
    h = `<h3>Being built</h3>${!sel.near ? '<p class="kprob">It stays at the old camp. The band can only finish it there.</p>' : `<p class="note">${team.length ? 'They work on it as soon as you close this window and time runs.' : sel.own ? 'Nobody is working on it. Choose who builds it.' : 'Somebody starts on it as soon as you close this window and time runs. You can also choose who.'}</p>
    <div class="sbteam">${team.map(p => `<div data-p="${p.id}"><span class="sbface"></span><span><b>${esc(nameOf(R, p))}</b><small>${sbLevel(p)}</small></span><button data-kdrop="${p.id}" title="Send ${esc(nameOf(R, p))} back to other work" aria-label="Send ${esc(nameOf(R, p))} back to other work">×</button></div>`).join('')}</div>
    <label class="vrow">Add a builder <select id="kAddS"><option value="">Choose…</option>${free.map(p => `<option value="${p.id}">${esc(nameOf(R, p))} (${sbLevel(p)})</option>`).join('')}</select></label>${sel.own ? '<p class="note"><a href="#" id="kAuto">Let them sort it out themselves</a></p>' : ''}`}${sel.in ? '' : kInside(b, sel)}`; }
  else {
    const loads = kLoads(b), L0 = loads.find(x => x.k === K.load) ? K.load : ''; K.load = L0;
    const max = L0 === '' ? 0 : L0.startsWith('f:') ? b.finds[L0.slice(2)].n : b.items[L0] || 0; K.n = Math.max(1, Math.min(K.n, max || 1));
    h = `<h3>Fire it</h3><p class="note">Put something in, light it, and see what the heat does. Real thresholds decide: clay needs 600 °C, copper runs at 1085 °C.</p><div class="inv">` + loads.map(x => `<button class="ic ${K.load === x.k ? 'sel' : ''}" data-load="${x.k}">${x.k ? '' : '<span style="font-size:26px">🌡</span>'}<span>${esc(x.name)}</span>${x.k ? `<b>${labCount(b, x.k)}</b>` : ''}</button>`).join('') + '</div>';
    if (L0) h += `<div class="place2"><span>How many</span><button id="kN-" aria-label="fewer">−</button><output>${K.n}</output><button id="kN+" aria-label="more">+</button></div>`;
    h += kDanger(b, sel); h += `<button class="primary big" id="kFire" style="margin-top:8px">Light it</button>`;
    if (sel.last) h += `<div class="res">${esc(sel.last.text)}</div>`;
    if (!sel.in) h += kInside(b, sel);
  }
  $('kAct').innerHTML = h; $('kAct').querySelectorAll('[data-ic]').forEach(x => x.appendChild(iconCanvas(x.dataset.ic, 22)));
  $('kAct').querySelectorAll('[data-load]').forEach(x => { if (x.dataset.load) x.prepend(iconCanvas(x.dataset.load, 40)); x.onclick = () => { K.load = x.dataset.load; K.n = x.dataset.load === 'stick' ? 20 : x.dataset.load.startsWith('f:') ? 2 : 1; renderKiln(); }; });
  if ($('kName')) $('kName').oninput = e => { K.name = e.target.value; };
  if ($('kBuild')) $('kBuild').onclick = () => { const r = kilnStart(R, b, Object.assign({}, S), (K.name || '').trim() || kDefName(S)); if (!r.ok) return toast(r.text); kilnHands(R, b, r.k); K.sel = r.k.id; K.name = ''; renderKiln(); refreshPanels(true); };
  $('kAct').querySelectorAll('[data-kin]').forEach(x => x.onclick = () => kPutInside(b, S, sel, x.dataset.kin));
  $('kAct').querySelectorAll('.sbteam [data-p]').forEach(x => { const p = b.people.find(p => p.id === +x.dataset.p); x.querySelector('.sbface').appendChild(faceCanvas(p, 38)); });
  $('kAct').querySelectorAll('[data-kdrop]').forEach(x => x.onclick = () => { const p = b.people.find(p => p.id === +x.dataset.kdrop); if (p) kilnDrop(R, b, p); renderKiln(); });
  if ($('kAddS')) $('kAddS').onchange = e => { const p = b.people.find(p => p.id === +e.target.value); if (p) toast(kilnAdd(R, b, sel, p) || `${nameOf(R, p)} comes to help.`); renderKiln(); };
  if ($('kAuto')) $('kAuto').onclick = e => { e.preventDefault(); sel.own = false; kilnHands(R, b, sel); renderKiln(); };
  if ($('kN-')) { $('kN-').onclick = () => { K.n = Math.max(1, K.n - (K.load === 'stick' ? 10 : 1)); renderKiln(); }; $('kN+').onclick = () => { K.n += K.load === 'stick' ? 10 : 1; renderKiln(); }; }
  if ($('kFire')) $('kFire').onclick = () => { const r = kilnRun(R, b, sel, K.load || null, K.n); if (!r.ok) return toast(r.text); kFlash = performance.now(); renderKiln(); refreshTalk(true); };
}
const kDefName = S => S.seal ? 'Charcoal pit' : S.top !== 'none' ? 'Kiln' : S.base === 'pit' ? 'Fire pit' : 'Hearth';
// what stands too close, said before it is lit. Nothing is forbidden
function kDanger(b, k) {
  if (!k.near) return ''; if (k.in) { const s = sbById(b, k.in), x = s && s.fits.find(x => x.kiln === k.id); if (!x) return ''; const w = fbFired(sbAlive(s), b.caps, x, k.spec, .35 * (s.windIn || 0))[0]; if (w) w.hot = 1; const W = { w, st: !w || w.r < BRN.warn ? 'safe' : w.r < 1 ? 'sparks' : 'sure' }; return W.st === 'safe' ? '' : `<p class="fbn ${W.st}">${esc(fbSay(b, W))}</p>`; }
  const L = pitNear(R, b, k), near = [...new Set(L.filter(q => !q.land).map(q => q.heap ? itemName(q.heap.k).toLowerCase() : sbName(q.s)))], land = L.some(q => q.land); if (!L.length) return '';
  return `<p class="fbn ${L[0].p > .45 ? 'sure' : 'sparks'}">${near.length ? `<span>Sparks can reach: ${esc(near.join(', '))}.</span> ` : ''}${land ? '<span>The land is dry: it could start a wildfire.</span> ' : ''}<span>Move things away, wait for rain, or give the pit walls of stone or clay.</span></p>`; }
// the same design inside a building: one that stands at camp, or a plan. sel: the pit it is taken from
function kInside(b, sel) {
  const S = sel ? sel.spec : ui.kiln.spec; if (S.base === 'open' && S.wall === 'none') return ''; const back = !sel && ui.kiln.back && shDesigns(b).find(d => d.id === ui.kiln.back);
  if (back) return '<button class="big" data-kin="back">Put it inside a building</button>';
  const up = b.trek ? [] : (b.shelters || []).filter(s => s.here && !s.isNew && !s.strip && !s.burn && !(s.todo && s.todo.length));
  return `<h3 style="margin-top:14px">${sel && sel.built ? 'Build another inside' : 'Put it inside a building'}</h3><div class="krow">${up.map(s => `<button class="jc" data-kin="${s.uid}"><span>${esc(sbCap(s.name || roleName(s)))}</span></button>`).join('')}<button class="jc" data-kin="plan"><span>A building plan</span></button></div>${sel && !sel.built ? '<p class="note">It is then no longer built out here. The materials go back to the pile.</p>' : ''}`; }
function kPutInside(b, S, sel, where) {
  const K = ui.kiln, key = madePit(b, S, sel ? sel.name : (K.name || '').trim() || kDefName(S)); if (!key) return; let id = where === 'back' ? K.back : undefined;
  if (where !== 'back' && where !== 'plan') { const s = sbById(b, +where); if (!s) return; id = sbExtendDesign(R, b, s, shMaker(b)).id; } else if (where === 'plan') { const d = shDesigns(b).filter(d => !d.ext && shState(d) !== 'aside').pop(); id = d && d.id; }
  if (sel && !sel.built) { kilnCancel(R, b, sel); K.sel = null; } if (!sel) K.name = ''; K.back = null; closeKiln(); openShelter(id); ui.sh.mode = 'fit'; ui.sh.fit = key; renderShelter();
  const d = shCur(), G = d && kSpot(d, ui.sh); if (!G) return toast('Now tap the ground inside the building to put it there.');
  shPush(d); (d.fits = d.fits || []).push({ f: key, x: G[0], y: G[1] }); renderShelter(); toast(d.ext ? 'It has a place inside, as far from the walls as it can be. Press "Build it" and they begin.' : 'It is in the plan now. It will be built together with the building.'); }
// the free spot inside that lies furthest from the walls, or null
function kSpot(d, S) { const H = S.J && S.J.hull; if (!H || H.length < 3) return null; let best = null, bd = 0; const xs = H.map(p => p[0]), ys = H.map(p => p[1]);
  for (let x = Math.min(...xs); x <= Math.max(...xs); x += .1) for (let y = Math.min(...ys); y <= Math.max(...ys); y += .1) { const G = [Math.round(x * 100) / 100, Math.round(y * 100) / 100]; if (shFitWhy(d, S, G)) continue; let m = 1e9; H.forEach((p, i) => { const q = H[(i + 1) % H.length], u = [q[0] - p[0], q[1] - p[1]], t = clamp(((G[0] - p[0]) * u[0] + (G[1] - p[1]) * u[1]) / (u[0] * u[0] + u[1] * u[1] || 1), 0, 1); m = Math.min(m, Math.hypot(G[0] - p[0] - t * u[0], G[1] - p[1] - t * u[1])); }); if (m > bd + 1e-6) { bd = m; best = G; } }
  return best; }
// a builder of a fire pit, for the eye only: they walk over to it and dig
function stepDigger(b, p, v, goTo, sp) {
  const k = (b.kilns || []).find(k => k.id === p.ord.k); if (!k) { v.opose = 'stand'; return; } const crew = kilnCrew(b, k), side = crew.indexOf(p) % 2 ? 1 : -1, back = crew.indexOf(p) > 1 ? .2 : 0, x = k.tile % R.S + .78, y = ((k.tile / R.S) | 0) + .3;
  if (!goTo(x + side * (.24 + back), y - side * (.24 + back), sp)) { v.opose = 'walk'; v.st = 'ord'; return; }
  v.st = 'work'; v.dir = side > 0 ? -1 : 1; v.opose = 'bend'; }
let kFlash = 0;
// a cut-through drawing of the structure, with the heat as colour and a thermometer marked with real thresholds
function drawKilnScene(cv, S, T, ph, mini) {
  const dpr = devicePixelRatio || 1, W = mini ? 56 : cv.clientWidth || 520, H = mini ? 40 : cv.clientHeight || 280;
  if (!mini) { cv.width = W * dpr; cv.height = H * dpr; }
  const g = cv.getContext('2d'); g.setTransform(mini ? 1 : dpr, 0, 0, mini ? 1 : dpr, 0, 0); g.clearRect(0, 0, W, H);
  const tw = mini ? 0 : 150, w = W - tw, gy = H * .66, cx = w * .5, u = Math.min(w, H * 1.6) / 100;
  // sky and ground
  g.fillStyle = '#17221d'; g.fillRect(0, 0, w, gy); g.fillStyle = '#4a3a2a'; g.fillRect(0, gy, w, H - gy); g.fillStyle = '#5a4632'; g.fillRect(0, gy, w, 3 * u);
  const pit = S.base === 'pit', fy = pit ? gy + 9 * u : gy; // fuel level
  if (pit) { g.fillStyle = '#2a2018'; g.beginPath(); g.moveTo(cx - 22 * u, gy); g.quadraticCurveTo(cx - 20 * u, gy + 14 * u, cx, gy + 14 * u); g.quadraticCurveTo(cx + 20 * u, gy + 14 * u, cx + 22 * u, gy); g.fill(); }
  // tunnels
  for (let i = 0; i < S.tunnels; i++) { const sd = i % 2 ? 1 : -1, yy = fy + 2 * u - Math.floor(i / 2) * 3 * u; g.strokeStyle = '#1a140e'; g.lineWidth = 3.2 * u; g.beginPath(); g.moveTo(cx + sd * 40 * u, gy + 1.5 * u); g.lineTo(cx + sd * 14 * u, yy); g.stroke(); if (!mini) arrow(g, cx + sd * 34 * u, gy + 2 * u + (yy - gy) * .2, cx + sd * 22 * u, yy - 1 * u, '#9fd0ff', u); }
  // fuel and flames, coloured by temperature
  const t = T == null ? 0 : T, hot = t >= 1200 ? '#fff6d0' : t >= 1000 ? '#ffe27a' : t >= 800 ? '#ffb43a' : t >= 600 ? '#f28c28' : '#c8401a';
  const fuelCol = S.fuel === 'charcoal' ? '#1d1d1f' : '#6b4a2e';
  for (let i = 0; i < 7; i++) { const x = cx + (i - 3) * 4.2 * u, y = fy - 2 * u - (i % 2) * 1.5 * u; if (S.fuel === 'charcoal') blob(g, x, y, 2.6 * u, 2 * u, fuelCol); else { g.save(); g.translate(x, y); g.rotate((i - 3) * .25); g.fillStyle = fuelCol; g.fillRect(-1.2 * u, -4 * u, 2.4 * u, 8 * u); g.restore(); } }
  if (T != null && !S.seal) { const f = mini ? 1 : 1 + .15 * Math.sin(performance.now() / 120), hgt = (8 + Math.min(1, t / 1300) * 14) * u * f;
    g.fillStyle = hot; g.globalAlpha = .9; g.beginPath(); g.moveTo(cx - 13 * u, fy - 2 * u); g.quadraticCurveTo(cx - 6 * u, fy - hgt, cx, fy - hgt * 1.1); g.quadraticCurveTo(cx + 6 * u, fy - hgt, cx + 13 * u, fy - 2 * u); g.fill(); g.globalAlpha = 1;
    const gr = g.createRadialGradient(cx, fy - 4 * u, 1, cx, fy - 4 * u, 26 * u); gr.addColorStop(0, hot + 'aa'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(cx - 30 * u, fy - 30 * u, 60 * u, 40 * u); }
  else if (T != null) for (let i = 0; i < 5; i++) blob(g, cx + (i - 2) * 5 * u, fy - 3 * u, 1.6 * u, 1.2 * u, '#c8401a');
  // ring, walls, roof
  if (S.base === 'ring') for (const sd of [-1, 1]) for (let i = 0; i < 2; i++) blob(g, cx + sd * (17 + i * 4) * u, gy - 2 * u, 3 * u, 2.5 * u, '#8f8c84');
  const wh = 18 * u, wx = 18 * u;
  if (S.wall !== 'none') for (const sd of [-1, 1]) { if (S.wall === 'stone') for (let r = 0; r < 4; r++) blob(g, cx + sd * wx, gy - 2.5 * u - r * 4.4 * u, 3.4 * u, 2.3 * u, r % 2 ? '#a9a59a' : '#8f8c84'); else { g.fillStyle = '#9a6a48'; g.fillRect(cx + sd * wx - 2.5 * u, gy - wh, 5 * u, wh); g.fillStyle = '#b8805a'; g.fillRect(cx + sd * wx - 2.5 * u, gy - wh, 1.4 * u, wh); } }
  if (S.top !== 'none') { g.strokeStyle = '#9a6a48'; g.lineWidth = 5 * u; g.beginPath(); g.arc(cx, gy - wh, wx, Math.PI, 0); g.stroke();
    if (S.top === 'chimney') { g.fillStyle = '#9a6a48'; g.fillRect(cx - 3.5 * u, gy - wh - wx - 10 * u, 7 * u, 12 * u); if (T != null && !mini) for (let i = 0; i < 3; i++) blob(g, cx + (i - 1) * 3 * u + Math.sin(performance.now() / 400 + i) * 2 * u, gy - wh - wx - 14 * u - i * 5 * u, 3 * u, 2.4 * u, 'rgba(200,200,200,.25)'); } }
  if (S.seal) { g.fillStyle = '#5a4632'; g.beginPath(); g.ellipse(cx, fy - 1 * u, 24 * u, 11 * u, 0, Math.PI, 0); g.fill(); for (let i = 0; i < 3; i++) blob(g, cx + (i - 1) * 9 * u, fy - 11 * u - i * 2 * u, 2 * u, 1.5 * u, 'rgba(200,200,200,.25)'); }
  // blowers, pipes, bellows
  const nb = Math.min(S.blowers, mini ? 2 : 4);
  for (let i = 0; i < nb; i++) { const sd = i % 2 ? 1 : -1, px = cx + sd * (36 + Math.floor(i / 2) * 9) * u, py = gy - 6 * u;
    g.fillStyle = '#c99a74'; blob(g, px, py - 7 * u, 2.4 * u, 2.6 * u, '#c99a74'); g.fillStyle = '#7a5532'; rr(g, px - 3 * u, py - 4.5 * u, 6 * u, 9 * u, 2 * u); g.fill();
    strokeL(g, [[px - sd * 2 * u, py - 6.5 * u], [cx + sd * (S.tubes ? 6 : 14) * u, fy - 4 * u]], S.tubes ? '#b8693f' : '#9fb070', 1.3 * u); }
  for (let i = 0; i < S.bellows; i++) { const sd = i ? 1 : -1, px = cx + sd * 30 * u, py = gy - 2 * u; blob(g, px, py, 5 * u, 3 * u, '#a77b52'); strokeL(g, [[px - sd * 4 * u, py], [cx + sd * 7 * u, fy - 3 * u]], '#b8693f', 1.6 * u); }
  if (mini) return;
  // thermometer with fixed physics marks
  const tx = w + 18, ty = 12, th = H - 30, Tm = 1600, yOf = v => ty + th - (v / Tm) * th;
  g.fillStyle = '#0f1512'; g.fillRect(w, 0, tw, H); g.fillStyle = '#2a2a2a'; rr(g, tx - 5, ty - 4, 10, th + 8, 5); g.fill();
  if (T != null) { const gr = g.createLinearGradient(0, ty + th, 0, ty); gr.addColorStop(0, '#c8401a'); gr.addColorStop(.5, '#ffb43a'); gr.addColorStop(1, '#fff6d0'); g.fillStyle = gr; rr(g, tx - 3, yOf(Math.min(Tm, T)), 6, ty + th - yOf(Math.min(Tm, T)), 3); g.fill(); }
  g.font = '11px system-ui, sans-serif'; g.textBaseline = 'middle';
  let lastY = 1e9; for (const [v, , s] of MATTER.slice().reverse()) { const y = yOf(v); g.fillStyle = T != null && T >= v ? '#9be08a' : '#8a9a90'; g.fillRect(tx + 6, y, 6, 1); if (Math.abs(y - lastY) < 12) continue; g.fillText(`${v} ${s}`, tx + 14, y); lastY = y; }
  if (T != null) { g.font = 'bold 22px system-ui, sans-serif'; g.fillStyle = hot; g.textBaseline = 'top'; g.fillText(`${Math.round(T / 10) * 10} °C`, 12, 10); if (ph && !mini) { g.font = '13px system-ui, sans-serif'; g.fillStyle = '#cfd8d2'; g.fillText(ph.reducing ? 'smoky, little free air' : 'bright, plenty of air', 12, 38); } }
}
function arrow(g, x0, y0, x1, y1, col, u) { strokeL(g, [[x0, y0], [x1, y1]], col, 1 * u); const a = Math.atan2(y1 - y0, x1 - x0); g.fillStyle = col; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 - Math.cos(a - .5) * 3 * u, y1 - Math.sin(a - .5) * 3 * u); g.lineTo(x1 - Math.cos(a + .5) * 3 * u, y1 - Math.sin(a + .5) * 3 * u); g.fill(); }
// keep the flames moving while the screen is open
(function kAnim() { if ($('kiln').classList.contains('on') && R && ui.kiln) { const b = R.band, K = ui.kiln, sel = (b.kilns || []).find(k => k.id === K.sel), S = sel ? sel.spec : K.spec, ph = kPhysics(b, S); drawKilnScene($('kSec'), S, sel && !sel.built ? null : sel && sel.last && performance.now() - kFlash < 4000 ? sel.last.T : ph.T, ph); } requestAnimationFrame(kAnim); })();
