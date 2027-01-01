// ------------------------------------------------------------- the council around the fire (UI)
// The scene: your own people sitting in a circle at night, each with their side on the topic. Below: what lies by the
// fire to be talked over, what is being said, and what the band decides. council.js holds the rules.
const CX_DISC_COL = { craft: '#5fb2e3', weapons: '#d07a5a', build: '#c9a46a', hunt: '#e8664f', gather: '#86bb5c', fish: '#6ac0c0', wood: '#a07a48', music: '#e6a0d0', story: '#f2d06a', thought: '#b9a8f0', nature: '#c9a0e0', spirit: '#efe6c8', heal: '#9fd36b' };
function cxState() { return ui.cx = ui.cx || { T: null, wh: false, seen: 0 }; }
// where each adult sits, as fractions of the scene (the same numbers place the canvas figures and the name buttons)
// A wide scene with few people keeps an even turn around the fire. On a narrow scene, or with many people, seats are spread
// at equal distances along a larger ring, so that the names under them stay apart.
function cxSeats(b, W, H) { const ad = cAdults(b).slice(0, 16), n = ad.length, out = [], tight = W < 600, many = n > 8, gap = .5, a0 = Math.PI * 1.5 + gap, span = Math.PI * 2 - 2 * gap;
  const at = a => { const c = Math.cos(a), s = Math.sin(a); return tight ? [.5 + c * (many ? .405 : .37 - .06 * s), .62 + s * (many ? .27 : .23)] : many ? [.5 + c * .42, .62 + s * .24] : [.5 + c * (.37 - .105 * s), .62 + s * .21]; };
  let turn = k => a0 + (n > 1 ? k / (n - 1) : .5) * span;
  if (tight || many) { const N = 240, len = [0]; let [px, py] = at(a0); for (let i = 1; i <= N; i++) { const [x, y] = at(a0 + i / N * span); len.push(len[i - 1] + Math.hypot((x - px) * W, (y - py) * H)); px = x; py = y; }
    turn = k => { const d = (n > 1 ? k / (n - 1) : .5) * len[N], i = Math.max(1, len.findIndex(v => v >= d - 1e-6)); return a0 + (i - 1 + (d - len[i - 1]) / (len[i] - len[i - 1])) / N * span; }; }
  const small = tight && many ? .72 : many ? .85 : 1;
  ad.forEach((p, k) => { const a = turn(k), s = Math.sin(a), [x, y] = at(a); // nobody sits right behind the flames
    out.push({ p, x, y, front: s > .35, sc: (.82 + .42 * (s + 1) / 2) * small }); });
  return out; }
function cxBase(H) { return Math.max(13, Math.min(26, H / 19)); }
function cxTopicObj(R, b) { const S = cxState(), tk = cTalk(b); if (!tk) return null; if (S.T && S.T.id === tk.id) return S.T;
  const T = cTopics(R, b).find(t => t.id === tk.id) || (tk.k ? { id: tk.id, kind: 'thing', k: tk.k, title: itemName(tk.k) } : null);
  if (!T && tk.id[0] === 's' && typeof shDesigns === 'function') { const d = shDesigns(b).find(x => 's' + x.id === tk.id); if (d) return S.T = { id: tk.id, kind: 'shelter', d, who: d.who, title: d.name || 'A shelter to sleep in' }; }
  if (!T && tk.id[0] === 'm') { const t = (b.techs || []).find(x => 'm' + x.id === tk.id); if (t) return S.T = { id: tk.id, kind: 'method', t, who: t.who, title: tqTitle(b, t) }; }
  return S.T = T; }
