// ---------------------------------------------------------------- the tabs under the map (Banished-style)
// Build, Research, People, Stores, Notebook, Observatory. One panel at a time, docked beside the map (a sheet from below on a
// phone). The Build tab starts empty: it only ever holds what the player has drawn, sorted by what each building is for.
const smallScreen = () => matchMedia('(max-width:900px)').matches;
const htmlIf = (el, h) => { if (el.dataset.h === h) return false; el.dataset.h = h; el.innerHTML = h; return true; };
const icons = el => el.querySelectorAll('[data-ic]').forEach(x => { if (!x.firstChild) x.appendChild(iconCanvas(x.dataset.ic, +x.dataset.s || 24)); });
// ---- the Build tab
const THEMES = [
  { k: 'home', ic: 'hut', name: 'Shelters', none: 'No plan yet. A building with nothing in it is a house: people sleep there, dry and warm.', fit: null },
  { k: 'fire', ic: 'flame', name: 'Fire and heat', none: 'No plan yet. Lay a fire inside a building and it is a fire house. Food kept beside that fire is smoked.', fit: 'fire', roles: ['fire', 'smoke'] },
  { k: 'store', ic: 'basket', name: 'Stores', none: 'No plan yet. Put dry grass inside and the building is a barn, food makes it a food store. What lies inside stays dry.', fit: 'grass', roles: ['barn', 'wood', 'larder', 'store', 'stone'] },
  { k: 'work', ic: 'hammer', name: 'Workshops', none: 'No plan yet. Tools, clay, hides or weapons kept inside make a building the place for that work, and it goes faster there.', fit: 'flint', roles: ['make', 'pots', 'hides', 'hunt'] },
  { k: 'cult', ic: 'drum', name: 'Culture', none: 'No plan yet. Instruments, red ochre or bones, or healing plants kept inside give the evenings a place of their own.', fit: 'bone', roles: ['music', 'spirit', 'heal'] },
];
const themeOfRole = r => (THEMES.find(t => (t.roles || []).includes(r)) || THEMES[0]).k, themeOf = fits => themeOfRole(planRole(fits));
const planName = d => d.name || ROLES[planRole(d.fits)].name, roleName = s => ROLES[shopRole(R.band, s)].name;
const kilnMaster = b => { for (const p of b.people) for (const d in p.enl || {}) if (DISC[d].opens && DISC[d].opens !== 'bench') return p; return null; };
function drawPlan(theme) { const b = R.band, d = shDesigns(b).find(x => !shBare(x).length && shState(x) === 'draft') || shNew(b, shMaker(b), R.day), T = THEMES.find(t => t.k === theme); openShelter(d.id); ui.sh.fit = T && T.fit || ui.sh.fit; renderShelter(); }
function planCard(b, d) {
  const st = shState(d), { need } = shCost(d, b.caps), J = shJudge(d, b.caps), miss = Object.keys(shMissing(b, d)).length;
  const cost = Object.keys(need).filter(k => need[k] > 0).map(k => { const it = k === 'tie' ? shTieItem(b) : k, n = k === 'tie' ? Math.ceil(need.tie / 3) : Math.ceil(need[k]), have = Math.floor(it ? b.items[it] || 0 : 0); return `<span class="cst ${have >= n ? 'ok' : ''}" title="${esc(sbItemWord(b, k))}"><i data-ic="${esc(it || 'sinew')}"></i>${Math.min(have, 999)}/${n}</span>`; }).join('');
  const state = { yes: miss ? 'Ready to build. People fetch what is missing.' : 'Ready to build: everything is at camp.', new: d.ready ? 'The council has not talked it over yet.' : 'Not brought to the council yet.', better: 'The council wants it better: change the plan.', draft: 'A sketch, not finished yet.' }[st] || '';
  const n = (b.shelters || []).filter(s => s.here && s.name === d.name && d.name).length;
  return `<div class="bcard ${st}"><canvas data-th="${d.id}"></canvas><div class="bc"><b>${esc(planName(d))}</b><small>${J.places} sleeping places${(d.fits || []).length ? ' · ' + d.fits.map(f => esc(thingName(f.f))).filter((x, i, a) => a.indexOf(x) === i).join(', ') : ''}</small><div class="csts">${cost}</div><small class="bst">${state}</small></div><div class="ba">${st === 'yes' ? `<button class="primary" data-bd="${d.id}">Build</button>` : st === 'new' && d.ready ? '<button class="primary" data-cl="1">Council</button>' : st === 'new' || st === 'draft' ? `<button class="primary" data-br="${d.id}">Bring to the council</button>` : ''}<button data-ed="${d.id}">Plan</button></div></div>`; }
