#!/usr/bin/env python3
"""
Audio Skeleton & LRC Lyric Analyzer for Code-to-MV Director (v2.1).

Extracts BPM, beat grid, downbeats, strong accents/peaks, 0.5s energy curve,
and merges them with timed LRC lyrics into structured JSON and ES module JS.

Decoding & analysis tiers (graceful degradation):
1. Full precision via `librosa` + `numpy` (when installed)
2. High-precision `numpy` + `scipy` spectral-flux tempo/phase & kick-band downbeats
   (supports stereo/mono WAV natively, plus MP3/M4A via system `ffmpeg` or `imageio_ffmpeg`)
3. Pure-stdlib PCM fallback (handles stereo/mono 16-bit WAV natively, no external deps)
4. LRC-only fallback when audio decoding tools are unavailable
"""

import argparse
import json
import math
import re
import shutil
import struct
import subprocess
import sys
import wave
from pathlib import Path


LRC_LINE_RE = re.compile(r"\[(\d{1,3}):(\d{2})(?:\.(\d{1,3}))?\]")


def find_ffmpeg() -> str | None:
    """Locate ffmpeg on PATH or inside Python's imageio_ffmpeg package."""
    exe = shutil.which("ffmpeg")
    if exe:
        return exe
    try:
        import imageio_ffmpeg  # type: ignore
        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        return None


def parse_lrc(lrc_path: Path) -> list[dict]:
    """Parse an LRC file into sorted lyric segments with start/end timestamps."""
    if not lrc_path or not lrc_path.exists():
        return []

    raw_text = lrc_path.read_text(encoding="utf-8-sig", errors="replace")
    entries = []

    for line in raw_text.splitlines():
        line = line.strip()
        if not line:
            continue
        matches = list(LRC_LINE_RE.finditer(line))
        if not matches:
            continue
        text = LRC_LINE_RE.sub("", line).strip()
        for m in matches:
            minutes = int(m.group(1))
            seconds = int(m.group(2))
            frac = m.group(3) or "0"
            ms = int(frac.ljust(3, "0")[:3])
            t = round(minutes * 60 + seconds + ms / 1000.0, 3)
            if text:
                entries.append({"start": t, "text": text})

    entries.sort(key=lambda item: item["start"])
    for idx, entry in enumerate(entries):
        if idx + 1 < len(entries):
            entry["end"] = round(max(entry["start"] + 0.5, entries[idx + 1]["start"]), 3)
        else:
            entry["end"] = round(entry["start"] + 4.0, 3)
        entry["id"] = idx + 1
    return entries


def _decode_pcm_mono(audio_path: Path) -> tuple[bytes, int, int] | None:
    """Decode audio to 16-bit mono PCM bytes. Returns (pcm_bytes, sample_rate, orig_channels)."""
    if audio_path.suffix.lower() == ".wav":
        try:
            with wave.open(str(audio_path), "rb") as wf:
                sr = wf.getframerate()
                ch = wf.getnchannels()
                sw = wf.getsampwidth()
                frames = wf.readframes(wf.getnframes())
            if sw == 2 and ch == 1:
                return frames, sr, 1
            if sw == 2 and ch >= 2:
                try:
                    import numpy as np
                    arr = np.frombuffer(frames, dtype=np.int16).reshape(-1, ch)
                    mono = arr.mean(axis=1).astype(np.int16)
                    return mono.tobytes(), sr, ch
                except ImportError:
                    # Pure stdlib stereo->mono mixdown
                    total_samples = len(frames) // (2 * ch)
                    step = 2 * ch
                    out = bytearray(total_samples * 2)
                    for i in range(total_samples):
                        base = i * step
                        s = sum(struct.unpack_from("<h", frames, base + c * 2)[0] for c in range(ch)) // ch
                        struct.pack_into("<h", out, i * 2, s)
                    return bytes(out), sr, ch
        except Exception:
            pass

    ffmpeg_bin = find_ffmpeg()
    if not ffmpeg_bin:
        return None

    cmd = [
        ffmpeg_bin, "-v", "error", "-i", str(audio_path),
        "-f", "s16le", "-acodec", "pcm_s16le", "-ac", "1", "-ar", "22050", "-"
    ]
    proc = subprocess.run(cmd, capture_output=True, check=False)
    if proc.returncode != 0 or not proc.stdout:
        return None
    return proc.stdout, 22050, 1


