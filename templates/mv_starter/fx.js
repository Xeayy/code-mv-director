/**
 * Shared FX library for Code-to-MV Director starter template:
 * cached backdrops, deterministic camera, beat/intensity helpers and hand-painted particle systems.
 * Everything is a pure function of song time t (no wall clock, no Math.random).
 */
import { SONG_DATA } from "./song-data.js";
import {
  mulberry32,
  wobblyCircle,
  wobblyLine,
  wobblyRect,
  drawWatercolorBlotch,
  clamp01,
  lerp,
  easeInOutCubic,
} from "./characters.js";

export const INK = "#262322";

/* ------------------------------------------------------------------ */
/* Offscreen backdrop cache                                            */
/* ------------------------------------------------------------------ */
const bgCache = new Map();

export function getCachedBackdrop(key, width, height, painter) {
  const fullKey = `${key}_${width}x${height}`;
  if (bgCache.has(fullKey)) return bgCache.get(fullKey);
  const off = document.createElement("canvas");
  off.width = width;
  off.height = height;
  painter(off.getContext("2d"), width, height);
  bgCache.set(fullKey, off);
  return off;
}

export function paintPaperBase(octx, width, height, topCol, midCol, botCol, blotchColors, seed) {
  const rng = mulberry32(seed);
  const grad = octx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, topCol);
  grad.addColorStop(0.58, midCol);
  grad.addColorStop(1, botCol);
  octx.fillStyle = grad;
  octx.fillRect(0, 0, width, height);
  for (let i = 0; i < 16; i++) {
    drawWatercolorBlotch(
      octx,
      rng() * width,
      rng() * height * 0.82,
      90 + rng() * 190,
      blotchColors[i % blotchColors.length],
      rng,
      2
    );
  }
}

/* ------------------------------------------------------------------ */
/* Beat / energy helpers                                               */
/* ------------------------------------------------------------------ */
function lastIndexLE(arr, t) {
  let lo = 0;
  let hi = arr.length - 1;
  let ans = -1;
  while (lo <= hi) {
    const m = (lo + hi) >> 1;
    if (arr[m] <= t) {
      ans = m;
      lo = m + 1;
    } else hi = m - 1;
  }
  return ans;
}

export function pulseAt(list, t, decay = 0.28) {
  const i = lastIndexLE(list, t);
  if (i < 0) return 0;
  const d = t - list[i];
  return d < decay ? Math.pow(1 - d / decay, 2) : 0;
}

export function lastEventTime(list, t) {
  const i = lastIndexLE(list, t);
  return i < 0 ? -999 : list[i];
}

export const beatPulseAt = (t) => pulseAt(SONG_DATA.beats || [], t, 0.28);
export const downbeatPulse = (t) => pulseAt(SONG_DATA.downbeats || [], t, 0.45);
export const accentPulse = (t) => pulseAt(SONG_DATA.accents || [], t, 0.5);

/** Beat index parity helper for dance moves (+1 / -1 alternating per beat). */
export function beatSide(t) {
  const bpm = SONG_DATA.bpm || 120;
  const step = 60 / bpm;
  const first = (SONG_DATA.beats && SONG_DATA.beats[0]) || 0;
  return Math.floor((t - first) / step) % 2 === 0 ? 1 : -1;
}

export function intensityAt(t) {
  const secs = SONG_DATA.sections || [];
  if (!secs.length) return 0.5;
  let idx = secs.length - 1;
  for (let i = 0; i < secs.length; i++) {
    if (t < secs[i].end) {
      idx = i;
      break;
    }
  }
  const cur = secs[idx];
  const prev = idx > 0 ? secs[idx - 1] : cur;
  return lerp(prev.intensity, cur.intensity, easeInOutCubic((t - cur.start) / 1.2));
}

