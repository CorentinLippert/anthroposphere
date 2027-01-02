// ---------------------------------------------------------------- right click in the building picture: copy, cut, paste, take back
// The menu belongs to what lies under the finger: a piece of the frame, an area between poles, a thing on the floor or else the
// building as a whole. What cannot be done is left out. A copy is kept while the game is open, so it can go into another plan too.
// On a phone a finger held still opens it; Ctrl+C, X, V, Z, Y and Delete work on what the mouse points at.
const SM = { hold: 520, clip: null, at: null, redo: new WeakMap() }; // redo is kept beside the plan, so it never ends up in a saved game
const smCopy = x => JSON.parse(JSON.stringify(x)), smState = d => JSON.stringify({ parts: d.parts, cov: d.cov, nid: d.nid, fits: d.fits || [] });
const smRedos = d => SM.redo.get(d) || [];
function shUndo(d) { if (!d || !(d.hist || []).length) return; const L = smRedos(d); L.push(smState(d)); SM.redo.set(d, L); svUndo(d); renderShelter(); }
function shRedo(d) { const L = d ? smRedos(d) : []; if (!L.length) return; (d.hist = d.hist || []).push(smState(d)); d.hist.push(L.pop()); svUndo(d); renderShelter(); }
// after a change: covers follow the areas they lay on
function shChanged(d, was) { was = was || (d.hist && d.hist.length && JSON.parse(d.hist[d.hist.length - 1]).parts); shLean(d, R.band.caps); if (was) shCarry(shParted(was, d.parts, R.band.caps), d.cov, d.base && d.base.cov); if (!d.who) d.who = shMaker(R.band); if (typeof clackSound === 'function') clackSound(); }
// ---- what lies under the point: { p } a piece, { f } an area, { i } a thing on the floor, or {} the ground
function smAt(d, S, F, px, py) { const G = svGround(F, px, py, pcFz()), i = !G ? -1 : (d.fits || []).findIndex(f => Math.hypot(f.x - G[0], f.y - G[1]) < .35), f0 = shCurFaces().length ? svFaceAt(F, px, py) : null, f = f0 && shInPoly([px, py], f0.pts.map(F.P)) ? f0 : null, thick = f && (d.cov[f.key] || []).length > 0, open = ['pole', 'log', 'part', 'move', 'tie', 'hoop'].includes(S.mode);
  if (i >= 0 && (S.mode === 'fit' || !thick)) return { i }; if (S.mode === 'cover' && f) return { f };
  const p = svPartAt(d, F, px, py); if (p && (open || !thick || smNear(F, p, px, py) > F.P(f.mid)[2] - .15)) return { p }; return f ? { f } : {}; }
// how near the eye a piece is where the finger points at it
function smNear(F, p, px, py) { if (p.k === 'tie') return F.P([p.x, p.y, p.z])[2]; let r = 1e9, n = 0; for (const [a, b] of svLines(p)) { const A = F.P(a), B = F.P(b), [q, t] = shSegDist([px, py, 0], [A[0], A[1], 0], [B[0], B[1], 0]); if (q < r) { r = q; n = A[2] + (B[2] - A[2]) * t; } } return n; }
const smName = (d, w) => w.p ? w.p.k === 'tie' ? 'Lashing' : w.p.k === 'hoop' ? 'Bent sapling' : w.p.k === 'log' || w.p.m === 'log' ? 'Log' : w.p.k === 'ridge' ? 'Beam' : 'Pole' : w.f ? 'This area' : w.i >= 0 ? thingName(d.fits[w.i].f) : 'The building';
// what already stands or lies there in the real building stays
function smFixed(d, w) { if (!d.base) return false; if (w.p) return d.base.parts.includes(w.p.id); if (w.f) return (d.cov[w.f.key] || []).length <= (d.base.cov[w.f.key] || 0); return w.i < d.base.fits && !!fitOf(d.fits[w.i].f); }
// ---- copying
function smTake(d, w) { const c = { R };
  if (w.p) Object.assign(c, { name: smName(d, w), parts: [smCopy(w.p)] });
  else if (w.f) { const L = d.cov[w.f.key] || []; if (!L.length) return false; Object.assign(c, { name: 'The covering', cover: L.slice() }); }
  else if (w.i >= 0) Object.assign(c, { name: smName(d, w), fit: d.fits[w.i].f });
  else { if (!shBare(d).length) return false; Object.assign(c, { name: 'The building', all: true, parts: smCopy(d.parts), fits: (d.fits || []).map(f => ({ f: f.f, x: f.x, y: f.y })), covers: shCurFaces().filter(f => (d.cov[f.key] || []).length).map(f => ({ mid: f.mid.slice(), area: f.area, L: d.cov[f.key].slice() })) }); }
  SM.clip = c; return true; }
