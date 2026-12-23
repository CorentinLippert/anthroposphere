# Bundles the sources into ../index.html. Run from the repo root: python3 src/build.py
import os
d = os.path.dirname(os.path.abspath(__file__)); r = lambda f: open(os.path.join(d, f), encoding='utf-8').read()
s = r('shell2.html')
u2 = r('ui2b.js').rstrip(); assert u2.endswith('}')
ui = r('ui2a.js') + u2[:-1] + r('people.js') + r('baked.js') + r('bakedres.js') + r('ressprite.js') + r('forest.js') + r('srcui.js') + r('camp.js') + r('woodui.js') + r('piles.js') + r('lab.js') + r('kilnui.js') + r('mile.js') + r('projui.js') + r('villui.js') + r('sound.js') + r('intro.js') + r('techui.js') + r('techfile.js') + r('shelterui.js') + r('buildui.js') + r('stockui.js') + r('roamui.js') + r('bakedpeople.js') + r('circleui.js') + r('hub.js') + r('tabs.js') + "\n$('mileOk').onclick = closeMile; $('pjClose').onclick = closeProj; $('tqClose').onclick = closeTech; mfInit(); shTopInput(); $('skipMeet').onclick = () => { if (!R || !R.band) return; ui.skip = true; if (!ui.speed) setSpeed(1); toast('Time runs on to the next council, ' + meetWhen(R, R.band) + '.'); }; $('tqShel').onclick = () => { closeTech(); openShelter(); };\n" + '\n}\n'
langs = os.path.join(d, '..', 'data', 'i18n')  # translations: data/i18n/<lang>.json, see i18n.js
techs = 'const I18N = {' + ','.join('"%s":%s' % (f[:-5], open(os.path.join(langs, f), encoding='utf-8').read()) for f in sorted(os.listdir(langs)) if f.endswith('.json')) + '};\n' + r('i18n.js')
techs += 'const TECHS = ' + open(os.path.join(d, '..', 'data', 'techs.json'), encoding='utf-8').read() + ';\n'
techs += 'const KNOW = ' + open(os.path.join(d, '..', 'data', 'knowledge.json'), encoding='utf-8').read() + ';\n'  # how the band describes the land (shared with Godot)
techs += 'const SRC_KINDS = ' + open(os.path.join(d, '..', 'data', 'sources.json'), encoding='utf-8').read() + ';\n'  # where every material, find and wild food comes from (shared with Godot)
techs += 'const MATERIALS = ' + open(os.path.join(d, '..', 'data', 'materials.json'), encoding='utf-8').read() + ';\n'  # tree species, pieces and drying (shared with Godot)  # the shared tech catalogue (Godot reads the same file)
for k, v in [('/*SIM*/', techs + r('sim.js')), ('/*CRAFT*/', r('craft.js')), ('/*BAND*/', r('band.js') + r('mind.js') + r('sources.js') + r('kiln.js') + r('wise.js') + r('proj.js') + r('villagers.js') + r('wonder.js') + r('paths.js') + r('pieces.js') + r('make.js') + r('tech.js') + r('council.js') + r('shelter.js') + r('supply.js') + r('build.js') + r('workshop.js') + r('hunts.js') + r('stock.js') + r('roam.js') + r('wood.js') + r('haul.js') + r('lens.js')), ('/*UI*/', ui)]:
    s = s.replace(k, v)
# Grayscale forest litter from https://polyhaven.com/a/forest_floor (CC0)
import base64
with open(os.path.join(d, 'floor.webp'), 'rb') as floor:
    s = s.replace('map:floor', 'data:image/webp;base64,' + base64.b64encode(floor.read()).decode())
with open(os.path.join(d, 'wildlife.webp'), 'rb') as atlas:
    s = s.replace('map:wildlife', 'data:image/webp;base64,' + base64.b64encode(atlas.read()).decode())
open(os.path.join(d, '..', 'index.html'), 'w', encoding='utf-8').write(s)
