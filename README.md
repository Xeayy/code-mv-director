# Code-to-MV Director v2.1 备份与使用指南

这是一个整合了社区三大代码动画/MV 最佳实践（`painted-animation`、`Joker-chichi/claude-mv-skill`、`Win-Hao/music-mv` 及 `HyperFrames` 双层渲染架构）并经过完整 3 分钟全高清 MV 实战打磨的生产级 Agent Skill 包。

## 一、 目录结构

- `SKILL.md`：核心导演法则、双层渲染与无头避坑规范、6 阶段执行流程
- `references/styles-cookbook.md`：Style 0（经典 Claude 绘本风）+ 10 大代码画风配方与构图/排版安全规范
- `references/cover-design-guide.md`：系列统一视频封面规范（70% 统一画册骨架 + 30% 单曲个性概念海报 + 3:4 主页裁切安全区）
- `scripts/analyze_audio.py`：音频骨架分析（支持单/立体声 WAV 原生解码、`scipy` 频谱通量精细 BPM/重拍/强音提取、自动探测 `imageio_ffmpeg`）+ LRC 合并脚本
- `scripts/contact_sheet.mjs`：无头浏览器自动截取总览、转场与封面自检接触表（自动探测本机 Chrome/Edge、标签页置前防死锁）
- `scripts/render_cover.mjs`：自动导出系列封面 `cover.png`（9:16）与 `cover_3x4.png`（3:4 主页裁切版）
- `scripts/render_parallel.mjs`：独立多进程并发分片渲染 + 实时 FPS/ETA 进度 + 自动探测 Chrome/Edge 与 FFmpeg/`imageio_ffmpeg` + 可选 `--clean-frames` 清理临时帧
- `templates/mv_starter/`：实战升级版混合双层 MV 工程模板（含 `cover.html` 系列封面生成器、`fx.js` 运镜与粒子库、升级版双 Clawd Rig、预烘焙纸纹与自适应视口 `index.html`）

## 二、 如何安装到你的 AI 编程工具

### 1. 安装到 Antigravity
- **全局生效**：将整个 `code-mv-director` 文件夹复制到 `C:\Users\<你的用户名>\.gemini\config\skills\code-mv-director\`
- **单项目生效**：复制到具体工作区下的 `.agents\skills\code-mv-director\`

### 2. 安装到 Claude Code / Cursor / Codex
- 复制到 `~/.claude/skills/code-mv-director/`

## 三、 本机运行依赖（轻量推荐）

1. **Node.js (v18+) + 轻量 Puppeteer（免下载 200MB Chromium）**：
   若本机已安装 Chrome 或 Edge，直接跳过 Chromium 下载（几秒装完，脚本会自动探测本机浏览器）：
   ```powershell
   $env:PUPPETEER_SKIP_DOWNLOAD="true"; npm install
   ```
2. **FFmpeg（用于最终合成音频与 MP4）**：
   脚本会自动优先查找全局 `ffmpeg`，若未安装则自动尝试复用 Python 的 `imageio_ffmpeg` 内置二进制；也可随时一键全局安装（Windows）：
   ```powershell
   winget install Gyan.FFmpeg
   ```
3. **Python（推荐 `numpy` + `scipy`，可选 `librosa`）**：
   `scripts/analyze_audio.py` 装有 `numpy + scipy` 即可运行高精度频谱通量 BPM 与低频底鼓重拍检测；零依赖环境下也支持单/立体声 WAV 原生解析。

## 四、 快速测试启动模板

```bash
python -m http.server 8765 --directory templates/mv_starter
```
浏览器打开 `http://127.0.0.1:8765/index.html` 即可体验自带镜头快捷跳转、空格/方向键控速、12fps 呼吸抖线、微运镜与预烘焙纸纹的演示动画。
