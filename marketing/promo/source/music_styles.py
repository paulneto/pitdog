# Alternative soundtracks for the PitDog promo, on the same 120 BPM grid as the film
# (hits at 10.0 s logo, 32.0 s pit board, 65–67 s skins on the beat, 67.0 s outro).
# Usage: python3 music_styles.py <trailer|rock|countdown> taps.json out.wav
import json, sys, wave
import numpy as np
from scipy.signal import lfilter, fftconvolve

STYLE, TAPS, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
SR = 44100; DUR = 76.0; N = int(SR * DUR); BEAT = 0.5; BAR = 2.0
rng = np.random.default_rng(11)
L = np.zeros(N); R = np.zeros(N); VL = np.zeros(N); VR = np.zeros(N)   # dry + reverb send

def add(sig, at, gain=1.0, pan=0.0, verb=0.0):
    i = int(at * SR)
    if i >= N or i < 0: return
    s = sig[: N - i] * gain; gl, gr = np.sqrt(0.5 * (1 - pan)), np.sqrt(0.5 * (1 + pan))
    L[i:i + len(s)] += s * gl; R[i:i + len(s)] += s * gr
    if verb: VL[i:i + len(s)] += s * gl * verb; VR[i:i + len(s)] += s * gr * verb

def lp(x, c):
    if np.ndim(c) == 0:
        a = 1 - np.exp(-2 * np.pi * c / SR); return lfilter([a], [1, a - 1], x)
    a = 1 - np.exp(-2 * np.pi * np.asarray(c) / SR); y = np.empty_like(x); s = 0.0
    for i in range(len(x)): s += a[i] * (x[i] - s); y[i] = s
    return y
def hp(x, c): return x - lp(x, c)
def bp(x, lo, hi): return hp(lp(x, hi), lo)
def env(n, a=0.002, d=0.2):
    t = np.arange(n) / SR; e = np.exp(-t / d); k = int(a * SR)
    if k: e[:k] *= np.linspace(0, 1, k)
    return e
def note(m): return 440 * 2 ** ((m - 69) / 12)
def saw(f, n, det=0.0):
    t = np.arange(n) / SR; ds = [-det, 0, det] if det else [0]
    return sum(2 * ((f * (1 + d) * t) % 1) - 1 for d in ds) / len(ds)

# ---------- instruments ----------
def kick(big=False, tight=False):
    n = int(SR * (0.9 if big else 0.4)); t = np.arange(n) / SR
    f = 48 + (150 if big else 110) * np.exp(-t / (0.03 if not tight else 0.02))
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / (0.35 if big else (0.12 if tight else 0.2)))
    s += 0.3 * rng.standard_normal(n) * np.exp(-t / 0.003)
    return np.tanh(s * 1.8)
def snare(big=False):
    n = int(SR * (0.6 if big else 0.25)); t = np.arange(n) / SR
    tone = np.sin(2 * np.pi * 185 * t) * np.exp(-t / 0.05)
    nz = bp(rng.standard_normal(n), 1200, 8000) * np.exp(-t / (0.16 if big else 0.07))
    return np.tanh((tone * 0.7 + nz) * 1.4)
def tom(f0=90, d=0.45):
    n = int(SR * d * 1.5); t = np.arange(n) / SR
    f = f0 * (1 + 0.6 * np.exp(-t / 0.05))
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / d) + 0.25 * lp(rng.standard_normal(n), 900) * np.exp(-t / 0.05)
    return np.tanh(s * 1.5)
def hat(d=0.02):
    n = int(SR * max(0.05, d * 4)); return hp(rng.standard_normal(n), 8000) * env(n, 0.0005, d)
def tick(f=3200):
    n = int(SR * 0.03); t = np.arange(n) / SR; return np.sin(2 * np.pi * f * t) * np.exp(-t / 0.004)
def click():
    n = int(SR * 0.04); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * 1800 * t) * 0.6 + hp(rng.standard_normal(n), 3000) * 0.4) * np.exp(-t / 0.006)