function smRemove(d, w) { if (smFixed(d, w)) return 'That already stands. You can only add to it.'; if (w.f && !(d.cov[w.f.key] || []).length) return ''; shPush(d);
  if (w.p) d.parts = d.parts.filter(x => x !== w.p); else if (w.f) d.cov[w.f.key] = d.cov[w.f.key].slice(0, d.base ? d.base.cov[w.f.key] || 0 : 0); else d.fits.splice(w.i, 1); shChanged(d); return ''; }
// ---- pasting
const smClip = () => SM.clip && SM.clip.R === R ? SM.clip : null; // a copy from another game may hold things nobody here knows
function smShift(p, v) { const q = smCopy(p), r = x => Math.round(x * 100) / 100, m = a => a.map((x, k) => r(x + v[k])); if (q.a) { q.a = m(q.a); q.b = m(q.b); } if (q.ap) q.ap = m(q.ap); for (const [k, i] of [['x', 0], ['x2', 0], ['tx', 0], ['y', 1], ['y2', 1], ['ty', 1], ['z', 2]]) if (q[k] != null) q[k] = r(q[k] + v[i]); return q; }
const smFeet = p => p.k === 'site' ? [] : p.k === 'dig' ? [[p.x, p.y, 0], [p.x2, p.y2, 0]] : p.k === 'ridge' ? [p.a, p.b] : p.k === 'tie' ? [[p.x, p.y, p.z]] : p.k === 'hoop' ? [[p.x, p.y, 0], [p.x2, p.y2, 0]] : [[p.x, p.y, 0], shTop(p)];
const smTwin = (d, p) => p.k === 'tie' ? d.parts.some(q => q.k === 'tie' && shD3([q.x, q.y, q.z], [p.x, p.y, p.z]) < .15) : p.k === 'hoop' ? d.parts.some(q => q.k === 'hoop' && Math.hypot(q.x - p.x, q.y - p.y) + Math.hypot(q.x2 - p.x2, q.y2 - p.y2) < .3) : svSame(d, ...svEnds(p));
// how far one piece has to move to come under the finger: on a light point with the end that fits best, or else at its own height
function smMoveBy(d, F, p, px, py) { const E = smFeet(p), j = svSnap(d, F, px, py, { joint: true }), G = svGround(F, px, py), J = svJoints(d), sub = (a, b) => a.map((v, k) => v - b[k]);
  if (p.k === 'tie') return j && j[2] > .3 ? sub(j, E[0]) : { why: 'Lashing goes where tops meet.' };
  if (p.k !== 'ridge') { const at = j && j[2] < .25 ? j : G; if (j && j[2] > .25 && p.k !== 'hoop') return [j[0] - E[1][0], j[1] - E[1][1], 0]; return at ? [at[0] - E[0][0], at[1] - E[0][1], 0] : { why: 'Tilt the picture a little to see the ground: drag down.' }; }
  const far = v => Math.min(9, ...J.map(q => shD3(q, sub(E[1], [0, 0, 0]).map((x, k) => x + v[k])))), far0 = v => Math.min(9, ...J.map(q => shD3(q, E[0].map((x, k) => x + v[k])))); // where the other end comes to lie
  if (j && j[2] > .25) { const a = sub(j, E[0]), b = sub(j, E[1]), good = [[a, far(a)], [b, far0(b)]].filter(([v]) => E.every(q => q[2] + v[2] > .25)); if (good.length) return good.sort((x, y) => x[1] - y[1])[0][0]; }
  const m = E[0].map((v, k) => (v + E[1][k]) / 2), g = F.ground(px, py, m[2]) || F.plane(m, px, py), v = [svGrid(g[0] - m[0]), svGrid(g[1] - m[1]), 0]; for (let k = 0; k < 40 && E.some(q => !svIn([q[0] + v[0], q[1] + v[1]])); k++) { v[0] *= .93; v[1] *= .93; } let best = null, bd = .35; for (const e of E) for (const q of J) { const w = sub(q, e), l = Math.hypot(w[0] - v[0], w[1] - v[1], w[2]); if (l < bd) { bd = l; best = w; } } return best || v; }
