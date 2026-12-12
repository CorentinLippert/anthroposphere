// ------------------------------------------------------------- the making bench (UI): fill a concept's roles with real pieces
function mkIdeas(b) { return (b.mkIdeas || []).filter(k => CONCEPTS[k]); }
function openMake(concept) { if (!R) return; const b = R.band; if (!$('mk').classList.contains('on')) { ui.wasSpeedM = ui.speed; setSpeed(0); }
  ui.mk = ui.mk || {}; const ideas = mkIdeas(b); if (concept) ui.mk.concept = concept; if (!ideas.includes(ui.mk.concept)) ui.mk.concept = ideas[0];
  $('mk').classList.add('on'); renderMake(); }
function closeMake() { $('mk').classList.remove('on'); setSpeed(ui.wasSpeedM || 1); refreshPanels(true); }
function mkDesign(b) { const c = ui.mk.concept; if (!c) return null; let d = (b.mkDesigns || []).filter(x => x.concept === c && !x.locked).pop();
  if (!d) { const last = (b.mkDesigns || []).filter(x => x.concept === c).pop(); d = newDesign(b, c); if (last) { for (const r in d.parts) d.parts[r] = JSON.parse(JSON.stringify(last.parts[r])); return d; } for (const r in d.parts) { const ch = choicesFor(b, CONCEPTS[c].roles[r]); if (ch.length && !CONCEPTS[c].roles[r].opt) { d.parts[r].k = ch[0].k; d.parts[r].sp = ch[0].sp; } } } return d; }