def whoosh(d=0.6, up=True):
    n = int(SR * d); x = rng.standard_normal(n); t = np.arange(n) / SR
    c = (300 + 5000 * (t / d) ** 2) if up else (5000 - 4700 * (t / d) ** 0.5)
    return (lp(x, c) - lp(x, c * 0.3)) * np.sin(np.pi * np.clip(t / d, 0, 1)) ** 2
def braam(root=33, d=2.4):
    n = int(SR * d); t = np.arange(n) / SR
    s = sum(saw(note(m), n, 0.006) for m in (root, root + 7, root + 12, root + 19)) / 4
    s = np.tanh(lp(s, 150 + 2200 * np.exp(-t / 0.5)) * 2.5)
    return s * np.minimum(1, t / 0.02) * np.exp(-t / 1.1)
def impact():
    n = int(SR * 2.5); t = np.arange(n) / SR; out = np.zeros(n); k = kick(True); out[:len(k)] += k * 1.2
    out += lp(rng.standard_normal(n), 2500) * np.exp(-t / 0.5) * 0.45 + np.sin(2 * np.pi * 36 * t) * np.exp(-t / 0.9) * 0.7
    return out
def pad(ch, d, cut=1200, att=0.3):
    n = int(SR * d); t = np.arange(n) / SR; s = sum(saw(note(m), n, 0.005) for m in ch) / len(ch)
    return lp(s, cut) * np.minimum(1, t / att) * np.minimum(1, (d - t) / 0.3)
def string_pulse(ch, d=BAR, div=8, octave=0, cut=2200):
    """pulsing 'strings' ostinato: soft-attack saws on every 1/div bar"""
    out = np.zeros(int(SR * d)); step = d / div; pat = [0, 0, 1, 0, 2, 0, 1, 0, 0, 0, 1, 0, 2, 1, 0, 2]
    for k in range(div):
        m = ch[pat[k % 16]] + octave; n = int(SR * step * 0.95); t = np.arange(n) / SR
        s = saw(note(m), n, 0.004) * np.minimum(1, t / 0.015) * np.exp(-t / (step * 1.2))
        out[int(k * step * SR):int(k * step * SR) + n] += s
    return lp(out, cut)
def dist_bass(root, d=BAR, div=8, cut=900):
    out = np.zeros(int(SR * d)); step = d / div
    for k in range(div):
        n = int(SR * step * 0.9); s = (saw(note(root), n) + 0.5 * saw(note(root - 12), n)) * env(n, 0.002, step * 0.9)
        out[int(k * step * SR):int(k * step * SR) + n] += s
    return lp(np.tanh(lp(out, cut) * 3), 1400)
def power_chord(root, d, mute=False):
    n = int(SR * d); t = np.arange(n) / SR
    s = sum(saw(note(m), n, 0.003) for m in (root + 12, root + 19, root + 24)) / 3
    s = np.tanh(lp(s, 3000) * 6) * 0.5
    s = lp(s, 1400 if mute else 3200)
    e = np.exp(-t / (0.09 if mute else 1.2)) * np.minimum(1, t / 0.004)
    return s * e

