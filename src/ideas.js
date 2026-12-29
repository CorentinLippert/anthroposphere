// ---------------------------------------------------------------- unfinished ideas: from the council to the bench
// People who know their work come to the council with an idea. They tell how far they got and what they cannot solve, and scratch it on
// the bench as a sketch with an open place in it (st.gap). The player adds what is missing, in their own way: with other things, other
// motions, more pictures. Nothing is checked against one right answer. The bench rules decide what comes of it, as for any other method.
// Two kinds share this: the ideas of experienced people (SIGN_WAYS in signs.js, chosen by signStep, kept in b.signIdeas), and those
// about the first fire (FIRE_IDEAS here, kept in b.fireIdeas), which follow from how far the tries really got (idTry reads the scene).
// Listening costs no topic and nobody has to agree: nothing is known before somebody has done it. Randomness uses hash2, never R.rnd.
const ID = { days: 6, tries: 3, look: .22 }; // somebody adds to a fire idea after so many days, or so many tries in vain; chance a day that foragers bring what an idea speaks of
const idO = (ref, x, y, a, more) => Object.assign({ ref, x, y, a: a || 0 }, more || {});
const idS = (objs, ...gap) => { const s = { objs }; if (gap.length && !gap[0]) s.g = gap.slice(1); else if (gap.length) s.gap = { n: objs.length, at: gap }; return s; }; // gap: open places; they close as soon as anything has been added to the picture
// with several open places, each closes when something is done near it
const idLeft = (st, n) => n <= 0 ? st.gap.at : n >= st.gap.at.length ? [] : st.gap.at.filter(([x, y]) => !(st.g || []).some(q => q.pts.some(p => Math.hypot(p[0] - x, p[1] - y) < 40)) && !st.objs.slice(st.gap.n).some(o => Math.hypot(o.x - x, o.y - y) < 40));
const idOpenGap = st => st.gap && Array.isArray(st.gap.at) ? idLeft(st, Math.max(st.objs.length + (st.g || []).length - st.gap.n, st.gap.was && st.gap.was !== JSON.stringify(st.objs) ? 1 : 0)) : [];
const idGo = (...at) => Object.assign(idS([], ...at), { go: [] }); // an open picture that goes on from the one before it; go, put: only these things, and where
const idCord = b => { const k = ['sinew', 'bark'].find(k => b && tqHave(b, k) >= 5) || 'sinew'; return { objs: [40, 100, 160, 220, 270].map((x, i) => idO(k + (i ? '#' + (i + 1) : ''), x, 200)), g: [{ k: 'twist', pts: Array.from({ length: 25 }, (_, i) => [20 + Math.round(280 * i / 24), 200 + (i % 2 ? 8 : -8)]) }] }; };
// the sketch that comes with each idea of SIGN_WAYS
const ID_DRAW = {
  bandage: b => [idS([idO('arm', 160, 190)], [165, 180])],
  poultice: b => [idS([idO('arm', 160, 190)], [165, 180])],
  tea: b => [idS([idO('f:willow', 110, 196)], [200, 190])],
  rhythm: b => [idS([idO('stick', 160, 202), idO('stick#2', 160, 130, 0, { mv: { dx: 0, dy: 66 } })]), idGo([160, 120])],
  bore: b => [idS([idO('bone', 160, 200)], [160, 168])],
  ornament: b => [idS([idO('bone', 160, 200)], [160, 168])],
  string: b => [idCord(b), Object.assign(idS([idO('pole', 160, 198, 0, { pr: { dx: 0, dy: 50 } })], [66, 180], [254, 180]), { go: ['o:0'], put: { 'o:0': [160, 186] } })], // the cord they can already make lies ready
  needle: b => [idS([idO('bone', 160, 200), idO('pebble', 160, 110, 0, { mv: { dx: 0, dy: 78 } })]), idS([idO('flint', 160, 188), idO('pebble', 190, 110, 0, { mv: { dx: 0, dy: 90 } })]),
    Object.assign(idGo([141, 176]), { go: ['o:0', 'o:1'], put: { 'o:0': [160, 200], 'o:1': [250, 200] } })], // the splinter and a sharp flake
  fishtrap: b => [idS([idO('reed', 160, 180), idO('reed#2', 160, 188), idO('reed#3', 160, 196), idO('stick', 160, 203)], null, { k: 'weave', pts: [[130, 176], [190, 180], [130, 183], [190, 186], [130, 190], [190, 194], [130, 197], [190, 200], [130, 204]] }), idGo([70, 190])],
  fatBoil: b => [idS([idO('fire', 90, 196), idO('pebble', 90, 180)]), idS([idO('water', 190, 200), idO('pebble', 190, 190), idO('bone', 245, 200)], [130, 185])],
  tar: b => [idS([idO('fire', 200, 196), idO('birchbark', 110, 200)], [155, 170])],
  green: b => [idS([idO('f:malachite', 160, 150)], [160, 192])],
  draft: b => [idS([idO('fire', 200, 196)], [90, 188])],
  blowpipe: b => [idS([idO('fire', 205, 196), idO('air', 40, 190, 0, { mv: { dx: 90, dy: 0 } })], [125, 188])],
  tube: b => [idS([idO('clay', 160, 196)], [160, 160])],
  bellows: b => [idS([idO('hide', 110, 196)], [210, 184])],
};
// the first fire. on: when it is open; done: what settles it; say, gap: how far they got, and what is missing; more: what others add later on
const FIRE_IDEAS = {
  dust: { name: 'Hot dust from two sticks', icon: 'smoke', by: ['craft', 'wood'], on: s => s.smoke, done: s => s.ember, saw: ['handDrill', 'plough'],
    say: 'If I rub one stick hard on the other, it smokes, and hot dust falls out. I am sure there is fire in that dust.',
    gap: 'But it falls on the bare ground and goes cold at once. Something should lie there to catch it, and I do not know what.',
    more: ['When the woods burned, the summer meadow went first, and the trees much later. Whatever burns that easily could catch the dust.'],
    draw: b => [idS([idO('stick', 160, 190), idO('stick#2', 160, 118, Math.PI / 2, { tn: 5, pr: { dx: 0, dy: 60 } })], [160, 204])] },
  hoof: { name: 'Make a spark stay', icon: 'sparks', by: ['craft', 'nature'], on: s => s.sparks, done: s => s.sparky, saw: ['strike'], wants: 'fungus',
    say: 'The yellow stone gives sparks when I strike it. Many of them, every time. That is half of a fire.',
    gap: 'But they die where they land. I tried dry grass, and even that is too slow for them. We need something that a single spark can creep into.',
    more: ['The old ones carried fire for days in a horn, without any flame. What glowed in there came off a tree. It was brown and soft, and it was not wood.',
      'Some old trees have hard grey hooves growing on the trunk. I broke one open, and inside it was soft as down. A spark could sit in that, but surely not in the hard outside.'],
    draw: b => [idS([idO('flint', 150, 188), idO('f:pyrite', 96, 120, 0, { mv: { dx: 50, dy: 52 } })], [222, 194])] },
  breath: { name: 'Keep the glow awake', icon: 'ember', by: ['craft', 'nature'], on: s => s.ember, done: s => s.glow,
    say: 'It glowed! We can make that again, as often as we want.',
    gap: 'But it goes dark before anything burns. Right after the glow something more has to happen, and I do not know what.',
    more: ['When the wind came past, the glow turned bright for a moment. We cannot wait for the wind, so we need something that does the same.'], next: 1 },
  wake: { name: 'From bright to burning', icon: 'glow', by: ['craft', 'nature'], on: s => s.glow && !s.bare, done: s => s.flame,
    say: 'The breath helps. I saw it turn from red to nearly white.',
    gap: 'Then it sank back. One short breath was not enough, and one that is too strong puts it out. Somebody has to find out how to go on from there.', more: [], next: 1 },
  feast: { name: 'Something for the glow to eat', icon: 'glow', by: ['craft', 'gather'], on: s => s.glow && s.bare, done: s => s.flame,
    say: 'The brown stuff from the tree holds the glow for as long as we like. With breath it gets very hot.',
    gap: 'But it never burns by itself. Something else has to take the fire over from it, and it must lie close.',
    more: ['A branch is much too thick for such a small glow. It has to be something thin and dry.'], next: 1 },
};
const idWay = k => FIRE_IDEAS[k] || SIGN_WAYS[k], idLines = W => [W.say || W.pitch, W.gap];
const idFireKnown = b => String(b.known.fireMadeBy || '').startsWith('tq'); // somebody has made a flame at the bench and knows how
const idSaw = b => { const s = b.fireSaw || (b.fireSaw = {}), F = b.mkFound || []; if (F.includes('handDrill') || F.includes('plough')) s.smoke = s.smoke || 1; if (F.includes('strike')) s.sparks = s.sparks || 1; return s; };
const idFire = b => idFireKnown(b) ? [] : Object.keys(b.fireIdeas || {}).filter(k => FIRE_IDEAS[k] && !b.fireIdeas[k].done);
const idTech = (b, k) => (b.techs || []).find(t => t.idea === k && !t.who) || null;
// ideas whose sketch lies on the bench
const idBench = b => idFire(b).filter(k => b.fireIdeas[k].heard > 0 && idTech(b, k)).concat((b.signIdeas || []).filter(x => x.on && !sgKnows(b, x.w) && idTech(b, x.w)).map(x => x.w));
const idRec = (b, k) => FIRE_IDEAS[k] ? (b.fireIdeas || {})[k] : (b.signIdeas || []).find(x => x.w === k);
const idSaid = (b, k) => { const W = idWay(k), r = idRec(b, k); return idLines(W).concat((W.more || []).slice(0, Math.max(0, (r.heard || 1) - 1))); };
// what somebody is a master of, if that is what the idea comes from
const idMaster = (b, r, W) => { const p = r && b.people.find(q => q.id === r.pid), d = p && W.by.find(d => enl(p, d)); return d ? DISC[d].who : null; };
// what a try showed, for real: smoke, sparks, a glow on something that can hold it, breath that wakes it, a flame. And what has been finished by it
function idTry(R, b, t, out, who) {
  const said = [], mind = b.people.find(p => nameOf(R, p) === who), fin = (r, W) => { r.done = R.day || 1; const p = b.people.find(q => q.id === r.pid); if (p) { xp(p, 'thought', 6); p.mood = clamp((p.mood == null ? .7 : p.mood) + .05, 0, 1); }
    const x = `The idea of ${r.who} works now: "${W.name}". What was missing came from the bench.`; said.push(x); msg(R, x, 'good'); };
  for (const x of b.signIdeas || []) if (x.on && !x.done && sgKnows(b, x.w)) { fin(x, SIGN_WAYS[x.w]); const p = b.people.find(q => q.id === x.pid); if (p && p !== mind) giveSkill(p, x.w, .4); }
  if (idFireKnown(b)) return said; const s = idSaw(b), mat = {}, was = { ...s }; for (const p of out.pieces) mat[p.id] = p.mat;
  for (const r of out.log) { for (const e of r.ev) { if (e.k === 'smoke') s.smoke = 1; if (e.k === 'spark') s.sparks = 1; if (e.k === 'ember' && (TQ_MAT[mat[e.on]] || {}).tinder) { s.ember = 1; s.on = mat[e.on]; s.at = e.on; if (r.ev.some(q => q.k === 'spark')) s.sparky = 1; } }
    if (r.res === 'glow') { const c = r.end.find(o => o.ref === s.at); s.glow = 1; s.bare = s.on === 'fungus' && !r.end.some(o => (mat[o.ref] === 'grass' || mat[o.ref] === 'bark') && (!c || Math.hypot(o.x - c.x, o.y - c.y) < 80)) ? 1 : 0; } } // bare: nothing thin lies near it that could take over
  if (out.fire) s.glow = s.flame = 1;
  if (Object.keys(s).some(k => s[k] !== was[k]) || !b.fireAt) b.fireAt = t.id; // the method that got furthest: the next idea goes on from there
  for (const k of idFire(b)) { const r = b.fireIdeas[k]; if (!FIRE_IDEAS[k].done(s)) { r.vain = (r.vain || 0) + 1; continue; } if (r.heard) fin(r, FIRE_IDEAS[k]); else r.done = R.day || 1; }
  return said; }
