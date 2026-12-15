# Code-to-MV Director (v2.1)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18.0-339933.svg)](https://nodejs.org/)
[![Agent Skill](https://img.shields.io/badge/Format-Agent%20Skill-orange.svg)](./SKILL.md)

**Turn any existing song (audio + LRC lyrics) into a deterministic, story-driven, beat-locked animated Music Video (MV) and unified series cover—100% through code.**

> 用纯代码（Canvas / `p5.js` / `p5.brush` + HTML/CSS/SVG 双层架构 + 无头并发渲染）将已有歌曲（音频 + LRC 歌词）创作为**帧级确定、故事连贯、卡点精准**的手绘风动画 MV 与系列统一封面，零扩散视频模型依赖。

## Starter Visual Preview / 模板效果预览

| Storyboard Contact Sheet (`contact_sheet.mjs`) | Unified Series Cover (`render_cover.mjs`) |
| :---: | :---: |
| <img src="./docs/starter_overview.png" alt="Starter Storyboard Overview" width="420" /> | <img src="./docs/starter_cover.png" alt="Unified Series Cover Preview" width="240" /> |

---

## Key Features / 核心特性

- **Deterministic Virtual Clock (`window.renderAt(t)`)** — Bans wall-clock timers and unseeded `Math.random()`. Uses `Math.floor(t * 12)` (`12fps` hand-drawn line boil) + seeded PRNG (`mulberry32`) so every frame is bit-identical across preview and multi-worker headless export.
- **Hybrid Two-Layer Architecture & Headless Hygiene** — Layer 1 renders worlds, modular character rigs (`drawClawd` & `drawCharacter`), and procedural weather/camera FX on Canvas; Layer 2 handles crisp kinetic lyric typography and a **pre-baked `180×180` paper grain overlay** (`#paperGrain`) with zero heavy CSS filters (`feTurbulence` / `backdrop-filter: blur`).
- **11 Curated Procedural Art Styles (`references/styles-cookbook.md`)** — From **Style 0: Classic Clawd & Ink** (single `#DA7756` terracotta or orange `#DA7756` + sakura pink `#E88D96`/`#E88D9E` duo) to Watercolour, Chinese Ink Wash, Shadow Play, Ukiyo-e Woodblock, Pixel Art, Paper Collage, Crayon Picture Book, Risograph Print, 1930s Rubber-Hose, and Continuous One-Stroke Line Art.
- **Audio Skeleton & LRC Fusion (`scripts/analyze_audio.py`)** — Extracts BPM, beat grid, downbeats, strong accents, energy curve, `firstSoundSec`, and `drumsEnterSec` (with graceful tiers: `librosa`, `numpy + scipy` spectral flux, pure-stdlib WAV PCM, or LRC fallback).
- **Visual Self-Audit Contact Sheets (`scripts/contact_sheet.mjs`)** — Automatically captures an overview contact sheet, transition strips around scene cuts, and cover preview (`audit/cover_preview.png`), complete with Chrome/Edge auto-detection and `bringToFront()` background-tab deadlock prevention.
- **70/30 Unified Series Video Cover System (`cover.html` + `scripts/render_cover.mjs`)** — Exports both `1080×1920` (`cover.png`) and `1080×1440` (`cover_3x4.png`) center crops locked inside the Douyin/Xiaohongshu `3:4` profile-grid safe zone (`13%–86%` Y).
- **Chunked Parallel Export + FFmpeg Muxer (`scripts/render_parallel.mjs`)** — Isolated headless browser per chunk, live FPS/ETA progress, `24fps` golden ratio paired 2:1 with `12fps` boil, automatic FFmpeg / Python `imageio_ffmpeg` detection, and `--clean-frames`.

---

## Repository Structure / 目录结构

```text
code-mv-director/
├── SKILL.md                          # Core Agent Skill prompt & 6-stage director contract
├── package.json                      # Node scripts (audit, cover, render) & Puppeteer dep
├── LICENSE                           # MIT License
├── CONTRIBUTING.md                   # Contribution guidelines
├── docs/                             # Visual previews for README
├── references/
│   ├── styles-cookbook.md            # Style 0 + Styles 1–10 recipes & safe-zone typography rules
│   └── cover-design-guide.md         # 70/30 unified series cover & 3:4 profile crop spec
├── scripts/
│   ├── analyze_audio.py              # BPM / beat / accent / LRC extractor
│   ├── contact_sheet.mjs             # Overview + transition + cover audit contact sheets
│   ├── render_cover.mjs              # 9:16 cover.png + 3:4 cover_3x4.png exporter
│   └── render_parallel.mjs           # Chunked multi-worker headless renderer + FFmpeg muxer
└── templates/mv_starter/
    ├── index.html                    # Interactive player + ?render=1 headless frame driver
    ├── cover.html                    # Standalone interactive + ?render=1 series cover builder
    ├── characters.js                 # Modular drawClawd() & drawCharacter() rigs + PRNG/boil utils
    ├── fx.js                         # Offscreen backdrop cache, camera drift, beat/particle helpers
    ├── scenes.js                     # Example 3-shot storyboard starter
    └── song-data.js                  # Sample song skeleton schema
```

---

## Installation as an Agent Skill / 作为 Agent Skill 安装

### Antigravity
- **Global install** (available across workspaces):
  - **macOS / Linux**: copy this folder to `~/.gemini/config/skills/code-mv-director/`
  - **Windows**: copy this folder to `%USERPROFILE%\.gemini\config\skills\code-mv-director\`
- **Workspace-only install**: copy into `<your-project>/.agents/skills/code-mv-director/`

### Claude Code / Cursor / Codex
- Copy this folder to `~/.claude/skills/code-mv-director/` (or `<your-project>/.claude/skills/code-mv-director/`).

---

## Local Runtime Setup / 本地运行依赖

### 1. Node.js (v18+) & Lightweight Puppeteer
If Chrome or Microsoft Edge is already installed on your machine, skip downloading the ~200 MB bundled Chromium—the scripts auto-detect Chrome/Edge automatically:

```bash
# macOS / Linux (bash/zsh)
PUPPETEER_SKIP_DOWNLOAD=true npm install
```

```powershell
# Windows (PowerShell)
$env:PUPPETEER_SKIP_DOWNLOAD="true"; npm install
```

*(Optionally set `PUPPETEER_EXECUTABLE_PATH` to use a custom browser binary.)*

### 2. FFmpeg (Required for final MP4 muxing & MP3 decoding)
`analyze_audio.py` and `render_parallel.mjs` search for `ffmpeg` on `PATH` first, then fall back to Python's `imageio_ffmpeg` package:

- **Windows**: `winget install Gyan.FFmpeg`
- **macOS**: `brew install ffmpeg`
- **Ubuntu / Debian**: `sudo apt install ffmpeg`
- **Python fallback**: `pip install imageio-ffmpeg`

### 3. Python 3 (Recommended: `numpy` + `scipy`, optional `librosa`)
```bash
pip install numpy scipy
# Optional for librosa tier:
pip install librosa
```
*(Pure Python stdlib also decodes 16-bit mono/stereo WAV files with zero extra packages.)*

---

## Quick Start / 快速体验模板

### 1. Preview the Starter MV & Series Cover
```bash
python -m http.server 8765 --directory templates/mv_starter
```
Open in your browser:
- Starter MV player: `http://127.0.0.1:8765/index.html` (supports shot jump buttons, Play/Pause, `Space` & arrow keys)
- Series Cover builder: `http://127.0.0.1:8765/cover.html` (supports toggling the 3:4 profile crop safe-zone guide)

### 2. End-to-End Production Commands (6-Stage Pipeline)
```bash
# Stage 2: Extract audio beats, accents, and timed lyrics
python scripts/analyze_audio.py --audio path/to/song.mp3 --lrc path/to/song.lrc \
  --out-json mv/song-analysis.json --out-js mv/song-data.js

# Stage 5: Capture overview, transition, and cover contact sheets for visual audit
node scripts/contact_sheet.mjs --mv-dir mv --out-dir mv/audit --samples 16

# Stage 6: Export 9:16 + 3:4 series covers and parallel-render final 1080x1920 @ 24fps MP4
node scripts/render_cover.mjs --mv-dir mv
node scripts/render_parallel.mjs --mv-dir mv --audio path/to/song.mp3 \
  --out mv/final_mv.mp4 --width 1080 --height 1920 --fps 24 --workers 6 --chunk 300 --clean-frames
```

Run `--help` on any script (`analyze_audio.py`, `contact_sheet.mjs`, `render_cover.mjs`, `render_parallel.mjs`) to view all CLI flags.

---

## Copyright & Responsible Use / 版权与合规说明

- This repository contains **code, templates, and documentation only**—no copyrighted music files, third-party lyrics, or pre-rendered videos are distributed here.
- Users are responsible for supplying audio and lyrics they own or are authorized to use when generating MVs.

---

## Acknowledgments / 灵感与致谢

Synthesized and hardened from community code-animation & MV workflows including `painted-animation`, `Joker-chichi/claude-mv-skill`, `Win-Hao/music-mv`, `HyperFrames`, and `debuu0007/generative-painting-skills`.

## License

[MIT](./LICENSE)
