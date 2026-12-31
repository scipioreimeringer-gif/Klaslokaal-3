"""Makes the sounds of the classroom effects (public/legacy/sfx/*.mp3). No paid service and no samples: effects and tunes
are calculated here, voices come from free Piper voices (see README.md in this folder).
Usage: python make.py <folder with the unpacked vits-piper-* voices and sherpa-onnx-whisper-small> [nl,pt]   (needs numpy, scipy, soundfile, sherpa-onnx<2, ffmpeg)"""
import json, os, subprocess, sys, tempfile
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, resample_poly
SR = 44100
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', '..', 'public', 'legacy', 'sfx')
R = np.random.default_rng(7)
LANGS = ['nl', 'pt', 'en', 'es', 'fr', 'de']
VOICE = {'nl': 'nl_NL-pim-medium', 'pt': 'pt_BR-faber-medium', 'en': 'en_US-ljspeech-high', 'es': 'es_ES-davefx-medium', 'fr': 'fr_FR-siwis-medium', 'de': 'de_DE-thorsten-medium'}
# the voice says a few words better when they are written the way they sound
SAY = {}

def T(d): return np.arange(int(d * SR)) / SR
def noise(d): return R.standard_normal(int(d * SR))
def filt(x, lo=None, hi=None, order=2):
    if lo and hi: s = butter(order, [lo, hi], 'band', fs=SR, output='sos')
    elif lo: s = butter(order, lo, 'high', fs=SR, output='sos')
    else: s = butter(order, hi, 'low', fs=SR, output='sos')
    return sosfilt(s, x)
def env(n, a, d):                       # quick attack, exponential decay
    t = np.arange(n) / SR; return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d)
def ad(d, a=.01, r=.06):                # held note with soft start and end
    n = int(d * SR); e = np.ones(n); i, j = min(n, max(1, int(a * SR))), min(n, max(1, int(r * SR))); e[:i] = np.linspace(0, 1, i); e[-j:] *= np.linspace(1, 0, j); return e
def osc(f):                             # phase from a frequency curve
    return 2 * np.pi * np.cumsum(f) / SR
def mix(d, *parts):
    y = np.zeros(int(d * SR))
    for at, x, g in parts:
        i = int(at * SR); x = np.array(x[:max(0, len(y) - i)]); n = min(len(x) // 4, int(.06 * SR))
        if n: x[-n:] *= np.linspace(1, 0, n)   # no click at the end of a part
        y[i:i + len(x)] += x * g
    return y
def room(x, wet=.18, d=.5):             # small natural room
    n = noise(d) * np.exp(-T(d) / (d / 5)); n = filt(n, 300, 6000); n /= np.sqrt((n ** 2).sum())
    from scipy.signal import fftconvolve
    y = fftconvolve(np.concatenate([x, np.zeros(int(d * SR * .7))]), n); return np.concatenate([x, np.zeros(len(y) - len(x))]) + wet * y
def hz(m): return 440 * 2 ** ((m - 69) / 12)

# ---- instruments
def bell(m, d=1.2, bright=1.):
    t = T(d); f = hz(m); return sum(a * np.sin(2 * np.pi * f * k * t) * np.exp(-t / (d * q)) for k, a, q in [(1, 1, .3), (2, .5 * bright, .2), (3.01, .3 * bright, .12), (4.2, .18 * bright, .07), (5.4, .1 * bright, .05)]) * np.minimum(1, t / .002)
def marimba(m, d=.5):
    t = T(d); f = hz(m); return (np.sin(2 * np.pi * f * t) * np.exp(-t / .13) + .35 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t / .035)) * np.minimum(1, t / .002)
def pluck(m, d=1., bright=.5):          # Karplus-Strong string
    p = int(round(SR / hz(m))); b = R.uniform(-1, 1, p); b = filt(b, hi=2500 + 7000 * bright, order=1); n = int(d * SR); y = np.zeros(n + p + 1); y[:p] = b
    for i in range(p, n, p - 1):        # block by block: each block only needs the one before
        e = min(i + p - 1, n); y[i:e] = .4985 * (y[i - p:e - p] + y[i - p + 1:e - p + 1])
    return y[:n] * ad(d, .001, .05)
def saw(m, d, det=.0, vib=0., n=14):
    t = T(d); f = hz(m) * (1 + det) * (1 + vib * np.sin(2 * np.pi * 5.5 * t) * np.minimum(1, t / .25)); ph = osc(f); N = min(n, int(9000 / hz(m))); return sum(np.sin(k * ph) / k for k in range(1, N + 1)) * .6