// who speaks: whoever saw it happen, else whoever has done that work longest; what is added later comes from somebody else
function idWho(R, b, k, n) { const W = FIRE_IDEAS[k], L = cAdults(b).filter(p => p.age >= 14); if (n === 1) { const t = (b.techs || []).find(t => t.draft && (W.saw || []).includes(t.seen)), p = t && L.find(p => nameOf(R, p) === t.seenBy); if (p) return p; }
  const last = (b.fireIdeas[k] || {}).pid, v = p => Math.max(...W.by.map(d => ((p.xp || {})[d] || 0) / (SIGN.xp[d] || SIGN.xp0) + (enl(p, d) ? 3 : 0))) + hash2(p.id, n, R.seed + k.length) * .3; return L.filter(p => p.id !== last || L.length < 2).sort((x, y) => v(y) - v(x))[0] || null; }
function idStep(R, b) {
  if (R.day % TICKS_PER_DAY !== 9 || b.trek || idFireKnown(b)) return; const s = idSaw(b), Q = b.fireIdeas || (b.fireIdeas = {});
  for (const k of idFire(b)) if (FIRE_IDEAS[k].done(s)) Q[k].done = R.day || 1; // solved before anybody spoke of it
  // what is missing catches the eye of those who are out foraging, once it has been described aloud
  for (const k of idFire(b)) { const f = FIRE_IDEAS[k].wants, e = f && b.finds[f]; if (!f || (Q[k].heard || 0) < 2 || (e && e.n >= 2) || !b.jobs.forage || hash2(R.day, 1511, R.seed) > ID.look) continue; const i = findNear(R, b.camp, f)[0], F = FINDS[f]; if (i < 0 || F.C > b.foodC) continue;
    srcUse(R, i, 'f:' + f, 1); takeFood(b, F.C); b.C += F.C; const q = e || (b.finds[f] = { n: 0, tests: {}, known: false, day: R.day }); q.n++; q.C = (q.C || 0) + F.C; q.seen = true; const p = someAdult(R, b); msg(R, `${p ? nameOf(R, p) : 'A forager'} kept an eye on the old trees and brought back a hoof-shaped fungus.`, 'good'); }
  if (idFire(b).some(k => Q[k].n > (Q[k].heard || 0))) return; // one at a time: the last one has not been heard yet
  for (const k of Object.keys(FIRE_IDEAS).sort((x, y) => (Q[x] ? Q[x].n : 0) - (Q[y] ? Q[y].n : 0))) { const W = FIRE_IDEAS[k], r = Q[k]; if ((r && r.done) || !W.on(s) || W.done(s)) continue; if (W.wants && !(b.finds[W.wants] && b.finds[W.wants].n >= 1) && findNear(R, b.camp, W.wants)[0] < 0) continue; // no use sending them after what does not grow here
    if (r && (r.n > W.more.length || (R.day - r.day < ID.days * TICKS_PER_DAY && (r.vain || 0) < ID.tries))) continue; const n = r ? r.n + 1 : 1, p = idWho(R, b, k, n); if (!p) return;
    Q[k] = { n, heard: r ? r.heard : 0, who: r ? r.who : nameOf(R, p), pid: r ? r.pid : p.id, add: r ? p.id : null, day: R.day, vain: 0 }; msg(R, r ? `${nameOf(R, p)} has something to add to the idea "${W.name}". Hear it at the council.` : `${nameOf(R, p)} has an idea, but it is not finished: "${W.name}". Hear it at the council.`, 'good'); return; } }
