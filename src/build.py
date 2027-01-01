# Bundles the sources into ../index.html. Run from the repo root: python3 src/build.py
import collections, hashlib, os, re
d = os.path.dirname(os.path.abspath(__file__)); r = lambda f: open(os.path.join(d, f), encoding='utf-8').read()
# every file ends up in one page, so of two functions with the same name only the last one works: stop here instead
seen = collections.defaultdict(list)
for f in sorted(os.listdir(d)):
    if f.endswith('.js'):
        for n in re.findall(r'^(?:async )?function\*? *([\w$]+)', r(f), re.M): seen[n].append(f)
twice = {n: fs for n, fs in seen.items() if len(fs) > 1}
assert not twice, 'two functions share a name, rename one: %s' % twice
s = r('shell2.html')
u2 = r('ui2b.js').rstrip(); assert u2.endswith('}')
ui = r('ui2a.js') + u2[:-1] + r('people.js') + r('acts.js') + r('nightui.js') + r('scene.js') + r('baked.js') + r('bakedres.js') + r('ressprite.js') + r('ground.js') + r('forest.js') + r('wind.js') + r('srcui.js') + r('bog.js') + r('firepits.js') + r('cave.js') + r('camp.js') + r('woodui.js') + r('piles.js') + r('heapsui.js') + r('lab.js') + r('kilnui.js') + r('mile.js') + r('projui.js') + r('villui.js') + r('mouse.js') + r('fishtrapui.js') + r('sound.js') + r('music.js') + r('intro.js') + r('birdsui.js') + r('techui.js') + r('shelfui.js') + r('ideasui.js') + r('vesselui.js') + r('basketui.js') + r('garmentui.js') + r('knapui.js') + r('techfile.js') + r('shelterui.js') + r('madeui.js') + r('covers.js') + r('shelterviews.js') + r('shmenu.js') + r('burnui.js') + r('buildui.js') + r('homesui.js') + r('planfile.js') + r('stockui.js') + r('roamui.js') + r('landui.js') + r('packui.js') + r('seasonsui.js') + r('tasteui.js') + r('bakedpeople.js') + r('bakedwalkers.js') + r('bakedherd.js') + r('herdui.js') + r('wolvesui.js') + r('tribesui.js') + r('caveui.js') + r('circleui.js') + r('hub.js') + r('tabs.js') + r('builtui.js') + r('savegame.js') + "\n$('mileOk').onclick = closeMile; $('pjClose').onclick = closeProj; $('tqClose').onclick = closeTech; mfInit(); vsInit(); pfInit(); sgInit(); shTopInput(); $('skipMeet').onclick = () => { if (!R || !R.band) return; ui.skip = true; if (!ui.speed) setSpeed(1); toast('Time runs on to the next council, ' + meetWhen(R, R.band) + '.'); }; $('tqShel').onclick = () => { closeTech(); openShelter(); };\n" + '\n}\n'
langs = os.path.join(d, '..', 'data', 'i18n')  # translations: data/i18n/<lang>.json, see i18n.js
techs = 'const I18N = {' + ','.join('"%s":%s' % (f[:-5], open(os.path.join(langs, f), encoding='utf-8').read()) for f in sorted(os.listdir(langs)) if f.endswith('.json')) + '};\n' + r('i18n.js')
techs += 'const TECHS = ' + open(os.path.join(d, '..', 'data', 'techs.json'), encoding='utf-8').read() + ';\n'
techs += 'const KNOW = ' + open(os.path.join(d, '..', 'data', 'knowledge.json'), encoding='utf-8').read() + ';\n'  # how the band describes the land (shared with Godot)
techs += 'const SRC_KINDS = ' + open(os.path.join(d, '..', 'data', 'sources.json'), encoding='utf-8').read() + ';\n'  # where every material, find and wild food comes from (shared with Godot)
techs += 'const HEARTHS = ' + open(os.path.join(d, '..', 'data', 'hearths.json'), encoding='utf-8').read() + ';\n'  # where on Earth planting began, and with which plants (shared with Godot)
techs += 'const ANIMALS = ' + open(os.path.join(d, '..', 'data', 'animals.json'), encoding='utf-8').read() + '; delete ANIMALS._about;\n'  # animals that can be taken in and bred (shared with Godot)
techs += 'const MATERIALS = ' + open(os.path.join(d, '..', 'data', 'materials.json'), encoding='utf-8').read() + ';\n'  # tree species, pieces and drying (shared with Godot)  # the shared tech catalogue (Godot reads the same file)
for k, v in [('/*SIM*/', techs + r('sim.js')), ('/*CRAFT*/', r('craft.js')), ('/*BAND*/', r('band.js') + r('mind.js') + r('sources.js') + r('watch.js') + r('trees.js') + r('kiln.js') + r('wise.js') + r('proj.js') + r('villagers.js') + r('wonder.js') + r('paths.js') + r('pieces.js') + r('make.js') + r('tech.js') + r('vessel.js') + r('knap.js') + r('basket.js') + r('garment.js') + r('signs.js') + r('ideas.js') + r('taste.js') + r('council.js') + r('shelter.js') + r('areas.js') + r('supply.js') + r('build.js') + r('homes.js') + r('workshop.js') + r('made.js') + r('burn.js') + r('hunts.js') + r('fishtrap.js') + r('stock.js') + r('roam.js') + r('seasons.js') + r('wood.js') + r('haul.js') + r('heaps.js') + r('load.js') + r('carry.js') + r('herd.js') + r('birds.js') + r('wolves.js') + r('tribes.js') + r('land.js') + r('lens.js')), ('/*UI*/', ui)]:
    s = s.replace(k, v)
acts = r('bakedacts.js'); open(os.path.join(d, '..', 'people-moves.js'), 'w', encoding='utf-8').write(acts.replace('const BAKED_ACT =', 'window.PEOPLE_MOVES ='))  # the pictures of people at work and asleep: opened after the game itself, so that it starts as fast as before (acts.js)
import base64, json
sdir = os.path.join(d, '..', 'data', 'sounds'); recs = json.load(open(os.path.join(sdir, 'index.json'), encoding='utf-8'))  # recordings (tools/bake-sounds): opened after the first click, see sound.js
snd = '/* Recordings: where they come from is in data/sounds/CREDITS.md */\nwindow.GAME_SOUNDS = {\n' + ',\n'.join('"%s":[%s,"%s"]' % (n, recs[n].get('note', 0), base64.b64encode(open(os.path.join(sdir, n + '.mp3'), 'rb').read()).decode()) for n in recs) + '\n};\n'
open(os.path.join(d, '..', 'sounds.js'), 'w', encoding='utf-8').write(snd); songs = json.load(open(os.path.join(d, '..', 'data', 'music', 'index.json'), encoding='utf-8')); s = s.replace('/*SONGS*/{}', json.dumps({n: {k: v for k, v in songs[n].items() if k != 'from'} for n in songs}))  # the performances in data/music, fetched when one is played (music.js)
s = s.replace('/*SOUNDS*/', hashlib.sha1(snd.encode()).hexdigest()[:10])
s = s.replace('/*MOVES*/', hashlib.sha1(acts.encode()).hexdigest()[:10])
s = s.replace('/*BUILD*/', hashlib.sha1(s.encode()).hexdigest()[:12])  # which version of the game wrote a save (savegame.js)
open(os.path.join(d, '..', 'index.html'), 'w', encoding='utf-8').write(s)
