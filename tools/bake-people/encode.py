# Packs the renders of run.cjs into one sheet per person type (columns: which way they face; rows: hide, hide + talking, fur, fur + talking)
# and writes src/bakedpeople.js. Usage: python3 encode.py <dir with PNGs>
import base64, io, json, os, sys
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__)); T = json.load(open(os.path.join(here, 'types.json'))); w, h, n = T['w'], T['h'], len(T['yaws']); out = []
for i, t in enumerate(T['types']):
    s = Image.new('RGBA', (w * n, h * 4))
    for y in range(n):
        for fur in (0, 1):
            for g in (0, 1): s.paste(Image.open(os.path.join(sys.argv[1], f'{i}-{y}-{fur}-{g}.png')), (y * w, (fur * 2 + g) * h))
    b = io.BytesIO(); s.save(b, 'WEBP', quality=74, method=6, alpha_quality=70); out.append({'fem': t['fem'], 'old': t['age'], 'u': 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()})
js = '// People sitting by the fire, baked from small 3D models by tools/bake-people. ppm: pixels per metre; the ground point is at (.5, .86) of a frame.\nconst BAKED_FOLK = ' + json.dumps({'w': w, 'h': h, 'ppm': w / 1.12, 'yaws': T['yaws'], 'types': out}, separators=(',', ':')) + ';\n'
open(os.path.join(here, '..', '..', 'src', 'bakedpeople.js'), 'w').write(js); print(len(out), 'sheets', len(js) // 1024, 'KB')
