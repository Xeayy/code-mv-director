# Contributing to Code-to-MV Director

Contributions are welcome! Here are a few high-impact ways to help improve the skill and starter kit:

## Ideas for Contributions
- **New Art Styles**: Add deterministic recipes to `references/styles-cookbook.md` (with color palettes, texture logic, and `12fps` boil patterns—no raw unstyled `rect()`/`ellipse()` primitives).
- **Cover Frame Shapes & Motifs**: Expand `templates/mv_starter/cover.html` and `references/cover-design-guide.md` while keeping the `3:4` center safe zone (`13%–86%` Y) intact.
- **FX & Rig Extensions**: Add deterministic (`t`-only, seeded PRNG) particle helpers to `templates/mv_starter/fx.js` or new modular character poses to `templates/mv_starter/characters.js`.
- **Cross-Platform Tooling Fixes**: Improve Linux/macOS/Windows Chrome/Chromium & FFmpeg detection in `scripts/*.mjs` and `scripts/analyze_audio.py`.

## Guidelines
1. **Keep it deterministic**: Never use `Date.now()`, `performance.now()`, `millis()`, `requestAnimationFrame` deltas, or unseeded `Math.random()` in scene/FX/rig code.
2. **Keep headless rendering fast**: Prefer pre-baked offscreen textures over live CSS `backdrop-filter` or SVG `feTurbulence` filters.
3. **Zero copyrighted assets**: Do not commit copyrighted `.mp3`/`.wav` tracks, full third-party `.lrc` lyrics, or rendered videos.
4. **Verify before opening a PR**:
   ```bash
   python -m py_compile scripts/analyze_audio.py
   node --check scripts/contact_sheet.mjs
   node --check scripts/render_cover.mjs
   node --check scripts/render_parallel.mjs
   ```
