// ---------------------------------------------------------------- PREVIEW ONLY, never merge into the game:
// the band already knows a few ways of doing things (woven mats, stitched hides, a net, baskets) and two fire pits, and a house drawn with them waits in the building screen.
{ const demo = setInterval(() => {
    if (!R || !R.band || !R.band.people) return; clearInterval(demo); setTimeout(() => {
      const b = R.band, o = (ref, x, y, a) => ({ ref, x, y, a: a || 0 }), zig = (x, y0, y1, n, amp) => { const p = []; for (let i = 0; i <= n * 10; i++) p.push([Math.round(x + amp * Math.sin(i / 10 * Math.PI)), Math.round(y0 + (y1 - y0) * i / (n * 10))]); return p; };
      const loops = (x0, x1, y, n) => { const p = []; for (let i = 0; i <= 120; i++) p.push([Math.round(x0 + (x1 - x0) * i / 120), Math.round(y + Math.sin(i / 120 * 6.283 * n) * 9)]); return p; };
      for (const k of ['grass', 'reed', 'hide', 'bark', 'sinew', 'bone', 'pole', 'clay', 'pebble', 'stick']) if (!matState(b, k)) b.mats[k] = 1;
      tqInit(b); const f = ['nettle', 'hemp', 'flax'].find(k => growsHere(R, k)) || 'sinew'; if (!matState(b, f)) b.mats[f] = 1;
      const way = (steps, yes) => { const t = newTech(b, steps, {}); t.who = nameOf(R, b.people[0]); t.name = tqLabel(b, t); TQ_NAMES['tq:' + t.id] = t.name; if (yes) { t.council = 'yes'; t.councilV = JSON.stringify(t.steps); } for (const p of b.people.filter(p => p.age >= 12).slice(0, 4)) giveSkill(p, 'tq:' + t.id, .6); return t; };
      const cord = k => ({ objs: ['', '#2', '#3'].map(x => o(f + (k * 3 + (x ? +x[1] : 1) > 1 ? '#' + (k * 3 + (x ? +x[1] : 1)) : ''), 160, 190)), g: [{ k: 'twist', pts: loops(100, 220, 188, 8) }] });
      const reeds = ['', '#2', '#3', '#4', '#5'].map((x, i) => o('reed' + x, 160, 200 - i * 6));
      const mat = way([{ objs: reeds, g: [{ k: 'weave', pts: zig(160, 166, 210, 8, 40) }] }], true);
      const sew = way([{ objs: [o('hide', 100, 200), o('hide#2', 187, 200), o('sinew', 144, 188), o('bone', 270, 200)], g: [{ k: 'sew', pts: zig(144, 188, 206, 8, 24) }] }], true);
      const net = way([cord(0), cord(1), cord(2), { objs: ['o:0', 'o:1', 'o:2'].map((x, i) => o(x, 160, 200 - i * 7)), g: [{ k: 'weave', pts: zig(160, 170, 210, 8, 40) }] }], true);
      way([{ objs: reeds.slice(0, 4).concat([o('stick', 160, 176)]), g: [{ k: 'weave', pts: zig(160, 160, 210, 8, 40) }] }], true);
      way([{ objs: [o('hide', 160, 150), o('fire', 160, 198)].map((x, i) => i ? x : Object.assign(x, { hold: 1 })), dur: 3, g: [] }], false);
      const S = kSpec0(), pit = madePit(b, Object.assign({}, S, { base: 'ring', wall: 'clay' }), 'Clay hearth'), kiln = madePit(b, Object.assign({}, S, { base: 'pit', wall: 'clay', top: 'chimney', tunnels: 2 }), 'Kiln with a chimney'); madeLearn(b);
      const key = t => supTech(b, t).prods[0].key, d = shNew(b, nameOf(R, b.people[0]), R.day); d.name = 'House of many hands'; SV_START.house[1](d); const J = shJudge(d, b.caps);
      J.F.faces.forEach(q => { if (!q.over.length) d.cov[q.key] = q.slope < 1.2 ? [key(mat), key(net)] : [key(sew)]; });
      const open = J.F.faces.filter(q => !q.over.length && q.slope > 1.2).sort((x, y) => y.mid[1] - x.mid[1])[0]; if (open) delete d.cov[open.key];
      d.fits = [{ f: pit, x: 0, y: .1 }]; d.council = 'yes'; d.councilV = JSON.stringify([d.parts, d.cov]);
      for (const [k, n] of [['reed', 60], ['hide', 14], ['sinew', 20], ['bone', 2], ['pebble', 20], ['clay', 30], ['pole', 10], [f, 30]]) addItem(b, k, n);
      openShelter(d.id); ui.sh.mode = 'cover'; ui.sh.mat = key(sew); ui.sh.fit = kiln; renderShelter();
    }, 900); }, 300); }
if (window.__game) Object.assign(window.__game, { newTech, tqSim, madeLearn, madeOf, supTech, shCur, kPhysics, giveSkill, openKiln, tqAccepted });