def brass(m, d):
    x = saw(m, d, 0, .004) + .6 * saw(m, d, .003, .004); e = ad(d, .035, .09); b = filt(x, hi=1100); c = filt(x, hi=4200); t = T(d); w = np.minimum(1, t / .06) * (.55 + .45 * np.exp(-t / .25)); return (b * (1 - w) + c * w) * e * .7
def accordion(m, d):
    x = saw(m, d, 0) + .8 * saw(m, d, .006) + .7 * saw(m, d, -.006) + .3 * saw(m + 12, d, .002); return filt(filt(x, hi=4500), 180) * ad(d, .025, .05) * .42
def organ(m, d):                        # street organ pipes
    t = T(d); f = hz(m); tr = 1 + .12 * np.sin(2 * np.pi * 6.5 * t); x = sum(a * np.sin(2 * np.pi * f * k * t + k) for k, a in [(1, 1), (2, .45), (3, .4), (4, .12), (5, .15)]) + .05 * filt(noise(d), f, min(f * 3, 15000)); return x * tr * ad(d, .015, .04) * .5
def clar(m, d):
    t = T(d); ph = osc(np.full(len(t), hz(m))); return sum(np.sin(k * ph) / k for k in (1, 3, 5, 7) if k * hz(m) < 9000) * ad(d, .02, .04) * .7
def tuba(m, d): return filt(saw(m, d), hi=520) * ad(d, .02, .08) * 1.1
def kick(f=60, d=.4): t = T(d); return np.sin(osc(f * (1 + 1.6 * np.exp(-t / .025)))) * np.exp(-t / (d / 3.2))
def snare(d=.18): return (filt(noise(d), 1200, 9000) * .5 + .5 * np.sin(2 * np.pi * 190 * T(d))) * env(int(d * SR), .001, d / 4)
def clap(d=.16, f=1300, q=1.):
    x = filt(noise(d), f * .6, f * 2.2); n = len(x); e = env(n, .0008, .028 * q)
    for k in (.008, .017): i = int(k * SR); e[i:] += .7 * env(n - i, .0008, .02 * q)
    return x * e
def cym(d=1.6): return filt(noise(d), 4500) * env(int(d * SR), .002, d / 4) * .6
def tick(f=2400): return filt(noise(.03), f * .8, f * 1.3) * env(int(.03 * SR), .0005, .006) * 2 + np.sin(2 * np.pi * f * T(.03)) * env(int(.03 * SR), .0005, .008)
def sweep(a, b, d, p=1.): u = np.linspace(0, 1, int(d * SR)) ** p; return np.sin(osc(a * (b / a) ** u))
def boom(d=1.1): return filt(noise(d), hi=420) * env(int(d * SR), .002, d / 5) * 2.2 + kick(48, d) * .8 + filt(noise(d), 1500) * env(int(d * SR), .001, .04) * .5
def crackle(d, n):
    y = np.zeros(int(d * SR))
    for at in np.sort(R.uniform(0, d - .03, n)): c = filt(noise(.02), R.uniform(1800, 5000)) * env(int(.02 * SR), .0004, .004); i = int(at * SR); y[i:i + len(c)] += c * R.uniform(.2, 1) * (1 - .7 * at / d)
    return y
def crowd(d, people=26):
    y = np.zeros(int((d + .3) * SR)); one = [clap(.14, R.uniform(900, 2100), R.uniform(.7, 1.3)) for _ in range(40)]
    for p in range(people):
        at = R.uniform(0, .35); per = R.uniform(.19, .29); g = R.uniform(.25, 1); c = one[p % 40]
        while at < d: i = int(at * SR); y[i:i + len(c)] += c * g; at += per * R.uniform(.92, 1.08)
    n = len(y); t = np.arange(n) / SR; return y * np.minimum(1, t / .3) * np.clip((d + .2 - t) / 1.1, 0, 1)
def chirp(): # one cricket: pulses at 4.6 kHz
    y = np.zeros(int(.42 * SR))
    for k in range(3):
        d = .085; t = T(d); x = np.sin(2 * np.pi * 4600 * t) * (.5 + .5 * np.sin(2 * np.pi * 62 * t)) * np.sin(np.pi * t / d); i = int(k * .125 * SR); y[i:i + len(x)] += x
    return y

