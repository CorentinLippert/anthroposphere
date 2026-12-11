// ------------------------------------------------------------- the making bench (UI): fill a concept's roles with real pieces
function mkIdeas(b) { return (b.mkIdeas || []).filter(k => CONCEPTS[k]); }
function openMake(concept) { if (!R) return; const b = R.band; if (!$('mk').classList.contains('on')) { ui.wasSpeedM = ui.speed; setSpeed(0); }
  ui.mk = ui.mk || {}; const ideas = mkIdeas(b); if (concept) ui.mk.concept = concept; if (!ideas.includes(ui.mk.concept)) ui.mk.concept = ideas[0];
  $('mk').classList.add('on'); renderMake(); }
function closeMake() { $('mk').classList.remove('on'); setSpeed(ui.wasSpeedM || 1); refreshPanels(true); }
function mkDesign(b) { const c = ui.mk.concept; if (!c) return null; let d = (b.mkDesigns || []).filter(x => x.concept === c && !x.locked).pop();
  if (!d) { const last = (b.mkDesigns || []).filter(x => x.concept === c).pop(); d = newDesign(b, c); if (last) { for (const r in d.parts) d.parts[r] = JSON.parse(JSON.stringify(last.parts[r])); return d; } for (const r in d.parts) { const ch = choicesFor(b, CONCEPTS[c].roles[r]); if (ch.length) { d.parts[r].k = ch[0].k; d.parts[r].sp = ch[0].sp; } } } return d; }
