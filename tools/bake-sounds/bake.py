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
# Heard from a little way off in the open: the top is lost in the air, the ground and the trees answer at once, the other side of the valley late and dull.
def lowpass(x, f): X = np.fft.rfft(x); q = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(X / np.sqrt(1 + (q / f) ** 4), len(x))
def outdoors(x, wet=1, seed=5):
    r = np.random.default_rng(seed); n = int(2.6 * SR); far = np.zeros(n); near = np.zeros(n)
    for t, g in ((.013, .22), (.029, .17), (.047, .13), (.071, .09)): near[int(t * SR)] = g
    for t, g in ((.31, .2), (.52, .13), (.87, .08), (1.35, .04)): # every echo is smeared: a hillside is no wall
        k = int(t * SR); m = int(.09 * SR); far[k:k + m] += g * r.normal(size=m) * np.hanning(m) / np.sqrt(m * .375)
    t = np.arange(n) / SR; far += .16 * r.normal(size=n) * np.exp(-t / .38) * np.minimum(t / .05, 1) / np.sqrt(SR * .19); h = lowpass(near, 3000) + wet * lowpass(far, 1500); h[0] += 1
    L = len(x) + n; y = np.fft.irfft(np.fft.rfft(lowpass(np.pad(x, (0, n)), 4200), 2 * L) * np.fft.rfft(h, 2 * L), 2 * L)[:L]
    u = np.arange(L) / SR; air = sum(np.sin(2 * np.pi * (f * u + r.random())) for f in (.07, .13, .29)) * .055 # the wind carries it a little more, a little less
    return y * (1 + air)
def soft(x, up=.5, down=1.5): i, j = int(up * SR), int(down * SR); x = x.copy(); x[:i] *= np.linspace(0, 1, i); x[-j:] *= np.cos(np.linspace(0, np.pi / 2, j)) ** 2; return x
def after(x, y, over): k = int(over * SR); z = np.zeros(len(x) + len(y) - k); z[:len(x)] += x; z[len(x) - k:] += y; return z # y starts before x is quite over
def level(x): return x * (.1 / np.sqrt(np.mean(np.sort(x ** 2)[len(x) // 2:])))
def take(n, a, b, af='highpass=f=90', **k): return level(soft(field(n, a, b, af), **k))
def beat(names, gaps, length, seed): # a slow hand that never falls quite where a clock would
    r = np.random.default_rng(seed); z = np.zeros(int(length * SR)); t, k = .2, 0
    while t < length - 2: x = load(os.path.join(out, names[int(r.integers(len(names)))] + '.mp3')); i = int(t * SR); z[i:i + len(x)] += x[:len(z) - i] * (1 if k % len(gaps) == 0 else .6) * r.uniform(.75, 1); t += gaps[k % len(gaps)] * r.uniform(.95, 1.05); k += 1
    return z
DN = 'highpass=f=120,afftdn=nr=18:nf=-40'
# name: sound, what must be invented, how many grown people it takes (from, to), how many may join in, is a beat played under it, who and where
MUSIC = {
  'hum-night': (lambda: take(816688, 0, 40, DN), 'sticks', 1, 11, 1, 0, '816688 (Pennywind, a woman humming alone)'),
  'hum-dark': (lambda: take(193938, 0, 27.5, DN), 'sticks', 1, 11, 1, 0, '193938 (AlucardsBride, a dark lullaby, hummed)'),
  'call-valley': (lambda: take(787732, 0, 12, 'highpass=f=250,afftdn=nr=12:nf=-50', up=.3), 'sticks', 1, 99, 1, 0, '787732 (ZebNilsson, kauk: old herding call of Sweden and Norway)'),
  'chant-low': (lambda: after(take(319253, 0, 10.5), after(take(319254, 0, 7.5, up=.1, down=1), take(319253, 0, 10.5), .6), 1.5), 'sticks', 4, 99, 4, 1, '319253 and freesound.org/s/319254 (adharca, chant without words)'),
  'cave-voice': (lambda: take(816640, 0, 34.5), 'sticks', 5, 99, 3, 1, '816640 (ItsThatRoboGuy, throat singing in a cave)'),
  'cave-voices': (lambda: after(take(351980, 0, 13, down=1.8), take(351980, 0, 13, up=1.5), 2.2), 'sticks', 10, 99, 3, 1, '351980 (borralbi, throat singing in a cave in the Pyrenees)'),
  'drum-skin': (lambda: after(take(275376, .8, 18.5, 'highpass=f=40,equalizer=f=180:t=o:w=2:g=4', up=.1), take(275377, 0, 17, 'highpass=f=40,equalizer=f=180:t=o:w=2:g=4', up=.1), .8), 'drum', 1, 99, 1, 0, '275376 and freesound.org/s/275377 (adharca, a shaman\'s skin drum)'),
  'drum-log': (lambda: take(495627, 0, 33, 'highpass=f=45', up=1.5, down=2), 'drum', 7, 99, 1, 0, '495627 (Michail Chayka for divjedrevo, beaten log and shaman drum of the Nivkh, Sakhalin)'),
  'flute-breath': (lambda: take(415627, 0, 18.5, 'highpass=f=250'), 'flute', 1, 99, 1, 0, '415627 (universildo, overtone flute without finger holes)'),
  'flute-earth': (lambda: take(697425, 0, 18.5, 'highpass=f=180'), 'flute', 1, 99, 1, 0, '697425 (AntonioRuizMochensen, round clay flute from before Columbus, Mexico)'),
  'flute-long': (lambda: take(372568, 18, 58, 'highpass=f=150'), 'flute', 1, 99, 1, 0, '372568 (ondrosik, Frantisek Krstenik plays the long shepherds\' flute of Slovakia)'),
  'beat-sticks': (lambda: level(beat(['stick0', 'stick1', 'stick2'], [1.3, 1.3, .65, 1.95], 42, 2)), 'beat', 0, 0, 1, 0, 'stick0 to stick2 of data/sounds'),
  'beat-drum': (lambda: level(beat(['drum0', 'drum1'], [.6, 1.9], 42, 3)), 'beat', 0, 0, 1, 0, 'drum0 and drum1 of data/sounds')}
mout = os.path.join(out, '..', 'music'); songs = {}
for f in os.listdir(mout):
    if f.endswith('.mp3') and f[:-4] not in MUSIC: os.remove(os.path.join(mout, f))
for name, (make, need, lo, hi, join, under, who) in MUSIC.items():
    x = level(outdoors(make(), .6 if name.startswith('cave') else 1)); pk = abs(x).max(); x = np.tanh(x / .85) * .85 if pk > .85 else x
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '64k', os.path.join(mout, name + '.mp3')], input=x.astype(np.float32).tobytes(), check=True)
    songs[name] = {'need': need, 'min': lo, 'max': hi, 'join': join, 'beat': under, 'from': ('' if need == 'beat' else 'freesound.org/s/') + who}
json.dump(songs, open(os.path.join(mout, 'index.json'), 'w'), indent=1)
json.dump(index, open(os.path.join(out, 'index.json'), 'w'), indent=1)
print(len(index), 'sounds,', sum(os.path.getsize(os.path.join(out, n + '.mp3')) for n in index) // 1024, 'KB')