function cxNight(g,W,H,b,lit,t) {
  const rand = (i,j) => hash2(i,j,731);
  const grad = (y,h,a,z) => {const c=g.createLinearGradient(0,y,0,h); c.addColorStop(0,a); c.addColorStop(1,z); return c;};
  const glow = (x,y,r,c) => {const a=g.createRadialGradient(x,y,0,x,y,r); a.addColorStop(0,c); a.addColorStop(1,'transparent'); g.fillStyle=a; g.fillRect(x-r,y-r,2*r,2*r);};
  g.fillStyle=grad(0,H*.47,'#0d1533','#629094'); g.fillRect(0,0,W,H);
  for(let i=0;i<W*.16;i++){
    const x=rand(i,1)*W,y=rand(i,2)*H*.34;
    g.fillStyle=i%4?'#d8f6ff99':'#fff4d9';
    g.fillRect(x,y,1+i%2,1+i%2);
    if(i%17===0){g.fillRect(x-2,y,6,1);g.fillRect(x,y-2,1,6);}
  }
  const u=b.triesMax?1-b.tries/b.triesMax:0, mx=W*(.12+.76*u),my=H*(.18-.09*Math.sin(u*Math.PI));
  glow(mx,my,H*.24,'#c4efff99');
  g.fillStyle='#ffefd0';g.beginPath();g.arc(mx,my,H*.042,0,7);g.fill();
  for(let j=0;j<3;j++){
    g.fillStyle=['#354762','#233953','#142d3c'][j];
    g.beginPath();g.moveTo(0,H);
    for(let i=0;i<=50;i++)g.lineTo(W*i/50,H*(.28+j*.065+.05*Math.sin(i*.32+j*4)-rand(i,j)*.045));
    g.lineTo(W,H);g.fill();
  }
  g.fillStyle=grad(.41*H,H,'#204046','#091b25');g.fillRect(0,H*.41,W,H*.59);
  for(let i=0;i<95;i++){
    const x=W*rand(i,8),edge=Math.pow(Math.abs(2*x/W-1),5),y=H*(.42+.04*rand(i,10)+edge*.23),h=H*(.05+.14*rand(i,9)+edge*.57);
    g.fillStyle=i<50?'#112936':'#0a1e2b';
    g.fillRect(x-h*.017,y-h*.35,h*.035,h*.35);
    for(let k=0;k<4;k++){
      const a=y-h+k*h*.17,w=h*(.09+.035*k);
      g.beginPath();g.moveTo(x,a);g.lineTo(x-w,a+h*.36);g.lineTo(x,a+h*.31);g.lineTo(x+w,a+h*.36);g.fill();
    }
  }
  g.save();g.translate(W*.5,H*.64);g.scale(W/H,1);
  glow(0,0,H*.51,lit?'#e38a41':'#618385');
  g.restore();
  for(let i=0;i<350;i++){
    const x=W*rand(i,13),y=H*(.46+.54*rand(i,14));
    g.fillStyle=i%3?'#07161f55':'#a6d8d929'; g.fillRect(x,y,2+rand(i,15)*8,1.5);
    if(y>H*.9||Math.abs(x/W-.5)>.43){
      g.fillStyle='#071923';g.beginPath();g.moveTo(x-3,y);g.lineTo(x+5,y-H*.045*rand(i,16));g.lineTo(x+1,y);g.fill();
    }
  }
  if(lit) for(let i=0;i<16;i++){
    const a=(rand(i,17)+t*.39)%1;
    g.fillStyle='rgba(255,208,108,'+(1-a)+')';g.fillRect(W/2+Math.sin(i+t*2)*18+12*a,H*(.59-.26*a),2,3);
  }
}

// ---- the fire: many soft tongues of light that rise, thin out and cool
function cxFlame(g, x, y, h, t) { g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 46; i++) { const sp = .75 + .6 * hash2(i, 3, 41), l = (t * sp + hash2(i, 1, 41)) % 1, side = hash2(i, 2, 41) * 2 - 1, reach = 1 - .55 * Math.abs(side);
    const px = x + side * h * .3 * (1 - l * .8) + Math.sin(t * 3.1 + i * 1.7 + l * 5) * h * .06 * l, py = y - h * .04 - l * h * reach, w = h * .13 * Math.pow(1 - l, .7) * (.5 + Math.min(1, l * 5) * .5) + .6, a = Math.min(1, l * 8) * (1 - l) * .62;
    const q = g.createRadialGradient(0, 0, 0, 0, 0, w); q.addColorStop(0, `rgba(255,${Math.round(205 - 120 * l)},${Math.round(110 - 95 * l)},${a})`); q.addColorStop(1, 'rgba(200,40,5,0)');
    g.save(); g.translate(px, py); g.rotate(Math.sin(t * 2.3 + i) * .18 - side * .22); g.scale(1, 2.3); g.fillStyle = q; g.fillRect(-w, -w, 2 * w, 2 * w); g.restore(); }
  g.restore(); }
// ---- the people, baked from small 3D models (bakedpeople.js, tools/bake-people)
function cxFigure(p, L) { if (typeof initVillager === 'function') initVillager(R, R.band, p); const fem = p.sex === 'f' ? 1 : 0, old = p.age >= 55 ? 1 : 0, c = BAKED_FOLK.types.map((_, k) => k).filter(k => BAKED_FOLK.types[k].fem === fem && BAKED_FOLK.types[k].old === old);
  return { k: c[Math.floor(hash2(p.id, 27, 5) * c.length)], fur: L.wear === 'sewn' || L.wear === 'cloak' || L.wear === 'raw' ? 1 : 0, size: p.age < 15 ? .86 : 1 }; }
