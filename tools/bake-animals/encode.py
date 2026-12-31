# Crops the baked PNGs, shrinks them and writes src/bakedherd.js. Usage: python3 encode.py <dir with PNGs> [--add]
# --add keeps the pictures that are already in bakedherd.js and only adds or replaces the ones in the dir
import base64, io, json, os, re, sys
from PIL import Image
d = sys.argv[1]; meta = json.load(open(os.path.join(d, 'meta.json'))); out = {}; F = .55
if '--add' in sys.argv: out = json.loads(re.search(r'const BAKED_HERD = (\{.*\});', open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'src', 'bakedherd.js')).read(), re.S).group(1))
for k in sorted(meta):
    im = Image.open(os.path.join(d, k + '.png')).convert('RGBA'); x0, y0, x1, y1 = im.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox(); f = F * (.8 if '_walk' in k else .6 if meta[k][2] and k.split('_')[0] in ('duck', 'grouse', 'raven', 'crane', 'guineafowl') else 1) # birds are small on the map
    c = im.crop((x0, y0, x1, y1)).convert('RGBa'); c = c.resize((max(1, round(c.width * f)), max(1, round(c.height * f))), Image.LANCZOS).convert('RGBA'); b = io.BytesIO(); c.save(b, 'WEBP', quality=78, method=6, alpha_quality=70); bx, by, u = meta[k]
    out[k] = {'u': 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode(), 'bx': round((bx - x0) * f, 1), 'by': round((by - y0) * f, 1), 'p': round(u * f, 2)}
s = '// Animals baked from 3D models by tools/bake-animals. bx, by: where it stands; p: pixels for one shoulder height.\nconst BAKED_HERD = %s;\n' % json.dumps(out, separators=(',', ':'))
open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'src', 'bakedherd.js'), 'w').write(s); print(len(out), 'sprites', len(s) // 1024, 'KB')
