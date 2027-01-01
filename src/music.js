// ------------------------------------------------------------- the music of the band
// Once somebody has beaten two sticks together the band makes music at the fire in the evening, with what it has invented and
// owns: voices and two sticks, then drums, then a flute (also during a feast, and at once when an instrument is new). One
// person hums alone in a small band; a big one sings together, louder. It stays behind the other sounds of the evening.
// These are real performances by real people (data/music, free of rights), never voices put together by code: that sounded awful.
const SONGS = /*SONGS*/{}; // { file: { need: what must be invented, min, max: for how many grown people, join: how many may sing along, beat: sticks or drum under it } }
const MUS = { on: localStorage.getItem('anthro.music') !== 'off', vol: +(localStorage.getItem('anthro.mvol') || .8), piece: null, had: null, rest: 0, fresh: null, last: [], bad: new Set() };
// what there is to play on
function bandPlays(b) { const o = { sticks: knows(b, 'rhythm') ? 1 : 0, drum: 0, flute: 0 };
  if (knowsUse(b, 'music')) for (const k in b.designs) { const d = b.designs[k], n = Math.floor(b.items[k] || 0); if (n < 1 || !(((d.props || {}).caps || {}).music > 0)) continue; const P = d.piece; if (P ? P.mat === 'bone' : /flute|whistle/i.test(d.name || '')) o.flute += n; else o.drum += n; }
  o.n = b.people.filter(p => p.age >= 12).length; o.any = !!(o.sticks || o.drum || o.flute); return o; }
// the next one: with the new instrument if there is one, drums first at a feast, and otherwise what has not been heard for longest
function musPick(have, want) { const age = n => { const i = MUS.last.indexOf(n); return i < 0 ? 99 : i; }, L = Object.keys(SONGS).filter(n => have[SONGS[n].need] && SONGS[n].min <= have.n && SONGS[n].max >= have.n && !MUS.bad.has(n)), W = want ? L.filter(n => SONGS[n].need === want) : []; return (W.length ? W : L).map(n => [age(n) + Math.random() * .9, n]).sort((a, z) => z[0] - a[0]).map(a => a[1])[0]; }
function musFile(name) { return fetch('data/music/' + name + '.mp3').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(a => SND.ctx.decodeAudioData(a)); }
function musStart(name, have) { const c = SND.ctx, S = SONGS[name], P = MUS.piece = { name, end: Infinity, src: [] }; MUS.last = [name, ...MUS.last.filter(n => n !== name)];
  Promise.all([musFile(name), S.beat ? musFile(have.drum ? 'beat-drum' : 'beat-sticks').catch(() => null) : null]).then(([buf, beat]) => { if (MUS.piece !== P) return; P.g = c.createGain(); P.g.gain.value = 0; P.far = c.createBiquadFilter(); P.far.type = 'lowpass'; P.far.frequency.value = 1500; P.far.connect(P.g); P.g.connect(SND.air);
    const t = c.currentTime + .05, one = (b, at, v, rate, end) => { const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = v; s.connect(g); g.connect(P.far); s.start(at); if (end) { g.gain.setValueAtTime(v, end - 3); g.gain.linearRampToValueAtTime(0, end); s.stop(end); } P.src.push(s); };
    const n = P.voices = clamp(Math.round(have.n / 7), 1, S.join); for (let k = 0; k < n; k++) one(buf, t + k * (.13 + Math.random() * .25), k ? .6 : 1, k ? 1 + (k % 2 ? 1 : -1) * (.006 + Math.random() * .008) : 1); // the others come in a little later, a little higher or lower
    P.end = t + buf.duration + 1; if (beat) one(beat, t, have.drum ? .45 : .22, 1, Math.min(t + beat.duration, P.end - 2)); })
    .catch(() => { MUS.bad.add(name); if (MUS.piece === P) MUS.piece = null; }); }
