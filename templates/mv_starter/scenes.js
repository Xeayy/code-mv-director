/**
 * Starter 3-Shot Storyboard Renderer with Offscreen Caching, Camera Drift & 12fps Line Boil.
 */
import { drawClawd, mulberry32, wobblyLine, wobblyCircle, easeOutCubic } from "./characters.js";
import { applyCamera, getCachedBackdrop, paintPaperBase, drawGrassForeground, drawRain, drawBokeh } from "./fx.js";

export const SHOT_LIST = [
  { id: 1, act: "第一幕", start: 0.0, end: 6.0, title: "01 雨夜路灯", darkBg: true, cam: { z0: 1.0, z1: 1.06 } },
  { id: 2, act: "第二幕", start: 6.0, end: 12.0, title: "02 水洼纸船", darkBg: true, cam: { z0: 1.02, z1: 1.0 } },
  { id: 3, act: "第三幕", start: 12.0, end: 18.0, title: "03 晨光同行", darkBg: false, cam: { z0: 1.0, z1: 1.07 } },
];

export const SHOT_CUTS = SHOT_LIST.slice(1).map((s) => s.start);

function getShotIndex(t) {
  for (let i = 0; i < SHOT_LIST.length; i++) {
    if (t < SHOT_LIST[i].end) return i;
  }
  return SHOT_LIST.length - 1;
}

export function getActiveShotInfo(t) {
  return SHOT_LIST[getShotIndex(t)];
}

export function renderShot(ctx, width, height, t, beatPulse) {
  const idx = getShotIndex(t);
  const shot = SHOT_LIST[idx];
  const boilTick = Math.floor(t * 12);

  ctx.save();
  applyCamera(ctx, width, height, t, beatPulse, shot);

  if (idx === 0) {
    const bg = getCachedBackdrop("starter_s1", width, height, (octx, w, h) => {
      paintPaperBase(octx, w, h, "#1F2A36", "#394D5E", "#242830", ["rgba(92, 122, 137, 0.14)"], 101);
    });
    ctx.drawImage(bg, 0, 0, width, height);
    const rng = mulberry32(10000 + boilTick);

    const glowR = 230 + beatPulse * 35;
    const lampGrad = ctx.createRadialGradient(width * 0.72, height * 0.34, 12, width * 0.72, height * 0.34, glowR);
    lampGrad.addColorStop(0, "rgba(255, 224, 150, 0.85)");
    lampGrad.addColorStop(1, "rgba(255, 200, 110, 0)");
    ctx.fillStyle = lampGrad;
    ctx.fillRect(0, 0, width, height);

    drawRain(ctx, width, height, t, rng, { count: 40, alpha: 0.45 });
    drawClawd(ctx, t, {
      x: width * 0.44,
      y: height * 0.66,
      scale: 1.55,
      color: "#DA7756",
      scarfColor: "#485E6B",
      pose: "stand",
      emotion: "calm",
      prop: "umbrella",
      beatPulse,
      shotIndex: 1,
    });
  } else if (idx === 1) {
    const localT = t - 6.0;
    const bg = getCachedBackdrop("starter_s2", width, height, (octx, w, h) => {
      paintPaperBase(octx, w, h, "#3B5263", "#6F8EA0", "#4B5D6B", ["rgba(217, 130, 91, 0.10)"], 201);
    });
    ctx.drawImage(bg, 0, 0, width, height);
    const rng = mulberry32(20000 + boilTick);

    const rippleR = 40 + ((localT * 90) % 240);
    ctx.strokeStyle = `rgba(245, 239, 230, ${0.55 - (rippleR / 280) * 0.5})`;
    ctx.lineWidth = 3;
    wobblyCircle(ctx, width * 0.5, height * 0.62, rippleR, rng, 3, 24);
    ctx.stroke();

    const boatX = width * (0.25 + easeOutCubic(localT / 6.0) * 0.52);
    const boatY = height * 0.61 + Math.sin(t * 3.5) * 8;
    ctx.save();
    ctx.translate(boatX, boatY);
    ctx.rotate(Math.sin(t * 2.5) * 0.06);
    ctx.fillStyle = "#F5EFE6";
    ctx.strokeStyle = "#262322";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-65, 0);
    ctx.lineTo(65, 0);
    ctx.lineTo(42, 32);
    ctx.lineTo(-42, 32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-28, 0);
    ctx.lineTo(0, -48);
    ctx.lineTo(28, 0);
    ctx.closePath();
    ctx.fillStyle = "#DA7756";
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else {
    const localT = t - 12.0;
    const bg = getCachedBackdrop("starter_s3", width, height, (octx, w, h) => {
      paintPaperBase(octx, w, h, "#8CA8B8", "#F0C79E", "#FAF0DC", ["rgba(242, 204, 143, 0.22)"], 301);
    });
    ctx.drawImage(bg, 0, 0, width, height);
    const rng = mulberry32(30000 + boilTick);

    drawBokeh(ctx, width, height, t, { count: 9, rgb: "255, 228, 170", alpha: 0.22 });
    drawClawd(ctx, t, {
      x: width * (0.34 + (localT / 6.0) * 0.08),
      y: height * 0.66,
      scale: 1.56,
      color: "#E88D96",
      hairpinColor: "#FAF7F0",
      pose: "walk",
      emotion: "happy",
      beatPulse,
      shotIndex: 3,
      seedOffset: 1,
    });
    drawClawd(ctx, t, {
      x: width * (0.58 + (localT / 6.0) * 0.08),
      y: height * 0.66,
      scale: 1.56,
      color: "#DA7756",
      scarfColor: "#485E6B",
      pose: "walk",
      emotion: "happy",
      beatPulse,
      shotIndex: 3,
      seedOffset: 2,
    });
    drawGrassForeground(ctx, width, height, t, rng, { color: "rgba(104, 140, 98, 0.55)", beat: beatPulse });
  }
  ctx.restore();

  // Smooth cream-paper cross-dissolve across shot boundaries
  const fadeDur = 0.4;
  let dissolveAlpha = 0;
  if (idx > 0 && t - shot.start < fadeDur) dissolveAlpha = Math.max(dissolveAlpha, (1 - (t - shot.start) / fadeDur) * 0.42);
  if (idx < SHOT_LIST.length - 1 && shot.end - t < fadeDur) dissolveAlpha = Math.max(dissolveAlpha, (1 - (shot.end - t) / fadeDur) * 0.42);
  if (dissolveAlpha > 0.01) {
    ctx.fillStyle = `rgba(250, 247, 240, ${dissolveAlpha.toFixed(3)})`;
    ctx.fillRect(0, 0, width, height);
  }
}