/* ------------------------------------------------------------------ */
/* Camera: handheld drift + per-shot Ken Burns + beat push             */
/* ------------------------------------------------------------------ */
export function applyCamera(ctx, w, h, t, beatPulse, shot) {
  const I = intensityAt(t);
  const dp = downbeatPulse(t);
  const cam = (shot && shot.cam) || {};
  const local = shot ? clamp01((t - shot.start) / Math.max(0.001, shot.end - shot.start)) : 0;
  const e = easeInOutCubic(local);

  const handX = Math.sin(t * 0.71) * 5 + Math.sin(t * 1.93 + 1.3) * 2.2;
  const handY = Math.cos(t * 0.59) * 4 + Math.sin(t * 1.61 + 0.4) * 1.8;
  const rot = Math.sin(t * 0.43) * 0.0045 + Math.sin(t * 1.27) * 0.0015;
  const zoom =
    1.035 * lerp(cam.z0 ?? 1.0, cam.z1 ?? 1.04, e) * (1 + beatPulse * 0.006 * I + dp * 0.011 * I);
  const panX = lerp(cam.x0 ?? 0, cam.x1 ?? 0, e) * w;
  const panY = lerp(cam.y0 ?? 0, cam.y1 ?? 0, e) * h;

  ctx.translate(w / 2 + handX + panX, h / 2 + handY + panY);
  ctx.rotate(rot);
  ctx.scale(zoom, zoom);
  ctx.translate(-w / 2, -h / 2);
}

/* ------------------------------------------------------------------ */
/* Atmosphere                                                          */
/* ------------------------------------------------------------------ */
export function drawLightLeak(ctx, w, h, t, strength = 0.14) {
  const p = (t * 0.045) % 1;
  const cx = lerp(-0.5, 1.5, p) * w;
  const g = ctx.createLinearGradient(cx - 420, 0, cx + 420, h * 0.35);
  g.addColorStop(0, "rgba(255, 214, 160, 0)");
  g.addColorStop(0.5, `rgba(255, 214, 160, ${strength.toFixed(3)})`);
  g.addColorStop(1, "rgba(255, 214, 160, 0)");
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

export function drawFloatingMotes(ctx, width, height, t, beatPulse, count, color, rng, driftUp = true) {
  ctx.save();
  ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    const baseX = ((i * 193 + 77) % (width - 120)) + 60;
    const x = baseX + Math.sin(t * 1.4 + i * 1.7) * 28;
    const speed = 34 + (i % 5) * 14;
    const y = driftUp
      ? height * 0.88 - ((t * speed + i * 131) % (height * 0.78))
      : height * 0.1 + ((t * speed + i * 131) % (height * 0.75));
    const r = (4 + (i % 4) * 2.2) * (1 + beatPulse * 0.35);
    wobblyCircle(ctx, x, y, r, rng, 0.9, 10);
    ctx.fill();
  }
  ctx.restore();
}

export function drawBokeh(ctx, w, h, t, { count = 10, rgb = "255, 226, 170", alpha = 0.16, seed = 7, speed = 1, yMin = 0, yMax = 1, rMin = 30, rMax = 90 } = {}) {
  const r0 = mulberry32(seed);
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  for (let i = 0; i < count; i++) {
    const bx = r0() * w;
    const by = lerp(yMin, yMax, r0()) * h;
    const br = rMin + r0() * (rMax - rMin);
    const sp = (6 + r0() * 16) * speed;
    const ph = r0() * 6.283;
    const x = ((bx + t * sp) % (w + 2 * br)) - br;
    const y = by + Math.sin(t * 0.5 + ph) * 18;
    const a = alpha * (0.6 + 0.4 * Math.sin(t * 0.9 + ph));
    const g = ctx.createRadialGradient(x, y, 0, x, y, br);
    g.addColorStop(0, `rgba(${rgb}, ${a.toFixed(3)})`);
    g.addColorStop(0.7, `rgba(${rgb}, ${(a * 0.45).toFixed(3)})`);
    g.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x - br, y - br, br * 2, br * 2);
  }
  ctx.restore();
}

