// ------------------------------------------------------------- sound, made by code (Web Audio, no files)
// Ambience follows the view: wind over the land, the river, birds by day and crickets at night, rain;
// close to camp the fire crackles, people murmur, flint is knapped and wood chopped. Events have their own
// sounds: a wolf howl when a predator comes near, the council drum, a birth, a death, new wisdom.
// Browsers only allow sound after a click or a key press, so it starts with the first one.
const SND = { on: localStorage.getItem('anthro.sound') !== 'off', vol: +(localStorage.getItem('anthro.vol') || .7), ctx: null, beds: {}, next: {}, last: {} };
function sndInit() {
  if (SND.ctx || !SND.on) return; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  const c = SND.ctx = new AC(); SND.master = c.createGain(); SND.master.gain.value = SND.vol * .8; SND.master.connect(c.destination);
  const comp = c.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 4; comp.connect(SND.master); SND.out = comp;
  // noise sources: white and brown, looped
  const mk = brown => { const n = c.sampleRate * 3, buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0); let l = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; if (brown) { l = (l + .02 * w) / 1.02; d[i] = l * 3.5; } else d[i] = w; } return buf; };
  SND.white = mk(false); SND.brown = mk(true);
  const bed = (buf, type, f, q, extra) => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; s.loopStart = Math.random(); const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q || .7; const g = c.createGain(); g.gain.value = 0; s.connect(fl); let last = fl; if (extra) { const f2 = c.createBiquadFilter(); f2.type = extra[0]; f2.frequency.value = extra[1]; last.connect(f2); last = f2; } last.connect(g); g.connect(SND.out); s.start(); return { g, fl }; };
  SND.beds.wind = bed(SND.brown, 'lowpass', 500, .5);
  SND.beds.river = bed(SND.white, 'bandpass', 900, .4, ['lowpass', 2400]);
  SND.beds.rain = bed(SND.white, 'highpass', 2500, .5, ['lowpass', 7000]);
  SND.beds.fire = bed(SND.brown, 'lowpass', 220, .6);
  SND.beds.murmur = bed(SND.white, 'bandpass', 500, 2.5);
  // the murmur of voices: noise shaped by a slow, uneven "syllable" rhythm
  const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 3.7; lg.gain.value = .5; lfo.connect(lg); const mg2 = c.createGain(); mg2.gain.value = .5; lg.connect(mg2.gain); SND.beds.murmur.g.disconnect(); SND.beds.murmur.g.connect(mg2); mg2.connect(SND.out); lfo.start();
}
function sndSet(bed, v, t = .6) { const B = SND.beds[bed]; if (!B) return; B.g.gain.setTargetAtTime(Math.max(0, v), SND.ctx.currentTime, t); }
function env(g, t0, a, peak, d) { g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(peak, t0 + a); g.gain.exponentialRampToValueAtTime(.0001, t0 + a + d); }
function pan(x) { const c = SND.ctx; if (!c.createStereoPanner) return SND.out; const p = c.createStereoPanner(); p.pan.value = clamp(x, -1, 1); p.connect(SND.out); return p; }
// one-shot sounds
const SFX = {
  crack(x, v) { const c = SND.ctx, t = c.currentTime, s = c.createBufferSource(); s.buffer = SND.white; s.playbackRate.value = 1 + Math.random(); const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 1500 + Math.random() * 2500; const g = c.createGain(); env(g, t, .002, v * (.2 + Math.random() * .5), .04 + Math.random() * .06); s.connect(f); f.connect(g); g.connect(pan(x)); s.start(t, Math.random() * 2, .2); },
  knap(x, v) { const c = SND.ctx, t = c.currentTime, s = c.createBufferSource(); s.buffer = SND.white; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2800 + Math.random() * 900; f.Q.value = 6; const g = c.createGain(); env(g, t, .001, v * .9, .07); s.connect(f); f.connect(g); g.connect(pan(x)); s.start(t, Math.random(), .15);
    const o = c.createOscillator(), og = c.createGain(); o.frequency.value = 2200 + Math.random() * 600; env(og, t, .001, v * .12, .05); o.connect(og); og.connect(pan(x)); o.start(t); o.stop(t + .1); },
  chop(x, v) { const c = SND.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(170, t); o.frequency.exponentialRampToValueAtTime(70, t + .12); env(g, t, .002, v * .8, .16); o.connect(g); g.connect(pan(x)); o.start(t); o.stop(t + .2);
    const s = c.createBufferSource(); s.buffer = SND.brown; const sg = c.createGain(); env(sg, t, .001, v * .6, .08); s.connect(sg); sg.connect(pan(x)); s.start(t, Math.random(), .1); },
  bird(x, v) { const c = SND.ctx; let t = c.currentTime + .02; const base = 2200 + Math.random() * 2200, n = 2 + Math.floor(Math.random() * 5), kind = Math.random();
    for (let k = 0; k < n; k++) { const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; const f0 = base * (1 + (Math.random() - .5) * .25), d = .05 + Math.random() * .08;
      if (kind < .5) { o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * 1.5, t + d); } else { o.frequency.setValueAtTime(f0 * 1.4, t); o.frequency.exponentialRampToValueAtTime(f0 * .8, t + d); }
      env(g, t, .01, v * .12, d); o.connect(g); g.connect(pan(x)); o.start(t); o.stop(t + d + .05); t += d + .03 + Math.random() * .08; } },
  cricket(x, v) { const c = SND.ctx, t = c.currentTime, o = c.createOscillator(), am = c.createOscillator(), ag = c.createGain(), g = c.createGain(); o.frequency.value = 4300 + Math.random() * 500; am.frequency.value = 28 + Math.random() * 10; ag.gain.value = .5; am.connect(ag); const mid = c.createGain(); mid.gain.value = .5; ag.connect(mid.gain);
    env(g, t, .02, v * .05, .35); o.connect(mid); mid.connect(g); g.connect(pan(x)); o.start(t); am.start(t); o.stop(t + .45); am.stop(t + .45); },
  howl(x, v) { const c = SND.ctx, t = c.currentTime, o = c.createOscillator(), o2 = c.createOscillator(), vib = c.createOscillator(), vg = c.createGain(), f = c.createBiquadFilter(), g = c.createGain();
    o.type = 'sawtooth'; o2.type = 'sine'; for (const q of [o, o2]) { q.frequency.setValueAtTime(330, t); q.frequency.linearRampToValueAtTime(560, t + .9); q.frequency.setValueAtTime(560, t + 1.8); q.frequency.linearRampToValueAtTime(400, t + 3); }
    vib.frequency.value = 5; vg.gain.value = 9; vib.connect(vg); vg.connect(o.frequency); vg.connect(o2.frequency); f.type = 'lowpass'; f.frequency.value = 1100;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * .16, t + .5); g.gain.setValueAtTime(v * .16, t + 2.2); g.gain.linearRampToValueAtTime(0, t + 3.1);
    o.connect(f); o2.connect(f); f.connect(g); g.connect(pan(x)); for (const q of [o, o2, vib]) { q.start(t); q.stop(t + 3.2); } },
  drum(x, v, k = 0) { const c = SND.ctx, t = c.currentTime + k, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(48, t + .3); env(g, t, .003, v, .45); o.connect(g); g.connect(pan(x)); o.start(t); o.stop(t + .5);
    const s = c.createBufferSource(); s.buffer = SND.white; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; const sg = c.createGain(); env(sg, t, .001, v * .25, .05); s.connect(f); f.connect(sg); sg.connect(pan(x)); s.start(t, Math.random(), .1); },
  tune(notes, wave, v, len) { const c = SND.ctx; let t = c.currentTime + .05; for (const n of notes) { const o = c.createOscillator(), g = c.createGain(); o.type = wave; o.frequency.value = 220 * Math.pow(2, n / 12); env(g, t, .03, v, len); o.connect(g); g.connect(SND.out); o.start(t); o.stop(t + len + .1); t += len * .6; } },
};
function sfx(name, x = 0, v = 1, k) { if (!SND.ctx || !SND.on || SND.ctx.state !== 'running') return; try { SFX[name](x, v, k); } catch (e) { } }
function sndMoment(kind) { if (!SND.ctx || !SND.on || SND.ctx.state !== 'running') return; const T = { birth: [[7, 12, 16, 19], 'triangle', .14, .45], death: [[3, 0, -5], 'sine', .16, .9], wise: [[12, 19, 24], 'sine', .1, .6], wound: [[5, 4], 'sawtooth', .05, .4] }[kind]; if (T) SFX.tune(...T); }
// what is around the view, a few times a second
function sndTick() {
  if (!SND.ctx || !SND.on || !R || $('planet').classList.contains('on')) { if (SND.ctx) for (const k in SND.beds) sndSet(k, 0, .3); return; }
  const c = SND.ctx; if (c.state !== 'running') return; const now = c.currentTime, b = R.band, S = R.S, z = cam.z;
  const r = map.getBoundingClientRect(), W = r.width, H = r.height;
  // the tile at the centre of the view
  const cx = cam.x + W / 2, cy = cam.y + H / 2, u = cy / z + cx / (2 * z), v = cy / z - cx / (2 * z), ci = clamp(Math.floor(v), 0, S - 1) * S + clamp(Math.floor(u), 0, S - 1);
  const close = clamp((z - 20) / 80, 0, 1), rad = clamp(Math.round(W / (2.4 * z)), 2, 14);
  const night = !!ui.night, doy = R.day % 360, winter = R.T < 2, run = ui.speed > 0;
  let river = 0, forest = 0, n = 0; const x0 = ci % S, y0 = (ci / S) | 0;
  for (let dy = -rad; dy <= rad; dy += 1) for (let dx = -rad; dx <= rad; dx += 1) { const x = x0 + dx, y = y0 + dy; if (x < 0 || y < 0 || x >= S || y >= S) continue; const i = y * S + x, w = 1 / (1 + Math.hypot(dx, dy) * 2 / rad); n += w; if (R.type[i] === 2) river += w * Math.min(3, .5 + Math.log1p(R.sw[i]) * .4); if (R.bioC[i] > 20) forest += w; }
  river /= Math.max(1, n); forest /= Math.max(1, n);
  sndSet('wind', (.05 + (1 - close) * .18 + (winter ? .1 : 0)) * (1 + .5 * Math.sin(now * .13) * Math.sin(now * .071)));
  SND.beds.wind.fl.frequency.setTargetAtTime(380 + 260 * (.5 + .5 * Math.sin(now * .09)), now, 1);
  sndSet('river', clamp(river * 1.6, 0, .32) * (.5 + .5 * close));
  sndSet('rain', R.rainToday > 2 ? clamp(R.rainToday / 25, .05, .35) : 0, 1.5);
  // camp sounds by distance from the view centre
  let campNear = 0, campX = 0; if (b && !b.gone) { const [px, py] = iso(b.camp % S + .5, ((b.camp / S) | 0) + .5, b.camp); const d = Math.hypot(px - W / 2, py - H / 2) / Math.max(W, H); campNear = clamp(1 - d * 1.6, 0, 1) * (.3 + .7 * close); campX = (px - W / 2) / (W / 2); }
  sndSet('fire', b && b.fire.lit ? campNear * .5 : 0);
  const resting = b ? b.people.filter(p => p.v && p.v.st === 'rest' && p.age >= 12).length : 0;
  sndSet('murmur', campNear * close * clamp(resting / 6, 0, 1) * .12);
  if (!run) return;
  const due = (k, gap) => { if ((SND.next[k] || 0) > now) return false; SND.next[k] = now + gap * (.5 + Math.random()); return true; };
  if (b && b.fire.lit && campNear > .05 && due('crack', .25)) sfx('crack', campX, campNear);
  if (!night && !winter && forest > .05 && due('bird', 2.2 / (forest + .2))) sfx('bird', Math.random() * 2 - 1, .4 + forest * .8);
  if (night && R.T > 10 && due('cricket', .6)) sfx('cricket', Math.random() * 2 - 1, .6);
  // work you can see: knapping and chopping, in the close-up
  if (b && z >= 40) for (const p of b.people) { if (!p.v || p.v.st !== 'work') continue; const [px, py] = screenOf(p); if (px < 0 || px > W || py < 0 || py > H) continue; const x = (px - W / 2) / (W / 2), vol = .35 + .5 * close;
    const pose = p.role === 'order' ? p.v.opose : p.role === 'craft' ? 'knap' : p.role === 'gather' ? 'chop' : null;
    if (pose === 'knap' && due('knap' + p.id, .9)) sfx('knap', x, vol * .6); if (pose === 'chop' && due('chop' + p.id, .8)) sfx('chop', x, vol * .5); }
  // a predator near the band howls (once in a while)
  if (b && R.preds) for (const pr of R.preds) { const d = dist(R, pr.idx, b.camp); if (d < 9 && due('howl', 35)) { const [px] = iso(pr.idx % S + .5, ((pr.idx / S) | 0) + .5, pr.idx); sfx('howl', (px - W / 2) / (W / 2), clamp(1 - d / 10, .3, 1)); break; } }
}
setInterval(sndTick, 120);
// the council drum when the band sits down (the game pauses for it)
setInterval(() => { if (!SND.ctx) return; const lab = $('lab').classList.contains('on') || $('dusk').classList.contains('on'); if (lab && !SND.last.lab2) for (let k = 0; k < 4; k++) sfx('drum', 0, .5, k * .55); SND.last.lab2 = lab; }, 300);
const sndWake = () => { if (!SND.on) return; sndInit(); if (SND.ctx && SND.ctx.state === 'suspended') SND.ctx.resume(); };
addEventListener('pointerdown', sndWake); addEventListener('keydown', sndWake);
function sndUI() { $('sndBtn').textContent = SND.on ? 'Sound on' : 'Sound off'; $('sndBtn').classList.toggle('on', SND.on); $('sndVol').value = SND.vol; }
$('sndBtn').onclick = () => { SND.on = !SND.on; localStorage.setItem('anthro.sound', SND.on ? 'on' : 'off'); if (SND.on) sndWake(); else if (SND.ctx) for (const k in SND.beds) sndSet(k, 0, .1); sndUI(); };
$('sndVol').oninput = e => { SND.vol = +e.target.value; localStorage.setItem('anthro.vol', SND.vol); if (SND.master) SND.master.gain.setTargetAtTime(SND.vol * .8, SND.ctx.currentTime, .05); };
sndUI();
window.__snd = { SND, SFX, sndMoment }; // for tests
