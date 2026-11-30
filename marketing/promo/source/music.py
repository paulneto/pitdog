# Soundtrack for the PitDog promo: 120 BPM, A minor, synthesised from scratch (no samples, no licences).
# Cold open (ticking clock + slams) → riser → impact on the logo → driving groove → final hit → tail.
import json, sys, wave
import numpy as np
from scipy.signal import lfilter

SR = 44100; DUR = 76.0; N = int(SR * DUR); BEAT = 0.5; BAR = 2.0
rng = np.random.default_rng(7)
L = np.zeros(N); R = np.zeros(N)
t_all = np.arange(N) / SR

def add(sig, at, gain=1.0, pan=0.0):
    i = int(at * SR)
    if i >= N: return
    s = sig[: N - i] * gain
    L[i:i + len(s)] += s * np.sqrt(0.5 * (1 - pan)) * 1.414 / 1.414
    R[i:i + len(s)] += s * np.sqrt(0.5 * (1 + pan)) * 1.414 / 1.414

def env(n, a=0.002, d=0.2):
    t = np.arange(n) / SR; e = np.exp(-t / d); k = int(a * SR)
    if k > 0: e[:k] *= np.linspace(0, 1, k)
    return e

def lp(x, cutoff):            # one-pole low-pass (cutoff may be an array)
    if np.ndim(cutoff) == 0:
        a = 1 - np.exp(-2 * np.pi * cutoff / SR); return lfilter([a], [1, a - 1], x)
    c = np.broadcast_to(np.asarray(cutoff, float), x.shape)
    a = 1 - np.exp(-2 * np.pi * c / SR); y = np.empty_like(x); s = 0.0
    for i in range(len(x)):
        s += a[i] * (x[i] - s); y[i] = s
    return y

def hp(x, cutoff): return x - lp(x, cutoff)

def saw(f, n, detune=0.0):
    t = np.arange(n) / SR; out = np.zeros(n)
    for d in ([-detune, 0, detune] if detune else [0]):
        ph = (f * (1 + d) * t) % 1.0; out += 2 * ph - 1
    return out / (3 if detune else 1)

def kick(big=False):
    n = int(SR * (0.9 if big else 0.45)); t = np.arange(n) / SR
    f = 45 + (160 if big else 120) * np.exp(-t / 0.035)
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = np.sin(ph) * np.exp(-t / (0.35 if big else 0.18))
    s += 0.25 * rng.standard_normal(n) * np.exp(-t / 0.004)
    return np.tanh(s * 1.6)

def hat(open_=False):
    n = int(SR * (0.25 if open_ else 0.05)); x = hp(rng.standard_normal(n), 7000)
    return x * env(n, 0.0005, 0.08 if open_ else 0.015)

def clap():
    n = int(SR * 0.3); x = hp(lp(rng.standard_normal(n), 3500), 900); e = np.zeros(n)
    for k, off in enumerate([0, 0.01, 0.021]):
        i = int(off * SR); e[i:] += np.exp(-np.arange(n - i) / SR / (0.012 if k < 2 else 0.12))
    return x * e * 0.6

def tick():
    n = int(SR * 0.03); t = np.arange(n) / SR
    return np.sin(2 * np.pi * 3200 * t) * np.exp(-t / 0.004)

def click():
    n = int(SR * 0.04); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * 1800 * t) * 0.6 + hp(rng.standard_normal(n), 3000) * 0.4) * np.exp(-t / 0.006)

def whoosh(d=0.6, up=True):
    n = int(SR * d); x = rng.standard_normal(n); t = np.arange(n) / SR
    c = (300 + 5000 * (t / d) ** 2) if up else (5000 - 4700 * (t / d) ** 0.5)
    y = lp(x, c) - lp(x, c * 0.3)
    e = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 2
    return y * e

def impact():
    n = int(SR * 2.5); t = np.arange(n) / SR
    s = kick(True); out = np.zeros(n); out[:len(s)] += s * 1.2
    out += lp(rng.standard_normal(n), 2500) * np.exp(-t / 0.5) * 0.5          # crash wash
    out += np.sin(2 * np.pi * 36 * t) * np.exp(-t / 0.9) * 0.7               # sub drop
    return out

def note(m): return 440 * 2 ** ((m - 69) / 12)

# --- chords: Am F C G (one bar each), bass roots ---
PROG = [(45, [57, 60, 64]), (41, [57, 60, 65]), (48, [55, 60, 64]), (43, [55, 59, 62])]

def pad_chord(ch, d, cut=1400):
    n = int(SR * d); s = sum(saw(note(m), n, 0.004) for m in ch) / 3
    t = np.arange(n) / SR; e = np.minimum(1, t / 0.25) * np.minimum(1, (d - t) / 0.3)
    return lp(s, cut) * e

def bass_bar(root, d=BAR, cut=700):
    out = np.zeros(int(SR * d)); step = BEAT / 4
    for k in range(16):
        if k % 4 == 0: continue                         # leave room for the kick (side-chain feel)
        m = root + (12 if k in (6, 14) else 0)
        n = int(SR * step * 0.9); s = saw(note(m), n) * env(n, 0.002, 0.09)
        i = int(k * step * SR); out[i:i + n] += s
    return lp(out, cut)

