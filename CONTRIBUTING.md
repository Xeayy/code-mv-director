# Contributing to Code-to-MV Director

[English](#english) | [简体中文](#简体中文)

---

## English

Contributions are welcome! Here are several high-impact ways to improve the skill and starter kit:

### Areas for Contribution
- **New Art Styles**: Add deterministic recipes to `references/styles-cookbook.md` (palettes, texture logic, and `12fps` line-boil strategies—no raw unstyled `rect()`/`ellipse()` primitives).
- **Cover Frame Shapes & Motifs**: Expand `templates/mv_starter/cover.html` and `references/cover-design-guide.md` while keeping all critical elements inside the `3:4` center safe zone (`13%–86%` Y).
- **FX & Rig Extensions**: Add deterministic (`t`-only, seeded PRNG) helpers to `templates/mv_starter/fx.js` or new modular character poses to `templates/mv_starter/characters.js`.
- **Cross-Platform Tooling**: Improve Chrome/Chromium/Edge and FFmpeg detection across Linux, macOS, and Windows in `scripts/*.mjs` and `scripts/analyze_audio.py`.

### Guidelines
1. **Keep it deterministic**: Never use `Date.now()`, `performance.now()`, `millis()`, `requestAnimationFrame` deltas, or unseeded `Math.random()` inside rendering, FX, or rig code.
2. **Keep headless rendering fast**: Prefer pre-baked offscreen textures over live CSS `backdrop-filter` or SVG `feTurbulence` filters.
3. **Zero copyrighted assets**: Never commit copyrighted `.mp3`/`.wav` tracks, third-party `.lrc` lyrics, or rendered videos.
4. **Verify before opening a PR**:
   ```bash
   python -m py_compile scripts/analyze_audio.py
   node --check scripts/contact_sheet.mjs
   node --check scripts/render_cover.mjs
   node --check scripts/render_parallel.mjs
   ```

---

## 简体中文

欢迎任何形式的贡献！你可以从以下方向帮助完善本工具包：

### 推荐贡献方向
- **扩充代码画风**：向 `references/styles-cookbook.md` 补充新的程序化画风配方（含推荐色板、质感生成方案与 `12fps` 抖线表现，禁止纯素几何图元）。
- **封面框型与道具**：扩展 `templates/mv_starter/cover.html` 与 `references/cover-design-guide.md`（需保证主视觉与标题位于 `3:4` 中心安全区 `13%–86%` Y 内）。
- **运镜与角色扩展**：向 `templates/mv_starter/fx.js` 添加纯时间 `t` 驱动的粒子/运镜函数，或在 `characters.js` 扩展新动作与表情。
- **跨平台兼容优化**：改进 Linux / macOS / Windows 下浏览器与 FFmpeg 的自动探测逻辑。

### 提交规范
1. **严格保持帧级确定性**：渲染与特效代码中严禁使用实时挂钟、帧间隔或无种子 `Math.random()`。
2. **保持无头渲染高性能**：优先使用离屏缓存与一次性预烘焙纹理，避免实时高斯模糊或 SVG 滤镜。
3. **禁止提交版权资产**：请勿提交受版权保护的音频文件、第三方歌词或渲染成品视频。
4. **提交 PR 前请先运行上方四条语法检查命令确认通过。**
