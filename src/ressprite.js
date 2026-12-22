// ---------------------------------------------------------------- resources and icons baked from 3D models (bakedres.js, made by tools/bake-resources)
// The land and the camp show a thing as it lies there, with volume, light and shadow; the small drawings (icons.js) stay for the lists.
const RESIM = { img: {}, ready: false };
if (typeof BAKED_RES !== 'undefined') { let left = Object.keys(BAKED_RES).length; for (const k in BAKED_RES) { const im = RESIM.img[k] = new Image(); im.onload = im.onerror = () => { if (--left === 0) { RESIM.ready = true; ui.staticV = (ui.staticV || 0) + 1; } }; im.src = BAKED_RES[k].u; } }
// one piece standing or lying at (px, py); flipping would turn its shadow round, so variants differ in shape and size only
function stampRes(g, name, px, py, z, sc = 1) { const d = BAKED_RES[name], im = RESIM.img[name]; if (!d || !im.naturalWidth) return; const f = z / RES_PPZ * sc; g.drawImage(im, px - d.bx * f, py - d.by * f, im.naturalWidth * f, im.naturalHeight * f); }
// a plant or stone that comes in several shapes: the seed picks one, always the same for the same spot
function stampVar(g, name, n, seed, px, py, z, sc = 1) { stampRes(g, name + '_' + (Math.floor(hash2(seed, n, 511) * n) % n), px, py, z, sc * (.88 + .24 * hash2(n, seed, 512))); }
// the game's own icons, as pictures behind an empty element: gi('hut')
{ const st = document.createElement('style'); st.textContent = Object.keys(BAKED_ICON).map(k => `.gi-${k}{background-image:url(${BAKED_ICON[k]})}`).join('\n'); document.head.appendChild(st); }
const gi = (k, cls = '') => `<i class="gi gi-${k} ${cls}" aria-hidden="true"></i>`;
