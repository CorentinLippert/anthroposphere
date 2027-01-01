// ------------------------------------------------------------- sound (Web Audio): partly made by code, partly real recordings
// The recordings (data/sounds, packed in sounds.js) are opened after the first click; until then, or without them, code stands in.
// Ambience follows the view: wind over the land, the river, birds by day and crickets at night, rain;
// close to camp the fire crackles, people murmur, flint is knapped and wood chopped. Events have their own
// sounds: a wolf howl when a predator comes near, the council drum, a birth, a death, new wisdom.
// Browsers only allow sound after a click or a key press, so it starts with the first one.
const SND = { on: localStorage.getItem('anthro.sound') !== 'off', vol: +(localStorage.getItem('anthro.vol') || .7), ctx: null, beds: {}, next: {}, last: {}, rec: {} };
function sndInit() {
  if (SND.ctx || !SND.on) return; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  const c = SND.ctx = new AC(); SND.master = c.createGain(); SND.master.gain.value = SND.vol * .8; SND.master.connect(c.destination);
  const comp = c.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 4; comp.connect(SND.master); SND.out = comp;
  SND.air = c.createGain(); SND.air.gain.value = 1; SND.air.connect(SND.master); // what sounds on and on goes round the compressor: that one lifts quiet noise into a steady hiss
  // noise sources: white and brown, looped
  const mk = brown => { const n = c.sampleRate * 3, buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0); let l = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; if (brown) { l = (l + .02 * w) / 1.02; d[i] = l * 3.5; } else d[i] = w; } return buf; };
  SND.white = mk(false); SND.brown = mk(true);
  const bed = (buf, type, f, q, extra) => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; s.loopStart = Math.random(); const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q || .7; const g = c.createGain(); g.gain.value = 0; s.connect(fl); let last = fl; if (extra) { const f2 = c.createBiquadFilter(); f2.type = extra[0]; f2.frequency.value = extra[1]; last.connect(f2); last = f2; } last.connect(g); g.connect(SND.air); s.start(); return { g, fl, s }; };
  SND.beds.wind = bed(SND.brown, 'lowpass', 500, .5);
  SND.beds.river = bed(SND.white, 'bandpass', 900, .4, ['lowpass', 2400]);
  SND.beds.rain = bed(SND.white, 'highpass', 2500, .5, ['lowpass', 7000]);
  SND.beds.fire = bed(SND.brown, 'lowpass', 220, .6); SND.beds.blaze = bed(SND.brown, 'bandpass', 380, .5); // a camp fire; a forest or a house on fire
  recOpen();
}
// the recordings: { name: { buf, at: where the sound really begins, note: the key it sounds (midi), or how long a loop is } }
function recOpen() { if (SND.recAsked) return; SND.recAsked = true; const s = document.createElement('script'); s.async = true; s.src = 'sounds.js?v=/*SOUNDS*/'; s.onerror = () => {};
  s.onload = async () => { const G = window.GAME_SOUNDS || {}; window.GAME_SOUNDS = null; for (const n in G) { try { const raw = atob(G[n][1]), a = new Uint8Array(raw.length); for (let i = 0; i < a.length; i++) a[i] = raw.charCodeAt(i); const buf = await SND.ctx.decodeAudioData(a.buffer), d = buf.getChannelData(0);
    let pk = 0; for (let i = 0; i < d.length; i++) pk = Math.max(pk, Math.abs(d[i])); let i = 0; while (i < d.length && Math.abs(d[i]) < pk * .04) i++; SND.rec[n] = { buf, at: Math.max(0, i / buf.sampleRate - .003), note: G[n][0] }; } catch (e) { } } recBeds(); };
  document.head.appendChild(s); }
