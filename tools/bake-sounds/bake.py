# Cuts the free recordings the game uses out of their sources: small mono mp3 files in data/sounds, and data/sounds/index.json
# with where every one comes from and the note it sounds. build.py packs them into ../sounds.js. Needs ffmpeg and numpy.
#   python3 tools/bake-sounds/bake.py <folder of sources>
# <folder>/vcsl   git clone of github.com/sgossner/VCSL (Creative Commons 0)
# <folder>/voice  git clone of github.com/vocobox/human-voice-dataset (MIT, (c) 2014 vocobox)
# <folder>/field  recordings from freesound.org, named <number>.mp3 (all Creative Commons 0), listed in FIELD below
import json, os, subprocess, sys
import numpy as np
SR = 44100; src = sys.argv[1]; out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'data', 'sounds')
def load(f, af=None):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', f] + (['-af', af] if af else []) + ['-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).copy()
def pitch(x):
    s = x[int(len(x) * .35):][:8192]; s = s - s.mean(); a = np.fft.irfft(abs(np.fft.rfft(s * np.hanning(len(s)), 32768)) ** 2); lo, hi = SR // 1300, SR // 60; k = lo + int(np.argmax(a[lo:hi]))
    for j in range(lo, hi):
        if a[j] > .9 * a[k] and a[j] > a[j - 1] and a[j] >= a[j + 1]: k = j; break
    d = (a[k - 1] - a[k + 1]) / (2 * (a[k - 1] - 2 * a[k] + a[k + 1])); return 12 * np.log2(SR / (k + d) / 440) + 69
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
for n, f in enumerate(['HDrumL_Hit_v2_rr1', 'HDrumL_Hit_v3_rr1', 'HDrumL_HitMuted_v2_rr1', 'HDrumL_HitMuted_v3_rr2']): vc(f'drum{n}', FD + f + '_Sum.wav', 1.8 if n < 2 else .8, .6 if n < 2 else .3)
for n, f in enumerate(['HDrumS_Hit_v2_rr1', 'HDrumS_Hit_v3_rr1', 'HDrumS_HitMuted_v2_rr1', 'HDrumS_Hand_v1_rr1']): vc(f'tap{n}', FD + f + '_Sum.wav', 1.1 if n < 2 else .6, .5 if n < 2 else .3)
# the flute: a wooden one, long notes
for n in ['E3', 'G3', 'A3', 'C4', 'D4', 'E4', 'G4', 'A4']:
    f = f'Aerophones/Edge-blown Aerophones/Baroque Tenor Recorder/SusVib/TenRecorder_SusVib_{n}_rr1_Main.wav'
    if os.path.exists(os.path.join(V, f)): x = load(os.path.join(V, f)); save('flute' + n, trim(x, 2.6, .5), 'VCSL: ' + f, note=pitch(x))
# voices: one singer, several takes of every vowel. Women: the same vowels sung higher by a smaller throat
M = 'data/voices/martin/voyels/exports/mono/'
for v, takes in {'a': ['', '-4'], 'e': ['-2', '-4'], 'o': ['', '-3'], 'ou': ['-2', '-4']}.items():
    for n, t in enumerate(takes):
        f = f'{M}_-{v}-c3{t}.wav'; p = os.path.join(src, 'voice', f); o = 'vocobox/human-voice-dataset: ' + f
        x = load(p); save(f'man_{v}{n}', trim(x, 1.15, .22, .01), o, note=pitch(x))
        up = lambda half, throat=1: load(p, f'rubberband=pitch={2 ** (half / 12)}:formant=preserved:pitchq=quality,asetrate={int(SR * throat)},aresample={SR}')
        x = up(8, 1.17); save(f'woman_{v}{n}', trim(x, 1.1, .2, .01), o + ' (raised)', note=pitch(x))
        if n: continue # high notes, so that no voice has to be sped up much
        x = up(5); save(f'man_{v}h', trim(x, 1.15, .22, .01), o + ' (raised)', note=pitch(x)); x = up(13, 1.17); save(f'woman_{v}h', trim(x, 1.1, .2, .01), o + ' (raised)', note=pitch(x))
# wolves, fire, water: freesound.org, Creative Commons 0. number: who recorded it
FIELD = {500646: 'betchkal, a lone wolf at Cooper Creek, Wrangell-St. Elias National Park', 519592: 'Nivatius, wolves of Yellowstone, National Park Service sound library', 472401: 'growling wolf, "21_Lobo_gruñendo"', 414767: 'samarobryn, fire crackling in a fireplace', 730299: 'HECKFRICKER, a stream close by, Vancouver Island', 819935: 'gentle rain on hogweed, Keighley'}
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
json.dump(index, open(os.path.join(out, 'index.json'), 'w'), indent=1)
print(len(index), 'sounds,', sum(os.path.getsize(os.path.join(out, n + '.mp3')) for n in index) // 1024, 'KB')
