# Cuts the free recordings the game uses out of their sources: small mono mp3 files in data/sounds, and data/sounds/index.json
# with where every one comes from and the note it sounds. build.py packs them into ../sounds.js. Needs ffmpeg and numpy.
#   python3 tools/bake-sounds/bake.py <folder of sources>
# <folder>/vcsl   git clone of github.com/sgossner/VCSL (Creative Commons 0)
# <folder>/field  recordings from freesound.org, named <number>.mp3 (all Creative Commons 0), listed in FIELD below
import json, os, subprocess, sys
import numpy as np
SR = 44100; src = sys.argv[1]; out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'data', 'sounds')
def load(f, af=None):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', f] + (['-af', af] if af else []) + ['-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).copy()
def trim(x, length, fade, lead=.004):
    i = int(np.argmax(abs(x) > .05 * abs(x).max())); x = x[max(0, i - int(lead * SR)):][:int(length * SR)].copy(); n = min(len(x), int(fade * SR)); x[-n:] *= np.cos(np.linspace(0, np.pi / 2, n)) ** 2; return x
index = {}
def save(name, x, origin, peak=.8, kbps=64, note=None):
    x = x * (peak / abs(x).max()); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', f'{kbps}k', os.path.join(out, name + '.mp3')], input=x.astype(np.float32).tobytes(), check=True)
    index[name] = dict({'from': origin, 's': round(len(x) / SR, 2)}, **({'note': round(float(note), 2)} if note is not None else {}))
V = os.path.join(src, 'vcsl'); ST = 'Idiophones/Struck Idiophones/'; FD = 'Membranophones/Struck Membranophones/Frame Drum/'
def vc(name, f, length, fade=.1, **k): save(name, trim(load(os.path.join(V, f)), length, fade), 'VCSL: ' + f, **k)
# two sticks: struck wood, not the concert claves' ring
for n, f in enumerate(['Claves/Claves1_Hit_v1_rr1_Mid', 'Claves/Claves1_Hit_v2_rr1_Mid', 'Claves/Claves2_Hit_v2_rr1_Mid', 'Claves/Claves2_Hit_v3_rr1_Mid']): vc(f'stick{n}', ST + f + '.wav', .22, .15)
for n in range(1, 5): vc(f'clap{n - 1}', ST + f'Claps/Clap_rr{n}.wav', .4, .2)
for n, f in enumerate(['HDrumL_Hit_v2_rr1', 'HDrumL_Hit_v3_rr1']): vc(f'drum{n}', FD + f + '_Sum.wav', 1.8, .6) # to call the council
# wolves, fire, water: freesound.org, Creative Commons 0. number: who recorded it
FIELD = {500646: 'betchkal, a lone wolf at Cooper Creek, Wrangell-St. Elias National Park', 519592: 'Nivatius, wolves of Yellowstone, National Park Service sound library', 472401: 'growling wolf, "21_Lobo_gruñendo"', 414767: 'samarobryn, fire crackling in a fireplace', 730299: 'HECKFRICKER, a stream close by, Vancouver Island', 819935: 'gentle rain on hogweed, Keighley', 564621: 'Nox_Sound, bushes on fire, close by', 494071: 'Kinoton, a big conifer falls in a forest', 869103: 'ozymandias37, a tall dead pine splinters and falls, Oregon'}
def field(n, a, b, af): return load(os.path.join(src, 'field', f'{n}.mp3'), af)[int(a * SR):int(b * SR)]
def once(name, n, a, b, af, fin=.05, fout=.5, **k): # a piece with soft ends
    x = field(n, a, b, af).copy(); i, j = int(fin * SR), int(fout * SR); x[:i] *= np.linspace(0, 1, i); x[-j:] *= np.cos(np.linspace(0, np.pi / 2, j)) ** 2; save(name, x, f'freesound.org/s/{n} ({FIELD[n]})', **k)
def loop(name, n, a, length, af, **k): # goes round without a seam: the end is mixed into the start; .1 s of the other side on both ends, where mp3 is untidy
    f = int(1.5 * SR); L = int(length * SR); x = field(n, a, a + length + 1.6, af); y = x[:L].copy(); u = np.linspace(0, np.pi / 2, f); y[:f] = x[:f] * np.sin(u) + x[L:L + f] * np.cos(u); e = SR // 10
    save('loop_' + name, np.concatenate([y[-e:], y, y[:e]]), f'freesound.org/s/{n} ({FIELD[n]})', note=length, **k)
