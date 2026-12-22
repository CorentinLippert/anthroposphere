// ------------------------------------------------------------- the council around the fire (UI)
// The scene: your own people sitting in a circle at night, each with their side on the topic. Below: what lies by the
// fire to be talked over, what is being said, and what the band decides. council.js holds the rules.
const CX_DISC_COL = { craft: '#5fb2e3', weapons: '#d07a5a', build: '#c9a46a', hunt: '#e8664f', gather: '#86bb5c', fish: '#6ac0c0', wood: '#a07a48', music: '#e6a0d0', story: '#f2d06a', thought: '#b9a8f0', nature: '#c9a0e0', spirit: '#efe6c8', heal: '#9fd36b' };
function cxState() { return ui.cx = ui.cx || { T: null, wh: false, seen: 0 }; }
// where each adult sits, as fractions of the scene (the same numbers place the canvas figures and the name buttons)
function cxSeats(b) { const ad = cAdults(b).slice(0, 16), n = ad.length, out = [];
  ad.forEach((p, k) => { const gap = .5, a = Math.PI * 1.5 + gap + (n > 1 ? k / (n - 1) : .5) * (Math.PI * 2 - 2 * gap), c = Math.cos(a), s = Math.sin(a); // nobody sits right behind the flames
    out.push({ p, x: .5 + c * (.37 - .105 * s), y: .62 + s * .21, front: s > .35, sc: .82 + .42 * (s + 1) / 2 }); });
  return out; }
function cxBase(H) { return Math.max(13, Math.min(26, H / 19)); }
function cxTopicObj(R, b) { const S = cxState(), tk = cTalk(b); if (!tk) return null; if (S.T && S.T.id === tk.id) return S.T;
  const T = cTopics(R, b).find(t => t.id === tk.id) || (tk.k ? { id: tk.id, kind: 'thing', k: tk.k, title: itemName(tk.k) } : null);
  if (!T && tk.id[0] === 's' && typeof shDesigns === 'function') { const d = shDesigns(b).find(x => 's' + x.id === tk.id); if (d) return S.T = { id: tk.id, kind: 'shelter', d, who: d.who, title: d.name || 'A shelter to sleep in' }; }
  if (!T && tk.id[0] === 'm') { const t = (b.techs || []).find(x => 'm' + x.id === tk.id); if (t) return S.T = { id: tk.id, kind: 'method', t, who: t.who, title: tqTitle(b, t) }; }
  return S.T = T; }
// Poly Haven CC0 assets, embedded by build.py for offline games.
const cxTerrain = ['cx-asset:ground','cx-asset:rock0','cx-asset:rock1'].map(src => {
  const img = new Image();
  img.src = src;
  return img;
});
function cxLandscape(g,W,H) {
  const [ground,a,b] = cxTerrain;
  g.save();
  if (ground.naturalWidth) {
    g.save();
    g.translate(0,H*.44);
    g.scale(H/400,H/810);
    g.globalCompositeOperation='soft-light';
    g.globalAlpha=.42;
    g.fillStyle=g.createPattern(ground,'repeat');
    g.fillRect(0,0,W*400/H,460);
    g.restore();
  }
  for(const [rock,x,y,size] of [[a,.05,.57,.29],[b,.14,.53,.105],[b,.96,.58,.32],[a,.86,.54,.11],[b,.02,1.04,.43],[a,.98,1.06,.38]]) {
    if(!rock.naturalWidth) continue;
    const w=Math.min(W*.29,H*size), h=w*rock.naturalHeight/rock.naturalWidth;
    g.fillStyle='#06132099';
    g.beginPath(); g.ellipse(W*x,H*y-h*.08,w*.59,h*.17,0,0,7); g.fill();
    g.globalAlpha=.73;
    g.drawImage(rock,W*x-w/2,H*y-h,w,h);
    g.globalAlpha=1;
  }
  g.restore();
}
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
  cxLandscape(g,W,H);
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

