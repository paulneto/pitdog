# "Countdown", acoustic take: modelled orchestral instruments instead of synth waves.
# Plucked cello (Karplus-Strong), bowed string ensemble (vibrato, bow noise, body resonances), timpani, orchestral bass
# drum, a mechanical stopwatch tick, sparse piano, low brass and a hall reverb. Same 120 BPM grid as the film.
# Usage: python3 music_acoustic.py taps.json out.wav
import json, sys, wave
import numpy as np
from scipy.signal import lfilter, fftconvolve

TAPS, OUT = sys.argv[1], sys.argv[2]
SR = 44100; DUR = 76.0; N = int(SR * DUR); BEAT = 0.5; BAR = 2.0
rng = np.random.default_rng(23)
L = np.zeros(N); R = np.zeros(N); VL = np.zeros(N); VR = np.zeros(N)

def add(sig, at, gain=1.0, pan=0.0, verb=0.25):
    i = int(at * SR)
    if i >= N or i < 0: return
    s = sig[: N - i] * gain; gl, gr = np.sqrt(0.5 * (1 - pan)), np.sqrt(0.5 * (1 + pan))
    L[i:i + len(s)] += s * gl; R[i:i + len(s)] += s * gr
    VL[i:i + len(s)] += s * gl * verb; VR[i:i + len(s)] += s * gr * verb

def lp(x, c): a = 1 - np.exp(-2 * np.pi * c / SR); return lfilter([a], [1, a - 1], x)
def hp(x, c): return x - lp(x, c)
def reson(x, f, q=8):            # 2-pole resonator (body / formant)
    w = 2 * np.pi * f / SR; r = np.exp(-w / (2 * q)); return lfilter([1 - r], [1, -2 * r * np.cos(w), r * r], x)
def note(m): return 440 * 2 ** ((m - 69) / 12)
T = lambda n: np.arange(n) / SR

# ---------- instruments ----------
def pluck(m, d=0.6, bright=0.5, decay=0.996):
    """Karplus-Strong string: a burst of noise in a tuned, damped delay loop (cello/bass pizzicato)."""
    f = note(m); D = SR / f; Di = int(D); n = int(SR * d)
    x = np.zeros(n); burst = lp(rng.standard_normal(Di), 800 + 4000 * bright); x[:Di] = burst
    a = np.zeros(Di + 2); a[0] = 1; a[Di] = -decay * 0.5; a[Di + 1] = -decay * 0.5
    y = lfilter([1], a, x)
    y = reson(y, 220, 3) * 0.6 + y * 0.6                       # wooden body
    return y * np.minimum(1, (d - T(n)) / 0.05).clip(0) / (np.max(np.abs(y)) + 1e-9)
def bowed(m, d, att=0.25, vib=5.3, voices=4, bright=1800):
    """A small string section: detuned saw voices with their own vibrato, bow noise and body formants."""
    n = int(SR * d); t = T(n); out = np.zeros(n)
    for v in range(voices):
        det = 1 + (v - voices / 2) * 0.0025; ph0 = rng.random()
        vb = 1 + 0.0045 * np.sin(2 * np.pi * (vib + v * 0.23) * t + rng.random() * 6) * np.minimum(1, t / 0.5)
        f = note(m) * det * vb; ph = (np.cumsum(f) / SR + ph0) % 1
        out += 2 * ph - 1
    out /= voices
    out = lp(out, bright) + 0.04 * lp(hp(rng.standard_normal(n), 1500), 5000)      # bow hiss
    body = reson(out, 280, 4) + reson(out, 700, 5) * 0.6 + reson(out, 1500, 6) * 0.3
    e = np.minimum(1, t / att) * np.minimum(1, ((d - t) / 0.25).clip(0))
    return (body * 0.5 + out * 0.5) * e