export function drawGrassForeground(ctx, w, h, t, rng, { baseY = h * 0.985, count = 44, color = "rgba(98, 134, 94, 0.88)", height = 120, wind = 1, beat = 0, scroll = 0 } = {}) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  const span = w + 80;
  for (let i = 0; i < count; i++) {
    let x = (i / count) * span - 40 + ((i * 37) % 23);
    if (scroll) x = ((((x - t * scroll) % span) + span) % span) - 40;
    const bh = height * (0.55 + (((i * 53) % 41) / 41) * 0.6);
    const sway = Math.sin(t * 1.8 + i * 0.7) * 12 * wind + Math.sin(t * 0.6 + i * 0.23) * 7 * wind + beat * 7;
    ctx.lineWidth = 5 + (i % 3) * 1.5;
    ctx.beginPath();
    ctx.moveTo(x, baseY + 30);
    ctx.quadraticCurveTo(x + sway * 0.4 + (rng() - 0.5) * 1.5, baseY - bh * 0.5, x + sway, baseY - bh);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawButterfly(ctx, x, y, s, t, color, rng) {
  const flap = 0.25 + Math.abs(Math.sin(t * 13)) * 0.75;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = color;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  wobblyCircle(ctx, -9 * flap, -4, 10, rng, 0.8, 10, flap, 1.0);
  ctx.fill();
  ctx.stroke();
  wobblyCircle(ctx, 9 * flap, -4, 10, rng, 0.8, 10, flap, 1.0);
  ctx.fill();
  ctx.stroke();
  wobblyLine(ctx, 0, -10, 0, 8, rng, 0.6, 3);
  ctx.restore();
}

export function drawRain(ctx, w, h, t, rng, { count = 40, alpha = 0.5, speed = 880, slant = 8, maxY = h, len = 32 } = {}) {
  ctx.save();
  ctx.strokeStyle = `rgba(236, 240, 242, ${alpha.toFixed(3)})`;
  ctx.lineWidth = 2.4;
  for (let i = 0; i < count; i++) {
    const rx = ((i * 97 + t * 110) % (w + 60)) - 30;
    const ry = (i * 163 + t * speed) % maxY;
    wobblyLine(ctx, rx, ry, rx - slant, ry + len, rng, 1.2, 2);
  }
  ctx.restore();
}

export function drawRipples(ctx, t, rng, points, { color = "rgba(236, 240, 242, 0.45)", period = 1.1, maxR = 46 } = {}) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.2;
  points.forEach(([px, py], i) => {
    const k = ((t / period + i * 0.37) % 1 + 1) % 1;
    ctx.globalAlpha = 1 - k;
    wobblyCircle(ctx, px, py, 6 + k * maxR, rng, 1.2, 16, 1, 0.32);
    ctx.stroke();
  });
  ctx.restore();
}