function smPaste(d, S, F, px, py) { const c = smClip(); if (!c) return '';
  if (c.cover) { const f = shCurFaces().length && svFaceAt(F, px, py); if (!f) return 'Tap one of the sides.'; if (d.base && (d.base.cov[f.key] || 0)) return 'That already stands. You can only add to it.'; shPush(d); d.cov[f.key] = c.cover.slice(); shChanged(d); return ''; }
  if (c.fit) { const G = svGround(F, px, py, pcFz()), why = shFitWhy(d, S, G); if (why) return why; shPush(d); (d.fits = d.fits || []).push({ f: c.fit, x: G[0], y: G[1] }); shChanged(d); return ''; }
  if (c.all && (pcOn(c) || pcOn(d))) { if (shBare(d).length) return 'This building needs an empty plan of its own.'; shPush(d); d.parts = smCopy(c.parts); d.nid = Math.max(d.nid, ...d.parts.map(p => p.id)); d.cov = {}; d.fits = smCopy(c.fits); for (const f of shFrame(d, R.band.caps).faces) { const o = c.covers.find(o => shD3(f.mid, o.mid) < .12 && Math.abs(f.area - o.area) < .2); if (o) d.cov[f.key] = o.L.slice(); } shChanged(d); return ''; }
  let v; if (c.all) { const G = svGround(F, px, py), Q = c.parts.filter(p => p.k !== 'tie').flatMap(smFeet), mid = k => (Math.min(...Q.map(q => q[k])) + Math.max(...Q.map(q => q[k]))) / 2; if (!d.parts.length) v = [0, 0, 0]; else if (!G) return 'Tilt the picture a little to see the ground: drag down.'; else { v = [svGrid(G[0] - mid(0)), svGrid(G[1] - mid(1)), 0]; let bd = .45; const low = q => q[2] < .25, J = svJoints(d).filter(low), w0 = v; for (const a of Q.filter(low)) for (const b of J) { const w = [b[0] - a[0], b[1] - a[1], 0], l = Math.hypot(w[0] - w0[0], w[1] - w0[1]); if (l < bd) { bd = l; v = w; } } } } // a foot close to one that stands there shares its place
  else { v = smMoveBy(d, F, c.parts[0], px, py); if (v.why) return v.why; }
  const out = L => L.some(p => smFeet(p).some(q => !svIn(q) || q[2] > SV_ZMAX + .01)); let N = c.parts.map(p => smShift(p, v)), old = d.parts, by = [0, 0, 0];
  if (c.all && !d.base && out(N)) { const Q = old.concat(N).flatMap(smFeet); by = [0, 1].map(k => -svGrid((Math.min(...Q.map(q => q[k])) + Math.max(...Q.map(q => q[k]))) / 2)).concat(0); v = v.map((x, k) => x + by[k]); N = c.parts.map(p => smShift(p, v)); old = old.map(p => smShift(p, by)); } // two buildings side by side: both move over, so that they lie in the middle
  if (out(N) || out(old)) return 'There is no room for it there.'; const add = N.filter(p => !smTwin({ parts: old }, p)); if (!add.length) return 'There is a pole here already.';
  shPush(d); d.parts = old.slice(); if (by[0] || by[1]) d.fits = (d.fits || []).map(f => Object.assign({}, f, { x: Math.round((f.x + by[0]) * 100) / 100, y: Math.round((f.y + by[1]) * 100) / 100 })); for (const p of add) { p.id = ++d.nid; delete p._wob; d.parts.push(p); } shChanged(d, old);
  if (c.all) { const F2 = shFrame(d, R.band.caps).faces; for (const o of c.covers) { const m = o.mid.map((x, k) => x + v[k]), f = F2.find(f => shD3(f.mid, m) < .12 && Math.abs(f.area - o.area) < .2); if (f && !(d.cov[f.key] || []).length) d.cov[f.key] = o.L.slice(); }
    for (const o of c.fits) { const x = Math.round((o.x + v[0]) * 100) / 100, y = Math.round((o.y + v[1]) * 100) / 100; d.fits = d.fits || []; if (d.fits.length < FIT_MAX && !d.fits.some(q => Math.hypot(q.x - x, q.y - y) < FIT_GAP)) d.fits.push({ f: o.f, x, y }); } }
  return ''; }
