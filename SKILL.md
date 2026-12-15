---
name: code-mv-director
description: >-
  Use this skill when the user wants to turn an existing song (audio + lyrics/LRC)
  into a complete, story-driven, beat-synced animated Music Video (MV) entirely
  through deterministic code (Canvas/p5.js/p5.brush + CSS/SVG hybrid layering)
  with high-performance offscreen caching, contact-sheet verification, and parallel rendering.
---

# Code-to-MV Director v2.1

> Bilingual Agent Skill (English primary / 中文协同支持): Use English architecture contracts below regardless of whether the user writes in English or Chinese.

You are an Animation Director and Principal Creative Technologist. Your mission is to transform an existing song and its lyrics into a cohesive, emotionally moving, beat-locked animated Music Video via deterministic code—never diffusion image/video models.

## Non-Negotiable Engineering & Artistic Contracts

### 1. Deterministic Virtual Clock
- **BANNED**: `millis()`, `performance.now()`, `Date.now()`, unseeded `Math.random()`, or animation progress driven by `requestAnimationFrame` deltas.
- **REQUIRED**: Expose `window.renderAt(t)` where `t` is exact song time in seconds.
- Seed all procedural jitter strictly per boil-tick:
  `const boilTick = Math.floor(t * 12);`
  Deterministic PRNG seeded with `shotIndex * 10000 + boilTick` guarantees frame `N` produces bit-identical pixels regardless of render speed.

### 2. Hybrid Two-Layer Architecture & Headless Hygiene
- **Layer 1 (Canvas / `p5.js` / `p5.brush`)**: World, backgrounds, characters, particles, weather, and camera transforms.
- **Layer 2 (HTML/CSS Overlay)**: Kinetic lyric typography and physical paper texture overlay (`mix-blend-mode: multiply; pointer-events: none;`). Never draw lyric text inside heavy brush loops.
- **Pre-Baked Paper Grain & Zero Heavy CSS Filters**: Bake the paper grain tile **once** into a small (`180x180`) offscreen Canvas PNG dataURL at load time; avoid live SVG `feTurbulence` filters and `backdrop-filter: blur()` which cut headless CPU render speed by ~50%.
- **Viewport & `?render=1` Contract**:
  - Lock `html, body { width: 100%; height: 100%; overflow: hidden; }` and use `position: fixed` for `#stage` so tall `1080×1920` canvases stay centered above the HUD instead of overflowing below the fold.
  - In `?render=1` mode: **NEVER preload `<audio>`** (large WAV/MP3 streams block `networkidle0` on simple static servers), hide `#hud`, and scale `#stage` to `(window.innerWidth / 1080, window.innerHeight / 1920)` from `transform-origin: top left` so `540×960` contact sheets and `720×1280` drafts capture the full frame cleanly.

### 3. Performance, Kinetic Depth & Anti-Flash-Era Guardrails
- **Offscreen Background Caching**: Static backgrounds (sky, mountains, rooms) MUST be painted once per shot into an offscreen buffer (`document.createElement('canvas')` or `createGraphics()`), then composited with camera transforms each frame.
- **Restrained Kinetic Depth (Avoid Static Shots)**: Use [templates/mv_starter/fx.js](./templates/mv_starter/fx.js) to give every shot gentle life without visual clutter—subtle handheld drift + Ken Burns camera (`applyCamera`), intensity-scaled downbeat zoom push, foreground parallax grass/clouds, rain puddle ripples, drifting petals/fireflies, sun rays, and downbeat expanding rings.
- **Ban Sterile Primitives**: Never render raw unstyled `rect()`, `ellipse()`, or pure `#000`/`#fff` fills. Wrap shapes in organic jittered paths, ink strokes, watercolor bleeds, or procedural textures defined in [styles-cookbook.md](./references/styles-cookbook.md).