function refreshBuildTab() {
  const b = R.band, el = $('pBuild'); if (b.gone) return; ui.theme = ui.theme || 'home'; const plans = shDesigns(b).filter(d => shBare(d).length && !d.ext && shState(d) !== 'aside'), here = (b.shelters || []).filter(s => s.here), T = THEMES.find(t => t.k === ui.theme), kl = b.kilns || [];
  const cnt = k => plans.filter(d => themeOf(d.fits) === k).length + (k === 'fire' ? kl.length : 0);
  let h = `<div class="themes">${THEMES.map(t => `<button data-t="${t.k}" class="${t.k === ui.theme ? 'on' : ''}">${gi(t.ic)}<span>${t.name}</span>${cnt(t.k) ? `<b>${cnt(t.k)}</b>` : ''}</button>`).join('')}</div>`;
  const mine = plans.filter(d => themeOf(d.fits) === ui.theme), up = here.filter(s => themeOfRole(shopRole(b, s)) === ui.theme);
  if (up.length) h += `<h3>Standing at camp</h3>` + up.map(s => `<button class="uprow" data-up="${s.uid}"><b>${esc(s.name || roleName(s))}</b><small>${s.todo && s.todo.length ? `${s.strip ? 'being taken down' : 'being built'}: ${s.todo.filter(t => t.st === 2).length} of ${s.tot || s.todo.length} pieces` : `${sleepersIn(b, s).length} of ${s.places || 0} sleeping places taken`}</small></button>`).join('');
  h += `<h3>Your plans</h3>` + (mine.length ? mine.map(d => planCard(b, d)).join('') : `<p class="note">${T.none}</p>`);
  const off = plans.filter(d => !mine.includes(d)); if (off.length) h += `<h3>Under other tabs</h3>` + off.map(d => { const t = THEMES.find(t => t.k === themeOf(d.fits)); return `<button class="uprow" data-t="${t.k}"><b>${esc(planName(d))}</b><small><span>${t.name}</span>${shState(d) === 'yes' ? ' · <span>ready to build</span>' : ''}</small></button>`; }).join('');
  if (ui.theme === 'fire') { const m = kilnMaster(b); for (const k of kl) if (!k.in || k.near) h += `<button class="uprow" data-kn="${k.id}"><b>${esc(k.name)}</b><small>${k.built ? 'fire pit, ready' : kilnCrew(b, k).length ? `fire pit, being built by ${esc(kilnCrew(b, k).map(p => nameOf(R, p)).join(', '))}` : 'fire pit, nobody is building it'}</small></button>`; h += m ? `<button data-kn="" class="wide">Draw a fire pit with ${esc(nameOf(R, m))}</button>` : '<p class="note">Hotter fire pits and kilns come later, once someone knows fire better than the rest.</p>'; }
  if (ui.theme === 'cult' && projOn(b)) h += `<h3>Great works</h3>` + works(b).map(P => `<button class="uprow" data-wk="${P.id}"><b>${esc(wkName(P))}</b><small>${esc(wkState(R, b, P))}</small></button>`).join('') + `<button id="bProj" class="primary wide">Choose a place for a great work</button>`;
  h += `<button class="primary wide" id="bNew">Draw a new plan</button><button class="wide" id="bLib">Choose from your saved buildings</button><p class="note">You draw it, the council talks it over, and then it stays here, ready to build again at every camp.</p>`;
  if (!htmlIf(el, h)) return; icons(el);
  el.querySelectorAll('[data-t]').forEach(x => x.onclick = () => { ui.theme = x.dataset.t; refreshBuildTab(); });
  el.querySelectorAll('[data-th]').forEach(cv => shThumb(cv, plans.find(d => d.id == cv.dataset.th), 72));
  el.querySelectorAll('[data-bd]').forEach(x => x.onclick = () => { const d = plans.find(q => q.id == x.dataset.bd); if (smallScreen()) closeWins(); startPlacing(d); });
  el.querySelectorAll('[data-ed]').forEach(x => x.onclick = () => { closeWins(); openShelter(+x.dataset.ed); }); el.querySelectorAll('[data-cl]').forEach(x => x.onclick = () => openLab());
  el.querySelectorAll('[data-br]').forEach(x => x.onclick = () => { const d = plans.find(q => q.id == x.dataset.br), J = shJudge(d, b.caps); if (!J.stands || J.rain < .5) { closeWins(); openShelter(d.id); return toast(J.stands ? 'The rain still comes in, so nobody could sleep dry in it. Cover every side first.' : 'It does not stand yet. Give the red pieces something to rest on first.'); }
    d.who = d.who || shMaker(b); d.ready = true; toast(`${d.who} will bring it to the council tonight.`); refreshBuildTab(); });
  el.querySelectorAll('[data-up]').forEach(x => x.onclick = () => openShelterCard(here.find(s => s.uid == x.dataset.up)));
  el.querySelectorAll('[data-kn]').forEach(x => x.onclick = () => { const m = kilnMaster(b); if (!m && !x.dataset.kn) return; ui.designer = m ? nameOf(R, m) : ''; ui.designerId = m && m.id; openKiln(x.dataset.kn || undefined); });
  if ($('bProj')) $('bProj').onclick = () => { closeWins(); wkPlaceStart(); }; el.querySelectorAll('[data-wk]').forEach(x => x.onclick = () => openProj(x.dataset.wk)); $('bNew').onclick = () => { closeWins(); drawPlan(ui.theme); }; $('bLib').onclick = () => pfOpen(); }