function recPlay(name, o = {}) { const S = SND.rec[name]; if (!S) return null; const c = SND.ctx, s = c.createBufferSource(), g = c.createGain(), t = Math.max(c.currentTime, o.t || 0); s.buffer = S.buf; s.playbackRate.value = o.rate || 1; g.gain.value = o.v == null ? 1 : o.v; s.connect(g); g.connect(o.to || pan(o.x || 0)); s.start(t, S.at + (o.from || 0)); return { s, g, t }; }
// a recorded fire, brook and rain take the place of filtered noise
function recBeds() { const c = SND.ctx; for (const k of ['fire', 'river', 'rain', 'blaze']) { const S = SND.rec['loop_' + k], B = SND.beds[k]; if (!S || !B || B.rec) continue; const s = c.createBufferSource(), g = c.createGain(); s.buffer = S.buf; s.loop = true; s.loopStart = .1; s.loopEnd = .1 + S.note; g.gain.value = 0; s.connect(g); g.connect(SND.air); s.start(0, .1 + Math.random() * S.note); B.g.gain.setTargetAtTime(0, c.currentTime, .3); B.s.stop(c.currentTime + 2); SND.beds[k] = { g, fl: B.fl, s, rec: true }; } }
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
  treefall(x, v) { const c = SND.ctx, t = c.currentTime; // the last fibres tear, the crown rushes through the air, then the ground shakes
    for (let k = 0; k < 7; k++) { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), a = t + k * k * .022 + Math.random() * .05; s.buffer = SND.white; f.type = 'bandpass'; f.frequency.value = 700 + Math.random() * 1300; f.Q.value = 3; env(g, a, .001, v * .5, .05); s.connect(f); f.connect(g); g.connect(pan(x)); s.start(a, Math.random(), .1); }
    { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = SND.white; s.loop = true; f.type = 'lowpass'; f.frequency.setValueAtTime(500, t + .7); f.frequency.exponentialRampToValueAtTime(3200, t + 1.65); g.gain.setValueAtTime(.0001, t + .7); g.gain.exponentialRampToValueAtTime(v * .3, t + 1.65); g.gain.exponentialRampToValueAtTime(.0001, t + 2.5); s.connect(f); f.connect(g); g.connect(pan(x)); s.start(t + .7); s.stop(t + 2.6); }
    { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(95, t + 1.66); o.frequency.exponentialRampToValueAtTime(34, t + 2.1); env(g, t + 1.66, .004, v * 1.1, .5); o.connect(g); g.connect(pan(x)); o.start(t + 1.66); o.stop(t + 2.4); } },
  bird(x, v) { const c = SND.ctx; let t = c.currentTime + .02; const base = 2200 + Math.random() * 2200, n = 2 + Math.floor(Math.random() * 5), kind = Math.random();
    for (let k = 0; k < n; k++) { const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; const f0 = base * (1 + (Math.random() - .5) * .25), d = .05 + Math.random() * .08;
      if (kind < .5) { o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * 1.5, t + d); } else { o.frequency.setValueAtTime(f0 * 1.4, t); o.frequency.exponentialRampToValueAtTime(f0 * .8, t + d); }
      env(g, t, .01, v * .12, d); o.connect(g); g.connect(pan(x)); o.start(t); o.stop(t + d + .05); t += d + .03 + Math.random() * .08; } },
  cricket(x, v) { const c = SND.ctx, t = c.currentTime, o = c.createOscillator(), am = c.createOscillator(), ag = c.createGain(), g = c.createGain(); o.frequency.value = 4300 + Math.random() * 500; am.frequency.value = 28 + Math.random() * 10; ag.gain.value = .5; am.connect(ag); const mid = c.createGain(); mid.gain.value = .5; ag.connect(mid.gain);
    env(g, t, .02, v * .05, .35); o.connect(mid); mid.connect(g); g.connect(pan(x)); o.start(t); am.start(t); o.stop(t + .45); am.stop(t + .45); },
  growl(x, v) { if (recPlay(Math.random() < .5 ? 'growl0' : 'growl1', { x, v: v * .8, rate: .94 + Math.random() * .12 })) return; const c = SND.ctx, t = c.currentTime, o = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(), f = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(92, t); o.frequency.linearRampToValueAtTime(70, t + 1); l.frequency.value = 27; lg.gain.value = 22; l.connect(lg); lg.connect(o.frequency); f.type = 'lowpass'; f.frequency.value = 520; env(g, t, .12, v * .28, 1); o.connect(f); f.connect(g); g.connect(pan(x)); o.start(t); l.start(t); o.stop(t + 1.3); l.stop(t + 1.3); },
  howl(x, v) { const H = Object.keys(SND.rec).filter(n => n.startsWith('howl') && n !== SND.lastHowl && (n !== 'howlpack' || Math.random() < .35)); if (H.length) { SND.lastHowl = H[Math.floor(Math.random() * H.length)]; recPlay(SND.lastHowl, { x, v: v * .7, rate: .95 + Math.random() * .1 }); return; } const c = SND.ctx, t = c.currentTime, o = c.createOscillator(), o2 = c.createOscillator(), vib = c.createOscillator(), vg = c.createGain(), f = c.createBiquadFilter(), g = c.createGain();
    o.type = 'sawtooth'; o2.type = 'sine'; for (const q of [o, o2]) { q.frequency.setValueAtTime(330, t); q.frequency.linearRampToValueAtTime(560, t + .9); q.frequency.setValueAtTime(560, t + 1.8); q.frequency.linearRampToValueAtTime(400, t + 3); }
    vib.frequency.value = 5; vg.gain.value = 9; vib.connect(vg); vg.connect(o.frequency); vg.connect(o2.frequency); f.type = 'lowpass'; f.frequency.value = 1100;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * .16, t + .5); g.gain.setValueAtTime(v * .16, t + 2.2); g.gain.linearRampToValueAtTime(0, t + 3.1);
    o.connect(f); o2.connect(f); f.connect(g); g.connect(pan(x)); for (const q of [o, o2, vib]) { q.start(t); q.stop(t + 3.2); } },
  drip(x, v) { const c = SND.ctx; let t = c.currentTime; const n = 2 + Math.floor(Math.random() * 6);
    for (let k = 0; k < n; k++) { const o = c.createOscillator(), g = c.createGain(), f0 = 500 + Math.random() * 1300, d = .015 + Math.random() * .035; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * (1.6 + Math.random()), t + d); env(g, t, .003, v * (.03 + Math.random() * .05), d); o.connect(g); g.connect(pan(x + (Math.random() - .5) * .4)); o.start(t); o.stop(t + d + .03); t += .02 + Math.random() * .09; } },
  warble(x, v) { const c = SND.ctx; let t = c.currentTime + .02; const n = 8 + Math.floor(Math.random() * 12), a = 2600 + Math.random() * 1500, bb = a * (1.15 + Math.random() * .3), sp = .045 + Math.random() * .04;
    for (let k = 0; k < n; k++) { const o = c.createOscillator(), g = c.createGain(), f0 = (k % 2 ? a : bb) * (1 + (Math.random() - .5) * .08); o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f0 * (1 + (Math.random() - .3) * .3), t + sp); env(g, t, .005, v * .09 * (1 - k / n * .4), sp); o.connect(g); g.connect(pan(x)); o.start(t); o.stop(t + sp + .03); t += sp * (1 + Math.random() * .4); } },
  call(x, v) { const c = SND.ctx; let t = c.currentTime + .02; const f = 650 + Math.random() * 150, reps = 1 + Math.floor(Math.random() * 3);
    for (let r2 = 0; r2 < reps; r2++) for (const m of [1, .8]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f * m; env(g, t, .03, v * .09, .28); o.connect(g); g.connect(pan(x)); o.start(t); o.stop(t + .35); t += .36; } },
  peck(x, v) { const c = SND.ctx; let t = c.currentTime; const n = 10 + Math.floor(Math.random() * 8), f = 900 + Math.random() * 500;
    for (let k = 0; k < n; k++) { const s2 = c.createBufferSource(); s2.buffer = SND.white; const fl = c.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = f; fl.Q.value = 8; const g = c.createGain(); env(g, t, .001, v * .5 * (1 - k / n * .6), .025); s2.connect(fl); fl.connect(g); g.connect(pan(x)); s2.start(t, Math.random(), .05); t += 1 / 16; } },
  owl(x, v) { const c = SND.ctx; let t = c.currentTime + .02; for (const [f, d] of [[390, .35], [360, .2], [370, .55]]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * .94, t + d); env(g, t, .04, v * .12, d); o.connect(g); g.connect(pan(x)); o.start(t); o.stop(t + d + .1); t += d + .15; } },
  crash(x, v) { recPlay(Math.random() < .5 ? 'crash0' : 'crash1', { x, v: v * .6, rate: .85 + Math.random() * .2 }); }, // a tree gives way somewhere in a forest fire
  snap(x, v) { const c = SND.ctx, t = c.currentTime; for (let k = 0, n = 1 + Math.floor(Math.random() * 3); k < n; k++) { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), a = t + k * (.02 + Math.random() * .05); s.buffer = SND.white; f.type = 'bandpass'; f.frequency.value = 500 + Math.random() * 1200; f.Q.value = 1.5; env(g, a, .001, v * (.5 + Math.random() * .6), .05 + Math.random() * .08); s.connect(f); f.connect(g); g.connect(pan(x)); s.start(a, Math.random() * 2, .2); } }, // sap bursts in the heat, a branch breaks
  rustle(x, v) { const c = SND.ctx, t = c.currentTime, s2 = c.createBufferSource(); s2.buffer = SND.white; const fl = c.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = 3000 + Math.random() * 3000; fl.Q.value = .8; const g = c.createGain(), d = .6 + Math.random() * 1.2;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * .05, t + d * .4); g.gain.linearRampToValueAtTime(0, t + d); s2.connect(fl); fl.connect(g); g.connect(pan(x)); s2.start(t, Math.random() * 2, d + .1); },
  drum(x, v, k = 0) { const c = SND.ctx, t = c.currentTime + k, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(48, t + .3); env(g, t, .003, v, .45); o.connect(g); g.connect(pan(x)); o.start(t); o.stop(t + .5);
    const s = c.createBufferSource(); s.buffer = SND.white; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; const sg = c.createGain(); env(sg, t, .001, v * .25, .05); s.connect(f); f.connect(sg); sg.connect(pan(x)); s.start(t, Math.random(), .1); },
  tune(notes, wave, v, len) { const c = SND.ctx; let t = c.currentTime + .05; for (const n of notes) { const o = c.createOscillator(), g = c.createGain(); o.type = wave; o.frequency.value = 220 * Math.pow(2, n / 12); env(g, t, .03, v, len); o.connect(g); g.connect(SND.out); o.start(t); o.stop(t + len + .1); t += len * .6; } },
};
function sfx(name, x = 0, v = 1, k) { if (!SND.ctx || !SND.on || SND.ctx.state !== 'running') return; try { SFX[name](x, v, k); } catch (e) { } }
function sndMoment(kind) { if (!SND.ctx || !SND.on || SND.ctx.state !== 'running') return; const T = { birth: [[7, 12, 16, 19], 'triangle', .14, .45], death: [[3, 0, -5], 'sine', .16, .9], animal: [[5, 9, 12], 'triangle', .1, .5], wise: [[12, 19, 24], 'sine', .1, .6], wound: [[5, 4], 'sawtooth', .05, .4] }[kind]; if (T) SFX.tune(...T); }
// how much is on fire around the view: [0..1, left to right, whether trees are among it]. Every burning place counts, near ones most
function blazeAt(b, W, H, z) { let sum = 0, px = 0, wood = false; const add = (x, y, i, w) => { const [sx, sy] = iso(x, y, i), d = Math.hypot(sx - W / 2, sy - H / 2) / Math.max(W, H), v = w / (1 + 14 * d * d) ** 2; sum += v; px += v * clamp((sx - W / 2) / (W / 2), -1, 1); return d; };
  for (const f of R.fires || []) { const w = R.bioC[f.idx] > 6, d = add(f.idx % R.S + .5, ((f.idx / R.S) | 0) + .5, f.idx, w ? .5 : .2); if (w && d < .8) wood = true; }
  for (const s of b && b.shelters || []) if (s.burn && s.here) add(s.x, s.y, b.camp, 1.1);
  return [(1 - Math.exp(-sum * .6)) * (.3 + .7 * clamp((z - 8) / 50, 0, 1)), sum ? px / sum : 0, wood]; }
