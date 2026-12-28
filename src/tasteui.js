// ------------------------------------------------------------- can we eat it? Who tries, and how carefully (rules: taste.js)
const TS_DOES = { watch: 'is watching which animals eat it.', lips: 'has touched it to the lips.', bite: 'has eaten one small bite.', eat: 'has eaten a handful.', meat: 'has rubbed it into a piece of meat, and laid a plain piece beside it.' };
const tsWell = p => p.health > .8 ? 'strong and well' : p.health > .5 ? 'a little weak' : 'weak or ill';
function openTaste(f) { const b = R && R.band; if (!b || !b.finds[f] || !TASTE[f]) return; const was = $('ts').classList.contains('on') ? ui.ts.speed : ui.speed, busy = new Set((b.tasting || []).map(x => x.pid)), p = tsFolk(b).find(q => !busy.has(q.id));
  ui.ts = { f, pid: p ? p.id : null, speed: was }; setSpeed(0); $('ts').classList.add('on'); renderTaste(); $('tsClose').focus(); }
function closeTaste() { if (!$('ts').classList.contains('on')) return; $('ts').classList.remove('on'); setSpeed(ui.ts.speed || 1); refreshFinds(true); }
function renderTaste() {
  const b = R.band, { f, pid } = ui.ts, e = b.finds[f], F = FINDS[f], run = tsRun(b, f), p = b.people.find(q => q.id === pid), L = e.tried || [], el = $('tsBody'), sx = (el.querySelector('.tsfolk') || {}).scrollLeft || 0;
  $('tsT').textContent = F.look;
  let h = `<div class="tstop"><i data-ic="f:${f}" data-s="84"></i>${L.length ? `<ul>${L.map(x => `<li class="${x.r}"><b>${esc(x.who)}:</b> ${esc(x.t)}</li>`).join('')}</ul>` : `<p>${F.food ? 'Nobody knows if it is food or poison.' : 'Nobody knows what it is good for.'} Somebody can try, while the others watch what happens.</p>`}</div>`;
  if (e.known) h += `<p style="color:var(--good)">${esc(F.use)}</p><p class="note">Whoever found out shows the others at the gatherings.</p>`;
  else if (run) h += `<div class="tsrun"><i data-face="${run.pid}"></i><p><b>${esc(run.who)}</b> ${TS_DOES[run.w]} The others wait and see what happens.</p></div>`;
  else { h += `<h3>Who tries it?</h3><div class="tsfolk">${tsFolk(b).map(q => `<button data-p="${q.id}" class="${q.id === pid ? 'on' : ''}" aria-pressed="${q.id === pid}"><i data-face="${q.id}"></i><b>${esc(nameOf(R, q))}</b><small>${tsWell(q)}</small></button>`).join('')}</div><h3>How carefully?</h3><div class="tsways">${tsWays(f).map(w => { const why = tsCan(R, b, f, w, p); return `<button data-w="${w}" class="${w === 'eat' ? 'r3' : ''}"${why ? ' disabled' : ''}><b>${TASTE_WAYS[w].name}</b><small>${why ? esc(why) : TASTE_WAYS[w].risk}</small></button>`; }).join('')}</div>`;
    if (F.food) h += `<p><button id="tsShun">${e.shun ? 'Let them pick it again' : 'Tell everyone to leave it alone'}</button></p>`; }
  el.innerHTML = h; icons(el); el.querySelectorAll('[data-face]').forEach(x => { const q = b.people.find(q => q.id == x.dataset.face); if (q) x.appendChild(faceCanvas(q, 48)); }); if (el.querySelector('.tsfolk')) el.querySelector('.tsfolk').scrollLeft = sx;
  el.querySelectorAll('[data-p]').forEach(x => x.onclick = () => { const q = b.people.find(q => q.id == x.dataset.p); ui.ts.pid = q && q.id; renderTaste(); });
  el.querySelectorAll('[data-w]').forEach(x => x.onclick = () => { const r = tsStart(R, b, f, x.dataset.w, ui.ts.pid); if (!r.ok) return toast(r.why); closeTaste(); toast(`${r.x.who} ${TS_DOES[r.x.w]} The others wait and see what happens.`); });
  if ($('tsShun')) $('tsShun').onclick = () => { e.shun = !e.shun; renderTaste(); };
}
tsTell = () => { const m = R.msgs[0]; if (m) toast(m.t); };
$('tsClose').onclick = closeTaste; $('ts').addEventListener('pointerdown', e => { if (e.target === $('ts')) closeTaste(); }); addEventListener('keydown', e => { if (e.key === 'Escape') closeTaste(); });
