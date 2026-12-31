# Packs the PNGs of run.cjs into one sheet per body and clothing, and writes src/bakedwalkers.js. Usage: python3 encode.py <dir with PNGs>
# m: for the grey suits (gar, robe) the map of what lies where, see REST in bake.js; t: the figure that turns round in the sewing window.
# A frame: [x, y, w, h, then pairs counted from the ground point: top left corner, front hand, back hand, shoulders, head].
import base64, io, json, os, sys
from PIL import Image
d = sys.argv[1]; meta = json.load(open(os.path.join(d, 'meta.json'))); F = .33; WID = 620; ACT = {k for k in meta if meta[k].get('act')}; groups = {}; sheets = {}
for k in sorted(meta): b, w, p = k.split('_'); groups.setdefault(b + '_' + w, []).append(p)
kind = lambda g, p: 1 if p.startswith('turn') else 2 if f'{g}_{p}' in ACT else 0  # 0 the common poses, 1 the turning figure, 2 the second set (bakedacts.js)
groups = {(g, t): ps for g, all_ in groups.items() for t in (0, 1, 2) if (ps := [p for p in all_ if kind(g, p) == t])}; turn = {}; acts = {}
def near(im, box, size, step):  # the map keeps its exact numbers: no blending, only every third point or so
    c = im.crop(box).resize(size, Image.NEAREST).convert('RGB'); return c.point(lambda v: min(255, (v + step // 2) // step * step))
for (g, t), poses in groups.items():
    F = .85 if t == 1 else .33; cells = []
    for p in poses:
        im = Image.open(os.path.join(d, f'{g}_{p}.png')).convert('RGBA'); box = im.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox(); c = im.crop(box).convert('RGBa'); size = (round(c.width * F), round(c.height * F)); c = c.resize(size, Image.LANCZOS).convert('RGBA')
        A = meta[f'{g}_{p}']['at']; o = A['o']; r = lambda q: [round((q[0] - o[0]) * F, 1), round((q[1] - o[1]) * F, 1)]; mp = os.path.join(d, f'{g}_{p}.map.png'); m = near(Image.open(mp), box, size, [2, 1, 4][t]) if os.path.exists(mp) else None
        cells.append((p, c, r(box[:2]) + r(A['hf']) + r(A['hb']) + r([(A['sf'][0] + A['sb'][0]) / 2, (A['sf'][1] + A['sb'][1]) / 2]) + r(A['head']), m))
    cells.sort(key=lambda q: -q[1].height); x = y = row = 0; pos = {}
    for p, c, q, m in cells:
        if x + c.width > WID: x = 0; y += row + 2; row = 0
        pos[p] = [x, y, c.width, c.height] + (q[:2] if t == 1 else q); row = max(row, c.height); x += c.width + 2
    s = Image.new('RGBA', (WID, y + row)); M = Image.new('RGB', s.size)
    for p, c, q, m in cells:
        s.paste(c, tuple(pos[p][:2]))
        if m: M.paste(m, tuple(pos[p][:2]))
    url = lambda im, **k: (b := io.BytesIO(), im.save(b, 'WEBP', method=6, **k), 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode())[2]
    [sheets, turn, acts][t][g] = {'u': url(s, quality=56 if t == 2 else 62, alpha_quality=30 if t == 2 else 35), 'f': pos, **({'m': url(M, lossless=True, quality=100)} if cells[0][3] else {})}
F = .33
u = next(iter(meta.values()))['u'] * F
src = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'src')
def write(name, const, note, new, more={}):  # sheets that were not baked this time stay as they are
    out = os.path.join(src, name); old = json.loads(open(out).read().split(f'const {const} = ')[1].rstrip().rstrip(';')) if os.path.exists(out) else {'s': {}}
    new = {**old['s'], **new}; more = {k: v or old.get(k, {}) for k, v in more.items()}
    js = f'// {note}\nconst {const} = ' + json.dumps({'u': round(u, 2), 's': new, **more}, separators=(',', ':')) + ';\n'; open(out, 'w').write(js); print(name, len(new), 'sheets', len(js) // 1024, 'KB')
if sheets or turn: write('bakedwalkers.js', 'BAKED_WALK', 'The band on the map, baked from 3D models by tools/bake-walkers; frames are explained in its encode.py. u: pixels for one metre.', sheets, {'t': turn})
if acts: write('bakedacts.js', 'BAKED_ACT', 'The second set of poses of the band (work, watch, talk, sleep, the steps between), baked by tools/bake-walkers; opened only when somebody needs one.', acts)
