// ---------------------------------------------------------------- unfinished ideas: from the council to the bench
// People who know their work come to the council with an idea. They tell how far they got and what they cannot solve. The bench is
// empty then: a balloon says what they have in mind, and the player finds the things, places them and works out the motions.
// Nothing is checked against one right answer. The bench rules decide what comes of it, as for any other method.
// Two kinds share this: the ideas of experienced people (SIGN_WAYS in signs.js, chosen by signStep, kept in b.signIdeas), and those
// about the first fire (FIRE_IDEAS here, kept in b.fireIdeas), which follow from how far the tries really got (idTry reads the scene).
// Listening costs no topic and nobody has to agree: nothing is known before somebody has done it. Randomness uses hash2, never R.rnd.
const ID = { days: 6, tries: 3, look: .22 }; // somebody adds to a fire idea after so many days, or so many tries in vain; chance a day that foragers bring what an idea speaks of
const ID_ICON = { sow: 'sd:hazel', till: 'bone', bandage: 'arm', poultice: 'arm', tea: 'f:willow', rhythm: 'stick', bore: 'bone', ornament: 'bone', string: 'pole', needle: 'bone', haft: 'flint', drag: 'pole', fletch: 'feather', plumes: 'feather', fishtrap: 'reed', fatBoil: 'bone', tar: 'birchbark', torch: 'stick', green: 'f:malachite', draft: 'fire', blowpipe: 'fire', tube: 'clay', bellows: 'hide' }; // the thing that each idea of SIGN_WAYS is about
// the first fire. on: when it is open; done: what settles it; say, gap: how far they got, and what is missing; more: what others add later on
const FIRE_IDEAS = {
  dust: { name: 'Hot dust from two sticks', icon: 'smoke', by: ['craft', 'wood'], on: s => s.smoke, done: s => s.ember, saw: ['handDrill', 'plough'],
    say: 'If I rub one stick hard on the other, it smokes, and hot dust falls out. I am sure there is fire in that dust.',
    gap: 'But it falls on the bare ground and goes cold at once. Something should lie there to catch it, and I do not know what.',
    more: ['When the woods burned, the summer meadow went first, and the trees much later. Whatever burns that easily could catch the dust.'] },
  hoof: { name: 'Make a spark stay', icon: 'sparks', by: ['craft', 'nature'], on: s => s.sparks, done: s => s.sparky, saw: ['strike'], wants: 'fungus',
    say: 'The yellow stone gives sparks when I strike it. Many of them, every time. That is half of a fire.',
    gap: 'But they die where they land. I tried dry grass, and even that is too slow for them. We need something that a single spark can creep into.',
    more: ['The old ones carried fire for days in a horn, without any flame. What glowed in there came off a tree. It was brown and soft, and it was not wood.',
      'Some old trees have hard grey hooves growing on the trunk. I broke one open, and inside it was soft as down. A spark could sit in that, but surely not in the hard outside.'] },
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
// what they say over the bench: what they have in mind; for the first fire how far they got, and what is missing or what somebody added last
const idHow = (b, k) => { const W = idWay(k), L = (W.more || []).slice(0, Math.max(0, (idRec(b, k).heard || 1) - 1)); return W.how ? [W.how] : [W.say, L[L.length - 1] || W.gap]; };
const idRec = (b, k) => FIRE_IDEAS[k] ? (b.fireIdeas || {})[k] : (b.signIdeas || []).find(x => x.w === k);
// what somebody is a master of, if that is what the idea comes from
const idMaster = (b, r, W) => { const p = r && b.people.find(q => q.id === r.pid), d = p && W.by.find(d => enl(p, d)); return d ? DISC[d].who : null; };
// what a try showed, for real: smoke, sparks, a glow on something that can hold it, breath that wakes it, a flame. And what has been finished by it
function idTry(R, b, t, out, who) {
  const said = [], mind = b.people.find(p => nameOf(R, p) === who), fin = (r, W) => { r.done = R.day || 1; const p = b.people.find(q => q.id === r.pid); if (p) { xp(p, 'thought', 6); p.mood = clamp((p.mood == null ? .7 : p.mood) + .05, 0, 1); }
    const x = `The idea of ${r.who} works now: "${W.name}". What was missing came from the bench.`; said.push(x); msg(R, x, 'good'); };
  for (const x of b.signIdeas || []) if (x.on && !x.done && sgKnows(b, x.w)) { fin(x, SIGN_WAYS[x.w]); const p = b.people.find(q => q.id === x.pid); if (p && p !== mind) giveSkill(p, x.w, .4); }
  if (idFireKnown(b)) return said; const s = idSaw(b), mat = {}, was = { ...s }; for (const p of out.pieces) mat[p.id] = p.mat;
  for (const r of out.log) { for (const e of r.ev) { if (e.k === 'smoke') s.smoke = 1; if (e.k === 'spark') s.sparks = 1; if (e.k === 'ember' && (TQ_MAT[mat[e.on]] || {}).tinder) { s.ember = 1; s.on = mat[e.on]; s.at = e.on; if (r.ev.some(q => q.k === 'spark')) s.sparky = 1; } }
    if (r.res === 'glow') { const c = r.end.find(o => o.ref === s.at); s.glow = 1; s.bare = s.on === 'fungus' && !r.end.some(o => tqThin(mat[o.ref]) && (!c || Math.hypot(o.x - c.x, o.y - c.y) < 80)) ? 1 : 0; } } // bare: nothing thin lies near it that could take over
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
// the idea gets a place on the bench. It begins empty: the person says what they have in mind, and the player lays out everything.
// Only an idea about how a fire goes on starts from the player's own method that got furthest
function idOpen(R, b, k) { const r = idRec(b, k), have = idTech(b, k); if (!FIRE_IDEAS[k]) { r.on = 1; r.aside = null; } if (have) return have;
  const t = FIRE_IDEAS[k] && FIRE_IDEAS[k].next && (b.techs || []).find(t => t.id === b.fireAt && !tqBare(t)), base = t ? JSON.parse(JSON.stringify(t.steps)) : [], seen = t ? { seenV: JSON.stringify(base), seenS: base.map((_, i) => i) } : {};
  const steps = base.concat([{ objs: t ? tqCarry(tqSim(b, { steps: base, place: t.place }, { ideal: true })) : [] }]);
  return newTech(b, steps, { ...seen, idea: k, seenBy: r.who, place: t ? t.place : workPlace(R, b), touch: tqDay(R) }); }
function idAside(R, b, T) { const r = T.r; if (r.w) r.aside = R.day; const c = cTalk(b); if (c) c.done = 'aside'; }