def timpani(m=33, d=1.6, hard=1.0):
    n = int(SR * d); t = T(n); f = note(m)
    s = sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t / (dd * d)) for r, a, dd in [(1, 1, .45), (1.5, .5, .3), (1.98, .35, .22), (2.44, .2, .15), (2.9, .12, .1)])
    s *= 1 + 0.02 * np.exp(-t / 0.05)
    s += hard * 0.5 * lp(rng.standard_normal(n), 1500) * np.exp(-t / 0.02)
    return s * 0.7
def bass_drum(d=1.8):
    n = int(SR * d); t = T(n); f = 42 + 25 * np.exp(-t / 0.08)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.6) + 0.35 * lp(rng.standard_normal(n), 400) * np.exp(-t / 0.15)
    return s
def frame_drum(d=0.5):          # low, soft taiko-ish hit for the heartbeat
    n = int(SR * d); t = T(n); f = 70 + 30 * np.exp(-t / 0.03)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.14) + 0.25 * lp(rng.standard_normal(n), 700) * np.exp(-t / 0.02)
def stopwatch(hi=True):         # mechanical tick: a short knock plus a tiny metal ping
    n = int(SR * 0.08); t = T(n)
    knock = reson(rng.standard_normal(n), 2200 if hi else 1700, 6) * np.exp(-t / 0.004)
    ping = np.sin(2 * np.pi * (5200 if hi else 4600) * t) * np.exp(-t / 0.012) * 0.3
    return (knock / (np.max(np.abs(knock)) + 1e-9) + ping) * 0.8
def piano(m, d=3.0, vel=0.8):
    n = int(SR * d); t = T(n); f = note(m); B = 0.0004; s = np.zeros(n)
    for k in range(1, 12):
        fk = f * k * np.sqrt(1 + B * k * k)
        if fk > SR / 2.2: break
        s += (vel ** (k * 0.4)) / k * np.sin(2 * np.pi * fk * t + rng.random()) * np.exp(-t * (0.6 + k * 0.35))
    s += 0.15 * lp(rng.standard_normal(n), 3000) * np.exp(-t / 0.01)                 # hammer
    return s * np.minimum(1, t / 0.002)
def brass(ms, d, swell=0.6):
    n = int(SR * d); t = T(n); out = np.zeros(n)
    for m in ms:
        for v in range(3):
            f = note(m) * (1 + (v - 1) * 0.003) * (1 + 0.003 * np.sin(2 * np.pi * 4.8 * t + v))
            ph = np.cumsum(f) / SR % 1; out += 2 * ph - 1
    out /= 3 * len(ms)
    cut = 150 + 1600 * np.minimum(1, t / swell) * np.exp(-np.maximum(0, t - swell) / 1.2)
    y = np.zeros(n)                                                   # opening low-pass (lip buzz brightening)
    for i0 in range(0, n, 2048):
        y[i0:i0 + 2048] = lp(out[i0:i0 + 2048], float(cut[i0]))
    y = np.tanh(y * 2.2)
    return y * np.minimum(1, t / 0.08) * np.minimum(1, ((d - t) / 0.4).clip(0))
def click():
    n = int(SR * 0.04); t = T(n)
    return (np.sin(2 * np.pi * 1800 * t) * 0.6 + hp(rng.standard_normal(n), 3000) * 0.4) * np.exp(-t / 0.006)
def air(d=0.6):                 # soft whoosh: breathy air, not a synth sweep
    n = int(SR * d); t = T(n); x = lp(hp(rng.standard_normal(n), 300), 3000)
    return x * np.sin(np.pi * np.clip(t / d, 0, 1)) ** 2
def cymbal_swell(d=2.0):
    n = int(SR * d); t = T(n); x = hp(rng.standard_normal(n), 3000)
    return x * (t / d) ** 2.5 * 0.5

# A minor: Am F Dm E (harmonic minor turn at the end of each phrase)
PROG = [(45, [57, 60, 64]), (41, [57, 60, 65]), (38, [57, 62, 65]), (40, [56, 59, 64])]

