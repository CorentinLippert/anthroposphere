// Renders the seated people of the council. Usage: node run.cjs <out dir> [first type] [last type]   (then encode.py)
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), fs = require('fs'), path = require('path');
const T = require('./types.json'), out = process.argv[2], a = +(process.argv[3] || 0), z = +(process.argv[4] || T.types.length - 1); fs.mkdirSync(out, { recursive: true });
(async () => { const br = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); const p = await br.newPage(); await p.goto('file://' + path.join(__dirname, 'bake.html'));
  const yaws = process.env.YAWS ? process.env.YAWS.split(',').map(Number) : T.yaws.map((_, i) => i);
  for (let i = a; i <= z; i++) for (const y of yaws) for (const fur of [0, 1]) for (const gest of [0, 1]) { if (process.env.QUICK && (fur ^ gest ^ (i & 1))) continue;
    const u = { ...T.types[i], fur, gest, yaw: T.yaws[y] * Math.PI / 180 }; const d = await p.evaluate(([u, W, H]) => shot(u, W, H), [u, T.w, T.h]); fs.writeFileSync(path.join(out, `${i}-${y}-${fur}-${gest}.png`), Buffer.from(d.split(',')[1], 'base64')); }
  await br.close(); })();
