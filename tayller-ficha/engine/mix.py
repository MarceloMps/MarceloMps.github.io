"""Synth music bed + SFX for the Tayller pilot test, mixed under voice.mp3 -> mix_raw.wav"""
import numpy as np, subprocess, wave
SR = 48000; DUR = 35.6; N = int(DUR * SR); rng = np.random.default_rng(3)
t = np.arange(N) / SR

def load_voice():
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", "voice.mp3", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout
    v = np.frombuffer(raw, np.float32).copy(); out = np.zeros(N, np.float32); out[:min(N, len(v))] = v[:N]; return out
def place(buf, sig, t0, g=1.0):
    i = int(t0 * SR); j = min(N, i + len(sig))
    if 0 <= i < N: buf[i:j] += sig[:j - i] * g
def lp(x, fc):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X *= 1 / (1 + (f / fc) ** 4); return np.fft.irfft(X, len(x)).astype(np.float32)
def hp(x, fc):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X *= 1 - 1 / (1 + (f / fc) ** 4); return np.fft.irfft(X, len(x)).astype(np.float32)
midi = lambda m: 440 * 2 ** ((m - 69) / 12)
def note(m, d, kind="pluck", a=0.005):
    n = int(d * SR); tt = np.arange(n) / SR; fr = midi(m)
    if kind == "pluck":
        s = np.sin(2 * np.pi * fr * tt) + 0.35 * np.sin(4 * np.pi * fr * tt) + 0.12 * np.sin(6 * np.pi * fr * tt); e = np.exp(-tt / 0.18)
    elif kind == "bass":
        s = np.sin(2 * np.pi * fr * tt) + 0.2 * np.sin(4 * np.pi * fr * tt); e = np.exp(-tt / 0.35)
    elif kind == "pad":
        s = sum(np.sin(2 * np.pi * fr * (1 + dt) * tt) for dt in (-0.004, 0, 0.005)) / 3; e = np.minimum(1, tt / 0.4) * np.minimum(1, (d - tt) / 0.5)
    elif kind == "brass":
        ph = 2 * np.pi * fr * tt; s = sum(((ph * k) % (2 * np.pi) / np.pi - 1) / k for k in (1, 1.003)) * 0.5; e = np.minimum(1, tt / 0.25) * np.minimum(1, (d - tt) / 0.4)
    return (s * e * np.minimum(1, tt / a)).astype(np.float32)

mus = np.zeros(N, np.float32)
bpm = 104; beat = 60 / bpm
# A: playful (0 - 20.6 s): C F G C pizzicato
prog = [(48, [60, 64, 67, 72]), (53, [60, 65, 69, 72]), (55, [62, 67, 71, 74]), (48, [60, 64, 67, 72])]
bar = 0; tb = 0.25
while tb < 20.4:
    root, ch = prog[bar % 4]
    place(mus, note(root - 12, beat * 1.8, "bass"), tb, 0.5); place(mus, note(root - 5, beat * 1.8, "bass"), tb + 2 * beat, 0.4)
    pat = [0, 2, 1, 3, 2, 1, 3, 2]
    for k, i in enumerate(pat):
        place(mus, note(ch[i] + (12 if k % 4 == 3 else 0), beat * 0.6), tb + k * beat / 2, 0.16)
    bar += 1; tb += 4 * beat
# B: serious (20.6 - 31.2): A minor pad + low pulse
for k, (m, d) in enumerate([(57, 3.5), (53, 3.5), (52, 3.6)]):
    t0 = 20.62 + k * 3.5
    for x in (m - 12, m - 5, m, m + 3 if k != 2 else m + 4): place(mus, note(x, d, "pad"), t0, 0.07)
for k in range(int(10.6 / (beat / 2))):
    place(mus, note(33, 0.25, "bass"), 20.62 + k * beat / 2, 0.35 * (0.6 + 0.4 * (k % 2 == 0)) * min(1, 0.4 + k / 20))
# C: heroic (31.2 - end): brass swell F - G - C
for m, t0, d in [(53, 31.22, 1.4), (55, 32.62, 1.3), (60, 33.9, 1.7)]:
    for x in (m - 12, m, m + 4 if m != 55 else m + 4, m + 7): place(mus, note(x, d, "brass"), t0, 0.06)
    place(mus, note(m - 24, d, "bass"), t0, 0.5)
mus = lp(mus, 5000)

sfx = np.zeros(N, np.float32)
def whoosh(d=0.45, up=True):
    n = int(d * SR); x = rng.standard_normal(n).astype(np.float32); tt = np.arange(n) / n
    env = np.sin(np.pi * tt) ** 2; y = lp(x * env, 1800) * 0.9; return hp(y, 250)
def pop():
    n = int(0.35 * SR); tt = np.arange(n) / SR; f = 220 + 900 * np.exp(-tt / 0.04)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt / 0.09); nz = rng.standard_normal(n) * np.exp(-tt / 0.02) * 0.5
    return (s + nz).astype(np.float32)
def boing(f0=300):
    n = int(0.4 * SR); tt = np.arange(n) / SR; f = f0 * (1 + 0.5 * np.sin(2 * np.pi * 9 * tt) * np.exp(-tt / 0.15))
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt / 0.14)).astype(np.float32)
def boom():
    n = int(2.4 * SR); tt = np.arange(n) / SR; f = 38 + 60 * np.exp(-tt / 0.12)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt / 0.7); nz = lp(rng.standard_normal(n).astype(np.float32), 400) * np.exp(-tt / 0.9) * 2.5
    return (s + nz).astype(np.float32)
def chime():
    out = np.zeros(int(1.6 * SR), np.float32)
    for k, m in enumerate([84, 88, 91, 96]):
        s = note(m, 1.2, "pluck"); out[int(k * 0.07 * SR):int(k * 0.07 * SR) + len(s)] += s * 0.5
    return out
for c in [4.85, 6.95, 12.5, 15.8, 20.62, 24.1, 29.22, 31.22]: place(sfx, whoosh(), c - 0.22, 0.35)
place(sfx, chime(), 0.05, 0.25)
place(sfx, pop(), 9.69, 0.9); place(sfx, chime(), 9.75, 0.2)
for tw, f0 in [(12.69, 520), (13.55, 600), (14.48, 680)]: place(sfx, boing(f0), tw, 0.35)
place(sfx, pop(), 18.96, 0.9)
for k in range(5): place(sfx, boing(180 - k * 15), 21.1 + k * 0.6, 0.18)  # growing
place(sfx, boom(), 26.95, 0.9)
place(sfx, whoosh(1.2), 29.3, 0.25)  # vertigo swell

voice = load_voice()
vpk = np.percentile(np.abs(voice[np.abs(voice) > 1e-3]), 99) if np.any(np.abs(voice) > 1e-3) else 1
voice = voice / vpk * 0.8
# duck music under the voice
K = int(0.25 * SR); cs = np.concatenate([[0], np.cumsum(np.abs(voice))]); idx = np.clip(np.arange(N) + K // 2, 0, N); idx0 = np.clip(np.arange(N) - K // 2, 0, N); env = (cs[idx] - cs[idx0]) / K
duck = 1 - 0.45 * np.clip(env / (env.max() * 0.35), 0, 1)
mix = voice + mus * duck * 0.55 + sfx * 0.5
mix = mix / max(1e-6, np.abs(mix).max()) * 0.92
with wave.open("mix_raw.wav", "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
print("ok", DUR)