# ---------- 0–14 s: cold open ----------
add(bowed(33, 10, att=1.5, bright=600, voices=5) * (T(int(SR * 10)) < 9.85), 0, 0.5, verb=0.3)     # basses, low A
add(bowed(45, 10, att=2.5, bright=900, voices=5) * (T(int(SR * 10)) < 9.85), 0, 0.25, verb=0.3)
for s in [0, 1, 2, 3]: add(timpani(33, 1.2), s, 0.8, verb=0.4); add(bass_drum(1.0), s, 0.5, verb=0.4)
for k in range(16): add(stopwatch(k % 2 == 0), 4 + k * 0.25, 0.32 if k % 2 == 0 else 0.18, 0.3 if k % 2 else -0.3, verb=0.1)
for k in range(4): add(frame_drum(), 4 + k, 0.7); add(frame_drum(), 4 + k + 0.25, 0.4)
add(piano(81, 3.5, 0.6), 4.0, 0.22, 0.2, verb=0.5); add(piano(76, 3.0, 0.5), 6.0, 0.2, -0.2, verb=0.5)
# 8–10: timpani roll crescendo + string tremolo rising into the logo
for k in range(40):
    tt = 8 + k * 0.0475; add(timpani(33, 0.4, 0.6), tt, 0.1 + 0.5 * (k / 40) ** 2, (k % 2 - .5) * .4, verb=0.3)
trem_n = int(SR * 2); tt_ = T(trem_n)
add(bowed(57, 2, att=1.6, bright=2500) * (0.6 + 0.4 * np.sin(2 * np.pi * 12 * tt_)), 8.0, 0.25, verb=0.4)
add(cymbal_swell(2.0), 8.0, 0.6, verb=0.4)
# 10: the hit
add(bass_drum(2.5), 10.0, 1.0, verb=0.6); add(timpani(33, 2.5), 10.0, 0.9, verb=0.6)
add(brass([33, 40, 45], 3.6, 0.25), 10.0, 0.7, verb=0.6)
add(bowed(57, 4, att=0.4) + bowed(60, 4, att=0.4) + bowed(64, 4, att=0.4), 10.0, 0.12, verb=0.5)
add(timpani(33, 1.0), 12.0, 0.6, verb=0.5); add(air(1.0), 13.0, 0.25)

# ---------- 14–63 s: the countdown ----------
start, end = 14.0, 63.0; nb = int(round((end - start) / BAR))
for b in range(nb):
    t0 = start + b * BAR; root, ch = PROG[b % 4]
    for k in range(8): add(stopwatch(k % 2 == 0), t0 + k * BEAT / 2, 0.26 if k % 2 == 0 else 0.13, 0.3 if k % 2 else -0.3, verb=0.08)
    # pizzicato ostinato: root, fifth, octave pattern on 8ths
    pat = [0, 0, 7, 0, 12, 0, 7, 0]
    for k, iv in enumerate(pat): add(pluck(root + iv - 12 + 12, 0.45, 0.4 + 0.2 * (k == 0)), t0 + k * BEAT / 2, 0.30 if k % 2 == 0 else 0.2, -0.25, verb=0.2)
    add(bowed(root - 12, BAR * 1.02, att=0.3, bright=700, voices=5), t0, 0.32, verb=0.25)     # basses sustain
    if t0 >= 22:
        add(frame_drum(), t0, 0.8); add(frame_drum(), t0 + 0.25, 0.45)                       # heartbeat
        add(frame_drum(), t0 + 1.0, 0.7); add(frame_drum(), t0 + 1.25, 0.4)
    if t0 >= 22: add(bowed(ch[0], BAR * 1.02, att=0.6) + bowed(ch[1], BAR * 1.02, att=0.6) * .8, t0, 0.11, 0.2, verb=0.4)  # violas/cellos
    if t0 >= 34:
        add(timpani(33 if b % 2 == 0 else 28, 1.0), t0, 0.5, verb=0.4); add(timpani(33, 0.6, .7), t0 + 1.5, 0.35, verb=0.4)
        for k in range(8): add(pluck(ch[k % 3] + 12, 0.3, 0.7, 0.993), t0 + k * BEAT / 2 + BEAT / 4, 0.12, 0.35, verb=0.3)   # high pizz offbeats
    if t0 >= 46:
        add(bowed(ch[2] + 12, BAR * 1.02, att=0.5, bright=3000), t0, 0.08, -0.3, verb=0.5)      # violins on top
        if b % 2 == 0: add(piano(ch[0] + 24, 2.5, 0.6), t0, 0.15, 0.3, verb=0.6)
    if b % 4 == 3 and t0 >= 22:
        for k in range(6): add(timpani(33, 0.3, 0.5), t0 + 1.25 + k * 0.125, 0.2 + k * 0.06, verb=0.3)