// ---- the Research tab: council, ways of doing things, discoveries
function resSub(k) { ui.rsub = k; document.querySelectorAll('#wRes [data-rs]').forEach(x => x.classList.toggle('on', x.dataset.rs === k)); document.querySelectorAll('#wRes .sub').forEach(x => x.classList.toggle('on', x.id === 'rs_' + k)); if (R) refreshPanels(true); }
document.querySelectorAll('#wRes [data-rs]').forEach(x => x.onclick = () => resSub(x.dataset.rs));
function refreshMethods() {
  const b = R.band, el = $('pMeth'), L = (b.techs || []).filter(t => t.who || t.keep || t.from === 'file');
  const word = { yes: 'The band has taken it up.', new: 'Waiting for the council.', better: 'The council wants it done better.', aside: 'Set aside by the council.', none: 'Nobody has managed it yet.' };
  let h = `<p class="note">A method is a way of doing things that you work out by trying. Once the council takes it up, your people do it by themselves whenever something needs it, with every step it takes. Ask for a number only if you always want some at hand.</p><button class="primary wide" id="mNew">Work out a new method</button><button class="wide" id="mIn">Choose from your saved methods</button>`;
  h += L.length ? L.map(t => { const st = tqCouncilState(t), kn = tqKnowers(b, t), fire = tqSim(b, t, { ideal: true }).fire, has = Math.floor(tqHas(b, t)), k0 = tqMain(b, t)[0]; return `<div class="mrow">${k0 && b.designs[k0] ? `<i data-ic="${esc(k0)}" data-s="34"></i>` : ''}<span>${t.label ? `<b translate="no">${esc(t.label)}</b>` : `<b>${esc(tqTitle(b, t))}</b>`}<small>${word[st] || word.none}${kn.length ? ` Known by ${esc(kn.slice(0, 3).map(p => nameOf(R, p)).join(', '))}${kn.length > 3 ? ` and ${kn.length - 3} more` : ''}.` : ''}</small>${st === 'yes' && !fire ? `<small class="mwork"><span>${has} at camp.</span> <span>${esc(tqWork(R, b, t))}</span></small>` : ''}</span>${st === 'yes' && !fire ? `<div class="stepr"><button data-mk="${t.id}" data-d="-1" aria-label="fewer">−</button><output title="how many they always keep at hand">${tqKeepWord(t)}</output><button data-mk="${t.id}" data-d="1" aria-label="more">+</button></div>` : ''}<button data-ms="${t.id}">Save</button><button data-mo="${t.id}">Open</button></div>`; }).join('') : '<p class="note">No method yet. Start with fire: two sticks, or a stone and something that sparks.</p>';
  if (typeof proposableConcepts === 'function') h += fireBoxHtml(b);
  if (!htmlIf(el, h)) return; icons(el);
  $('mNew').onclick = () => { tqInit(b); const t = b.techs.find(t => !t.who && t.draft); openTech(t ? t.id : newTech(b, [tqStep()], { place: workPlace(R, b) }).id); };
  $('mIn').onclick = mfLibOpen; el.querySelectorAll('[data-ms]').forEach(x => x.onclick = () => mfSaveOpen(b.techs.find(t => t.id == x.dataset.ms)));
  el.querySelectorAll('[data-mo]').forEach(x => x.onclick = () => openTech(+x.dataset.mo)); el.querySelectorAll('[data-mk]').forEach(x => x.onclick = () => { const t = b.techs.find(t => t.id == x.dataset.mk); tqAsk(t, +x.dataset.d); refreshMethods(); });
  el.querySelectorAll('[data-tq]').forEach(x => x.onclick = e => { e.preventDefault(); openTech(+x.dataset.tq); }); el.querySelectorAll('[data-cc]').forEach(x => x.onclick = e => { e.preventDefault(); const why = agreeConcept(R, b, x.dataset.cc); if (why) toast(why); else openMake(x.dataset.cc); refreshPanels(true); }); }
