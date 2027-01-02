// ---------------------------------------------------------------- the great history of this civilisation
// The tech tree holds every invention. This holds only what changed how people live: the mastery of fire, the first planting,
// settling down, metal... and also the hard days. Each is written down once, on the day it happens (b.hist.e), and stays
// written, also when the band walks into another region. Some of them open a new time. Those times have no fixed order and
// no clock: a people may keep herds before it sows, or raise great stones before it knows pots. Nothing here tells the
// player what could still come.
const ERAS = {
  wander: { name: 'The time of wandering', col: '#56708a' }, fire: { name: 'The time of fire', col: '#c0622a' }, seeds: { name: 'The time of seeds', col: '#7d9440' },
  herds: { name: 'The time of herds', col: '#a07a3c' }, villages: { name: 'The time of villages', col: '#b08a4e' }, clay: { name: 'The time of clay', col: '#a5533a' },
  stones: { name: 'The time of great stones', col: '#7c7f86' }, copper: { name: 'The time of copper', col: '#3f8f7c' } };
const hasMisc = k => b => !!(b.know.misc && b.know.misc[k]), hasHerd = k => b => !!(b.know.herd && b.know.herd[k]), whoOf = k => b => (b.know.who || {})[k];
// k, title, ic (icon), test(b, R); era: the time it opens; mile / seen: where an older game kept the day; who(b): whose doing it was
const GREAT = [
  { k: 'start', ic: 'people', era: 'wander', title: 'The beginning', test: () => true, at: () => 0,
    text: b => b.path === 'clan' ? 'The old clan stays in the valley everyone knows. One of them had a vision, and left with the young ones. The others remain, around a fire older than any of them.' : 'A handful of people walks away from the old clan, behind someone who had a vision. They carry almost nothing. Everything after this begins with them.' },
  { k: 'found', ic: 'bolt', title: 'Fire from the sky', mile: 'fire', test: b => !!b.known.fireFound && b.path !== 'clan',
    text: () => 'They walked up to what every animal flees from, and carried it home on a branch. From now on they have fire, as long as nobody lets it die.' },
  { k: 'tool', ic: 'hammer', title: 'The first tool', mile: 'tool', test: b => Object.values(b.designs).some(d => d.made && !d.props.isCord),
    text: () => 'Someone did not pick up a thing, but made one. The hand now reaches further than the hand.' },
  { k: 'fire', ic: 'flame', era: 'fire', title: 'The mastery of fire', mile: 'firemade', test: b => !!b.known.fireMade, who: b => { const m = /^tq(.+)$/.exec(b.known.fireMadeBy || ''), t = m && (b.techs || []).find(t => t.id == m[1]); return t && t.who; },
    text: () => 'They no longer wait for lightning. Fire comes when they call it: warmth, light, cooked food, and evenings long enough for stories.' },
  { k: 'music', ic: 'drum', title: 'The first music', mile: 'music', test: b => typeof musicLevel === 'function' && musicLevel(b) > 0, who: whoOf('rhythm'),
    text: () => 'Something beats in the evening that is no heart and no rain. Everyone moves to it at the same moment.' },
  { k: 'paint', ic: 'deer', title: 'Pictures on the rock', mile: 'paint', test: b => knows(b, 'paint'), who: whoOf('paint'),
    text: () => 'A hand, a deer, a hunt in red earth. For the first time, somebody who is not there can still tell something.' },
  { k: 'burial', ic: 'grave', title: 'Remembering the dead', mile: 'burial', test: b => (b.burials || 0) > 0,
    text: () => 'They laid one of their own in the ground with red ochre, and kept watch. The dead now belong to the story too.' },
  { k: 'winter', ic: 'winter', title: 'A whole winter in one place', mile: 'winter', test: b => (b.winters || 0) > 0,
    text: () => 'The cold came and they stayed. What they had put by was enough. Walking on is now a choice.' },
  { k: 'dog', ic: 'paw', title: 'The wolf that stayed', seen: 'dog', test: hasHerd('dog'),
    text: () => 'It came for the scraps and stayed for the people. It hears what they do not hear. Two kinds of animals now live as one band.' },
  { k: 'seeds', ic: 'wheat', era: 'seeds', title: 'The first planting', mile: 'planted', test: b => (b.planted || 0) > 0 || b.fields.length > 0,
    text: () => 'Someone put food into the ground and walked away hungry, trusting next year. Until now the land fed the people. From now on, people also feed the land.' },
  { k: 'herd', ic: 'cow', era: 'herds', title: 'The first herd', seen: 'herding', test: hasHerd('herd'),
    text: () => 'Young animals are born among people and do not run. The hunt no longer decides alone whether there is food.' },
  { k: 'settle', ic: 'hut', era: 'villages', title: 'They stopped walking', test: b => !!b.settled,
    text: () => 'There are fields to tend and roofs to keep. The camp has become a place with a name, and the children will know no other.' },
  { k: 'clay', ic: 'pot', era: 'clay', title: 'Earth turned to stone', mile: 'pottery', seen: 'pottery', test: b => knowsFlag(b, 'fireClay'), who: whoOf('fireClay'),
    text: () => 'Soft clay went into a great heat and came out hard. It is the first material people made that the world did not have.' },
  { k: 'trade', ic: 'basket', title: 'The first swap', seen: 'gift_exchange_and_trade', test: hasMisc('trade'),
    text: () => 'Strangers met and both went home with more than they brought. Things, and words, now travel further than feet.' },
  { k: 'marry', ic: 'hearths', title: 'Two peoples, one family', seen: 'marriage_exchange', test: hasMisc('marry'),
    text: () => 'Somebody went to live by another fire. From now on there are cousins on the other side of the hills.' },
  { k: 'ally', ic: 'talk', title: 'The first alliance', test: hasMisc('ally'),
    text: () => 'Two peoples ate from the same meat and gave their word: in hunger and in danger, they stand together.' },
  { k: 'war', ic: 'shield', title: 'The first blood between peoples', seen: 'warfare', test: hasMisc('war'),
    text: () => 'Spears made for animals were raised against people. Nobody who was there tells it the same way.' },
  { k: 'stones', ic: 'menhirs', era: 'stones', title: 'The first great work', mile: 'monument', test: b => (b.projects || []).some(p => p.done && p.pw > .05), at: b => Math.min(...b.projects.filter(p => p.done && p.pw > .05).map(p => p.done)),
    text: () => 'It feeds nobody and keeps nobody dry, and still they all worked on it. It will stand when their names are forgotten.' },
  { k: 'sun', ic: 'sun', title: 'The sun keeps its promise', mile: 'sunstone', test: b => (b.projects || []).some(p => p.lit),
    text: () => 'The light came exactly where the stones said it would. People can now know a day before it comes.' },
  { k: 'copper', ic: 'copper', era: 'copper', title: 'The first metal', mile: 'copper', seen: 'copper_smelting', test: b => knowsFlag(b, 'smelt'), who: whoOf('smelt'),
    text: () => 'Green stone went into the hottest fire they ever made, and something red and shining ran out. A stone can be melted, and take any shape.' },
];
const GREAT_MORE = { // these may come more than once
  land: { k: 'land', ic: 'wave', title: 'Into another land', text: () => 'They walked over the edge of everything they knew. Other plants, other animals, another sky. What they had learned came along.' },
  loss: { k: 'loss', ic: 'moon', title: 'The great dying', text: e => `In a single season they lost ${e.x} of their own. Those who remained had to remember for everyone.` } };
