// ------------------------------------------------------------- the shared works screen: plan, team, progress
let proj = null; // the plan being drawn: { cells, name, team, tool }
function openProj() { if (!R) return; const b = R.band; ui.wasSpeedP = ui.speed; setSpeed(0);
  const A = projActive(b); proj = A ? { cells: A.cells, name: A.name, team: A.team.slice(), tool: 'stone', active: A.id } : (proj && !proj.active ? proj : { cells: {}, name: '', team: [], tool: 'stone' });
  $('proj').classList.add('on'); renderProj(); projAnim(); }
function closeProj() { $('proj').classList.remove('on'); setSpeed(ui.wasSpeedP || 1); }
function projAnim() { if (!$('proj').classList.contains('on')) return; requestAnimationFrame(projAnim); drawProjHero($('pjHero'), performance.now() / 1000); }
function renderProj() {
  const b = R.band, A = projActive(b), spec = planSpec(b, proj), P = A || { team: proj.team }, missing = projMissing(b, P, spec);
  const free = Math.max(0, adults(b) - Object.values(b.jobs).reduce((a, v) => a + v, 0));
  // palette
  $('pjTools').innerHTML = Object.entries(PEL).map(([k, E]) => `<button class="jc ${proj.tool === k ? 'on' : ''}" data-tool="${k}" title="${esc(E.note)}" ${A ? 'disabled' : ''}><span>${esc(E.name)}<small>${esc(DISC[E.disc].who)} · ${E.crew > 1 ? E.crew + ' at once' : 'one person'}</small></span></button>`).join('') + `<button class="jc ${proj.tool === 'erase' ? 'on' : ''}" data-tool="erase" ${A ? 'disabled' : ''}><span>Clear a spot</span></button>`;
  $('pjTools').querySelectorAll('[data-tool]').forEach(x => x.onclick = () => { proj.tool = x.dataset.tool; renderProj(); });
  drawProjPlan($('pjGrid'), A);
  // what it takes
  const mats = Object.entries(spec.mat).map(([m, n]) => `${n} ${esc(itemName0(b, m).toLowerCase())}${(b.items[m] || 0) < n && !A ? ` <span style="color:var(--bad)">(you hold ${fmt(b.items[m] || 0)})</span>` : ''}`);
  if (spec.boulders) mats.unshift(`${spec.boulders} great stone${spec.boulders > 1 ? 's' : ''} dragged from rocks ${fmt(A ? A.rock : rockDist(R, b.camp), 0)} tiles away`);
  const team = teamOf(b, P), hands = Math.min(team.length, free + (A ? team.length : 0));
  const days = spec.labour * (spec.boulders ? 1.5 : 1) / Math.max(1, team.length) / ((b.needs || { m: 1 }).m || 1);
  let h = `<p class="note" style="color:var(--ink)">It will be: ${esc(spec.what.join(', '))}.${spec.cells.length ? ` Its pull on the band: ${Math.round(spec.power * 100)}%.` : ''}</p>`;
  h += `<p class="note">${spec.cells.length ? `Takes about ${fmt(spec.labour)} person-days of work${mats.length ? ', and ' + mats.join(', ') : ''}.` : 'Pick a kind of thing on the left and click the ground to place it.'}${spec.cap.dig ? ' Digging needs a digging tool (15+).' : ''}</p>`;
  h += `<div class="pjd">${spec.discs.map(d => { const ok = !missing.includes(d), who = team.find(p => enlLevel(p, d) > 0); return `<div class="${ok ? 'ok' : 'miss'}">${ok ? '✓' : '✗'} ${esc(DISC[d].who)}${who ? ': ' + esc(nameOf(R, who)) + (enlLevel(who, d) > 1 ? ` (${MASTERY[enlLevel(who, d)]})` : '') : ` <small>${b.people.some(p => enlLevel(p, d) > 0) ? 'add one to the team' : 'nobody in the band is one yet'}</small>`}</div>`; }).join('')}</div>`;
  if (spec.crew > 1) h += `<p class="note">Some parts need ${spec.crew} people working at once.</p>`;
  if (spec.cells.length && team.length) h += `<p class="note">With this team, ${esc(dur(days))}.${days > 360 ? ' This will outlive some of the builders: the young learn from the old as they work, so others can carry it on.' : ''}</p>`;
  if (A) { const done = spec.cells.filter(c => (A.prog[c.i] || 0) >= 1).length, frac = spec.cells.reduce((a, c) => a + Math.min(1, A.prog[c.i] || 0) * PEL[c.k].labour, 0) / Math.max(1, spec.labour);
    h += `<h3>Progress</h3><div class="cap"><span>${done} of ${spec.cells.length} done</span><div class="bar"><i style="width:${frac * 100}%;background:var(--good)"></i></div><output>${Math.round(frac * 100)}%</output></div>`;
    h += A.stall ? `<p class="flaw">Stalled: ${esc(A.stall)}.</p>` : `<p class="note">${R.day - A.day < 1 ? "Work has just begun." : `${hands} at work, begun ${esc(dur(R.day - A.day))} ago.`}</p>`;
    h += (A.log || []).slice(0, 4).map(l => `<p class="note">${esc(l.t)}</p>`).join('');
  }
  const doneList = (b.projects || []).filter(p => p.done);
  if (doneList.length) h += `<h3>Finished works</h3>` + doneList.map(p => `<p class="note"><b>${esc(p.name)}</b>: ${esc((p.what || []).join(', '))}.</p>`).join('');
  $('pjNeeds').innerHTML = h;
  // team
  const ad = b.people.filter(p => p.age >= 12).sort((x, y) => Object.keys(y.enl || {}).length - Object.keys(x.enl || {}).length || y.age - x.age);
  $('pjTeam').innerHTML = `<p class="note">${free} adult${free === 1 ? ' is' : 's are'} free of daily jobs. Team members leave their daily work to others${team.length > free && !A ? '; lower some jobs in the Population tab' : ''}.</p>` + ad.map(p => { const on = proj.team.includes(p.id), ds = Object.keys(p.enl || {});
    return `<button class="pjp ${on ? 'on' : ''}" data-pid="${p.id}"><b>${esc(nameOf(R, p))}</b> <small>${p.age} years${ds.length ? ' · ' + ds.map(d => `${MASTERY[enlLevel(p, d)]} ${DISC[d].who}`).join(', ') : ''}</small></button>`; }).join('');
  $('pjTeam').querySelectorAll('[data-pid]').forEach(x => x.onclick = () => { const id = +x.dataset.pid; proj.team = proj.team.includes(id) ? proj.team.filter(q => q !== id) : [...proj.team, id]; if (A) A.team = proj.team.slice(); renderProj(); });
  $('pjName').value = proj.name; $('pjName').disabled = !!A; $('pjName').oninput = e => proj.name = e.target.value;
  $('pjGo').textContent = A ? 'Give it up' : 'Begin the work'; $('pjGo').className = A ? '' : 'primary';
  $('pjGo').onclick = () => { if (A) { projGiveUp(R, b, A); proj = { cells: {}, name: '', team: [], tool: 'stone' }; toast('The band gave up the work. What already stands, stays.'); renderProj(); return; }
    const r = projStart(R, b, proj, (proj.name || '').trim() || 'The great work', proj.team); toast(r.text || `Work on "${r.P.name}" begins.`); if (r.ok) proj.active = r.P.id; renderProj(); };
}
function drawProjPlan(cv, A) {
  const g = cv.getContext('2d'), W = cv.width, H = cv.height, n = PGRID, c = W / n;
  g.fillStyle = '#5b6b3a'; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(255,255,255,.04)'; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if ((i + j) % 2) g.fillRect(i * c, j * c, c, c);
  g.strokeStyle = 'rgba(255,240,200,.18)'; g.setLineDash([4, 5]); g.beginPath(); g.arc(W / 2, H / 2, c * 3, 0, 7); g.stroke(); g.setLineDash([]);
  g.fillStyle = 'rgba(255,220,140,.8)'; g.font = '12px Rubik, sans-serif'; g.fillText('sunrise ➜', W - 74, H / 2 - c * .7);
  for (const [i, k] of Object.entries(proj.cells)) { const x = (+i % n) * c + c / 2, y = Math.floor(+i / n) * c + c / 2, pr = A ? Math.min(1, A.prog[i] || 0) : 1; g.globalAlpha = A ? .35 + .65 * pr : 1; drawPelTop(g, k, x, y, c); g.globalAlpha = 1;
    if (A && pr < 1 && pr > 0) { g.strokeStyle = '#f0a040'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, c * .42, -Math.PI / 2, -Math.PI / 2 + pr * 6.283); g.stroke(); } }
  cv.onclick = e => { if (A) return; const r = cv.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * n), y = Math.floor((e.clientY - r.top) / r.height * n), i = y * n + x;
    if (proj.tool === 'erase' || proj.cells[i] === proj.tool) delete proj.cells[i]; else proj.cells[i] = proj.tool; renderProj(); };
}
function drawPelTop(g, k, x, y, c) {
  if (k === 'stone' || k === 'marker') { g.fillStyle = k === 'marker' ? '#b8b0a0' : '#8f8a80'; g.beginPath(); g.ellipse(x, y, c * .26, c * .18, .3, 0, 7); g.fill(); g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(x + 3, y + 4, c * .24, c * .1, .3, 0, 7); g.fill(); if (k === 'marker') { g.fillStyle = '#f0c060'; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); } }
  else if (k === 'post') { g.fillStyle = '#7a5434'; g.beginPath(); g.arc(x, y, c * .13, 0, 7); g.fill(); }
  else if (k === 'ditch') { g.fillStyle = '#3e3424'; g.fillRect(x - c / 2, y - c * .2, c, c * .4); g.fillStyle = '#7a6a48'; g.fillRect(x - c / 2, y + c * .2, c, c * .12); }
  else if (k === 'altar') { for (let a = 0; a < 6.28; a += .8) { g.fillStyle = '#9d988c'; g.beginPath(); g.arc(x + Math.cos(a) * c * .25, y + Math.sin(a) * c * .25, c * .08, 0, 7); g.fill(); } g.fillStyle = '#e0702a'; g.beginPath(); g.arc(x, y, c * .1, 0, 7); g.fill(); }
}
// a side view of the plan at dawn, the way the band will see it
function drawProjHero(cv, t) {
  if (!cv || !proj) return; const g = cv.getContext('2d'), W = cv.width, H = cv.height, A = projActive(R.band);
  const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#2a3a5e'); sky.addColorStop(.6, '#d98a5a'); sky.addColorStop(1, '#f0c080'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,230,160,.9)'; g.beginPath(); g.arc(W * .88, H * .72, 22, 0, 7); g.fill();
  g.fillStyle = '#3e4a2a'; g.beginPath(); g.moveTo(0, H * .7); for (let x = 0; x <= W; x += 20) g.lineTo(x, H * .68 - Math.sin(x / 80) * 8); g.lineTo(W, H); g.lineTo(0, H); g.fill();
  const items = Object.entries(proj.cells).map(([i, k]) => ({ k, x: +i % PGRID, y: Math.floor(+i / PGRID), pr: A ? Math.min(1, A.prog[i] || 0) : 1 })).sort((a, c) => a.y - c.y);
  for (const it of items) { const sx = W * .15 + (it.x + .5) / PGRID * W * .7, base = H * .72 + (it.y / PGRID) * H * .25, sc = .7 + it.y / PGRID * .5; g.globalAlpha = A ? .25 + .75 * it.pr : 1;
    if (it.k === 'stone' || it.k === 'marker') { const h = (it.k === 'marker' ? 46 : 38) * sc, w = 16 * sc; g.fillStyle = '#5e5a52'; g.beginPath(); g.moveTo(sx - w / 2, base); g.lineTo(sx - w * .4, base - h); g.quadraticCurveTo(sx, base - h - 5 * sc, sx + w * .4, base - h); g.lineTo(sx + w / 2, base); g.fill(); g.fillStyle = 'rgba(255,200,140,.35)'; g.fillRect(sx + w * .15, base - h, w * .25, h); }
    else if (it.k === 'post') { g.fillStyle = '#4a3220'; g.fillRect(sx - 3 * sc, base - 34 * sc, 6 * sc, 34 * sc); }
    else if (it.k === 'ditch') { g.fillStyle = '#5a4a30'; g.beginPath(); g.ellipse(sx, base, 18 * sc, 4 * sc, 0, Math.PI, 0); g.fill(); }
    else if (it.k === 'altar') { g.fillStyle = '#7a756a'; g.beginPath(); g.ellipse(sx, base, 12 * sc, 4 * sc, 0, 0, 7); g.fill(); for (let i = 0; i < 4; i++) { g.fillStyle = `rgba(255,${140 + i * 20},40,${.7 - i * .15})`; g.beginPath(); g.ellipse(sx, base - 6 * sc - i * 4 * sc + Math.sin(t * 8 + i) * 2, 5 * sc - i, 7 * sc, 0, 0, 7); g.fill(); } }
    g.globalAlpha = 1; }
  if (!items.length) { g.fillStyle = 'rgba(30,20,10,.7)'; g.font = '15px Rubik, sans-serif'; g.fillText('An empty field at dawn. What will your people raise here?', 24, 34); }
}
// on the map: the finished or growing work beside camp
function drawProjMap(g, P, cx, cy, z) {
  for (const [i, k] of Object.entries(P.cells)) { const pr = P.done ? 1 : Math.min(1, P.prog[i] || 0); if (pr <= 0) continue;
    const gx = (+i % PGRID + .5) / PGRID, gy = (Math.floor(+i / PGRID) + .5) / PGRID, [px, py] = tp(cx, cy, z, gx, gy), s = z * .05;
    g.globalAlpha = .4 + .6 * pr;
    if (k === 'stone' || k === 'marker') { g.fillStyle = '#7d786c'; g.fillRect(px - s * .7, py - s * 3.2 * pr, s * 1.4, s * 3.2 * pr); g.fillStyle = '#a19b8e'; g.fillRect(px - s * .7, py - s * 3.2 * pr, s * .5, s * 3.2 * pr); }
    else if (k === 'post') { g.fillStyle = '#5a3c24'; g.fillRect(px - s * .3, py - s * 2.6 * pr, s * .6, s * 2.6 * pr); }
    else if (k === 'ditch') { g.fillStyle = '#4a3c28'; g.beginPath(); g.ellipse(px, py, s * 1.5, s * .7, 0, 0, 7); g.fill(); }
    else if (k === 'altar') { g.fillStyle = '#e0702a'; g.beginPath(); g.arc(px, py - s, s * .8, 0, 7); g.fill(); }
    g.globalAlpha = 1; }
}