def analyze_with_librosa(audio_path: Path) -> dict | None:
    """Use librosa for high-precision beat tracking and onset peak detection."""
    try:
        import librosa
        import numpy as np
    except ImportError:
        return None

    y, sr = librosa.load(str(audio_path), sr=22050, mono=True)
    duration = float(librosa.get_duration(y=y, sr=sr))
    tempo, beat_frames = librosa.beat.beat_track(y=y, sr=sr)
    bpm = float(np.atleast_1d(tempo)[0]) if tempo is not None else 120.0
    if bpm <= 0:
        bpm = 120.0

    beat_times = [round(float(t), 3) for t in librosa.frames_to_time(beat_frames, sr=sr)]
    downbeats = beat_times[::4]

    onset_env = librosa.onset.onset_strength(y=y, sr=sr)
    peak_frames = librosa.util.peak_pick(
        onset_env, pre_max=3, post_max=3, pre_avg=5, post_avg=5, delta=1.2, wait=10
    )
    peak_times = [round(float(t), 3) for t in librosa.frames_to_time(peak_frames, sr=sr)]

    hop = int(sr * 0.5)
    rms = librosa.feature.rms(y=y, frame_length=max(hop, 2048), hop_length=hop)[0]
    max_rms = float(np.max(rms)) if len(rms) > 0 and np.max(rms) > 0 else 1.0
    energy_curve = [
        {"t": round(i * 0.5, 2), "energy": round(float(val / max_rms), 3)}
        for i, val in enumerate(rms)
    ]

    return {
        "method": "librosa",
        "duration": round(duration, 3),
        "bpm": round(bpm, 2),
        "beats": beat_times,
        "downbeats": downbeats,
        "accents": peak_times,
        "peaks": peak_times,
        "energyCurve": energy_curve,
    }


