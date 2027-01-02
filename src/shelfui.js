// ---------------------------------------------------------------- things of one sort lie together
// Twenty flakes are twenty different things to the makers, but the player looks for "a flake". On the bench's shelf and on the
// Resources page the same sort of thing is one entry. Opened, it shows every piece from the best to the worst, for whatever
// use the player picks, and pieces that are no good can be thrown away.
// What cannot be undone is only done to what really lies at camp, one piece at a time; the rest is a matter of what the list shows.
const SF_USES = [['cut', 'flake'], ['pierce', 'point'], ['chop', 'chop'], ['scrape', 'scrape'], ['pound', 'strike'], ['throw', 'throw'], ['dig', 'dig'], ['bind', 'wrap'], ['cover', 'cover'], ['contain', 'carry'], ['net', 'weave'], ['shot', 'arrow'], ['launch', 'bend'], ['sew', 'needle'], ['wear', 'clothes'], ['music', 'music'], ['adorn', 'thread'], ['trap', 'fishtrap'], ['light', 'fire']];
const SF_WORD = { cut: 'cutting', pierce: 'piercing', chop: 'chopping', scrape: 'scraping', pound: 'pounding', throw: 'throwing', dig: 'digging', bind: 'tying', cover: 'covering', contain: 'carrying', net: 'catching', shot: 'shooting', launch: 'shooting', sew: 'sewing', wear: 'warmth', music: 'music', adorn: 'ornament', trap: 'catching fish', light: 'light' };
// what sort of thing a name stands for: how well it came out does not count, only what it is
const SF_SORTS = [[/^(thin |sharp )?(\w+) (flake|chunk)$/i, m => `${m[2][0].toUpperCase() + m[2].slice(1).toLowerCase()} flakes`], [/\b(cord|rope)$/i, () => 'Cords'], [/\barrow( with feathers)?$/i, () => 'Arrows'], [/\b(mat)$/i, () => 'Mats'], [/^(tipped|fire-hardened) spear$/i, () => 'Spears']];
function sfSort(name) { for (const [re, f] of SF_SORTS) { const m = re.exec(name); if (m) return f(m); } return name; }
// one thing on the shelf: id, its piece, how many are free, how good it is for each use
function sfItem(b, t, k, outs) { const born = k.startsWith('o:'), p = born ? outs.find(q => q.id === k) : tqMadePiece(b, k); if (!p) return null;
  const M = TQ_MAT[p.mat] || {}, called = born ? tqProdName(p) : itemName(k), name = born && !M.stone && /stone/i.test(called) ? itemName(p.mat) : called; return { k, p, born, name, n: born ? 1 : Math.max(0, tqHave(b, k) - tqUsed(t, k)), good: tqGood(p), worth: tqWorth(p), sig: k + '|' + tqLook(p) }; }
// for the shelf: entries in the order in which they first appear. A heap as found in nature stays as it is
function sfGroups(b, t, keys, outs) { const G = [], by = {}; for (const k of keys) { const d = b.designs && b.designs[k], x = k.startsWith('o:') || (d && d.tq != null) ? sfItem(b, t, k, outs) : null; if (!x) { G.push({ k }); continue; }
    if (sfOff(b, t, x)) { (by['#off'] = by['#off'] || { id: '#off', L: [] }).L.push(x); continue; }
    const id = sfSort(x.name); if (!by[id]) G.push(by[id] = { id, L: [] }); by[id].L.push(x); }
  for (const g of G) if (g.L) g.L = sfRank(g.L); if (by['#off']) G.push(by['#off']); return G; }