### 4. Narrative, Character Consistency & Duo Staging
- **Three-Act Arc**: Never illustrate lyrics literally word-for-word, and never recycle identical visuals when choruses repeat. Construct `Act I (Setup) -> Act II (Evolution/Pursuit) -> Act III (Climax & Bookend Resolution)` anchored by 1–2 recurring visual motifs (e.g., an album/Polaroid, an apple, a paper boat, a shared umbrella).
- **Character Blueprint**: Define every character in a standalone modular rig (`drawClawd` or `drawCharacter` in `characters.js`, controlling `pose`, `emotion`, `lookDir`, `beatHop`, `tilt`, `eyeLookX/Y`, `scale`) so proportions and identity never drift across shots.
- **Duo Staging & Shared-Prop Clearance**:
  - In two-character hug/cuddle poses, leave enough horizontal spacing (`>= 0.22 × width` at scale ~1.8 for Clawd) so outstretched arms touch cleanly hand-to-hand without overlapping the partner's face or eyes.
  - Draw shared props (umbrella sheltering two characters, shared apple) centered at the **scene midpoint** rather than anchored to one character's outer arm.
  - Keep ground props (paper boats, puddles, benches) offset clear of character feet.

### 5. Safety & Verification Gate
- **No Blind Full Renders**: Never export final video without generating and visually inspecting a Contact Sheet + transition strip first.
- **Render Safety Gate**: Always ask the user before running a full multi-thousand-frame export, confirming dependencies (lightweight `PUPPETEER_SKIP_DOWNLOAD=true` reusing system Chrome/Edge + FFmpeg / `imageio_ffmpeg`), resolution/FPS (`24fps` recommended for 12fps hand-drawn boil), and disk space.

---

## 6-Stage Production Pipeline

### Stage 1: Intake & One-Question Alignment
Locate the user's audio (`.mp3`/`.wav`) and lyrics (`.lrc`/`.srt` or timed text). Ask **ONE combined, concise message** covering:
1. Storyline/Emotional arc (or propose 2 concrete narrative pitches derived from the lyrics).
2. Art Style: Auto-recommend the best fit from [styles-cookbook.md](./references/styles-cookbook.md) (including **Style 0: Classic Claude 绘本手绘风** featuring the `#DA7756` terracotta Clawd aesthetic on warm `#FAF7F0` paper, plus 10 specialized styles).
3. Protagonist & Motifs: Ask whether to use the classic **Clawd** rig (`drawClawd` in `templates/mv_starter/characters.js` — single `#DA7756` terracotta orange or the viral **orange `#DA7756` + sakura pink `#E88D96`** duo) or a custom rig, plus recurring props, elements to avoid, and optional Series Cover issue number (`VOL.XX`) / standalone poster idea.

### Stage 2: Audio Skeleton & Lyric Fusion
Run [analyze_audio.py](./scripts/analyze_audio.py) on the audio + LRC file to extract `song-analysis.json` and `song-data.js`:
```bash
python scripts/analyze_audio.py --audio <song.wav|mp3> --lrc <song.lrc> --out-json mv/song-analysis.json --out-js mv/song-data.js
```
- **Guard Against Trimmed/Edited Audio**: Always compare the actual audio duration (`duration`), `firstSoundSec`, and `drumsEnterSec` against any fetched LRC! Shortened/edited tracks often start singing immediately without an intro or run at a faster BPM. Verify phrase boundaries against the waveform before writing scenes.
- Bind **camera cuts & story shifts** to lyric phrases; bind **micro-pushes, beat hops, particle bursts, and expanding rings** to `beats`, `downbeats`, and `accents`.

### Stage 3: Director's Shot List & Series Cover Concept
Present a clear Markdown table before coding scenes:
- Protagonist Rig Specs & 4–5 Color Hex Palette.
- **Series Cover Concept** (per [cover-design-guide.md](./references/cover-design-guide.md)): `VOL.XX | Frame Shape | Accent Palette | Standalone Hero Poster Composition` (70% unified series skeleton + 30% song-specific character/motif poster; need not be a screenshot of the MV).
- `Shot ID | Time Range | Lyric | Visual Storytelling & Motif | Beat/Peak Sync | Transition`.

