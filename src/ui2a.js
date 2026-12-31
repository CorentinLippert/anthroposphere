{
'use strict';
const $ = id => document.getElementById(id);
const fmt = (v, d = 0) => (v == null || !isFinite(v)) ? '–' : Number(v).toLocaleString('en-GB', { minimumFractionDigits: d, maximumFractionDigits: d });
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
let planet = makePlanet(20261206), R = null, selCell = suggestCell(planet);
const ui = { tool: 'inspect', overlay: 'none', speed: 1, sel: -1, placing: null, dirty: true, acc: 0, last: 0, hover: -1, panelT: 0 };
const cam = { x: 0, y: 0, z: 14 };
const SPEEDS = [0, .2, .6, 2.4]; // world ticks per second: at 1x a day (18 ticks) lasts a minute and a half

// ------------------------------------------------------------- planet view
const pcan = $('pcan');
// a piece of the world map as a picture, res points for each square
function planetPaint(x0, y0, vw, vh, res) {
  const IW = Math.round(vw * res), IH = Math.round(vh * res), oc = document.createElement('canvas'); oc.width = IW; oc.height = IH;
    const peak = (x, y) => Math.pow(1 - Math.abs(2 * fbm(x * 1.15, y * 1.25, planet.seed + 71, 4) - 1), 2);
    const og = oc.getContext('2d'), im = og.createImageData(IW, IH);
    for (let py = 0; py < IH; py++) for (let px = 0; px < IW; px++) {
      const x = ((x0 + px / res) % planet.W + planet.W) % planet.W, y = y0 + py / res, e = planetElev(x, y, planet.seed), c = planet.cells[Math.min(planet.H - 1, y | 0) * planet.W + Math.min(planet.W - 1, x | 0)];
      const lat = y / planet.H * 2 - 1; let col, mh = 0, mn = 0;
      if (Math.abs(lat) > .87) col = [232, 240, 244];
      else if (e <= .5) { const d = clamp((.5 - e) * 5, 0, 1); col = mix([52, 112, 160], [16, 44, 84], d); }
      else {
        const L = landAt(x, y, planet.seed, e); // the same reckoning the regions are made from
        col = mix(mix([150, 170, 90], [40, 104, 52], L.tree), mix([214, 190, 128], [190, 160, 100], hash2(px, py, 2) * .5), L.arid);
        col = mix(col, [170, 178, 160], L.chill); const hl = clamp((e - .62) * 4, 0, 1); col = mix(col, [120, 110, 95], hl * .6);
        const m = mountAt(x, y, planet.seed, e); if (m > 0) { const pk = peak(x, y) * m; mh = pk; mn = m * peak(x - .1, y - .1); col = mix(col, mix([126, 118, 104], [104, 98, 92], hash2(px, py, 3)), clamp(m * 1.3 - .1, 0, .8)); col = mix(col, [238, 242, 246], clamp((pk - .74 + clamp((8 - L.T) * .015, -.14, .25)) * 3, 0, .85)); } } // the ranges: rock and snowy crests
      const sh = clamp(1 + (planetElev(x - .1, y - .1, planet.seed) - e) * 4 + (mh - mn) * 1.7, .45, 1.6);
      const k = (py * IW + px) * 4; im.data[k] = col[0] * sh; im.data[k + 1] = col[1] * sh; im.data[k + 2] = col[2] * sh; im.data[k + 3] = 255;
    }
    og.putImageData(im, 0, 0); return oc;
}
function drawPlanet() {
  const r = pcan.getBoundingClientRect(), dpr = devicePixelRatio || 1;
  pcan.width = r.width * dpr; pcan.height = r.height * dpr;
  const g = pcan.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const cw = r.width / planet.W, ch = r.height / planet.H;
  // smooth coastlines: sample the same terrain noise at sub-cell resolution
  if (!planet.img) planet.img = planetPaint(0, 0, planet.W, planet.H, 10);
  g.imageSmoothingEnabled = true; g.drawImage(planet.img, 0, 0, r.width, r.height);
  for (const c of []) {
    let col;
    if (c.ice) col = '#e8f0f4';
    else if (!c.land) { const d = clamp((.5 - c.e) * 4, 0, 1); col = `rgb(${30 - d * 14},${78 - d * 30},${128 - d * 40})`; }
    else if (c.temp < 0) col = '#a9b3a0';
    else if (c.wet < .45) col = '#cdb77c';
    else { const f = c.forest; col = `rgb(${120 - f * 70},${150 - f * 30},${80 - f * 30})`; }
    g.fillStyle = col; g.fillRect(c.x * cw, c.y * ch, cw + .5, ch + .5);
    if (c.land && !c.ice && c.forest > .3) { g.fillStyle = 'rgba(20,50,25,.35)'; for (let k = 0; k < 3; k++) { const hx = hash2(c.x, k, 3), hy = hash2(c.y, k, 5); g.beginPath(); g.arc(c.x * cw + hx * cw, c.y * ch + hy * ch, cw * .12, 0, 7); g.fill(); } }
  }
  g.strokeStyle = 'rgba(255,255,255,.06)'; g.lineWidth = 1;
  for (let x = 0; x <= planet.W; x++) { g.beginPath(); g.moveTo(x * cw, 0); g.lineTo(x * cw, r.height); g.stroke(); }
  for (let y = 0; y <= planet.H; y++) { g.beginPath(); g.moveTo(0, y * ch); g.lineTo(r.width, y * ch); g.stroke(); }
  if (R) for (const nb of R.nbs) { const c = planet.cells[nb.ci]; g.strokeStyle = nb.alive ? (nb.stress > .5 ? '#e8664f' : '#f2c27a') : '#666'; g.lineWidth = 2; g.strokeRect(c.x * cw + 2, c.y * ch + 2, cw - 4, ch - 4); }
  const s = planet.cells[R ? R.ci : selCell];
  g.strokeStyle = '#f2a43a'; g.lineWidth = 3; g.strokeRect(s.x * cw + 1.5, s.y * ch + 1.5, cw - 3, ch - 3);
  planetTrail(g, cw, ch); // where they came from (landui.js)
  if (ui.hover >= 0 && !R) { const h = planet.cells[ui.hover]; g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.strokeRect(h.x * cw + 1, h.y * ch + 1, cw - 2, ch - 2); }
  planetInfo();
}
function climateWords(c) {
  const t = c.temp < 3 ? 'cold' : c.temp < 10 ? 'cool' : c.temp < 18 ? 'mild' : 'hot';
  const w = c.wet < .45 ? 'dry' : c.wet < .8 ? 'moderately wet' : 'wet';
  return `${t}, ${w}`;
}
function landWords(c) { // what the band will find on the ground, as the map shows it
  return c.tundra > .5 ? 'Tundra: frozen moorland, hardly a tree' : c.desert > .55 ? 'Desert: bare sand, green only along the water' : c.forest < .3 ? 'Grassland with scattered trees' : c.forest < .6 ? 'Open woodland' : c.temp > 20 && c.wet > .8 ? 'Rainforest' : 'Forest';
}
function planetInfo() {
  const c = planet.cells[R ? R.ci : (ui.hover >= 0 ? ui.hover : selCell)];
  let h = '';
  if (R) {
    h += `<h3 style="color:var(--fire);font-size:20px">${esc(regionName())}</h3><p>Year ${Math.floor(R.day / 360) + 1}. Global air CO₂ ${fmt(planetPPM(planet), 3)} ppm.</p>`;
    h += journeyInfo();
    for (const nb of R.nbs) h += `<p><b>${esc(nb.name)}</b> (${nb.dir}): ${nb.alive ? `${fmt(nb.pop)} people, forest ${fmt(100 * nb.forest / nb.forest0)}%` : 'collapsed'}</p>`;
    h += `<button class="primary" id="backRegion" style="margin-top:10px">Back to your region</button>`;
  } else {
    const cl = { baseT: c.temp, wet: c.wet }, wild = c.land && !c.ice ? hearthPlants(hearthOf(cl, c)) : [], beasts = c.land && !c.ice ? (c.temp >= PREDS.wolf.tmin && c.temp <= PREDS.wolf.tmax ? ['wolf'] : []).concat(herdKindsFor(cl, c)) : [];
    if (!c.land || c.ice) h += `<h3 style="font-size:20px">${c.ice ? 'Ice sheet' : 'Open ocean'}</h3><p class="note">Nobody can settle here. Pick a land cell.</p>`;
    else {
      h += `<h3 style="color:var(--fire);font-size:20px">Region ${c.x},${c.y}</h3><p>${climateWords(c)} climate, ${c.coastal ? 'sea to the west' : 'inland'}.</p>`;
      h += `<p><b>${landWords(c)}</b></p>`;
      if (c.mount > .15) h += `<p>${c.mount > .6 ? 'High mountains, rock walls and great waterfalls' : 'Mountains with waterfalls'}</p>`;
      h += `<p>Mean temperature ${fmt(c.temp, 1)} °C · Rain ${fmt(Math.round(c.rain / 10) * 10)} mm a year · Forest ${fmt(c.forest * 100)}%</p>`;
      h += wild.length ? `<div class="hearth"><small>Growing wild here</small>${wild.map(k => `<span><i class="gi gi-${k}" aria-hidden="true"></i>${esc(SRC_KINDS[k].name)}</span>`).join('')}</div>` : `<p class="note">Too cold for any plant that could become a crop. People here live from game, fish, roots and berries.</p>`;
      if (beasts.length) h += `<div class="hearth"><small>Animals that live here</small>${beasts.map(k => `<span>${aniImg(k, 'wild', 26)} ${ANIMALS[k].wildPl}</span>`).join('')}</div>`;
      h += `<p class="note">The westerly wind brings rain from the sea. Forests send part of it back into the air, so cutting them dries the land downwind.</p>`;
      h += `<button class="primary" id="settle" style="margin-top:10px" ${c.land && !c.ice ? '' : 'disabled'}>Lead your band here</button>`;
    }
    h += `<p class="note" style="margin-top:14px">Region size by default: ${CFG.REGION} × ${CFG.REGION} tiles of ${CFG.TILE_M} m (${CFG.REGION * CFG.TILE_M / 1000} km across).</p>`;
  }
  $('pinfo').innerHTML = h;
  if (R) journeyWire();
  const st = $('settle'); if (st) st.onclick = () => startRegion(ui.hover >= 0 ? ui.hover : selCell);
  const bk = $('backRegion'); if (bk) bk.onclick = () => { $('planet').classList.remove('on'); ui.dirty = true; };
}
pcan.addEventListener('mousemove', e => { if (R) return; const r = pcan.getBoundingClientRect(); const x = Math.floor((e.clientX - r.left) / r.width * planet.W), y = Math.floor((e.clientY - r.top) / r.height * planet.H); const i = y * planet.W + x; if (i !== ui.hover) { ui.hover = i; drawPlanet(); } });
pcan.addEventListener('mouseleave', () => { if (R) return; ui.hover = -1; drawPlanet(); });
pcan.addEventListener('click', e => { if (R) return; const r = pcan.getBoundingClientRect(); const x = Math.floor((e.clientX - r.left) / r.width * planet.W), y = Math.floor((e.clientY - r.top) / r.height * planet.H); const c = planet.cells[y * planet.W + x]; if (c.land && !c.ice) { selCell = c.i; ui.hover = -1; drawPlanet(); } });
$('toPlanet').onclick = () => { $('planet').classList.add('on'); drawPlanet(); };
function regionName() { const c = planet.cells[R.ci]; return `Region ${c.x},${c.y}`; }
