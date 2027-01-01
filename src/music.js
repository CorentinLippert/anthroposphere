// ------------------------------------------------------------- the songs of the band
// Once somebody has beaten two sticks together the band sings at the fire in the evening, with what it has invented and owns:
// sticks, then a hide drum, then a bone flute (also during a feast, and at once when an instrument is new). Every band has its
// own song, worked out from the seed of its land: a caller sings a line, the others answer. It is played live from short
// recordings (real voices, drums, sticks, flute), so a new instrument simply joins in.
const MUS = { on: localStorage.getItem('anthro.music') !== 'off', vol: +(localStorage.getItem('anthro.mvol') || .8), piece: null, had: null, rest: 0, fresh: false };
// what there is to play on
function bandPlays(b) { const o = { sticks: knows(b, 'rhythm') ? 1 : 0, drum: 0, flute: 0 };
  if (knowsUse(b, 'music')) for (const k in b.designs) { const d = b.designs[k], n = Math.floor(b.items[k] || 0); if (n < 1 || !(((d.props || {}).caps || {}).music > 0)) continue; const P = d.piece; if (P ? P.mat === 'bone' : /flute|whistle/i.test(d.name || '')) o.flute += n; else o.drum += n; }
  o.any = !!(o.sticks || o.drum || o.flute); return o; }
const musDice = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const MUS_SCALES = [[0, 3, 5, 7, 10, 12], [0, 2, 5, 7, 9, 12], [0, 3, 5, 7, 9, 12]]; // five notes to the octave, as the oldest flutes and songs have
// one line of a song: two bars of four beats, falling from a high start to its home note. [beat, beats long, step of the scale, syllable]
const MUS_SYL = ['he', 'ya', 'ho', 'ya', 'o', 'wa', 'he', 'ho'];
const MUS_BEATS = [[0, 1, 1.5, 2, 3, 4, 5, 6], [0, .5, 1, 2, 3, 4, 4.5, 5, 6], [0, 1.5, 2, 3, 4, 5.5, 6], [0, 1, 2, 2.5, 3, 4, 5, 5.5, 6]];
function musLine(rnd, top) { const B = MUS_BEATS[Math.floor(rnd() * MUS_BEATS.length)], off = Math.floor(rnd() * 4); let s = top; return B.map((t, i) => { const last = i === B.length - 1, left = B.length - 1 - i; if (i) { const r = rnd(); s += r < .35 ? 0 : r < .8 ? -1 : 1; } s = last ? 0 : clamp(s, 0, Math.min(4, left)); return [t, last ? 1.7 : (B[i + 1] - t) * .92, s, last ? 'o' : MUS_SYL[(i + off) % MUS_SYL.length]]; }); }
// the whole song as a list of moments [seconds, what, ...]
function musSong(b, kind, have) {
  const own = musDice((R.seed | 0) * 7 + 11), now = musDice((R.seed | 0) * 31 + Math.floor(R.day) * 17 + 5), feast = kind === 'feast', ev = [];
  const scale = MUS_SCALES[Math.floor(own() * 3)], root = 43 + Math.floor(own() * 3), song = [musLine(own, 4), musLine(own, 3), musLine(own, 2)], grown = b.people.filter(p => p.age >= 14), men = clamp(grown.filter(p => p.sex !== 'f').length, 0, 4), women = clamp(grown.length - men, 0, 3);
  const bpm = (feast ? 106 : 78) + own() * 8, q = 60 / bpm, beatOnly = have.sticks || have.drum, at = (bar, beat) => (bar * 4 + beat) * q, hum = () => (now() - .5) * .018;
  const step = s => scale[clamp(s, 0, 5)];
  const sing = (bar, L, who, v) => { for (const [t, l, s, y] of L) ev.push([at(bar, t) + hum(), 'voice', who, root + step(s), l * q, y, v * (t % 4 === 0 ? 1.15 : 1)]); };
  const answer = L => L.map(([t, l, s, y], i) => [t, l, i < L.length - 1 && s > 1 ? s - 1 : s, y]); // the same line, a little lower
  // who sings what, two bars each
  const solo = men && (own() < .6 || !women) ? 'man' : 'woman', other = solo === 'man' && women ? 'woman' : 'man', F = have.flute > 0, plan = ['in', 'call', 'all', 'call2', 'all2', F ? 'flute' : 'other', 'all', 'flute+', 'end'];
  let bar = 0; for (const part of plan) { const beat = part !== 'in' || beatOnly;
    if (part === 'call') sing(bar, song[0], solo, .8); if (part === 'call2') sing(bar, song[1], solo, .8); if (part === 'other') sing(bar, song[2], other, .75);
    if (part === 'all' || part === 'flute+') sing(bar, answer(song[0]), 'all', .62); if (part === 'all2') sing(bar, answer(song[1]), 'all', .62); if (part === 'end') sing(bar, song[0].map(([t, l, s, y]) => [t, l, s, y]), 'all', .7);
    if (F && (part === 'flute' || part === 'flute+' || part === 'in' && !beatOnly)) { const L = part === 'flute' ? song[0].map(([t, l, s, y]) => [t, l, Math.min(5, s + 1), y]) : musLine(now, 5); L.forEach(([t, l, s], i) => { const up = step(s) + 24; ev.push([at(bar, t) + hum(), 'flute', root + up, Math.max(l, .7) * q, part === 'flute+' ? .3 : .5]); if (now() < .22 && l > .8) ev.push([at(bar, t) - .07, 'flute', root + step(Math.min(5, s + 1)) + 24, .075, .25]); }); }
    if (beatOnly) for (let k = 0; k < 2; k++) { const B = bar + k, strong = part === 'in' ? .6 : 1, done = part === 'end' && k === 1;
      for (let e = 0; e < 8; e++) { if (done && e > 4) break; const t = at(B, e / 2), odd = e % 2;
        if (have.sticks && (feast ? [1, 0, 1, 1, 0, 1, 1, 0] : [1, 0, 0, 1, 0, 0, 1, 0])[e]) for (let n = 0; n < (feast ? 3 : 2); n++) ev.push([t + hum() + n * .006, 'stick', n, strong * (e ? .3 : .42) * (.8 + .4 * now())]);
        if (have.sticks && !have.drum && (e === 0 || e === 4)) ev.push([t + hum(), 'clap', strong * .3]); // hands keep the beat until there is a drum
        if (have.drum) { if ((feast ? [1, 0, 0, 1, 1, 0, 0, 0] : [1, 1, 0, 0, 1, 1, 0, 0])[e]) ev.push([t + hum(), 'drum', strong * (e % 4 === 0 ? .85 : .5)]); // a heartbeat, or a dance
          if (have.drum > 1 || feast) { if ([0, 0, 1, 0, 0, 1, 1, 1][e]) ev.push([t + hum(), 'tap', strong * (odd ? .25 : .4) * (.7 + .6 * now())]); } }
        if (feast && (e === 2 || e === 6)) ev.push([t + hum(), 'clap', .4 * strong]); } }
    bar += 2; }
  return { ev: ev.sort((x, y) => x[0] - y[0]), len: at(bar, 0) + 1.5, i: 0, kind, men, women }; }