// ---- drawing the circle
function drawCircleScene(cv, b) {
  const r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1), W = r.width, H = r.height; if (!W || !H) return;
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); } const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const t = performance.now() / 1000, lit = b.fire.lit, still = matchMedia('(prefers-reduced-motion: reduce)').matches, fx = W / 2, fy = H * .62;
  cxNight(g,W,H,b,lit,still ? 0 : t);
  if (lit) { const fl = still ? 1 : 1 + .05 * Math.sin(t * 7) + .03 * Math.sin(t * 13), gl = g.createRadialGradient(fx, fy, 6, fx, fy, Math.max(W, H) * .5 * fl); gl.addColorStop(0, 'rgba(255,160,60,.55)'); gl.addColorStop(.4, 'rgba(120,70,25,.35)'); gl.addColorStop(1, 'rgba(18,27,23,0)'); g.fillStyle = gl; g.fillRect(0, 0, W, H); }
  g.fillStyle = '#2a1d12'; g.beginPath(); g.ellipse(fx, fy + 4, 46, 12, 0, 0, 7); g.fill(); g.fillStyle = '#7d7a72'; for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283;
    const x=fx+Math.cos(a)*44, y=fy+4+Math.sin(a)*11, rock=cxTerrain[1+k%2];
    if(rock.naturalWidth) {
      g.drawImage(rock,x-12,y-9,24,15);
      if(lit) {
        g.fillStyle='#ffae5333';
        g.beginPath(); g.ellipse(x,y-2,10,5,0,0,7); g.fill();
      }
    } else {
      g.fillStyle='#7d7a72'; g.beginPath(); g.ellipse(x,y,9,5.5,0,0,7); g.fill();
    }
  }
  g.strokeStyle = '#5a3a20'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(fx - 26, fy + 4); g.lineTo(fx + 24, fy - 6); g.moveTo(fx - 24, fy - 6); g.lineTo(fx + 26, fy + 4); g.stroke();
  if (lit) flame(g, fx, fy - 2, Math.max(48, H * .2), still ? 0 : t); else { g.fillStyle = 'rgba(200,80,30,.35)'; g.beginPath(); g.ellipse(fx, fy, 14, 4, 0, 0, 7); g.fill(); }
  const tk = cTalk(b), S = cxState(), spk = tk && tk.shown ? tk.beats[tk.shown - 1] : null, base = cxBase(H);
  const seats = cxSeats(b).sort((x, y) => x.y - y.y);
  for (const st of seats) { const p = st.p, x = st.x * W, y = st.y * H, s = base * st.sc, d = x < fx ? 1 : -1, L = personLook(b, p, b.people.indexOf(p)), talking = spk && spk.pid === p.id && !still;
    const active = spk && spk.pid === p.id && !tk.done;
    const bob = still ? 0 : talking ? Math.sin(t * 9) * 1.5 : Math.sin(t*2+x)*.8;
    if(active || cv.id === 'lHero' && S.hover === p.id){
      const halo=g.createRadialGradient(x,y-s*1.6,0,x,y-s*1.6,s*2.6);
      halo.addColorStop(0,active?'#ffbf57be':'#9edfffaa');halo.addColorStop(1,'transparent');
      g.fillStyle=halo;g.fillRect(x-s*3,y-s*4.6,s*6,s*6);
    }
    g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(x, y + 2, s * 1.4, s * .32, 0, 0, 7); g.fill();
    const wear = { cloak: '#c49a6a', mat: '#b8a26a', raw: '#6e4a30', grass: '#c9b27a', loin: '#6a4a30' }[L.wear] || '#6a4a30';
    g.lineCap = 'round'; g.strokeStyle = L.skin; g.lineWidth = s * .5; g.beginPath(); g.moveTo(x, y - s * .4); g.lineTo(x + s * 1.1 * d, y - s * .3); g.lineTo(x + s * 1.2 * d, y); g.stroke();
    const cloth=g.createLinearGradient(x-d*s*.75,y,x+d*s*.75,y);
    cloth.addColorStop(0,'#302232');cloth.addColorStop(.64,wear);cloth.addColorStop(1,lit?'#ffc276':'#aec4c2');
    g.fillStyle = cloth; g.beginPath(); g.moveTo(x - s * .75, y - s * .2); g.quadraticCurveTo(x - s * .8, y - s * 2, x, y - s * 2.15 + bob); g.quadraticCurveTo(x + s * .8, y - s * 2, x + s * .75, y - s * .2); g.fill();
    g.strokeStyle = ['#da8959','#81b6b0','#d3ac61','#b27d86'][b.people.indexOf(p)%4];
    g.lineWidth=s*.13;g.beginPath();g.moveTo(x-d*s*.43,y-s*1.83+bob);g.lineTo(x+d*s*.54,y-s*1.37+bob);g.stroke();
    if (!st.front || active) { g.strokeStyle = L.skin; g.lineWidth = s * .3; g.beginPath(); g.moveTo(x + s * .2 * d, y - s * 1.7 + bob); g.lineTo(x + s * (talking ? 1.15 : .7) * d, y - s * (talking ? 2.3 + Math.sin(t * 5) * .2 : 1.0)); g.stroke(); }
    const hx = x + s * .12 * d, hy = y - s * 2.65 + bob;
    const en = p.enl ? Object.keys(p.enl) : []; if (en.length) { g.setLineDash([4, 3]); g.strokeStyle = CX_DISC_COL[en[0]] || '#efe6c8'; g.lineWidth = 2; g.beginPath(); g.arc(hx, hy, s * .95, 0, 7); g.stroke(); g.setLineDash([]); }
    g.fillStyle = L.skin; g.beginPath(); g.arc(hx, hy, s * .58, 0, 7); g.fill();
    g.fillStyle = p.age >= 55 ? '#bdb5a8' : L.hair;
    if (st.front) { g.beginPath(); g.arc(hx, hy - s * .05, s * .62, 0, 7); g.fill(); }
    else { g.beginPath(); g.arc(hx, hy - s * .1, s * .62, Math.PI * 1.05, Math.PI * 1.95); g.fill(); g.beginPath(); g.arc(hx - s * .32 * d, hy + s * .05, s * .4, 0, 7); g.fill();
      g.fillStyle = '#1b130c'; g.beginPath(); g.arc(hx + s * .25 * d, hy + s * .02, s * .08, 0, 7); g.fill(); if (talking && Math.sin(t * 14) > 0) { g.fillStyle = '#3a1a10'; g.beginPath(); g.ellipse(hx + s * .3 * d, hy + s * .3, s * .12, s * .08, 0, 0, 7); g.fill(); } }
    if(b.people.indexOf(p)%3===1){g.fillStyle=p.age>=55?'#bdb5a8':L.hair;g.beginPath();g.arc(hx-d*s*.47,hy-s*.39,s*.33,0,7);g.fill();}
    if (L.ochre && !st.front) { g.fillStyle = '#b3402a'; g.fillRect(hx + s * .1 * d - 2, hy + s * .1, s * .35, 1.6); }
  }
}
// ---- icons for the topics
function cxTopicIcon(T, s) { if (T.kind === 'find' || T.kind === 'thing') return iconCanvas(T.k, s, T.kind === 'find');
  const cv = document.createElement('canvas'), dpr = Math.min(2, devicePixelRatio || 1); cv.width = cv.height = s * dpr; cv.style.width = cv.style.height = s + 'px'; const g = cv.getContext('2d'); g.scale(dpr, dpr); const u = s / 40;
  if (T.kind === 'shelter' && typeof shThumb === 'function') { shThumb(cv, T.d, s); return cv; }
  if (T.kind === 'method') { g.fillStyle = '#5a4632'; g.beginPath(); g.ellipse(20 * u, 22 * u, 17 * u, 13 * u, 0, 0, 7); g.fill(); g.strokeStyle = '#e8dcc0'; g.lineWidth = 1.6 * u; g.lineCap = 'round';
    g.beginPath(); g.moveTo(9 * u, 26 * u); g.lineTo(15 * u, 18 * u); g.lineTo(19 * u, 24 * u); g.moveTo(22 * u, 16 * u); g.lineTo(31 * u, 20 * u); g.moveTo(24 * u, 26 * u); g.lineTo(29 * u, 29 * u); g.stroke(); g.fillStyle = '#f2a43a'; g.beginPath(); g.arc(20 * u, 14 * u, 2 * u, 0, 7); g.fill(); }
  else { g.fillStyle = '#efe6d0'; g.beginPath(); g.ellipse(20 * u, 17 * u, 16 * u, 12 * u, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(12 * u, 25 * u); g.lineTo(9 * u, 35 * u); g.lineTo(19 * u, 28 * u); g.fill(); g.fillStyle = '#8a5a1c'; g.font = `bold ${17 * u}px Rubik, sans-serif`; g.textAlign = 'center'; g.fillText('?', 20 * u, 23 * u); }
  return cv; }
// ---- the whole screen
function renderCircle() {
  if (!R || !$('lab').classList.contains('on')) return; const b = R.band, S = cxState(), tk = cTalk(b), T = cxTopicObj(R, b), topics = cTopics(R, b);
  const all = tk ? tk.shown >= tk.beats.length : false, open = tk && !tk.done, judged = T && (T.kind === 'method' || T.kind === 'worry' || T.kind === 'shelter' || T.kind === 'plan');
  $('lTries').innerHTML = (b.tries || 0) > 0 ? `<b>${b.tries}</b> of ${b.triesMax || b.tries} topics left tonight${b.fire.lit ? '' : ' (a fire keeps them talking longer)'}` : `The council is over for tonight. Next council ${meetWhen(R, b)}.`;
  $('cxSub').textContent = b.fire.lit ? 'Night falls. The band sits around the fire and talks over what the day brought.' : 'Night falls. The band sits close together by the cold hearth and talks over what the day brought.';
  $('cxMoons').innerHTML = Array.from({ length: Math.min(8, b.triesMax || 0) }, (_, i) => `<i class="${i < (b.tries || 0) ? 'on' : ''}"></i>`).join('');
  // who sits where, and which side they take
  const st = T && judged ? cStances(R, b, T) : {}, spoke = new Map(); if (tk) tk.beats.slice(0, tk.shown).forEach(x => x.pid != null && spoke.set(x.pid, x.s));
  S.hover=null; const seatsEl = $('cxSeats'); seatsEl.innerHTML = '';
  for (const s of cxSeats(b)) { const p = s.p, en = p.enl ? Object.keys(p.enl) : [];
    let side = judged && (tk.done || all) ? st[p.id] : spoke.get(p.id) || ''; if (side === 'calm' && spoke.get(p.id) === 'yes') side = 'yes';
    const can = S.wh && judged && open && all && side !== 'yes', bt = document.createElement('button');
    bt.className = 'cxseat ' + (side || '') + (can ? ' can' : '') + (S.wh && !can ? ' dim' : ''); bt.style.left = s.x*100+'%'; bt.style.top = s.y*100+'%';
    const current=open && tk.shown && tk.beats[tk.shown-1].pid===p.id;
    bt.classList.toggle('speaking',!!current);
    bt.onpointerenter=bt.onfocus=()=>S.hover=p.id;
    bt.onpointerleave=bt.onblur=()=>{if(S.hover===p.id) S.hover=null;};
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
  const mid = $('cxMid'); mid.innerHTML = ''; mid.style.top = 'calc(62% + 22px)'; if (T && open) { mid.appendChild(T.kind === 'find' ? iconCanvas(T.k, 44) : cxTopicIcon(T, 44)); const tt = T.kind === 'find' ? itemName(T.k) : T.title; mid.insertAdjacentHTML('beforeend', `<span>${esc(tt.length > 40 ? tt.slice(0, 38) + '…' : tt[0].toUpperCase() + tt.slice(1))}</span>`); }
  const bub = $('cxBubble'), beat = tk && tk.shown ? tk.beats[tk.shown - 1] : null, seat = beat && cxSeats(b).find(s => s.p.id === beat.pid);
  if (beat && open) { bub.className = 'cxbub on' + (beat.whisper ? ' cxw' : ''); bub.innerHTML = `<b>${esc(beat.who)}${beat.whisper ? ' (after your whisper)' : ''}</b>${esc(beat.text)}`;
    if(!all){
      const next=document.createElement('button');next.textContent='▶';next.setAttribute('aria-label',$('cxNext').textContent);
      next.onclick=()=>{$('cxNext').click();$('cxBubble').querySelector('button')?.focus();};bub.append(next);
    } } else bub.className = 'cxbub';
  $('cxHelp').textContent = tk && !tk.done ? '' : (b.tries || 0) > 0 ? (topics.length ? 'Pick something laid by the fire below to raise it. Each person speaks in turn, and the labels show who agrees.' : 'Nothing new lies by the fire tonight. Pick something from the basket to wonder what else it could be good for.') : `The fire burns low. They have talked well and will sleep on it. The next council is ${meetWhen(R, b)}.`;
  // laid by the fire
  const tl = $('cxTopics'); tl.innerHTML = topics.length ? '' : '<p class="note" style="margin:0">Nothing yet. Methods worked out at the bench, things foragers bring back, and hardships people keep talking about come here.</p>';
  for (const x of topics) { const bt = document.createElement('button'); bt.className = 'cxtopic' + (tk && tk.id === x.id ? ' on' : ''); bt.appendChild(cxTopicIcon(x, 36)); bt.insertAdjacentHTML('beforeend', `<small>${esc(x.sub)}</small><span>${esc(x.title[0].toUpperCase() + x.title.slice(1))}</span>`);
    bt.disabled = x.kind !== 'find' && (b.tries || 0) <= 0 && !(tk && tk.id === x.id); bt.title = bt.disabled ? 'No topics left tonight' : 'Raise it: costs one topic';
    bt.onclick = () => { const r = cRaise(R, b, x); if (!r.ok) return toast(r.text); S.T = x; S.wh = false; renderCircle(); refreshTalk(true); }; tl.appendChild(bt); }
  const bk = $('cxBasket'); bk.innerHTML = '';
  for (const it of labInventory(b).filter(i => !i.sample && !i.untested && i.group !== 'Food')) { const bt = document.createElement('button'); bt.className = tk && tk.k === it.k ? 'on' : ''; bt.title = itemName(it.k); bt.setAttribute('aria-label', itemName(it.k)); bt.appendChild(iconCanvas(it.k, 36));
    bt.onclick = () => { const r = cRaiseThing(R, b, it.k); if (!r.ok) return toast(r.text); S.T = { id: 't' + it.k, kind: 'thing', k: it.k, title: itemName(it.k) }; S.wh = false; renderCircle(); }; bk.appendChild(bt); }
  if (!bk.children.length) bk.innerHTML = '<p class="note" style="margin:0">Empty.</p>';
  // what is being said
  const lg = $('cxLog'); lg.innerHTML = tk ? tk.beats.slice(0, tk.shown).map((x, i) => `<p class="${x.s === 'doubt' ? 'doubt' : ''} ${x.whisper ? 'cxw' : ''} ${i >= S.seen ? 'new' : ''}"><b>${esc(x.who)}:</b> ${esc(x.text)}</p>`).join('') : '<p class="note">Nothing is being talked over yet.</p>'; S.seen = tk ? tk.shown : 0; lg.scrollTop = lg.scrollHeight;
  $('cxNext').hidden = !(tk && open && !all); $('cxNext').onclick = () => { tk.shown++; renderCircle(); };
  const A = T && (T.kind === 'method' || T.kind === 'shelter' || T.kind === 'plan') && all ? cAgree(R, b, T) : null; $('cxAgreeT').textContent = A ? `${A.yes} of ${A.n} agree` : ''; $('cxAgree').style.width = A ? (A.yes / Math.max(1, A.n) * 100) + '%' : '0'; $('cxAgree').parentElement.style.visibility = A ? '' : 'hidden';
  // the band decides
  const ch = $('cxChoices'); ch.innerHTML = ''; const add = (label, what, f, dis) => { const bt = document.createElement('button'); bt.className = 'cxch'; bt.innerHTML = `${esc(label)}<small>${esc(what)}</small>`; if (dis) { bt.disabled = true; bt.title = dis; } bt.onclick = f; ch.appendChild(bt); return bt; };
  const after = () => { S.wh = false; renderCircle(); refreshTalk(true); };
  if (!tk) ch.innerHTML = '<p class="note" style="margin:0">When the talk is over, the choices appear here. The more people agree, the faster a new way spreads through the band.</p>';
  else if (tk.done) ch.innerHTML = `<p class="note" style="margin:0">${esc(cxDoneText(T, tk.done))}</p>`;
  else if (!all) ch.innerHTML = '<p class="note" style="margin:0">Let everyone speak first. Then the band chooses together.</p>';
  else if (T && T.kind === 'method') { const need = Math.ceil(A.n / 2);
    add('Accept it', `${T.t.who}'s way becomes the band's: the makers do it, and those who know it show the others.`, () => { const r = cDecideMethod(R, b, T, 'yes'); if (r.why) return toast(r.why); after(); }, A.yes < need ? `Needs ${need} of ${A.n} to agree; ${A.yes} do` : '');
    add('Ask for a surer way', 'Back to the bench. The drawing stays; bring it again once it works better.', () => { cDecideMethod(R, b, T, 'better'); after(); });
    add('Set it aside', 'Nobody uses it. A drawing in the dirt fades if nobody remembers it.', () => { cDecideMethod(R, b, T, 'aside'); after(); }); }
  else if (T && T.kind === 'shelter') { const need = Math.ceil(A.n / 2);
    add('Accept it', `${T.d.who}'s shelter can be built near the fire, piece by piece.`, () => { const r = cDecideShelter(R, b, T, 'yes'); if (r.why) return toast(r.why); after(); }, A.yes < need ? `Needs ${need} of ${A.n} to agree; ${A.yes} do` : '');
    add('Ask for a better one', 'Back to the workbench. Change it and bring it again.', () => { cDecideShelter(R, b, T, 'better'); after(); });
    add('Set it aside', 'Nobody builds it.', () => { cDecideShelter(R, b, T, 'aside'); after(); }); }
  else if (T && T.kind === 'plan') { const need = Math.ceil(A.n / 2);
    add('Hunt this way', HUNT_WAYS[T.x.w].fx, () => { const r = cDecidePlan(R, b, T, 'yes'); if (r.why) return toast(r.why); after(); }, A.yes < need ? `Needs ${need} of ${A.n} to agree; ${A.yes} do` : '');
    add('Set it aside', 'The hunters keep to the old ways.', () => { cDecidePlan(R, b, T, 'aside'); after(); }); }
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
  $('cxWhNote').textContent = S.wh ? 'Click someone who doubts or has no side.' : (b.spirits || 0) >= 1 ? `People have felt something in the dark ${b.spirits} time${b.spirits > 1 ? 's' : ''}. Whisper too often and they will believe the spirits sit with them.` : 'Your quiet nudge turns one person. It comes back slowly, and someone might feel it.';
  drawCircleScene($('lHero'), b);
}
function cxDoneText(T, v) { if (!T) return 'Decided.'; if (T.kind === 'method') return v === 'yes' ? `Accepted. ${T.t.who}'s way is now the band's.` : v === 'better' ? `They asked ${T.t.who} for a surer way. Change it at the bench and bring it again.` : 'Set aside.';
  if (T.kind === 'shelter') return v === 'yes' ? `Accepted. Press “Choose where to build the shelter” on the map to pick the spot.` : v === 'better' ? `They asked ${T.d.who} for a better shelter.` : 'Set aside.';
  if (T.kind === 'plan') return v === 'yes' ? `Agreed. The hunters will ${HUNT_WAYS[T.x.w].short.toLowerCase()}.` : 'Set aside.';
  if (T.kind === 'worry') return v === 'look' ? 'They promised to look for a way.' : 'They will bear it for now.'; return 'They put it back in the basket.'; }
if (window.__game) Object.assign(window.__game, { openLab, renderCircle, cxState }); // for tests