// ---- at the council
function idTopics(R, b) { const c = cTalk(b), now = id => c && !c.done && c.id === id, out = [];
  const sub = (r, W) => { const m = idMaster(b, r, W); return m ? `An unfinished idea, by ${r.who}, a wise ${m}` : `An unfinished idea, by ${r.who}`; };
  for (const k of idFire(b)) { const r = b.fireIdeas[k], id = 'q' + k + r.n, W = FIRE_IDEAS[k]; if (r.n > (r.heard || 0) || now(id)) out.push({ id, kind: 'idea', k, r, who: r.who, title: W.name, sub: r.n > 1 ? `Somebody wants to add something` : sub(r, W) }); }
  for (const x of b.signIdeas || []) if (!x.aside && !x.on && !sgKnows(b, x.w)) out.push({ id: 'i' + x.w, kind: 'idea', k: x.w, r: x, who: x.who, title: SIGN_WAYS[x.w].name, sub: sub(x, SIGN_WAYS[x.w]) });
  return out; }
function idRaise(R, b, T, say, pick) { const W = idWay(T.k), r = T.r, me = b.people.find(p => p.id === r.pid) || cByName(R, b, r.who);
  if (r.n > 1) { const p = b.people.find(p => p.id === r.add) || pick(p => p !== me, 4); say(p, W.more[r.n - 2], ''); say(me, 'That could be what my idea needs. Let us look at it again.', ''); r.heard = r.n; return; }
  const [has, gap] = idLines(W); say(me, has, ''); if (r.n) r.heard = 1; const o = W.fan && pick(p => p !== me, 4); if (o) say(o, hash2(o.id, W.name.length, 5) < .5 ? W.fan : W.doubt[0], ''); say(me, gap, ''); } // last of all what is missing: it stands above the choice