def arp_bar(ch, d=BAR):
    out = np.zeros(int(SR * d)); step = BEAT / 4; seq = [0, 1, 2, 1, 2, 0, 2, 1] * 2
    for k, j in enumerate(seq):
        m = ch[j] + 12; n = int(SR * step * 0.8); t = np.arange(n) / SR
        s = (np.sign(np.sin(2 * np.pi * note(m) * t)) * 0.5 + np.sin(2 * np.pi * note(m) * 2 * t) * 0.3) * env(n, 0.001, 0.07)
        i = int(k * step * SR); out[i:i + n] += s
    return lp(out, 3500)

# ---------- arrangement ----------
# 0–8 s: drone, slams on the words, a ticking clock under "every pit stop is a decision"
drone_n = int(SR * 10); dt = np.arange(drone_n) / SR
drone = lp(saw(note(33), drone_n, 0.003) + 0.5 * saw(note(45), drone_n, 0.004), 180 + 500 * (dt / 10) ** 2)
drone *= np.minimum(1, dt / 1.0) * np.where(dt > 9.9, 0, 1)
add(drone, 0, 0.35)
for s in [0, 1, 2, 3]: add(impact()[: int(SR * 0.9)], s, 0.55); add(whoosh(0.25, False), s, 0.25)
for k in range(32):
    tt = 4 + k * 0.125
    add(tick(), tt, 0.25 if k % 4 == 0 else 0.1, 0.3 if k % 2 else -0.3)
for k in range(8): add(kick(), 4 + k * 0.5, 0.55)
# 8–10 s: riser + snare roll, cut, impact on the logo
rn = int(SR * 2.0); rt = np.arange(rn) / SR
riser = lp(rng.standard_normal(rn), 400 + 9000 * (rt / 2) ** 2) * (rt / 2) ** 1.5
riser += 0.3 * saw(note(57) * (1 + rt / 2), rn) * (rt / 2) ** 2
add(riser, 8.0, 0.5)
for k in range(16):
    tt = 8 + 1.9 * (1 - (1 - k / 16) ** 1.6)
    add(clap(), tt, 0.25 + 0.4 * k / 16)
add(impact(), 10.0, 1.0)
# 10–14 s: logo, pad swell with half-time kick
add(pad_chord(PROG[0][1], 4, 900), 10.0, 0.35)
add(kick(), 12.0, 0.7)
add(whoosh(1.0, True), 13.0, 0.35)
# 14–67 s: the groove (Am F C G), building in layers
start, end = 14.0, 67.0
nb = int(round((end - start) / BAR))
for b in range(nb):
    t0 = start + b * BAR; root, ch = PROG[b % 4]
    intens = min(1.0, 0.55 + b * 0.03)
    for k in range(4): add(kick(), t0 + k * BEAT, 0.85)
    for k in range(4): add(hat(True), t0 + k * BEAT + BEAT / 2, 0.16 * intens, 0.2)
    if t0 >= 22: add(clap(), t0 + BEAT, 0.5); add(clap(), t0 + 3 * BEAT, 0.5)
    if t0 >= 22:
        for k in range(16): add(hat(), t0 + k * BEAT / 4, (0.09 if k % 2 else 0.05) * intens, -0.25)
    add(bass_bar(root, cut=500 + 500 * intens), t0, 0.42)
    add(pad_chord(ch, BAR, 800 + 900 * intens), t0, 0.16)
    if t0 >= 34: add(arp_bar(ch), t0, 0.12 if t0 < 46 else 0.15, 0.35 if b % 2 else -0.35)
# skins montage 63–67: a stab on every cut
for k in range(8): add(pad_chord(PROG[k // 2 % 4][1], 0.2, 3000) * 1.5, 63 + k * 0.5, 0.3)
add(impact()[: int(SR * 1.2)], 63.0, 0.5)
# riser into the outro, final hit at 67, tail
add(riser[int(SR * 1.0):], 66.0, 0.45)
add(impact(), 67.0, 1.0)
tail = pad_chord(PROG[0][1], 8.5, 1100) + 0.5 * pad_chord([45, 52, 57], 8.5, 600)
tn = len(tail); tail *= np.exp(-np.arange(tn) / SR / 3.0)
add(tail, 67.0, 0.4)
for k in range(12): add(tick(), 68 + k * 0.5, 0.08 * (1 - k / 12), 0.3 if k % 2 else -0.3)
# scene transitions and taps
for tt in [14.0, 22.0, 34.2, 46.0, 52.0, 58.0]: add(whoosh(0.5, True), tt - 0.35, 0.3, 0.0)
add(impact()[: int(SR * 0.6)], 32.0, 0.55)
taps = json.load(open(sys.argv[1]))
for tt in taps: add(click(), tt, 0.35, 0.15)

# ---------- master ----------
mix = np.stack([L, R], 1)
mix = hp(mix[:, 0], 25)[:, None] * [1, 0] + hp(mix[:, 1], 25)[:, None] * [0, 1]
mix /= np.max(np.abs(mix)) + 1e-9
mix = np.tanh(mix * 1.8) / np.tanh(1.8)
fade = np.ones(N); fn = int(SR * 1.5); fade[-fn:] = np.linspace(1, 0, fn); fi = int(SR * 0.05); fade[:fi] = np.linspace(0, 1, fi)
mix *= fade[:, None] * 0.89
pcm = (mix * 32767).astype(np.int16)
with wave.open(sys.argv[2], 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
print('wrote', sys.argv[2])