// ---- playing it
function musOut() { if (MUS.g) return; const c = SND.ctx; MUS.g = c.createGain(); MUS.g.gain.value = 0; MUS.g.connect(SND.out); MUS.dry = c.createGain(); MUS.dry.connect(MUS.g);
  const n = Math.floor(c.sampleRate * 1.3), ir = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let l = 0; for (let i = 0; i < n; i++) { const u = i / n; l += (Math.random() * 2 - 1 - l) * (.45 - .35 * u); d[i] = l * Math.exp(-5.5 * u); } } // the answer of the valley, or of the cave
  const cv = c.createConvolver(); cv.buffer = ir; MUS.wet = c.createGain(); MUS.wet.gain.value = .2; MUS.dry.connect(cv); cv.connect(MUS.wet); MUS.wet.connect(MUS.g);
  MUS.pans = [-.6, -.35, -.1, .15, .4, .65].map(x => { if (!c.createStereoPanner) return MUS.dry; const p = c.createStereoPanner(); p.pan.value = x; p.connect(MUS.dry); return p; }); }
const musAny = (n, k) => n + Math.floor(Math.random() * k);
// one person sings one syllable: a breath, a glide from a near vowel ("ya", "wa"), the vowel; a long one is pulsed, as in chanting
function musVoice(t, sex, who, midi, len, syl, v) { const c = SND.ctx, V = { he: 'e', ya: 'a', ho: 'o', o: 'o', wa: 'a' }[syl], G = { ya: 'e', wa: 'ou' }[syl], lag = who ? .008 + who * .011 + Math.random() * .012 : 0, off = [0, -.13, .12, .07][who % 4] + (Math.random() - .5) * .08, out = MUS.pans[(who * 2 + (sex === 'woman' ? 1 : 2)) % 6]; t += lag;
  const pick = (vo, k) => [vo + (k % 2), vo + 'h'].map(n => sex + '_' + n).filter(n => SND.rec[n]).sort((a, z) => Math.abs(SND.rec[a].note - midi) - Math.abs(SND.rec[z].note - midi))[0];
  const note = (vo, k, t0, l, from, vol, a, rel) => { const n = pick(vo, k); if (!n) return; const S = SND.rec[n], r = Math.pow(2, (midi + off - S.note) / 12), P = recPlay(n, { t: t0, rate: r, from, v: 0, to: out }); if (!P) return; l = Math.min(l, (S.buf.duration - S.at - from) / r - .03); const g = P.g.gain; if (k === who) { P.s.playbackRate.setValueAtTime(r * .965, P.t); P.s.playbackRate.linearRampToValueAtTime(r, P.t + .07); } g.setValueAtTime(0, P.t); g.linearRampToValueAtTime(vol, P.t + a); g.setValueAtTime(vol, P.t + Math.max(a, l - rel)); g.linearRampToValueAtTime(0, P.t + Math.max(a, l - rel) + rel); P.s.stop(P.t + l + rel + .05); };
  if (syl[0] === 'h') { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = SND.white; f.type = 'bandpass'; f.frequency.value = V === 'e' ? 1700 : 900; f.Q.value = 1.2; g.gain.setValueAtTime(0, t - .05); g.gain.linearRampToValueAtTime(v * .09, t - .01); g.gain.linearRampToValueAtTime(0, t + .05); s.connect(f); f.connect(g); g.connect(out); s.start(Math.max(0, t - .05), Math.random()); s.stop(t + .07); }
  if (G) note(G, who, t, .14, .12, v * .7, .03, .07); const t1 = G ? t + .07 : t;
  let left = len - (G ? .07 : 0), t2 = t1, k = who, from = .03; while (left > .05 && k < who + 5) { const l = left > .85 ? .6 : left; note(V, k, t2, l + (left > .85 ? .08 : 0), from, v * (k === who ? 1 : .85), k === who ? .035 : .09, .1); t2 += l; left -= l; from = .2; k++; } }