// ---- People: what everybody is doing right now
const JOB_IC = { forage: 'leaf', hunt: 'spear', fish: 'fish', gather: 'logs', craft: 'hammer', fire: 'flame' };
function jobNow(b, k) { // who does this job now, on what, or why nothing happens
  const ppl = b.people.filter(p => p.role === k), n = b.jobs[k] || 0; if (!ppl.length) return n ? 'Nobody free for it right now.' : '';
  if (k === 'gather') { const by = {}; for (const p of ppl) if (p.fetch) (by[p.fetch] = by[p.fetch] || []).push(nameOf(R, p)); const t = Object.keys(by).map(m => `${by[m].join(', ')}: ${itemName(m).toLowerCase()}`); return t.length ? t.join(' · ') : 'They have all they were asked to keep.'; }
  return ppl.slice(0, 5).map(p => nameOf(R, p)).join(', ') + (ppl.length > 5 ? ` and ${ppl.length - 5} more` : ''); }
function wishNow(b, k, why, slow) { // one short line: who is on it, how far, or what stands in the way
  const want = b.wish[k] || 0, on = b.people.filter(p => p.role === 'gather' && p.fetch === k).map(p => nameOf(R, p)); if (!want) return 'not asked for'; if ((b.items[k] || 0) >= want) return 'enough at camp'; if (why) return why;
  const d = matNear(R, b.camp, k, 14)[1], far = d < 3 ? 'close by' : d < 8 ? 'a short walk away' : 'a long walk away'; return `${on.length ? `${on.join(', ')} on it, ${far}` : `${far}, waiting for free hands`}${((b.sup && b.sup.first) || {})[k] > (b.items[k] || 0) ? ' · fetched first, something waits for it' : ''}${slow ? ' · ' + slow : ''}`; }
