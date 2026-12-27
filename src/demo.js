// PREVIEW ONLY, never merge: a camp with a fire and three drawn baskets of different shapes already made, two of each, and the camera close to the people
{ const go = () => { if (!R || !R.band || R.demoBk || !$('intro').hidden) return; const b = R.band; if (b.gone) return; R.demoBk = 1; if (R.day > 3) return;
  for (const k of ['reed', 'grass', 'stick']) b.mats[k] = 3; addItem(b, 'reed', 60); addItem(b, 'stick', 30); b.miles = Object.assign(b.miles || {}, { tool: 0, fire: 0 }); b.fire.lit = true; b.fire.fuel = Math.max(b.fire.fuel || 0, 9);
  const left = b.tries, used = JSON.stringify(b.tqTries || {}), Z = (k, x, y, a) => ({ ref: k, x, y, a: a || 0 });
  for (const [r0, r1, h] of [[7, 15, 11], [8, 12, 18], [9, 12, 28]]) { const prof = vsEven(Array.from({ length: 24 }, (_, i) => [r0 + (r1 - r0) * Math.sin(i / 23 * 1.57), i / 23 * h])), v = { m: 'weave', src: 'reed', fin: 0, prof, ink: [] };
    const t = newTech(b, [{ objs: [Z('reed', 82, 194), Z('reed#2', 82, 196, .06), Z('reed#3', 82, 198, -.06), Z('reed#4', 82, 198)], g: [vsGesture(v, 222, Math.round(TQ_GY - prof[VS.n - 1][1] * VS.px / 2))] }], { place: 'ground' });
    for (let i = 0; i < 12 && (t.okN || 0) < 2; i++) { b.tqTries = {}; tqTry(R, b, t, b.people.filter(p => p.age >= 14)[i % 2].id); } b.tries = 3; tqCouncilTalk(R, b, t); }
  b.tries = left; b.tqTries = JSON.parse(used); ui.dirty = true; setTimeout(() => { $('toast').style.display = 'none'; cam.z = 130; centerOn(b.camp); }, 600); };
  setInterval(go, 400); }
