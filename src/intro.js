// The intro plays once at load: each scene drifts or zooms (into his eye, back out over the valley), with a line
// of narration. Any time, "Skip" jumps to the choice at dawn. The choice sets which band the player follows.
const INTRO_SCENE_MS = 5200, INTRO_FADE_MS = 900;
const introUi = { k: -1, timer: 0, done: false };
function introShow(k) {
  const el = $('intro'); if (!el) return;
  if (k >= INTRO.length) return introChoice();
  introUi.k = k; const S = INTRO[k], [s0, s1, ox, oy] = S.c;
  const st = $('inStage'), old = st.querySelector('.inScene');
  const d = document.createElement('div'); d.className = 'inScene';
  d.innerHTML = `<svg viewBox="0 0 360 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${S.svg}</svg>`;
  d.style.transformOrigin = `${ox}% ${oy}%`; d.style.transform = `scale(${s0})`; d.style.opacity = 0;
  st.appendChild(d);
  requestAnimationFrame(() => requestAnimationFrame(() => {
    d.style.transition = `opacity ${INTRO_FADE_MS}ms ease, transform ${INTRO_SCENE_MS + INTRO_FADE_MS}ms ${s1 > s0 * 2 ? 'cubic-bezier(.6,0,.9,.6)' : 'ease-out'}`;
    d.style.opacity = 1; d.style.transform = `scale(${s1})`;
  }));
  if (old) { old.style.opacity = 0; setTimeout(() => old.remove(), INTRO_FADE_MS + 50); }
  const sub = $('inSub'); sub.classList.remove('on'); setTimeout(() => { sub.textContent = S.s; sub.classList.add('on'); }, k ? 400 : 900);
  $('inBar').style.width = `${(k + 1) / INTRO.length * 100}%`;
  clearTimeout(introUi.timer); introUi.timer = setTimeout(() => introShow(k + 1), INTRO_SCENE_MS);
}
function introChoice() {
  clearTimeout(introUi.timer); introUi.k = INTRO.length;
  const st = $('inStage'); st.querySelectorAll('.inScene').forEach((n, i, a) => { if (i < a.length - 1) n.remove(); });
  if (!st.querySelector('.inScene')) { introShow(INTRO.length - 1); clearTimeout(introUi.timer); }
  $('inSub').classList.remove('on'); $('inSkip').hidden = true; $('inBar').style.width = '100%';
  $('inChoice').hidden = false; $('inChoice').querySelector('button').focus();
}
function introPick(path) {
  ui.path = path; introUi.done = true; clearTimeout(introUi.timer);
  const el = $('intro'); el.classList.add('out'); setTimeout(() => { el.hidden = true; }, 700);
  const lead = document.querySelector('#planet .lead'), h = document.querySelector('#planet h2');
  if (path === 'clan') { h.textContent = 'Where is the old clan\'s valley?'; lead.textContent = 'You stay with the clan, in the valley everyone knows. The springs are already lower than the elders remember. Pick the valley where the story starts. The visionary and those who follow him will walk off to find their own place.'; }
  else { h.textContent = 'Where did the old clan live?'; lead.textContent = 'You follow the visionary. Pick the region where the old clan lived. Your small group sets out from the edge of their valley, carrying only what fits in their arms, to find the place from the vision.'; }
}
function introInit() {
  const el = $('intro'); if (!el) return;
  $('inSkip').onclick = introChoice;
  $('inClan').onclick = () => introPick('clan'); $('inVis').onclick = () => introPick('visionary');
  el.addEventListener('keydown', e => { if ((e.key === 'Escape' || e.key === ' ') && introUi.k < INTRO.length) { e.preventDefault(); introChoice(); } });
  el.hidden = false; $('inSkip').focus(); introShow(0);
}
introInit();
