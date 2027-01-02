// The window that opens once the council has agreed on a building: what it looks like, what it will do for the band,
// and now and then something true from real prehistory. One press and it is gone.
// ---- what each kind of place does. The things inside decide the kind (workshop.js), never the shape or the name
const BUILT_SAYS = {
  house: 'Nothing special lies inside, so it is a home: people sleep in it.',
  barn: 'Dry grass and plants lie inside, so it is a barn. What lies under the roof stays out of the rain, and grass that stays dry does not rot.',
  wood: 'Firewood lies inside, so it is a wood store. Wood that stays dry burns without smoke.',
  larder: 'Food lies inside, so it is a food store. Under a good roof it keeps for longer.',
  smoke: 'Food hangs beside a fire, so it is a smokehouse. In the smoke, food keeps much longer.',
  store: 'Jars stand inside, so it is a store house. What lies beside a jar takes less room.',
  fire: 'A fire burns inside, so it is a fire house. Under a roof the rain cannot put it out.',
  stone: 'Stones lie inside, so it is a stone store. They are at hand for whoever makes tools.',
  make: 'Tools lie inside, so it is a workshop. The makers work better here.',
  pots: 'Clay lies inside, so it is a pottery. Those who shape it work better here.',
  farm: 'Something to dig with lies beside seed, so it is a farming house. Somebody who knows how to plant can look after it, and plots can be drawn from here.',
  hides: 'Hides lie inside, so it is a hide house. Those who work on them do it better here.',
  hunt: 'Weapons lie inside, so it is a lodge for the hunters. They hunt better when their weapons are kept dry.',
  music: 'Things that make music lie inside, so it is a song house. On evenings here, people learn songs and stories.',
  spirit: 'Bones and colours lie inside, so it is a spirit house. On evenings here, people think about what they cannot see.',
  heal: 'Healing plants lie inside, so it is a house for the healers. On evenings here, people learn about healing.' };
// ---- from real prehistory. on(d, r, J): does it have to do with this building? Ages are rounded
const BUILT_FACTS = [
  { k: 'granary', on: (d, r) => ['barn', 'larder', 'store'].includes(r), t: 'About 11,300 years ago, people at Dhra’ in Jordan built stores for wild grain. The floor was raised, so that air could pass under it and mice stayed out. They did this before anyone there farmed.' },
  { k: 'fish', on: (d, r) => ['larder', 'smoke', 'store'].includes(r), t: 'About 9,200 years ago, people at Norje Sunnansund in Sweden fermented large amounts of fish to keep it, without any salt. Some 200,000 fish bones were found there.' },
  { k: 'fire', on: (d, r) => ['fire', 'smoke', 'wood'].includes(r) || (d.fits || []).some(x => fitIs(x, 'hearth')), t: 'At Barnham in England, people made fire about 400,000 years ago by striking pyrite on flint. It is the oldest fire-making found so far.' },
  { k: 'spears', on: (d, r) => r === 'hunt', t: 'At Schöningen in Germany, hunters left wooden spears beside a lake about 200,000 years ago. They had hunted more than 50 horses there.' },
  { k: 'needles', on: (d, r) => r === 'hides', t: 'The oldest needles with an eye come from Denisova Cave in Siberia. They are about 40,000 years old.' },
  { k: 'pots', on: (d, r) => r === 'pots', t: 'The oldest known pots come from Xianrendong Cave in China. They are about 20,000 years old, thousands of years older than farming.' },
  { k: 'ochre', on: (d, r) => r === 'spirit' || r === 'make' || r === 'stone', t: 'At Blombos Cave in South Africa, people mixed paint in two big sea shells about 100,000 years ago: red ochre, charcoal and crushed seal bone.' },
  { k: 'flute', on: (d, r) => r === 'music', t: 'A flute from Hohle Fels cave in Germany is about 40,000 years old. It is made of a vulture’s wing bone and has five finger holes.' },
  { k: 'ephedra', on: (d, r) => r === 'heal', t: 'About 15,000 years ago, people at Taforalt in Morocco buried a young man with ephedra, a plant that can slow bleeding.' },
  { k: 'cord', on: d => d.parts.some(p => p.k === 'tie'), t: 'Neanderthals already twisted cord. A piece found at Abri du Maras in France is more than 40,000 years old: three strands of inner bark, twisted together.' },
  { k: 'logs', on: d => d.parts.some(p => p.k === 'log' || p.k === 'ridge'), t: 'The oldest known wooden structure is at Kalambo Falls in Zambia: two logs, notched to fit together, about 476,000 years ago. That is before our own species existed.' },
  { k: 'beds', on: (d, r, J) => J.places > 0, t: 'At Border Cave in South Africa, people slept on beds of grass about 200,000 years ago. They laid the grass on ash, which may have kept crawling insects away.' },
  { k: 'huts', on: d => builtCov(d, ['grass', 'stick', 'reed']), t: 'About 23,000 years ago, people lived in brush huts beside the Sea of Galilee. They slept on grass, laid out around a fire in the middle.' },
  { k: 'mammoth', on: (d, r, J) => J.places > 0, t: 'People also built with bones. At Mezhyrich in Ukraine, they made shelters of mammoth bones about 18,000 years ago.' },
  { k: 'starcarr', on: (d, r, J) => J.places > 0, t: 'One of the oldest houses in Britain stood at Star Carr more than 10,000 years ago. It was round, 3.5 metres wide, with a soft floor of reeds.' }];