# skins montage 63–67: timpani + brass stab on every cut
for k in range(8):
    tt = 63 + k * 0.5; add(timpani(33 if k % 2 == 0 else 40, 0.5), tt, 0.7, verb=0.4)
    add(brass([45, 52] if k % 2 == 0 else [48, 55], 0.42, 0.05), tt, 0.35, verb=0.4); add(stopwatch(), tt + 0.25, 0.2)
add(bass_drum(1.5), 63.0, 0.6, verb=0.5)
# 66–67 swell, 67 final hit, tail
add(cymbal_swell(1.0), 66.0, 0.6)
for k in range(20): add(timpani(33, 0.4, 0.6), 66 + k * 0.05, 0.1 + 0.4 * (k / 20) ** 2, verb=0.3)
add(bass_drum(3.0), 67.0, 1.0, verb=0.7); add(timpani(33, 3.0), 67.0, 0.9, verb=0.7)
add(brass([33, 40, 45, 52], 6.0, 0.3), 67.0, 0.6, verb=0.7)
add(bowed(45, 8.5, att=0.3, bright=900) + bowed(52, 8.5, att=0.3) + bowed(57, 8.5, att=0.3) + bowed(60, 8.5, att=0.3) * .7, 67.0, 0.1, verb=0.6)
add(piano(69, 6, 0.7), 68.0, 0.25, verb=0.7); add(piano(76, 6, 0.6), 69.0, 0.18, verb=0.7)
for k in range(12): add(stopwatch(k % 2 == 0), 68 + k * 0.5, 0.15 * (1 - k / 12), 0.3 if k % 2 else -0.3)
# transitions, pit board, taps
for tt in [14.0, 22.0, 34.2, 46.0, 52.0, 58.0]: add(air(0.5), tt - 0.35, 0.22)
add(timpani(33, 1.0), 32.0, 0.7, verb=0.4); add(bass_drum(1.0), 32.0, 0.5)
for tt in json.load(open(TAPS)): add(click(), tt, 0.3, 0.15, verb=0)

# ---------- master: concert hall ----------
ir_n = int(SR * 3.0); it = T(ir_n)
def ir(seed):
    g = np.random.default_rng(seed); x = g.standard_normal(ir_n) * np.exp(-it / 0.75)
    x[: int(SR * 0.02)] = 0; x = lp(x, 4500); return x / np.sqrt((x ** 2).sum())
L += fftconvolve(VL, ir(1))[:N] * 0.9; R += fftconvolve(VR, ir(2))[:N] * 0.9
mix = np.stack([hp(L, 28), hp(R, 28)], 1)
mix /= np.max(np.abs(mix)) + 1e-9
mix = np.tanh(mix * 1.4) / np.tanh(1.4)
fade = np.ones(N); fn = int(SR * 1.5); fade[-fn:] = np.linspace(1, 0, fn); fade[:int(SR * .05)] = np.linspace(0, 1, int(SR * .05))
mix *= fade[:, None] * 0.89
with wave.open(OUT, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
print('wrote', OUT)