export function drawPetals(ctx, w, h, t, rng, { count = 18, colors = ["rgba(232, 141, 150, 0.75)"], fall = 1, wind = 1, seed = 0, size = 9, rise = false } = {}) {
  ctx.save();
  ctx.strokeStyle = "rgba(38, 35, 34, 0.25)";
  ctx.lineWidth = 1.5;
  for (let i = 0; i < count; i++) {
    const k = i + seed * 17;
    const speed = (60 + (k % 5) * 22) * fall;
    let y = ((k * 263 + t * speed) % (h + 120)) - 60;
    if (rise) y = h - y;
    const x = ((k * 197 + t * 26 * wind) % (w + 120)) - 60 + Math.sin(t * 1.3 + k) * 36 * wind;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(t * (0.8 + (k % 3) * 0.5) + k);
    ctx.fillStyle = colors[k % colors.length];
    wobblyCircle(ctx, 0, 0, size * (0.8 + (k % 4) * 0.15), rng, 1.0, 10, 1.6, 0.75 * Math.abs(Math.cos(t * 2 + k)) + 0.25);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

export function drawSnow(ctx, w, h, t, rng, count = 40) {
  ctx.save();
  ctx.fillStyle = "rgba(250, 247, 240, 0.85)";
  for (let i = 0; i < count; i++) {
    const y = ((i * 211 + t * (50 + (i % 4) * 15)) % (h + 40)) - 20;
    const x = ((i * 173) % w) + Math.sin(t * 0.9 + i) * 24;
    wobblyCircle(ctx, x, y, 4 + (i % 3) * 2, rng, 0.8, 8);
    ctx.fill();
  }
  ctx.restore();
}

export function drawLantern(ctx, x, y, s, t, rng, glow = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 90);
  g.addColorStop(0, `rgba(255, 210, 140, ${(0.55 * glow).toFixed(3)})`);
  g.addColorStop(1, "rgba(255, 210, 140, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(-90, -90, 180, 180);
  ctx.fillStyle = "#E9A25C";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  wobblyCircle(ctx, 0, 0, 26, rng, 1.4, 14, 0.85, 1.05);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "rgba(255, 236, 190, 0.75)";
  wobblyCircle(ctx, -4, -4, 10, rng, 0.8, 10, 0.8, 1.1);
  ctx.fill();
  ctx.fillStyle = "#8A6D53";
  wobblyRect(ctx, -12, -32, 24, 7, rng, 0.8);
  ctx.fill();
  ctx.stroke();
  wobblyRect(ctx, -10, 25, 20, 6, rng, 0.8);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function heartPoint(theta) {
  const s = Math.sin(theta);
  return [16 * s * s * s, -(13 * Math.cos(theta) - 5 * Math.cos(2 * theta) - 2 * Math.cos(3 * theta) - Math.cos(4 * theta))];
}

export function drawFireflies(ctx, w, h, t, { count = 24, seed = 3, area = [0, 0, 1, 1], heart = 0, heartCenter = [0.5, 0.45], heartScale = 16, beat = 0 } = {}) {
  const r0 = mulberry32(seed);
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  for (let i = 0; i < count; i++) {
    const bx = lerp(area[0], area[2], r0()) * w;
    const by = lerp(area[1], area[3], r0()) * h;
    const ph = r0() * 6.283;
    let x = bx + Math.sin(t * 0.7 + ph) * 40 + Math.sin(t * 1.9 + ph * 2) * 12;
    let y = by + Math.cos(t * 0.6 + ph) * 34;
    if (heart > 0) {
      const [hx, hy] = heartPoint((i / count) * Math.PI * 2 + t * 0.15);
      const tx = heartCenter[0] * w + hx * heartScale;
      const ty = heartCenter[1] * h + hy * heartScale;
      x = lerp(x, tx, heart);
      y = lerp(y, ty, heart);
    }
    const a = 0.45 + 0.4 * Math.sin(t * 3 + ph) + beat * 0.2;
    const rr = 16 + beat * 6;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rr);
    g.addColorStop(0, `rgba(255, 238, 170, ${clamp01(a).toFixed(3)})`);
    g.addColorStop(0.35, `rgba(255, 220, 130, ${(clamp01(a) * 0.5).toFixed(3)})`);
    g.addColorStop(1, "rgba(255, 220, 130, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - rr, y - rr, rr * 2, rr * 2);
  }
  ctx.restore();
}

export function drawStars(ctx, w, h, t, rng, { count = 30, yMax = 0.45, seed = 11 } = {}) {
  const r0 = mulberry32(seed);
  ctx.save();
  for (let i = 0; i < count; i++) {
    const x = r0() * w;
    const y = r0() * h * yMax;
    const ph = r0() * 6.283;
    const a = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(t * 2.2 + ph));
    ctx.fillStyle = `rgba(246, 231, 193, ${a.toFixed(3)})`;
    wobblyCircle(ctx, x, y, 2.2 + (i % 3), rng, 0.6, 6);
    ctx.fill();
  }
  ctx.restore();
}

export function drawClockDial(ctx, cx, cy, r, minAngle, hourAngle, rng, color = "rgba(250, 247, 240, 0.45)") {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  wobblyCircle(ctx, 0, 0, r, rng, 3.2, 32);
  ctx.stroke();
  wobblyCircle(ctx, 0, 0, r * 0.89, rng, 2.2, 28);
  ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    wobblyLine(ctx, Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78, Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86, rng, 1, 2);
  }
  wobblyLine(ctx, 0, 0, Math.cos(minAngle) * r * 0.68, Math.sin(minAngle) * r * 0.68, rng, 1.5, 5);
  wobblyLine(ctx, 0, 0, Math.cos(hourAngle) * r * 0.44, Math.sin(hourAngle) * r * 0.44, rng, 1.5, 4);
  ctx.restore();
}

export function drawSunRays(ctx, cx, cy, t, { count = 14, inner = 120, outer = 1100, color = "rgba(255, 226, 160, 0.14)", speed = 0.05, width = 0.09 } = {}) {
  ctx.save();
  ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + t * speed;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a - width * 0.3) * inner, cy + Math.sin(a - width * 0.3) * inner);
    ctx.lineTo(cx + Math.cos(a - width) * outer, cy + Math.sin(a - width) * outer);
    ctx.lineTo(cx + Math.cos(a + width) * outer, cy + Math.sin(a + width) * outer);
    ctx.lineTo(cx + Math.cos(a + width * 0.3) * inner, cy + Math.sin(a + width * 0.3) * inner);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function drawSpeedLines(ctx, w, h, t, rng, { count = 14, alpha = 0.32, speed = 1700, yMin = 0.2, yMax = 0.95 } = {}) {
  ctx.save();
  ctx.strokeStyle = `rgba(250, 247, 240, ${alpha.toFixed(3)})`;
  ctx.lineWidth = 3;
  for (let i = 0; i < count; i++) {
    const y = lerp(yMin, yMax, ((i * 0.618) % 1)) * h;
    const len = 120 + ((i * 53) % 150);
    const x = w + 200 - ((t * speed + i * 311) % (w + 500));
    wobblyLine(ctx, x, y, x + len, y, rng, 1.5, 3);
  }
  ctx.restore();
}

