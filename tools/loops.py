"""art_src/sound/*.wav -> public/audio/*.mp3. Music is cut to a beat-matched loop. The file also carries PAD seconds of
loop content on both sides, so encoder delay can never open a gap: the game loops [PAD, PAD + length]."""
import numpy as np, subprocess, json, os, wave
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); S = R + "/art_src/sound/"; O = R + "/public/audio/"; os.makedirs(O, exist_ok=True); PAD = .25; info = {}
def load(n):
    w = wave.open(S + n + ".wav"); sr = w.getframerate(); return np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, w.getnchannels()).astype(np.float32) / 32768, sr
def save(n, x, sr, lufs):
    raw = np.clip(x, -1, 1).astype(np.float32).tobytes(); a = ["-f", "f32le", "-ar", str(sr), "-ac", "2", "-i", "-"]
    e = subprocess.run(["ffmpeg", "-hide_banner", *a, "-af", "ebur128", "-f", "null", "-"], input=raw, capture_output=True).stderr.decode(); I = float(e.split("I:")[-1].split("LUFS")[0]); g = lufs - I
    subprocess.run(["ffmpeg", "-v", "error", "-y", *a, "-af", f"volume={g:.2f}dB,alimiter=limit=0.89:level=false", "-map_metadata", "-1", "-c:a", "libmp3lame", "-b:a", "160k", O + n + ".mp3"], input=raw, check=True); return round(I, 1), round(g, 1)
def onset(x, sr, hop):
    m = x.mean(1); f = np.lib.stride_tricks.sliding_window_view(m, 1024)[::hop] * np.hanning(1024); P = np.log1p(200 * np.abs(np.fft.rfft(f)[:, 1:400])); return np.maximum(np.diff(P, axis=0), 0).sum(1)
for n, fade, lufs in [("boss1", .45, -17), ("boss2", .45, -16), ("explore", 6, -23)]:
    x, sr = load(n); hop = 240; s0 = int(1.0 * sr)  # skip the very first second
    if n != "explore": # best repeat of the opening 8 s inside the last part of the track
        q = onset(x, sr, hop); a = s0 // hop; w = 8 * sr // hop; h = q[a:a + w]; h = (h - h.mean()) / h.std(); best = (-1, 0)
        for L in range(int(96 * sr / hop), len(q) - a - w):
            c = q[a + L:a + L + w]; r = float((h * (c - c.mean())).mean() / (c.std() + 1e-9)); best = max(best, (r, L))
        score, L = best; L *= hop
        # refine to the sample on the waveform envelope is unnecessary: 5 ms steps are below the audible flam threshold
    else: score, L = 0, len(x) - s0 - int(fade * sr) - 1
    F = int(fade * sr); k = np.linspace(0, np.pi / 2, F)[:, None]; y = x[s0:s0 + L].copy(); y[:F] = y[:F] * np.sin(k) + x[s0 + L:s0 + L + F] * np.cos(k)
    p = int(PAD * sr); info[n] = {"start": PAD, "end": round(PAD + L / sr, 4)}; print(n, "loop", round(L / sr, 2), "s, beat match", round(score, 2), "LUFS/gain", save(n, np.concatenate([y[-p:], y, y[:p]]), sr, lufs))
x, sr = load("unwrap"); f = int(.8 * sr); x = x.copy(); x[-f:] *= np.linspace(1, 0, f)[:, None]; print("unwrap", save("unwrap", x, sr, -17)); info["unwrap"] = {}
json.dump(info, open(O + "audio.json", "w"))