const CX_SHEETS = BAKED_FOLK.types.map(() => ({}));
function cxSheet(k, lit) { const c = CX_SHEETS[k]; if (!c.im) { c.im = new Image(); c.im.onload = () => { c.ok = 1; const m = $('cMini'); if (m && R && R.band) drawCircleScene(m, R.band); }; c.im.src = BAKED_FOLK.types[k].u; }
  if (!c.ok) return null; if (lit) return c.im;
  if (!c.dark) { const q = c.dark = document.createElement('canvas'); q.width = c.im.width; q.height = c.im.height; const g = q.getContext('2d'); g.drawImage(c.im, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(24,40,62,.62)'; g.fillRect(0, 0, q.width, q.height); } // no fire: moonlight only
  return c.dark; }

// ---- drawing the circle
function drawCircleScene(cv, b) {
  const r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1), W = r.width, H = r.height; if (!W || !H) return;
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); } const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const t = performance.now() / 1000, lit = b.fire.lit, still = matchMedia('(prefers-reduced-motion: reduce)').matches, fx = W / 2, fy = H * .62;
  cxNight(g,W,H,b,lit,still ? 0 : t);
  if (lit) { const fl = still ? 1 : 1 + .05 * Math.sin(t * 7) + .03 * Math.sin(t * 13), gl = g.createRadialGradient(fx, fy, 6, fx, fy, Math.max(W, H) * .5 * fl); gl.addColorStop(0, 'rgba(255,160,60,.55)'); gl.addColorStop(.4, 'rgba(120,70,25,.35)'); gl.addColorStop(1, 'rgba(18,27,23,0)'); g.fillStyle = gl; g.fillRect(0, 0, W, H); }
  g.fillStyle = '#2a1d12'; g.beginPath(); g.ellipse(fx, fy + 4, 46, 12, 0, 0, 7); g.fill(); g.fillStyle = '#7d7a72'; for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; g.beginPath(); g.ellipse(fx + Math.cos(a) * 44, fy + 4 + Math.sin(a) * 11, 9, 5.5, 0, 0, 7); g.fill(); }
  g.strokeStyle = '#5a3a20'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(fx - 26, fy + 4); g.lineTo(fx + 24, fy - 6); g.moveTo(fx - 24, fy - 6); g.lineTo(fx + 26, fy + 4); g.stroke();
  if (lit) cxFlame(g, fx, fy, Math.max(48, H * .22), still ? 2 : t); else { g.fillStyle = 'rgba(200,80,30,.35)'; g.beginPath(); g.ellipse(fx, fy, 14, 4, 0, 0, 7); g.fill(); }
  const tk = cTalk(b), S = cxState(), spk = tk && tk.shown ? tk.beats[tk.shown - 1] : null, base = cxBase(H);
  const seats = cxSeats(b, W, H).sort((x, y) => x.y - y.y);
  for (const st of seats) { const p = st.p, x = st.x * W, y = st.y * H, s = base * st.sc, d = x < fx ? 1 : -1, L = personLook(b, p, b.people.indexOf(p)), talking = spk && spk.pid === p.id && !still;
    const active = spk && spk.pid === p.id && !tk.done;
    const F = cxFigure(p, L), bob = still ? 0 : talking ? Math.sin(t * 3) * 1.1 : Math.sin(t * 1.3 + x) * .4, en = p.enl ? Object.keys(p.enl) : [];
    const ring = (rx, col) => { g.save(); g.translate(x, y); g.scale(1, .36); const a = g.createRadialGradient(0, 0, rx * .35, 0, 0, rx); a.addColorStop(0, col); a.addColorStop(1, 'transparent'); g.fillStyle = a; g.beginPath(); g.arc(0, 0, rx, 0, 7); g.fill(); g.restore(); };
    if (active || cv.id === 'lHero' && S.hover === p.id) ring(s * 3, active ? '#ffc766c0' : '#9edfff90'); // light on the ground under whoever speaks
    ring(s * 1.9, 'rgba(0,0,0,.55)');
    if (en.length) { g.strokeStyle = CX_DISC_COL[en[0]] || '#efe6c8'; g.globalAlpha = .75; g.lineWidth = 1.5; g.beginPath(); g.ellipse(x, y, s * 1.9, s * .62, 0, 0, 7); g.stroke(); g.globalAlpha = 1; } // the wise sit in a ring of their discipline's colour
    // which way they face: toward the fire, seen from where the player stands
    const yaw = Math.atan2((fy - y) / .5, Math.abs(fx - x)) * 180 / Math.PI, col = BAKED_FOLK.yaws.reduce((m, v, k, A) => Math.abs(v - yaw) < Math.abs(A[m] - yaw) ? k : m, 0);
    const im = cxSheet(F.k, lit); if (im) { const w = BAKED_FOLK.w, h = BAKED_FOLK.h, z = s * (W < 600 ? 4.1 : 4.7) / (.88 * BAKED_FOLK.ppm) * F.size; g.save(); g.translate(x, y - s * .22); g.scale(d * z, z * (1 + bob * .006)); g.drawImage(im, col * w, (F.fur * 2 + (active ? 1 : 0)) * h, w, h, -w / 2, -h * .86, w, h); g.restore(); }
  }
}
// ---- icons for the topics
function cxTopicIcon(T, s) { if (T.kind === 'find' || T.kind === 'thing') return iconCanvas(T.k, s, T.kind === 'find');
  const cv = document.createElement('canvas'), dpr = Math.min(2, devicePixelRatio || 1); cv.width = cv.height = s * dpr; cv.style.width = cv.style.height = s + 'px'; const g = cv.getContext('2d'); g.scale(dpr, dpr); const u = s / 40;
  if (T.kind === 'shelter' && typeof shThumb === 'function') { shThumb(cv, T.d, s); return cv; }
  if (T.kind === 'idea') return idIcon(T.k, s);
  if (T.kind === 'carry') { drawCarryWay(g, T.x.w, u); return cv; }
  if (T.kind === 'work') { wkThumb(cv, T.P, s); return cv; } if (T.kind === 'haul') { haulIcon(g, T.x, s); return cv; }
  if (T.kind === 'keep') return keepIcon(T.x.w, s); if (T.kind === 'tribe') return tribeFace(T.o, s); if (T.kind === 'herd') return herdWayIcon(R.band, T.x.w, s); if (T.kind === 'round') return roundIcon(T.x, s);
  if (T.kind === 'method') { g.fillStyle = '#5a4632'; g.beginPath(); g.ellipse(20 * u, 22 * u, 17 * u, 13 * u, 0, 0, 7); g.fill(); g.strokeStyle = '#e8dcc0'; g.lineWidth = 1.6 * u; g.lineCap = 'round';
    g.beginPath(); g.moveTo(9 * u, 26 * u); g.lineTo(15 * u, 18 * u); g.lineTo(19 * u, 24 * u); g.moveTo(22 * u, 16 * u); g.lineTo(31 * u, 20 * u); g.moveTo(24 * u, 26 * u); g.lineTo(29 * u, 29 * u); g.stroke(); g.fillStyle = '#f2a43a'; g.beginPath(); g.arc(20 * u, 14 * u, 2 * u, 0, 7); g.fill(); }
  else { g.fillStyle = '#efe6d0'; g.beginPath(); g.ellipse(20 * u, 17 * u, 16 * u, 12 * u, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(12 * u, 25 * u); g.lineTo(9 * u, 35 * u); g.lineTo(19 * u, 28 * u); g.fill(); g.fillStyle = '#8a5a1c'; g.font = `bold ${17 * u}px Rubik, sans-serif`; g.textAlign = 'center'; g.fillText('?', 20 * u, 23 * u); }
  return cv; }
// ---- the whole screen
function renderCircle() {
  if (!R || !$('lab').classList.contains('on')) return; const b = R.band, S = cxState(), tk = cTalk(b), T = cxTopicObj(R, b), topics = cTopics(R, b);
  const all = tk ? tk.shown >= tk.beats.length : false, open = tk && !tk.done, judged = T && (T.kind === 'method' || T.kind === 'worry' || T.kind === 'idea' || T.kind === 'shelter' || T.kind === 'plan' || T.kind === 'carry' || T.kind === 'keep' || T.kind === 'herd' || T.kind === 'tribe' || T.kind === 'round' || T.kind === 'work' || T.kind === 'haul');
  $('lTries').innerHTML = (b.tries || 0) > 0 ? `<b>${b.tries}</b> of ${b.triesMax || b.tries} topics left tonight${b.fire.lit ? '' : ' (a fire keeps them talking longer)'}` : `The council is over for tonight. Next council ${meetWhen(R, b)}.`;
  $('cxSub').textContent = b.fire.lit ? 'Night falls. The band sits around the fire and talks over what the day brought.' : 'Night falls. The band sits close together by the cold hearth and talks over what the day brought.';
  $('cxMoons').innerHTML = Array.from({ length: Math.min(8, b.triesMax || 0) }, (_, i) => `<i class="${i < (b.tries || 0) ? 'on' : ''}"></i>`).join('');
  // who sits where, and which side they take
  const st = T && judged ? cStances(R, b, T) : {}, spoke = new Map(); if (tk) tk.beats.slice(0, tk.shown).forEach(x => x.pid != null && spoke.set(x.pid, x.s));
  S.hover=null; const seatsEl = $('cxSeats'); seatsEl.innerHTML = '';
  const scn = $('cxScene'); scn.classList.toggle('crowd', cAdults(b).length > 8); scn.classList.toggle('packed', cAdults(b).length > 12); for (const s of cxSeats(b, scn.clientWidth, scn.clientHeight)) { const p = s.p, en = p.enl ? Object.keys(p.enl) : [];
    let side = judged && (tk.done || all) ? st[p.id] : spoke.get(p.id) || ''; if (side === 'calm' && spoke.get(p.id) === 'yes') side = 'yes';
    const can = S.wh && judged && open && all && side !== 'yes', bt = document.createElement('button');
    bt.className = 'cxseat ' + (side || '') + (can ? ' can' : '') + (S.wh && !can ? ' dim' : ''); bt.style.left = s.x*100+'%'; bt.style.top = s.y*100+'%';
    const current=open && tk.shown && tk.beats[tk.shown-1].pid===p.id;
    bt.classList.toggle('speaking',!!current);
    bt.onpointerenter=bt.onfocus=()=>S.hover=p.id;
    bt.onpointerleave=bt.onblur=()=>{if(S.hover===p.id) S.hover=null;};
    bt.classList.toggle('quiet', !side || side === 'calm');
    const txt = side === 'yes' ? '● agrees' : side === 'doubt' ? '● doubts' : en.length ? 'wise in ' + DISC[en[0]].name.toLowerCase() : '· listens';
    bt.innerHTML = `<b>${esc(nameOf(R, p))}</b><small>${side || en.length ? esc(txt) : current ? '•••' : ''}</small>`; bt.title = can ? 'Whisper to ' + nameOf(R, p) : nameOf(R, p) + (en.length ? ', ' + en.map(d => DISC[d].who).join(', ') : '');
    bt.onclick = () => { if (!can) { if (!S.wh && open) {
        const last=tk.beats.slice(0,tk.shown).reverse().find(x=>x.pid===p.id);
        const box=$('cxBubble');
        box.className='cxbub on';
        box.innerHTML='<b>'+esc(nameOf(R,p))+'</b>'+esc(last ? last.text : txt);
        const profile=document.createElement('button');profile.textContent='↗ '+nameOf(R,p);
        profile.onclick=()=>{closeLab();selectVillager(p);};
        const back=document.createElement('button');back.textContent='×';back.setAttribute('aria-label','Close');
        back.onclick=()=>{renderCircle();$('cxSeats').children[seatsElIndex]?.focus();};
        const seatsElIndex=Array.from(seatsEl.children).indexOf(bt);
        box.append(profile,back);back.focus();return;
      }
      if (!S.wh && typeof selectVillager === 'function') { closeLab(); selectVillager(p); } return; } const r = cWhisper(R, b, T, p); S.wh = false; if (r.why) toast(r.why); renderCircle(); refreshTalk(true); };
    seatsEl.appendChild(bt); }
  // what lies in the middle, and the speech bubble
  const mid = $('cxMid'); mid.innerHTML = ''; mid.style.top = 'calc(62% + 22px)'; if (T && open) { mid.appendChild(T.kind === 'find' ? iconCanvas(T.k, 44) : cxTopicIcon(T, 44)); }
  const bub = $('cxBubble'), beat = tk && tk.shown ? tk.beats[tk.shown - 1] : null, choose = !!(open && all && judged && !S.wh); // everyone has spoken: the choice stands by the fire
  scn.classList.toggle('choose', choose); $('cxGrid').classList.toggle('idle', !open);
  if (beat && open && !choose) { bub.className = 'cxbub on' + (beat.whisper ? ' cxw' : ''); bub.innerHTML = `<b>${esc(beat.who)}${beat.whisper ? ' (after your whisper)' : ''}</b>${esc(beat.text)}`;
    if(!all){
      const next=document.createElement('button');next.textContent='Next ▶';next.setAttribute('aria-label',$('cxNext').textContent);
      next.onclick=()=>{$('cxNext').click();$('cxBubble').querySelector('button')?.focus();};bub.append(next);
      if(judged){const end=document.createElement('button');end.textContent='To the choice';end.onclick=()=>{tk.shown=tk.beats.length;renderCircle();cxShowPick();};bub.append(end);}
    } } else bub.className = 'cxbub';
  const tt = T && open ? (T.kind === 'find' ? itemName(T.k) : T.title) : ''; // while they talk, the strip under the scene names the topic, clear of the people
  $('cxHelp').classList.toggle('topic', !!tt); $('cxHelp').textContent = tk && !tk.done ? tt && tt[0].toUpperCase() + tt.slice(1) : (b.tries || 0) > 0 ? (topics.length ? 'Pick something laid by the fire below to raise it. Each person speaks in turn, and the labels show who agrees.' : 'Nothing new lies by the fire tonight. Pick something from the basket to wonder what else it could be good for.') : `The fire burns low. They have talked well and will sleep on it. The next council is ${meetWhen(R, b)}.`;
  // laid by the fire
  const tl = $('cxTopics'); tl.innerHTML = topics.length ? '' : '<p class="note" style="margin:0">Nothing yet. Methods worked out at the bench, things foragers bring back, and hardships people keep talking about come here.</p>';
  for (const x of topics) { const bt = document.createElement('button'), free = x.kind === 'find' || x.kind === 'idea'; bt.className = 'cxtopic' + (tk && tk.id === x.id ? ' on' : '') + (x.kind !== 'find' && (free || (b.tries || 0) > 0) && !open ? ' ask' : ''); bt.appendChild(cxTopicIcon(x, 36)); bt.insertAdjacentHTML('beforeend', `<small>${esc(x.sub)}</small><span>${esc(x.title[0].toUpperCase() + x.title.slice(1))}</span>`);
    bt.disabled = !free && (b.tries || 0) <= 0 && !(tk && tk.id === x.id); bt.title = bt.disabled ? 'No topics left tonight' : x.kind === 'idea' ? 'Listen: costs no topic' : 'Raise it: costs one topic';
    bt.onclick = () => { const r = cRaise(R, b, x); if (!r.ok) return toast(r.text); S.T = x; S.wh = false; renderCircle(); refreshTalk(true); }; tl.appendChild(bt); }
  // one press for all of it, there only while it would settle something
  $('cxAll').hidden = (b.tries || 0) <= 0 || !topics.some(x => cYes[x.kind] && (x.kind === 'shelter' || (A => A.yes * 2 >= A.n)(cAgree(R, b, x))));
  $('cxAll').onclick = () => { const L = cAmong(R, b), n = L.filter(x => x.kind !== 'shelter').length; S.T = null; S.wh = false; b.cTalk = null; renderCircle(); refreshTalk(true);
    if (n || !L.length) toast(L.length ? `They agreed on ${L.length} ${L.length === 1 ? 'thing' : 'things'}.` : 'They did not agree on anything tonight.'); builtWatch(true); };
  const bk = $('cxBasket'); bk.innerHTML = '';
  for (const it of labInventory(b).filter(i => !i.sample && !i.untested && i.group !== 'Food')) { const bt = document.createElement('button'); bt.className = tk && tk.k === it.k ? 'on' : ''; bt.title = itemName(it.k); bt.setAttribute('aria-label', itemName(it.k)); bt.appendChild(iconCanvas(it.k, 36));
    bt.onclick = () => { const r = cRaiseThing(R, b, it.k); if (!r.ok) return toast(r.text); S.T = { id: 't' + it.k, kind: 'thing', k: it.k, title: itemName(it.k) }; S.wh = false; renderCircle(); }; bk.appendChild(bt); }
  if (!bk.children.length) bk.innerHTML = '<p class="note" style="margin:0">Empty.</p>';
  // what is being said
  const lg = $('cxLog'); lg.innerHTML = tk ? tk.beats.slice(0, tk.shown).map((x, i) => `<p class="${x.s === 'doubt' ? 'doubt' : ''} ${x.whisper ? 'cxw' : ''} ${i >= S.seen ? 'new' : ''}"><b>${esc(x.who)}:</b> ${esc(x.text)}</p>`).join('') : '<p class="note">Nothing is being talked over yet.</p>'; S.seen = tk ? tk.shown : 0; lg.scrollTop = lg.scrollHeight;
  $('cxNext').hidden = !(tk && open && !all); $('cxNext').onclick = () => { tk.shown++; renderCircle(); if (tk.shown >= tk.beats.length) cxShowPick(); };
  const A = T && (T.kind === 'method' || T.kind === 'shelter' || T.kind === 'plan' || T.kind === 'carry' || T.kind === 'keep' || T.kind === 'herd' || T.kind === 'tribe' || T.kind === 'round' || T.kind === 'work' || T.kind === 'haul') && all ? cAgree(R, b, T) : null; $('cxAgreeT').textContent = A ? `${A.yes} of ${A.n} agree` : ''; $('cxAgree').style.width = A ? (A.yes / Math.max(1, A.n) * 100) + '%' : '0'; $('cxAgree').parentElement.style.visibility = A ? '' : 'hidden';
  // the band decides
  const pk = $('cxPick'); pk.hidden = !choose; $('cxPickB').innerHTML = ''; $('cxChoices').innerHTML = '';
  if (choose) { $('cxPickT').textContent = T.title[0].toUpperCase() + T.title.slice(1); $('cxPickQ').innerHTML = beat ? `<b>${esc(beat.who)}:</b> ${esc(beat.text)}` : ''; $('cxPickA').textContent = A ? `${A.yes} of ${A.n} agree` : ''; $('cxPickW').style.width = A ? A.yes / Math.max(1, A.n) * 100 + '%' : '0'; $('cxPickW').parentElement.hidden = !A; $('cxChoices').innerHTML = '<p class="note" style="margin:0">Everyone has spoken. The choice is yours, by the fire.</p>'; }
  const ch = $(choose ? 'cxPickB' : 'cxChoices'), add = (label, what, f, dis) => { const bt = document.createElement('button'), top = choose && !ch.children.length; bt.className = 'cxch' + (top ? ' big' : ''); bt.innerHTML = `${esc(label)}<small>${esc(dis || what)}</small>`; if (dis) { bt.disabled = true; bt.title = dis; } bt.onclick = f; ch.appendChild(bt); return bt; };
  const after = () => { S.wh = false; renderCircle(); refreshTalk(true); if (tk && tk.done && T.kind !== 'shelter') toast(cxDoneText(T, tk.done)); };
  if (!tk) ch.innerHTML = '<p class="note" style="margin:0">When the talk is over, the choices appear here. The more people agree, the faster a new way spreads through the band.</p>';
  else if (tk.done) { ch.innerHTML = `<p class="note" style="margin:0">${esc(cxDoneText(T, tk.done))}</p>`; const d = tk.done === 'yes' && tk.id[0] === 's' && shDesigns(b).find(x => 's' + x.id === tk.id);
    if (d && shState(d) === 'yes') { ui.theme = themeOf(d.fits); add('Choose where to build it', 'Pick the spot on the map.', () => { closeLab(); startPlacing(d); }).classList.add('go'); } }
  else if (!all) ch.innerHTML = '<p class="note" style="margin:0">Let everyone speak first. Then the band chooses together.</p>';
  else if (T && T.kind === 'method') { const need = Math.ceil(A.n / 2);
    add('Accept it', `${T.t.who}'s way becomes the band's: the makers do it, and those who know it show the others.`, () => { const r = cDecideMethod(R, b, T, 'yes'); if (r.why) return toast(r.why); after(); }, A.yes < need ? `Needs ${need} of ${A.n} to agree; ${A.yes} do` : '');
    add('Ask for a surer way', 'Back to the bench. The drawing stays; bring it again once it works better.', () => { cDecideMethod(R, b, T, 'better'); after(); });
    add('Set it aside', 'Nobody uses it. A drawing in the dirt fades if nobody remembers it.', () => { cDecideMethod(R, b, T, 'aside'); after(); }); }
  else if (T && T.kind === 'shelter') { const need = Math.ceil(A.n / 2);
    add('Accept it', `${T.d.who}'s shelter can be built near the fire, piece by piece.`, () => { const r = cDecideShelter(R, b, T, 'yes'); if (r.why) return toast(r.why); after(); builtWatch(true); }, A.yes < need ? `Needs ${need} of ${A.n} to agree; ${A.yes} do` : '');
    add('Ask for a better one', 'Back to the workbench. Change it and bring it again.', () => { cDecideShelter(R, b, T, 'better'); after(); });
    add('Set it aside', 'Nobody builds it.', () => { cDecideShelter(R, b, T, 'aside'); after(); }); }
  else if (T && T.kind === 'plan') { const need = Math.ceil(A.n / 2);
    add('Hunt this way', HUNT_WAYS[T.x.w].fx, () => { const r = cDecidePlan(R, b, T, 'yes'); if (r.why) return toast(r.why); after(); }, A.yes < need ? `Needs ${need} of ${A.n} to agree; ${A.yes} do` : '');
    add('Set it aside', 'The hunters keep to the old ways.', () => { cDecidePlan(R, b, T, 'aside'); after(); }); }
  else if (T && T.kind === 'carry') { const need = Math.ceil(A.n / 2);
    add(CARRY_WAYS[T.x.w].go, CARRY_WAYS[T.x.w].fx, () => { const r = cDecideCarry(R, b, T, 'yes'); if (r.why) return toast(r.why); after(); }, A.yes < need ? `Needs ${need} of ${A.n} to agree; ${A.yes} do` : '');
    add('Set it aside', 'They keep carrying the old way.', () => { cDecideCarry(R, b, T, 'aside'); after(); }); }
  else if (T && T.kind === 'keep') { const need = Math.ceil(A.n / 2), W = KEEP_WAYS[T.x.w];
    add(W.go, W.fx, () => { const r = cDecideKeep(R, b, T, 'yes'); if (r.why) return toast(r.why); after(); }, A.yes < need ? `Needs ${need} of ${A.n} to agree; ${A.yes} do` : '');
    add('Set it aside', 'Everything stays as it was.', () => { cDecideKeep(R, b, T, 'aside'); after(); }); }
  else if (T && T.kind === 'herd') { const need = Math.ceil(A.n / 2), W = HERD_WAYS[T.x.w];
    add(W.go, W.fx, () => { const r = cDecideHerd(R, b, T, 'yes'); if (r.why) return toast(r.why); after(); }, A.yes < need ? `Needs ${need} of ${A.n} to agree; ${A.yes} do` : '');
    add('Set it aside', 'Everything stays as it was.', () => { cDecideHerd(R, b, T, 'aside'); after(); }); }
  else if (T && T.kind === 'tribe') { const need = Math.ceil(A.n / 2), W = TRI_ASK[T.x.w];
    add(W.go, W.fx, () => { const r = cDecideTri(R, b, T, 'yes'); if (r.why) return toast(r.why); after(); }, A.yes < need ? `Needs ${need} of ${A.n} to agree; ${A.yes} do` : '');
    add('Set it aside', 'Everything stays as it was.', () => { cDecideTri(R, b, T, 'aside'); after(); }); }
  else if (T && T.kind === 'round') { const need = Math.ceil(A.n / 2), w = T.x.kind === 'winter';
    add(w ? 'Spend the winter there' : 'Go back there', w ? 'They gather food and firewood for the cold months. In spring you will see whether it was enough.' : 'They get ready. When it is time they wait for your word to set off.', () => { const r = cDecideRound(R, b, T, 'yes'); if (r.why) return toast(r.why); after(); }, A.yes < need ? `Needs ${need} of ${A.n} to agree; ${A.yes} do` : '');
    add('Not this time', w ? 'You decide day by day, also in the cold.' : 'You can still find the place in the Notebook.', () => { cDecideRound(R, b, T, 'aside'); after(); }); }
  else if (T && (T.kind === 'work' || T.kind === 'haul')) { const need = Math.ceil(A.n / 2), w = T.kind === 'work';
    add(w ? 'Build it together' : 'Do it this way', w ? `${T.who} will carry the plan. The work goes on for years, whenever the band camps nearby.` : 'From now on they move their great stones like this.', () => { const r = cDecideWork(R, b, T, 'yes'); if (r.why) return toast(r.why); after(); }, A.yes < need ? `Needs ${need} of ${A.n} to agree; ${A.yes} do` : '');
    add(w ? 'Think it over again' : 'Set it aside', w ? 'The drawing stays. Change it and bring it again.' : 'They keep to the old way.', () => { cDecideWork(R, b, T, 'aside'); after(); }); }
  else if (T && T.kind === 'idea' && SIGN_WAYS[T.k] && SIGN_WAYS[T.k].perch) {
    add('Draw it together', `${T.who} shows the place. You draw the house, in your own way.`, () => { tk.done = 'draw'; pcFromIdea(b, T.k); });
    add('Not now', 'They keep thinking about it, and may bring it back later.', () => { idAside(R, b, T); renderCircle(); refreshTalk(true); }); }
  else if (T && T.kind === 'idea') { const old = idTech(b, T.k);
    add('Work on it at the bench', old ? 'The sketch lies there. Add what is missing, in your own way.' : `${T.who} scratches it on the bench as far as it goes. You add what is missing, in your own way.`, () => { idToBench(b, T.k); tk.done = 'bench'; });
    add('Not now', T.r.w ? 'They keep thinking about it, and may bring it back later.' : 'The sketch waits at the bench. You can go on with it any time.', () => { if (T.r.w) idAside(R, b, T); else { idOpen(R, b, T.k); tk.done = 'aside'; } renderCircle(); refreshTalk(true); }); }
  else if (T && T.kind === 'worry') {
    add('We will look for a way', `${T.who} feels heard. An open question makes the band think harder at each gathering.`, () => { cDecideWorry(R, b, T, 'look'); after(); });
    add('Bear it for now', 'They stop talking about it. Spirits sink a little.', () => { cDecideWorry(R, b, T, 'bear'); after(); }); }
  else if (T) { const D = talkOf(b, T.k) || { tried: {} };
    ch.insertAdjacentHTML('beforeend', '<p class="note" style="margin:0 0 4px">Suggest what it could be good for (one topic each):</p>'); const vb = document.createElement('div'); vb.className = 'verbs'; vb.style.margin = '0'; ch.appendChild(vb);
    for (const [cap, u] of Object.entries(USES)) { const s2 = D.tried[cap], bt = document.createElement('button'); bt.dataset.sym = SYM_OF[u.verb]; bt.className = (s2 === 'new' || s2 === 'yes' ? 'known ' : '') + (s2 === 'no' ? 'nope' : ''); bt.innerHTML = `<span>${esc(USE_ASK[cap].replace(/^could (we |it )?/, '').replace('?', ''))}</span>`;
      bt.disabled = (b.tries || 0) <= 0 || s2 === 'new' || s2 === 'yes'; bt.onclick = () => { cSuggest(R, b, T.k, cap); tk.shown = tk.beats.length; renderCircle(); refreshTalk(true); }; vb.appendChild(bt); }
    addSyms(vb, 18); add('Put it back', 'Enough talk about this one.', () => { tk.done = 'back'; renderCircle(); }); }
  // the whisper
  const n = cWhispers(R, b), wb = $('cxWhisper'), canW = A && open && A.yes < A.n;
  wb.textContent = S.wh ? 'Pick someone…' : `Whisper (${n} left)`; wb.className = S.wh ? 'on' : ''; wb.disabled = !canW || n <= 0;
  wb.onclick = () => { S.wh = !S.wh; renderCircle(); };
  if (choose && canW && n > 0) { const w = document.createElement('button'); w.className = 'cxch wh'; w.innerHTML = '<span>Whisper to someone who does not agree</span>'; w.onclick = () => { S.wh = true; renderCircle(); cxShowPick(); }; $('cxPickB').appendChild(w); }
  $('cxWhNote').textContent = S.wh ? 'Click someone who doubts or has no side.' : (b.spirits || 0) >= 1 ? `People have felt something in the dark ${b.spirits} time${b.spirits > 1 ? 's' : ''}. Whisper too often and they will believe the spirits sit with them.` : 'Your quiet nudge turns one person. It comes back slowly, and someone might feel it.';
  drawCircleScene($('lHero'), b);
}
const cxShowPick = () => $('cxScene').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); // on a phone the scene may have scrolled away
function cxDoneText(T, v) { if (!T) return 'Decided.'; if (T.kind === 'method') return v === 'yes' ? `Accepted. ${T.t.who}'s way is now the band's.` : v === 'better' ? `They asked ${T.t.who} for a surer way. Change it at the bench and bring it again.` : 'Set aside.';
  if (T.kind === 'shelter') return v === 'yes' ? 'Accepted. It is ready to build, now or later from the Buildings list.' : v === 'better' ? `They asked ${T.d.who} for a better shelter.` : 'Set aside.';
  if (T.kind === 'plan') return v === 'yes' ? `Agreed. The hunters will ${HUNT_WAYS[T.x.w].short.toLowerCase()}.` : 'Set aside.';
  if (T.kind === 'carry') return v === 'yes' ? 'Agreed. They will use it at the next move, if there are poles and cord.' : 'Set aside.';
  if (T.kind === 'keep' || T.kind === 'herd') return v === 'yes' ? 'Agreed. They do it this way from now on.' : 'Set aside.';
  if (T.kind === 'tribe') return v === 'yes' ? 'Agreed. They set off.' : 'Set aside.';
  if (T.kind === 'work') return v === 'yes' ? 'Agreed. The first of them go out to the place in the morning.' : 'Not like this. The drawing stays.'; if (T.kind === 'haul') return v === 'yes' ? 'Agreed. They do it this way from now on.' : 'Set aside.';
  if (T.kind === 'round') return v === 'yes' ? 'Agreed. The place is marked in the Notebook.' : 'Not this time.';
  if (T.kind === 'idea') return v === 'draw' ? 'The place is open now when you draw a building.' : v === 'bench' ? 'The sketch lies on the bench.' : 'Another time, then.';
  if (T.kind === 'worry') return v === 'look' ? 'They promised to look for a way.' : 'They will bear it for now.'; return 'They put it back in the basket.'; }
if (window.__game) Object.assign(window.__game, { openLab, renderCircle, cxState }); // for tests
