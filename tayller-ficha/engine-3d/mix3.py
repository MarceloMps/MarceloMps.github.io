"""Music bed + game SFX for the 3D pilot, ducked under voice.mp3 -> mix3_raw.wav"""
import numpy as np, subprocess, wave
SR = 48000; DUR = 27.0; N = int(DUR * SR); rng = np.random.default_rng(5)
t = np.arange(N) / SR
midi = lambda m: 440 * 2 ** ((m - 69) / 12)

def load_voice():
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", "voice.mp3", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout
    v = np.frombuffer(raw, np.float32).copy(); out = np.zeros(N, np.float32); out[:min(N, len(v))] = v[:N]; return out
def place(buf, sig, t0, g=1.0):
    i = int(t0 * SR); j = min(N, i + len(sig))
    if 0 <= i < N: buf[i:j] += sig[:j - i] * g
def filt(x, lo=None, hi=None):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    if hi: X *= 1 / (1 + (f / hi) ** 4)
    if lo: X *= 1 - 1 / (1 + (f / lo) ** 4)
    return np.fft.irfft(X, len(x)).astype(np.float32)
def env(n, a=0.005, r=0.2):
    tt = np.arange(n) / SR; return np.minimum(1, tt / max(a, 1e-4)) * np.exp(-tt / r)
def tone(m, d, kind="pluck", a=0.005, r=0.25):
    n = int(d * SR); tt = np.arange(n) / SR; fr = midi(m)
    if kind == "pluck": s = np.sin(2*np.pi*fr*tt) + 0.4*np.sin(4*np.pi*fr*tt) + 0.15*np.sin(6*np.pi*fr*tt)
    elif kind == "bell": s = np.sin(2*np.pi*fr*tt) + 0.5*np.sin(2*np.pi*fr*2.76*tt)*np.exp(-tt*6) + 0.25*np.sin(2*np.pi*fr*5.4*tt)*np.exp(-tt*9)
    elif kind == "saw": s = sum(np.sin(2*np.pi*fr*k*tt)/k for k in range(1, 9)) * 0.6
    elif kind == "bass": s = np.sin(2*np.pi*fr*tt) + 0.3*np.sin(4*np.pi*fr*tt)
    elif kind == "pad":
        s = sum(np.sin(2*np.pi*fr*(1+dt)*tt) for dt in (-0.005, 0, 0.006)) / 3
        return (s * np.minimum(1, tt / 0.6) * np.minimum(1, (d - tt) / 0.6)).astype(np.float32)
    return (s * env(n, a, r)).astype(np.float32)
def noise(d): return rng.standard_normal(int(d * SR)).astype(np.float32)
def whoosh(d=0.35, up=True):
    n = noise(d); tt = np.arange(len(n)) / SR; e = np.sin(np.pi * tt / d) ** 2
    return filt(n * e, lo=600 if up else 300, hi=5000) * 0.5
def boom(d=1.2):
    n = int(d * SR); tt = np.arange(n) / SR; fr = 70 * np.exp(-tt * 3) + 35
    s = np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-tt * 3.5); s += filt(noise(d), hi=900) * np.exp(-tt * 9) * 0.6
    return s.astype(np.float32)
def kick(): n = int(0.25 * SR); tt = np.arange(n) / SR; return (np.sin(2*np.pi*np.cumsum(120*np.exp(-tt*25)+45)/SR) * np.exp(-tt*14)).astype(np.float32)
def hat(): return (filt(noise(0.05), lo=7000) * env(int(0.05*SR), 0.001, 0.015)).astype(np.float32)
def snare(): n = noise(0.18); return (filt(n, lo=1200, hi=8000) * env(len(n), 0.001, 0.05) + tone(62, 0.18, "bass", r=0.05) * 0.3).astype(np.float32)
def boing(): n = int(0.5 * SR); tt = np.arange(n) / SR; fr = 300 + 180 * np.sin(2*np.pi*9*tt) * np.exp(-tt*5); return (np.sin(2*np.pi*np.cumsum(fr)/SR) * np.exp(-tt*5)).astype(np.float32)
def blip(m=84, d=0.08): return tone(m, d, "pluck", r=0.04)
def chirp(f0, f1, d, g=1):
    n = int(d * SR); tt = np.arange(n) / SR; fr = f0 * (f1 / f0) ** (tt / d); return (np.sin(2*np.pi*np.cumsum(fr)/SR) * env(n, 0.003, d/2.5) * g).astype(np.float32)

