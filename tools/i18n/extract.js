// Lists the player-visible text in the sources that has no translation yet, so it can be added to data/i18n/<lang>.json.
// Usage (from the repo root): npm i --no-save acorn acorn-walk && node tools/i18n/extract.js . [fr|nl]
// Keys use {} for a value filled in at run time (a name, a number, another phrase). Text without a translation
// simply shows in English, so new features never break a language; run this now and then to catch up.
const fs = require('fs'), path = require('path'), acorn = require('acorn'), walk = require('acorn-walk');
const repo = process.argv[2] || '.', lang = process.argv[3] || 'fr', out = new Map(); // key -> set of files
const H = '\u0001';
function add(k, f) { if (!out.has(k)) out.set(k, new Set()); out.get(k).add(f); }
function looksCode(s) {
  if (!/[A-Za-z]{2}/.test(s.replace(/\{\}/g, ''))) return true;
  if (/^[\[@#]|:not\(|^[a-z]{1,2}$|^[A-Z][a-z]$|^(kN[+-]|kg|mm|md|gw|mk|cxbub|cxch|cxseat|cxtopic|cxw|ctx|ctxh|beforeend|bandpass|dragend|dragging|dragleave|dragover|dragstart|drop|dblclick|cancelpick)$/.test(s)) return true;
  if (/^(rgba?|hsla?)\(|^#[0-9a-f]{3,8}$|^\d|px\b|^[a-z]+[A-Z]\w*$|^[\w-]+\.(js|png|json|html)$/.test(s)) return true;
  if (/;(?!\s)|=|=>|\|\||&&|\bfunction\b/.test(s)) return true;
  if (/^[a-z0-9_:\-\.\/]+$/.test(s) && /[_:\/\.\-]/.test(s)) return true; // ids like ins:fire, use_a_found_object
  if (/^(bold|normal|italic|center|left|right|top|middle|bottom|round|block|none|flex|hidden|visible|auto|absolute|fixed|relative|pointer|source-over|source-in|destination-out|destination-in|lighter|multiply|screen|butt|square|alphabetic|hanging|ideographic|start|end|2d|div|span|canvas|button|input|click|keydown|keyup|mousedown|mouseup|mousemove|pointerdown|pointerup|pointermove|wheel|resize|change|touchstart|touchend|touchmove|contextmenu|undefined|object|string|number|function|true|false|open|on|off|sel|active|img|svg|path|g|rect|circle|line|text|stroke|fill|transparent|white|black|red|monospace|serif|sans-serif|px|em|important)$/.test(s)) return true;
  if (/^(\d+(\.\d+)?(px|em|%|s)?\s*)+$/.test(s)) return true;
  if (/^\d+px [\w\s,"'-]+$|^(bold |italic |\d+ )*\d+(\.\d+)?px /.test(s)) return true; // fonts
  return false;
}
function segs(seq, f) {
  const s = seq.map(x => x === null ? H : x).join('');
  for (const m of s.matchAll(/\b(?:title|placeholder|aria-label|alt)="([^"]*)"/g)) segs([m[1].split(H).join('\u0002')].map(x => x), f + ':attr');
  for (let part of s.split(/<[^>]*>|\n|&nbsp;|\u00a0/)) {
    part = part.replace(/\s+/g, ' ').trim();
    if (!part) continue;
    const k = part.split(H).join('{}').split('\u0002').join('{}').replace(/\{(n|m|they|them|their|name)\}/g, '{}');
    if (k.replace(/\{\}/g, '').trim().length < 2) continue;
    if (looksCode(k)) continue;
    add(k, f);
  }
}
function flat(n, used) {
  if (n.type === 'Literal' && typeof n.value === 'string') { used.add(n); return [n.value]; }
  if (n.type === 'TemplateLiteral') { used.add(n); const r = []; n.quasis.forEach((q, i) => { r.push(q.value.cooked ?? q.value.raw); if (i < n.expressions.length) r.push(null); }); return r; }
  if (n.type === 'BinaryExpression' && n.operator === '+') { const a = flat(n.left, used), b = flat(n.right, used); if (!a.some(x => typeof x === 'string') && !b.some(x => typeof x === 'string')) return [null]; used.add(n); return [...a, ...b]; }
  return [null];
}
function doJs(file, src) {
  let ast; try { ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'script', allowReturnOutsideFunction: true }); } catch (e) { console.error('parse fail', file, e.message); return; }
  const used = new Set();
  walk.fullAncestor(ast, (n, anc) => {
    if (used.has(n)) return;
    if (n.type === 'BinaryExpression' && n.operator === '+' || n.type === 'TemplateLiteral' || (n.type === 'Literal' && typeof n.value === 'string')) {
      // only start from the outermost + chain
      const p = anc[anc.length - 2]; if (p && p.type === 'BinaryExpression' && p.operator === '+' && n.type !== 'TemplateLiteral') { /* will be reached from parent */ if (!used.has(p)) {} }
      const seq = flat(n, used); if (seq.some(x => typeof x === 'string')) segs(seq, file);
    }
  });
}
// fullAncestor visits parents before children, so outer + chains are flattened first.
function doHtml(file, src) {
  const body = src.replace(/<script[\s\S]*?<\/script>/g, m => { doJs(file + ':script', m.replace(/^<script[^>]*>|<\/script>$/g, '')); return ''; }).replace(/<style[\s\S]*?<\/style>/g, '');
  for (const m of body.matchAll(/>([^<]+)</g)) segs([m[1]], file);
  for (const m of body.matchAll(/\b(title|placeholder|value)="([^"]+)"/g)) segs([m[2]], file);
}
function doJson(file, o, key) {
  if (typeof o === 'string') { if (key === '_about' || key === 'id' || key === 'game' || key === 'icon' || key === 'branch' || key === 'status') return; if (/[ A-Z]/.test(o) || key === 'name' || key === 'words') segs([o], file); return; }
  if (Array.isArray(o)) { o.forEach(v => doJson(file, v, key)); return; }
  if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) doJson(file, v, k === '_about' ? '_about' : (Array.isArray(o) ? key : k));
}
const src = path.join(repo, 'src');
doJs('ui2b.js', fs.readFileSync(path.join(src, 'ui2a.js'), 'utf8') + fs.readFileSync(path.join(src, 'ui2b.js'), 'utf8'));
for (const f of fs.readdirSync(src).sort()) {
  const p = path.join(src, f);
  if (f === 'baked.js' || f === 'i18n.js' || f === 'ui2a.js' || f === 'ui2b.js') continue;
  if (f.endsWith('.js')) doJs(f, fs.readFileSync(p, 'utf8'));
  else if (f.endsWith('.html')) doHtml(f, fs.readFileSync(p, 'utf8'));
}
for (const f of fs.readdirSync(path.join(repo, 'data')).sort()) if (f.endsWith('.json')) doJson(f, JSON.parse(fs.readFileSync(path.join(repo, 'data', f), 'utf8')), '');
const have = JSON.parse(fs.readFileSync(path.join(repo, 'data', 'i18n', lang + '.json'), 'utf8'));
const missing = [...out.keys()].sort().filter(k => !(k in have) && /[a-z]{3}/.test(k) && / /.test(k));
console.log(JSON.stringify(Object.fromEntries(missing.map(k => [k, ''])), null, 1));
console.error(missing.length + ' phrases without a ' + lang + ' translation (single words and code-like strings are left out)');
