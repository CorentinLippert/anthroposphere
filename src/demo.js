// PREVIEW ONLY, never merge: the bench opens on a hole, water, a fire and a stone
{ const go = () => { if (!R || !R.band || R.demoBoil || !$('intro').hidden) return; const b = R.band; if (b.gone) return; R.demoBoil = 1; if (R.day > 3) return;
  tqInit(b); for (const [k, n] of [['pebble', 30], ['bone', 12], ['stick', 30], ['flint', 8], ['clay', 6]]) { b.mats[k] = 3; addItem(b, k, n); } b.miles = Object.assign(b.miles || {}, { tool: 0, fire: 0 }); b.fire.lit = true; b.fire.fuel = Math.max(b.fire.fuel || 0, 9);
  b.techs = []; const T = newTech(b, [{ dur: 2, objs: [{ ref: 'stick#0', x: 270, y: 190, a: 1.5 }], g: [{ k: 'dig', pts: [[170, 204], [235, 204], [172, 206], [232, 206]] }] },
    { dur: 1, objs: [{ ref: 'fire#0', x: 60, y: 198, a: 0 }, { ref: 'pebble#0', x: 60, y: 174, a: 0, mv: { dx: 144, dy: 22 } }, { ref: 'water#0', x: 203, y: 213, a: 0 }] }], { place: 'ground' });
  setTimeout(() => { $('toast').style.display = 'none'; openTech(T.id); ui.tq.sel = 1; tqMarkSeen(T, 0); renderTech(); }, 3000); };
  setInterval(go, 400); }
