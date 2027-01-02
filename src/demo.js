// PREVIEW ONLY, never merge: bones to dig with, nuts and roots in the stores. The band can already plant small roots; the other plants are still to be found out. Around the camp stand plants of different ages
{ const go = () => { if (!R || !R.band || R.demoSow || !$('intro').hidden || $('planet').classList.contains('on')) return; const b = R.band; if (b.gone) return; R.demoSow = 1; if (R.day > 3) return;
  sowInit(R, b); b.mats.bone = 3; addItem(b, 'bone', 6); addFood(b, 'roots', .03); addFood(b, 'nuts', .02); b.fire.lit = true; b.fire.fuel = 9; b.miles = Object.assign(b.miles || {}, { tool: 0, fire: 0, sow: 0 });
  sowShelf(R, b); const p = b.people.find(p => p.age >= 14), K = Object.keys(SOW).filter(k => k !== 'seeds' && !sowWet(k) && sowFrom(R, b, k)), root = K.find(k => SOW[k].form === 'root');
  if (root) sowLearn(R, b, { k: root, who: nameOf(R, p), d: 20, pid: p.id }, p); b.moments = [];
  const S = R.S, x0 = b.camp % S, y0 = (b.camp / S) | 0, spots = []; for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const i = (y0 + y) * S + x0 + x; if (Math.hypot(x, y) > 1.8 && R.type[i] === 0 && !sowWhy(R, b, i, null, 1) && R.bioC[i] < 6) spots.push(i); } let n = 0;
  for (const a of [.05, .35, .7, 1.1]) for (const k of K.slice(0, 2)) { const i = spots[n++ * Math.max(1, Math.floor(spots.length / 9))]; if (i == null) continue; sowSprout(R, b, { i, k, day: R.day, who: nameOf(R, p) }); const s = R.srcs[R.srcs.length - 1]; if (s.idx !== i) continue; s.planted = R.day - a * srcGrowTime(s); if (a > 1) R.picked[i] = .1; }
  ui.dirty = true; ui.staticV = (ui.staticV || 0) + 1; centerOn(b.camp); R.demoOk = n + ' ' + root + ' ' + K; };
  setInterval(go, 400); }