const sfRank = (L, use) => L.slice().sort((x, y) => use ? (y.good[use] || 0) - (x.good[use] || 0) || y.worth - x.worth : y.worth - x.worth || y.n - x.n);
// thrown off the shelf: a piece of this drawing is remembered with the drawing (by how it looks, so a new blow brings a new piece), a made thing with the band
const sfOff = (b, t, x) => x.born ? (t.off || []).includes(x.sig) : !!(b.shelfOff && b.shelfOff[x.k]) && !(b.items[x.k] >= 1); // made again, it is there again
function sfHide(b, t, x, off) { if (x.born) t.off = (t.off || []).filter(s => s !== x.sig).concat(off ? [x.sig] : []); else { b.shelfOff = b.shelfOff || {}; if (off) b.shelfOff[x.k] = 1; else delete b.shelfOff[x.k]; } }
// really gone: it goes back to the ground at camp, with the carbon that is in it
function sfToss(R, b, k, n) { const c = itemC(b, k), got = useItem(b, k, n); R.litC[b.camp] += c * got; return got; }
// pieces that came out (nearly) alike are one line: the line is its first piece, and same holds them all
const sfAlike = (x, y) => x.name === y.name && x.born === y.born && SF_USES.every(([c]) => Math.abs((x.good[c] || 0) - (y.good[c] || 0)) <= 3);
function sfStack(L) { const out = []; for (const x of L) { const y = out.find(y => sfAlike(x, y)); if (y) { y.same.push(x); y.n += x.n; } else out.push(Object.assign({}, x, { same: [x] })); } return out; }
// the uses in which these pieces differ or are any good, best known first
const sfUses = L => SF_USES.filter(([c]) => L.some(x => (x.good[c] || 0) >= 15)).sort((u, v) => Math.max(...L.map(x => x.good[v[0]] || 0)) - Math.max(...L.map(x => x.good[u[0]] || 0))).slice(0, 5);
// the piece itself, as large as the box allows
function sfPic(x, s) { const own = !x.born && !(TQ_MAT[x.p.mat] || {}).stone; if (own) return iconCanvas(x.k, s);
  const cv = document.createElement('canvas'), d = devicePixelRatio || 1; cv.width = cv.height = s * d; cv.style.width = cv.style.height = s + 'px'; const g = cv.getContext('2d'); g.scale(d, d); g.translate(s / 2, s / 2);
  if (tqHeadIcon(g, x.p, s * .45)) return cv;
  const r = Math.max(...tqShape(x.p).map(q => Math.hypot(q[0], q[1]))) || 1, z = Math.min(s * .44 / r, s / 42 * 1.9); g.scale(z, z); tqBody(g, x.p, 0, 0, x.p.shape === 'flake' ? -.5 : 0); return cv; }