const greatOf = k => GREAT.find(g => g.k === k) || GREAT_MORE[k];
// ---- what happened in our own past: checked against museum and research pages (January 2027). One true thing, and a story if there is one
const REAL = {
  fire: ["The oldest known traces of people making fire themselves were found at Barnham, in England. They are about 400,000 years old, and were probably left by early Neanderthals.", "Two small pieces of pyrite lay there, a stone that gives sparks when struck on flint. It is rare in that area, so somebody must have carried it there on purpose."],
  seeds: ["Farming began more than 11,000 years ago in the Fertile Crescent, in the Near East. People in China, New Guinea, Mexico and the Andes invented it too, without knowing about each other.", "On the shore of the Sea of Galilee, a camp 23,000 years old held wild cereals together with the weeds that grow in fields. People may have tried it once, and then left it for 11,000 years."],
  herd: ["Sheep and goats were among the first animals people kept for food. At Aşıklı Höyük, in Turkey, they lived inside the village more than 10,000 years ago.", "We know it from their pee. The salts it left in the ground rose to as much as a thousand times what they were before the village."],
  settle: ["In the Near East, people called the Natufians already lived in houses of stone about 14,000 years ago, before anybody farmed. Settling down sometimes came before the fields.", "At Çatalhöyük, in Turkey, about 9,000 years ago, the houses stood wall to wall. People came in through a hole in the roof, down a ladder, and buried their dead under the floor."],
  clay: ["The oldest known pots come from Xianrendong Cave, in China. They are about 20,000 years old. Hunters and gatherers made them, some 9,000 years before farming.", "Before pots there were figures. On the Venus of Dolní Věstonice, a small woman of fired clay more than 25,000 years old, a child left a fingerprint."],
  stones: ["At Göbekli Tepe, in Turkey, people raised carved pillars about 11,000 years ago. They still lived from hunting and gathering. Stonehenge came some 6,000 years later.", "The Altar Stone in the middle of Stonehenge weighs six tonnes and comes from the north of Scotland, at least 700 kilometres away. Nobody knows for certain how it got there."],
  copper: ["The oldest well dated traces of copper smelting come from Belovode, in Serbia. They are about 7,000 years old.", "Ötzi, the man found frozen in the Alps, carried a copper axe 5,300 years ago. Its metal came from Tuscany, some 500 kilometres from there."],
  tool: ["The oldest known stone tools lay at Lomekwi, in Kenya. They are about 3.3 million years old, older than any human we know of.", "The researchers found the place by accident: they had taken a wrong turn."],
  music: ["The oldest known flutes come from caves in the south of Germany. They are about 40,000 years old, made of bird bone and mammoth ivory.", "One of them is the wing bone of a vulture, with five holes for the fingers."],
  paint: ["The oldest known picture on a rock is the outline of a hand, in a cave on Muna Island, in Indonesia. It is about 67,800 years old."],
  burial: ["In Qafzeh Cave, in Israel, people buried their dead about 100,000 years ago. Seventy-one pieces of red ochre lay near the bones."],
  dog: ["In Bonn, in Germany, a man and a woman were buried with two dogs about 14,000 years ago.", "The younger one had probably been very ill for weeks as a puppy. It can only have lived on because somebody kept it warm and fed it, long before it could be of any use."],
  trade: ["In Kenya, people made blades of obsidian, a black volcanic glass, more than 300,000 years ago. There was none where they lived. It came from far away, perhaps from hand to hand."],
  marry: ["Four people buried at Sunghir, in Russia, about 34,000 years ago were no closer kin than second cousins. Small bands already looked for partners in other bands."],
  war: ["In the cemetery of Jebel Sahaba, in Sudan, more than 13,000 years old, many of the dead had been wounded, and some bore old wounds that had healed. It was probably not one battle, but years of raids."],
  sun: ["At Newgrange, in Ireland, built about 5,200 years ago, the rising sun lights the chamber deep inside only in the days around midwinter. It is older than the pyramids of Giza."],
  land: ["People reached Australia more than 50,000 years ago. Even then there was open sea in between, so they must have built something that floats."],
};
const histText = (b, e) => { const g = greatOf(e.k); return g.text(GREAT_MORE[e.k] ? e : b); };
const HIST_LOSS = { share: .3, least: 3, gap: 360 }; // so many gone within a season is something a people never forgets
// A game from before this was kept: the day comes from what it did write down. Where nothing did, only "before now" is known (old).
function histOldDay(R, b, g) { const days = []; if (g.at) days.push(g.at(b)); if (g.mile && b.miles && g.mile in b.miles) days.push(b.miles[g.mile]); if (g.seen && b.techSeen && b.techSeen[g.seen] != null) days.push(b.techSeen[g.seen]); return days.length ? Math.min(...days) : null; }
function histStep(R, b) {
  if (!b || b.gone) return; const first = !b.hist, H = b.hist || (b.hist = { e: [], names: {}, s: [], lands: [R.ci] });
  const has = new Set(H.e.map(e => e.k)), put = (g, more) => { const e = Object.assign({ k: g.k, day: R.day, n: b.people.length, lit: b.fire.lit ? 1 : 0 }, more), w = g.who && g.who(b); if (w) e.who = String(w); H.e.push(e); return e; };
  if (first && R.day > 1) { // an older game: put what already happened in its place
    for (const g of GREAT) { let on = false; try { on = g.test(b, R); } catch (e) { } if (!on) continue; const d = histOldDay(R, b, g), e = put(g, { day: d == null ? R.day : d }); delete e.n; if (g.k !== 'start') delete e.lit; else e.lit = b.path === 'clan' ? 1 : 0; if (d == null) e.old = 1; if (g.k === 'settle' || g.k === 'herd') (b.miles = b.miles || {})[g.k] = e.day; /* long known: no big moment for it now */ }
    H.e.sort((x, y) => x.day - y.day || (x.old || 0) - (y.old || 0));
  } else for (const g of GREAT) { if (has.has(g.k) || !g.test(b, R)) continue; const last = eraNow(b); put(g);
    if (g.era && last) msg(R, `Looking back, the old ones say a new time has begun. ${ERAS[g.era].name}.`, 'good'); }
  if (!H.lands.includes(R.ci)) { H.lands.push(R.ci); put(GREAT_MORE.land); }
  if (R.day % TICKS_PER_DAY === 0 && !(H.s.length && H.s[H.s.length - 1][0] === R.day)) { H.s.push([R.day, b.deaths]); if (H.s.length > 6) H.s.shift();
    const lost = b.deaths - H.s[0][1], was = H.e.filter(e => e.k === 'loss').pop(); if (lost >= HIST_LOSS.least && lost >= (b.people.length + lost) * HIST_LOSS.share && !(was && R.day - was.day < HIST_LOSS.gap)) put(GREAT_MORE.loss, { x: lost }); }
}
// the times this people has lived through, in its own order: { k, day, old, e: [what happened in it], age }
function erasOf(b) {
  const out = []; let age = 'the old stone age'; for (const e of (b.hist && b.hist.e) || []) { const g = greatOf(e.k); if (e.k === 'copper') age = 'the copper age'; else if ((e.k === 'seeds' || e.k === 'clay') && age === 'the old stone age') age = 'the new stone age';
    if (g.era) out.push({ k: g.era, day: e.day, old: e.old, e: [], age }); if (out.length) { const E = out[out.length - 1]; E.e.push(e); E.age = age; } } return out; }
function eraNow(b) { const L = b.hist && b.hist.e; if (!L) return null; for (let i = L.length - 1; i >= 0; i--) { const g = greatOf(L[i].k); if (g.era) return g.era; } return null; }
const eraOwn = (b, k) => (b.hist && b.hist.names && b.hist.names[k]) || ''; // the player may give a time another name
const ageNow = b => { const L = erasOf(b); return L.length ? L[L.length - 1].age : 'the old stone age'; };