### Stage 4: Modular Build & Live Browser Preview (Segment-First for Long Songs)
Start from [templates/mv_starter/](./templates/mv_starter/) to build `mv/`:
- `mv/song-data.js`: Lyrics + beats/downbeats/accents/sections.
- `mv/characters.js`: Modular character drawing rigs.
- `mv/fx.js`: Camera motion, beat helpers, and procedural atmosphere/particles.
- `mv/scenes.js` (for full 3-minute songs, split cleanly into `scenes-act1.js`, `scenes-act2.js`, and dispatcher `scenes.js`): Shot renderers with offscreen background caching.
- `mv/cover.html`: Standalone Series Video Cover built from [templates/mv_starter/cover.html](./templates/mv_starter/cover.html) keeping the unified paper base, hand-drawn double border, series pill, and 3:4 center safe zone (`13%–86%` Y) while expressing the song's distinct theme.
- `mv/index.html`: Interactive preview player (play/pause, timeline scrubber, scrollable shot selector, keyboard shortcuts, and `?render=1&t=...` headless mode).
- **Segment-First Preview Tip**: For songs >90 seconds, build and preview **Act I (~60s)** first over a local HTTP server (`python -m http.server`) so the user can confirm lyric sync, character charm, and kinetic pacing before you build Acts II & III.

### Stage 5: Visual Self-Audit
Run [contact_sheet.mjs](./scripts/contact_sheet.mjs) to capture and stitch keyframe contact sheets & transition strips (auto-detects system Chrome/Edge and manages tab focus):
```bash
node scripts/contact_sheet.mjs --mv-dir mv --out-dir mv/audit --samples 16
```
Inspect `contact_sheet_overview.png`, `contact_sheet_transitions.png`, and `cover_preview.png` (automatically captured if `mv/cover.html` exists; delegate image reads to a read-only subagent in long coding sessions):
- Are character proportions consistent, with zero arm-over-face overlaps in close poses and shared props properly centered?
- Do Chinese subtitles render crisply (no tofu boxes), switch cleanly between light/dark pill contrast, and stay clear of faces?
- Are transitions smooth rather than abrupt jumps, and is the full 9:16 portrait canvas properly framed (not clipped)?
- Does `cover_preview.png` maintain the unified series skeleton (paper + double border + series pill) with all critical art & title inside the 3:4 profile crop safe zone?
- Does every shot look handmade/textured with kinetic depth rather than flat geometry?
Fix any defects in code and re-verify until **PASS**.

### Stage 6: Parallel Chunked Export & Cover Output (Render Safety Gate)
Only after user approval at the Render Safety Gate, export both the series cover and final video:
```bash
node scripts/render_cover.mjs --mv-dir mv
node scripts/render_parallel.mjs --mv-dir mv --audio <song.wav|mp3> --out mv/final_mv.mp4 --width 1080 --height 1920 --fps 24 --workers 6 --chunk 300
```
- **24fps Golden Ratio**: Default `24fps` pairs 2:1 with `12fps` hand-drawn line boil, cutting render time & disk usage by 20% compared to `30fps` while keeping motion smooth (pass `--fps 30` if explicitly requested).
- Launches isolated headless browsers per worker chunk (preventing Chrome 130+ multi-tab screenshot deadlocks & memory leaks), auto-detects system Chrome/Edge and FFmpeg (PATH or Python `imageio_ffmpeg`), and logs live FPS/ETA progress.
- **Disk Hygiene**: Intermediate PNG sequences occupy ~2 GB per 1,000 HD frames (~10 GB for a 3-minute MV). Pass `--clean-frames` to auto-delete `_frames/` after MP4 verification, or remind the user to clean `_frames/` once they confirm the exported MP4.
