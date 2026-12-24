// ---------------------------------------------------------------- PREVIEW ONLY, never merge into the game:
// an empty house already stands at camp, with some of everything lying round the fire to try out what makes a building what it is.
{ const demo = setInterval(() => {
    if (!R || !R.band || !R.band.people) return; clearInterval(demo); setTimeout(() => {
      const b = R.band; for (const k of ['grass', 'stick', 'reed', 'hide', 'bark', 'sinew', 'bone', 'pole', 'clay', 'pebble', 'flint', 'log']) if (!matState(b, k)) b.mats[k] = 1;
      for (const [k, n] of [['grass', 45], ['stick', 60], ['reed', 20], ['pole', 14], ['pebble', 20], ['flint', 8], ['clay', 12], ['hide', 5], ['sinew', 6], ['bone', 6]]) addItem(b, k, n);
      b.finds.ochre = { n: 4, C: 0, known: {}, day: R.day };
      const make = (name, parts, joints) => { const d = { name, parts, joints }, e = evaluate(b, d), k = 'dm' + Object.keys(b.designs).length; b.designs[k] = { name, design: d, props: Object.assign({}, e.props, { caps: e.caps }) }; b.items[k] = 2; };
      make('Spear', [{ src: 'pole', ops: ['point', 'harden'] }], []); make('Hand axe', [{ src: 'flint', ops: ['knapHeavy'] }], []);
      const p = b.people[0], d = shNew(b, nameOf(R, p), R.day); SV_START.house[1](d); const J = shJudge(d, b.caps); J.F.faces.forEach(q => { if (!q.over.length) d.cov[q.key] = ['reed', 'reed', 'reed']; });
      const open = J.F.faces.filter(q => !q.over.length && q.slope > 1.2).sort((x, y) => y.mid[1] - x.mid[1])[0]; if (open) delete d.cov[open.key];
      d.council = 'yes'; d.councilV = JSON.stringify([d.parts, d.cov]); const why = shStartBuild(R, b, d); if (why) return toast(why); const s = b.shelters[b.shelters.length - 1]; for (const t of s.todo) { t.st = 2; sbDone(R, b, s, t, .8, p); } sbFinish(R, b, s, [p]);
      openShelterCard(s); if ($('sbPut')) $('sbPut').click();
    }, 900); }, 300); }
if (window.__game) Object.assign(window.__game, { keptSpots, shopRole, thingList, pfOpen, pfLib, pfPlan, pfPack, openShelterCard, thingName });