const pct = x => Math.round(x * 100) + '%';
function renderMake() {
  const b = R.band, ideas = mkIdeas(b), el = $('mkBody'); lotsSync(R, b); // pieces brought in today show at once
  if (!ideas.length) { el.innerHTML = `<p class="note" style="padding:18px">Nothing to work on yet. When someone sees something useful happen at work (a stone that splits with a sharp edge, a stick that smokes when twirled) and the council talks it over, you can build it here from real pieces.</p>`; return; }
  const d = mkDesign(b), C = CONCEPTS[d.concept], tool = C.goal === 'tool', who = makerFor(b, d.concept), sk = who ? (tool ? toolSkill(who, d.concept) : skillOf(who, 'fire')) : 0;
  const P = tool ? null : designProfile(R, b, d, sk); const Pdamp = tool ? null : (() => { const keep = R.rainToday; R.rainToday = 9; const x = designProfile(R, b, d, sk); R.rainToday = keep; return x; })();
  const grp = (g, t) => { const ks = ideas.filter(k => (CONCEPTS[k].goal === 'tool') === g); return ks.length ? `<p class="vh">${t}</p><div class="verbs">${ks.map(k => `<button class="chip${k === d.concept ? ' on' : ''}" data-mc="${k}">${esc(CONCEPTS[k].short)}</button>`).join('')}</div>` : ''; };
  let h = `<div class="lcol"><h3>Ideas the band agreed on</h3>${grp(false, 'Fire')}${grp(true, 'Tools and things')}
    <p class="note">${esc(C.name)}. Version ${d.ver}.</p>`;
  if (tool) { const mine = (b.mkDesigns || []).filter(x => x.concept === d.concept && b.designs[toolKey(x)]);
    h += `<h3 style="margin-top:14px">What your people have</h3>${mine.length ? mine.map(x => { const D = b.designs[toolKey(x)]; return `<div class="mkTool"><b>${esc(D.name)}</b> <small>${fmt(b.items[toolKey(x)] || 0)} on hand · lasts about ${usesOf(D.props)} days of use · keep <button data-mkk="${toolKey(x)}" data-d="-1">−</button> ${D.keep || 0} <button data-mkk="${toolKey(x)}" data-d="1">+</button></small></div>`; }).join('') : '<p class="note">None yet.</p>'}
      <p class="note">When one breaks, the people making things replace it (set how many make things in the People window).</p>`; }
  else h += `<h3 style="margin-top:14px">Kits your people have made</h3>`;
  h += `${tool ? '' : ((b.kits || []).length ? b.kits.map(k => { const kp = judgeKit(b, k.concept, k.parts, sk, R.rainToday > 4); return `<div class="mkKit"><b>${esc(CONCEPTS[k.concept].short)} v${k.ver}</b> <small>${k.used} of ${kp.lasts} uses · about ${pct(kp.ok)} a try today${k.fires ? ` · ${k.fires} fires made` : ''}</small><button data-mt="${k.id}" ${k.lastTry === R.day || b.fire.lit ? 'disabled' : ''}>${b.fire.lit ? 'Fire is lit' : k.lastTry === R.day ? 'Tried today' : 'Try it now'}</button></div>`; }).join('') : '<p class="note">None yet.</p>')}
    ${tool ? '' : '<h3 style="margin-top:14px">What happened</h3>' + ((b.fireLog || []).slice(0, 6).map(f => `<p class="note" style="${f.ok ? 'color:var(--good)' : ''}">${esc(f.text)}</p>`).join('') || '<p class="note">No tries yet.</p>')}
    ${(b.making || []).map(m => `<p class="note">Being made: ${esc(CONCEPTS[(b.mkDesigns.find(x => x.id === m.did) || {}).concept || 'handDrill'].short)} by ${esc(nameOf(R, b.people.find(p => p.id === m.who) || { id: m.who }))}, ${dur(m.left)} left.</p>`).join('')}
    </div>`;
  h += `<div class="lcol">`;
  for (const r in C.roles) { const role = C.roles[r], part = d.parts[r], ch = choicesFor(b, role);
    h += `<div class="mkRole"><h3>${esc(role.name)}${roleNeed(d, r) > 1 ? ` <small class="note">takes ${roleNeed(d, r)}</small>` : ''}</h3>${ch.length ? `<div class="verbs">${role.opt ? `<button class="chip${!part.k ? ' on' : ''}" data-mr="${r}" data-mk="" data-ms="">none</button>` : ''}${ch.map(c => `<button class="chip${c.k === part.k && c.sp === part.sp ? ' on' : ''}" data-mr="${r}" data-mk="${c.k}" data-ms="${c.sp}" title="${esc(c.k.startsWith('f:') ? '' : [qWord(c.k, c.q), PIECES[c.k] && PIECES[c.k].wooden ? dryWord(c.dry) : ''].filter(Boolean).join(', '))}">${esc(c.label)} <small>${Math.floor(c.n)}${(w => w ? ' · ' + w : '')(c.k.startsWith('f:') || !PIECES[c.k] ? '' : [qWord(c.k, c.q), PIECES[c.k].wooden ? dryWord(c.dry) : ''].filter(Boolean).join(', '))}</small></button>`).join('')}</div>` : `<p class="note">Nothing on hand fits: ${esc(role.from.map(pieceName).join(', ').toLowerCase())}. Ask the gatherers for it.</p>`}`;
    const W = part.sp && WOODS[part.sp]; if (W) h += `<p class="note">${esc(W.note)}</p>`;
    const steps = role.steps.filter(s => PREP[s] && (!part.k || prepOn(PREP[s], part.k)));
    if (steps.length) h += `<div class="verbs">${steps.map(s => { const why = prepBlock(b, s), on = part.steps.includes(s); return `<button class="chip${on ? ' on' : ''}" data-mp="${r}" data-mx="${s}" ${why && !on ? 'disabled' : ''} title="${esc(why)}">${on ? '✓ ' : ''}${esc(PREP[s].name)}${why ? ` <small>(${esc(why)})</small>` : ''}</button>`; }).join('')}</div>`;
    h += `</div>`; }
  h += `</div><div class="lcol"><h3>How it would work</h3>` + (tool ? toolProfileHtml(b, d, who, sk) : `
    <div class="mkProf"><div><span>A try succeeds, dry day</span><b>${pct(P.ok)}</b></div><div><span>A try succeeds, damp day</span><b>${pct(Pdamp.ok)}</b></div><div><span>Ember comes</span><b>${pct(P.ember)}</b></div><div><span>Tinder catches the ember</span><b>${pct(P.catch)}</b></div><div><span>Work for an ember</span><b>${P.minutes ? P.minutes + ' min' : '–'}</b></div><div><span>Lasts</span><b>${P.lasts ? P.lasts + ' tries' : '–'}</b></div><div><span>Making it takes</span><b>${dur(Math.ceil(stepDays(d) * 3))}</b></div></div>
    <p class="note">Judged for ${who ? esc(nameOf(R, who)) + ', the best hand at fire (skill ' + pct(sk) + ')' : 'nobody'}. Practice makes every try better.</p>
    ${P.why.length ? `<ul class="mkWhy">${P.why.map(w => `<li>${esc(w)}</li>`).join('')}</ul>` : '<p class="note" style="color:var(--good)">Nothing obvious is wrong with it.</p>'}
    <button class="primary" id="mkMake" style="width:100%;min-height:46px;margin-top:10px">Make it (version ${d.ver})</button><p class="note" id="mkMsg"></p>`) + `</div>`;
  el.innerHTML = h;
  el.querySelectorAll('[data-mc]').forEach(x => x.onclick = () => { ui.mk.concept = x.dataset.mc; renderMake(); });
  el.querySelectorAll('[data-mr]').forEach(x => x.onclick = () => { const p = d.parts[x.dataset.mr]; p.k = x.dataset.mk || null; p.sp = x.dataset.ms || null; p.steps = p.k ? p.steps.filter(s => prepOn(PREP[s], p.k)) : []; renderMake(); });
  el.querySelectorAll('[data-mkk]').forEach(x => x.onclick = () => { const D = b.designs[x.dataset.mkk]; D.keep = Math.max(0, Math.min(20, (D.keep || 0) + +x.dataset.d)); renderMake(); });
  el.querySelectorAll('[data-mp]').forEach(x => x.onclick = () => { const p = d.parts[x.dataset.mp], s = x.dataset.mx; p.steps = p.steps.includes(s) ? p.steps.filter(y => y !== s) : p.steps.concat(s); renderMake(); });
  el.querySelectorAll('[data-mt]').forEach(x => x.onclick = () => { const k = b.kits.find(y => y.id === x.dataset.mt); if (!k) return; k.lastTry = R.day; const r = tryKit(R, b, k); toast(r.text); renderMake(); });
  $('mkMake').onclick = () => { const why = startMaking(R, b, d); if (why) { $('mkMsg').textContent = why; return; } d.locked = true; renderMake(); };
}
// the box at the top of "Around the fire": the ways back to fire, and the ideas people have seen happen
function fireBoxHtml(b) {
  const pc = proposableConcepts(b).filter(k => CONCEPTS[k].goal !== 'tool'), ideas = mkIdeas(b), o = oldClan(R), out = !b.fire.lit, made = !!b.known.fireMadeBy;
  if (made && !pc.length) return ideas.length ? `<div class="council"><div class="clab"><span>Making fire</span><b>you can</b></div><button id="cMake" style="width:100%;margin-top:6px">Open the making bench</button></div>` : '';
  let h = `<div class="council cFire"><div class="clab"><span>${out ? 'Get fire back' : 'Fire is burning'}</span><b>${out ? 'no fire' : made ? 'you can make it' : 'keep it alive'}</b></div>`;
  if (out) {
    if (o) { const why = errandBlock(R, b); h += `<p class="try"><b>Ask the old clan.</b> ${o.fire ? `${errandDays(R, b, o)} days there and back, with food as a gift. ${o.fed < .6 ? 'The drought makes them stingy.' : ''}` : 'They have no fire either.'} ${b.errand ? `<i>On the way: back ${dur(Math.max(0, b.errand.back - R.day))} from now.</i>` : why ? `<small>(${esc(why)})</small>` : `<a href="#" id="cErrand">Send two people</a>`}</p>`; }
    const lit = R.fires && R.fires.length ? R.fires.map(f => f.idx).sort((x, y) => dist(R, b.camp, x) - dist(R, b.camp, y))[0] : -1;
    h += `<p class="try"><b>Fire from the sky.</b> ${lit >= 0 ? `Something is burning ${Math.round(dist(R, b.camp, lit))} tiles to the ${dirName(R, b.camp, lit)}. Right-click it to carry fire home.` : 'Lightning sometimes sets the woods alight on hot summer days. Watch for smoke.'}</p>`;
  } else if (!made) h += `<p class="note">Keep it fed, and keep it out of the rain: if it dies, you are back to wet ashes. Nobody knows yet how to make fire.</p>`;
  if (!made) h += `<p class="try"><b>Keep your eyes open at work.</b> ${(b.mkFound || []).length ? '' : 'People who knap stone, bore holes and shape wood may see something strange. Put someone to making things.'}</p>`;
  h += pc.map(k => `<p class="try">${esc(ACCIDENTS[k] ? ACCIDENTS[k].q : CONCEPTS[k].name)} <a href="#" data-cc="${k}">Talk it over</a> <small>(${(b.mkIdeas || []).length ? '1 topic' : 'at once'})</small></p>`).join('');
  if (ideas.length) h += `<button id="cMake" class="primary" style="width:100%;margin-top:6px">Open the making bench</button>`;
  return h + '</div>';
}

