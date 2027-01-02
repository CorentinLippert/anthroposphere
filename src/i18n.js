// Languages. The game is written in English; this layer translates what the player sees, at the moment it is shown:
// text in the page (menus, windows, toasts) and text painted on the canvas. The rest of the code never needs to know.
// Dictionaries live in data/i18n/<lang>.json: "English text": "translation". A key may hold {} for a value filled in
// at run time (a name, a number, another phrase); the translation places them with {} in the same order, or {0} {1}...
// to reorder. Anything without a translation simply stays in English, so new text never breaks a language.
const LANGS = { en: 'English', fr: 'Français', nl: 'Nederlands' };
let LANG = (() => {
  try { const s = localStorage.getItem('anthro.lang'); if (s && LANGS[s]) return s; } catch (e) { }
  const n = ((navigator.languages && navigator.languages[0]) || navigator.language || 'en').slice(0, 2).toLowerCase();
  return LANGS[n] ? n : 'en';
})();
const L10N = (() => {
  const packs = {}; // lang -> { exact: Map, tpl: [{re, lit, out}] , cache: Map }
  function pack(l) {
    if (packs[l]) return packs[l];
    const D = (typeof I18N !== 'undefined' && I18N[l]) || {}, exact = new Map(), tpl = [];
    for (const [k, v] of Object.entries(D)) {
      if (!v) continue;
      if (!k.includes('{}')) { exact.set(k, v); continue; }
      const parts = k.split('{}'), lit = parts.reduce((a, b) => b.length > a.length ? b : a, '').trim().split(/\s+/).reduce((a, b) => b.length > a.length ? b : a, '');
      if (/^[A-Za-z]{1,3}\{\}$/.test(k)) { tpl.push({ re: new RegExp('^' + k.slice(0, -2) + '(\\d+)$'), lit: k.slice(0, -2), len: k.length - 2, n: 1, out: v }); continue; } // "Y{}" = year number
      if (lit.replace(/[^A-Za-zÀ-ÿ]/g, '').length < 2) continue; // too vague to match safely
      const esc = p => p.trim() ? p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/^\s+|\s+$/g, '\\s*').replace(/\s+(?=\S)/g, '\\s+') : '\\s*'; // spaces beside a hole may vanish when it is empty
      tpl.push({ re: new RegExp('^' + parts.map(esc).join('([\\s\\S]*?)') + '$'), lit, len: parts.join('').length, n: parts.length - 1, out: v });
    }
    tpl.sort((a, b) => b.lit.length - a.lit.length || a.n - b.n);
    return (packs[l] = { exact, tpl, cache: new Map(), memo: new Map() });
  }
  const letters = /[A-Za-z]/;
  const SEPS = [/(?<=[.!?…])\s+(?=[A-Z0-9"“(‘'])/, / · /, /: /, / — /, / × (?=\p{L})/u, /\s+(?=\()/, /, /]; // the last only when every piece is known
  function flipCase(s, up) { return (up ? s[0].toUpperCase() : s[0].toLowerCase()) + s.slice(1); }
  // best(s): the translation that covers the most of s with dictionary text, as {t, c} (c = characters covered).
  // Tries the whole phrase, then every template that fits (its holes translated in turn), then cutting it at
  // sentence ends and separators. Holes that hold names or numbers are simply carried over.
  function best(P, s, depth) {
    const m = P.memo.get(s); if (m) return m;
    const a = s.match(/^\s*/)[0], z = s.slice(a.length).match(/\s*$/)[0], t = s.slice(a.length, s.length - z.length);
    let r = { t: s, c: 0 };
    if (!t || !letters.test(t)) r = { t: s, c: s.length };
    else {
      let v = P.exact.get(t);
      if (v === undefined && t[0].toLowerCase() !== t[0].toUpperCase()) { const up = t[0] === t[0].toUpperCase(), w = P.exact.get(flipCase(t, !up)); if (w !== undefined) v = flipCase(w, up); }
      if (v === undefined) { const q = t.match(/^(.*[^.!?:;])([.!?:;]+)$/); if (q) { const w = best(P, q[1], depth + 1); if (w.c >= q[1].length) v = w.t + q[2]; } } // the same phrase with a stop after it
      if (v === undefined) { const q = t.match(/^\(([^()]+)\)$/); if (q) { const w = best(P, q[1], depth + 1); if (w.c >= q[1].length) v = '(' + w.t + ')'; } } // the same phrase between brackets
      if (v !== undefined) r = { t: a + v + z, c: s.length };
      else if (depth < 9) {
        let tried = 0;
        for (const T of P.tpl) {
          if (T.lit && !t.includes(T.lit)) continue;
          const mm = T.re.exec(t); if (!mm) continue;
          const holes = mm.slice(1).map(h => best(P, h, depth + 1));
          const c = T.len + holes.reduce((x, h) => x + h.c, 0);
          if (c > r.c) { let i = 0; r = { t: a + T.out.replace(/\{(\d*)\}/g, (q, d) => { const h = holes[d === '' ? i++ : +d]; return h ? h.t : ''; }) + z, c: c + a.length + z.length }; }
          if (++tried >= 4 || r.c >= s.length) break;
        }
        if (r.c < s.length) for (const sep of SEPS) {
          const bits = t.split(sep); if (bits.length < 2) continue;
          const joins = t.match(new RegExp(sep.source, 'gu')) || [];
          const outs = bits.map(x => best(P, x, depth + 1)), c = outs.reduce((x, o) => x + o.c, 0) + joins.join('').length + a.length + z.length;
          const J = j => LANG === 'fr' && j === ': ' ? ' : ' : j; // French puts a space before a colon
          if (c > r.c && (sep.source !== ', ' || c >= s.length)) r = { t: a + outs.map((o, i) => o.t + J(joins[i] || '')).join('') + z, c };
          if (bits.length > 2 && r.c < s.length) { // also try a cut at the first one only ("Y1: A sentence: with a colon")
            const k = bits[0].length + joins[0].length, h = best(P, bits[0], depth + 1), rest = best(P, t.slice(k), depth + 1), c2 = h.c + joins[0].length + rest.c + a.length + z.length;
            if (c2 > r.c && (sep.source !== ', ' || c2 >= s.length)) r = { t: a + h.t + J(joins[0]) + rest.t + z, c: c2 };
          }
        }
      }
    }
    if (P.memo.size > 40000) P.memo.clear();
    P.memo.set(s, r); return r;
  }
  function core(s) { const P = pack(LANG), r = best(P, s, 0); return r.c ? LANG === 'fr' ? frJoin(r.t) : r.t : s; }
  const FOLK = '(?=Mains Rouges|Enfants d|Visages de|Porteurs de|Anciens|Chercheurs)', frDe = new RegExp('\\b([Dd])e les ' + FOLK, 'g'), frA = new RegExp('(^|[^\\p{L}])à les ' + FOLK, 'gu');
  const frJoin = t => t.replace(frDe, '$1es ').replace(frA, '$1aux '); // French joins "de" and "à" with the name of a people
  function tr(s) {
    if (LANG === 'en' || typeof s !== 'string' || s.length < 2) return s;
    const P = pack(LANG); let v = P.cache.get(s); if (v !== undefined) return v;
    v = core(s); if (P.cache.size > 20000) P.cache.clear(); P.cache.set(s, v); return v;
  }
  // --- the page: every text node and a few attributes, translated as soon as the game writes them
  const orig = new WeakMap(), done = new WeakMap(), ATTR = ['title', 'placeholder', 'aria-label', 'alt'];
  const skip = el => { for (let e = el; e && e !== document.body; e = e.parentElement) { if (e.nodeName === 'SCRIPT' || e.nodeName === 'STYLE' || e.nodeName === 'TEXTAREA' || e.isContentEditable || e.getAttribute('translate') === 'no') return true; } return false; };
  function text(n) {
    const v = n.nodeValue; if (done.get(n) === v) return;
    if (!letters.test(v) || skip(n.parentElement)) return;
    orig.set(n, v); const t = tr(v); done.set(n, t); if (t !== v) n.nodeValue = t;
  }
  function attrs(el) {
    if (!el.getAttribute) return;
    for (const a of ATTR) {
      const v = el.getAttribute(a); if (!v) continue;
      let o = orig.get(el); if (!o) orig.set(el, o = {});
      if (o['@' + a] === v) continue; // ours
      o[a] = v; const t = tr(v); o['@' + a] = t; if (t !== v) el.setAttribute(a, t);
    }
    if (el.nodeName === 'INPUT' && (el.type === 'button' || el.type === 'submit') && el.value) { let o = orig.get(el); if (!o) orig.set(el, o = {}); if (o['@value'] !== el.value) { o.value = el.value; el.value = o['@value'] = tr(el.value); } }
  }
  function walkAll(root) {
    if (root.nodeType === 3) { text(root); return; }
    if (root.nodeType !== 1 || skip(root)) return;
    attrs(root);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    for (let n = w.nextNode(); n; n = w.nextNode()) n.nodeType === 3 ? text(n) : attrs(n);
  }
  let obs = null;
  function start() {
    if (obs || !document.body) return;
    obs = new MutationObserver(list => {
      if (LANG === 'en') return;
      for (const m of list) {
        if (m.type === 'characterData') text(m.target);
        else if (m.type === 'attributes') attrs(m.target);
        else for (const n of m.addedNodes) walkAll(n);
      }
    });
    obs.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR.concat('value') });
    if (LANG !== 'en') walkAll(document.body);
    titleFix();
  }
  let title0 = null;
  function titleFix() { if (title0 === null) title0 = document.title; document.title = tr(title0); document.documentElement.lang = LANG; }
  // --- the canvas: labels painted on the map and in the designers
  const C = CanvasRenderingContext2D.prototype;
  for (const f of ['fillText', 'strokeText', 'measureText']) { const o = C[f]; C[f] = function (t, ...r) { return o.call(this, typeof t === 'string' ? tr(t) : t, ...r); }; }
  // --- switching while playing: put every text back to its English and translate again
  function set(l) {
    if (!LANGS[l] || l === LANG) return;
    LANG = l; try { localStorage.setItem('anthro.lang', l); } catch (e) { }
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      const o = orig.get(n); if (!o) { if (n.nodeType === 3) text(n); else attrs(n); continue; }
      if (n.nodeType === 3) { if (done.get(n) === n.nodeValue) { const t = tr(o); done.set(n, t); n.nodeValue = t; } else text(n); continue; }
      for (const a of ATTR) if (o[a] !== undefined && o['@' + a] === n.getAttribute(a)) { const t = tr(o[a]); o['@' + a] = t; n.setAttribute(a, t); }
      if (o.value !== undefined && o['@value'] === n.value) n.value = o['@value'] = tr(o.value);
    }
    titleFix();
    for (const s of document.querySelectorAll('select.langSel')) s.value = l;
    if (typeof window.onLangChange === 'function') window.onLangChange(l);
  }
  // a small language picker, wherever the page puts <select class="langSel">
  function pickers() {
    for (const s of document.querySelectorAll('select.langSel')) {
      if (s._lang) continue; s._lang = 1; s.setAttribute('translate', 'no');
      s.innerHTML = Object.entries(LANGS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
      s.value = LANG; s.onchange = () => set(s.value);
    }
  }
  return { tr, set, start, pickers, get lang() { return LANG; } };
})();
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { L10N.pickers(); L10N.start(); }); else { L10N.pickers(); L10N.start(); }