# ---- effects (times follow the animations in public/legacy/index.html)
def quack(d=.2, f=310):
    t = T(d); ph = osc(f * (1.12 - .35 * t / d)); x = sum(np.sin(k * ph) * w for k, w in zip(range(1, 24), [.5, .6, .8, 1, 1, .8, .5, .4, .5, .6, .5, .3] + [.15] * 11)); return filt(x, 500, 3600) * ad(d, .012, .06) * (1 + .4 * np.sin(2 * np.pi * 48 * t)) * .3
def rooster():
    out = []
    for d, a, b, c in [(.16, 520, 640, 600), (.13, 600, 700, 650), (.2, 650, 760, 720), (.85, 700, 960, 520)]:
        n = int(d * SR); u = np.linspace(0, 1, n); f = np.interp(u, [0, .3, 1], [a, b, c]) * (1 + .012 * np.sin(2 * np.pi * 27 * u * d)); ph = osc(f)
        x = sum(np.sin(k * ph) * w for k, w in [(1, .5), (2, 1), (3, .8), (4, .5), (5, .35), (6, .2)]) + .12 * filt(noise(d), 1200, 5000); out += [filt(x, 450, 5200) * ad(d, .02, min(.25, d / 3)) * .4, np.zeros(int(.045 * SR))]
    return np.concatenate(out)
def trombone():
    out = []
    for m, d in [(58, .34), (57, .34), (56, .34), (55, 1.15)]:
        t = T(d); w = .5 + .5 * np.sin(2 * np.pi * (5 if d > 1 else 1 / d) * t - np.pi / 2); f = hz(m) * (1 + (.018 * np.sin(2 * np.pi * 5 * t) if d > 1 else 0)) * (1 - .05 * np.maximum(0, t - .5)); ph = osc(f); x = sum(np.sin(k * ph) / k ** .8 for k in range(1, 18)); x = filt(x, hi=500) * (1 - w) + filt(x, hi=2100) * w; out += [x * ad(d, .03, .1 if d < 1 else .4) * .5, np.zeros(int(.03 * SR))]
    return np.concatenate(out)
def drumroll():
    y = np.zeros(int(3.4 * SR)); at = 0
    while at < 2.0: s = snare(.12); i = int(at * SR); y[i:i + len(s)] += s * (.18 + .6 * (at / 2) ** 1.6) * R.uniform(.85, 1.1); at += .043
    return y + mix(3.4, (2.05, snare(.3), 1), (2.05, kick(62, .5), 1), (2.05, cym(1.3), .9))
def fireworks():
    p = []
    for i in range(9):
        t0 = i * .33 + .07; p += [(t0, sweep(700, 2600, .6, .7) * ad(.6, .1, .2), .07), (t0 + .7, boom(R.uniform(.7, 1.1)), R.uniform(.45, .8)), (t0 + .85, crackle(.8, 45), .35)]
    return mix(4.8, *p)
def rocket():
    d = 1.9; u = np.linspace(0, 1, int(d * SR)); n = noise(d); return (filt(n, hi=500) * (1 - u) + filt(n, 500, 3500) * u) * np.minimum(1, u / .08) * (1 - u) ** .5 * 1.1 + sweep(90, 700, d, 1.4) * .2 * (1 - u)
