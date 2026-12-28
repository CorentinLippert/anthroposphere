# Packs the PNGs of run.cjs into one sheet per body and clothing, and writes src/bakedwalkers.js. Usage: python3 encode.py <dir with PNGs>
# A frame: [x, y, w, h, then pairs counted from the ground point: top left corner, front hand, back hand, shoulders, head].
import base64, io, json, os, sys
from PIL import Image
d = sys.argv[1]; meta = json.load(open(os.path.join(d, 'meta.json'))); F = .33; WID = 620; groups = {}; sheets = {}
for k in sorted(meta): b, w, p = k.split('_'); groups.setdefault(b + '_' + w, []).append(p)
for g, poses in groups.items():
    cells = []
    for p in poses:
        im = Image.open(os.path.join(d, f'{g}_{p}.png')).convert('RGBA'); x0, y0, x1, y1 = im.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox(); c = im.crop((x0, y0, x1, y1)).convert('RGBa'); c = c.resize((round(c.width * F), round(c.height * F)), Image.LANCZOS).convert('RGBA')
        A = meta[f'{g}_{p}']['at']; o = A['o']; r = lambda q: [round((q[0] - o[0]) * F, 1), round((q[1] - o[1]) * F, 1)]; cells.append((p, c, r([x0, y0]) + r(A['hf']) + r(A['hb']) + r([(A['sf'][0] + A['sb'][0]) / 2, (A['sf'][1] + A['sb'][1]) / 2]) + r(A['head'])))
    cells.sort(key=lambda q: -q[1].height); x = y = row = 0; pos = {}
    for p, c, m in cells:
        if x + c.width > WID: x = 0; y += row + 2; row = 0
        pos[p] = [x, y, c.width, c.height] + m; row = max(row, c.height); x += c.width + 2
    s = Image.new('RGBA', (WID, y + row))
    for p, c, m in cells: s.paste(c, tuple(pos[p][:2]))
    b = io.BytesIO(); s.save(b, 'WEBP', quality=62, method=6, alpha_quality=35); sheets[g] = {'u': 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode(), 'f': pos}
u = next(iter(meta.values()))['u'] * F
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'src', 'bakedwalkers.js')
if os.path.exists(out): sheets = {**json.loads(open(out).read().split('const BAKED_WALK = ')[1].rstrip().rstrip(';'))['s'], **sheets}  # sheets that were not baked this time stay as they are
js = '// The band on the map, baked from 3D models by tools/bake-walkers; frames are explained in its encode.py. u: pixels for one metre.\nconst BAKED_WALK = ' + json.dumps({'u': round(u, 2), 's': sheets}, separators=(',', ':')) + ';\n'
open(out, 'w').write(js); print(len(sheets), 'sheets', len(js) // 1024, 'KB')
