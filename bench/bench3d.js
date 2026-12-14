// ------------------------------------------------------------- the hands-on bench (3D), mounted by the game or by the test page
// Real objects with real shapes. Drag an arrow from one thing to another, pick what happens and how hard.
// What comes out is decided by the shapes, the stuff and the hands, never by a recipe.
// The host gives an api: place, people, stock, bring(k), result(r), test(tid, t), log(text), close().
import * as THREE from './three.module.min.js';
import { ConvexHull } from './ConvexHull.js';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), V = (x, y, z) => new THREE.Vector3(x, y, z);
const MAT = {
  cobble: { name: 'river cobble', hard: 6, tough: .75, knap: .35, dens: 2600, skin: '#9a9488', inside: '#c2bcae', note: 'Rounded by the river. Hard and heavy, it breaks unevenly.' },
  flint:  { name: 'flint', hard: 7, tough: .4, knap: .95, dens: 2600, skin: '#e4ddcb', inside: '#2d3037', note: 'Under its chalky crust, dark glassy stone that breaks in smooth shells.' },
  root:   { name: 'root', hard: 1, tough: .5, dens: 1000, skin: '#a07a4a', inside: '#e8d8b0', note: 'Thick and fibrous. Full of juice.' },
  stick:  { name: 'dry stick', hard: 3, tough: .6, dens: 600, skin: '#7b5a3a', inside: '#d8b884', note: 'A dead branch, dry enough to snap.' },
  find:   { name: 'find', hard: 4, tough: .5, dens: 2000, skin: '#999', inside: '#bbb', note: '' },
};
const ACTS = {
  hit:    { name: 'Hit', note: 'Swing the first thing onto the second.' },
  throw:  { name: 'Throw against', note: 'Throw the first thing hard at the second. Strong, but you cannot aim.' },
  press:  { name: 'Press and grind', note: 'Lean your weight on it and grind. Only on a flat stone.', stone: 1 },
  scrape: { name: 'Scrape along', note: 'Draw an edge along the second thing, again and again.' },
};
const GW = { cut: 'Cutting', scrape: 'Scraping', pound: 'Pounding', chop: 'Chopping', throw: 'Throwing', dig: 'Digging', pierce: 'Stabbing', eat: 'Eating', bind: 'Tying (fibres)' };
const CSS = `.b3{position:absolute;inset:0;overflow:hidden;background:#141a16;color:#efe6d0;font:15px/1.45 system-ui,sans-serif}.b3 canvas.b3cv{position:absolute;inset:0;display:block;width:100%;height:100%}
.b3 .pnl{position:absolute;background:#1d2620ee;border:1px solid #34433a;border-radius:12px;padding:12px 14px}.b3 h1{font-size:18px;margin:0 0 4px;color:#f2a43a}.b3 h3{font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:#a9a48f;margin:12px 0 6px}
.b3 .left{left:12px;top:12px;width:280px;max-height:calc(100% - 24px);overflow:auto}.b3 .card{right:12px;top:12px;width:300px;max-height:calc(100% - 300px);overflow:auto}.b3 .act{right:12px;bottom:12px;width:360px;display:none}
.b3 .log{left:304px;bottom:12px;right:384px;max-height:150px;overflow:auto;font-size:14px}.b3 .tip{position:absolute;pointer-events:none;background:#000c;padding:4px 8px;border-radius:6px;font-size:13px;display:none;max-width:260px;z-index:5}
.b3 button{font:inherit;color:#efe6d0;background:#2a352e;border:1px solid #34433a;border-radius:8px;padding:5px 10px;cursor:pointer;margin:2px 3px 2px 0}.b3 button:hover{border-color:#f2a43a}.b3 button.on{background:#3a2c14;border-color:#f2a43a;color:#fbeed2}.b3 button:disabled{opacity:.4;cursor:not-allowed}
.b3 button.primary{background:#f2a43a;color:#1b1408;font-weight:600;border:0;width:100%;padding:9px;margin-top:8px}.b3 .note{color:#a9a48f;font-size:13px}.b3 .row{display:flex;justify-content:space-between;border-bottom:1px dotted #34433a;padding:3px 0}.b3 .row b{color:#f2a43a}
.b3 .bar{flex:1;margin:0 8px;height:7px;align-self:center;background:#2a2a24;border-radius:4px;overflow:hidden}.b3 .bar i{display:block;height:100%;background:#f2a43a}.b3 .obj{display:flex;justify-content:space-between;align-items:center;padding:4px 6px;border-radius:6px;cursor:pointer}.b3 .obj:hover,.b3 .obj.sel{background:#2a352e}
.b3 input[type=range]{width:100%}.b3 .log p{margin:2px 0}.b3 .log p.good{color:#8fd07a}.b3 .log p.bad{color:#e0806a}`;
export function mountBench(root, api) {
  if (!document.getElementById('b3css')) { const st = document.createElement('style'); st.id = 'b3css'; st.textContent = CSS; document.head.appendChild(st); }
  root.innerHTML = `<div class="b3"><canvas class="b3cv"></canvas><div class="pnl left"><h1>${esc(api.title || 'The bench')}</h1><div class="note">${esc(api.intro || '')} Drag from one thing to another to draw an arrow, then choose what happens. Drag empty space to look around, scroll to zoom, right-drag a thing to turn it.</div>
    <div data-r="place"></div><h3>Whose hands</h3><div data-r="who"></div><h3>Bring to the bench</h3><div data-r="bring"></div><h3>On the bench</h3><div data-r="objs"></div>${api.close ? '<button class="primary" data-r="done">Done</button>' : '<button data-r="reset" style="margin-top:8px">Clear the bench</button>'}</div>
    <div class="pnl card" data-r="card"></div><div class="pnl act" data-r="act"></div><div class="pnl log" data-r="log"></div><div class="tip" data-r="tip"></div></div>`;
  const Q = r => root.querySelector(`[data-r="${r}"]`), box = root.firstChild;
  let seed = api.seed || 12345; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const ui = { place: api.place || 'ground', who: 0, sel: null, arrow: null, act: 'hit', force: .5 };
  const PEOPLE = () => api.people();
  // ---------------------------------------------------------------- scene
  const cv = root.querySelector('canvas'), ren = new THREE.WebGLRenderer({ canvas: cv, antialias: true }); ren.setPixelRatio(Math.min(2, devicePixelRatio)); ren.shadowMap.enabled = true;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#1a211c'); scene.fog = new THREE.Fog('#1a211c', 1.4, 3.2);
  const cam = new THREE.PerspectiveCamera(38, 1, .01, 10), orbit = { th: .6, ph: 1.08, r: .8, tgt: V(0, .03, 0) };
  const placeCam = () => { cam.position.set(orbit.tgt.x + orbit.r * Math.sin(orbit.ph) * Math.sin(orbit.th), orbit.tgt.y + orbit.r * Math.cos(orbit.ph), orbit.tgt.z + orbit.r * Math.sin(orbit.ph) * Math.cos(orbit.th)); cam.lookAt(orbit.tgt); };
  scene.add(new THREE.HemisphereLight('#fff4dc', '#2a2018', .9));
  const sun = new THREE.DirectionalLight('#ffe8c0', 2.2); sun.position.set(.6, 1.2, .5); sun.castShadow = true; sun.shadow.bias = -.0004; sun.shadow.normalBias = .0015; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -.6, right: .6, top: .6, bottom: -.6, near: .1, far: 3 }); scene.add(sun);
  const fireLight = new THREE.PointLight('#ff9a40', api.fire ? .6 : 0, 2); fireLight.position.set(-.5, .25, .4); scene.add(fireLight);
  let benchMesh = null, groundMesh = null, objs = [], puddles = [];
  const noiseTex = (c1, c2, n) => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = c1; g.fillRect(0, 0, 256, 256); for (let i = 0; i < n; i++) { g.fillStyle = Math.random() < .5 ? c2 : c1; g.globalAlpha = Math.random() * .35; g.beginPath(); g.arc(Math.random() * 256, Math.random() * 256, Math.random() * 6 + 1, 0, 7); g.fill(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const topY = () => ui.place === 'stone' ? .055 : 0;
  function buildBench() {
    if (benchMesh) scene.remove(benchMesh); if (groundMesh) scene.remove(groundMesh);
    const gt = noiseTex('#43392a', '#55483a', 3000); gt.repeat.set(6, 6);
    groundMesh = new THREE.Mesh(new THREE.CircleGeometry(3, 48), new THREE.MeshStandardMaterial({ map: gt, roughness: 1 })); groundMesh.rotation.x = -Math.PI / 2; groundMesh.receiveShadow = true; scene.add(groundMesh);
    if (ui.place === 'stone') { const s0 = seed; seed = 777; const pts = []; for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283, r = .36 + rnd() * .04; pts.push(V(Math.cos(a) * r * 1.15, 0, Math.sin(a) * r * .85), V(Math.cos(a) * r * 1.05, .05 + rnd() * .006, Math.sin(a) * r * .78)); } seed = s0;
      benchMesh = new THREE.Mesh(hullGeo(hullOf(pts), () => '#7c776c', []), new THREE.MeshStandardMaterial({ map: noiseTex('#7c776c', '#5e5a52', 2500), color: '#8f897d', roughness: .95, flatShading: true })); benchMesh.receiveShadow = benchMesh.castShadow = true; scene.add(benchMesh); }
    else benchMesh = null;
    for (const o of objs) settle(o);
  }
  // ---------------------------------------------------------------- shapes
  const hullOf = pts => new ConvexHull().setFromPoints(pts);
  const loopOf = f => { const l = []; let e = f.edge; do { l.push(e.head().point); e = e.next; } while (e !== f.edge); return l; };
  function hullGeo(h, colorOf, cuts) { const pos = [], col = [], c = new THREE.Color();
    for (const f of h.faces) { const loop = loopOf(f); c.set(colorOf(f, cuts)); for (let i = 1; i < loop.length - 1; i++) for (const p of [loop[0], loop[i], loop[i + 1]]) { pos.push(p.x, p.y, p.z); col.push(c.r, c.g, c.b); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g; }
  function hullPts(h) { const s = new Map(); for (const f of h.faces) for (const p of loopOf(f)) s.set(p.x.toFixed(6) + ',' + p.y.toFixed(6) + ',' + p.z.toFixed(6), p.clone()); return [...s.values()]; }
  function hullEdges(h) { const out = []; for (const f of h.faces) { let e = f.edge; do { out.push([e.tail().point, e.head().point]); e = e.next; } while (e !== f.edge); } return out; }
  function volume(h) { let v = 0; const c = V(0, 0, 0), P = hullPts(h); P.forEach(p => c.add(p)); c.divideScalar(Math.max(1, P.length)); for (const f of h.faces) { const l = loopOf(f); for (let i = 1; i < l.length - 1; i++) v += Math.abs(l[0].clone().sub(c).dot(l[i].clone().sub(c).cross(l[i + 1].clone().sub(c)))) / 6; } return v; }
  const stoneColor = o => (f, cuts) => { for (const k of cuts) if (Math.abs(f.normal.dot(k.n) - 1) < 1e-3 && Math.abs(f.normal.dot(k.p) - f.constant) < 2e-4) return k.ground ? '#d8d2c2' : MAT[o.mat].inside; return o.col || MAT[o.mat].skin; };
  function ellipsoidPts(a, b, c, n, rough) { const pts = []; for (let i = 0; i < n; i++) { const u = rnd() * 2 - 1, t = rnd() * 6.283, s = Math.sqrt(1 - u * u), k = 1 + (rnd() - .5) * rough; pts.push(V(a * s * Math.cos(t) * k, b * u * k, c * s * Math.sin(t) * k)); } return pts; }
  // a stone from points (any space); the mesh sits where the points are
  function makeStone(mat, pts, cuts, extra) {
    const c = V(0, 0, 0), P = hullPts(hullOf(pts)); P.forEach(p => c.add(p)); c.divideScalar(P.length);
    const lp = P.map(p => p.clone().sub(c)), lc = (cuts || []).map(k => ({ n: k.n.clone(), p: k.p.clone().sub(c), ground: k.ground }));
    const h = hullOf(lp), o = Object.assign({ kind: 'stone', mat, pts: lp, cuts: lc, hull: h, edge: 0, scars: 0 }, extra || {});
    o.vol = volume(h); o.mass = o.vol * MAT[mat].dens;
    o.mesh = new THREE.Mesh(hullGeo(h, stoneColor(o), lc), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: mat === 'flint' ? .55 : .9, flatShading: true, side: THREE.DoubleSide }));
    o.mesh.castShadow = o.mesh.receiveShadow = true; o.mesh.userData.o = o; o.mesh.position.copy(c); scene.add(o.mesh); objs.push(o); return o;
  }
  function makeRoot(d) { const s0 = seed; seed = d.seed || 1; const pts = []; for (let i = 0; i < 6; i++) pts.push(V(-.12 + i * .05, Math.sin(i + rnd()) * .01, Math.cos(i * 1.7 + rnd()) * .02)); seed = s0;
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, .014, 8, false), pos = geo.attributes.position; for (let i = 0; i < pos.count; i++) { const t = i / pos.count; pos.setXYZ(i, pos.getX(i), pos.getY(i) * (1.3 - t * .6), pos.getZ(i) * (1.3 - t * .6)); } geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: MAT.root.skin, roughness: .9 })); m.castShadow = m.receiveShadow = true;
    const o = Object.assign({ kind: 'root', mat: 'root', name: 'Root', mesh: m, mass: .12, smash: 0, juice: 1 }, d); m.userData.o = o; scene.add(m); objs.push(o); if (o.smash) showSmash(o); return o; }
  function makeStick(d) { const len = d.len || .34, r = d.r || .012, geo = new THREE.CylinderGeometry(r * .85, r, len, 9, 6); geo.rotateZ(Math.PI / 2); const pos = geo.attributes.position; for (let i = 0; i < pos.count; i++) pos.setY(i, pos.getY(i) + Math.sin(pos.getX(i) * 18) * .003); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: MAT.stick.skin, roughness: .85 })); m.castShadow = m.receiveShadow = true;
    const o = Object.assign({ kind: 'stick', mat: 'stick', name: 'Dry stick', point: 0 }, d, { len, r, mesh: m }); o.mass = Math.PI * r * r * len * MAT.stick.dens; m.userData.o = o; scene.add(m); objs.push(o); if (o.point) shapePoint(o, 1, o.point); return o; }
  // build a bench object from the host's data
  function fromData(d) {
    let o;
    if (d.kind === 'stone' && d.pts) o = makeStone(d.mat, d.pts.map(a => V(a[0], a[1], a[2])), (d.cuts || []).map(k => ({ n: V(...k.n), p: V(...k.p), ground: k.ground })), { name: d.name, edge: d.edge || 0, scars: d.scars || 0 });
    else if (d.kind === 'stone') { const s0 = seed; seed = d.seed || 1; const s = d.size || 1;
      const pts = d.mat === 'flint' ? ellipsoidPts(.065 * s, .032 * s, .048 * s, 220, .3) : ellipsoidPts((.05 + rnd() * .025) * s, (.026 + rnd() * .012) * s, (.038 + rnd() * .014) * s, 240, .04); seed = s0;
      o = makeStone(d.mat, pts, [], { name: d.name, edge: 0 }); }
    else if (d.kind === 'find') { const s0 = seed; seed = d.seed || 1; const pts = ellipsoidPts(.025, .015, .02, 80, .4); seed = s0; o = makeStone('find', pts, [], { name: d.name, col: d.col, kind: 'find', fk: d.fk }); }
    else if (d.kind === 'root') o = makeRoot(d); else o = makeStick(d);
    o.tid = d.tid; o.note = d.note; return o;
  }
  function toData(o) { const d = { tid: o.tid, kind: o.kind, mat: o.mat, name: o.name, mass: o.mass, edge: o.edge || 0, good: goodFor(o) };
    if (o.kind === 'stone') { d.pts = o.pts.map(p => [+p.x.toFixed(5), +p.y.toFixed(5), +p.z.toFixed(5)]); d.cuts = o.cuts.map(k => ({ n: k.n.toArray().map(x => +x.toFixed(5)), p: k.p.toArray().map(x => +x.toFixed(5)), ground: k.ground })); d.scars = o.scars; const s = sizeOf(o); d.len = Math.max(s.x, s.y, s.z); }
    if (o.kind === 'stick') { d.len = o.len; d.r = o.r; d.point = o.point || 0; d.fray = o.fray || 0; }
    if (o.kind === 'root') { d.smash = o.smash; d.juice = o.juice; d.seed = o.seed; }
    return d; }
  function settle(o) { o.mesh.updateMatrixWorld(); const bb = new THREE.Box3().setFromObject(o.mesh); o.mesh.position.y += topY() - bb.min.y + .0005; o.mesh.updateMatrixWorld(); }
  function arrange(o) { const i = objs.indexOf(o); o.mesh.position.set(-.27 + (i % 4) * .18, o.mesh.position.y, -.12 + Math.floor(i / 4) * .17); o.mesh.rotation.y = rnd() * 6.28; settle(o); }
  function removeObj(o) { scene.remove(o.mesh); objs = objs.filter(x => x !== o); if (ui.sel === o) ui.sel = null; }
  const sizeOf = o => { const bb = new THREE.Box3().setFromObject(o.mesh), s = V(0, 0, 0); bb.getSize(s); return s; };
  const aName = o => /^[aeiou]/i.test(o.name) ? 'an ' + o.name.toLowerCase() : 'a ' + o.name.toLowerCase();
  // ---------------------------------------------------------------- where on a thing: the edge, the middle, an end
  function thickness(o, pW, nW) { const rc = new THREE.Raycaster(pW.clone().addScaledVector(nW, -1e-4), nW.clone().negate()); const hits = rc.intersectObject(o.mesh).filter(h => h.distance > 1e-4); return hits.length ? hits[hits.length - 1].distance : 0; }
  function zoneAt(o, hit) {
    const pW = hit.point, nW = hit.face.normal.clone().transformDirection(o.mesh.matrixWorld);
    if (o.kind === 'stone' || o.kind === 'find') { const th = thickness(o, pW, nW), s = sizeOf(o), big = Math.max(s.x, s.y, s.z);
      const lp = o.mesh.worldToLocal(pW.clone()), ex = [0, 0, 0]; for (const q of o.pts) { ex[0] = Math.max(ex[0], Math.abs(q.x)); ex[1] = Math.max(ex[1], Math.abs(q.y)); ex[2] = Math.max(ex[2], Math.abs(q.z)); }
      const thin = ex.indexOf(Math.min(...ex)), L = [lp.x, lp.y, lp.z], rho = Math.sqrt([0, 1, 2].filter(i => i !== thin).reduce((a, i) => a + (L[i] / (ex[i] * .85)) ** 2, 0));
      const e = Math.max(clamp((rho - .5) / .32, 0, 1), clamp(1 - th / (big * .5), 0, 1));
      if (o.kind === 'find') return { o, pW, nW, th, e, big, kind: 'body', label: o.name.toLowerCase() };
      return { o, pW, nW, th, e, big, kind: e > .5 ? 'edge' : e > .25 ? 'shoulder' : 'middle', short: e > .5 ? 'the edge' : e > .25 ? 'between the edge and the middle' : 'the thick middle', label: e > .5 ? 'the edge: a blow here knocks off a flake' : e > .25 ? 'between edge and middle: a flake, or a crack' : 'the thick middle: only a hard blow splits it' }; }
    if (o.kind === 'stick') { const t = o.mesh.worldToLocal(pW.clone()).x / (o.len / 2); return { o, pW, nW, t, kind: Math.abs(t) > .7 ? 'end' : 'middle', short: Math.abs(t) > .7 ? 'the end' : 'the middle', label: Math.abs(t) > .7 ? 'one end of the stick' : 'the middle of the stick' }; }
    return { o, pW, nW, kind: 'body', label: o.smash ? 'the crushed root' : 'the root' };
  }
  const ZCOL = { edge: '#8fd07a', shoulder: '#f2d06a', middle: '#f2a43a', end: '#8fd07a', body: '#e0c090' };
  // ---------------------------------------------------------------- input
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
  const marker = new THREE.Mesh(new THREE.RingGeometry(.005, .008, 24), new THREE.MeshBasicMaterial({ color: '#fff', side: THREE.DoubleSide, depthTest: false, transparent: true })); marker.renderOrder = 9; marker.visible = false; scene.add(marker);
  let arrowObj = null; const arrowMat = new THREE.MeshBasicMaterial({ color: '#f2a43a', depthTest: false, transparent: true, opacity: .9 });
  function drawArrow(a, b) { if (arrowObj) scene.remove(arrowObj); arrowObj = null; if (!a || !b) return;
    const mid = a.clone().lerp(b, .5); mid.y += Math.max(.04, a.distanceTo(b) * .35); const curve = new THREE.QuadraticBezierCurve3(a, mid, b), g = new THREE.Group();
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 30, .0022, 6), arrowMat); tube.renderOrder = 10; g.add(tube);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(.007, .02, 10), arrowMat); tip.renderOrder = 10; const d = curve.getTangent(1); tip.position.copy(b).addScaledVector(d, -.009); tip.quaternion.setFromUnitVectors(V(0, 1, 0), d); g.add(tip);
    const dot = new THREE.Mesh(new THREE.SphereGeometry(.0045, 10, 8), arrowMat); dot.position.copy(a); dot.renderOrder = 10; g.add(dot); arrowObj = g; scene.add(g); }
  const setMouse = ev => { const r = cv.getBoundingClientRect(); mouse.set((ev.clientX - r.left) / r.width * 2 - 1, -(ev.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(mouse, cam); };
  function pick(ev) { setMouse(ev); const h = ray.intersectObjects(objs.map(o => o.mesh))[0]; return h ? { hit: h, o: h.object.userData.o } : null; }
  function tip(ev, h) { const t = Q('tip'); if (!ev) { t.style.display = 'none'; return; } const r = box.getBoundingClientRect(); t.innerHTML = h; t.style.display = 'block'; t.style.left = ev.clientX - r.left + 14 + 'px'; t.style.top = ev.clientY - r.top + 12 + 'px'; }
  let drag = null;
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('pointerdown', ev => { const p = pick(ev); cv.setPointerCapture(ev.pointerId);
    if (p && ev.button === 2) drag = { mode: 'turn', o: p.o, x: ev.clientX, y: ev.clientY };
    else if (p && ev.button === 0) drag = { mode: 'arrow', from: zoneAt(p.o, p.hit), x: ev.clientX, y: ev.clientY, moved: 0 };
    else drag = { mode: 'orbit', x: ev.clientX, y: ev.clientY }; });
  cv.addEventListener('pointermove', ev => { const p = pick(ev);
    if (drag && drag.mode === 'orbit') { orbit.th -= (ev.clientX - drag.x) * .006; orbit.ph = clamp(orbit.ph - (ev.clientY - drag.y) * .005, .15, 1.45); drag.x = ev.clientX; drag.y = ev.clientY; placeCam(); return; }
    if (drag && drag.mode === 'turn') { const o = drag.o; o.mesh.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), (ev.clientX - drag.x) * .012)).premultiply(new THREE.Quaternion().setFromAxisAngle(V(Math.cos(orbit.th), 0, -Math.sin(orbit.th)), (ev.clientY - drag.y) * .012)); drag.x = ev.clientX; drag.y = ev.clientY; settle(o); return; }
    if (p) { const z = zoneAt(p.o, p.hit); marker.visible = true; marker.position.copy(z.pW).addScaledVector(z.nW, .001); marker.quaternion.setFromUnitVectors(V(0, 0, 1), z.nW); marker.material.color.set(ZCOL[z.kind] || '#fff'); tip(ev, `<b>${esc(p.o.name)}</b>: ${esc(z.label)}`); }
    else { marker.visible = false; tip(); }
    if (drag && drag.mode === 'arrow') { drag.moved = Math.max(drag.moved, Math.hypot(ev.clientX - drag.x, ev.clientY - drag.y)); let end = p && p.o !== drag.from.o ? zoneAt(p.o, p.hit).pW : null;
      if (!end) { setMouse(ev); end = V(0, 0, 0); ray.ray.intersectPlane(new THREE.Plane(V(0, 1, 0), -(topY() + .03)), end); }
      if (drag.moved > 6 && end) drawArrow(drag.from.pW, end); } });
  cv.addEventListener('pointerup', ev => { const d = drag; drag = null; if (!d || d.mode !== 'arrow') return; const p = pick(ev);
    if (d.moved <= 6) { drawArrow(); ui.sel = d.from.o; ui.arrow = null; refresh(); return; }
    if (p && p.o !== d.from.o) { ui.arrow = { from: d.from, to: zoneAt(p.o, p.hit) }; ui.sel = p.o; drawArrow(ui.arrow.from.pW, ui.arrow.to.pW); }
    else if (!p) { ui.arrow = { from: d.from, to: { o: null, kind: 'bench', label: ui.place === 'stone' ? 'the flat stone' : 'the bare ground', pW: d.from.pW.clone().setY(topY()) } }; drawArrow(d.from.pW, ui.arrow.to.pW); }
    else { drawArrow(); ui.arrow = null; }
    refresh(); });
  cv.addEventListener('wheel', ev => { orbit.r = clamp(orbit.r * (1 + Math.sign(ev.deltaY) * .08), .25, 2.2); placeCam(); ev.preventDefault(); }, { passive: false });
  // ---------------------------------------------------------------- doing it
  function actOk(k, a) { const f = a.from.o, t = a.to.o; if (ACTS[k].stone && ui.place !== 'stone') return 'needs a flat stone to work on';
    if (k === 'scrape' && !(f.kind === 'stone' && f.edge > .15)) return 'the first thing has no edge to scrape with';
    if (f.kind === 'find' && k !== 'throw') return 'it is too small to work with'; if (!t && k === 'hit') return 'draw the arrow onto something'; return ''; }
  const forceWord = f => f < .25 ? 'gentle' : f < .55 ? 'medium' : f < .8 ? 'hard' : 'as hard as they can';
  function aimed(a) { const P = PEOPLE()[ui.who], t = a.to; if (!t.o || !P) return t;
    const spread = (1 - P.skill) * (ui.place === 'stone' ? .45 : .8) * (ui.act === 'throw' ? 2 : 1), s = sizeOf(t.o), big = Math.max(s.x, s.y, s.z) * .35 * spread;
    if (big < 1e-4) return t; for (let k = 0; k < 8; k++) { const from = t.pW.clone().add(V(rnd() - .5, rnd() - .5, rnd() - .5).multiplyScalar(2 * big)).addScaledVector(t.nW, .05), h = new THREE.Raycaster(from, t.nW.clone().negate()).intersectObject(t.o.mesh)[0]; if (h) return zoneAt(t.o, h); }
    return t; }
  let tx = null; // what changed in this action, for the host
  function doIt() {
    const a = ui.arrow; if (!a) return; const why = actOk(ui.act, a); if (why) return say('Cannot: ' + why + '.', 'bad');
    const P = PEOPLE()[ui.who] || { name: 'Someone', skill: .3 }, f = clamp(ui.force + (rnd() - .5) * (1 - P.skill) * .35, .03, 1), real = aimed(a), missed = real !== a.to && real.kind !== a.to.kind;
    animate(a.from.o, real, () => { tx = { gone: [], made: [], changed: new Set() };
      const r = resolve(a.from, real, f, P); const text = (missed ? `${P.name} aimed at ${a.to.short || a.to.label} but hit ${real.short || real.label}. ` : '') + r.text;
      say(text, r.cls); ui.arrow = null; drawArrow();
      if (api.result) { const made = tx.made.filter(o => objs.includes(o)); const res = api.result({ who: P.id, act: ui.act, force: f, text, ok: r.cls === 'good', gone: tx.gone, made: made.map(toData), changed: [...tx.changed].filter(o => objs.includes(o) && !made.includes(o)).map(toData), use: r.use }) || [], ids = Array.isArray(res) ? res : res.ids || [];
        made.forEach((o, i) => { if (ids[i] != null) o.tid = ids[i]; }); for (const [a, c] of res.renamed || []) for (const o of objs) if (o.tid === a) o.tid = c; }
      tx = null; refresh(); });
  }
  function animate(o, to, done) { if (ui.act === 'press' || ui.act === 'scrape' || !to.o) { done(); return; }
    const start = o.mesh.position.clone(), q0 = o.mesh.quaternion.clone(), lift = start.clone(); lift.y += .08; const hitAt = to.pW.clone().addScaledVector(to.nW, .02), t0 = performance.now(); let clacked = 0;
    (function step(now) { const t = (now - t0) / 420; if (t < .5) o.mesh.position.lerpVectors(start, lift, t * 2); else if (t < .8) o.mesh.position.lerpVectors(lift, hitAt, (t - .5) / .3); else if (t < 1) o.mesh.position.lerpVectors(hitAt, start, (t - .8) / .2);
      if (t >= .8 && !clacked) { clacked = 1; clack(ui.force); } if (t < 1) requestAnimationFrame(step); else { o.mesh.position.copy(start); o.mesh.quaternion.copy(q0); done(); } })(t0); }
  let actx = null; function clack(f) { try { actx = actx || new AudioContext(); const n = actx.createBufferSource(), b = actx.createBuffer(1, 2400, 48000), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / 260); n.buffer = b; const g = actx.createGain(); g.gain.value = .2 + .6 * f; const bp = actx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2400; n.connect(bp).connect(g).connect(actx.destination); n.start(); } catch (e) {} }
  // ---------------------------------------------------------------- stone breaks along planes through its real shape
  function cutStone(o, nW, pW) {
    const inv = new THREE.Matrix4().copy(o.mesh.matrixWorld).invert(), nL = nW.clone().transformDirection(inv), pL = pW.clone().applyMatrix4(inv), d0 = nL.dot(pL), A = [], B = [];
    for (const p of hullPts(o.hull)) (nL.dot(p) - d0 > 0 ? A : B).push(p.clone());
    for (const [p, q] of hullEdges(o.hull)) { const sp = nL.dot(p) - d0, sq = nL.dot(q) - d0; if (sp * sq < 0) { const x = p.clone().lerp(q, sp / (sp - sq)); A.push(x.clone()); B.push(x); } }
    const W = arr => arr.map(p => p.applyMatrix4(o.mesh.matrixWorld)), old = o.cuts.map(k => ({ n: k.n.clone().transformDirection(o.mesh.matrixWorld), p: k.p.clone().applyMatrix4(o.mesh.matrixWorld), ground: k.ground }));
    return { A: W(A), B: W(B), cutsA: old.concat([{ n: nW.clone().negate(), p: pW.clone() }]), cutsB: old.concat([{ n: nW.clone(), p: pW.clone() }]) };
  }
  function gone(o) { if (tx && o.tid != null) tx.gone.push(o.tid); removeObj(o); }
  function pieceFrom(o, pts, cuts, extra) { if (pts.length < 4 || volume(hullOf(pts)) < 2e-8) return null; const n = makeStone(o.mat, pts, cuts, extra); layFlat(n); if (tx) tx.made.push(n); return n; }
  function layFlat(o) { let best = [0, 0, 0], bh = 9; for (const q of [[0, 0, 0], [Math.PI / 2, 0, 0], [0, 0, Math.PI / 2], [Math.PI, 0, 0]]) { o.mesh.rotation.set(q[0], o.mesh.rotation.y, q[2]); o.mesh.updateMatrixWorld(); const h = sizeOf(o).y; if (h < bh - 1e-4) { bh = h; best = q; } } o.mesh.rotation.set(best[0], o.mesh.rotation.y, best[2]); settle(o); }
  function nudge(o, dir, d) { o.mesh.position.addScaledVector(dir.clone().setY(0).normalize(), d); settle(o); }
  const edgeQuality = (mat, thin) => clamp(MAT[mat].knap * (.45 + .55 * thin), 0, 1);
  function fakeZone(o) { const bb = new THREE.Box3().setFromObject(o.mesh), c = V(0, 0, 0); bb.getCenter(c); const dir = V(rnd() - .5, -.2, rnd() - .5).normalize(), h = new THREE.Raycaster(c.clone().addScaledVector(dir, -.3), dir).intersectObject(o.mesh)[0]; return h ? zoneAt(o, h) : { o, pW: c, nW: dir.negate(), e: .5, kind: 'shoulder', th: .03, big: .05 }; }
  function resolve(from, at, f, P) {
    const A = from.o, T = at.o, act = ui.act;
    if (act === 'press') return pressGrind(A, T, f);
    if (act === 'scrape') return scrape(A, T, at, P);
    if (!T) { if (A.kind === 'stone') return hitStone(fakeZone(A), { hard: ui.place === 'stone' ? 6.5 : 6 }, .5 * Math.min(A.mass, 1.5) * Math.pow(f * 12, 2) * (ui.place === 'stone' ? 1 : .35), true); return { text: `The ${A.name.toLowerCase()} lands with a thump. Nothing more.` }; }
    const E = .5 * Math.min(A.mass, 1.5) * Math.pow(f * 9 * (act === 'throw' ? 1.6 : 1), 2);
    if (T.kind === 'find') { if (A.kind !== 'stone') return { text: 'Nothing happens.' }; const r = api.test ? api.test(T.tid, 'strike', { striker: A.mat }) : null; if (/spark/i.test(r || '')) sparks(at.pW); return { text: r || 'It just crumbles.', cls: /spark/i.test(r || '') ? 'good' : '' }; }
    if (T.kind === 'root') return A.kind === 'stone' ? smashRoot(T, E) : { text: 'The root just bends.' };
    if (T.kind === 'stick') { if (at.kind === 'middle' && E > 3 + 4 * T.r * 100) return snapStick(T, at); if (at.kind === 'end' && A.kind === 'stone') { T.fray = (T.fray || 0) + 1; if (tx) tx.changed.add(T); return { text: 'The end of the stick splinters into a ragged brush. A sharp edge would cut it cleaner.' }; } return { text: 'The stick bounces. Hit harder, or on the middle, to snap it.' }; }
    if (T.kind === 'stone') { const r = hitStone(at, { hard: MAT[A.mat].hard }, E, false, from);
      if (A.kind === 'stone' && MAT[A.mat].tough < .5 && E > 6 && rnd() < .35) { const r2 = hitStone(fakeZone(A), { hard: MAT[T.mat].hard }, E * .4, true); r.text += ` The ${A.name.toLowerCase()} in ${P.name}'s hand chipped too: ${r2.text.charAt(0).toLowerCase() + r2.text.slice(1)}`; }
      return r; }
    return { text: 'Nothing happens.' };
  }
  function hitStone(at, hammer, E, thrown, from) {
    const T = at.o, M = MAT[T.mat], Eeff = E * clamp(hammer.hard / M.hard, .2, 1.15);
    const inDir = from ? at.pW.clone().sub(from.pW).normalize() : at.nW.clone().negate(), cosA = clamp(inDir.dot(at.nW.clone().negate()), 0, 1);
    const thick = Math.max(.002, at.th), splitNeed = 3 + 40 * T.mass * M.tough, flakeNeed = (.6 + 12 * (1 - at.e) ** 2) * M.tough * 2 * (.6 + .4 * cosA);
    if (hammer.hard < M.hard - 2.5) return { text: `The ${T.name.toLowerCase()} is far harder. Nothing gives.` };
    if (at.e > .3 && Eeff > flakeNeed && !(at.e < .55 && Eeff > splitNeed)) {
      const depth = Math.min(thick * .45, clamp(.004 + .004 * Math.sqrt(Eeff / flakeNeed), .004, .016)) * (.55 + .45 * cosA);
      const nCut = at.nW.clone().lerp(inDir.clone().negate(), .25).normalize(), c = cutStone(T, nCut, at.pW.clone().addScaledVector(at.nW, -depth)), volA = c.A.length >= 4 ? volume(hullOf(c.A)) : 0;
      if (volA < 1e-8) return { text: 'Only a little dust comes off.' };
      if (volA > .45 * T.vol) return splitAt(T, at, inDir, Eeff, splitNeed);
      const thin = clamp(1 - depth / .012, 0, 1), crumble = M.knap < .5 && rnd() < .55;
      gone(T); const core = pieceFrom(T, c.B, c.cutsB, { name: T.mat === 'flint' ? 'Flint core' : 'Chipped cobble', edge: Math.max(T.edge || 0, edgeQuality(T.mat, .3) * .7), scars: (T.scars || 0) + 1 });
      let fl = null; if (!crumble) { fl = pieceFrom(T, c.A, c.cutsA, { name: T.mat === 'flint' ? (thin > .5 ? 'Thin flint flake' : 'Flint flake') : 'Cobble flake', edge: edgeQuality(T.mat, thin) });
        if (fl) { const h = at.nW.clone().setY(0); if (h.length() < .3) h.copy(cam.position).sub(at.pW).setY(0); const sz = core ? sizeOf(core) : V(.05, .05, .05); fl.mesh.position.copy((core || fl).mesh.position).addScaledVector(h.normalize(), Math.max(sz.x, sz.z) / 2 + .04); settle(fl); } }
      if (core && core.scars >= 4 && core.mat === 'flint' && core.mass > .15) core.name = 'Flint core, worked all round';
      if (core && core.scars >= 3 && core.mat === 'cobble') core.name = 'Cobble with a rough edge';
      ui.sel = fl || core;
      if (crumble) return { text: 'A piece breaks off the edge but crumbles into grit: river cobble does not break cleanly. The cobble keeps a rough, ragged edge.' };
      return { text: T.mat === 'flint' ? `Crack! A ${thin > .5 ? 'thin, glassy' : 'thick'} flake springs off the edge. Its rim is ${fl.edge > .75 ? 'razor sharp' : fl.edge > .5 ? 'sharp' : 'sharp in places'}.${cosA < .5 ? ' A glancing blow takes thinner flakes.' : ' A more glancing blow would take a thinner one.'}` : 'A thick, dull flake breaks off the cobble. It has an edge, of sorts.', cls: 'good', use: 'cut' };
    }
    if (Eeff > splitNeed) return splitAt(T, at, inDir, Eeff, splitNeed);
    if (Eeff > splitNeed * .4) return { text: `A dull crack, and a white bruise where it hit. ${at.e < .3 ? 'The middle is thick: it would take a much harder blow to split it, or hit nearer the edge.' : 'A little harder and something would come off.'}` };
    return { text: thrown ? 'It bounces off.' : `Tock. ${at.e > .55 ? 'Too gentle: the edge holds.' : 'The stone does not even notice.'}` };
  }
  function splitAt(T, at, inDir, E, need) {
    let n = inDir.clone().cross(at.nW); if (n.length() < .2) n = inDir.clone().cross(V(0, 1, 0)); if (n.length() < .2) n = V(1, 0, 0); n.normalize();
    const c = cutStone(T, n, at.pW.clone().addScaledVector(inDir, .005)); gone(T);
    const nm = T.mat === 'flint' ? 'Half a flint nodule' : 'Half a cobble';
    const a = pieceFrom(T, c.A, c.cutsA, { name: nm, edge: edgeQuality(T.mat, .2) * .6 }), b = pieceFrom(T, c.B, c.cutsB, { name: nm, edge: edgeQuality(T.mat, .2) * .6 });
    if (a) nudge(a, n, .035); if (b) nudge(b, n.clone().negate(), .035);
    let extra = '';
    if (T.mat === 'flint' && E > need * 2.5) { for (const p of [a, b]) if (p && p.mass > .03) { const z = fakeZone(p), nn = V(rnd() - .5, rnd() - .5, rnd() - .5).normalize(), cc = cutStone(p, nn, z.pW.clone().lerp(p.mesh.position, .6)); tx.made = tx.made.filter(x => x !== p); removeObj(p);
      const x = pieceFrom(p, cc.A, cc.cutsA, { name: 'Flint chunk', edge: edgeQuality('flint', .3) * .8 }), y = pieceFrom(p, cc.B, cc.cutsB, { name: 'Flint chunk', edge: edgeQuality('flint', .3) * .8 }); if (x) nudge(x, nn, .02); if (y) nudge(y, nn.clone().negate(), .02); }
      extra = ' Far too hard: it shattered into chunks with sharp but awkward edges.'; }
    ui.sel = objs[objs.length - 1];
    return { text: `${T.mat === 'flint' ? 'Crack!' : 'Clack!'} The ${T.name.toLowerCase()} splits in two through the middle. ${T.mat === 'flint' ? 'Inside it is dark and glassy, and the break has sharp rims.' : 'The broken faces are rough and grainy.'}${extra}`, cls: 'good', use: T.mat === 'flint' ? 'cut' : null };
  }
  function sparks(p) { const g = new THREE.Group(); for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(.0015, 4, 3), new THREE.MeshBasicMaterial({ color: '#ffd070' })); m.position.copy(p); m.userData.v = V(rnd() - .5, rnd() * .8, rnd() - .5).multiplyScalar(.004); g.add(m); } scene.add(g); let k = 0;
    (function step() { k++; for (const m of g.children) { m.position.add(m.userData.v); m.userData.v.y -= .0003; } if (k < 30) requestAnimationFrame(step); else scene.remove(g); })(); }
  // ---------------------------------------------------------------- roots and sticks
  function showSmash(T) { const s = [1, .7, .45, .3][T.smash]; T.mesh.scale.set(1 + (1 - s) * .3, s, 1 + (1 - s) * .5); T.mesh.material.color.set(T.smash >= 2 ? MAT.root.inside : T.smash ? '#b08a58' : MAT.root.skin); settle(T); T.name = ['Root', 'Bruised root', 'Smashed root', 'Root pulp'][T.smash]; }
  function smashRoot(T, E) { if (E < 1.5) return { text: 'The root dents a little.' }; T.smash = Math.min(3, T.smash + (E > 12 ? 2 : 1)); showSmash(T); if (tx) tx.changed.add(T);
    return { text: T.smash >= 2 ? `The root bursts into wet fibres. Juice runs out onto ${ui.place === 'stone' ? 'the stone' : 'the ground and soaks away'}. ${ui.place === 'stone' ? 'On the flat stone you could press the rest out.' : 'On a flat stone you could catch it better.'} The fibres could be pulled apart.` : 'The root splits and bruises. A few drops of juice.', cls: 'good' }; }
  function pressGrind(A, T, f) {
    if (T && T.kind === 'root') { if (T.smash < 1) return { text: 'The whole root just rolls away under the stone. Crush it first.' }; if (T.juice <= 0) return { text: 'Nothing more comes out. Only dry fibres are left.' };
      T.juice = 0; if (tx) tx.changed.add(T); const m = new THREE.Mesh(new THREE.CircleGeometry(.03, 24), new THREE.MeshStandardMaterial({ color: '#d8c070', roughness: .15, transparent: true, opacity: .75 })); m.rotation.x = -Math.PI / 2; m.position.set(T.mesh.position.x + .03, topY() + .0008, T.mesh.position.z); scene.add(m); puddles.push(m);
      return { text: 'Leaning on the stone, they grind the pulp against the flat rock. Juice gathers in a shallow dip of the stone: bitter and sticky. Something hollow would carry it away.', cls: 'good' }; }
    const S = T || A; if (S.kind !== 'stone') return { text: 'Nothing comes of it.' };
    const low = new THREE.Box3().setFromObject(S.mesh).min.y, c = cutStone(S, V(0, -1, 0), V(S.mesh.position.x, low + .004 + .004 * f, S.mesh.position.z)); if (c.B.length < 4) return { text: 'It slides about.' };
    gone(S); const g = pieceFrom(S, c.B, c.cutsB.map((k, i, arr) => i === arr.length - 1 ? Object.assign(k, { ground: true }) : k), { name: S.name.replace(/^(Ground )?/, 'Ground '), edge: Math.min(1, (S.edge || 0) * 1.1), scars: S.scars }); if (g) settle(g); ui.sel = g;
    return { text: `They grind it round and round on the flat stone with sand and water. Slowly one face goes flat and smooth.${g && g.edge > .3 ? ' The edge comes out tougher and keener.' : ''}`, cls: 'good' }; }
  function snapStick(T, at) { const lp = T.mesh.worldToLocal(at.pW.clone()).x, l1 = T.len / 2 + lp, l2 = T.len / 2 - lp; gone(T);
    const mk = (len, off) => { const s = makeStick({ len: Math.max(.03, len), r: T.r, name: 'Broken stick' }); s.mesh.quaternion.copy(T.mesh.quaternion); s.mesh.position.copy(T.mesh.position).add(V(off, 0, 0).applyQuaternion(T.mesh.quaternion)); settle(s); if (tx) tx.made.push(s); return s; };
    ui.sel = mk(l1, -T.len / 2 + l1 / 2 - .01); mk(l2, T.len / 2 - l2 / 2 + .01); return { text: 'Snap! The stick breaks in two, with sharp splintered ends.', cls: 'good' }; }
  function shapePoint(T, sign, pt) { const pos = T.mesh.geometry.attributes.position; for (let i = 0; i < pos.count; i++) { const x = pos.getX(i) * sign; if (x > T.len / 2 - .05) { const k = 1 - pt * (x - (T.len / 2 - .05)) / .05; pos.setY(i, pos.getY(i) * Math.max(.08, k)); pos.setZ(i, pos.getZ(i) * Math.max(.08, k)); } } pos.needsUpdate = true; T.mesh.geometry.computeVertexNormals(); }
  function scrape(A, T, at, P) { if (!T) return { text: 'There is nothing to scrape.' };
    if (T.kind === 'stick') { if (at.kind !== 'end') return { text: 'Shavings curl off the middle of the stick. Scraping one end would shape a point.' };
      const add = A.edge * (.25 + .25 * P.skill); T.point = clamp((T.point || 0) + add, 0, 1); shapePoint(T, Math.sign(at.t) || 1, add); if (tx) tx.changed.add(T);
      T.name = T.point > .7 ? 'Pointed stick' : 'Half-pointed stick'; return { text: T.point > .7 ? 'Curl by curl, the end comes to a sharp point.' : `Shavings curl off. The end is getting thinner${A.edge < .5 ? ', slowly: a sharper edge would cut faster' : ''}.`, cls: 'good', use: 'cut' }; }
    if (T.kind === 'root') return { text: 'The skin of the root peels off in strips. The white flesh underneath is juicy.' };
    return { text: 'The edge squeals on the stone and gets blunt.' }; }
  // ---------------------------------------------------------------- what a thing is good for, from its shape and stuff
  function goodFor(o) { const s = sizeOf(o), big = Math.max(s.x, s.y, s.z), out = {};
    if (o.kind === 'stone') { const hand = clamp(1 - Math.abs(o.mass - .45) / .6, 0, 1), round = o.cuts.length ? .4 : 1;
      out.cut = Math.round(100 * o.edge * clamp(big / .05, .3, 1)); out.scrape = Math.round(85 * o.edge); out.pound = Math.round(100 * hand * round * MAT[o.mat].tough);
      out.chop = Math.round(100 * o.edge * clamp(o.mass / .5, 0, 1) * .8); out.throw = Math.round(60 * clamp(1 - Math.abs(o.mass - .3) / .5, 0, 1)); }
    if (o.kind === 'stick') { out.dig = Math.round(30 + 50 * (o.point || 0)); out.pierce = Math.round(60 * (o.point || 0) * clamp(o.len / .3, 0, 1)); out.throw = Math.round(20 * clamp(o.len / .3, 0, 1)); }
    if (o.kind === 'root') { out.eat = o.smash >= 2 ? 40 : 20; out.bind = o.smash >= 2 ? 25 : 0; }
    return out; }
  // ---------------------------------------------------------------- panels
  function say(t, cls) { Q('log').insertAdjacentHTML('afterbegin', `<p class="${cls || ''}">${esc(t)}</p>`); }
  function refresh() {
    const ppl = PEOPLE(); if (ui.who >= ppl.length) ui.who = 0;
    Q('place').innerHTML = api.places ? `<h3>Where you work</h3>${api.places.map(([k, n]) => `<button data-pl="${k}" class="${ui.place === k ? 'on' : ''}">${esc(n)}</button>`).join('')}` : `<h3>Where you work</h3><div class="note">${ui.place === 'stone' ? 'On a big flat stone: steadier aim, and you can press and grind on it.' : 'On the bare ground: rough work only. A flat stone near rocks or in a cave allows more.'}</div>`;
    Q('who').innerHTML = ppl.map((p, i) => `<button data-w="${i}" class="${ui.who === i ? 'on' : ''}" title="${esc(p.says || '')}">${esc(p.name)}</button>`).join('') + (ppl[ui.who] ? `<div class="note">${esc(ppl[ui.who].name)} ${esc(ppl[ui.who].says || '')}. Skill decides how well the blow lands where you aim.</div>` : '<div class="note">Nobody is old enough.</div>');
    const st = api.stock(); Q('bring').innerHTML = st.length ? st.map(s => `<button data-b="${esc(s.k)}" ${s.n < 1 ? 'disabled' : ''} title="${esc(s.why || '')}">${esc(s.label)} <small class="note">${s.n >= 1 ? Math.floor(s.n) : s.why || 'none'}</small></button>`).join('') : '<p class="note">The band holds nothing to work with. Send people to gather.</p>';
    Q('objs').innerHTML = objs.map(o => `<div class="obj ${ui.sel === o ? 'sel' : ''}" data-o="${objs.indexOf(o)}"><span>${esc(o.name)}</span><small class="note">${o.mass >= .1 ? o.mass.toFixed(2) + ' kg' : Math.round(o.mass * 1000) + ' g'}</small></div>`).join('') || '<p class="note">Nothing yet.</p>';
    const o = ui.sel, card = Q('card'); if (o && objs.includes(o)) { const s = sizeOf(o), g = goodFor(o), tests = o.kind === 'find' && api.tests ? api.tests(o.tid) : [];
      card.style.display = 'block'; card.innerHTML = `<h1>${esc(o.name)}</h1><div class="note">${esc(o.note || (MAT[o.mat] || {}).note || '')}</div>
        <div class="row"><span>Weight</span><b>${o.mass >= .1 ? o.mass.toFixed(2) + ' kg' : Math.round(o.mass * 1000) + ' g'}</b></div><div class="row"><span>Size</span><b>${Math.round(s.x * 100)} × ${Math.round(s.z * 100)} × ${Math.round(s.y * 100)} cm</b></div>
        ${o.kind === 'stone' ? `<div class="row"><span>Edge</span><b>${o.edge > .75 ? 'razor sharp' : o.edge > .5 ? 'sharp' : o.edge > .2 ? 'rough' : 'none, rounded'}</b></div>` : ''}
        ${o.kind === 'find' ? `<h3>Examine it</h3>${tests.map(t => `<button data-t="${t.k}" ${t.why ? 'disabled' : ''} title="${esc(t.why || '')}">${esc(t.name)}</button>`).join('') || '<p class="note">Nothing more to learn by looking.</p>'}` : `<h3>Good for</h3>${Object.entries(g).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div class="row"><span>${GW[k]}</span><span class="bar"><i style="width:${v}%"></i></span><b>${v}</b></div>`).join('') || '<p class="note">Nothing much, as it is.</p>'}`}
        <div style="margin-top:8px"><button data-turn="y,.6">Turn ⟲</button><button data-turn="y,-.6">⟳</button><button data-turn="x,3.1416">Flip</button><button data-put="1">Put away</button></div>`;
      card.querySelectorAll('[data-turn]').forEach(x => x.onclick = () => { const [ax, a] = x.dataset.turn.split(','); o.mesh.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(ax === 'y' ? V(0, 1, 0) : V(1, 0, 0), +a)); settle(o); });
      card.querySelector('[data-put]').onclick = () => { removeObj(o); if (api.putAway) api.putAway(o.tid); refresh(); };
      card.querySelectorAll('[data-t]').forEach(x => x.onclick = () => { const r = api.test(o.tid, x.dataset.t); say(r, /Now the band knows/.test(r) ? 'good' : ''); const left = api.has ? api.has(o.tid) : true; if (!left) removeObj(o); refresh(); });
    } else card.style.display = 'none';
    const a = ui.arrow, act = Q('act'); act.style.display = a ? 'block' : 'none';
    if (a) { const why = actOk(ui.act, a);
      act.innerHTML = `<h3 style="margin-top:0">From ${esc(a.from.o.name.toLowerCase())}, ${esc(a.from.label)}</h3><h3>To ${a.to.o ? esc(a.to.o.name.toLowerCase()) + ', ' : ''}${esc(a.to.label)}</h3>
        <div>${Object.entries(ACTS).map(([k, A]) => { const w = actOk(k, a); return `<button data-a="${k}" class="${ui.act === k ? 'on' : ''}" ${w ? 'disabled' : ''} title="${esc(w || A.note)}">${A.name}</button>`; }).join('')}</div>
        <div class="note">${esc(ACTS[ui.act].note)}</div>${ui.act === 'scrape' ? '' : `<h3>Force: <span data-r="fw">${forceWord(ui.force)}</span></h3><input type="range" data-r="force" min="0" max="100" value="${Math.round(ui.force * 100)}">`}
        <button class="primary" data-r="doIt" ${why || !ppl[ui.who] ? 'disabled' : ''}>${why ? esc(why) : ppl[ui.who] ? `${esc(ppl[ui.who].name)} does it` : 'Nobody to do it'}</button><button data-r="cancel" style="width:100%;margin-top:4px">Cancel</button>`;
      act.querySelectorAll('[data-a]').forEach(x => x.onclick = () => { ui.act = x.dataset.a; refresh(); });
      if (Q('force')) Q('force').oninput = e => { ui.force = e.target.value / 100; Q('fw').textContent = forceWord(ui.force); };
      Q('doIt').onclick = doIt; Q('cancel').onclick = () => { ui.arrow = null; drawArrow(); refresh(); }; }
    root.querySelectorAll('[data-pl]').forEach(x => x.onclick = () => { ui.place = x.dataset.pl; buildBench(); refresh(); });
    root.querySelectorAll('[data-w]').forEach(x => x.onclick = () => { ui.who = +x.dataset.w; refresh(); });
    root.querySelectorAll('[data-b]').forEach(x => x.onclick = () => { const d = api.bring(x.dataset.b); if (typeof d === 'string') return say(d, 'bad'); const o = fromData(d); arrange(o); ui.sel = o; say(`Brought ${aName(o)}. ${o.note || (MAT[o.mat] || {}).note || ''}`); refresh(); });
    root.querySelectorAll('[data-o]').forEach(x => x.onclick = () => { ui.sel = objs[+x.dataset.o]; refresh(); });
    if (Q('done')) Q('done').onclick = () => api.close(); if (Q('reset')) Q('reset').onclick = () => { for (const o of objs.slice()) removeObj(o); for (const p of puddles) scene.remove(p); puddles = []; ui.arrow = null; drawArrow(); refresh(); };
  }
  // ---------------------------------------------------------------- start
  function resize() { const r = box.getBoundingClientRect(); ren.setSize(r.width, r.height, false); cam.aspect = r.width / Math.max(1, r.height); cam.updateProjectionMatrix(); }
  const ro = new ResizeObserver(resize); ro.observe(box); resize(); placeCam(); buildBench();
  for (const d of (api.onBench ? api.onBench() : [])) arrange(fromData(d));
  ui.sel = objs[0] || null; if (api.hello) say(api.hello); refresh();
  let alive = true; (function loop(t) { if (!alive) return; fireLight.intensity = api.fire ? .5 + .15 * Math.sin(t / 130) + .08 * Math.sin(t / 47) : 0; ren.render(scene, cam); requestAnimationFrame(loop); })(0);
  const ctl = { destroy() { alive = false; ro.disconnect(); ren.dispose(); root.innerHTML = ''; }, objs: () => objs, ui, refresh, doIt, zoneAt,
    scr: (o, dx, dy) => { const bb = new THREE.Box3().setFromObject(o.mesh), c = V(0, 0, 0), s = V(0, 0, 0); bb.getCenter(c); bb.getSize(s); c.x += (dx || 0) * s.x / 2; c.z += (dy || 0) * s.z / 2; c.y = bb.max.y - .002; c.project(cam); const r = box.getBoundingClientRect(); return [r.left + (c.x + 1) / 2 * r.width, r.top + (1 - c.y) / 2 * r.height]; },
    arrow: (ai, bi, act, force) => { const top = o => { const bb = new THREE.Box3().setFromObject(o.mesh), c = V(0, 0, 0); bb.getCenter(c); return zoneAt(o, new THREE.Raycaster(c.clone().setY(1), V(0, -1, 0)).intersectObject(o.mesh)[0]); };
      const A = objs[ai], B = bi == null ? null : objs[bi]; ui.arrow = { from: top(A), to: B ? top(B) : { o: null, kind: 'bench', label: 'the bench', pW: A.mesh.position.clone().setY(topY()) } }; ui.act = act || 'hit'; ui.force = force == null ? .5 : force; refresh(); } };
  return ctl;
}