function musStop(s = 2) { const P = MUS.piece; if (!P) return; MUS.piece = null; MUS.rest = SND.ctx.currentTime + 20; if (P.g) { P.g.gain.setTargetAtTime(0, SND.ctx.currentTime, s / 4); for (const q of P.src) q.stop(SND.ctx.currentTime + s); } }
// how well the fire is heard from where the player looks (0..1)
function musNear(b) { const r = map.getBoundingClientRect(), W = r.width, H = r.height, [px, py] = iso(b.camp % R.S + .5, ((b.camp / R.S) | 0) + .5, b.camp); return clamp(1.15 - Math.hypot(px - W / 2, py - H / 2) / Math.max(W, H) * 1.5, 0, 1) * (.35 + .65 * clamp((cam.z - 14) / 60, 0, 1)); }
// a handful of people is heard less than a crowd (1 person .1, 9 people .25, 30 people .45)
const musSize = n => clamp(.083 * Math.sqrt(n), .1, .5);
function musTick() {
  const c = SND.ctx, b = R && R.band; if (!c || c.state !== 'running') return; const now = c.currentTime;
  if (!SND.on || !MUS.on || !b || b.gone || $('planet').classList.contains('on') || document.hidden) { musStop(); return; }
  const have = bandPlays(b), kinds = ['sticks', 'drum', 'flute'].filter(k => have[k]); if (MUS.land !== R) { musStop(); MUS.land = R; MUS.had = new Set(kinds); MUS.fresh = null; MUS.rest = now + 3; } else for (const k of kinds) if (!MUS.had.has(k)) { MUS.had.add(k); MUS.fresh = k; if (MUS.piece && SONGS[MUS.piece.name].need !== k) musStop(); } // something new to play on: it is heard at once, whatever the hour
  const talk = $('lab').classList.contains('on') || $('dusk').classList.contains('on'), busy = $('tq').classList.contains('on'), ph = dayPhase(), feast = (b.feastUntil || 0) > R.day;
  const bad = !b.fire.lit || !!fbNear(b) || b.trek || b.people.length < 2 || b.fed < .35;
  if (!MUS.piece && have.any && !bad && !busy && (ui.speed > 0 || talk)) { const eve = ph > NL.eve - .01 && ph < .8; if (MUS.fresh && !talk || now > MUS.rest && (eve || feast && ph > .25 && ph < .8)) { const n = musPick(have, MUS.fresh || (feast && Math.random() < .6 ? 'drum' : null)); MUS.fresh = null; if (n) musStart(n, have); } }
  const P = MUS.piece; if (!P) return; if (bad || busy) { musStop(); return; }
  if (P.g) { const v = talk ? .5 : musNear(b); P.g.gain.setTargetAtTime(MUS.vol * v * musSize(have.n), now, .35); P.far.frequency.setTargetAtTime(700 + 3800 * v * v, now, .35); } // from far away only the deep part arrives
  if (now > P.end) { MUS.piece = null; MUS.rest = now + (feast ? 25 : 60); } }
setInterval(musTick, 200);
// the band is called to the council with what it has: the drum, two sticks, or only hands
function callCouncil() { const have = R && R.band && bandPlays(R.band); if (!have || !SND.ctx || !SND.on || SND.ctx.state !== 'running') return; const t = SND.ctx.currentTime + .05; if (!SND.rec.drum0) { if (have.drum) for (let k = 0; k < 4; k++) sfx('drum', 0, .5, k * .55); return; }
  for (let k = 0; k < 4; k++) recPlay((have.drum ? 'drum' : have.sticks ? 'stick' : 'clap') + k % (have.drum ? 2 : 4), { t: t + k * .5, v: have.drum ? .5 : .25, rate: have.sticks && !have.drum ? .8 : 1 }); }
function musUI() { $('musBtn').textContent = MUS.on ? 'Music on' : 'Music off'; $('musBtn').classList.toggle('on', MUS.on); $('musVol').value = MUS.vol; }
$('musBtn').onclick = () => { MUS.on = !MUS.on; localStorage.setItem('anthro.music', MUS.on ? 'on' : 'off'); if (!MUS.on && SND.ctx) musStop(.5); musUI(); };
$('musVol').oninput = e => { MUS.vol = +e.target.value; localStorage.setItem('anthro.mvol', MUS.vol); };
musUI(); window.__mus = { MUS, bandPlays }; // for tests
