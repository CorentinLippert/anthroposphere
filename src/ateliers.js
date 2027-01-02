// ---------------------------------------------------------------- a craft needs a place and somebody who masters it
// The simple things can be made anywhere: a stone struck until it has an edge, clay pressed into a pot, two mats joined into a
// basket. Giving a stone, a pot or a basket a shape of one's own takes more: a building at camp with the stuff of that craft in it
// (workshop.js decides from the things inside what a building is), and somebody who has done the simple kind often enough to look after it.
// What was drawn and tried once stays in the hands of the people, also when the workshop is left behind: only new shapes ask for one.
const CRAFT = {
  knap: { name: "Stone knapper's workshop", ic: 'flint', skills: ['knap', 'knapThin', 'knapHeavy'], made: p => tqStoneM(p) && p.shape !== 'whole' || (p.parts || []).some(q => tqStoneM(q) && q.shape !== 'whole'), stuff: f => !f.startsWith('u:') && thingKind(f) === 'stone' && !!RAW[f] && RAW[f].cls === 'stone', show: ['flint', 'u:cut'],
    needs: 'Stones, and beside them something sharp that was struck from one.', simple: 'Until then: strike one stone with another. What comes off is sharp.', opens: 'any shape of stone that you draw', who: 'Somebody who has struck a sharp stone' },
  pots: { name: 'Pottery', ic: 'clay', skills: ['shapePot'], made: p => p.mat === 'clay' && p.shape === 'pot', stuff: f => f === 'clay', show: ['clay'],
    needs: 'Clay.', simple: 'Until then: press a stone into soft clay. It becomes a simple pot.', opens: 'any shape of pot that you draw', who: 'Somebody who has made a simple pot' },
  weave: { name: "Weavers' workshop", ic: 'reed', skills: ['weave'], made: p => p.mat === 'mat' || p.mat === 'basket' || p.mat === 'net', stuff: f => vsStuff(f) === 'weave', show: ['reed', 'u:cover'],
    needs: 'Reeds, grass or bark, and beside them something that was woven.', simple: 'Until then: lay one mat on another and stitch or tie them together. It becomes a simple basket.', opens: 'any shape of basket that you draw', who: 'Somebody who has woven a mat' },
  farm: { name: 'Farming house', ic: 'sd:wheat', skills: ['sow'], made: () => false, stuff: f => f === 'u:dig', show: ['u:dig', 'seeds', 'food'],
    needs: 'Something to dig with, and beside it seed or food that can be planted.', simple: 'Until then: send somebody to plant one spot at a time.', opens: 'plots', word: 'From here on you can draw plots, and they open the ground and plant it by themselves.', who: 'Somebody who has found out how to plant' } };
const CW = { master: .5, talk: .3, gap: 3 }; // how well somebody has to know a craft to look after its workshop; chance a day that struck stones give somebody an idea, and days between two ideas while stones are worked
const cwCraftOf = gs => gs.k === 'knap' ? 'knap' : gs.k === 'shape' ? gs.m === 'clay' ? 'pots' : 'weave' : null; // what a drawn shape belongs to
const cwMark = gs => gs.k === 'knap' ? JSON.stringify(gs.pts) : JSON.stringify([gs.m, gs.src, gs.fin || 0, gs.prof, gs.ink || []]); // the drawing itself, wherever it lies in the picture
// which craft a method exercises, from what comes out of it
const CW_OF = new WeakMap();
function cwOfTech(b, t) { const sig = JSON.stringify(t.steps), was = CW_OF.get(t); if (was && was.sig === sig) return was.L; const P = tqSim(b, t, { ideal: true }).prods, L = Object.keys(CRAFT).filter(c => P.some(CRAFT[c].made)); CW_OF.set(t, { sig, L }); return L; }
// how well somebody knows a craft: the best of all they can do in it
function cwSkill(b, p, c) { let v = Math.max(...CRAFT[c].skills.map(k => skillOf(p, k))); for (const t of b.techs || []) if (t.who) { const s = skillOf(p, 'tq:' + t.id); if (s > v && cwOfTech(b, t).includes(c)) v = s; } return v; }
const cwAble = (b, c) => b.people.filter(p => p.age >= 12 && cwSkill(b, p, c) >= CW.master).map(p => ({ p, v: cwSkill(b, p, c) })).sort((x, y) => y.v - x.v || x.p.id - y.p.id).map(x => x.p);
// the building at camp for it, if there is one
function cwPlace(b, c) { const K = keptSpots(b); let best = null, bv = 0; for (const s of b.shelters || []) { if (!s.here || s.isNew || s.strip || s.cond <= .2) continue; const v = shopRoles(b, s, K)[c] || 0; if (v > bv) { bv = v; best = s; } } return best; }
// who looks after a building of this craft: whom the player chose or who did so before, else the one who knows it best, if possible somebody without another workshop
function cwMaster(b, s, c) { const L = cwAble(b, c); if (!L.length) return null; const was = (s.cw || {})[c], p = L.find(p => p.id === was); if (p) return p; const busy = new Set(); for (const q of b.shelters || []) for (const k in q.cw || {}) if (q.here && !(q === s && k === c)) busy.add(q.cw[k]); return L.find(p => !busy.has(p.id)) || L[0]; }
function cwState(b, c) { const s = cwPlace(b, c), who = s ? cwMaster(b, s, c) : null; return { c, s, who, able: cwAble(b, c), open: !!(s && who) }; }
const cwOpen = (b, c) => cwState(b, c).open;
function cwSet(b, s, c, pid) { (s.cw = s.cw || {})[c] = pid; }
// drawn shapes in a method that nobody here has ever tried: they wait for a workshop
function cwWaits(b, t) { const done = new Set(), out = []; for (const q of b.techs || []) for (const st of (q.tried || []).concat(tqAccepted(q) ? q.steps : [])) for (const gs of st.g || []) if (cwCraftOf(gs)) done.add(cwMark(gs));
  for (const st of t.steps) for (const gs of st.g || []) { const c = cwCraftOf(gs); if (c && !out.includes(c) && !done.has(cwMark(gs)) && !cwOpen(b, c)) out.push(c); } return out; }
// whoever looks after the workshop makes the drawn shapes of their craft
function cwFirst(b, t, ps) { const gs = t.steps.flatMap(s => s.g || []).find(cwCraftOf), c = gs && cwCraftOf(gs); if (!c) return ps; const m = cwState(b, c).who; return m && ps.includes(m) ? [m] : ps; }
// once a day: who looks after what, and word of a craft that has found its place
function cwStep(R, b) { if (R.day % TICKS_PER_DAY !== 13 || b.trek) return; const seen = b.cwSeen = b.cwSeen || {};
  for (const c in CRAFT) { const S = cwState(b, c); if (!S.open) continue; const was = (S.s.cw || {})[c]; cwSet(b, S.s, c, S.who.id); if (was === S.who.id) continue; const n = nameOf(R, S.who); lifeLog(R, S.who, `Began to look after the ${CRAFT[c].name.toLowerCase()}.`);
    msg(R, seen[c] ? `${n} now looks after the ${CRAFT[c].name.toLowerCase()}.` : CRAFT[c].word ? `${n} now looks after the ${CRAFT[c].name.toLowerCase()}. ${CRAFT[c].word}` : `${n} now looks after the ${CRAFT[c].name.toLowerCase()}. From here on they can make ${CRAFT[c].opens}.`, 'good'); seen[c] = seen[c] || R.day || 1; } }
