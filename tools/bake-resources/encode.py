# Crops the baked PNGs, halves them (smooth edges) and writes src/bakedres.js. Usage: python3 encode.py <dir with PNGs> [--add]
# --add keeps every sprite that is already in bakedres.js and only adds or replaces the ones in the dir
import base64, io, json, os, re, sys
from PIL import Image
d = sys.argv[1]; meta = json.load(open(os.path.join(d, 'meta.json'))); out = {}; icons = {}; PPZ = 400
if '--add' in sys.argv:
    old = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'src', 'bakedres.js')).read()
    out, icons = (json.loads(re.search(r'const %s = (\{.*?\});' % n, old, re.S).group(1)) for n in ('BAKED_RES', 'BAKED_ICON'))
for k in sorted(meta):
    im = Image.open(os.path.join(d, k + '.png')).convert('RGBA'); box = im.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox()
    if k.startswith('i_'):  # icons: fitted into a square
        c = im.crop(box).convert('RGBa'); f = 92 / max(c.size); c = c.resize((round(c.width * f), round(c.height * f)), Image.LANCZOS).convert('RGBA'); q = Image.new('RGBA', (96, 96)); q.paste(c, ((96 - c.width) // 2, (96 - c.height) // 2)); b = io.BytesIO(); q.save(b, 'WEBP', quality=82, method=6)
        icons[k[2:]] = 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode(); continue
    x0, y0, x1, y1 = box[0] // 2 * 2, box[1] // 2 * 2, (box[2] + 1) // 2 * 2, (box[3] + 1) // 2 * 2
    c = im.crop((x0, y0, x1, y1)).convert('RGBa').resize(((x1 - x0) // 2, (y1 - y0) // 2), Image.BOX).convert('RGBA')
    b = io.BytesIO(); c.save(b, 'WEBP', quality=76, method=6, alpha_quality=70); bx, by = meta[k]
    out[k] = {'u': 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode(), 'bx': round((bx - x0) / 2, 1), 'by': round((by - y0) / 2, 1)}
s = '// Resources baked from small 3D models by tools/bake-resources, in the light of the baked trees. bx, by: where it stands on the ground.\nconst RES_PPZ = %d; // pixels in a sprite for one tile step on screen\nconst BAKED_RES = %s;\nconst BAKED_ICON = %s;\n' % (PPZ // 2, json.dumps(out, separators=(',', ':')), json.dumps(icons, separators=(',', ':')))
open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'src', 'bakedres.js'), 'w').write(s); print(len(out), 'sprites', len(s) // 1024, 'KB')