function refreshPeople() {
  const b = R.band; refreshHerd(); refreshTribes(); if (!$('bNow')) return; const n = adults(b), used = Object.values(b.jobs).reduce((a, v) => a + v, 0), nd = b.needs || needsOf(R, b);
  const nb = (ic, l, v) => `<div class="nd"><span>${gi(ic)} <em>${l}</em></span><div class="bar"><i style="width:${fmt(Math.min(1, v) * 100)}%;background:${v > .75 ? 'var(--good)' : v > .45 ? 'var(--fire)' : 'var(--bad)'}"></i></div></div>`;
  htmlIf($('bNow'), nb('meat', 'Food', nd.food) + nb('flame', 'Warmth', nd.warmth) + nb('hut', 'Shelter', nd.shelter) + nb('shield', 'Safety', nd.safety) + nb('heart', 'Health', nd.health));
  htmlIf($('bIdle'), `You do not have to give anyone a job: the ${Math.max(0, n - used)} free adults see what is needed and help. Add people to a job to make it go faster.`);
  if (htmlIf($('bJobs'), JOBS.map(([k, name, hint]) => { const now = jobNow(b, k); return `<div class="job">${gi(JOB_IC[k], 'ji')}<span><b>${name}</b><small class="${now ? 'now' : ''}">${now ? esc(now) : hint}</small></span><button data-j="${k}" data-d="-1" aria-label="fewer">−</button><output>${b.jobs[k]}</output><button data-j="${k}" data-d="1" aria-label="more">+</button></div>`; }).join('')))
    $('bJobs').querySelectorAll('button').forEach(x => x.onclick = () => { const k = x.dataset.j, d = +x.dataset.d, u = Object.values(b.jobs).reduce((a, v) => a + v, 0); if (d > 0 && u >= adults(b)) return toast('Everyone already has a job.'); b.jobs[k] = Math.max(0, b.jobs[k] + d); refreshPeople(); });
  const L = b.people.slice().sort((x, y) => (y.age >= 12) - (x.age >= 12) || x.id - y.id), fk = L.map(p => p.id + ':' + Math.floor(p.age) + (p.wish ? 'w' : '')).join(), fe = $('bFolk');
  if (fe.dataset.k !== fk) { fe.dataset.k = fk; fe.innerHTML = ''; for (const p of L) { if (typeof initVillager === 'function') initVillager(R, b, p); const bt = document.createElement('button'); bt.className = 'prow'; bt.dataset.p = p.id; bt.appendChild(faceCanvas(p, 38)); const s = document.createElement('span'); s.innerHTML = `<b>${esc(nameOf(R, p))}</b> <em>${Math.floor(p.age)}${p.wish ? ' ✦' : ''}</em><small></small>`; bt.appendChild(s); bt.onclick = () => { selectVillager(p); }; fe.appendChild(bt); } }
  fe.querySelectorAll('.prow').forEach(bt => { const p = b.people.find(q => q.id == bt.dataset.p); if (!p) return; const t = b.trek ? 'Walking with the band' : doingText(b, p), s = bt.querySelector('small'); if (s.dataset.t !== t) { s.dataset.t = t; s.textContent = t; } }); }