voice = load_voice()
mus = np.zeros(N, np.float32); sfx = np.zeros(N, np.float32)

# --- forest ambience: wind + birds ---
amb = filt(noise(DUR), lo=150, hi=900) * 0.05 * (1 + 0.5 * np.sin(2*np.pi*0.13*t)); sfx += amb
for tb in np.arange(0.3, DUR, 1.7):
    if 12.0 < tb < 16.5: continue
    for k in range(rng.integers(2, 4)): place(sfx, chirp(2800 + rng.random()*1500, 3800 + rng.random()*1200, 0.07), tb + k * 0.11 + rng.random()*0.3, 0.05)

# --- music ---
# 0-5.9 mysterious pad (A minor add9) + soft bells
for m in (57, 64, 69, 71): place(mus, tone(m, 6.2, "pad"), 0.0, 0.10)
for i, m in enumerate([76, 79, 83, 81, 76, 74, 76, 72]): place(mus, tone(m, 1.2, "bell", r=0.6), 0.6 + i * 0.66, 0.06)
# 5.92 level up jingle
for i, m in enumerate([72, 76, 79, 84, 88]): place(mus, tone(m, 0.4, "pluck", r=0.15), 5.92 + i * 0.06, 0.12)
place(mus, tone(91, 0.9, "bell", r=0.4), 6.24, 0.10)
# 6.7-8.8 comic worry: plucked staccato
for i, m in enumerate([69, 68, 67, 66, 65, 64, 63, 62]): place(mus, tone(m, 0.18, "pluck", r=0.08), 6.75 + i * 0.25, 0.10)
place(mus, chirp(500, 180, 0.4, 0.15), 8.24)
# 8.8-12.2 magic shimmer (cap glow) on F major lydian
for m in (53, 60, 65, 69, 71): place(mus, tone(m, 3.6, "pad"), 8.75, 0.08)
for i in range(16): place(mus, tone([84, 88, 91, 95][i % 4], 0.5, "bell", r=0.25), 8.9 + i * 0.2, 0.035)
# 12.2-14.04 run: drums + bass, 140 bpm
bt = 60 / 140
for i in range(int((14.04 - 12.2) / (bt / 2))):
    tb = 12.2 + i * bt / 2
    place(mus, hat(), tb, 0.25)
    if i % 2 == 0: place(mus, kick(), tb, 0.55)
    if i % 4 == 2: place(mus, snare(), tb, 0.35)
    place(mus, tone([45, 45, 48, 50][(i // 2) % 4], bt / 2, "bass", r=0.12), tb, 0.22)
    place(mus, tone([69, 72, 76, 72][i % 4], bt / 2, "saw", r=0.06), tb, 0.03)
# impact: hard stop
# 16.6-20.4 tension: low drone + heartbeat
place(mus, tone(38, 4.0, "pad"), 16.5, 0.22); place(mus, tone(45, 4.0, "pad"), 16.5, 0.10)
for tb in np.arange(16.7, 18.0, 0.55): place(mus, kick(), tb, 0.35); place(mus, kick(), tb + 0.18, 0.2)
# 19.68 "nível três" sting (minor brass-ish)
for m in (50, 53, 57, 62): place(mus, tone(m, 1.0, "saw", a=0.01, r=0.5), 19.68, 0.07)
# 20.4-23.2 sneaky bicho theme: bass walk + pluck
for i in range(11):
    tb = 20.4 + i * 0.25
    place(mus, tone([43, 46, 47, 50, 43, 46, 47, 50, 43, 42, 41][i], 0.22, "bass", r=0.1), tb, 0.25)
    if i % 2: place(mus, tone([67, 70, 71, 74][(i // 2) % 4], 0.15, "pluck", r=0.06), tb, 0.07)
# 23.2-27 heroic resolve: C - G - Am - F brass + drums
chords = [(48, 55, 60, 64, 67), (43, 55, 59, 62, 67), (45, 57, 60, 64, 69), (41, 53, 57, 60, 65)]
for i, ch in enumerate(chords):
    tb = 23.3 + i * 0.95
    for m in ch: place(mus, tone(m, 1.0, "saw", a=0.02, r=0.6), tb, 0.045)
    place(mus, kick(), tb, 0.5); place(mus, snare(), tb + 0.475, 0.3)
    for k in range(4): place(mus, hat(), tb + k * 0.2375, 0.2)
for m in (60, 64, 67, 72, 76): place(mus, tone(m, 1.6, "saw", a=0.01, r=0.9), 25.25, 0.05)
place(mus, tone(84, 1.5, "bell", r=0.7), 25.25, 0.12)

# --- SFX ---
for tc in [1.25, 3.3, 5.9, 6.7, 8.8, 10.84, 12.2, 13.5, 16.6, 18.0, 20.4, 22.0, 23.2, 25.0]: place(sfx, whoosh(0.3), tc - 0.15, 0.35)
place(sfx, chirp(300, 900, 0.5, 0.25), 0.3)  # eyes opening shimmer
place(sfx, blip(88), 4.88, 0.25); place(sfx, blip(93), 4.95, 0.2)  # life bar
place(sfx, chirp(400, 1600, 0.25, 0.3), 5.9)  # crash zoom
place(sfx, blip(81), 8.3, 0.25); place(sfx, blip(86), 8.38, 0.25); place(sfx, blip(93), 8.46, 0.25)  # quest
place(sfx, tone(96, 1.2, "bell", r=0.5), 11.68, 0.15)  # "lá!" sparkle
for i in range(6): place(sfx, filt(noise(0.06), lo=200, hi=1500) * env(int(0.06*SR), 0.001, 0.02), 12.25 + i * 0.3, 0.6)  # footsteps
place(sfx, boom(1.4), 14.04, 0.9); place(sfx, filt(noise(0.3), lo=80, hi=3000) * env(int(0.3*SR), 0.001, 0.08), 14.04, 0.6)
place(sfx, boing(), 14.25, 0.4)
place(sfx, filt(noise(0.4), lo=200, hi=2500) * env(int(0.4*SR), 0.002, 0.1), 14.45, 0.5)  # land in leaves
for i in range(5): place(sfx, chirp(1400, 1700, 0.12, 0.08), 14.7 + i * 0.35)  # dizzy tweets
place(sfx, chirp(900, 200, 0.35, 0.35), 15.12)  # damage
for tb in np.arange(17.0, 17.96, 0.12): place(sfx, filt(noise(0.1), lo=800, hi=6000) * env(int(0.1*SR), 0.005, 0.04), tb + rng.random()*0.05, 0.25)  # rustle
place(sfx, whoosh(0.45), 17.9, 0.5); place(sfx, boom(0.8), 18.4, 0.6); place(sfx, boing(), 18.42, 0.2)
place(sfx, blip(76), 19.68, 0.25); place(sfx, blip(71), 19.76, 0.25)
place(sfx, boing(), 20.42, 0.25); place(sfx, filt(noise(0.2), lo=200, hi=2000) * env(int(0.2*SR), 0.001, 0.05), 20.8, 0.4)
place(sfx, chirp(500, 1500, 0.12, 0.35), 21.04)  # grab pop
place(sfx, tone(98, 1.0, "bell", r=0.4), 22.32, 0.18); place(sfx, chirp(1200, 2400, 0.2, 0.15), 22.32)
place(sfx, whoosh(0.4), 23.3, 0.45); place(sfx, tone(91, 1.0, "bell", r=0.5), 23.45, 0.12)
place(sfx, boom(1.0), 25.25, 0.45)

# --- duck music under voice ---
k = int(0.12 * SR); e = np.abs(voice); c = np.cumsum(np.concatenate([[0], e])); ve = (c[k:] - c[:-k]) / k; ve = np.concatenate([ve, np.zeros(N - len(ve))])
duck = 1 - 0.55 * np.clip(ve / (ve.max() * 0.25 + 1e-9), 0, 1)
mix = voice * 1.0 + mus * duck * 0.9 + sfx * 0.8
fade = np.minimum(1, (DUR - t) / 0.6); mix *= fade
mix /= max(1e-6, np.abs(mix).max()) / 0.95
with wave.open("mix3_raw.wav", "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
print("ok", DUR)
