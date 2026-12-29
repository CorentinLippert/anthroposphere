// PREVIEW ONLY, never merge: three masters with unfinished ideas are waiting, and the council opens by itself
{ const go = () => { if (!R || !R.band || R.demoIdeas || !$('intro').hidden) return; const b = R.band; if (b.gone) return; R.demoIdeas = 1; if (R.day > 3) return;
  tqInit(b); for (const [k, n] of [['bone', 20], ['flint', 20], ['pebble', 20], ['stick', 40], ['pole', 10], ['sinew', 40], ['bark', 20], ['hide', 20], ['grass', 40], ['reed', 20], ['clay', 20]]) { b.mats[k] = 3; addItem(b, k, n); } b.miles = Object.assign(b.miles || {}, { tool: 0, fire: 0 }); b.fire.lit = true; b.fire.fuel = Math.max(b.fire.fuel || 0, 9);
  const P = b.people.filter(p => p.age >= 14), put = (w, d, p) => { (p.enl = p.enl || {})[d] = 1; (p.xp = p.xp || {})[d] = Math.max(p.xp[d] || 0, 130); return { w, who: nameOf(R, p), pid: p.id, day: R.day }; };
  b.signIdeas = [put('string', 'hunt', P[0]), put('needle', 'craft', P[1 % P.length]), put('rhythm', 'story', P[2 % P.length])]; b.metDay = R.day; b.tries = Math.max(b.tries || 0, 3);
  ui.dirty = true; centerOn(b.camp); setTimeout(() => { $('toast').style.display = 'none'; openLab(); let n = 0; const h = setInterval(() => { $('dusk').classList.remove('on'); if (++n > 15) clearInterval(h); }, 100); }, 600); };
  setInterval(go, 400); }