// what is around the view, a few times a second
function sndTick() {
  if (!SND.ctx || !SND.on || !R || $('planet').classList.contains('on')) { if (SND.ctx) for (const k in SND.beds) sndSet(k, 0, .3); return; }
  const c = SND.ctx; if (c.state !== 'running') return; const now = c.currentTime, b = R.band, S = R.S, z = cam.z;
  const r = map.getBoundingClientRect(), W = r.width, H = r.height;
  const due0 = (k, gap) => { if ((SND.next[k] || 0) > now) return false; SND.next[k] = now + gap * (.5 + Math.random()); return true; };
  // the tile at the centre of the view
  const cx = cam.x + W / 2, cy = cam.y + H / 2, u = cy / z + cx / (2 * z), v = cy / z - cx / (2 * z), ci = clamp(Math.floor(v), 0, S - 1) * S + clamp(Math.floor(u), 0, S - 1);
  const close = clamp((z - 20) / 80, 0, 1), rad = clamp(Math.round(W / (2.4 * z)), 2, 14);
  const night = !!ui.night, doy = R.day % 360, winter = R.T < 2, run = ui.speed > 0;
  let river = 0, forest = 0, n = 0; const x0 = ci % S, y0 = (ci / S) | 0;
  for (let dy = -rad; dy <= rad; dy += 1) for (let dx = -rad; dx <= rad; dx += 1) { const x = x0 + dx, y = y0 + dy; if (x < 0 || y < 0 || x >= S || y >= S) continue; const i = y * S + x, w = 1 / (1 + Math.hypot(dx, dy) * 2 / rad); n += w; if (R.type[i] === 2) river += w * Math.min(3, .5 + Math.log1p(R.sw[i]) * .4); if (R.bioC[i] > 20) forest += w; }
  river /= Math.max(1, n); forest /= Math.max(1, n);
  let fall = 0; if (R.tall && !frozen()) for (const f of fallFeet()) { const [px, py] = footAt(f.x, f.y); fall = Math.max(fall, clamp(1 - Math.hypot(px - W / 2, py - H / 2) / Math.max(W, H, z * 9), 0, 1) ** 2 * clamp(f.drop * f.r * 1.4, .15, 1)); } // a waterfall roars from afar
  // wind comes in gusts: almost still, then a breath that rises and falls
  const G = SND.gust || (SND.gust = { t0: now + 3, len: 4, pk: .1 }); if (now > G.t0 + G.len + 2) { G.t0 = now + 3 + Math.random() * 12; G.len = 2.5 + Math.random() * 5; G.pk = (.05 + Math.random() * .12) * (1.3 - close * .6) * (winter ? 1.6 : 1); }
  const gp = now < G.t0 ? 0 : now > G.t0 + G.len ? 0 : Math.sin(Math.PI * (now - G.t0) / G.len) ** 2;
  sndSet('wind', G.pk * gp * .8, .5); /* nothing at all between two gusts */ SND.beds.wind.fl.frequency.setTargetAtTime(260 + 500 * gp, now, .6);
  // the river: a low, quiet wash that wobbles, with burbles and drips on top (see below)
  SND.beds.river.fl.frequency.setTargetAtTime(500 + 500 * fall + 350 * Math.sin(now * .7) * Math.sin(now * .23 + 1), now, .3);
  // water is heard where it is seen, near the middle of the view; from afar there is no wash over the whole land
  const RV = SND.beds.river.rec ? 2.2 : .6, seen = clamp((z - 14) / 50, 0, 1);
  sndSet('river', (clamp((river - .05) * .5, 0, .09) * (.35 + .65 * Math.sin(now * .21) ** 2) * seen + fall * .09 * (.45 + .55 * close)) * RV, .5);
  const wetNow = rainHere(R) > 1 && R.T >= 0; sndSet('rain', wetNow ? clamp(rainHere(R) / 90, .01, .07) * (.55 + .45 * Math.sin(now * .31) * Math.sin(now * .83)) * (SND.beds.rain.rec ? 2.2 : .7) : 0, 1.2); // rain swells and eases
  if (rainHere(R) > 1 && R.T >= 0 && due0('patter', .12 / clamp(rainHere(R) / 20, .2, 2))) sfx('crack', Math.random() * 2 - 1, .25);
  // camp sounds by distance from the view centre
  let campNear = 0, campX = 0; if (b && !b.gone) { const [px, py] = iso(b.camp % S + .5, ((b.camp / S) | 0) + .5, b.camp); const d = Math.hypot(px - W / 2, py - H / 2) / Math.max(W, H); campNear = clamp(1 - d * 1.6, 0, 1) * (.3 + .7 * close); campX = (px - W / 2) / (W / 2); }
  const FV = SND.beds.fire.rec ? 1 : .25; sndSet('fire', (b && b.fire.lit ? campNear * close * .5 : 0) * FV);
  const [blaze, bx, trees] = blazeAt(b, W, H, z), still = run ? 1 : .5; // it swells and sinks with the wind
  sndSet('blaze', blaze * (.62 + .2 * Math.sin(now * .9) * Math.sin(now * .37 + 2) + .25 * gp) * still * (SND.beds.blaze.rec ? 2.5 : 1.2), .4);
  if (!run) return;
  const due = (k, gap) => { if ((SND.next[k] || 0) > now) return false; SND.next[k] = now + gap * (.5 + Math.random()); return true; };
  if (b && b.fire.lit && campNear > .05 && due('crack', .25)) sfx('crack', campX, campNear);
  if (river > .02 && due('drip', .9 / (river * 3 + .2))) sfx('drip', Math.random() * 1.4 - .7, clamp(river * 3, .3, 1) * (.5 + .5 * close));
  if (blaze > .04) { const sx = clamp(bx + (Math.random() - .5) * 1.4, -1, 1); if (due('bcrack', (SND.beds.blaze.rec ? .6 : .1) + .4 * (1 - blaze))) sfx('crack', sx, .3 + blaze * .5); if (due('bsnap', 2.2 + 2 * (1 - blaze))) sfx('snap', sx, .2 + blaze * .4); if (trees && blaze > .15 && due('bcrash', 11)) sfx('crash', sx, .3 + blaze * .7); }
  // the forest: songs, calls, a woodpecker, leaves in the wind; an owl at night
  const fv = (.4 + forest * .9) * Math.max(0, 1 - blaze * 1.6); // the birds fall silent near a fire
  if (!night && !winter && forest > .04) { if (due('bird', 1.2 / (forest + .15))) sfx('bird', Math.random() * 2 - 1, fv); if (due('warble', 3 / (forest + .1))) sfx('warble', Math.random() * 2 - 1, fv);
    if (due('call', 7 / (forest + .1))) sfx('call', Math.random() * 2 - 1, fv * .8); if (forest > .15 && due('peck', 25)) sfx('peck', Math.random() * 2 - 1, fv * .7); }
  if (!night && winter && forest > .1 && due('bird', 6)) sfx('bird', Math.random() * 2 - 1, fv * .6);
  if (forest > .05 && gp > .3 && due('rustle', 1.2)) sfx('rustle', Math.random() * 2 - 1, fv * gp);
  if (night && forest > .08 && due('owl', 22)) sfx('owl', Math.random() * 2 - 1, fv);
  if (night && R.T > 10 && due('cricket', .6)) sfx('cricket', Math.random() * 2 - 1, .6);
  // work you can see: knapping and chopping, in the close-up
  if (b && z >= 40) for (const p of b.people) { if (!p.v || p.v.st !== 'work' || p.v.nl) continue; const [px, py] = screenOf(p); if (px < 0 || px > W || py < 0 || py > H) continue; const x = (px - W / 2) / (W / 2), vol = .35 + .5 * close;
    const pose = p.role === 'order' ? p.v.opose : p.role === 'craft' ? 'knap' : p.role === 'gather' ? p.v.wp : null;
    if (pose === 'knap' && due('knap' + p.id, .9)) sfx('knap', x, vol * .6); if (pose === 'chop' && due('chop' + p.id, .8)) sfx('chop', x, vol * .5); }
  // a predator near the band howls (once in a while)
  if (b && R.preds) for (const pr of R.preds) { const d = dist(R, pr.idx, b.camp); if (d < 9 && due('howl', 35)) { const [px] = iso(pr.idx % S + .5, ((pr.idx / S) | 0) + .5, pr.idx); sfx('howl', (px - W / 2) / (W / 2), clamp(1 - d / 10, .3, 1)); break; } }
}
setInterval(sndTick, 120);
// the council drum when the band sits down (the game pauses for it)
setInterval(() => { if (!SND.ctx) return; const lab = $('lab').classList.contains('on') || $('dusk').classList.contains('on'); if (lab && !SND.last.lab2) callCouncil(); SND.last.lab2 = lab; }, 300);
const sndWake = () => { if (!SND.on) return; sndInit(); if (SND.ctx && SND.ctx.state === 'suspended') SND.ctx.resume(); };
addEventListener('pointerdown', sndWake); addEventListener('keydown', sndWake);
function sndUI() { $('sndBtn').textContent = SND.on ? 'Sound on' : 'Sound off'; $('sndBtn').classList.toggle('on', SND.on); $('sndVol').value = SND.vol; }
$('sndBtn').onclick = () => { SND.on = !SND.on; localStorage.setItem('anthro.sound', SND.on ? 'on' : 'off'); if (SND.on) sndWake(); else if (SND.ctx) for (const k in SND.beds) sndSet(k, 0, .1); sndUI(); };
$('sndVol').oninput = e => { SND.vol = +e.target.value; localStorage.setItem('anthro.vol', SND.vol); if (SND.master) SND.master.gain.setTargetAtTime(SND.vol * .8, SND.ctx.currentTime, .05); };
sndUI();
window.__snd = { SND, SFX, sndMoment }; // for tests
