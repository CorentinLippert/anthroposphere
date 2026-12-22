// The shelter bench: lay out poles, bent saplings, ridges and lashing on the ground (top view), cover the faces they
// make, and watch it stand, or fall, in the side view. No words needed: icons, numbers and a rain test.
const SHV = { m: 6.4, px: 0 }; // the top view shows 6.4 m of ground
const SH_COL = { hide: ['#9a6a42', '#c4935e'], bark: ['#5e4330', '#7d5c40'], grass: ['#b8a95a', '#d9cb7a'], reed: ['#9da95a', '#c3cd7a'], stick: ['#4f7d3a', '#6f9e4c'] };
const SH_TOOLS = ['pole', 'log', 'hoop', 'ridge', 'tie', 'cover', 'fit', 'erase'];
function openShelter(id) {
  if (!R || !R.band) return; const b = R.band; b.caps = b.caps || bestCaps(b); ui.sh = ui.sh || { mode: 'pole', mat: 'grass', fit: 'hearth', rot: .6, rain: 0 };
  const ds = shDesigns(b); let d = ds.find(x => x.id === (id || ui.sh.id)); if (!d) d = ds.filter(x => shState(x) !== 'aside').slice(-1)[0] || shNew(b, shMaker(b), R.day); ui.sh.id = d.id;
  ui.wasSpeedS = ui.speed; setSpeed(0); $('sh').classList.add('on'); if (matchMedia('(max-width:900px)').matches) document.querySelector('#sh .shviews').before($('shShelf')); renderShelter(); // on a phone the materials sit right above the drawing
}
function closeShelter() { $('sh').classList.remove('on'); setSpeed(ui.wasSpeedS || 1); refreshPanels(true); }
function shMaker(b) { const ad = b.people.filter(p => p.age >= 12); ad.sort((p, q) => ((q.xp || {}).build || 0) - ((p.xp || {}).build || 0)); return ad[0] ? nameOf(R, ad[0]) : null; }
const shCur = () => shDesigns(R.band).find(x => x.id === ui.sh.id);
function shCv(el, w, h) { const dpr = devicePixelRatio || 1; if (el.width !== Math.round(w * dpr)) { el.width = Math.round(w * dpr); el.height = Math.round(h * dpr); } el.style.width = w + 'px'; el.style.height = h + 'px'; const g = el.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); return g; }
// ------------------------------------------------------------------ icons for the tools and the judge
function shIcon(g, k, x, y, s) { g.save(); g.translate(x, y); g.scale(s, s); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#efe6d0'; g.fillStyle = '#efe6d0'; g.lineWidth = 2;
  const L = (a, b, c, d, w, col) => { g.lineWidth = w || 2; if (col) g.strokeStyle = col; g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); };
  if (k === 'pole') { L(-8, 10, 6, -10, 2.4, '#c9a56e'); g.fillStyle = '#5a4632'; g.beginPath(); g.arc(-8, 10, 2.4, 0, 7); g.fill(); }
  else if (k === 'log') { L(-9, 8, 9, -8, 5, '#7a5532'); g.fillStyle = '#c9a56e'; g.beginPath(); g.arc(9, -8, 2.6, 0, 7); g.fill(); }
  else if (k === 'hoop') { g.strokeStyle = '#a8c070'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-10, 10); g.quadraticCurveTo(0, -16, 10, 10); g.stroke(); }
  else if (k === 'ridge') { L(-8, 2, -3, -8, 2, '#c9a56e'); L(-8, 2, 1, 2, 2); L(4, 2, 9, -8, 2); L(4, 2, 13, 2, 2); L(-3, -8, 9, -8, 3.6, '#7a5532'); }
  else if (k === 'tie') { L(-8, 10, 0, -6, 2, '#c9a56e'); L(8, 10, 0, -6, 2); L(0, 10, 0, -9, 2); g.strokeStyle = '#e6c27a'; g.lineWidth = 2.2; g.beginPath(); g.ellipse(0, -4, 4, 2.2, 0, 0, 7); g.stroke(); }
  else if (k === 'cover') { g.fillStyle = '#c4935e'; g.beginPath(); g.moveTo(-10, 10); g.lineTo(0, -10); g.lineTo(10, 10); g.closePath(); g.fill(); g.strokeStyle = '#7a5532'; g.stroke(); }
  else if (k === 'fit' || k === 'f_hearth') { g.fillStyle = '#9a9488'; for (let a = 0; a < 6; a++) { g.beginPath(); g.arc(Math.cos(a * 1.05) * 7, Math.sin(a * 1.05) * 7, 2.6, 0, 7); g.fill(); } g.fillStyle = '#f28c28'; g.beginPath(); g.moveTo(-3, 4); g.quadraticCurveTo(0, -8, 3, 4); g.fill(); }
  else if (k === 'f_smoke') { L(-9, 10, -9, -8, 2.4, '#c9a56e'); L(9, 10, 9, -8, 2.4); L(-10, -6, 10, -6, 2); L(-10, 0, 10, 0, 2); g.fillStyle = '#b5523a'; for (const x of [-5, 0, 5]) g.fillRect(x - 1.5, -5, 3, 5); g.fillStyle = 'rgba(220,220,220,.6)'; g.beginPath(); g.arc(-2, -12, 3, 0, 7); g.arc(3, -14, 2.4, 0, 7); g.fill(); }
  else if (k === 'f_weapons') { L(-10, -4, 10, -4, 2.6, '#7a5532'); for (const x of [-7, -2, 3, 8]) { L(x, 10, x + 2, -11, 1.8, '#c9a56e'); g.fillStyle = '#8a8a8a'; g.beginPath(); g.moveTo(x + 2, -14); g.lineTo(x + 4, -10); g.lineTo(x, -10); g.fill(); } }
  else if (k === 'f_knap') { g.fillStyle = '#8f8a80'; g.beginPath(); g.ellipse(0, 4, 11, 5, 0, 0, 7); g.fill(); g.fillStyle = '#3c3a38'; g.beginPath(); g.moveTo(-3, 2); g.lineTo(2, -6); g.lineTo(6, 2); g.fill(); g.fillStyle = '#d8d0c0'; g.fillRect(-8, 0, 2, 1.5); g.fillRect(7, 3, 2, 1.5); }
  else if (k === 'f_shelf') { L(-10, 10, -10, -9, 2, '#c9a56e'); L(10, 10, 10, -9, 2); L(-10, -3, 10, -3, 2.4, '#7a5532'); L(-10, 5, 10, 5, 2.4); g.fillStyle = '#b07850'; g.beginPath(); g.arc(-4, -6, 3, Math.PI, 0); g.fill(); g.beginPath(); g.arc(4, 2, 3, Math.PI, 0); g.fill(); }
  else if (k === 'f_frame') { g.strokeStyle = '#c9a56e'; g.lineWidth = 2.4; g.strokeRect(-10, -10, 20, 20); g.fillStyle = '#c4935e'; g.beginPath(); g.moveTo(-6, -6); g.lineTo(6, -7); g.lineTo(7, 6); g.lineTo(-7, 7); g.fill(); g.strokeStyle = '#e6c27a'; g.lineWidth = 1; L(-10, -10, -6, -6); L(10, -10, 6, -7); L(10, 10, 7, 6); L(-10, 10, -7, 7); }
  else if (k === 'f_drum') { g.fillStyle = '#7a5532'; g.fillRect(-11, -5, 22, 10); g.fillStyle = '#c9a56e'; g.beginPath(); g.ellipse(-11, 0, 2.6, 5, 0, 0, 7); g.fill(); g.fillStyle = '#2a1c12'; g.fillRect(-6, -5, 12, 2); L(-4, -12, 0, -6, 2, '#efe6d0'); L(6, -12, 3, -6, 2); }
  else if (k === 'f_post') { g.fillStyle = '#7a5532'; g.fillRect(-4, -12, 8, 23); g.fillStyle = '#e6c27a'; g.beginPath(); g.arc(-1.5, -7, 1.3, 0, 7); g.arc(1.5, -7, 1.3, 0, 7); g.fill(); L(-2, -3, 2, -3, 1.4, '#e6c27a'); g.fillStyle = '#b5523a'; g.fillRect(-4, 2, 8, 2); }
  else if (k === 'f_baskets') { g.fillStyle = '#c9a56e'; for (const [x, w] of [[-5, 8], [5, 7]]) { g.beginPath(); g.moveTo(x - w / 2 - 1, -2); g.lineTo(x + w / 2 + 1, -2); g.lineTo(x + w / 2 - 1, 9); g.lineTo(x - w / 2 + 1, 9); g.closePath(); g.fill(); } g.strokeStyle = '#7a5532'; g.lineWidth = 1; for (const y of [1, 4, 7]) L(-10, y, 10, y); g.fillStyle = '#6f9e4c'; g.beginPath(); g.arc(-5, -3, 3, Math.PI, 0); g.fill(); g.fillStyle = '#b5523a'; g.beginPath(); g.arc(5, -3, 2.6, Math.PI, 0); g.fill(); }
  else if (k === 'erase') { g.strokeStyle = '#e07a5a'; g.lineWidth = 2.6; L(-7, -7, 7, 7); L(7, -7, -7, 7); }
  else if (k === 'undo') { g.beginPath(); g.arc(1, 2, 7, -2.6, 1.6); g.stroke(); g.beginPath(); g.moveTo(-8, -7); g.lineTo(-6, 0); g.lineTo(0, -3); g.fill(); }
  else if (k === 'rain') { g.fillStyle = '#7fb8e0'; for (const [a, b2] of [[-6, -4], [3, -8], [7, 3], [-2, 6]]) { g.beginPath(); g.moveTo(a, b2 - 5); g.quadraticCurveTo(a + 3, b2 + 1, a, b2 + 2); g.quadraticCurveTo(a - 3, b2 + 1, a, b2 - 5); g.fill(); } }
  else if (k === 'stand') { L(-9, 10, 0, -9, 2, '#c9a56e'); L(9, 10, 0, -9, 2); L(0, 10, 0, -9, 2); }
  else if (k === 'fall') { L(-10, 9, 9, 6, 2, '#e07a5a'); L(-6, 10, 10, 1, 2); }
  else if (k === 'sleep') { g.fillStyle = '#d9b48a'; g.beginPath(); g.arc(-8, 3, 3.2, 0, 7); g.fill(); g.fillStyle = '#9a7a55'; g.beginPath(); g.ellipse(2, 5, 9, 3.6, 0, 0, 7); g.fill(); }
  else if (k === 'warm') { g.fillStyle = '#f28c28'; g.beginPath(); g.moveTo(-6, 9); g.quadraticCurveTo(-8, -2, 0, -11); g.quadraticCurveTo(8, -2, 6, 9); g.closePath(); g.fill(); g.fillStyle = '#ffd36b'; g.beginPath(); g.moveTo(-3, 9); g.quadraticCurveTo(-3, 1, 0, -4); g.quadraticCurveTo(3, 1, 3, 9); g.fill(); }
  else if (k === 'wind') { g.strokeStyle = '#bfe0f0'; for (const yy of [-6, 0, 6]) { g.beginPath(); g.moveTo(-11, yy); g.quadraticCurveTo(0, yy - 3, 8, yy); g.stroke(); } g.fillStyle = '#bfe0f0'; g.beginPath(); g.moveTo(11, 0); g.lineTo(5, -4); g.lineTo(5, 4); g.fill(); }
  else if (k === 'build') { g.fillStyle = '#9a9488'; g.fillRect(-2, -10, 12, 7); L(4, -4, -8, 10, 3, '#c9a56e'); }
  else if (k === 'slope') { g.fillStyle = '#a98a5a'; g.beginPath(); g.moveTo(-11, 9); g.lineTo(11, -5); g.lineTo(11, 9); g.closePath(); g.fill(); }
  else if (k === 'sun') { g.fillStyle = '#f2c84a'; g.strokeStyle = '#f2c84a'; g.beginPath(); g.arc(0, 0, 5, 0, 7); g.fill(); for (let a = 0; a < 8; a++) L(Math.cos(a * .785) * 7.5, Math.sin(a * .785) * 7.5, Math.cos(a * .785) * 11, Math.sin(a * .785) * 11, 2); }
  else if (k === 'turn') { g.beginPath(); g.arc(0, 1, 7.5, -2.2, 2.6); g.stroke(); g.beginPath(); g.moveTo(-9, -8); g.lineTo(-1, -8); g.lineTo(-6, -1); g.fill(); }
  else if (k === 'new') { L(0, -9, 0, 9, 3); L(-9, 0, 9, 0, 3); }
  g.restore(); }
