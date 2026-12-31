// Bakes the band to PNG, like tools/bake-animals/run.cjs: node run.cjs <empty out dir> [pattern] (run it again to go on after a break), then python3 encode.py <out dir>
const { chromium } = require('playwright-core'), esbuild = require('esbuild'), fs = require('fs'), path = require('path');
(async () => {
  const out = process.argv[2], only = process.argv[3]; fs.mkdirSync(out, { recursive: true });
  const js = (await esbuild.build({ entryPoints: [path.join(__dirname, 'bake.js')], bundle: true, write: false, format: 'iife', nodePaths: (process.env.NODE_PATH || '').split(':').filter(Boolean) })).outputFiles[0].text;
  fs.writeFileSync(path.join(out, 'page.html'), '<body><script>' + js.replace(/<\/script/g, '<\\/script') + '</script>');
  const br = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const names = await (async () => { const p = await br.newPage(); await p.goto('file://' + path.join(out, 'page.html')); const n = await p.evaluate(() => window.names); await p.close(); return n; })();
  const L = names.filter(n => !only || new RegExp(only).test(n)), meta = {}, K = +process.env.PAGES || 3;
  await Promise.all([...Array(K)].map(async (_, w) => { const p = await br.newPage(); p.on('pageerror', e => console.log(e.message)); await p.goto('file://' + path.join(out, 'page.html')); for (let i = w; i < L.length; i += K) { const n = L[i], png = path.join(out, n + '.png'), map = path.join(out, n + '.map.png'), worn = /_(gar|robe)_/.test(n);
    if (fs.existsSync(png) && (!worn || fs.existsSync(map))) { meta[n] = await p.evaluate(n => window.anchors(n), n); continue; } // made by an earlier run that was cut off
    if (worn) fs.writeFileSync(map, Buffer.from((await p.evaluate(n => window.bakeMap(n), n)).split(',')[1], 'base64')); const r = await p.evaluate(n => window.bake(n), n); fs.writeFileSync(png, Buffer.from(r.url.split(',')[1], 'base64')); meta[n] = { at: r.at, u: r.u, act: r.act }; } }));
  const mf = path.join(out, 'meta.json'), old = fs.existsSync(mf) ? JSON.parse(fs.readFileSync(mf)) : {}; fs.writeFileSync(mf, JSON.stringify(Object.assign(old, meta))); console.log(L.length, 'sprites'); await br.close();
})().catch(e => { console.error(e); process.exit(1); });