function toolProfileHtml(b, d, who, sk) {
  const P = toolProfile(R, b, d, sk), caps = Object.entries(P.caps || {}).filter(([c]) => CAP_WORD[c]).sort((x, y) => y[1] - x[1]);
  const bar = v => `<span class="mkBar"><i style="width:${v}%"></i></span>`;
  let h = caps.length ? `<div class="mkProf">${caps.map(([c, v]) => `<div><span>${esc(CAP_WORD[c].charAt(0).toUpperCase() + CAP_WORD[c].slice(1))}${(typeof knowsUse === 'function' && !knowsUse(b, c)) ? ' <small>(nobody uses it for that yet)</small>' : ''}</span>${bar(v)}<b>${v}</b></div>`).join('')}
    <div><span>Lasts</span><b>${P.life ? 'about ' + P.life + ' days of use' : '–'}</b></div>${P.weak ? `<div><span>Gives way first</span><b>${esc(P.weak)}</b></div>` : ''}<div><span>Making it takes</span><b>${dur(Math.max(1, Math.ceil(stepDays(d) * 2)))}</b></div></div>` : '<p class="note">It would not be good for anything yet.</p>';
  h += `<p class="note">Judged for ${who ? esc(nameOf(R, who)) + ', the best hands for it (skill ' + pct(sk) + ')' : 'nobody'}. Practice makes every one better.</p>`;
  const why = (P.why || []).concat(P.flaws || []), notes = P.notes || [];
  h += why.length ? `<ul class="mkWhy">${why.map(w => `<li>${esc(w)}</li>`).join('')}</ul>` : '<p class="note" style="color:var(--good)">Nothing obvious is wrong with it.</p>';
  if (notes.length) h += notes.map(n => `<p class="note">${esc(n)}</p>`).join('');
  return h + `<button class="primary" id="mkMake" style="width:100%;min-height:46px;margin-top:10px">Make it (version ${d.ver})</button><p class="note" id="mkMsg"></p>`;
}
// the council box for tools: what people saw at work, waiting to be talked over
function toolBoxHtml(b) {
  const pc = typeof toolIdeas === 'function' ? toolIdeas(b) : []; if (!pc.length) return '';
  return `<div class="council cFire"><div class="clab"><span>Seen at work</span><b>${pc.length} idea${pc.length > 1 ? 's' : ''}</b></div>` + pc.map(k => `<p class="try">${esc(TOOL_SEEN[k].q)} <a href="#" data-cc="${k}">Talk it over</a> <small>(${(b.mkIdeas || []).length ? '1 topic' : 'at once'})</small></p>`).join('') + '</div>';
}