H = 'highpass=f=200,lowpass=f=4000,afftdn=nr=15:nf=-45'
once('howl0', 500646, 1.5, 11, H, kbps=48); once('howl1', 500646, 11.3, 21, H, kbps=48); once('howl2', 500646, 40.2, 50, H, kbps=48); once('howlpack', 519592, 19, 34.5, 'highpass=f=200,lowpass=f=5000', .6, 2, kbps=48)
once('growl0', 472401, .1, 3, 'highpass=f=50', .05, .8); once('growl1', 472401, 6, 8.6, 'highpass=f=50', .15, .8)
loop('fire', 414767, 20, 13, 'highpass=f=250,afftdn=nr=24:nf=-35', kbps=56); loop('river', 730299, 8, 12, 'highpass=f=120,lowpass=f=3200', kbps=56); loop('rain', 819935, 6, 11, 'highpass=f=200,lowpass=f=6500,afftdn=nr=14:nf=-50', kbps=56)
# a forest or a house on fire: the deep end is turned down, so that small speakers give the roar and not a rumble
loop('blaze', 564621, .3, 9, 'highpass=f=130,highpass=f=130,equalizer=f=450:t=o:w=2:g=5,volume=12dB,alimiter=limit=0.8:level=0', kbps=72)
once('crash0', 494071, 0, 7.5, 'highpass=f=50', .02, 1.5, kbps=56); once('crash1', 869103, 0, 7.5, 'highpass=f=50', .02, 1.5, kbps=56)
# ---- the music: real performances by real people, one file each in data/music, opened only when it is played (music.js)
MUSIC = { # name: number, from, to, what must be invented, filters, who and where
  'songs-claps': (417882, 38, 88, 'sticks', 'highpass=f=110,afftdn=nr=10:nf=-35', 'urbanson4, women and men singing and clapping, El-Obeid, Sudan'),
  'songs-women': (704863, 0, 46.5, 'sticks', 'highpass=f=90', 'geoffvt, women singing, Dumazulu village, South Africa'),
  'songs-warriors': (704915, 0, 41.5, 'sticks', 'highpass=f=70', 'geoffvt, warriors singing, Dumazulu village, South Africa'),
  'drums-circle': (198491, 12, 62, 'drum', 'highpass=f=35', 'peridactyloptrix, drummers of Drum Africa, London'),
  'drums-fast': (198491, 120, 168, 'drum', 'highpass=f=35', 'peridactyloptrix, drummers of Drum Africa, London'),
  'drums-assam': (34866, 0, 34.8, 'drum', 'highpass=f=45', 'grololo, drums of an Assamese people, Miao, Arunachal Pradesh'),
  'flute-slow': (276977, 0, 53, 'flute', 'highpass=f=100', 'Petrucio, after SpawnofSirius, Native American flute'),
  'flute-low': (265867, 0, 30.9, 'flute', 'highpass=f=80', 'Wood_Flutes, low bamboo flute')}
mout = os.path.join(out, '..', 'music'); songs = {}
for name, (n, a, b, need, af, who) in MUSIC.items():
    L = b - a; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(a), '-t', str(L), '-i', os.path.join(src, 'field', f'{n}.mp3'), '-map_metadata', '-1', '-af', f'{af},loudnorm=I=-18:TP=-2:LRA=11,afade=t=in:d=0.8,afade=t=out:st={L - 3}:d=3', '-ac', '1', '-ar', str(SR), '-b:a', '80k', os.path.join(mout, name + '.mp3')], check=True)
    songs[name] = {'need': need, 'from': f'freesound.org/s/{n} ({who})'}
json.dump(songs, open(os.path.join(mout, 'index.json'), 'w'), indent=1)
json.dump(index, open(os.path.join(out, 'index.json'), 'w'), indent=1)
print(len(index), 'sounds,', sum(os.path.getsize(os.path.join(out, n + '.mp3')) for n in index) // 1024, 'KB')
