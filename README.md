# Code-to-MV Director (v2.1)

[English](#english) | [简体中文](#简体中文)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18.0-339933.svg)](https://nodejs.org/)
[![Agent Skill](https://img.shields.io/badge/Format-Agent%20Skill-orange.svg)](./SKILL.md)

---

## English

**Turn any existing song (audio + LRC lyrics) into a deterministic, story-driven, beat-locked animated Music Video (MV) and unified series cover—100% through code.**

Built on Canvas / `p5.js` / `p5.brush` + HTML/CSS/SVG hybrid layering and parallel headless rendering—zero diffusion or video-generation models required.

### Visual Preview (Starter Template)

| Storyboard Contact Sheet (`contact_sheet.mjs`) | Unified Series Cover (`render_cover.mjs`) |
| :---: | :---: |
| <img src="./docs/starter_overview.png" alt="Starter Storyboard Overview" width="420" /> | <img src="./docs/starter_cover.png" alt="Unified Series Cover Preview" width="240" /> |

### Key Features

- **Deterministic Virtual Clock (`window.renderAt(t)`)** — Bans wall-clock timers and unseeded `Math.random()`. Combines `Math.floor(t * 12)` (`12fps` hand-drawn line boil) with a seeded PRNG (`mulberry32`) so every frame produces bit-identical pixels across interactive preview and multi-worker headless export.
- **Hybrid Two-Layer Architecture & Headless Hygiene** — Layer 1 renders worlds, modular character rigs (`drawClawd` & `drawCharacter`), and procedural camera/weather FX on Canvas; Layer 2 renders crisp kinetic lyric typography and a **pre-baked `180×180` paper grain overlay** (`#paperGrain`) without expensive live CSS filters (`feTurbulence` or `backdrop-filter: blur`).
- **11 Curated Procedural Art Styles (`references/styles-cookbook.md`)** — Includes **Style 0: Classic Clawd & Ink** (single `#DA7756` terracotta or orange `#DA7756` + sakura pink `#E88D96`/`#E88D9E` duo) plus Watercolour, Chinese Ink Wash, Shadow Play, Ukiyo-e Woodblock, Pixel Art, Paper Collage, Crayon Picture Book, Risograph Print, 1930s Rubber-Hose, and Continuous One-Stroke Line Art.
- **Audio Skeleton & LRC Fusion (`scripts/analyze_audio.py`)** — Extracts BPM, beat grid, downbeats, strong accents, energy curve, `firstSoundSec`, and `drumsEnterSec` (with graceful degradation across `librosa`, `numpy + scipy` spectral flux, pure-stdlib WAV PCM, and LRC fallback).
- **Visual Self-Audit Contact Sheets (`scripts/contact_sheet.mjs`)** — Automatically captures an overview sheet, transition strips around scene cuts, and cover preview (`audit/cover_preview.png`), with system Chrome/Edge auto-detection and `bringToFront()` background-tab deadlock protection.
- **70/30 Unified Series Video Cover System (`cover.html` + `scripts/render_cover.mjs`)** — Exports both `1080×1920` (`cover.png`) and `1080×1440` (`cover_3x4.png`) center crops locked inside the `3:4` social-profile safe zone (`13%–86%` Y).
- **Chunked Parallel Export + FFmpeg Muxer (`scripts/render_parallel.mjs`)** — Spawns isolated headless browser instances per chunk, reports live FPS/ETA progress, targets a `24fps` golden ratio paired 2:1 with `12fps` line boil, auto-detects `ffmpeg` or Python `imageio_ffmpeg`, and supports `--clean-frames`.

### Repository Structure

```text
code-mv-director/
├── SKILL.md                          # Core Agent Skill prompt & 6-stage director contract
├── package.json                      # Node scripts (audit, cover, render) & Puppeteer dep
├── LICENSE                           # MIT License
├── CONTRIBUTING.md                   # Bilingual contribution guidelines
├── docs/                             # Starter visual previews for README
├── references/
│   ├── styles-cookbook.md            # Style 0 + Styles 1–10 recipes & typography safe zones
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

### Installation as an Agent Skill

- **Antigravity (Global)**:
  - **macOS / Linux**: copy this folder to `~/.gemini/config/skills/code-mv-director/`
  - **Windows**: copy this folder to `%USERPROFILE%\.gemini\config\skills\code-mv-director\`
- **Antigravity (Workspace-only)**: copy into `<your-project>/.agents/skills/code-mv-director/`
- **Claude Code / Cursor / Codex**: copy into `~/.claude/skills/code-mv-director/` (or `<your-project>/.claude/skills/code-mv-director/`).

### Local Runtime Setup

1. **Node.js (v18+) & Lightweight Puppeteer** (reuses your installed Chrome or Edge without downloading ~200 MB Chromium):
   ```bash
   # macOS / Linux (bash/zsh)
   PUPPETEER_SKIP_DOWNLOAD=true npm install
   ```
   ```powershell
   # Windows (PowerShell)
   $env:PUPPETEER_SKIP_DOWNLOAD="true"; npm install
   ```
   *(Optionally set `PUPPETEER_EXECUTABLE_PATH` to point to a custom browser binary.)*
2. **FFmpeg** (for final MP4 muxing and MP3 decoding; auto-detected from `PATH` or Python `imageio_ffmpeg`):
   - **Windows**: `winget install Gyan.FFmpeg`
   - **macOS**: `brew install ffmpeg`
   - **Ubuntu / Debian**: `sudo apt install ffmpeg`
   - **Python fallback**: `pip install imageio-ffmpeg`
3. **Python 3** (recommended `numpy` + `scipy`, optional `librosa`):
   ```bash
   pip install numpy scipy
   ```

### Quick Start

1. **Preview the Starter MV & Series Cover**:
   ```bash
   python -m http.server 8765 --directory templates/mv_starter
   ```
   Open `http://127.0.0.1:8765/index.html` (interactive MV player with shot jump pills & keyboard shortcuts) or `http://127.0.0.1:8765/cover.html` (interactive series cover builder with 3:4 crop guide toggle).
2. **Run the 6-Stage Pipeline**:
   ```bash
   # Stage 2: Extract audio beats, accents, and timed lyrics
   python scripts/analyze_audio.py --audio path/to/song.mp3 --lrc path/to/song.lrc \
     --out-json mv/song-analysis.json --out-js mv/song-data.js

   # Stage 5: Capture overview, transition, and cover contact sheets
   node scripts/contact_sheet.mjs --mv-dir mv --out-dir mv/audit --samples 16

   # Stage 6: Export 9:16 + 3:4 covers and parallel-render 1080x1920 @ 24fps MP4
   node scripts/render_cover.mjs --mv-dir mv
   node scripts/render_parallel.mjs --mv-dir mv --audio path/to/song.mp3 \
     --out mv/final_mv.mp4 --width 1080 --height 1920 --fps 24 --workers 6 --chunk 300 --clean-frames
   ```
   Pass `--help` to any script for full CLI options.

### Copyright & Responsible Use

- This repository distributes **code, templates, and documentation only**—no copyrighted audio tracks, third-party lyrics, or rendered videos are included.
- Users are responsible for providing audio and lyrics they own or are authorized to use.

### Acknowledgments

Synthesized and hardened from community code-animation and MV workflows including `painted-animation`, `Joker-chichi/claude-mv-skill`, `Win-Hao/music-mv`, `HyperFrames`, and `debuu0007/generative-painting-skills`.

---

## 简体中文

**用纯代码将任意已有歌曲（音频 + LRC 歌词）创作为帧级确定、故事连贯、节拍精准的手绘风动画 MV 与系列统一封面。**

基于 Canvas / `p5.js` / `p5.brush` + HTML/CSS/SVG 双层混合架构与并发无头渲染实现，无需任何视频/图像扩散模型。

### 核心特性

- **确定性虚拟时钟（`window.renderAt(t)`）**：禁用真实挂钟计时器与无种子随机数，采用 `Math.floor(t * 12)`（`12fps` 手绘呼吸抖线）+ 确定性伪随机（`mulberry32`），保证本地交互预览与多进程导出像素级完全一致。
- **双层混合架构与无头渲染提速**：Layer 1 负责世界、模块化角色骨骼（`drawClawd` / `drawCharacter`）、运镜与天气粒子；Layer 2 负责动态歌词排版与**一次性预烘焙 `180×180` 纸张纹理**（`#paperGrain`），避免在软件渲染中触发高开销实时滤镜。
- **11 套程序化代码画风配方（`references/styles-cookbook.md`）**：含 **Style 0 经典 Claude 绘本风**（单人 `#DA7756` 陶土橘或经典的 `#DA7756` + 樱花粉 `#E88D96`/`#E88D9E` 双人搭档），以及水彩墨线、中国水墨留白、东方皮影戏、浮世绘木刻、复古像素、纸艺立体书、蜡笔绘本、Risograph 孔版印刷、1930s 橡皮管卡通和极简一笔画。
- **音频骨架与 LRC 融合（`scripts/analyze_audio.py`）**：自动提取 BPM、节拍网格、重拍、强音峰值、能量曲线、`firstSoundSec` 与 `drumsEnterSec`（支持 `librosa`、`numpy + scipy` 频谱通量、纯标准库 WAV 及 LRC 降级）。
- **可视化自检接触表（`scripts/contact_sheet.mjs`）**：自动抓取全片总览图、镜头转场前后校验条及封面预览（`audit/cover_preview.png`），自动探测本机 Chrome/Edge 并通过 `bringToFront()` 规避 Chrome 后台标签页截图死锁。
- **70/30 系列统一视频封面系统（`cover.html` + `scripts/render_cover.mjs`）**：一键导出 `1080×1920` 竖屏主封面与 `1080×1440` 主页 3:4 中心裁切图，关键构图与标题严格锁定在 `13%–86%` Y 安全区内。
- **独立多进程并发渲染 + FFmpeg 混流（`scripts/render_parallel.mjs`）**：分片独立启动浏览器防内存泄漏、实时打印 FPS/ETA、默认 `24fps`（与 `12fps` 抖线 2:1 黄金配比）、自动查找全局 `ffmpeg` 或 Python `imageio_ffmpeg`，支持 `--clean-frames` 自动清理临时帧。

### 安装为 Agent Skill

- **Antigravity 全局安装**：
  - **macOS / Linux**：复制到 `~/.gemini/config/skills/code-mv-director/`
  - **Windows**：复制到 `%USERPROFILE%\.gemini\config\skills\code-mv-director\`
- **Antigravity 单项目安装**：复制到项目目录下的 `.agents/skills/code-mv-director/`
- **Claude Code / Cursor / Codex**：复制到 `~/.claude/skills/code-mv-director/`（或项目内 `.claude/skills/code-mv-director/`）。

### 本地依赖与快速上手

1. **安装轻量 Puppeteer**（跳过 200MB Chromium 下载，直接复用本机 Chrome 或 Edge）：
   - macOS / Linux：`PUPPETEER_SKIP_DOWNLOAD=true npm install`
   - Windows PowerShell：`$env:PUPPETEER_SKIP_DOWNLOAD="true"; npm install`
2. **安装 FFmpeg 与 Python 依赖**：
   - FFmpeg：Windows 执行 `winget install Gyan.FFmpeg`（macOS `brew install ffmpeg`，Linux `sudo apt install ffmpeg`，也可 `pip install imageio-ffmpeg` 兜底）
   - Python：`pip install numpy scipy`
3. **启动模板预览**：
   ```bash
   python -m http.server 8765 --directory templates/mv_starter
   ```
   浏览器访问 `http://127.0.0.1:8765/index.html`（演示 MV 播放器）或 `http://127.0.0.1:8765/cover.html`（系列封面生成器）。
4. **运行完整生成管线**：参考上方英文区 `Quick Start` 命令，所有脚本均支持 `--help` 查看完整参数。

### 版权与开源协议

本仓库仅分发代码、工程模板与文档，不包含任何受版权保护的音频、完整第三方歌词或成品视频。本项目基于 [MIT License](./LICENSE) 开源。
