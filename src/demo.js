// ---------------------------------------------------------------- PREVIEW ONLY, never merge into the game:
// the band starts with an accepted shelter design and its material, and one storm comes once the shelter stands.
{ let step = 0;
  const demo = setInterval(() => {
    if (!R || !R.band) return; const b = R.band;
    if (step === 0) { step = 1; setTimeout(() => {
      b.stayPut = true; openWin('wPeople', true); $('wPeople').classList.remove('on'); syncMenu();
      const d = shNew(b, nameOf(R, b.people[0]), 0), n = 6, r = 1.7;
      for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2; d.parts.push({ id: ++d.nid, k: 'pole', x: Math.cos(a) * r, y: Math.sin(a) * r, tx: 0, ty: 0 }); }
      d.parts.push({ id: ++d.nid, k: 'tie', x: 0, y: 0, z: shTop(d.parts[0])[2] });
      shFrame(d, b.caps).faces.forEach(f => { if (f.mid[0] <= 1) d.cov[f.key] = ['grass', 'grass']; });
      d.council = 'yes'; d.councilV = JSON.stringify([d.parts, d.cov]);
      addItem(b, 'pole', 14); addItem(b, 'grass', 160); addItem(b, 'sinew', 8); setSpeed(3); startPlacing(d); step = 2;
    }, 900); }
    const s = (b.shelters || [])[0];
    if (step === 2 && s && !s.isNew && !b.storm) { b.storm = { day: R.day, w: .85 }; msg(R, 'A heavy storm comes in from the west.', 'warn'); step = 3; clearInterval(demo); }
  }, 300); }