// the sketch goes on the bench. A fire idea goes on from what somebody saw, or from the method that got furthest
function idOpen(R, b, k) { const r = idRec(b, k), W = idWay(k), have = idTech(b, k); if (!FIRE_IDEAS[k]) { r.on = 1; r.aside = null; } if (have) return have; let steps = null; const copy = s => JSON.parse(JSON.stringify(s));
  if (W.next) { const t = (b.techs || []).find(t => t.id === b.fireAt), base = t && !tqBare(t) ? copy(t.steps) : null; if (base) { for (const s of base) delete s.gap;
      const o = tqSim(b, { steps: base, place: t.place }, { ideal: true }), l = o.log[o.log.length - 1], left = l.end.filter(o => o.ref !== 'air' && !o.ref.startsWith('o:') && !o.gone && !(l.post[o.ref] && l.post[o.ref].gone)).map(o => idO(o.ref, Math.round(o.x), Math.round(o.y), +o.a.toFixed(3))), e = left.find(o => l.post[o.ref] && l.post[o.ref].ember) || left.find(o => /^(grass|f:fungus|bark)/.test(o.ref)) || left[0];
      if (e) { const d = k === 'feast' ? 34 : 70; steps = base.concat([idS(left, [e.x - d < 30 ? e.x + d : e.x - d, Math.min(190, e.y - (k === 'feast' ? 0 : 6))])]); } }
    if (!steps) steps = FIRE_IDEAS[idSaw(b).sparky ? 'hoof' : 'dust'].draw(b).concat([idS([], [160, 150])]); }
  else steps = (W.draw || ID_DRAW[k])(b);
  // an open picture begins with all that lies there when the one before it ends, and what they did themselves counts as seen
  const n = steps.findIndex(s => s.gap); if (n > 0) { const s = steps[n]; if (s.go) { const L = s.go.length ? null : tqCarry(tqSim(b, { steps: steps.slice(0, n), place: workPlace(R, b) }, { ideal: true })), have = s.objs; s.objs = have.concat(s.go.length ? s.go.map(ref => idO(ref, ...s.put[ref])) : L); delete s.go; delete s.put; s.gap.n = s.objs.length; s.gap.was = JSON.stringify(s.objs); } }
  const seen = n > 0 ? { seenV: JSON.stringify(steps), seenS: steps.slice(0, n).map((_, i) => i) } : {};
  return newTech(b, steps, { ...seen, idea: k, seenBy: r.who, place: workPlace(R, b), touch: tqDay(R) }); }
function idAside(R, b, T) { const r = T.r; if (r.w) r.aside = R.day; const c = cTalk(b); if (c) c.done = 'aside'; }