export function drawExpandingRings(ctx, cx, cy, t, times, { color = "rgba(255, 236, 190, 0.5)", life = 1.4, maxR = 520 } = {}, rng) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  const i = lastIndexLE(times, t);
  for (let k = Math.max(0, i - 2); k <= i; k++) {
    const age = t - times[k];
    if (age < 0 || age > life) continue;
    ctx.globalAlpha = (1 - age / life) * 0.8;
    wobblyCircle(ctx, cx, cy, 60 + (age / life) * maxR, rng, 3, 32);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawPolaroidFrame(ctx, cx, cy, w, h, rng, tilt = 0) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tilt);
  ctx.fillStyle = "rgba(38, 35, 34, 0.14)";
  wobblyRect(ctx, -w / 2 + 12, -h / 2 + 16, w, h, rng, 2.5);
  ctx.fill();
  ctx.fillStyle = "#FAF7F0";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  wobblyRect(ctx, -w / 2, -h / 2, w, h, rng, 2.2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawTree(ctx, x, y, s, t, rng, { season = "summer", apples = 0, sway = 1 } = {}) {
  const palettes = {
    spring: ["rgba(132, 170, 120, 0.85)", "rgba(242, 184, 192, 0.85)", "rgba(250, 214, 220, 0.8)"],
    summer: ["rgba(112, 156, 104, 0.9)", "rgba(132, 176, 118, 0.85)", "rgba(96, 140, 92, 0.85)"],
    autumn: ["rgba(217, 143, 78, 0.9)", "rgba(230, 179, 92, 0.88)", "rgba(196, 110, 70, 0.85)"],
    winter: [],
  };
  const sw = Math.sin(t * 1.1) * 6 * sway;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = "#8A6D53";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-26, 0);
  ctx.quadraticCurveTo(-18, -120, -12 + sw * 0.3, -230);
  ctx.lineTo(12 + sw * 0.3, -230);
  ctx.quadraticCurveTo(18, -120, 26, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  wobblyLine(ctx, -4 + sw * 0.3, -180, -90 + sw * 0.7, -260, rng, 2, 4);
  wobblyLine(ctx, 4 + sw * 0.3, -200, 95 + sw * 0.7, -275, rng, 2, 4);
  wobblyLine(ctx, sw * 0.4, -225, 10 + sw, -330, rng, 2, 4);

  const cols = palettes[season] || palettes.summer;
  if (cols.length) {
    const blobs = [[-95, -280, 90], [95, -290, 95], [0, -350, 110], [-40, -250, 80], [55, -240, 80]];
    blobs.forEach(([bx, by, br], i) => {
      drawWatercolorBlotch(ctx, bx + sw * (0.8 + i * 0.1), by, br, cols[i % cols.length], rng, 2);
    });
  } else {
    ctx.fillStyle = "rgba(250, 247, 240, 0.95)";
    [[-90 + sw * 0.7, -262], [95 + sw * 0.7, -277], [10 + sw, -332]].forEach(([sx, sy]) => {
      wobblyCircle(ctx, sx, sy, 16, rng, 1.2, 10, 1.6, 0.6);
      ctx.fill();
    });
  }
  const applePos = [[-70, -270], [60, -300], [10, -360], [-20, -235], [100, -255], [-110, -310]];
  for (let i = 0; i < Math.min(apples, applePos.length); i++) {
    const [ax, ay] = applePos[i];
    ctx.fillStyle = "#D9534F";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    wobblyCircle(ctx, ax + sw * 0.9, ay, 12, rng, 1, 10);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}