const builtCov = (d, L) => Object.values(d.cov || {}).some(l => l.some(m => L.includes(m)));
// a fact nobody has read yet in this game that has to do with the building, or none
function builtFact(b, d, r, J) { const seen = b.facts = b.facts || [], F = BUILT_FACTS.find(f => !seen.includes(f.k) && f.on(d, r, J)); if (F) seen.push(F.k); return F; }
// ---- when it opens: right after they agree, or as soon as nothing else is in the way
const builtBusy = () => !!document.querySelector('.modal.on') || ['planet', 'dusk'].some(id => $(id) && $(id).classList.contains('on'));
function builtWatch(now) {
  const b = R && R.band; if (!b || b.gone || !b.agreed || !b.agreed.length || ui.place || (!now && builtBusy())) return;
  const d = shDesigns(b).find(x => x.id === b.agreed[0]); b.agreed.shift(); if (!d || shState(d) !== 'yes') return builtWatch(now); openBuilt(d); }
function openBuilt(d) {
  const b = R.band, J = shJudge(d, b.caps), r = planRole(d.fits), { need } = shCost(d, b.caps), F = builtFact(b, d, r, J), pc = v => Math.round(v * 100);
  if (!ui.built) ui.wasSpeedB = ui.speed; ui.built = { d, J, rot: .6 }; setSpeed(0); ui.theme = themeOf(d.fits);
  $('builtT').textContent = planName(d); $('builtK').textContent = d.name ? ROLES[r].name : ''; $('builtS').textContent = `The council agreed. ${d.who} thought it up.`;
  const says = [r === 'house' && !J.places ? 'It is only a frame for now. With more cover, people could sleep in it.' : BUILT_SAYS[r]];
  if (J.places) says.push(J.places === 1 ? 'One person can sleep here.' : `${J.places} people can sleep here.`);
  says.push(J.rain >= .995 ? 'No rain comes in.' : J.rain >= .3 ? `It keeps out ${pc(J.rain)}% of the rain.` : 'Rain comes in.'); if (J.windIn > .3) says.push('The wind can blow in at the open side, so turn that side away from it.');
  $('builtL').innerHTML = says.map(s => `<li>${esc(s)}</li>`).join('');
  const nd = $('builtN'); nd.innerHTML = ''; for (const k in need) { if (!need[k]) continue; const it = k === 'tie' ? shTieItem(b) || 'sinew' : k, el = document.createElement('span'); el.className = 'shn'; el.title = itemName(it); el.appendChild(iconCanvas(it, 26)); el.insertAdjacentHTML('beforeend', `<b>${k === 'tie' ? Math.ceil(need.tie / 3) : Math.ceil(need[k])}</b>`); nd.appendChild(el); }
  $('builtF').hidden = !F; $('builtFT').textContent = F ? F.t : ''; $('builtNo').textContent = b.agreed.length ? 'Show the next one' : 'Later';
  $('built').classList.add('on'); $('built').scrollTop = 0; builtAnim(); }
// the building, turning slowly
function builtAnim() { const B = ui.built; if (!B || !$('built').classList.contains('on')) return; const cv = $('builtC'), W = cv.parentNode.clientWidth, H = Math.round(Math.min(W * .5, innerHeight * .34)), now = performance.now();
  if (B.id && B.id !== builtAnim.id) return; if (!B.id) B.id = builtAnim.id = {}; const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!B.t || now - B.t > 45) { B.rot += B.t && !still ? Math.min(.1, (now - B.t) / 1000) * .35 : 0; B.t = now; const was = ui.sh; ui.sh = { id: B.d.id, J: B.J, mode: '', drag: null, rot: B.rot, pitch: .4 }; try { svDraw(shCv(cv, W, H), { rot: B.rot, pitch: .4, zoom: svFit(B.d) }, W, H, true, 0); } finally { ui.sh = was; } }
  if (!still) requestAnimationFrame(builtAnim); }
function closeBuilt() { if (!ui.built) return; $('built').classList.remove('on'); ui.built = null; setSpeed(ui.wasSpeedB || 0); refreshPanels(true); }
$('builtNo').onclick = () => { closeBuilt(); builtWatch(true); };
$('builtGo').onclick = () => { const d = ui.built.d; closeBuilt(); if ($('lab').classList.contains('on')) closeLab(); startPlacing(d); };
$('built').onclick = e => { if (e.target === $('built')) $('builtNo').onclick(); }; // a press beside it closes it too
addEventListener('keydown', e => { if (e.key === 'Escape' && ui.built) { e.stopImmediatePropagation(); $('builtNo').onclick(); } }, true);