// ---- the menu itself
function smDo(why) { if (why) toast(why); renderShelter(); }
function smClose() { const m = $('shCtx'); if (!m || !m.classList.contains('on')) return false; m.classList.remove('on'); ui.sh.mark = null; if ($('sh').classList.contains('on')) drawShTop(); return true; }
function smOpen(cx, cy) { const d = shCur(), S = ui.sh, r = $('shTopV').getBoundingClientRect(), F = svEye(), px = cx - r.left, py = cy - r.top; if (!d) return; const w = smAt(d, S, F, px, py), c = smClip(), any = shBare(d).length > 0, own = w.p || w.f || w.i >= 0, L = [], add = (t, key, f, sub) => L.push({ t, key, f, sub }), cov = w.f && (d.cov[w.f.key] || []).length > 0, fixed = own && smFixed(d, w);
  if (own ? !w.f || cov : any) add(own ? 'Copy' : 'Copy the whole building', 'C', () => { smTake(d, w); smDo(); });
  if (own && !fixed && (!w.f || cov)) add('Cut', 'X', () => { smTake(d, w); smDo(smRemove(d, w)); });
  if (c && !(c.cover && !(w.f || w.p))) add('Paste', 'V', () => smDo(smPaste(d, S, F, px, py)), c.name);
  if (w.f && !cov && coverKnown(R.band, S.mat)) add('Cover', '', () => shCoverFace(w.f), S.mat === 'stick' ? 'Leafy boughs' : S.mat === 'pole' ? 'Laid poles' : itemName(S.mat));
  if (own && !fixed && (!w.f || cov)) add('Remove', 'Del', () => smDo(smRemove(d, w)));
  const n = L.length; if ((d.hist || []).length) add('Undo', 'Z', () => shUndo(d)); if (smRedos(d).length) add('Redo', 'Y', () => shRedo(d)); if (!L.length) return;
  let m = $('shCtx'); if (!m) { m = document.createElement('div'); m.id = 'shCtx'; m.className = 'ctx'; m.setAttribute('role', 'menu'); m.oncontextmenu = e => e.preventDefault(); $('sh').appendChild(m); }
  m.innerHTML = ''; if (n && (own || any)) { const h = document.createElement('div'); h.className = 'ctxh'; h.textContent = smName(d, w); m.appendChild(h); }
  L.forEach((x, i) => { const bt = document.createElement('button'), s = document.createElement('span'); bt.setAttribute('role', 'menuitem'); s.textContent = x.t; bt.appendChild(s); if (x.sub) { const e = document.createElement('small'); e.textContent = x.sub; bt.appendChild(e); } if (x.key) { const e = document.createElement('kbd'); e.textContent = x.key.length > 1 ? x.key : 'Ctrl+' + x.key; bt.appendChild(e); } if (i === n && n) bt.className = 'sep'; bt.onclick = () => { smClose(); x.f(); }; m.appendChild(bt); });
  S.mark = own ? w : null; drawShTop(); m.classList.add('on'); m.style.left = clamp(cx + 2, 6, Math.max(6, innerWidth - m.offsetWidth - 6)) + 'px'; m.style.top = clamp(cy + 2, 6, Math.max(6, innerHeight - m.offsetHeight - 6)) + 'px'; }
// what the menu is about lights up in the picture
function smMark(g, F, d, w) { g.save(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.setLineDash([7, 5]); g.lineCap = 'butt'; const line = (a, b) => { const A = F.P(a), B = F.P(b); g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.stroke(); };
  if (w.p && w.p.k !== 'tie') for (const [a, b] of svLines(w.p)) line(a, b); else if (w.f) w.f.pts.forEach((q, i) => line(q, w.f.pts[(i + 1) % w.f.pts.length])); else { const q = w.p ? [w.p.x, w.p.y, w.p.z] : d.fits[w.i] && [d.fits[w.i].x, d.fits[w.i].y, 0]; if (q) { const A = F.P(q); g.beginPath(); g.arc(A[0], A[1], 16, 0, 7); g.stroke(); } } g.restore(); }
function smInit() { const el = $('shTopV'); el.addEventListener('contextmenu', e => e.preventDefault()); el.addEventListener('pointermove', e => { SM.at = e.pointerType === 'mouse' ? [e.clientX, e.clientY] : null; }); el.addEventListener('pointerleave', () => { SM.at = null; });
  addEventListener('pointerdown', e => { if (!e.target.closest || !e.target.closest('#shCtx')) smClose(); }, true); addEventListener('resize', smClose); document.querySelector('#sh .shbox').addEventListener('scroll', smClose);
  addEventListener('keydown', e => { if (!$('sh').classList.contains('on') || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return; if (e.key === 'Escape') { if (smClose()) e.stopImmediatePropagation(); return; }
    if (document.querySelector('.modal.on:not(#sh)')) return; const k = e.key.toLowerCase(), ctl = (e.ctrlKey || e.metaKey) && !e.altKey, d = shCur(), S = ui.sh; if (!d || (S.drag && S.drag.kind !== 'turn')) return;
    if (ctl && (k === 'z' || k === 'y')) { e.preventDefault(); smClose(); return k === 'y' || e.shiftKey ? shRedo(d) : shUndo(d); }
    const del = !ctl && (k === 'delete' || k === 'backspace'); if (!(ctl && ['c', 'x', 'v'].includes(k)) && !del) return; if (k === 'c' && String(getSelection())) return; if (!SM.at) return; e.preventDefault(); smClose();
    const r = el.getBoundingClientRect(), F = svEye(), px = SM.at[0] - r.left, py = SM.at[1] - r.top; if (k === 'v') return smClip() && smDo(smPaste(d, S, F, px, py)); const w = smAt(d, S, F, px, py), own = w.p || w.f || w.i >= 0; if (del || k === 'x') { if (!own) return; if (k === 'x' && !smFixed(d, w)) smTake(d, w); return smDo(smRemove(d, w)); }
    if (smTake(d, w)) toast(own ? 'Copied.' : 'The whole building is copied.'); }, true); }
smInit();