function musPlay(e, t, P) { const [, w, a, d, f, y, v] = e;
  if (w === 'stick') recPlay(musAny('stick', 4), { t, v: d * .55, rate: [.82, .95, .74][a] * (.98 + Math.random() * .04), to: MUS.pans[a * 2] });
  else if (w === 'clap') for (let n = 0; n < 2; n++) recPlay(musAny('clap', 4), { t: t + Math.random() * .02, v: a * .6, rate: .9 + Math.random() * .15, to: MUS.pans[1 + n * 3] });
  else if (w === 'drum') recPlay(a > .6 ? musAny('drum', 2) : 'drum' + (2 + Math.floor(Math.random() * 2)), { t, v: a, rate: .97 + Math.random() * .03, to: MUS.pans[2] });
  else if (w === 'tap') recPlay(musAny('tap', 4), { t, v: a, rate: .98 + Math.random() * .04, to: MUS.pans[4] });
  else if (w === 'flute') { const n = Object.keys(SND.rec).filter(k => k.startsWith('flute')).sort((p, q) => Math.abs(SND.rec[p].note - a) - Math.abs(SND.rec[q].note - a))[0]; if (!n) return; const S = recPlay(n, { t, rate: Math.pow(2, (a - SND.rec[n].note) / 12), v: 0, to: MUS.pans[3] }); if (!S) return; const g = S.g.gain, l = Math.min(d, 2.3); g.setValueAtTime(0, S.t); g.linearRampToValueAtTime(f * .6, S.t + Math.min(.05, l / 2)); g.setValueAtTime(f * .6, S.t + l * .8); g.linearRampToValueAtTime(0, S.t + l + .08); S.s.stop(S.t + l + .12); }
  else if (w === 'voice') { if (a === 'all') { for (let n = 0; n < Math.max(P.men, P.women ? 0 : 2); n++) musVoice(t, 'man', n, d, f, y, v * .5); for (let n = 0; n < P.women; n++) musVoice(t, 'woman', n, d + 12, f, y, v * .36); } else musVoice(t, a, 0, a === 'woman' ? d + 12 : d, f, y, v * .75); } }
