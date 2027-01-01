// ---------------------------------------------------------------- resources at a glance (top bar) and the Resources page
const TIER_NAME = ['', 'as found', 'prepared', 'made'];
function resNums(b) {
  const A = b.flow || {}, P = FOOD_PER_DAY * TICKS_PER_DAY, pop = Math.max(1, b.people.length), need = b.people.length * FOOD_PER_DAY * (R.T < 5 && !b.fire.lit ? 1.25 : 1), foodDays = b.foodC / (pop * FOOD_PER_DAY); // in ticks, like every duration (see dur)
  const W = waterState(R, b), fh = fuelHeld(b), fn = fuelNeed(R, b), fw = fuelWet(b), fuelDays = fuelGood(b) / fn; // wet wood gives less than half the heat
  const bk = Object.keys(b.items).filter(k => (b.items[k] || 0) >= 1 && ['build', 'stone', 'fibre', 'animal'].includes(resOf(b, k)[0]));
  // a building in hand: how much of what it still takes is here. Else the wish list. What nobody asked for does not fill the bar
  const B = b.shBuild, s = B && sbById(b, B.uid), takes = s ? sbNeed(s.todo) : {}, lack = s ? sbLack(b, s.todo) : {}, forB = Object.keys(lack).length > 0, ask = forB ? takes : Object.fromEntries(Object.keys(b.wish || {}).filter(k => ['build', 'stone', 'fibre', 'animal'].includes(resOf(b, k)[0])).map(k => [k, b.wish[k] || 0]));
  const bWant = Object.values(ask).reduce((a, n) => a + n, 0), bHeld = bWant ? Object.keys(ask).reduce((a, k) => a + Math.min(ask[k], Math.floor(sbHave(b, k))), 0) : bk.reduce((a, k) => a + Math.floor(b.items[k]), 0);
  const missing = Object.keys(lack).map(k => sbCount(b, k, lack[k])).join(', ');
  const health = b.people.reduce((a, p) => a + Math.max(0, Math.min(1, p.health)), 0) / pop;
  return { A, P, pop, need, foodDays, W, fh, fw, fn, fuelDays, bk, bHeld, bWant, missing, health };
}
const pct = v => Math.round(Math.max(0, Math.min(1, v)) * 100);
const barCol = v => v > .66 ? 'var(--good)' : v > .33 ? 'var(--fire)' : 'var(--bad)';
function refreshResBar() {
  const el = $('resBar'), b = R && R.band; if (!el) return; if (!b || b.gone) { el.innerHTML = ''; return; }
  const N = resNums(b), A = N.A, por = v => fmt(v / FOOD_PER_DAY, 1);
  const wetTip = N.fw >= 1 ? `\nWet wood: ${fmt(N.fw)} branches' worth. It smokes and gives less than half the heat.\nIt dries beside the fire and in fair weather. A tight roof keeps rain off it.` : '';
  const items = [
    ['food', 'meat', 'Food', Math.min(1, N.foodDays / 16) * (b.fed < 1 ? b.fed : 1), N.foodDays < 9 ? (b.fed < 1 ? 'hungry' : 'today only') : dur(N.foodDays).replace('about ', ''),
      `Food: enough for ${dur(N.foodDays)} (${fmt(b.fed * 100)}% fed today).\nEach day the band needs ${por(N.need)} portions (one portion feeds one person a day).\nFound: ${por(A.found || 0)} · eaten: ${por(A.eaten || 0)} · rotted: ${por(A.spoil || 0)} a day.`],
    ['water', 'drop', 'Clean water', N.W.v, N.W.d > 10 ? 'none near' : N.W.muddy ? 'muddy' : N.W.d <= 3 ? 'close by' : 'a walk',
      `Water: ${N.W.what}.${N.W.muddy ? '\nBog water is muddy: running water is cleaner.' : ''}${N.W.d > 3 ? '\nFetching it eats into the working day.' : ''}${N.W.thirst > .05 ? `\nThe band is thirsty (${fmt(N.W.thirst * 100)}%).` : ''}`],
    ['fuel', 'flame', 'Firewood', b.fire.lit ? Math.min(1, N.fuelDays / 54) : Math.min(1, N.fh / 30), b.fire.lit ? (N.fuelDays < 6 ? 'running out' : N.fw > N.fh * .6 ? 'mostly wet' : dur(N.fuelDays).replace('about ', '')) : `no fire · ${fmt(N.fh)}`,
      b.fire.lit ? `Firewood: ${fmt(N.fh)} branches' worth (a log counts as 20), enough for ${dur(N.fuelDays)}.\nThe fire eats ${fmt(N.fn * TICKS_PER_DAY)} a day${seasonOf(R) === 3 ? ' (winter: twice as much)' : ''}; burned lately ${fmt((A.fuel || 0) * TICKS_PER_DAY)} a day.\nIt must be fed with dry dead wood all the time, or it goes out.${wetTip}`
        : `No fire burns. ${fmt(N.fh)} branches' worth of wood is kept at camp.${wetTip}`, N.fh > 0 ? N.fw / N.fh : 0],
    ['build', 'logs', 'Materials', N.bWant ? N.bHeld / N.bWant : Math.min(1, N.bHeld / 40), `${fmt(N.bHeld)}${N.bWant ? ' / ' + fmt(N.bWant) : ''}`,
      `Building and making materials kept at camp: ${N.bk.map(k => `${fmt(Math.floor(b.items[k]))} ${itemName(k).toLowerCase()}`).join(', ') || 'none'}.${N.missing ? `\nThe building still needs ${N.missing}.` : N.bWant ? `\nThe wish list asks for ${fmt(N.bWant)} in all.` : ''}`],
    ['people', 'people', 'People', N.health, `${N.pop} · ${pct(N.health)}%`, `${N.pop} people, ${b.people.filter(p => p.age >= 12).length} adults. Average health ${pct(N.health)}%.`],
  ];
  const sig = items.map(x => x[0] + pct(x[3]) + x[4] + x[5] + pct(x[6] || 0)).join('|'); if (el.dataset.sig === sig) return; el.dataset.sig = sig;
  el.innerHTML = items.map(([k, ic, name, v, txt, tip, wet]) => `<button class="rb" data-r="${k}" title="${esc(tip)}"><span class="ri">${gi(ic)}</span><span class="rn">${name}</span><span class="rbar"><i style="width:${pct(v)}%;background:${barCol(v)}${wet > .02 ? `;background:linear-gradient(90deg,${barCol(v)} ${pct(1 - wet)}%,#5f9ac4 ${pct(1 - wet)}%)` : ''}"></i></span><b>${esc(txt)}</b></button>`).join('');
  el.querySelectorAll('.rb').forEach(x => x.onclick = () => { if (x.dataset.r === 'people') return openWin('wPeople'); openWin('wStores', true); const s = document.querySelector(`#bRes [data-c="${x.dataset.r === 'water' || x.dataset.r === 'people' ? 'daily' : x.dataset.r}"]`); if (s) s.scrollIntoView({ block: 'start', behavior: 'smooth' }); });
}
// the Resources page: daily needs first, then every stored thing by category and tier
function resPageHtml(b) {
  const N = resNums(b), A = N.A, rate = (v0) => (v => v >= .05 ? fmt(v, v < 1 ? 1 : 0) : v > 0 ? '<0.1' : '0')(v0 * TICKS_PER_DAY);
  const flowCells = L => { const S = w => L.reduce((a, k) => a + ((A[w] || {})[k] || 0), 0), i = S('inn'), o = S('out'), d = i - o; return `<td class="n rin">${i > .004 ? '+' + rate(i) : ''}</td><td class="n rout">${o > .004 ? '−' + rate(o) : ''}</td><td class="n">${Math.abs(d) < .01 ? '<span class="rst">=</span>' : d > 0 ? '<span class="rup">▲</span>' : '<span class="rdn">▼</span>'}</td>`; };
  const flowCell = k => flowCells([k]), tier = t => `<span class="tier t${t}" title="${TIER_NAME[t]}">${'●'.repeat(t)}${'○'.repeat(3 - t)}</span>`;
  let h = `<div class="rkey"><span>${tier(1)} as found in nature</span><span>${tier(2)} prepared by hand</span><span>${tier(3)} made things</span><span class="note">+ comes in, − goes out, per day (lately)</span></div>`;
  // daily needs
  const por = v => fmt(v / FOOD_PER_DAY, 1);
  h += `<section data-c="daily"><h3>Every day</h3><table class="rtab"><tr><th></th><th>Need</th><th class="n">Have</th><th class="n">Lasts</th><th class="n">In</th><th class="n">Out</th></tr>`;
  h += `<tr><td>${gi('meat')}</td><td><b>Food</b><small>${N.pop} people need ${por(N.need)} portions a day${N.need > N.pop * FOOD_PER_DAY * 1.01 ? ' (more in the cold without a fire)' : ''}</small></td><td class="n">${fmt(b.foodC / N.P)} portions</td><td class="n">${esc(dur(N.foodDays))}</td><td class="n rin">+${por(A.found || 0)}</td><td class="n rout">−${por((A.eaten || 0) + (A.spoil || 0))}</td></tr>`;
  h += `<tr><td>${gi('drop')}</td><td><b>Clean water</b><small>${esc(N.W.what)}</small></td><td class="n">${N.W.d > 10 ? 'none' : N.W.muddy ? 'muddy' : 'clean'}</td><td class="n">${N.W.d > 10 ? 'thirst' : 'always'}</td><td></td><td></td></tr>`;
  h += `<tr><td>${gi('flame')}</td><td><b>Firewood</b><small>${b.fire.lit ? `the fire eats ${fmt(N.fn * TICKS_PER_DAY)} branches' worth a day` : 'no fire burns'}</small>${N.fw >= 1 ? `<small class="wetn">${fmt(N.fw)} branches' worth is wet</small>` : ''}</td><td class="n">${fmt(N.fh)}</td><td class="n">${b.fire.lit ? esc(dur(N.fuelDays)) : '–'}</td><td class="n rin">+${rate(((A.inn || {}).stick || 0) + 20 * ((A.inn || {}).log || 0))}</td><td class="n rout">−${rate(A.fuel || 0)}</td></tr></table></section>`;
  // everything kept, by category
  const keys = new Set([...Object.keys(b.items).filter(k => (b.items[k] || 0) >= .5), ...Object.keys(A.inn || {})]);
  for (const C of RES_CATS) {
    let rows = [];
    if (C.k === 'food') rows = Object.keys(FOODS).filter(k => (b.food[k] || 0) > 1e-7).map(k => `<tr><td><i class="sw" style="background:${FOODS[k].col}"></i></td><td>${esc(FOODS[k].name)}</td><td>${tier(k === 'seedmeal' ? 2 : 1)}</td><td class="n">${fmt(b.food[k] / N.P)} portions</td><td colspan="3" class="note">keeps ${esc(dur(1 / Math.max(.01, ((b.keep && b.keep.r) || .1) * FOODS[k].rot)))}</td></tr>`);
    const made = [...keys].filter(k => resOf(b, k)[0] === C.k && b.designs[k]); // things of one sort on one line (shelfui.js)
    for (const k of [...keys].filter(k => resOf(b, k)[0] === C.k && !b.designs[k]).sort((x, y) => resOf(b, x)[1] - resOf(b, y)[1] || (b.items[y] || 0) - (b.items[x] || 0)))
      rows.push(`<tr><td data-ic="${esc(k)}"></td><td>${esc(itemName(k))}${FUELWOOD[k] && wetN(b, k) >= 1 ? `<small class="wetn">${fmt(wetN(b, k))} wet</small>` : ''}</td><td>${tier(resOf(b, k)[1])}</td><td class="n">${fmt(Math.floor(b.items[k] || 0))}${b.wish && b.wish[k] ? `<small> / ${b.wish[k]}</small>` : ''}</td>${flowCell(k)}</tr>`);
    rows.push(...sfResRows(b, made, flowCells, tier(C.k === 'made' ? 3 : 2)));
    if (!rows.length) continue;
    h += `<section data-c="${C.k}"><h3>${C.name}</h3><table class="rtab fix"><colgroup><col class="c1"><col><col class="c3"><col class="c4"><col class="c5"><col class="c5"><col class="c7"></colgroup>${rows.join('')}</table></section>`;
  }
  return h;
}
function refreshResPage(b) {
  const el = $('bRes'); if (!el) return; const h = resPageHtml(b); if (el.dataset.h === h) return; el.dataset.h = h; el.innerHTML = h;
  el.querySelectorAll('[data-ic]').forEach(td => td.appendChild(iconCanvas(td.dataset.ic, 22))); sfResWire(el, b);
}