def blow(d=.9): u = np.linspace(0, 1, int(d * SR)); f = 330 * (1 - .45 * u ** 1.5); x = sum(np.sin(k * osc(f)) / k for k in range(1, 12)); return filt(x, 350, 2600) * ad(d, .03, .25) * (1 - .6 * u) * (1 + .3 * np.sin(2 * np.pi * 31 * u * d))
FX = {
 'party': lambda: mix(1.7, (0, boom(.35), .7), (.02, crackle(.9, 70), .5), (.1, sweep(500, 1500, .22) * ad(.22), .12)),
 'fire': lambda: mix(1.8, (0, filt(noise(1.1), 200, 1500) * np.sin(np.pi * np.linspace(0, 1, int(1.1 * SR))) ** 2, 1), (.3, crackle(1.4, 60), .5)),
 'check': lambda: mix(1.3, (.08, bell(76, .7), .6), (.2, bell(83, 1.05), .7)),
 'warn': lambda: mix(1.2, (0, marimba(72), .9), (.16, marimba(67), .9), (.42, marimba(72), .9), (.58, marimba(67), .9)),
 'applause': lambda: crowd(3.4),
 'eyes': lambda: mix(.8, (0, sweep(380, 900, .13) * ad(.13, .01, .05), .7), (.24, sweep(480, 1150, .15) * ad(.15, .01, .06), .7)),
 'tip': lambda: mix(1.6, *[(i * .045, bell(m, .8, .6), .3) for i, m in enumerate((72, 76, 79, 84))], (.2, bell(91, 1.3), .5)),
 'fireworks': fireworks,
 'important': lambda: mix(1.6, (0, kick(70, .6), 1), (0, bell(60, 1.5), .6), (.02, bell(67, 1.4), .4)),
 'wait': lambda: mix(2.1, *[(k * .5, tick(2300 if k % 2 == 0 else 1700), .8) for k in range(4)]),
 'retry': lambda: mix(1.2, (0, filt(noise(.35), 700, 3500) * np.linspace(0, 1, int(.35 * SR)) ** 2, .5), (.36, marimba(67), .8), (.52, marimba(74), .9)),
 'understood': lambda: mix(1.3, *[(i * .09, marimba(m, .6), .8) for i, m in enumerate((67, 71, 74, 79))]),
 'trophy': lambda: mix(2.2, *[(i * .06, kick(75, .3), .35 + i * .08) for i in range(6)], (.38, kick(65, .7), 1), (.38, cym(1.7), .8)),
 'hundred': lambda: mix(1.7, (.29, kick(55, .5), 1.2), (.29, clap(.2, 500), .8), (.42, bell(84, 1.1), .5)),
 'rocket': rocket,
 'wow': lambda: mix(2, (0, sweep(200, 1200, .3, 2) * ad(.3, .05, .02), .25), (.31, boom(1.4), 1.1), (.4, crackle(1.2, 50), .4)),
 'heart': lambda: mix(2.3, *[(i * .055, pluck(m, 1.3, .3), .5) for i, m in enumerate((60, 64, 67, 71, 72, 76, 79, 83, 84))], (1.2, kick(55, .25), .7), (1.42, kick(50, .3), .6)),
 'meh': lambda: mix(1.2, (.1, blow(), .8)),
 'crickets': lambda: mix(5, *[(.6 + i * .9, chirp(), .6) for i in range(5)], *[(.25 + i * 1.3, chirp(), .16) for i in range(4)]),
 'slowclap': lambda: mix(4.4, *[(.35 + k * .9, room(clap(.2, 1150, 1.3), .5, .5), 1) for k in range(5)]),
 'snail': lambda: mix(3.2, *[(k * .72, tuba(m, .5), .7) for k, m in enumerate((43, 48, 43, 48))], *[(k * .72 + .36, filt(noise(.14), 500, 1500) * np.sin(np.pi * np.linspace(0, 1, int(.14 * SR))), .35) for k in range(4)]),
 'coffee': lambda: mix(2.4, (0, filt(noise(1.3), 500, 2200) * ad(1.3, .15, .3) * (1 + .5 * np.sin(osc(np.linspace(9, 16, int(1.3 * SR))))), .35), (1.45, bell(96, .6, .8), .35), (1.68, bell(95, .6, .8), .3), (1.88, bell(96, .5, .8), .3)),
 'rooster': rooster,
 'duck': lambda: mix(1.5, (.05, quack(.2, 320), 1), (.36, quack(.17, 300), .9), (.8, quack(.24, 330), 1)),
 'drum': drumroll,
 'trombone': trombone,
}

# ---- one short tune per language, in the sound of its music (own melodies)
def seq(inst, notes, beat, gap=.92):   # notes: (beat, midi or chord, length)
    out = []
    for b, m, l in notes:
        for k in (m if isinstance(m, tuple) else (m,)): out.append((b * beat, inst(k, l * beat * gap), 1.0 / (len(m) ** .6 if isinstance(m, tuple) else 1)))
    return mix(max(b + l for b, _, l in notes) * beat + .5, *out)