// ---- what to look at first: one thing at a time, never a list
function focusNow(b) {
  if (b.gone || b.trek || moveTarget(b) >= 0 || ui.place || ui.wkPlace) return null; const out = [], day = R.day / TICKS_PER_DAY, T = typeof cTopics === 'function' ? cTopics(R, b) : [], mine = shDesigns(b).filter(d => shBare(d).length && !d.ext), fireKnown = b.people.some(p => skillOf(p, 'fire') >= .1) || (b.techs || []).some(t => t.who && tqAccepted(t) && /fire/i.test(tqTitle(b, t)));
  if (b.fed < .75) out.push(['hungry', 'meat', 'People are hungry', 'More hands on foraging would help.', 'People', () => openWin('wPeople', true)]);
  if (day < 1.5) out.push(['start', 'view', 'Take your time and look around', 'Your people already gather food, branches and stones by themselves. Tap one of them to follow what they do.', 'See the people', () => openWin('wPeople', true)]);
  { const G = (R.guests || []).find(G => G.st === 'wait'), q = G && guestText(R, b, G); if (G) out.unshift(['guest' + G.id, 'two', q[0], 'They wait for an answer. If nobody says anything, they go again, or do as they please.', 'Neighbours', () => openTribe(tribeById(R, G.o))]); }
  if (b.stray) out.push(['stray' + b.stray.a.id, 'paw', 'A small animal waits for an answer', 'Take it in, or let it go? If you say nothing, the one who found it decides.', 'Animals', () => openAnimal(null)]);
  if (b.prowl && b.prowl.feed == null) out.push(['prowl' + b.prowl.a.id, 'paw', 'A wolf waits for scraps', 'Fed every evening, it may come closer to people.', 'Animals', () => openAnimal(null)]);
  if ((b.tries || 0) > 0 && T.length) out.push(['council' + (b.metDay || 0), 'talk', `${T.length} ${T.length === 1 ? 'thing' : 'things'} to talk over`, T[0].sub, 'Join the council', () => openLab()]);
  { const d = foodAhead(R, b); if (d < ROAM.low) out.push(['land' + (b.landWarn || 0), 'leaf', 'The food around camp is running out', `${d < .5 ? 'Less than a day is left' : `It lasts ${dur(d * TICKS_PER_DAY)} more`}. They move only when you say so: compare the places you know.`, 'Places', () => openWin('wNotes', true)]); }
  if (!b.fire.lit) out.push(['fire', 'flame', fireKnown ? 'The fire is out' : 'The nights are cold and dark', fireKnown ? 'Those who know how will try again as soon as there is dry wood.' : 'Work out how to make fire: try things together.', 'Methods', () => { resSub('meth'); openWin('wRes', true); }]);
  if (!(b.shelters || []).some(s => s.here) && !R.cave[b.camp]) { const ok = mine.some(d => shState(d) === 'yes'); out.push(['roof', 'hut', 'Nobody sleeps under a roof', ok ? 'You have a plan ready to build.' : 'Draw a first shelter. Straw, firewood and food stay dry in it too.', 'Buildings', () => { ui.theme = 'home'; openWin('wBuild', true); }]); }
  if ((b.woodOut || 0) >= 1 && fuelWet(b) >= 6 && fuelWet(b) > fuelHeld(b) * .4) out.push(['wood', 'logs', 'The firewood is wet', 'Wet wood smokes and gives little heat. Give it a place in a building with a tight roof.', 'Buildings', () => { ui.theme = 'store'; openWin('wBuild', true); }]);
  if ((b.hayOut || 0) >= 1) out.push(['hay', 'hay', 'Dry straw lies in the open', 'Rain will make it rot. Give it a place in a building with a tight roof.', 'Buildings', () => { ui.theme = 'store'; openWin('wBuild', true); }]);
  const off = b.focusOff || {}; return out.find(x => !(off[x[0]] > R.day)) || null; }
function refreshFocus() {
  const b = R && R.band, el = $('focus'), F = b && focusNow(b); el.classList.toggle('on', !!F); if (!F) { el.dataset.h = ''; return; }
  if (!htmlIf(el, `${gi(F[1])}<div><b>${esc(F[2])}</b><small>${esc(F[3])}</small></div><button class="primary" id="fGo">${F[4]}</button><button id="fOff" aria-label="Later" title="Later">×</button>`)) return;
  $('fGo').onclick = () => F[5](); $('fOff').onclick = () => { (b.focusOff = b.focusOff || {})[F[0]] = R.day + 3 * TICKS_PER_DAY; refreshFocus(); }; }
// ---- the settings behind the wheel
$('gearBtn').onclick = e => { e.stopPropagation(); $('gear').classList.toggle('on'); };
document.addEventListener('pointerdown', e => { if (!e.target.closest('#gear') && !e.target.closest('#gearBtn')) $('gear').classList.remove('on'); });
resSub('council');
Object.assign(window.__game, { openWin, resSub, drawPlan, focusNow, heapList, refreshPanels, setSpeed, openLab });