def analyze_with_scipy_flux(audio_path: Path) -> dict | None:
    """High-precision spectral-flux BPM + kick-band downbeat/accent detector using numpy + scipy."""
    try:
        import numpy as np
        import scipy.signal as sig
    except ImportError:
        return None

    decoded = _decode_pcm_mono(audio_path)
    if not decoded:
        return None
    pcm, sr, _ = decoded
    mono = np.frombuffer(pcm, dtype=np.int16).astype(np.float32) / 32768.0
    duration = len(mono) / float(sr)
    if duration <= 1.0:
        return None

    # Downsample to ~22kHz if higher for fast STFT
    if sr > 24000:
        factor = max(1, sr // 22050)
        mono = mono[::factor]
        sr = sr // factor

    # Spectral flux at 100 fps
    fps = 100.0
    hop = max(1, int(sr / fps))
    nperseg = min(2048, len(mono))
    _, _, Z = sig.stft(mono, fs=sr, nperseg=nperseg, noverlap=max(0, nperseg - hop), boundary=None, padded=False)
    mag = np.log1p(np.abs(Z) * 100.0)
    flux = np.maximum(0.0, np.diff(mag, axis=1)).sum(axis=0)
    flux = np.concatenate([[0.0], flux])
    flux = (flux - flux.mean()) / (flux.std() + 1e-9)

    # Search tempo in 70..145 BPM with coarse-then-fine grid
    best = (-1e9, 120.0, 0.0)
    for bpm in np.arange(70.0, 145.1, 0.5):
        period = (60.0 / bpm) * fps
        for ph_i in range(25):
            phase = (ph_i / 25.0) * period
            idx = (phase + np.arange(0, max(1, int(len(flux) / period) - 1)) * period).astype(int)
            idx = idx[idx < len(flux)]
            score = float(flux[idx].mean()) if len(idx) else -1e9
            if score > best[0]:
                best = (score, float(bpm), float(phase / fps))

    # Fine refinement around best BPM (+/- 1.0 BPM in 0.05 steps)
    c_bpm = best[1]
    for bpm in np.arange(max(65.0, c_bpm - 1.0), min(150.0, c_bpm + 1.01), 0.05):
        period = (60.0 / bpm) * fps
        for ph_i in range(40):
            phase = (ph_i / 40.0) * period
            idx = (phase + np.arange(0, max(1, int(len(flux) / period) - 1)) * period).astype(int)
            idx = idx[idx < len(flux)]
            score = float(flux[idx].mean()) if len(idx) else -1e9
            if score > best[0]:
                best = (score, float(bpm), float(phase / fps))

    bpm = round(best[1], 2)
    phase_sec = round(best[2], 3)
    step = 60.0 / bpm
    beats = []
    cur = phase_sec
    while cur < duration:
        beats.append(round(cur, 3))
        cur += step

    # Low-frequency kick/bass band (40-160 Hz) for downbeat phase & strong accents
    nyq = sr * 0.5
    hi_cut = min(160.0, nyq * 0.8)
    sos = sig.butter(4, [40.0, hi_cut], btype="bandpass", fs=sr, output="sos")
    low = sig.sosfilt(sos, mono)
    env = np.array([math.sqrt(float(np.mean(low[i:i + hop] ** 2))) for i in range(0, len(low) - hop, hop)])
    onset = np.maximum(0.0, np.diff(env, prepend=env[0] if len(env) else 0.0))

    def kick_strength(t_sec: float) -> float:
        idx = int(t_sec * fps)
        if idx >= len(onset):
            return 0.0
        return float(onset[max(0, idx - 3):idx + 4].max())

    beat_vals = np.array([kick_strength(b) for b in beats])
    db_scores = [float(beat_vals[k::4].mean()) if len(beat_vals[k::4]) else 0.0 for k in range(4)]
    db_k = int(np.argmax(db_scores))
    downbeats = beats[db_k::4]

    pos_vals = beat_vals[beat_vals > 0]
    thr = float(np.quantile(pos_vals, 0.82)) if len(pos_vals) >= 4 else 0.0
    accents = [b for b, v in zip(beats, beat_vals) if v >= thr and v > 0]

    # 0.5s normalized RMS energy curve
    win_half = int(sr * 0.5)
    rms_vals = [math.sqrt(float(np.mean(mono[i:i + win_half] ** 2))) for i in range(0, len(mono) - win_half, win_half)]
    max_rms = max(rms_vals) if rms_vals and max(rms_vals) > 0 else 1.0
    energy_curve = [
        {"t": round(i * 0.5, 2), "energy": round(v / max_rms, 3)}
        for i, v in enumerate(rms_vals)
    ]

    # Quick vocal/drum entry diagnostic (first time low-band exceeds 25% of peak)
    low_half = [math.sqrt(float(np.mean(low[i:i + win_half] ** 2))) for i in range(0, len(low) - win_half, win_half)]
    max_low = max(low_half) if low_half and max(low_half) > 0 else 1.0
    drums_enter = next((round(i * 0.5, 1) for i, v in enumerate(low_half) if v / max_low > 0.30), 0.0)
    first_sound = next((round(i * 0.5, 1) for i, v in enumerate(rms_vals) if v / max_rms > 0.12), 0.0)

    return {
        "method": "scipy-spectral-flux",
        "duration": round(duration, 3),
        "bpm": bpm,
        "beatPhase": phase_sec,
        "firstSoundSec": first_sound,
        "drumsEnterSec": drums_enter,
        "beats": beats,
        "downbeats": downbeats,
        "accents": accents,
        "peaks": accents,
        "energyCurve": energy_curve,
    }


def analyze_with_pcm_fallback(audio_path: Path) -> dict | None:
    """Lightweight stdlib RMS envelope & peak detector from raw mono/stereo PCM."""
    decoded = _decode_pcm_mono(audio_path)
    if not decoded:
        return None

    pcm, sr, _ = decoded
    total_samples = len(pcm) // 2
    duration = total_samples / float(sr)
    if duration <= 0:
        return None

    win_samples = int(sr * 0.1)  # 100ms windows
    energies = []
    for offset in range(0, total_samples - win_samples, win_samples):
        chunk = pcm[offset * 2:(offset + win_samples) * 2]
        samples = struct.unpack(f"<{win_samples}h", chunk)
        rms = math.sqrt(sum(s * s for s in samples) / win_samples)
        energies.append(rms)

    max_e = max(energies) if energies and max(energies) > 0 else 1.0
    norm = [e / max_e for e in energies]

    peaks = []
    for i in range(2, len(norm) - 2):
        local_avg = sum(norm[max(0, i - 5):min(len(norm), i + 6)]) / 11.0
        if norm[i] > local_avg * 1.35 and norm[i] > 0.35 and norm[i] >= norm[i - 1] and norm[i] >= norm[i + 1]:
            t = round(i * 0.1, 2)
            if not peaks or (t - peaks[-1]) >= 0.35:
                peaks.append(t)

    bpm = 120.0
    if len(peaks) >= 4:
        intervals = [peaks[i + 1] - peaks[i] for i in range(len(peaks) - 1)]
        valid = [dt for dt in intervals if 0.3 <= dt <= 1.0]
        if valid:
            avg_dt = sorted(valid)[len(valid) // 2]
            bpm = round(60.0 / avg_dt, 2)

    step = 60.0 / bpm
    beats = []
    cur = 0.0
    while cur < duration:
        beats.append(round(cur, 3))
        cur += step

    energy_curve = [
        {"t": round(i * 0.5, 2), "energy": round(norm[i * 5], 3)}
        for i in range(len(norm) // 5)
    ]

    return {
        "method": "pcm-fallback",
        "duration": round(duration, 3),
        "bpm": bpm,
        "beats": beats,
        "downbeats": beats[::4],
        "accents": peaks,
        "peaks": peaks,
        "energyCurve": energy_curve,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Analyze audio beats/peaks and merge with LRC lyrics.")
    parser.add_argument("--audio", type=Path, help="Path to audio file (.mp3, .wav, etc.)")
    parser.add_argument("--lrc", type=Path, help="Path to .lrc timed lyrics file")
    parser.add_argument("--out-json", type=Path, default=Path("song-analysis.json"), help="Output JSON path")
    parser.add_argument("--out-js", type=Path, default=Path("song-data.js"), help="Output ES module JS path")
    args = parser.parse_args()

    lyrics = parse_lrc(args.lrc) if args.lrc else []
    analysis = None

    if args.audio:
        if not args.audio.exists():
            print(f"[ERROR] Audio file not found: {args.audio}", file=sys.stderr)
            return 1
        analysis = (
            analyze_with_librosa(args.audio)
            or analyze_with_scipy_flux(args.audio)
            or analyze_with_pcm_fallback(args.audio)
        )
        if analysis is None:
            print("[WARN] Neither librosa/scipy nor ffmpeg/wav decoding available. Falling back to LRC-only timing.", file=sys.stderr)

    if analysis is None:
        inferred_dur = lyrics[-1]["end"] + 2.0 if lyrics else 30.0
        bpm = 120.0
        step = 60.0 / bpm
        beats = [round(i * step, 3) for i in range(int(inferred_dur / step))]
        analysis = {
            "method": "lrc-only-fallback",
            "duration": round(inferred_dur, 3),
            "bpm": bpm,
            "beats": beats,
            "downbeats": beats[::4],
            "accents": beats[::4],
            "peaks": beats[::4],
            "energyCurve": [],
        }

    if lyrics and analysis["duration"] < lyrics[-1]["end"]:
        analysis["duration"] = round(lyrics[-1]["end"] + 1.0, 3)

    payload = {
        "audioFile": args.audio.name if args.audio else "",
        **analysis,
        "lyrics": lyrics,
    }

    args.out_json.parent.mkdir(parents=True, exist_ok=True)
    args.out_json.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")

    js_content = (
        "// Auto-generated by scripts/analyze_audio.py\n"
        f"export const SONG_DATA = {json.dumps(payload, ensure_ascii=False, indent=2)};\n"
    )
    args.out_js.parent.mkdir(parents=True, exist_ok=True)
    args.out_js.write_text(js_content, encoding="utf-8")

    extra = ""
    if "drumsEnterSec" in payload:
        extra = f" | FirstSound={payload['firstSoundSec']}s | DrumsEnter={payload['drumsEnterSec']}s"
    print(
        f"[OK] Method={payload['method']} | Duration={payload['duration']}s | "
        f"BPM={payload['bpm']} | Beats={len(payload['beats'])} | "
        f"Accents={len(payload.get('accents', []))} | Lyrics={len(lyrics)}{extra}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