const pct = x => Math.round(x * 100) + '%';
function renderMake() {
  const b = R.band, ideas = mkIdeas(b), el = $('mkBody'); lotsSync(R, b); // pieces brought in today show at once
  if (!ideas.length) { el.innerHTML = `<p class="note" style="padding:18px">Nothing to work on yet. When someone stumbles on a way to make fire and the band talks it over, you can build it here from real pieces.</p>`; return; }
  const d = mkDesign(b), C = CONCEPTS[d.concept], who = fireMaker(b), sk = who ? skillOf(who, 'fire') : 0;
  const P = designProfile(R, b, d, sk); const Pdamp = (() => { const keep = R.rainToday; R.rainToday = 9; const x = designProfile(R, b, d, sk); R.rainToday = keep; return x; })();
  let h = `<div class="lcol"><h3>Ideas the band agreed on</h3><div class="verbs">${ideas.map(k => `<button class="chip${k === d.concept ? ' on' : ''}" data-mc="${k}">${esc(CONCEPTS[k].short)}</button>`).join('')}</div>
    <p class="note">${esc(C.name)}. Version ${d.ver}.</p>
    <h3 style="margin-top:14px">Kits your people have made</h3>${(b.kits || []).length ? b.kits.map(k => { const kp = judgeKit(b, k.concept, k.parts, sk, R.rainToday > 4); return `<div class="mkKit"><b>${esc(CONCEPTS[k.concept].short)} v${k.ver}</b> <small>${k.used} of ${kp.lasts} uses · about ${pct(kp.ok)} a try today${k.fires ? ` · ${k.fires} fires made` : ''}</small><button data-mt="${k.id}" ${k.lastTry === R.day || b.fire.lit ? 'disabled' : ''}>${b.fire.lit ? 'Fire is lit' : k.lastTry === R.day ? 'Tried today' : 'Try it now'}</button></div>`; }).join('') : '<p class="note">None yet.</p>'}
    ${(b.making || []).map(m => `<p class="note">Being made: ${esc(CONCEPTS[(b.mkDesigns.find(x => x.id === m.did) || {}).concept || 'handDrill'].short)}, ${dur(m.left)} left.</p>`).join('')}
    <h3 style="margin-top:14px">What happened</h3>${(b.fireLog || []).slice(0, 6).map(f => `<p class="note" style="${f.ok ? 'color:var(--good)' : ''}">${esc(f.text)}</p>`).join('') || '<p class="note">No tries yet.</p>'}</div>`;
  h += `<div class="lcol">`;
  for (const r in C.roles) { const role = C.roles[r], part = d.parts[r], ch = choicesFor(b, role);
    h += `<div class="mkRole"><h3>${esc(role.name)}</h3>${ch.length ? `<div class="verbs">${ch.map(c => `<button class="chip${c.k === part.k && c.sp === part.sp ? ' on' : ''}" data-mr="${r}" data-mk="${c.k}" data-ms="${c.sp}" title="${esc(c.k.startsWith('f:') ? '' : [qWord(c.k, c.q), PIECES[c.k] && PIECES[c.k].wooden ? dryWord(c.dry) : ''].filter(Boolean).join(', '))}">${esc(c.label)} <small>${Math.floor(c.n)}${c.k.startsWith('f:') ? '' : ' · ' + [qWord(c.k, c.q), PIECES[c.k] && PIECES[c.k].wooden ? dryWord(c.dry) : ''].filter(Boolean).join(', ')}</small></button>`).join('')}</div>` : `<p class="note">Nothing on hand fits: ${esc(role.from.map(pieceName).join(', ').toLowerCase())}. Ask the gatherers for it.</p>`}`;
    const W = part.sp && WOODS[part.sp]; if (W) h += `<p class="note">${esc(W.note)}</p>`;
    const steps = role.steps.filter(s => PREP[s] && (!part.k || PREP[s].on.includes(part.k)));
    if (steps.length) h += `<div class="verbs">${steps.map(s => { const why = prepBlock(b, s), on = part.steps.includes(s); return `<button class="chip${on ? ' on' : ''}" data-mp="${r}" data-mx="${s}" ${why && !on ? 'disabled' : ''} title="${esc(why)}">${on ? '✓ ' : ''}${esc(PREP[s].name)}${why ? ` <small>(${esc(why)})</small>` : ''}</button>`; }).join('')}</div>`;
    h += `</div>`; }
  h += `</div><div class="lcol"><h3>How it would work</h3>
    <div class="mkProf"><div><span>A try succeeds, dry day</span><b>${pct(P.ok)}</b></div><div><span>A try succeeds, damp day</span><b>${pct(Pdamp.ok)}</b></div><div><span>Ember comes</span><b>${pct(P.ember)}</b></div><div><span>Tinder catches the ember</span><b>${pct(P.catch)}</b></div><div><span>Work for an ember</span><b>${P.minutes ? P.minutes + ' min' : '–'}</b></div><div><span>Lasts</span><b>${P.lasts ? P.lasts + ' tries' : '–'}</b></div><div><span>Making it takes</span><b>${dur(Math.ceil(stepDays(d) * 3))}</b></div></div>
    <p class="note">Judged for ${who ? esc(nameOf(R, who)) + ', the best hand at fire (skill ' + pct(sk) + ')' : 'nobody'}. Practice makes every try better.</p>
    ${P.why.length ? `<ul class="mkWhy">${P.why.map(w => `<li>${esc(w)}</li>`).join('')}</ul>` : '<p class="note" style="color:var(--good)">Nothing obvious is wrong with it.</p>'}
    <button class="primary" id="mkMake" style="width:100%;min-height:46px;margin-top:10px">Make it (version ${d.ver})</button><p class="note" id="mkMsg"></p></div>`;
  el.innerHTML = h;
  el.querySelectorAll('[data-mc]').forEach(x => x.onclick = () => { ui.mk.concept = x.dataset.mc; renderMake(); });
  el.querySelectorAll('[data-mr]').forEach(x => x.onclick = () => { const p = d.parts[x.dataset.mr]; p.k = x.dataset.mk; p.sp = x.dataset.ms; p.steps = p.steps.filter(s => PREP[s].on.includes(p.k)); renderMake(); });
  el.querySelectorAll('[data-mp]').forEach(x => x.onclick = () => { const p = d.parts[x.dataset.mp], s = x.dataset.mx; p.steps = p.steps.includes(s) ? p.steps.filter(y => y !== s) : p.steps.concat(s); renderMake(); });
  el.querySelectorAll('[data-mt]').forEach(x => x.onclick = () => { const k = b.kits.find(y => y.id === x.dataset.mt); if (!k) return; k.lastTry = R.day; const r = tryKit(R, b, k); toast(r.text); renderMake(); });
  $('mkMake').onclick = () => { const why = startMaking(R, b, d); if (why) { $('mkMsg').textContent = why; return; } d.locked = true; renderMake(); };
}
// the box at the top of "Around the fire": the ways back to fire, and the ideas people have seen happen
function fireBoxHtml(b) {
  const pc = proposableConcepts(b), ideas = mkIdeas(b), o = oldClan(R), out = !b.fire.lit, made = !!b.known.fireMadeBy;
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
