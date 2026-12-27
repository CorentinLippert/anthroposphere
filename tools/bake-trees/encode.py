# Packs the renders of run.cjs into src/baked.js. Usage: python3 encode.py <dir with PNGs>
# Per tree two pictures: w = the wood in its own colours, l = the leaves as light only (the game colours them by species and season).
import base64, io, json, os, sys
from PIL import Image
d = sys.argv[1]; M = json.load(open(os.path.join(d, 'meta.json'))); out = {}; tot = 0
def enc(im, q, aq):
    b = io.BytesIO(); im.save(b, 'WEBP', quality=q, alpha_quality=aq, method=6); return 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()
for k, m in sorted(M.items()):
    f = .76; e = {'by': 0, 'ph': round(m['ph'] * f, 1)}; ims = {c: Image.open(os.path.join(d, f'{k}_{c}.png')).convert('RGBA') for c in 'wl'}
    for c, im in ims.items():
        bb = im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox(); im = im.crop(bb); n = (round(im.width * f), round(im.height * f)); im = im.convert('RGBa').resize(n, Image.LANCZOS).convert('RGBA'); e[c] = enc(im, 60 if c == 'w' else 48, 40 if c == 'w' else 30); e[c + 'o'] = [round((m['bx'] - bb[0]) * f, 1), round((m['by'] - bb[1]) * f, 1)]
    del e['by']; out[k] = e
js = '// Trees grown and photographed in 3D by tools/bake-trees. Key: species + age (0 sapling .. 3 old) + _variant.\n// w: the wood, l: the leaves as light only (coloured in forest.js), wo and lo: where the foot of the tree is in each, ph: its height in pixels.\nconst BAKED_TREES = ' + json.dumps(out, separators=(',', ':')) + ';\n'
open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'src', 'baked.js'), 'w').write(js); print(len(out), len(js) // 1024, 'KB')