function musStop(s = 1.5) { if (!MUS.piece) return; MUS.piece = null; MUS.rest = SND.ctx.currentTime + 20; if (MUS.g) MUS.g.gain.setTargetAtTime(0, SND.ctx.currentTime, s / 3); }
// how well the fire is heard from where the player looks (0..1)
function musNear(b) { const r = map.getBoundingClientRect(), W = r.width, H = r.height, [px, py] = iso(b.camp % R.S + .5, ((b.camp / R.S) | 0) + .5, b.camp); return clamp(1.15 - Math.hypot(px - W / 2, py - H / 2) / Math.max(W, H) * 1.5, 0, 1) * (.35 + .65 * clamp((cam.z - 14) / 60, 0, 1)); }
function musTick() {
  const c = SND.ctx, b = R && R.band; if (!c || c.state !== 'running') return; const now = c.currentTime;
  if (!SND.on || !MUS.on || !b || b.gone || $('planet').classList.contains('on') || document.hidden) { musStop(); return; } if (!SND.rec.man_a0) return; musOut();
  // something new to play on: it is heard at once, whatever the hour
  const have = bandPlays(b), key = ['sticks', 'drum', 'flute'].filter(k => have[k]).join(); if (MUS.land !== R) { musStop(); MUS.land = R; MUS.had = new Set(key.split(',')); MUS.fresh = false; MUS.rest = now + 3; } else for (const k of key.split(',')) if (k && !MUS.had.has(k)) { MUS.had.add(k); MUS.fresh = true; }
  const talk = $('lab').classList.contains('on') || $('dusk').classList.contains('on'), busy = $('tq').classList.contains('on'), ph = dayPhase(), feast = (b.feastUntil || 0) > R.day;
  const bad = !b.fire.lit || !!fbNear(b) || b.trek || b.people.length < 2 || b.fed < .35;
  if (!MUS.piece && have.any && !bad && !busy && (ui.speed > 0 || talk)) { const eve = ph > NL.eve - .01 && ph < .8; if (MUS.fresh && !talk || now > MUS.rest && (eve || feast && ph > .25 && ph < .8)) { MUS.piece = musSong(b, feast || MUS.fresh ? 'feast' : 'eve', have); MUS.piece.t0 = now + .4; MUS.fresh = false; } }
  const P = MUS.piece; if (!P) return; if (bad || busy) { musStop(); return; }
  MUS.wet.gain.setTargetAtTime(R.cave && R.cave[b.camp] ? .5 : .2, now, .5); MUS.g.gain.setTargetAtTime(MUS.vol * (talk ? .3 : musNear(b)), now, .35);
  while (P.i < P.ev.length && P.t0 + P.ev[P.i][0] < now + .7) { const e = P.ev[P.i++], t = P.t0 + e[0]; if (t > now - .05) try { musPlay(e, t, P); } catch (x) { } }
  if (now > P.t0 + P.len) { MUS.piece = null; MUS.rest = now + (feast ? 25 : 60); } }
setInterval(musTick, 200);
// the band is called to the council with what it has: the drum, two sticks, or only hands
function callCouncil() { const have = R && R.band && bandPlays(R.band); if (!have || !SND.ctx || !SND.on || SND.ctx.state !== 'running') return; const t = SND.ctx.currentTime + .05; if (!SND.rec.drum0) { if (have.drum) for (let k = 0; k < 4; k++) sfx('drum', 0, .5, k * .55); return; }
  for (let k = 0; k < 4; k++) recPlay(have.drum ? 'drum' + (k % 2) : have.sticks ? musAny('stick', 4) : musAny('clap', 4), { t: t + k * .5, v: have.drum ? .5 : .25, rate: have.sticks && !have.drum ? .8 : 1 }); }
function musUI() { $('musBtn').textContent = MUS.on ? 'Music on' : 'Music off'; $('musBtn').classList.toggle('on', MUS.on); $('musVol').value = MUS.vol; }
$('musBtn').onclick = () => { MUS.on = !MUS.on; localStorage.setItem('anthro.music', MUS.on ? 'on' : 'off'); if (!MUS.on && SND.ctx) musStop(.5); musUI(); };
$('musVol').oninput = e => { MUS.vol = +e.target.value; localStorage.setItem('anthro.mvol', MUS.vol); };
musUI(); window.__mus = { MUS, bandPlays, musSong }; // for tests