function shIconCv(k, s) { const cv = document.createElement('canvas'), dpr = devicePixelRatio || 1; cv.width = cv.height = s * dpr; cv.style.width = cv.style.height = s + 'px'; const g = cv.getContext('2d'); g.scale(dpr, dpr); shIcon(g, k, s / 2, s / 2, s / 28); return cv; }
// ------------------------------------------------------------------ the whole screen
function renderShelter() {
  const b = R.band, d = shCur(), S = ui.sh; if (!d) return; const J = shJudge(d, b.caps); S.J = J;
  // designs
  const list = $('shList'); list.innerHTML = '';
  for (const x of shDesigns(b).filter(x => shState(x) !== 'aside' || x.id === d.id)) { const bt = document.createElement('button'); bt.className = 'tqm' + (x.id === d.id ? ' on' : ''); const cv = document.createElement('canvas'); shThumb(cv, x, 44); bt.appendChild(cv);
    const st = shState(x); if (x.ext) bt.insertAdjacentHTML('beforeend', '<i>+</i>'); else if (st === 'yes') bt.insertAdjacentHTML('beforeend', '<i>●</i>'); bt.title = (x.name || 'A shelter') + (x.who ? ', by ' + x.who : '') + (st === 'yes' ? ' (accepted)' : '');
    bt.onclick = () => { S.id = x.id; S.sel = null; renderShelter(); }; list.appendChild(bt); }
  const nb = document.createElement('button'); nb.className = 'tqm add'; nb.appendChild(shIconCv('new', 28)); nb.title = 'A new shelter'; nb.onclick = () => { S.id = shNew(b, shMaker(b), R.day).id; renderShelter(); }; list.appendChild(nb);
  // tools
  const tl = $('shTools'); tl.innerHTML = '';
  for (const m of SH_TOOLS) { const x = document.createElement('button'); x.className = S.mode === m ? 'on' : ''; x.appendChild(shIconCv(m, 30));
    x.title = { pole: 'a pole: press where its foot goes, drag to where it leans', log: 'a log: longer and heavier', hoop: 'a bent sapling: drag from one end to the other', ridge: 'a ridge pole: drag from top to top, or down to the ground', tie: 'lash where tops meet', cover: 'cover a face (pick the material below); again adds a layer', fit: 'put something inside (pick it below): what is inside decides what the place is for', erase: 'take a part or a layer away' }[m];
    if ((m === 'log' && !(b.caps.chop >= 30) && !(b.items.log >= 1) && !(b.mats.log >= 1))) { x.disabled = true; x.title += ' (needs logs, or something that chops)'; }
    const noTie = m === 'tie' && !supTieKnown(b); if (noTie) { x.classList.add('unk'); x.title += ' (needs cord, sinew or bark strips)'; }
    x.onclick = () => { if (noTie) return toast('They know nothing yet that ties: cord, sinew or bark. Five poles that lean together stand without it.'); S.mode = m; renderShelter(); }; tl.appendChild(x); }
  const un = document.createElement('button'); un.appendChild(shIconCv('undo', 30)); un.title = 'undo'; un.disabled = !(d.hist && d.hist.length); un.onclick = () => { const h = d.hist.pop(); if (h) { const o = JSON.parse(h); d.parts = o.parts; d.cov = o.cov; d.nid = o.nid; d.fits = o.fits || []; } renderShelter(); }; tl.appendChild(un);
  // covers on the shelf
  const sh = $('shShelf'); sh.innerHTML = '';
  if (S.mode === 'fit') for (const f in FITS) { const T = FITS[f], bt = document.createElement('button'); bt.className = 'tqi' + (S.fit === f ? ' on' : ''); bt.appendChild(shIconCv('f_' + f, 40));
    bt.title = `${T.name}: ${T.fx}. Takes ${Object.entries(T.need).map(([k, n]) => n + ' ' + itemName(k).toLowerCase()).join(', ')}`; bt.onclick = () => { S.fit = f; renderShelter(); }; sh.appendChild(bt); }
  if (S.mode !== 'fit') { for (const m of Object.keys(SH_COVER)) { const known = matFound(b, m), bt = document.createElement('button'), n = b.items[m] || 0; bt.className = 'tqi shm' + (S.mat === m && S.mode === 'cover' ? ' on' : ''); bt.appendChild(iconCanvas(m, 40, !known)); if (n >= 1) bt.insertAdjacentHTML('beforeend', `<b>${fmt(n)}</b>`); // seen once is enough to plan with; the pile only matters on the building site
      const nm = m === 'stick' ? 'Leafy boughs' : itemName(m); bt.insertAdjacentHTML('beforeend', `<small>${nm}</small>`); bt.classList.toggle('unk', !known); bt.title = known ? `${nm}: ${SH_COVER[m].need} layer${SH_COVER[m].need > 1 ? 's' : ''} keep rain out` : 'nobody has seen this yet'; bt.onclick = () => { if (!known) return toast(m === 'hide' ? 'Nobody has held a hide yet. Send someone hunting first.' : 'Nobody has brought this back yet. The foragers find new things on their way.'); S.mat = m; S.mode = 'cover'; renderShelter(); }; sh.appendChild(bt); }
    if (S.mode === 'cover' && J.F.faces.length) { const bt = document.createElement('button'); bt.className = 'shall'; bt.textContent = 'Cover every side'; bt.title = 'one more layer on every side'; bt.onclick = () => { shPush(d); for (const f of J.F.faces) { const L = d.cov[f.key] || (d.cov[f.key] = []); if (L.length < 4) L.push(S.mat); } clackSound && clackSound(); renderShelter(); }; sh.prepend(bt); } }
  const tip = $('shTip'), nt = shNextTip(b, d, J, S); tip.textContent = nt;
  // what it takes
  const base = d.ext && sbById(b, d.ext), add = base && sbSteps(base, d, b.caps, null), { need, work } = add ? { need: sbNeed(add), work: add.reduce((a, t) => a + t.w, 0) } : shCost(d, b.caps), miss = add ? sbLack(b, add) : shMissing(b, d), nd = $('shNeed'); nd.innerHTML = '';
  for (const k in need) { const it = k === 'tie' ? (shTieItem(b) || 'sinew') : k, n = k === 'tie' && !add ? Math.ceil(need.tie / 3) : need[k], el = document.createElement('span'); el.className = 'shn' + (miss[k] ? ' miss' : ''); el.appendChild(iconCanvas(it, 26)); el.insertAdjacentHTML('beforeend', `<b>${n}</b>`); el.title = `${itemName(it)}: ${n} needed, ${fmt(b.items[it] || 0)} held`; nd.appendChild(el); }
  if (work > 0) nd.insertAdjacentHTML('beforeend', `<span class="shn" title="person-days of work">✋<b>${fmt(work)}</b></span>`);
  const how = $('shHow'), wants = Object.assign({}, need); if (wants.tie && !add) wants.tie = Math.ceil(wants.tie / 3); how.innerHTML = supHtml(b, supLines(R, b, wants)); { const g = how.querySelector('.supb'); if (g) g.onclick = () => { closeShelter(); openTech(null, workPlace(R, b)); }; }
  // who, council, build
  const who = $('shWho'), st = shState(d); who.innerHTML = '';
  const nm = document.createElement('span'); nm.className = 'note'; nm.textContent = d.who ? `${d.who}` : ''; who.appendChild(nm);
  const shop = shopName(d.fits); if (shop) { const sp = document.createElement('span'); sp.className = 'note shop'; sp.style.cssText = 'color:#f2c46b;font-weight:600'; sp.textContent = '⌂ ' + shop; sp.title = 'What is inside makes it this kind of place: ' + (d.fits || []).map(x => FITS[x.f].name.toLowerCase()).join(', '); who.appendChild(sp); }
  const name = document.createElement('input'); name.placeholder = 'name it'; name.value = d.name || ''; name.onchange = () => { d.name = name.value.trim().slice(0, 30); renderShelter(); }; who.appendChild(name);
  const cb = document.createElement('button'); cb.className = 'tqcouncil ' + st; const cc = document.createElement('canvas'); cc.width = cc.height = 44; cc.style.width = cc.style.height = '22px'; if (typeof tqCouncilIcon === 'function') tqCouncilIcon(cc.getContext('2d'), 22, 22, 1.3, st === 'yes' ? 'yes' : st === 'new' ? 'new' : 'none'); cb.appendChild(cc);
  cb.title = st === 'yes' ? 'The council accepted it' : st === 'new' && d.ready ? 'Laid by the fire: it will be talked over at the next council' : st === 'better' ? 'The council asked for a better one: change it, then bring it again' : 'Bring it to the council';
  cb.disabled = !d.parts.length || (st === 'yes') || (d.ready && st === 'new'); cb.onclick = () => { d.ready = true; d.who = d.who || shMaker(b); toast(`${d.who} will bring it to the council tonight.`); renderShelter(); }; if (!d.ext) who.appendChild(cb);
  const bb = document.createElement('button'); bb.className = 'primary'; bb.appendChild(shIconCv('build', 24)); 
  bb.title = st !== 'yes' ? 'The council has to accept it first' : d.ext ? 'Add this to the shelter that stands' : 'Choose where it goes'; bb.disabled = st !== 'yes' || (!!d.ext && !J.stands);
  bb.onclick = () => { if (!d.ext) { closeShelter(); startPlacing(d); return; } const m = shStartBuild(R, b, d); if (m) return toast(m); closeShelter(); toast('They start building.'); const s = sbById(b, d.ext); if (s) openShelterCard(s); };
  who.appendChild(bb);
  drawShTop(); drawShSide(); drawShJudge(J);
}
// one line that says what to do next, for whoever has never built one (and for phones, where nothing shows a hover text)
function shNextTip(b, d, J, S) { const poles = d.parts.filter(p => p.k !== 'tie').length, cov = Object.values(d.cov || {}).some(L => L.length), st = shState(d);
  if (S.mode === 'erase') return 'Tap a part or a layer to take it away.'; if (S.mode === 'fit') return 'Pick a thing below, then tap inside the frame.';
  if (!poles) return 'Press where the foot of a pole goes and drag towards the middle. Three poles that meet there make a frame.';
  if (!J.stands && J.F.cl.some(c => c.m.length >= 3 && J.F.stand.get(c.m[0]))) return 'The part drawn in red rests on nothing: take it away with the cross, or lean it against the frame.';
  if (!J.stands) return S.mode === 'tie' && supTieKnown(b) ? 'Tap the point where the tops meet to lash them.' : J.F.cl.some(c => c.m.length >= 3 && !c.tied) ? !supTieKnown(b) ? 'The frame still falls over. With nothing to tie it, it takes five poles leaning together.' : 'The frame still falls over: take the lashing and tap where the tops meet.' : 'The frame still falls over. Lean at least three poles against the same point, from different sides.';
  if (S.mode === 'cover' && (!cov || J.rain < .6)) return J.F.faces.length ? 'Tap a side to cover it, in either picture. Tap again for another layer.' : 'There is no side to cover yet: it takes at least two poles next to each other.';
  if (!cov) return 'It stands. Now pick a cover, dry grass or hide for instance, and tap the sides.';
  if (J.rain < .6 && st !== 'yes') return 'The rain still comes in: add layers or cover more sides.';
  if (st === 'yes') return d.ext ? 'Press the hammer to add this on.' : 'The council agreed. Press the hammer to choose where it goes.';
  if (st === 'better') return 'The council wants a better one: change something, then bring it again.';
  return d.ready ? 'It will be talked over at the next council, by the fire.' : 'Bring it to the council: press the button with the people round the fire.'; }
