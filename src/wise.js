// ---------------------------------------------------------------- enlightened people
// Nobody starts wise. People gain experience in what they do; after enough of it, at a gathering, one may see further
// than the rest in that discipline. They then speak at the council, and the player reaches the matching design work through them.
const DISC = {
  craft:   { name: 'Crafting', who: 'maker', idea: 'sees new tools in the things they make', opens: 'bench', fx: 'Opens the workbench: design your own tools and objects.' },
  weapons: { name: 'Weapon crafting', who: 'weapon maker', idea: 'dreams of weapons that reach further and strike harder', opens: 'bench', fx: 'Opens the workbench, and weapons they make hold up longer.' },
  build:   { name: 'Building', who: 'builder', idea: 'sees how stones, clay and earth could hold heat and shelter', opens: 'kiln', fx: 'Opens the fire pit and kiln designer.' },
  hunt:    { name: 'Hunting', who: 'hunter', idea: 'reads tracks like others read faces', fx: 'Hunters bring back a fifth more.' },
  gather:  { name: 'Gathering', who: 'gatherer', idea: 'knows where everything grows and lies', fx: 'Gatherers and foragers bring back a tenth more.' },
  fish:    { name: 'Fishing', who: 'fisher', idea: 'knows when and where the fish rise', fx: 'Fishers bring back a fifth more.' },
  wood:    { name: 'Wood cutting', who: 'woodcutter', idea: 'knows which tree to take and which to leave', fx: 'Wood is gathered faster.' },
  music:   { name: 'Music', who: 'musician', idea: 'brings the band together with rhythm and song', fx: 'A stronger council.' },
  story:   { name: 'Storytelling', who: 'storyteller', idea: 'keeps what the band knows alive in stories', fx: 'Skills are taught faster at the gatherings.' },
  thought: { name: 'Philosophical questioning', who: 'thinker', idea: 'asks why things are as they are', fx: 'One more try at each gathering.' },
  nature:  { name: 'Nature observation', who: 'watcher', idea: 'notices what others walk past', fx: 'Curious finds and samples come more often.' },
  spirit:  { name: 'Spirituality', who: 'spirit keeper', idea: 'speaks for the spirits of the land', fx: 'A stronger council, and calmer hard times.' },
  heal:    { name: 'Healing', who: 'healer', idea: 'knows what eases pain and closes wounds', fx: 'The sick and injured recover faster.' },
};
const WISE_XP = 110; // days of real experience before enlightenment can come
function xp(p, d, v) { p.xp = p.xp || {}; p.xp[d] = (p.xp[d] || 0) + v; }
function enl(p, d) { return !!(p.enl && p.enl[d]); }
function wiseOf(b, d) { return b.people.filter(p => enl(p, d)); }
function hasWise(b, d) { return b.people.some(p => enl(p, d)); }
function opensFor(b, screen) { return b.people.filter(p => p.enl && Object.keys(p.enl).some(d => DISC[d].opens === screen)); }
// give n units of experience in d to the workers on a job: whoever already does it most often does it again
function workXp(R, b, d, n, v) {
  const ad = b.people.filter(p => p.age >= 12); if (!ad.length || n <= 0) return;
  ad.sort((x, y) => ((y.xp || {})[d] || 0) - ((x.xp || {})[d] || 0));
  for (let k = 0; k < Math.min(n, ad.length); k++) { const p = R.rnd() < .75 ? ad[k] : ad[Math.floor(R.rnd() * ad.length)]; xp(p, d, v); }
}
function wiseDay(R, b) {
  const J = b.jobs;
  workXp(R, b, 'gather', J.forage + J.gather, 1); workXp(R, b, 'nature', Math.ceil(J.forage / 2), .8);
  workXp(R, b, 'hunt', J.hunt, 1); workXp(R, b, 'fish', J.fish, 1);
  if ((b.caps || {}).chop >= 15 || (b.items.log || 0) > 0) workXp(R, b, 'wood', J.gather, .7);
  if (b.queue.length) { workXp(R, b, 'craft', J.craft, 1); const d = b.designs[b.queue[0].key]; if (d && ((d.props.caps || {}).pierce >= 15 || (d.props.caps || {}).throw >= 15)) workXp(R, b, 'weapons', J.craft, 1); }
  if ((b.kilns || []).some(k => !k.built && k.near)) workXp(R, b, 'build', J.craft, 1.5);
  if (b.fire.lit) workXp(R, b, 'build', J.fire || 1, .25);
  const sick = b.people.filter(p => p.health < .7).length; if (sick && (knows(b, 'tea') || knows(b, 'poultice') || knows(b, 'bandage'))) workXp(R, b, 'heal', 1, 1); else if (sick) workXp(R, b, 'heal', 1, .3);
}
// at each gathering: stories, songs, questions; and perhaps someone sees further
function wiseGather(R, b) {
  const old = b.people.filter(p => p.age >= 35); for (const p of old.slice(0, 2)) xp(p, 'story', 2.5);
  workXp(R, b, 'thought', 1, (b.tried || []).filter(t => R.day - t.day < 6).length * 1.5 + 1);
  if (knows(b, 'rhythm')) workXp(R, b, 'music', 2, 3);
  if (knows(b, 'paint') || knows(b, 'ornament')) workXp(R, b, 'spirit', 1, 3); else workXp(R, b, 'spirit', 1, .8);
  const m = (b.needs || { m: 1 }).m;
  let done = false; // at most one person sees further at any one gathering
  for (const p of b.people) { if (done) break; if (p.age < 16 || !p.xp) continue;
    for (const d in p.xp) { if (enl(p, d) || p.xp[d] < WISE_XP) continue;
      if (R.rnd() < .06 * m * Math.min(3, 1 + (p.xp[d] - WISE_XP) / WISE_XP) * (hasWise(b, d) ? .04 : 1)) { done = true; (p.enl = p.enl || {})[d] = R.day; const D = DISC[d], nm = nameOf(R, p);
        const text = `At the fire, ${nm} spoke for a long time: they ${D.idea}. The band now listens to ${nm} as its ${D.who}. ${D.opens ? `Through ${nm} (People window) you can now ${D.opens === 'bench' ? 'design tools and objects at the workbench' : 'design fire pits and kilns'}.` : D.fx}`;
        (b.wiseLog = b.wiseLog || []).unshift({ day: R.day, who: nm, d, text }); b.wiseLog.length = Math.min(b.wiseLog.length, 10);
        msg(R, text, 'good'); break; } }
  }
}
// small, lasting effects of the wise
function wiseBonus(b, d) { return hasWise(b, d) ? 1 : 0; }
