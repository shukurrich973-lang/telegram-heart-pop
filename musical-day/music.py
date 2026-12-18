"""Synthesize the instrumental track for "My Musical Day" (208 s, 120 BPM).

Layout (bars of 2 s): intro bars 0-3, twelve 8-bar scenes (bars 4-99), outro bars 100-103.
Scenes 11-12 are a soft lullaby (music box + pad, no drums).
"""
import wave
import numpy as np

SR = 44100
BPM = 120
BEAT = 60 / BPM            # 0.5 s
BAR = 4 * BEAT             # 2 s
TOTAL = 208.0
N = int(SR * TOTAL)

L = np.zeros(N)
R = np.zeros(N)
rng = np.random.default_rng(7)


def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def add(sig, start, pan=0.0, gain=1.0):
    i = int(start * SR)
    if i >= N:
        return
    sig = sig[: N - i] * gain
    L[i:i + len(sig)] += sig * (1 - max(pan, 0))
    R[i:i + len(sig)] += sig * (1 + min(pan, 0))


def tt(dur):
    return np.arange(int(dur * SR)) / SR


def mallet(m, dur=1.4):
    t = tt(dur)
    f = hz(m)
    s = np.sin(2 * np.pi * f * t) * np.exp(-t * 5)
    s += 0.35 * np.sin(2 * np.pi * 4 * f * t) * np.exp(-t * 14)
    s += 0.15 * np.sin(2 * np.pi * 10 * f * t) * np.exp(-t * 30)
    a = np.minimum(1, t / 0.004)
    return s * a


def musicbox(m, dur=2.2):
    t = tt(dur)
    f = hz(m)
    s = np.sin(2 * np.pi * f * t) * np.exp(-t * 2.2)
    s += 0.25 * np.sin(2 * np.pi * 3 * f * t) * np.exp(-t * 5)
    s += 0.1 * np.sin(2 * np.pi * 5.4 * f * t) * np.exp(-t * 9)
    return s * np.minimum(1, t / 0.003)


def pluck(m, dur=0.9):
    t = tt(dur)
    f = hz(m)
    s = np.zeros_like(t)
    for k in range(1, 7):
        s += (1 / k) * np.sin(2 * np.pi * k * f * t) * np.exp(-t * (3 + 2.2 * k))
    return s * np.minimum(1, t / 0.002)


def bass(m, dur=0.45):
    t = tt(dur)
    f = hz(m)
    s = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * 2 * f * t)
    env = np.minimum(1, t / 0.01) * np.exp(-t * 4)
    return s * env


def pad(ms, dur):
    t = tt(dur)
    s = np.zeros_like(t)
    for m in ms:
        f = hz(m)
        s += np.sin(2 * np.pi * f * t) + 0.2 * np.sin(2 * np.pi * 2 * f * t + 0.3)
    env = np.minimum(1, t / 0.6) * np.minimum(1, (dur - t) / 0.6)
    return s * env / len(ms)


def kick():
    t = tt(0.25)
    f = 50 + 90 * np.exp(-t * 30)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-t * 14)


def clap():
    t = tt(0.15)
    n = rng.standard_normal(len(t))
    n = np.diff(np.concatenate([[0], n]))
    return n * np.exp(-t * 28) * 0.5


def hat():
    t = tt(0.05)
    n = rng.standard_normal(len(t))
    n = np.diff(np.diff(np.concatenate([[0, 0], n])))
    return n * np.exp(-t * 90) * 0.12


# Melody phrases: (midi, beats); each phrase = 8 beats = one sung line.
P1 = [(60, 1), (64, 1), (67, 1), (64, 1), (65, 1), (69, 1), (67, 2)]
P2 = [(65, 1), (64, 1), (62, 1), (60, 1), (62, 1), (64, 1), (62, 2)]
P3 = [(60, 1), (64, 1), (67, 1), (72, 1), (71, 1), (69, 1), (67, 2)]
P4 = [(65, 1), (67, 1), (64, 1), (62, 1), (60, 4)]
VERSE = [P1, P2, P3, P4]

C, F, G = 48, 53, 55
PROG = [C, F, C, G, C, F, G, C]


def triad(root):
    return [root + 12, root + 16, root + 19]


def phrase(p, start, inst, gain, shift=0):
    t = start
    for m, b in p:
        add(inst(m + shift), t, gain=gain)
        t += b * BEAT


def band_bar(root, start, drums=True):
    ch = triad(root)
    # ukulele-ish strum: down on 1, 3; up on the "and" of 2 and 4
    for beat_off, g in [(0, 1.0), (1.5, 0.6), (2, 0.9), (3.5, 0.6)]:
        for j, m in enumerate(ch):
            add(pluck(m), start + beat_off * BEAT + j * 0.012, pan=-0.3, gain=0.10 * g)
    add(bass(root - 12), start, gain=0.35)
    add(bass(root - 12 + 7), start + 2 * BEAT, gain=0.3)
    if drums:
        for b in range(4):
            if b in (0, 2):
                add(kick(), start + b * BEAT, gain=0.45)
            else:
                add(clap(), start + b * BEAT, gain=0.35)
        for e in range(8):
            add(hat(), start + e * BEAT / 2, pan=0.4, gain=1.0)


def lullaby_bar(root, start):
    add(pad(triad(root), BAR + 0.6), start, gain=0.10)
    add(musicbox(root), start, gain=0.12)


# Intro: 4 bars, band + melody P1, P4
for i in range(4):
    band_bar(PROG[[0, 1, 6, 7][i]], i * BAR, drums=i > 0)
phrase(P1, 0, mallet, 0.22)
phrase(P4, 2 * BAR, mallet, 0.22)

# Scenes
for s in range(12):
    s0 = 8 + s * 16
    lull = s >= 10
    for b in range(8):
        root = PROG[b]
        if lull:
            lullaby_bar(root, s0 + b * BAR)
        else:
            band_bar(root, s0 + b * BAR, drums=True)
    for k, p in enumerate(VERSE):
        if lull:
            phrase(p, s0 + k * 2 * BAR, musicbox, 0.22, shift=12)
        else:
            phrase(p, s0 + k * 2 * BAR, mallet, 0.26)
            # light harmony a third below on the 2nd half of each scene
            if k >= 2:
                phrase(p, s0 + k * 2 * BAR, mallet, 0.07, shift=-5)

# Outro: music box P4 then final C chord, fading
o0 = 200
for b, root in enumerate([F, G, C, C]):
    add(pad(triad(root), BAR + 0.6), o0 + b * BAR, gain=0.09 * (1 - b * 0.2))
phrase(P4, o0, musicbox, 0.2, shift=12)
for m in [72, 76, 79, 84]:
    add(musicbox(m, 3.0), o0 + 4 * BEAT + (m - 72) * 0.03, gain=0.08)

# Master: fade in/out, normalize
mix = np.stack([L, R], axis=1)
fade = np.ones(N)
fi = int(0.05 * SR)
fade[:fi] = np.linspace(0, 1, fi)
fo = int(3 * SR)
fade[-fo:] = np.linspace(1, 0, fo)
mix *= fade[:, None]
mix /= np.max(np.abs(mix)) / 0.89
pcm = (mix * 32767).astype(np.int16)

with wave.open("music.wav", "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())
print("wrote music.wav", TOTAL, "s")