def add(*xs): n = max(len(x) for x, _ in xs); return sum(np.pad(x, (0, n - len(x))) * g for x, g in xs)
def tune(l):
    if l == 'nl':   # street organ with little bells
        b = .17; mel = [(0, 79, 1), (1, 76, 1), (2, 79, 1), (3, 84, 1.5), (4.5, 83, .5), (5, 81, 1), (6, 79, 1), (7, 83, 1), (8, 84, 3)]
        return add((seq(organ, mel, b), .6), (seq(organ, [(0, 48, 1), (1, (60, 64), 1), (2, (60, 64), 1), (3, 53, 1), (4, (60, 65), 1), (5, (60, 65), 1), (6, 55, 1), (7, (59, 65), 1), (8, (48, 60, 64, 67), 3)], b), .5), (seq(lambda m, d: bell(m + 12, .7), mel, b), .12))
    if l == 'pt':   # samba: surdo, tamborim, cavaquinho and whistle
        s = .115; d = mix(2.5, *[(i * s, filt(noise(.05), 6000) * env(int(.05 * SR), .001, .015), .35 if i % 4 else .6) for i in range(16)], *[(i * s, clap(.06, 2600, .5), .55) for i in (0, 2, 3, 5, 7, 9, 10, 12, 14)], *[(i * s, kick(62 if i % 8 else 52, .4), 1.) for i in (4, 12)], *[(i * s, kick(78, .3), .5) for i in (0, 8)], (16 * s, kick(55, .5), 1.1), (16 * s, clap(.1, 2600), .8))
        c = mix(2.6, *[((i + k * .06) * s, pluck(m, .35 if i < 16 else .8, .9), .5) for i, ch in [(0, (74, 79, 83, 86)), (3, (74, 79, 83, 86)), (6, (76, 79, 84, 88)), (8, (76, 79, 84, 88)), (11, (74, 78, 81, 84)), (14, (74, 78, 81, 86)), (16, (74, 79, 83, 91))] for k, m in enumerate(ch)])
        w = mix(2.4, *[(i * s, (np.sin(2 * np.pi * 2350 * T(q)) * (.6 + .4 * np.sin(2 * np.pi * 38 * T(q)))) * ad(q, .01, .03), .16) for i, q in ((0, .09), (1.3, .09), (2.6, .2))]); return add((d, .7), (c, .8), (w, 1))
    if l == 'en':   # brass band fanfare with drums
        b = .15; return add((seq(brass, [(0, 67, .7), (1, 67, .5), (1.5, 67, .5), (2, 72, 1.5), (3.5, 67, .5), (4, 72, 1), (5, 76, 1), (6, 79, 4)], b), .55), (seq(brass, [(2, (60, 64), 1.5), (4, (60, 64), 1), (5, (60, 67), 1), (6, (48, 60, 64, 72), 4)], b), .45), (mix(2.2, *[(k * b, snare(), .5) for k in (0, 1, 1.5, 2, 3, 3.5, 4, 5)], (6 * b, cym(1.2), .6), (6 * b, kick(60, .5), .8)), .6))
    if l == 'es':   # flamenco guitar, palmas and castanets
        def ras(at, ch, d=.45): return [(at + k * .013, pluck(m, d, .75), .55) for k, m in enumerate(ch)]
        b = .2; g = mix(2.7, *ras(0, (45, 52, 57, 60, 64, 69)), *ras(b, (57, 60, 64, 69), .2), *ras(1.5 * b, (57, 60, 64, 69), .2), *ras(2 * b, (43, 50, 55, 59, 67, 71)), *ras(3 * b, (55, 59, 67, 71), .2), *ras(3.5 * b, (55, 59, 67, 71), .2), *ras(4 * b, (41, 48, 57, 60, 65, 69)), *ras(5 * b, (57, 60, 65, 69), .2), *ras(5.5 * b, (57, 60, 65, 69), .2), *ras(6 * b, (40, 47, 52, 56, 59, 64, 76), 1.3), *[((6 + i * .33) * b, pluck(m, .5, .8), .4) for i, m in enumerate((77, 76, 74, 76))])
        p = mix(2.5, *[(k * b, clap(.12, 1500), .6) for k in (.5, 1.5, 2.5, 3.5, 4.5, 5.5, 6)], *[((k + j * .12) * b, tick(2100), .35) for k in (1, 3, 5) for j in range(4)]); return add((g, 1), (p, .7))
    if l == 'fr':   # accordion waltz
        b = .19; return add((seq(accordion, [(0, 76, 1), (1, 77, .5), (1.5, 76, .5), (2, 72, 1), (3, 74, 1), (4, 71, 1), (5, 74, 1), (6, 72, .5), (6.5, 76, .5), (7, 81, 3)], b, .97), .8), (seq(accordion, [(0, 45, .8), (1, (57, 60, 64), .5), (2, (57, 60, 64), .5), (3, 40, .8), (4, (56, 59, 62), .5), (5, (56, 59, 62), .5), (6, 40, .8), (7, (45, 57, 60, 64), 3)], b), .5))
    b = .14                              # German: brass band polka, tuba and clarinet
    return add((seq(clar, [(0, 77, 1), (1, 81, .5), (1.5, 81, .5), (2, 79, 1), (3, 82, .5), (3.5, 82, .5), (4, 81, .5), (4.5, 79, .5), (5, 77, .5), (5.5, 76, .5), (6, 77, 1), (8, 89, .8)], b), .4), (seq(accordion, [(1, (65, 69, 72), .5), (3, (64, 70, 72), .5), (5, (65, 69, 72), .5), (6, (65, 69, 72), .7), (8, (65, 69, 72, 77), .8)], b), .6), (seq(tuba, [(0, 41, .9), (2, 36, .9), (4, 41, .9), (6, 41, .8), (7, 36, .8), (8, 41, 1)], b), .9), (mix(1.8, *[(k * b, snare(.08), .3) for k in (1, 3, 5)], (8 * b, cym(.7), .5), (8 * b, kick(), .6)), .7))

