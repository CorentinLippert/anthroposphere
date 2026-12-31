// ---------------------------------------------------------------- the land as your people see it, and the watchers' observatory
// lens.js decides what the band can know; this draws it. The observatory is the player's own console: they are an
// observer from another world, so it alone shows the true numbers, the records over time and the arranged events.

function lensTileHtml(R, b, i) {
  const P = placeKnow(R, b, i), Kp = KNOW.places;
  const how = P.dug ? Kp.dug : P.lived ? Kp.lived : P.feel ? Kp.feel : Kp.look;
  let h = `<h3>What your people see</h3><p class="note">This place is ${esc(how)}${P.lived ? ` (${dur(P.days).replace('about ', 'about ')} close by)` : ''}.${P.feel && !P.lived && !hasWatcher(b) ? ' Live here a while, or have a watcher among you, and they will notice how it changes.' : ''}</p><div class="lens">`;
  for (const k of TILE_READINGS) {
    const r = readTile(R, b, i, k); if (!r) continue;
    if (r.hidden) { h += `<div class="lr hid"><span class="li">${r.icon}</span><span class="lw">${esc(r.hidden)}</span><span class="lm">?</span></div>`; continue; }
    h += `<div class="lr"><span class="li">${r.icon}</span><span class="lw">${esc(r.words)}${(r.extra || []).map(e => `<small>${esc(e)}</small>`).join('')}</span><span class="lm">${marksOf(r.marks, 4)}</span></div>`;
  }
  const why = climateWhy(R, i); // what the climate allows here
  return h + '</div>' + (why ? `<p class="note">${esc(why)}</p>` : '');
}

// the overlay menu: the band's own ways of looking at the land, plus the observers' instruments
function syncOverlays() {
  const b = R.band, el = $('overlay'); if (!b || !el) return;
  const mine = [['picked', 'Where food is'], ['herbC', 'Green places'], ['bioC', 'Trees'], ['soilW', 'Wet ground']];
  if ((b.fields || []).length) mine.push(['minN', 'Rich earth']); // once they have sown, they start to see which earth is rich
  const obs = [['picked', 'Food left for foragers'], ['herbC', 'Grass and herb carbon'], ['bioC', 'Tree carbon'], ['soilW', 'Soil water'], ['gw', 'Groundwater'], ['minN', 'Soil nitrogen'], ['rain', 'Rain today']];
  const sig = mine.map(m => m[0]).join(); if (el.dataset.sig === sig) return; el.dataset.sig = sig;
  el.innerHTML = `<option value="none">None</option><optgroup label="Your people">${mine.map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</optgroup><optgroup label="Observer instruments">${obs.map(([k, n]) => `<option value="x:${k}">${n}</option>`).join('')}</optgroup>`;
  el.value = [...el.options].some(o => o.value === ui.overlay) ? ui.overlay : 'none'; ui.overlay = el.value;
}

// ---------------------------------------------------------------- charts
const HUB_COL = ['#8fd07a', '#f2a43a', '#6fb7e8', '#d77a9a', '#c9c06a', '#a98be0'];
function chartSvg(H, series, opt = {}) {
  const W = 300, Ht = 96, pad = 4; if (H.length < 2) return '<p class="note">Not enough observations yet.</p>';
  let lo = opt.zero === false ? Infinity : 0, hi = -Infinity;
  for (const s of series) for (const r of H) { const v = s.f(r); if (isFinite(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); } }
  const span = opt.minSpan || 1e-9; if (hi - lo < span) { const m = (hi + lo) / 2; lo = opt.zero === false ? m - span / 2 : lo; hi = lo + Math.max(span, hi - lo); } if (!(hi > lo)) hi = lo + 1;
  const x = k => pad + (W - 2 * pad) * k / (H.length - 1), y = v => Ht - pad - (Ht - 2 * pad) * (v - lo) / (hi - lo);
  const lines = series.map((s, n) => `<polyline fill="none" stroke="${s.col || HUB_COL[n]}" stroke-width="1.6" points="${H.map((r, k) => `${x(k).toFixed(1)},${y(s.f(r)).toFixed(1)}`).join(' ')}"/>`).join('');
  const u = opt.unit || '', last = series.map((s, n) => `<span><i style="background:${s.col || HUB_COL[n]}"></i>${esc(s.n)} <b>${fmt(s.f(H[H.length - 1]), opt.d || 0)}${u}</b></span>`).join('');
  return `<svg viewBox="0 0 ${W} ${Ht}" preserveAspectRatio="none"><text x="${W - 2}" y="10" text-anchor="end">${fmt(hi, opt.d || 0)}${u}</text><text x="${W - 2}" y="${Ht - 3}" text-anchor="end">${fmt(lo, opt.d || 0)}${u}</text>${lines}</svg><div class="hkey">${last}</div>`;
}
function hubCard(title, H, series, opt) { return `<div class="hcard"><b>${esc(title)}</b>${chartSvg(H, series, opt)}</div>`; }
function rate(H, key, scale = 1) { // change of a running total per year, between neighbouring records
  return H.map((r, k) => { const p = H[Math.max(0, k - 1)], dd = Math.max(1, r.d - p.d); return (r[key] - p[key]) / dd * 360 * scale; });
}
function pyramidSvg(b) {
  const bins = [0, 0, 0, 0, 0, 0], nm = ['0–5', '6–11', '12–19', '20–34', '35–49', '50+'], cuts = [6, 12, 20, 35, 50];
  for (const p of b.people) bins[step5(cuts, p.age)]++;
  const mx = Math.max(1, ...bins);
  return `<div class="pyr">${bins.map((n, k) => `<div><span>${nm[k]}</span><i style="width:${n / mx * 100}%"></i><b>${n}</b></div>`).reverse().join('')}</div>`;
}

