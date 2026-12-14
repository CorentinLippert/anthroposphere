// ------------------------------------------------------------- the hands-on bench inside the game (3D, loaded only when opened)
let b3 = null; // { ctl, place, tile }
async function openBench3d(tile) {
  if (!R || b3) return; const b = R.band; thingsInit(b);
  const t = tile == null ? b.camp : tile, place = workPlace(R, b, t), cave = R.cave[t] || (R.flat && R.flat[flatNear(R, t, 1)] === 1);
  ui.wasSpeedB = ui.speed; setSpeed(0); $('b3m').classList.add('on'); $('b3root').innerHTML = '<p style="padding:30px;color:#efe6d0">Laying things out…</p>';
  let mod; try { mod = await import('./bench/bench3d.js'); } catch (e) { $('b3root').innerHTML = `<p style="padding:30px;color:#efe6d0">The bench could not be opened here (${esc(String(e.message || e))}).</p><button onclick="closeBench3d()" style="margin-left:30px">Close</button>`; b3 = { ctl: null }; return; }
  const who = () => { const P = benchPeople(R, b); return P[(b3 && b3.ctl && b3.ctl.ui.who) || 0]; };
  const api = {
    title: place === 'stone' ? (cave ? 'The flat stone in the cave' : 'The big flat stone') : 'Working on the ground',
    intro: place === 'stone' ? 'A big flat stone to work on: blows land where they are aimed, and things can be pressed and ground on it.' : 'Kneeling on the bare ground. Rough work only: a flat stone near rocks or in a cave allows more.',
    hello: (b.benchLog || []).length ? '' : 'Bring things from the band\'s heaps, then drag from one thing to another.',
    seed: 1 + Math.floor(hash2(R.day, 9, R.seed) * 1e6), place, fire: b.fire.lit,
    people: () => benchPeople(R, b),
    stock: () => benchStock(R, b),
    bring: k => benchBring(R, b, k),
    onBench: () => benchOnBench(b),
    result: r => { const res = benchResult(R, b, r); ui.dirty = true; return res; },
    tests: tid => benchFindTests(R, b, tid),
    test: (tid, k, opts) => benchFindTest(R, b, tid, k, Object.assign({ who: (who() || {}).name }, opts)),
    has: tid => benchHas(b, tid),
    putAway: tid => benchPutAway(b, tid),
    close: () => closeBench3d(),
  };
  b3 = { ctl: null, place, tile: t }; b3.ctl = mod.mountBench($('b3root'), api);
}
function closeBench3d() { if (!b3) return; if (b3.ctl) b3.ctl.destroy(); b3 = null; $('b3m').classList.remove('on'); $('b3root').innerHTML = ''; setSpeed(ui.wasSpeedB || 1); refreshPanels(true); }
function openBench() { openBench3d(); } // old callers