// a cover goes on the side under the finger, or the nearest one when it lands just beside
function shCoverFace(f) { const d = shCur(), S = ui.sh, b = R.band; if (!f) return toast(shCurFaces().length ? 'Tap one of the sides.' : S.J.stands ? 'Cover goes on a side between two poles, rafters or hoops.' : 'The frame has to stand before it can be covered. Lash the tops where they meet.');
  if (!matFound(b, S.mat)) return toast('nobody has seen this yet'); const L = d.cov[f.key] || []; if (L.length >= 4) return toast('Four layers are enough.'); shPush(d); (d.cov[f.key] = L).push(S.mat); if (!d.who) d.who = shMaker(b); clackSound && clackSound(); renderShelter(); }
const shCurFaces = () => ui.sh.J.F.faces;
function shNearFace(x, y) { const J = ui.sh.J, f = shFaceAt(J, x, y); if (f) return f; let best = null, bd = .5; for (const f of J.F.faces) for (let i = 0; i < f.pts.length; i++) { const a = f.pts[i], c = f.pts[(i + 1) % f.pts.length], dd = shSegDist([x, y, 0], [a[0], a[1], 0], [c[0], c[1], 0])[0]; if (dd < bd) { bd = dd; best = f; } } return best; }
function shSideFace(cx, cy) { const el = $('shSideV'), r = el.getBoundingClientRect(), P = shProj(r.width, r.height, ui.sh.rot); let best = null, bz = -1e9; for (const f of shCurFaces()) { const q = f.pts.map(P), z = q.reduce((a, c) => a + c[2], 0) / q.length; if (z > bz && shInPoly([cx - r.left, cy - r.top], q)) { bz = z; best = f; } } return best; }
// ------------------------------------------------------------------ top view
function shTopXY(cvW) { const s = cvW / SHV.m; return [s, x => cvW / 2 + x * s, y => cvW / 2 + y * s]; }
function drawShTop() {
  const b = R.band, d = shCur(), S = ui.sh, J = S.J, el = $('shTopV'), W = shViewW(el, 420, 380), g = shCv(el, W, W), [s, X, Y] = shTopXY(W);
  g.fillStyle = '#5c6e3e'; g.fillRect(0, 0, W, W); for (let k = 0; k < 140; k++) { g.fillStyle = k % 2 ? 'rgba(0,0,0,.08)' : 'rgba(255,255,200,.06)'; g.fillRect(hash2(k, 1, 3) * W, hash2(k, 2, 3) * W, 6, 2); }
  g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 1; for (let m = -3; m <= 3; m++) { g.beginPath(); g.moveTo(X(m), 0); g.lineTo(X(m), W); g.moveTo(0, Y(m)); g.lineTo(W, Y(m)); g.stroke(); }
  // a person lying down, for scale (1.6 m), and the west wind
  g.fillStyle = 'rgba(217,180,138,.5)'; g.beginPath(); g.arc(X(-2.9), Y(2.75), s * .12, 0, 7); g.fill(); g.beginPath(); g.ellipse(X(-2.05), Y(2.75), s * .7, s * .16, 0, 0, 7); g.fill();
  shIcon(g, 'wind', 22, 22, 1); g.fillStyle = 'rgba(255,255,255,.5)'; g.font = '11px Rubik, sans-serif'; g.fillText('W', 6, 44);
  // faces, then parts
  for (const f of J.F.faces) { const L = (d.cov || {})[f.key] || []; g.beginPath(); f.pts.forEach((q, i) => i ? g.lineTo(X(q[0]), Y(q[1])) : g.moveTo(X(q[0]), Y(q[1]))); g.closePath();
    if (L.length) { const c = SH_COL[L[L.length - 1]] || SH_COL.stick; g.fillStyle = c[0]; g.globalAlpha = .55 + .15 * Math.min(3, L.length); g.fill(); g.globalAlpha = 1; shTexture(g, f.pts.map(q => [X(q[0]), Y(q[1])]), L[L.length - 1], L.length);
      const t = shTight(L, f.slope), [mx, my] = [X(f.mid[0]), Y(f.mid[1])]; g.fillStyle = t >= 1 ? 'rgba(140,210,120,.9)' : 'rgba(127,184,224,.95)'; g.font = 'bold 11px Rubik, sans-serif'; g.textAlign = 'center'; g.fillText('●'.repeat(L.length), mx, my + 4); g.textAlign = 'left'; }
    else { g.setLineDash([4, 4]); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1; g.stroke(); g.setLineDash([]); } }
  for (const p of d.parts) { const ok = J.F.stand.get(p) !== false && !J.F.why.get(p), col = ok ? '#c9a56e' : '#e07a5a';
    if (p.k === 'pole' || p.k === 'log') { const t = shTip(p), top = shTop(p); g.strokeStyle = p.k === 'log' ? (ok ? '#8a6238' : col) : col; g.lineWidth = p.k === 'log' ? 7 : 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(X(p.x), Y(p.y)); g.lineTo(X(t[0]), Y(t[1])); g.stroke();
      g.fillStyle = '#3a2a1c'; g.beginPath(); g.arc(X(p.x), Y(p.y), 4, 0, 7); g.fill(); if (top[2] > .3) { g.fillStyle = ok ? '#f2d9a0' : '#e07a5a'; g.beginPath(); g.arc(X(top[0]), Y(top[1]), 2 + top[2] * 1.6, 0, 7); g.fill(); } }
    else if (p.k === 'hoop') { const n = 12; g.strokeStyle = ok ? '#a8c070' : '#e07a5a'; g.lineWidth = 4; g.beginPath(); for (let k = 0; k <= n; k++) { const q = shHoopPt(p, k / n); k ? g.lineTo(X(q[0]), Y(q[1])) : g.moveTo(X(q[0]), Y(q[1])); } g.stroke();
      g.fillStyle = '#3a2a1c'; for (const [a, c] of [[p.x, p.y], [p.x2, p.y2]]) { g.beginPath(); g.arc(X(a), Y(c), 4, 0, 7); g.fill(); } const m = shHoopPt(p, .5); g.fillStyle = '#e8f0c0'; g.beginPath(); g.arc(X(m[0]), Y(m[1]), 2 + m[2] * 1.6, 0, 7); g.fill(); }
    else if (p.k === 'ridge') { g.strokeStyle = ok ? '#7a5532' : '#e07a5a'; g.lineWidth = p.m === 'log' ? 8 : 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(X(p.a[0]), Y(p.a[1])); g.lineTo(X(p.b[0]), Y(p.b[1])); g.stroke(); }
    else if (p.k === 'tie') { g.strokeStyle = '#e6c27a'; g.lineWidth = 2.5; g.beginPath(); g.ellipse(X(p.x), Y(p.y), 8, 5, 0, 0, 7); g.stroke(); } }
  for (const x of d.fits || []) { g.fillStyle = 'rgba(30,24,16,.45)'; g.beginPath(); g.arc(X(x.x), Y(x.y), s * .3, 0, 7); g.fill(); shIcon(g, 'f_' + x.f, X(x.x), Y(x.y), s * .3 / 12); }
  if (S.drag && S.drag.cur) { const D = S.drag; g.strokeStyle = 'rgba(242,164,58,.9)'; g.lineWidth = 3; g.setLineDash([6, 4]); g.beginPath(); g.moveTo(X(D.x0), Y(D.y0)); g.lineTo(X(D.cur[0]), Y(D.cur[1])); g.stroke(); g.setLineDash([]); }
  // why something falls, written small next to it
  g.font = '11px Rubik, sans-serif'; g.fillStyle = '#ffb59a'; for (const [p, w] of J.F.why) { const at = p.k === 'ridge' ? p.a : [p.x, p.y]; g.fillText(w, Math.min(W - 150, X(at[0]) + 8), Y(at[1]) - 6); }
}
function shTexture(g, pts, m, n) { // marks that say what the cover is: fur, bark strips, thatch, reed, leaves
  g.save(); g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.clip(); const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), c = (SH_COL[m] || SH_COL.stick)[1];
  g.strokeStyle = c; g.fillStyle = c; g.lineWidth = 1.2;
  for (let y = y0; y < y1; y += m === 'hide' ? 9 : 5) for (let x = x0; x < x1; x += m === 'hide' ? 11 : 7) { const j = hash2(x | 0, y | 0, 7) * 3; g.beginPath();
    if (m === 'grass' || m === 'reed') { g.moveTo(x + j, y); g.lineTo(x + j + 1, y + 6); } else if (m === 'bark') { g.moveTo(x, y + j); g.lineTo(x + 6, y + j); } else if (m === 'hide') { g.moveTo(x + j, y); g.quadraticCurveTo(x + j + 2, y + 2, x + j, y + 4); } else { g.ellipse(x + j, y, 2.6, 1.4, j, 0, 7); g.fill(); continue; } g.stroke(); }
  g.restore(); }