def save(name, x, peak=.8, rms=None, br='56k'):
    x = np.asarray(x, float); x = x[:np.where(np.abs(x) > .002 * np.abs(x).max())[0][-1] + 1]
    if rms:                              # equal loudness, softly limited
        a = np.abs(x) > .02 * np.abs(x).max(); x = x * rms / np.sqrt((x[a] ** 2).mean()); x = np.tanh(x * 1.1) / 1.1
    if not rms or np.abs(x).max() > .95: x = x * (peak if not rms else .95) / np.abs(x).max()
    k = int(.01 * SR); x[-k:] *= np.linspace(1, 0, k)
    with tempfile.NamedTemporaryFile(suffix='.wav') as f:
        sf.write(f.name, x, SR); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f.name, '-ac', '1', '-b:a', br, '-map_metadata', '-1', os.path.join(OUT, name + '.mp3')], check=True)

def voices(folder, only=LANGS):
    """Every phrase is spoken a few times, a bit slower each time; the free Whisper model picks the clearest one."""
    import difflib, re, sherpa_onnx
    P = json.load(open(os.path.join(HERE, 'phrases.json'), encoding='utf8')); w = os.path.join(folder, 'sherpa-onnx-whisper-small', 'small-'); low = lambda s: re.sub(r'[^\w]', '', s.lower())
    for i, l in enumerate(LANGS):
        if l not in only: continue
        d = os.path.join(folder, 'vits-piper-' + VOICE[l]); vits = sherpa_onnx.OfflineTtsVitsModelConfig(model=f'{d}/{VOICE[l]}.onnx', tokens=f'{d}/tokens.txt', data_dir=f'{d}/espeak-ng-data', noise_scale=.6, noise_scale_w=.7)
        tts = sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(vits=vits, num_threads=1)))
        ear = sherpa_onnx.OfflineRecognizer.from_whisper(encoder=w + 'encoder.int8.onnx', decoder=w + 'decoder.int8.onnx', tokens=w + 'tokens.txt', language=l, num_threads=1)
        for k, row in P.items():
            best = None
            for speed in (.8, .72, .86, .66):
                a = tts.generate(SAY.get((l, k), row[i + 1]), speed=speed); x = resample_poly(np.array(a.samples), SR, a.sample_rate); s = ear.create_stream()
                s.accept_waveform(16000, np.concatenate([np.zeros(6000), resample_poly(np.array(a.samples), 16000, a.sample_rate), np.zeros(12000)]).astype(np.float32)); ear.decode_stream(s)
                q = difflib.SequenceMatcher(None, low(s.result.text), low(row[i + 1])).ratio()
                if best is None or q > best[0]: best = (q, x, s.result.text)
                if q > .95: break
            q, x, heard = best; on = np.where(np.abs(x) > .02 * np.abs(x).max())[0]; x = np.concatenate([x[max(0, on[0] - 400):on[-1] + 2500], np.zeros(800)])
            if q < .8: print(l, k, round(q, 2), '|', row[i + 1], '|', heard, flush=True)
            save(f'{l}-{k}', filt(x, 90), rms=.17, br='48k')

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for k, f in FX.items(): save('fx-' + k, room(f(), .1, .35) if k not in ('crickets', 'slowclap') else f(), rms=.05 if k == 'crickets' else .11)
    for l in LANGS: save('tune-' + l, room(tune(l), .22, .6), rms=.16, br='64k')
    if len(sys.argv) > 1: voices(*sys.argv[1:2], sys.argv[2].split(',') if len(sys.argv) > 2 else LANGS)
