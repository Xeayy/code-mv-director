# Code-to-MV Procedural Styles Cookbook / 代码画风配方库

[English](#english) | [简体中文](#简体中文)

> **Golden Rule / 核心原则**: Never render raw, unstyled `rect()` / `ellipse()` or pure `#000000` / `#ffffff`. Achieve physical print & hand-crafted warmth via procedural textures, organic jittered strokes, and layered paper compositing.

---

## English

### Style 0: Classic Clawd & Ink (Signature Default Preset)
- **Best For**: Viral storytelling ballads, warm memories, gentle duets, witty narrative & short-film MVs.
- **Palette**: Cream rice paper `#FAF7F0`, terracotta coral orange `#DA7756`, sakura pink `#E88D9E` / `#E88D96` (classic orange + pink duo), charcoal ink `#262322`, slate blue `#6E8A99`, warm butter yellow `#F2CC8F`.
- **Recipe**:
  - **Visual Soul**: Dip-pen ink + soft watercolor washes on thick cotton sketch paper, letting fills slightly breathe past ink edges rather than snapping to sterile machine lines.
  - **12fps Line Boil**: Re-seed line jitter with `Math.floor(t * 12)` so even still poses gently breathe.
  - **Signature Protagonist (`drawClawd`)**: Modular rig in `templates/mv_starter/characters.js` (solo `#DA7756` terracotta or orange `#DA7756` + pink `#E88D9E`/`#E88D96` duo distinguished by scarf/hairpin), expressive via squash & stretch, blinking, blushing, and tears.

### Style 1: Watercolour & Ink (`p5.brush`)
- **Best For**: Folk ballads, nostalgic storytelling, soft healing moods.
- **Palette**: Warm off-white `#F5EFE6`, charcoal ink `#262322`, misty slate `#5C7A89`, dusk orange `#D9825B`.
- **Recipe**: Layered radial watercolor washes + dark backrun edge strokes, `12fps` `wobblyLine` contours, and offscreen-cached paper washes computed once per shot cut.

### Style 2: Chinese Ink Wash
- **Best For**: Guofeng / classical Chinese, wuxia, historical ballads.
- **Palette**: Xuan paper `#F2ECE1`, scorched ink `#1A1A1A`, mist gray `#8C8881`, vermilion seal `#B83B32`.
- **Recipe**: >= 40% intentional negative space, multi-opacity noisy mountain ridges, radial dry-brush ("flying white") & ink splatter particles on beat peaks, and vermilion stamp accents on chorus drops.

### Style 3: Shadow Play (Piying)
- **Best For**: Folk opera, suspense, dramatic historical tales.
- **Palette**: Aged parchment `#E8C68E`, backlit amber `#C47F35`, silhouette black `#1E140E`, translucent jade `#3D8B7D`.
- **Recipe**: Flickering radial oil-lamp vignette + hinged articulated puppet limbs joined by visible rivet pins with slight translucent tinting.

### Style 4: Ukiyo-e Woodblock
- **Best For**: Eastern fantasy, ocean/fate themes, high-drive rock.
- **Palette**: Washi cream `#EFE5CD`, Prussian blue `#1D3E5E`, indigo `#4F7B99`, sunset vermilion `#C8553D`.
- **Recipe**: Variable-weight woodcut contours, concentric wave/cloud arcs with fractal foam claws, and deliberate 2px misregistration on color blocks.

### Style 5: Retro Pixel Art
- **Best For**: Upbeat electronic, anime energy, youth nostalgia, City Pop.
- **Palette**: PICO-8 / 16-color limit (e.g., `#1D2B53`, `#FF004D`, `#FFEC27`).
- **Recipe**: Render to a low-res offscreen Canvas (`270×480` portrait or `320×180` landscape) with `ctx.imageSmoothingEnabled = false`, then integer-upscale; use `2×2` Bayer dithering and `8fps`/`12fps` stepped motion.

### Style 6: Paper Collage / Pop-up Book
- **Best For**: Fairy tales, whimsical romance, bright indie pop.
- **Palette**: Kraft paper `#D8C3A5`, mint cardstock `#8E9AAF`, coral pink `#E98074`, deep gray `#3D3A35`.
- **Recipe**: Micro-serrated torn-paper polygon edges + soft `shadowBlur` drop shadows for paper thickness, differential parallax speeds, and page-fold cut transitions.

### Style 7: Crayon Picture Book
- **Best For**: Coming-of-age, school memories, innocent warmth.
- **Palette**: Sketchbook cream `#FAF6EE`, sky crayon `#6FA3D2`, sunflower `#F2C14E`, meadow green `#73A580`.
- **Recipe**: Hatch-filled interiors using angled short crayon strokes with varying weight and paper-tooth gaps instead of flat solid fills.

### Style 8: Risograph Print
- **Best For**: Retro modern, psychedelic synth, urban night, indie edge.
- **Palette**: Fluorescent pink `#FF48B0`, cobalt `#0078BF`, bright yellow `#FFE800`, paper `#F7F4EB`.
- **Recipe**: Strict 2–3 ink overprinting with `globalCompositeOperation = 'multiply'`, 3–5px deliberate plate misregistration kicking on drum hits, and halftone dot shading.

### Style 9: 1930s Rubber-Hose Cartoon
- **Best For**: Jazz, swing, playful satire, quirky storytelling.
- **Palette**: Vintage film gray `#E2DCCD`, carbon black `#22201E`, sepia brown `#6B5E52`.
- **Recipe**: Monochrome + film grain, vertical film scratches, gate weave flicker, elbowless quadratic-Bezier limbs, and BPM-locked vertical bounce on every beat.

### Style 10: Continuous One-Stroke Line Art
- **Best For**: Minimalist philosophy, late-night monologue, instrumental/solo dance.
- **Palette**: Deep charcoal `#121214` + luminous gold `#E6C27A`, or off-white `#F7F5F0` + fine ink `#1F1F24`.
- **Recipe**: One continuous Catmull-Rom spline smoothly morphing key anchor shapes over time `t` (profile -> ocean waves -> birds -> clock).

### Lyric Typography, Duo Staging & Headless Safety Rules
- **Font Stack**: `"Source Han Serif SC", "Noto Serif SC", "Songti SC", "STKaiti", "KaiTi", "Microsoft YaHei", serif`.
- **Lyric Safe Zones**: Portrait `1080×1920` at bottom `72%–85%` Y (clearing right-side social icons and bottom caption bars); Landscape `1920×1080` at bottom `82%–92%` Y.
- **Contrast Switching**: Dark ink text on translucent cream pill (`rgba(250, 247, 240, 0.86)`) over bright backgrounds; warm white text on dark translucent pill (`rgba(28, 36, 48, 0.74)`) over night scenes. Never use `backdrop-filter: blur()` in headless rendering.
- **Duo Staging & Shared Props**: Keep `>= 0.22 × width` spacing between hugging/close Clawd characters (at ~1.8 scale) so arms meet without crossing faces; anchor shared props (umbrellas, apples) at the scene midpoint rather than an outer arm.
- **Pre-Baked Paper Grain**: Bake the `180×180` grain tile once at load time (`#paperGrain`) instead of per-frame SVG `feTurbulence` filters (~2× faster headless export).

---

## 简体中文

### 0. 经典 Claude 绘本手绘风 (爆款默认预设)
- **适用曲风**：百搭叙事抒情、治愈回忆、轻快吐槽与微电影 MV（如《我们俩》《漠河舞厅》《晴天》）。
- **推荐色板**：奶油宣纸底 `#FAF7F0`、陶土珊瑚橘 `#DA7756`、温柔樱花粉 `#E88D9E`/`#E88D96`（一橘一粉经典双人配色）、深炭墨线 `#262322`、烟灰蓝 `#6E8A99`、暖鹅黄 `#F2CC8F`。
- **实现配方**：蘸水钢笔 + 水彩微溢出质感、`Math.floor(t * 12)` 12fps 呼吸抖线，搭配 `templates/mv_starter/characters.js` 内置 `drawClawd()` 骨骼（可用围巾与发卡区分双主角）。

### 1. 手绘水彩与墨线 (`p5.brush`)
- **适用曲风**：抒情民谣、怀旧叙事、温柔治愈。
- **色板与配方**：`#F5EFE6` 纸底、`#262322` 炭墨、`#5C7A89` 烟雨蓝、`#D9825B` 暮色橘；多层半透明径向渐变 + Backrun 水渍边界、`12fps` `wobblyLine`，背景仅在切镜头时离屏缓存一次。

### 2. 中国水墨留白
- **适用曲风**：国风、古意、江湖武侠、侠气抒情（如《青花瓷》《赤伶》《发如雪》）。
- **色板与配方**：宣纸 `#F2ECE1`、焦墨 `#1A1A1A`、淡墨灰 `#8C8881`、朱砂印 `#B83B32`；保留 40%+ 留白，重拍触发放射状“飞白”与墨滴飞溅，副歌盖朱砂印章。

### 3. 东方皮影戏 / 4. 浮世绘木刻 / 5. 复古像素 / 6. 纸艺立体书 / 7. 蜡笔绘本 / 8. Risograph 孔版 / 9. 1930s 橡皮管 / 10. 极简一笔画
- **东方皮影戏**：`#E8C68E` 羊皮纸 + 铆钉关节铰链骨骼 + 油灯暗角。
- **浮世绘木刻**：`#EFE5CD` 和纸 + `#1D3E5E` 普鲁士蓝 + 同心卷浪 + 2px 手工套印错位。
- **复古像素**：`270×480` 低分辨率离屏绘制 + `imageSmoothingEnabled = false` 整数倍放大 + `2×2` Bayer 抖动。
- **纸艺立体书**：撕纸微锯齿多边形 + `shadowBlur` 层叠阴影 + 多层视差位移。
- **蜡笔绘本**：带纸纹留白的斜向排线短笔画填充，避免平滑纯色块。
- **Risograph 孔版**：2~3 色高饱和油墨 `multiply` 叠印 + 鼓点 3~5px 错位抖动 + 半调网点。
- **1930s 橡皮管**：黑白胶片颗粒与划痕 + 无肘关节曲线四肢 + 节拍弹性跳跃。
- **极简一笔画**：连续 Catmull-Rom 样条随时间 `t` 无缝形变（侧脸 → 海浪 → 飞鸟 → 时钟）。

### 中文歌词排版与构图安全规范
- **推荐字体栈**：`"Source Han Serif SC", "Noto Serif SC", "Songti SC", "STKaiti", "KaiTi", "Microsoft YaHei", serif`。
- **歌词安全区**：竖屏 `1080×1920` 置于底部 `72% ~ 85%`，横屏 `1920×1080` 置于底部 `82% ~ 92%`。
- **对比度与性能**：浅底配深字奶油底托，深底切换暖白字深底托，禁用高开销 `backdrop-filter: blur()`；纸纹噪点开屏烘焙为 `180×180` 贴图一次，性能提升约 2 倍；双人近距离合影保持 `>= 0.22 × width` 间距且共撑道具置于两人中点。
