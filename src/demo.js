// PREVIEW ONLY, never merge: dry summer camp with materials and a fire. A low grass tent with its fire near the end wall is ready to build, a high house beside it is safe
{ const go = () => { if (!R || !R.band || R.demoFire || !$('intro').hidden || $('planet').classList.contains('on')) return; const b = R.band; if (b.gone) return; R.demoFire = 1; if (R.day > 3) return;
  for (const [k, n] of [['pole', 60], ['grass', 220], ['reed', 60], ['hide', 40], ['bark', 60], ['stick', 160], ['log', 12], ['pebble', 12]]) { b.mats[k] = 3; addItem(b, k, n); } b.fire.lit = true; b.miles = Object.assign(b.miles || {}, { tool: 0, fire: 0 });
  const mk = (k, x, nm) => { const d = shNew(b, shMaker(b), R.day); SV_START[k][1](d); d.fits = [{ f: 'fire', x, y: 0 }]; for (const f of shFrame({ parts: d.parts, cov: d.cov }, b.caps).faces) if (!(k === 'house' && Math.abs(f.mid[2] - 1.4) < .01)) d.cov[f.key] = ['grass', 'grass']; d.name = nm; d.who = shMaker(b); d.council = 'yes'; d.councilV = JSON.stringify([d.parts, d.cov]); return d; };
  mk('house', 0, 'High house'); const d = mk('tent', .75, 'Low tent'); if (!shStartBuild(R, b, d)) for (const t of b.shelters[0].todo) t.left = .02;
  ui.dirty = true; centerOn(b.camp); setTimeout(() => { $('toast').style.display = 'none'; openShelter(d.id); }, 700); };
  setInterval(go, 400); }