const sfBin = (back) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${back ? '<path d="M4 9h10a5 5 0 0 1 0 10H8M4 9l4-4M4 9l4 4"/>' : '<path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13M10 11v5M14 11v5"/>'}</svg>`;
// a tile for a group: its best piece, how many there are, and a mark that there is more behind it
function sfTile(g, put) { const el = document.createElement('button'), off = g.id === '#off', n = g.L.reduce((a, x) => a + x.n, 0), many = off || g.L.length > 1; el.className = 'ic tqi' + (many ? ' sfg' : '') + (off ? ' sfoff' : '') + (many && ui.tq.grp === g.id ? ' open' : '');
  if (off) { el.innerHTML = sfBin(); el.insertAdjacentHTML('beforeend', `<b>${g.L.length}</b>`); el.title = 'Thrown away: open to take something back'; } else { el.appendChild(sfPic(g.L[0], 42)); if (n >= 1 && (many || !g.L[0].born)) el.insertAdjacentHTML('beforeend', `<b>${n}</b>`); el.title = many ? `${g.id}: open to choose` : g.L[0].name; }
  if (many) { el.setAttribute('aria-expanded', ui.tq.grp === g.id); el.setAttribute('aria-haspopup', 'true'); }
  if (!off) { const k = g.L[0].k; makeDraggable(el, k); tqTouchDrag(el, k); } // dragging takes the best one
  el.onclick = () => { if (el._dragged) { el._dragged = 0; return; } if (!many) return put(g.L[0].k); ui.tq.grp = ui.tq.grp === g.id ? null : g.id; renderTech(); }; return el; }
// the opened group, just above the shelf
function sfPanel(b, t, G, put) { const old = $('tqGrp'), top = old ? old.querySelector('.sfl').scrollTop : 0, was = old && old.dataset.g; if (old) old.remove(); const Q = ui.tq, g = Q.grp && G.find(g => g.id === Q.grp && (g.id === '#off' || g.L.length > 1)); if (!g) { Q.grp = null; return; }
  const off = g.id === '#off', uses = off ? [] : sfUses(g.L); if (!uses.some(u => u[0] === Q.grpUse)) Q.grpUse = null; const L = sfStack(off ? g.L : sfRank(g.L, Q.grpUse)), box = document.createElement('div'); box.id = 'tqGrp'; box.dataset.g = g.id; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', off ? 'Thrown away' : g.id);
  box.innerHTML = `<div class="sfh"><b>${off ? 'Thrown away' : esc(g.id)}</b><span class="sfu"></span><button class="sfx" title="Close">✕</button></div><div class="sfl"></div>`; box.querySelector('.sfx').onclick = () => { Q.grp = null; renderTech(); };
  if (uses.length > 1) for (const [c, sym] of uses) { const u = document.createElement('button'); u.className = Q.grpUse === c ? 'on' : ''; u.title = `best for ${SF_WORD[c]} first`; u.setAttribute('aria-pressed', Q.grpUse === c); u.appendChild(symCanvas(sym, 22)); u.onclick = () => { Q.grpUse = Q.grpUse === c ? null : c; box.querySelector('.sfl').scrollTop = 0; renderTech(); }; box.querySelector('.sfu').appendChild(u); }
  const ul = box.querySelector('.sfl'); for (const x of L) { const row = document.createElement('div'), pic = document.createElement('button'), v = Math.min(100, Math.round(Q.grpUse ? x.good[Q.grpUse] || 0 : x.worth)); row.className = 'sfr'; pic.className = 'ic tqi'; pic.appendChild(sfPic(x, 42)); if (x.n > 1 || (x.n && !x.born)) pic.insertAdjacentHTML('beforeend', `<b>${x.n}</b>`);
    pic.title = x.born ? `made in picture ${x.k.slice(2).split('.')[0] * 1 + 1}` : x.name; row.appendChild(pic); row.insertAdjacentHTML('beforeend', `<span class="sfn">${esc(x.name)}<span class="sfb" title="${v}%"><i style="width:${v}%"></i></span></span>`);
    const bin = document.createElement('button'); bin.className = 'sfd'; bin.innerHTML = sfBin(off); row.appendChild(bin);
    if (off) { bin.title = 'Take it back'; pic.disabled = true; bin.onclick = () => { sfHide(b, t, x.same[0], false); renderTech(); }; }
    else { const last = x.same.filter(y => !y.born && (b.items[y.k] || 0) >= 1).pop(), real = !!last, one = last || x.same[x.same.length - 1]; bin.title = real ? 'Throw one away' : 'Take it off the shelf'; bin.setAttribute('aria-label', bin.title + ': ' + x.name);
      bin.onclick = () => { if (real) sfToss(R, b, one.k, 1); if (!real || !(b.items[one.k] >= 1)) sfHide(b, t, one, true); renderTech(); };
      makeDraggable(pic, x.k); tqTouchDrag(pic, x.k); pic.addEventListener('dragstart', () => { Q.grp = null; setTimeout(() => box.classList.add('away')); }); pic.addEventListener('dragend', () => box.remove());
      pic.onclick = () => { if (pic._dragged) { pic._dragged = 0; return; } Q.grp = null; put(x.k); }; }
    ul.appendChild(row); }
  document.querySelector('#tq .tqbox').appendChild(box); const B = box.offsetParent.getBoundingClientRect(), S = $('tqShelf').getBoundingClientRect(), tile = $('tqShelf').querySelector('.sfg.open'), r = tile ? tile.getBoundingClientRect() : S, w = box.offsetWidth;
  box.style.left = clamp(r.left + r.width / 2 - w / 2 - B.left, 8, Math.max(8, B.width - w - 8)) + 'px'; box.style.bottom = B.bottom - S.top + 6 + 'px'; box.style.maxHeight = Math.max(160, S.top - B.top - 16) + 'px'; if (was === g.id) ul.scrollTop = top; }
document.addEventListener('pointerdown', e => { const Q = ui.tq; if (!Q || !Q.grp || !e.target.closest || e.target.closest('#tqGrp,.sfg')) return; Q.grp = null; const x = $('tqGrp'); if (x) x.remove(); document.querySelectorAll('#tqShelf .open').forEach(o => { o.classList.remove('open'); o.setAttribute('aria-expanded', false); }); }, true);
window.addEventListener('keydown', e => { if (e.key === 'Escape' && ui.tq && ui.tq.grp && $('tqGrp') && $('tq').classList.contains('on') && !$('vs').classList.contains('on')) { ui.tq.grp = null; renderTech(); e.stopImmediatePropagation(); } }, true);
// ---- the Resources page: the same sort of made thing on one line, opened with a click
function sfResRows(b, keys, cell, tier) { const by = new Map(); for (const k of keys) { const id = sfSort(itemName(k)); by.has(id) ? by.get(id).push(k) : by.set(id, [k]); } const open = ui.resOpen || {}, worth = k => Math.max(0, ...Object.values((b.designs[k].props || {}).caps || {}).map(v => +v || 0)); let out = [];
  const row = (k, sub) => `<tr class="${sub ? 'sfsub' : ''}"><td data-ic="${esc(k)}"></td><td>${esc(itemName(k))}<span class="sfb" title="${Math.min(100, Math.round(worth(k) / .7))}%"><i style="width:${Math.min(100, Math.round(worth(k) / .7))}%"></i></span></td><td>${tier}</td><td class="n">${fmt(Math.floor(b.items[k] || 0))}${(b.items[k] || 0) >= 1 ? `<button class="sfd" data-toss="${esc(k)}" title="Throw one away" aria-label="Throw one away: ${esc(itemName(k))}">${sfBin()}</button>` : ''}</td>${cell([k])}</tr>`;
  for (const [id, L] of by) { L.sort((x, y) => worth(y) - worth(x)); if (L.length < 2) { out.push(row(L[0])); continue; } const on = !!open[id];
    out.push(`<tr class="sfgr"><td data-ic="${esc(L[0])}"></td><td><button class="sfo" data-open="${esc(id)}" aria-expanded="${on}">${on ? '▾' : '▸'} <span>${esc(id)}</span></button></td><td>${tier}</td><td class="n">${fmt(L.reduce((a, k) => a + Math.floor(b.items[k] || 0), 0))}</td>${cell(L)}</tr>`); if (on) for (const k of L) out.push(row(k, true)); }
  return out; }
function sfResWire(el, b) { el.querySelectorAll('[data-open]').forEach(x => x.onclick = () => { const o = ui.resOpen = ui.resOpen || {}; o[x.dataset.open] = !o[x.dataset.open]; refreshResPage(b); }); el.querySelectorAll('[data-toss]').forEach(x => x.onclick = () => { sfToss(R, b, x.dataset.toss, 1); refreshResPage(b); }); }
// ---- a net, as a sign: a mesh that hangs from its rope between two hands' width of cord, heavy with stones along the foot
function netIcon(g, s) { const u = s / 48, top = x => 9 + 5 * Math.sin((x - 5) / 38 * Math.PI), foot = x => 37 + 4 * Math.sin((x - 5) / 38 * Math.PI), at = (c, r) => { const v = r / 6, x0 = 5 + 38 * c / 8, x = 24 + (x0 - 24) * (1 - .16 * Math.sin(v * Math.PI)); return [x * u, (top(x0) * (1 - v) + foot(x0) * v) * u]; }; g.save(); g.lineCap = g.lineJoin = 'round';
  const mesh = (col, w) => { g.strokeStyle = col; g.lineWidth = w * u; g.beginPath(); for (let r = 0; r < 6; r++) for (let c = r % 2; c <= 8; c += 2) for (const d of [-1, 1]) if (c + d >= 0 && c + d <= 8) { g.moveTo(...at(c, r)); g.lineTo(...at(c + d, r + 1)); } g.stroke(); };
  mesh('rgba(30,18,8,.65)', 3.2); mesh('#e6cf98', 1.7); g.fillStyle = '#f6e7bd'; for (let r = 1; r < 6; r++) for (let c = r % 2; c <= 8; c += 2) { const q = at(c, r); g.beginPath(); g.arc(q[0], q[1], 1.5 * u, 0, 7); g.fill(); }
  const rope = (r, col, w) => { g.strokeStyle = col; g.lineWidth = w * u; g.beginPath(); for (let c = 0; c <= 8; c++) c ? g.lineTo(...at(c, r)) : g.moveTo(...at(c, r)); g.stroke(); }; rope(0, '#5d4220', 4.6); rope(0, '#c39a5a', 2.8); rope(6, '#c39a5a', 2);
  for (let c = 0; c <= 8; c += 2) { const q = at(c, 6); g.fillStyle = '#4b4a46'; g.beginPath(); g.ellipse(q[0], q[1] + 1.5 * u, 3.4 * u, 2.9 * u, 0, 0, 7); g.fill(); g.fillStyle = '#a9a59a'; g.beginPath(); g.ellipse(q[0] - .4 * u, q[1] + u, 2.6 * u, 2.1 * u, 0, 0, 7); g.fill(); }
  for (const c of [0, 8]) { const q = at(c, 0), d = c ? 1 : -1; g.strokeStyle = '#c39a5a'; g.lineWidth = 2.6 * u; g.beginPath(); g.moveTo(...q); g.lineTo(q[0] + d * 2.5 * u, q[1] - 5 * u); g.stroke(); } g.restore(); }
