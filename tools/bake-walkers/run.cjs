// Bakes the band to PNG, like tools/bake-animals/run.cjs: node run.cjs <out dir> [pattern], then python3 encode.py <out dir>
const { chromium } = require('playwright-core'), esbuild = require('esbuild'), fs = require('fs'), path = require('path');
(async () => {
  const out = process.argv[2], only = process.argv[3]; fs.mkdirSync(out, { recursive: true });
  const js = (await esbuild.build({ entryPoints: [path.join(__dirname, 'bake.js')], bundle: true, write: false, format: 'iife', nodePaths: (process.env.NODE_PATH || '').split(':').filter(Boolean) })).outputFiles[0].text;
  fs.writeFileSync(path.join(out, 'page.html'), '<body><script>' + js.replace(/<\/script/g, '<\\/script') + '</script>');
  const br = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const names = await (async () => { const p = await br.newPage(); await p.goto('file://' + path.join(out, 'page.html')); const n = await p.evaluate(() => window.names); await p.close(); return n; })();
  const L = names.filter(n => !only || new RegExp(only).test(n)), meta = {}, K = 3;
  await Promise.all([...Array(K)].map(async (_, w) => { const p = await br.newPage(); p.on('pageerror', e => console.log(e.message)); await p.goto('file://' + path.join(out, 'page.html')); for (let i = w; i < L.length; i += K) { const r = await p.evaluate(([n, s]) => window.bake(n), [L[i]]); fs.writeFileSync(path.join(out, L[i] + '.png'), Buffer.from(r.url.split(',')[1], 'base64')); meta[L[i]] = { at: r.at, u: r.u }; if (/_(gar|robe)_/.test(L[i])) fs.writeFileSync(path.join(out, L[i] + '.map.png'), Buffer.from((await p.evaluate(n => window.bakeMap(n), L[i])).split(',')[1], 'base64')); } }));
  const mf = path.join(out, 'meta.json'), old = fs.existsSync(mf) ? JSON.parse(fs.readFileSync(mf)) : {}; fs.writeFileSync(mf, JSON.stringify(Object.assign(old, meta))); console.log(L.length, 'sprites'); await br.close();
})().catch(e => { console.error(e); process.exit(1); });