# ---------- shared opening (0–14 s) and outro (67–76 s) ----------
def opening(style):
    dn = int(SR * 10); dt = np.arange(dn) / SR
    drone = lp(saw(note(33), dn, 0.003) + 0.5 * saw(note(45), dn, 0.004), 160 + 400 * (dt / 10) ** 2)
    add(drone * np.minimum(1, dt) * (dt < 9.9), 0, 0.35)
    for s in [0, 1, 2, 3]:
        if style == 'rock': add(power_chord(33, 0.9) * 1.4, s, 0.7); add(kick(True)[: int(SR * .6)], s, 0.7)
        else: add(braam(33, 0.95), s, 0.55, verb=0.4); add(tom(70, 0.4), s, 0.6, verb=0.3)
    if style == 'countdown':
        for k in range(16): add(tick(), 4 + k * 0.25, 0.3 if k % 2 == 0 else 0.15, 0.3 if k % 2 else -0.3)
        for k in range(4): add(kick(tight=True), 4 + k, 0.6); add(kick(tight=True), 4 + k + 0.25, 0.35)
    elif style == 'trailer':
        for k in range(8): add(string_pulse([57, 60, 64], BEAT, 4), 4 + k * BEAT, 0.12 + k * 0.012)
        add(tom(80), 4, 0.5, verb=0.3); add(tom(80), 6, 0.5, verb=0.3)
    else:
        for k in range(16): add(dist_bass(33, BEAT / 2, 1) * (0.4 + k / 32), 4 + k * 0.25, 0.4)
        add(snare(), 5, 0.4); add(snare(), 7, 0.45)
    rn = int(SR * 2); rt = np.arange(rn) / SR
    riser = lp(rng.standard_normal(rn), 400 + 9000 * (rt / 2) ** 2) * (rt / 2) ** 1.5 + 0.3 * saw(note(57) * (1 + rt / 2), rn) * (rt / 2) ** 2
    add(riser, 8.0, 0.45)
    for k in range(16):
        tt = 8 + 1.9 * (1 - (1 - k / 16) ** 1.6)
        add(tom(110 - k * 2, 0.15) if style != 'rock' else snare(), tt, 0.25 + 0.35 * k / 16)
    add(impact(), 10.0, 1.0); add(braam(33, 3.5), 10.0, 0.55, verb=0.5)
    add(pad([57, 60, 64], 4, 800), 10.0, 0.3, verb=0.3)
    add(tom(60, 0.6), 12.0, 0.6, verb=0.4); add(whoosh(1.0), 13.0, 0.3)
    return riser

def outro(riser):
    add(riser[int(SR * 1.0):], 66.0, 0.4)
    add(impact(), 67.0, 1.0); add(braam(33, 4), 67.0, 0.55, verb=0.5)
    tail = pad([57, 60, 64], 8.5, 1000) + 0.5 * pad([45, 52, 57], 8.5, 600); tail *= np.exp(-np.arange(len(tail)) / SR / 3)
    add(tail, 67.0, 0.4, verb=0.3)
    for k in range(12): add(tick(), 68 + k * 0.5, 0.08 * (1 - k / 12), 0.3 if k % 2 else -0.3)

