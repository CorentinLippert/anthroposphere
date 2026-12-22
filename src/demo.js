// ---------------------------------------------------------------- PREVIEW ONLY, never merge into the game:
// the band starts with an accepted shelter design, a known way to twist cord and most covers seen once, but no poles or cord, and one storm comes once the shelter stands.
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
      addItem(b, 'grass', 60); for (const k of ['hide', 'bark', 'reed', 'sinew', 'pole']) if (!matState(b, k)) b.mats[k] = 1;
      // the method: three stems twisted together
      tqInit(b); const f = ['nettle', 'flax', 'hemp'].find(k => growsHere(R, k) && matNear(R, b.camp, k, 14)[0] >= 0) || 'grass'; if (!matState(b, f)) b.mats[f] = 1;
      const pts = []; for (let i = 0; i <= 120; i++) pts.push([100 + i, 188 + Math.sin(i / 120 * 6.283 * 8) * 9]);
      const t = newTech(b, [{ objs: ['', '#2', '#3'].map(x => ({ ref: f + x, x: 160, y: 190, a: 0 })), g: [{ k: 'twist', pts }] }], {}); t.who = nameOf(R, b.people[0]); t.council = 'yes'; t.councilV = JSON.stringify(t.steps); for (const p of b.people.filter(p => p.age >= 12).slice(0, 2)) giveSkill(p, 'tq:' + t.id, .6);
      setSpeed(3); startPlacing(d); step = 2;
    }, 900); }
    const s = (b.shelters || [])[0];
    if (step === 2 && s && !s.isNew && !b.storm) { b.storm = { day: R.day, w: .85 }; msg(R, 'A heavy storm comes in from the west.', 'warn'); step = 3; clearInterval(demo); }
  }, 300); }