let hubTab = 'civ';
function refreshHub(force) {
  const el = $('pLedger'), A = alienInit(R), b = R.band, H = A.hist; if (!b) return;
  const tick = R.day + '|' + hubTab; if (!force && el.dataset.tick === tick) return; el.dataset.tick = tick; // redraw at most once a game day
  const tabs = [['civ', 'The species'], ['planet', 'The planet'], ['arrange', 'Arrange an event'], ['cons', 'Conservation'], ['log', 'Mission log']];
  let h = `<div class="htabs">${tabs.map(([k, n]) => `<button data-h="${k}" class="${hubTab === k ? 'on' : ''}">${n}</button>`).join('')}</div>`;
  if (hubTab === 'civ') {
    const fr = rate(H, 'fuelC', 1000), br = rate(H, 'births'), dr = rate(H, 'deaths');
    const H2 = H.map((r, k) => Object.assign({}, r, { _fuel: fr[k], _b: br[k], _d: dr[k] }));
    h += `<p class="note">Specimens of the upright species in your valley. They do not know you are watching.</p><div class="hgrid">`;
    h += `<div class="hcard"><b>Age pyramid now</b>${pyramidSvg(b)}</div>`;
    h += hubCard('Population', H, [{ n: 'all', f: r => r.pop }, { n: 'children', f: r => r.kids }, { n: 'elders', f: r => r.elders }, { n: 'neighbours', f: r => r.others }]);
    h += hubCard('Births and deaths (per year)', H2, [{ n: 'births', f: r => r._b }, { n: 'deaths', f: r => r._d }], { d: 1 });
    h += hubCard('Food stocks (days for everyone)', H, [{ n: 'stored', f: r => r.foodDays }], { d: 1 });
    h += loadsCard(b);
    h += hubCard('Energy use (kgC per day)', H2, [{ n: 'food eaten', f: r => r.eatC * 1000 }, { n: 'firewood', f: r => r._fuel / 360 }], { d: 2 });
    h += hubCard('Basic needs met', H, [{ n: 'all needs', f: r => r.needs * 100 }, { n: 'fed', f: r => r.fed * 100 }, { n: 'warm', f: r => r.warm * 100 }], { unit: '%' });
    h += hubCard('Knowledge held', H, [{ n: 'techniques', f: r => r.techs }, { n: 'skills in heads', f: r => r.skills }, { n: 'the wise', f: r => r.wise }]);
    h += hubCard('Culture', H, [{ n: 'feasts', f: r => r.feasts }, { n: 'burials', f: r => r.burials }]);
    h += hubCard('Land they have changed', H, [{ n: 'cleared or sown', f: r => r.cleared * 100 }, { n: 'fields', f: r => r.fields }], { unit: '', d: 1 });
    h += '</div>';
  } else if (hubTab === 'planet') {
    const ppm = planetPPM(planet);
    h += `<p class="note">The valley's stores and flows, and the whole planet's air. Global CO₂ is ${fmt(ppm, 1)} ppm; the specimens have not touched it yet.</p><div class="hgrid">`;
    h += hubCard('Carbon in living plants (tC)', H, [{ n: 'trees', f: r => r.bio }, { n: 'grass and herbs', f: r => r.herb }], { zero: false, minSpan: 100 });
    h += hubCard('Carbon in dead wood and soil (tC)', H, [{ n: 'dead wood', f: r => r.lit }, { n: 'soil', f: r => r.som }]);
    h += hubCard('Carbon in the air above the valley (tC)', H, [{ n: 'air', f: r => r.air }], { zero: false, minSpan: 100 });
    h += hubCard('Water cycle: soil and groundwater (mm)', H, [{ n: 'soil water', f: r => r.soilW }, { n: 'groundwater', f: r => r.gw }]);
    h += hubCard('Rain (mm per day)', H, [{ n: 'rain', f: r => r.rain }], { d: 1 });
    h += hubCard('Nitrogen ready for plants (kg)', H, [{ n: 'soil nitrogen', f: r => r.minN }]);
    h += hubCard('Climate', H, [{ n: 'valley °C', f: r => r.T }, { n: 'planet mean °C', f: r => r.globalT }], { zero: false, d: 1, minSpan: 4 });
    h += hubCard('Air CO₂ (ppm)', H, [{ n: 'planet', f: r => r.ppm }], { zero: false, d: 1, minSpan: 10 });
    h += hubCard('Forest cover', H, [{ n: 'forest', f: r => r.forest * 100 }], { unit: '%' });
    h += hubCard('Animals (kgC)', H, [{ n: 'game herds', f: r => r.herds * 1000 }, { n: 'fish', f: r => r.fish * 1000 }, { n: 'birds', f: r => (r.birds || 0) * 1000 }]);
    h += hubCard('Wildfires burning', H, [{ n: 'tiles on fire', f: r => r.fires }]);
    h += '</div>';
  } else if (hubTab === 'arrange') {
    const full = Math.floor(A.E), part = A.E - full;
    h += `<p class="note">Our rules: we watch, we do not teach. Now and then we may arrange something that looks like chance, to put a thing in front of curious eyes. The specimens still have to work it out themselves. Each event costs a charge, and too many coincidences get noticed.</p>`;
    h += `<div class="hstat"><span>Energy</span><b>${'◆'.repeat(full)}${part > .02 ? `<i style="opacity:${.25 + part * .6}">◆</i>` : ''}${'◇'.repeat(Math.max(0, NUDGE_MAX - full - (part > .02 ? 1 : 0)))}</b><small>${A.E >= NUDGE_MAX ? 'full' : `next charge in ${dur((1 - part) * NUDGE_RECHARGE)}`}</small></div>`;
    h += `<div class="hstat"><span>How much they suspect</span><b><i class="sus" style="width:${Math.min(100, A.notice / 2.4 * 100)}%"></i></b><small>beliefs so far: ${BELIEF_NAME[A.belief]}</small></div>`;
    h += `<div class="nudges">${Object.entries(NUDGES).map(([k, N]) => { const why = nudgeBlock(R, k); return `<button data-n="${k}" ${why ? 'disabled' : ''} title="${esc(why || N.why)}"><span>${gi(N.icon)}</span><b>${esc(N.name)}</b><small>${esc(N.what)}</small><small class="why">${esc(why || N.why)}</small></button>`; }).join('')}</div>`;
    if (A.used.length) h += `<p class="note">Arranged so far: ${A.used.map(u => `${gi(NUDGES[u.k].icon)} year ${Math.floor(u.d / 360) + 1}`).join(', ')}.</p>`;
  } else if (hubTab === 'cons') h += ledgerHtml();
  else h += `<div class="log">${A.reports.map(r => `<div>Y${Math.floor(r.d / 360) + 1}: ${esc(r.t)}</div>`).join('') || '<div>Nothing to report yet.</div>'}</div>`;
  const sig = h + (hubTab === 'arrange' ? A.E.toFixed(2) : ''); if (el.dataset.sig === sig) return; el.dataset.sig = sig;
  el.innerHTML = h;
  el.querySelectorAll('[data-h]').forEach(x => x.onclick = () => { hubTab = x.dataset.h; refreshHub(true); });
  el.querySelectorAll('[data-n]').forEach(x => x.onclick = () => { const m = nudge(R, x.dataset.n); toast(m || 'Arranged. Now we watch.'); ui.dirty = true; refreshPanels(true); });
}
