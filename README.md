# Code-to-MV Director (v2.1)

> 一个用于 AI Coding Agent（Antigravity / Claude Code / Cursor / Codex）的**纯代码驱动音乐 MV 导演技能包（Agent Skill）**。  
> 不依赖扩散视频模型抽卡，通过确定性前端代码（Canvas / `p5.js` / `p5.brush` + HTML/CSS 混合双层架构）与无头浏览器并发渲染，为一首已有歌曲生成音画毫秒级同步、角色绝对一致的剧情动画 MV。

---

## 核心特性

- **确定性虚拟时钟（`window.renderAt(t)`）**：全片每一帧均为时间 `t` 的纯函数，搭配 `12fps` 节流手绘抖线（Line Boil），支持任意时间点拖拽预演与多进程并发抓帧。
- **双层混合渲染架构**：底层 Canvas 负责手绘角色、水彩渗透与粒子运镜；上层 HTML/CSS 负责清晰锐利的动态歌词排版与预烘焙纸张纹理叠加，兼顾美感与无头渲染性能。
- **音频物理骨架解析**：`scripts/analyze_audio.py` 自动提取 BPM、重拍（Downbeats）、强音重击（Accents）并与 `.lrc` 歌词时间轴融合。
- **Style 0 + 10 大代码画风库**：内置经典 Claude 绘本手绘风（含单人 / 双人 Clawd 模块化角色蓝图）及水墨、皮影、浮世绘、像素、立体书、蜡笔、孔版印刷等 10 种风格配方。
- **视觉自检接触表（Contact Sheet）**：`scripts/contact_sheet.mjs` 自动截取全片总览与转场前后帧拼图，辅助 Agent 在全量渲染前完成构图、字幕与穿帮审计。
- **分片并发渲染 + FFmpeg 压制**：`scripts/render_parallel.mjs` 按 Chunk 隔离启动无头浏览器防止内存泄漏，支持 `24fps` 黄金比例导出与临时帧自动清理。

---

## 目录结构

```text
code-mv-director/
├── SKILL.md                      # 核心导演法则、双层渲染与无头避坑规范、6 阶段工作流
├── package.json                  # Node 脚本与依赖配置
├── LICENSE                       # MIT 开源协议
├── references/
│   └── styles-cookbook.md        # Style 0（经典 Claude 绘本风）+ 10 大画风配方与排版安全规范
├── scripts/
│   ├── analyze_audio.py          # 音频骨架分析（支持单/立体声 WAV、scipy 频谱通量、LRC 融合）
│   ├── contact_sheet.mjs         # 无头浏览器截取总览与转场自检接触表
│   └── render_parallel.mjs       # 多进程并发分片渲染 + FFmpeg / imageio_ffmpeg 压制 MP4
└── templates/
    └── mv_starter/               # 混合双层 MV 启动模板
        ├── index.html            # 交互预览播放器 + ?render=1&t= 无头渲染入口
        ├── characters.js         # 模块化角色 Rig（含通用角色与 Clawd 双人适配）
        ├── fx.js                 # 运镜、节拍响应与粒子/氛围特效库
        ├── scenes.js             # 离屏背景缓存与分镜示例
        └── song-data.js          # 示例歌曲时间轴与节拍数据结构
```

---

## 安装到 AI 编程工具

### 方式一：通过 Git 克隆到技能目录

- **Antigravity（全局生效）**：
  ```bash
  git clone https://github.com/Xeayy/code-mv-director.git ~/.gemini/config/skills/code-mv-director
  ```
- **Antigravity（当前工作区生效）**：
  ```bash
  git clone https://github.com/Xeayy/code-mv-director.git .agents/skills/code-mv-director
  ```
- **Claude Code / Cursor / Codex**：
  ```bash
  git clone https://github.com/Xeayy/code-mv-director.git ~/.claude/skills/code-mv-director
  ```

### 方式二：通过 Skills CLI 安装

```bash
npx skills add Xeayy/code-mv-director -g
```

---

## 本机运行依赖（轻量推荐）

1. **Node.js (v18+) + 轻量 Puppeteer（免下载完整 Chromium）**  
   若本机已安装 Chrome 或 Edge，脚本会自动探测本机浏览器，建议跳过 Chromium 下载：
   ```powershell
   $env:PUPPETEER_SKIP_DOWNLOAD="true"; npm install
   ```

2. **FFmpeg（用于最终合成音频与 MP4）**  
   脚本会优先查找全局 `ffmpeg`，若未安装则尝试复用 Python 的 `imageio_ffmpeg`；也可通过以下命令全局安装（Windows）：
   ```powershell
   winget install Gyan.FFmpeg
   ```

3. **Python（推荐 `numpy` + `scipy`，可选 `librosa`）**  
   `scripts/analyze_audio.py` 安装 `numpy + scipy` 即可运行高精度频谱通量 BPM 与低频底鼓重拍检测；零依赖环境下也支持单/立体声 WAV 原生解析。

---

## 快速体验启动模板

```bash
python -m http.server 8765 --directory templates/mv_starter
```

浏览器打开 `http://127.0.0.1:8765/index.html` 即可预览自带镜头快捷跳转、空格/方向键控速、12fps 呼吸抖线、微运镜与预烘焙纸纹的演示动画。