# ---------- the body, 14–67 s, per style ----------
def body(style):
    start, end = 14.0, 65.0; nb = int(round((end - start) / BAR))
    for b in range(nb):
        t0 = start + b * BAR
        if style == 'trailer':
            root, ch = [(45, [57, 60, 64]), (41, [57, 60, 65]), (38, [57, 62, 65]), (40, [56, 59, 64])][b % 4]   # Am F Dm E
            add(string_pulse(ch, BAR, 8), t0, 0.16, verb=0.2)
            add(pad([root + 12, root + 19], BAR, 500, 0.05), t0, 0.22)                                 # low strings
            add(tom(70, 0.5), t0, 0.55, verb=0.3); add(tom(70, 0.5), t0 + 1.25, 0.4, verb=0.3)
            if t0 >= 22:
                add(kick(big=True)[: int(SR * .5)], t0, 0.6); add(snare(True), t0 + 1.0, 0.5, verb=0.5)    # half-time
            if t0 >= 34: add(string_pulse(ch, BAR, 16, 12, 3200), t0, 0.08, 0.3, verb=0.2)
            if t0 >= 34:
                for k in range(8): add(hat(0.015), t0 + k * BEAT / 2, 0.05, -0.3)
            if b % 4 == 3:
                for k, f in enumerate([140, 120, 100, 85]): add(tom(f, 0.25), t0 + 1.5 + k * 0.125, 0.45, verb=0.3)
            if t0 >= 46: add(pad(ch, BAR, 1600), t0, 0.12, verb=0.3)
        elif style == 'rock':
            root = [33, 29, 36, 31][b % 4]                                                               # A F C G
            add(dist_bass(root), t0, 0.32)
            chorus = t0 >= 34
            if chorus: add(power_chord(root, BAR * 0.98), t0, 0.32, -0.25); add(power_chord(root, BAR * 0.98), t0 + 0.012, 0.32, 0.25)
            else:
                for k in range(8): add(power_chord(root, BEAT / 2, mute=True), t0 + k * BEAT / 2, 0.3, -0.2 if k % 2 else 0.2)
            for k in [0, 1.5, 2.5] if t0 >= 22 else [0, 2]: add(kick(tight=True), t0 + k * BEAT, 0.8)
            if t0 >= 22:
                add(snare(), t0 + BEAT, 0.55, verb=0.15); add(snare(), t0 + 3 * BEAT, 0.55, verb=0.15)
                for k in range(8): add(hat(0.02), t0 + k * BEAT / 2, 0.09 if k % 2 == 0 else 0.05, 0.25)
            if b % 4 == 3 and t0 >= 22:
                for k in range(4): add(snare(), t0 + 1.5 + k * 0.125, 0.25 + k * 0.08)
        else:  # countdown
            root, ch = [(45, [57, 60, 64]), (41, [57, 60, 65]), (48, [55, 60, 64]), (40, [56, 59, 64])][b % 4]
            for k in range(8): add(tick(3200 if k % 2 == 0 else 2600), t0 + k * BEAT / 2, 0.22 if k % 2 == 0 else 0.12, 0.3 if k % 2 else -0.3)
            for k in range(4):
                add(kick(tight=True), t0 + k * BEAT, 0.7);
                n = int(SR * BEAT * 0.8); tt = np.arange(n) / SR
                add(np.sin(2 * np.pi * note(root - 12) * tt) * np.minimum(1, tt / 0.03) * np.exp(-tt / 0.25), t0 + k * BEAT + 0.08, 0.5)  # ducked sub
            add(pad(ch, BAR, 700), t0, 0.12, verb=0.25)
            if t0 >= 22: add(kick(tight=True), t0 + 0.25, 0.4); add(kick(tight=True), t0 + 1.25, 0.4)       # heartbeat
            if t0 >= 34:
                add(tom(80, 0.4), t0 + 1.0, 0.45, verb=0.3); add(tom(80, 0.4), t0 + 1.75, 0.3, verb=0.3)
                for k in range(16): add(hat(0.012), t0 + k * BEAT / 4, 0.04, 0.2)
            if t0 >= 46: add(string_pulse(ch, BAR, 16, 12, 2600), t0, 0.07, verb=0.2)
    # skins montage (63–67): a hit on every cut
    for k in range(4):
        tt = 65 + k * 0.5
        if style == 'rock': add(power_chord([33, 29, 36, 31][k // 2 % 4], 0.45), tt, 0.5); add(kick(tight=True), tt, 0.8); add(snare(), tt + 0.25, 0.35)
        else: add(tom(100 - k * 4, 0.3), tt, 0.6, verb=0.35); add(braam(33 if k % 2 == 0 else 36, 0.45), tt, 0.3)
    add(impact()[: int(SR * 1.2)], 65.0, 0.5)

riser = opening(STYLE); body(STYLE); outro(riser)
for tt in [14.0, 22.0, 34.2, 46.0, 52.0, 58.0, 62.0]: add(whoosh(0.5), tt - 0.35, 0.28)
add(impact()[: int(SR * 0.6)], 32.0, 0.55)
for tt in json.load(open(TAPS)): add(click(), tt, 0.35, 0.15)

# ---------- master: reverb bus, glue, fade ----------
ir_n = int(SR * 2.2); it = np.arange(ir_n) / SR
irl = rng.standard_normal(ir_n) * np.exp(-it / 0.55); irr = rng.standard_normal(ir_n) * np.exp(-it / 0.55)
irl = lp(irl, 5000); irr = lp(irr, 5000); irl /= np.sqrt((irl ** 2).sum()); irr /= np.sqrt((irr ** 2).sum())
L += fftconvolve(VL, irl)[:N] * 0.6; R += fftconvolve(VR, irr)[:N] * 0.6
mix = np.stack([hp(L, 25), hp(R, 25)], 1)
mix /= np.max(np.abs(mix)) + 1e-9
mix = np.tanh(mix * 1.8) / np.tanh(1.8)
fade = np.ones(N); fn = int(SR * 1.5); fade[-fn:] = np.linspace(1, 0, fn); fade[:int(SR * .05)] = np.linspace(0, 1, int(SR * .05))
mix *= fade[:, None] * 0.89
with wave.open(OUT, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
print('wrote', OUT)