// pointer: place, drag, snap
function shPick(d, J, x, y) { // the part under the pointer (metres)
  let best = null, bd = .35; const seg = (a, c, e, f) => { const dx = e - a, dy = f - c, L2 = dx * dx + dy * dy || 1, t = clamp(((x - a) * dx + (y - c) * dy) / L2, 0, 1); return Math.hypot(x - a - dx * t, y - c - dy * t); };
  for (const p of d.parts) { let dd = 9; if (p.k === 'pole' || p.k === 'log') { const t = shTip(p); dd = seg(p.x, p.y, t[0], t[1]); } else if (p.k === 'hoop') dd = seg(p.x, p.y, p.x2, p.y2); else if (p.k === 'ridge') dd = seg(p.a[0], p.a[1], p.b[0], p.b[1]); else if (p.k === 'tie') dd = Math.hypot(x - p.x, y - p.y) - .1;
    if (dd < bd) { bd = dd; best = p; } } return best; }
function shFaceAt(J, x, y) { let best = null, ba = 1e9; for (const f of J.F.faces) { if (shInPoly([x, y], f.pts) && f.proj < ba) { ba = f.proj; best = f; } } return best; }
function shInPoly(pt, P) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { if ((P[i][1] > pt[1]) !== (P[j][1] > pt[1]) && pt[0] < (P[j][0] - P[i][0]) * (pt[1] - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; } return c; }
function shSnapTop(d, x, y, skip) { // a top, or a point on a ridge, near (x,y): the 3D point to lean against
  let best = null, bd = .4; for (const p of d.parts) { if (p === skip) continue;
    if (p.k === 'pole' || p.k === 'log') { const t = shTop(p); if (t[2] > .3 && Math.hypot(t[0] - x, t[1] - y) < bd) { bd = Math.hypot(t[0] - x, t[1] - y); best = t; } }
    if (p.k === 'hoop') { const t = shHoopPt(p, .5); if (Math.hypot(t[0] - x, t[1] - y) < bd) { bd = Math.hypot(t[0] - x, t[1] - y); best = t; } } }
  if (best) return best;
  for (const p of d.parts) if (p.k === 'ridge') { const dx = p.b[0] - p.a[0], dy = p.b[1] - p.a[1], L2 = dx * dx + dy * dy || 1, t = clamp(((x - p.a[0]) * dx + (y - p.a[1]) * dy) / L2, 0, 1), px = p.a[0] + dx * t, py = p.a[1] + dy * t;
    if (Math.hypot(px - x, py - y) < .3) return [px, py, p.a[2] + (p.b[2] - p.a[2]) * t]; }
  return null; }
function shPush(d) { (d.hist = d.hist || []).push(JSON.stringify({ parts: d.parts, cov: d.cov, nid: d.nid, fits: d.fits || [] })); if (d.hist.length > 40) d.hist.shift(); }
function shTopInput() {
  const el = $('shTopV'); const mxy = e => { const r = el.getBoundingClientRect(), [s] = shTopXY(r.width); const q = v => Math.round(v * 10) / 10; return [q((e.clientX - r.left - r.width / 2) / s), q((e.clientY - r.top - r.height / 2) / s)]; };
  el.addEventListener('pointerdown', e => { const S = ui.sh, d = shCur(); if (!d) return; e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch (x) {} const [x, y] = mxy(e), J = S.J;
    if (S.mode === 'fit') { if (!J.hull || J.hull.length < 3 || !shInPoly([x, y], J.hull)) return toast('Fittings go inside the shelter, under its frame.'); if ((d.fits || []).length >= 6) return toast('Six things inside are enough.'); shPush(d); (d.fits = d.fits || []).push({ f: S.fit, x, y }); clackSound && clackSound(); renderShelter(); return; }
    if (S.mode === 'erase' && d.base) { const fi = (d.fits || []).findIndex(q => Math.hypot(q.x - x, q.y - y) < .4), f = shFaceAt(J, x, y), p = shPick(d, J, x, y), onFace = f && (d.cov[f.key] || []).length && !(p && p.k === 'tie'); // what already stands stays
      if (fi >= 0 ? fi < d.base.fits : onFace ? d.cov[f.key].length <= (d.base.cov[f.key] || 0) : p && d.base.parts.includes(p.id)) return toast('That already stands. You can only add to it.'); }
    if (S.mode === 'erase') { const fi = (d.fits || []).findIndex(q => Math.hypot(q.x - x, q.y - y) < .4); if (fi >= 0) { shPush(d); d.fits.splice(fi, 1); renderShelter(); return; } const f = shFaceAt(J, x, y), p = shPick(d, J, x, y); if (p && (p.k === 'tie' || !f || !(d.cov[f.key] || []).length)) { shPush(d); d.parts = d.parts.filter(q => q !== p); } else if (f && (d.cov[f.key] || []).length) { shPush(d); d.cov[f.key].pop(); } renderShelter(); return; }
    if (S.mode === 'cover') { shCoverFace(shNearFace(x, y)); return; }
    if (S.mode === 'tie') { const t = shSnapTop(d, x, y); if (!t) return toast('Lashing goes where tops meet.'); shPush(d); const ex = d.parts.find(p => p.k === 'tie' && Math.hypot(p.x - t[0], p.y - t[1]) < .3); if (ex) d.parts = d.parts.filter(p => p !== ex); else d.parts.push({ id: ++d.nid, k: 'tie', x: t[0], y: t[1], z: t[2] }); renderShelter(); return; }
    S.drag = { x0: x, y0: y, cur: [x, y] }; });
  el.addEventListener('pointermove', e => { const S = ui.sh; if (!S.drag) return; S.drag.cur = mxy(e); drawShTop(); });
  const up = e => { const S = ui.sh, d = shCur(), D = S.drag; S.drag = null; if (!D || !d) return; const [x, y] = mxy(e), len = Math.hypot(x - D.x0, y - D.y0);
    if (Math.abs(D.x0) > 3.2 || Math.abs(D.y0) > 3.2) return renderShelter();
    if ((S.mode === 'pole' || S.mode === 'log') && len < .15 && !((R.band.caps.dig || 0) >= 15)) { toast('Drag from the foot of the pole to where it leans.'); return renderShelter(); } // without a digging tool nothing stands upright by itself
    shPush(d);
    if (S.mode === 'pole' || S.mode === 'log') { const ap = len > .15 ? shSnapTop(d, x, y) : null, p = { id: ++d.nid, k: S.mode, x: D.x0, y: D.y0, tx: len < .15 ? D.x0 : x, ty: len < .15 ? D.y0 : y }; if (ap) p.ap = ap; d.parts.push(p); }
    else if (S.mode === 'hoop') { if (len < .5) { d.hist.pop(); toast('Drag from one end of the bent sapling to the other.'); } else d.parts.push({ id: ++d.nid, k: 'hoop', x: D.x0, y: D.y0, x2: x, y2: y }); }
    else if (S.mode === 'ridge') { const a = shSnapTop(d, D.x0, D.y0) || [D.x0, D.y0, 0], c = shSnapTop(d, x, y) || [x, y, 0], L = shD3(a, c), m = L <= SH_LEN.pole + .05 ? 'pole' : L <= SH_LEN.log + .05 && (b0 => b0.caps.chop >= 30 || b0.items.log >= 1 || b0.mats.log >= 1)(R.band) ? 'log' : null;
      if (!m || L < .4) { d.hist.pop(); toast(L < .4 ? 'Drag from one support to another.' : 'Too long: no pole or log reaches that far.'); } else d.parts.push({ id: ++d.nid, k: 'ridge', a, b: c, m }); }
    if (!d.who) d.who = shMaker(R.band); renderShelter(); };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', () => { ui.sh.drag = null; drawShTop(); });
  // the side view turns when dragged
  const sv = $('shSideV'); let rx = null, sx = 0; sv.addEventListener('pointerdown', e => { sx = 0; rx = e.clientX; try { sv.setPointerCapture(e.pointerId); } catch (x) {} });
  sv.addEventListener('pointermove', e => { if (rx == null) return; sx += Math.abs(e.clientX - rx); if (sx < 8) { rx = e.clientX; return; } ui.sh.rot += (e.clientX - rx) / 120; rx = e.clientX; drawShSide(); }); sv.addEventListener('pointerup', e => { rx = null; if (sx < 8 && ui.sh.mode === 'cover') { const f = shSideFace(e.clientX, e.clientY); if (f || !shCurFaces().length) shCoverFace(f); } }); // a tap covers the side in front, a drag turns it
  $('shRain').onclick = () => { ui.sh.rain = performance.now(); shRainLoop(); };
  $('shClose').onclick = closeShelter;
}
// ------------------------------------------------------------------ side view: the frame in 3D, covers, a person for scale, rain
function shProj(W, H, rot) { const s = Math.min(W / 7, H / 3.6), c = Math.cos(rot), sn = Math.sin(rot), gy = H * .8;
  return (q) => { const x = q[0] * c - q[1] * sn, dpt = q[0] * sn + q[1] * c; return [W / 2 + x * s, gy - q[2] * s + dpt * s * .3, dpt]; }; }
function drawShSide(rainT) {
  const d = shCur(), S = ui.sh, J = S.J, el = $('shSideV'), W = shViewW(el, 520, 460), H = Math.round(W * .62), g = shCv(el, W, H), P = shProj(W, H, S.rot);
  const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, rainT ? '#56636a' : '#9cc4d8'); sky.addColorStop(1, rainT ? '#7d8a84' : '#d8e6d4'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
  g.fillStyle = '#6a7a46'; g.beginPath(); const gr = []; for (let k = 0; k < 32; k++) { const a = k / 32 * 6.283; gr.push(P([Math.cos(a) * 3.3, Math.sin(a) * 3.3, 0])); } gr.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill();
  // everything as depth-sorted pieces
  const items = [], col = '#a8784a';
  for (const f of J.F.faces) { const L = (d.cov || {})[f.key] || []; if (!L.length) continue; const pts = f.pts.map(P); items.push([pts.reduce((a, q) => a + q[2], 0) / pts.length, () => { const c = SH_COL[L[L.length - 1]] || SH_COL.stick; g.fillStyle = c[0]; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); shTexture(g, pts, L[L.length - 1], L.length); const sh = typeof shShade === 'function' ? shShade(f) : 0; if (sh) { g.fillStyle = `rgba(20,12,4,${sh})`; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); } g.strokeStyle = 'rgba(40,25,10,.35)'; g.lineWidth = 1; g.stroke(); }]); }
  const line = (a, c, w, cl) => { const A = P(a), C = P(c); items.push([(A[2] + C[2]) / 2 - .01, () => { g.strokeStyle = cl; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(C[0], C[1]); g.stroke(); }]); };
  for (const p of d.parts) { const ok = J.F.stand.get(p) && !J.F.why.get(p), cl = ok ? col : '#c0563c';
    if (p.k === 'pole' || p.k === 'log') { if (ok) line([p.x, p.y, 0], shTip(p), p.k === 'log' ? 6 : 3.5, p.k === 'log' ? '#7a5532' : cl); else { const a = Math.atan2(p.ty - p.y, p.tx - p.x) || .3, L = SH_LEN[p.k]; line([p.x, p.y, 0], [p.x + Math.cos(a) * L, p.y + Math.sin(a) * L, 0.02], 3.5, cl); } }
    else if (p.k === 'hoop') for (let k = 0; k < 10; k++) line(shHoopPt(p, k / 10), shHoopPt(p, (k + 1) / 10), 3, ok ? '#8fa060' : cl);
    else if (p.k === 'ridge') line(ok ? p.a : [p.a[0], p.a[1], 0], ok ? p.b : [p.b[0], p.b[1], 0], p.m === 'log' ? 6 : 4, ok ? '#6b4a2c' : cl);
    else if (p.k === 'tie') { const A = P([p.x, p.y, p.z]); items.push([A[2] - .02, () => { g.strokeStyle = '#e6c27a'; g.lineWidth = 2.5; g.beginPath(); g.ellipse(A[0], A[1], 6, 3, 0, 0, 7); g.stroke(); }]); } }
  for (const x of d.fits || []) { const A = P([x.x, x.y, 0]), B = P([x.x, x.y, .5]), sz = Math.abs(A[1] - B[1]) / 15; items.push([A[2], () => shIcon(g, 'f_' + x.f, A[0], A[1] - sz * 9, sz)]); } // what is inside
  { const A = P([2.4, 1.6, 0]); items.push([A[2], () => shPerson(g, A[0], A[1], Math.min(W / 7, H / 3.6) * 1.6)]); } // someone standing beside it: 1.6 m
  items.sort((a, c) => a[0] - c[0]); for (const [, f] of items) f();
  if (rainT) { const t = (performance.now() - rainT) / 1000; g.strokeStyle = 'rgba(200,225,240,.7)'; g.lineWidth = 1.2;
    for (let k = 0; k < 160; k++) { const x0 = (hash2(k, 1, 77) - .5) * 6.4, y0 = (hash2(k, 2, 77) - .5) * 6.4, ph = (t * 1.6 + hash2(k, 3, 77)) % 1, z = 3.6 * (1 - ph); // a drop stops on a tight face above it
      const f = J.F.faces.find(f => shInPoly([x0, y0], f.pts)), L = f && (d.cov || {})[f.key] || [], tight = f ? shTight(L, f.slope) : 0, stopZ = f && hash2(k, 4, 77) < tight ? f.mid[2] : 0;
      if (z < stopZ) { if (z > stopZ - .3) { const A = P([x0, y0, stopZ]); g.fillStyle = 'rgba(220,235,245,.8)'; g.fillRect(A[0] - 2, A[1] - 1, 4, 1.5); } continue; }
      const A = P([x0, y0, z]), C = P([x0, y0, z + .2]); g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(C[0], C[1]); g.stroke(); if (z < .15 && stopZ === 0) { g.fillStyle = 'rgba(127,184,224,.6)'; g.beginPath(); g.ellipse(A[0], A[1], 4, 1.5, 0, 0, 7); g.fill(); } } }
  // west, as seen from here
  const wA = P([-3, 0, 0]), wB = P([-2.3, 0, 0]); g.strokeStyle = 'rgba(191,224,240,.8)'; g.lineWidth = 2; g.beginPath(); g.moveTo(wA[0], wA[1] - 20); g.lineTo(wB[0], wB[1] - 20); g.stroke(); g.fillStyle = 'rgba(255,255,255,.7)'; g.font = '11px Rubik, sans-serif'; g.fillText('W', wA[0] - 14, wA[1] - 16);
}
function shPerson(g, x, y, h) { g.fillStyle = '#7a5236'; g.beginPath(); g.ellipse(x, y - h * .38, h * .1, h * .26, 0, 0, 7); g.fill(); g.fillRect(x - h * .07, y - h * .2, h * .05, h * .2); g.fillRect(x + h * .02, y - h * .2, h * .05, h * .2); g.fillStyle = '#d9a77a'; g.beginPath(); g.arc(x, y - h * .78, h * .09, 0, 7); g.fill(); g.fillStyle = '#3a2a1c'; g.beginPath(); g.arc(x, y - h * .82, h * .09, Math.PI, 0); g.fill(); }
function shRainLoop() { const t0 = ui.sh.rain; const f = () => { if (!$('sh').classList.contains('on') || ui.sh.rain !== t0) return; if (performance.now() - t0 > 4000) { ui.sh.rain = 0; drawShSide(); return; } drawShSide(t0); requestAnimationFrame(f); }; f(); }
// ------------------------------------------------------------------ the verdict, as icons
function drawShJudge(J) {
  const el = $('shJudge'), W = 330, H = 44, g = shCv(el, W, H); g.clearRect(0, 0, W, H); g.font = 'bold 15px Rubik, sans-serif'; g.textBaseline = 'middle';
  const cell = (k, x, val, good) => { shIcon(g, k, x + 14, 22, .95); g.fillStyle = good ? '#a8e08a' : '#f2a43a'; g.fillText(val, x + 30, 23); };
  const empty = !shCur().parts.length; if (empty) { g.fillStyle = '#8a8676'; g.fillText('…', 10, 22); return; }
  cell(J.stands ? 'stand' : 'fall', 0, J.stands ? (J.wob ? '~' : '✓') : '✗' + J.fallen, J.stands && !J.wob);
  cell('rain', 64, Math.round(J.rain * 100) + '%', J.rain >= .8); cell('sleep', 140, String(J.places), J.places > 0);
  g.fillStyle = '#2a2a24'; g.fillRect(232, 17, 40, 10); g.fillStyle = J.warm > .5 ? '#f28c28' : '#a86a3a'; g.fillRect(232, 17, 40 * J.warm, 10); shIcon(g, 'warm', 216, 22, .8);
  shIcon(g, 'wind', 292, 22, .8); g.fillStyle = J.windIn > .3 ? '#f2a43a' : '#a8e08a'; g.fillText(J.windIn > .3 ? '↘' : '·', 308, 23);
  el.title = `${J.stands ? 'It stands' + (J.wob ? ', but wobbles: lash the tops' : '') : J.fallen + ' part(s) fall'}. Keeps out ${Math.round(J.rain * 100)}% of the rain. ${J.places} can sleep in it. Warmth ${Math.round(J.warm * 100)}%. ${J.windIn > .3 ? 'The west wind blows into its open side.' : 'Its open side is away from the west wind.'}`;
}
function shThumb(cv, d, s) { const dpr = devicePixelRatio || 1; cv.width = cv.height = s * dpr; cv.style.width = cv.style.height = s + 'px'; const g = cv.getContext('2d'); g.scale(dpr, dpr); const J = shJudge(d, R.band.caps), P = shProj(s, s, .6);
  for (const f of J.F.faces) { const L = (d.cov || {})[f.key] || []; if (!L.length) continue; g.fillStyle = (SH_COL[L[L.length - 1]] || SH_COL.stick)[0]; g.beginPath(); f.pts.map(P).forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.fill(); }
  g.strokeStyle = '#c9a56e'; g.lineWidth = 1.2; for (const p of d.parts) if (p.k === 'pole' || p.k === 'log') { const a = P([p.x, p.y, 0]), c = P(shTip(p)); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(c[0], c[1]); g.stroke(); }
  if (!d.parts.length) shIcon(g, 'stand', s / 2, s / 2, s / 36); }
if (window.__game) Object.assign(window.__game, { openShelter, shRainLoop, shCur, shJudge, shDesigns, shStartBuild, cDecideShelter: typeof cDecideShelter === 'function' ? cDecideShelter : null }); // for tests
// on a phone the views leave a strip free on each side, so a thumb there scrolls the page instead of drawing
function shViewW(el, max, dflt) { const cw = el.parentElement.clientWidth; if (!cw) return dflt; return Math.min(max, innerWidth <= 900 ? cw - 76 : cw); }
