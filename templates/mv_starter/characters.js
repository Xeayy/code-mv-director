/**
 * Deterministic Character Rig Blueprints & Hand-Painted Helpers (v2.1).
 * Includes:
 *  - drawCharacter(): Travel Coat protagonist rig
 *  - drawClawd(): Classic Claude Mascot rig (supports orange/pink duo, run/walk/sit/jump/sway,
 *                 beatHop, teary/happy/shy/sing/bliss emotions, hairpin/scarf, photo/apple/umbrella)
 *  - Organic hand-inked drawing primitives & easing utilities (zero unstyled rect/ellipse)
 */

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

export function lerp(a, b, t) {
  return a + (b - a) * clamp01(t);
}

export function easeOutCubic(x) {
  const c = clamp01(x);
  return 1 - Math.pow(1 - c, 3);
}

export function easeInOutCubic(x) {
  const c = clamp01(x);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

export function easeOutBack(x) {
  const c = clamp01(x);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(c - 1, 3) + c1 * Math.pow(c - 1, 2);
}

export function wobblyLine(ctx, x1, y1, x2, y2, rng, jitter = 2.0, segments = 6) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  for (let i = 1; i < segments; i++) {
    const p = i / segments;
    const x = x1 + (x2 - x1) * p + (rng() - 0.5) * jitter;
    const y = y1 + (y2 - y1) * p + (rng() - 0.5) * jitter;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

export function wobblyCircle(ctx, cx, cy, r, rng, jitter = 1.8, steps = 20, rxScale = 1, ryScale = 1) {
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const angle = (i / steps) * Math.PI * 2;
    const rad = r + (rng() - 0.5) * jitter;
    const x = cx + Math.cos(angle) * rad * rxScale;
    const y = cy + Math.sin(angle) * rad * ryScale;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

export function wobblyRect(ctx, x, y, w, h, rng, jitter = 1.6) {
  const pts = [
    [x, y],
    [x + w * 0.5, y],
    [x + w, y],
    [x + w, y + h * 0.5],
    [x + w, y + h],
    [x + w * 0.5, y + h],
    [x, y + h],
    [x, y + h * 0.5],
  ];
  ctx.beginPath();
  pts.forEach(([px, py], idx) => {
    const jx = px + (rng() - 0.5) * jitter;
    const jy = py + (rng() - 0.5) * jitter;
    if (idx === 0) ctx.moveTo(jx, jy);
    else ctx.lineTo(jx, jy);
  });
  ctx.closePath();
}

export function drawWatercolorBlotch(ctx, cx, cy, r, color, rng, layers = 3) {
  ctx.save();
  ctx.fillStyle = color;
  for (let i = 0; i < layers; i++) {
    const ox = (rng() - 0.5) * r * 0.22;
    const oy = (rng() - 0.5) * r * 0.22;
    const lr = r * (0.78 + rng() * 0.35);
    wobblyCircle(ctx, cx + ox, cy + oy, lr, rng, lr * 0.14, 18);
    ctx.fill();
  }
  ctx.restore();
}

export function drawApple(ctx, x, y, scale, rng) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const ink = "#262322";
  ctx.fillStyle = "rgba(217, 79, 79, 0.32)";
  wobblyCircle(ctx, 2, 2, 16, rng, 1.5, 14);
  ctx.fill();
  ctx.fillStyle = "#D9534F";
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3.2;
  wobblyCircle(ctx, 0, 0, 14, rng, 1.2, 14, 1.08, 0.96);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "rgba(250, 247, 240, 0.55)";
  wobblyCircle(ctx, -5, -5, 4, rng, 0.6, 8);
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.6;
  wobblyLine(ctx, 0, -12, 2, -21, rng, 0.7, 3);
  ctx.fillStyle = "#7BA072";
  wobblyCircle(ctx, 7, -18, 5, rng, 0.7, 8, 1.3, 0.7);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawHeartOrNote(ctx, x, y, size, color, rng, isHeart = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.strokeStyle = "#262322";
  ctx.lineWidth = 2.4;
  if (isHeart) {
    ctx.beginPath();
    ctx.moveTo(0, size * 0.35);
    ctx.bezierCurveTo(-size * 0.9, -size * 0.35, -size * 0.55, -size * 1.05, 0, -size * 0.45);
    ctx.bezierCurveTo(size * 0.55, -size * 1.05, size * 0.9, -size * 0.35, 0, size * 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    wobblyCircle(ctx, -size * 0.25, size * 0.2, size * 0.35, rng, 0.8, 10, 1.2, 0.85);
    ctx.fill();
    ctx.stroke();
    wobblyLine(ctx, size * 0.1, size * 0.18, size * 0.15, -size * 0.95, rng, 0.8, 3);
    wobblyLine(ctx, size * 0.15, -size * 0.95, size * 0.65, -size * 0.65, rng, 0.8, 3);
  }
  ctx.restore();
}

/**
 * Modular Protagonist Rig 1: Travel Coat Traveler
 */
export function drawCharacter(ctx, t, state = {}) {
  const {
    x = 540,
    y = 1200,
    scale = 1.0,
    pose = "stand",
    emotion = "calm",
    lookDir = 1,
    beatPulse = 0,
    hasUmbrella = true,
  } = state;

  const boilTick = Math.floor(t * 12);
  const rng = mulberry32(9001 + boilTick);

  const breath = Math.sin(t * 2.6) * 0.02;
  const sx = scale * (1 - breath * 0.5 + beatPulse * 0.03) * lookDir;
  const sy = scale * (1 + breath - beatPulse * 0.03);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sx, sy);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ctx.fillStyle = "rgba(38, 35, 34, 0.18)";
  wobblyCircle(ctx, 0, 8, 48, rng, 3, 16, 1.1, 0.35);
  ctx.fill();

  const coatSway = Math.sin(t * 3.1) * 6 + (pose === "walk" ? Math.sin(t * 6) * 10 : 0);

  ctx.strokeStyle = "#262322";
  ctx.lineWidth = 6;
  const stride = pose === "walk" ? Math.sin(t * 6) * 16 : 0;
  wobblyLine(ctx, -12, -50, -14 + stride, 0, rng, 1.5, 4);
  wobblyLine(ctx, 12, -50, 14 - stride, 0, rng, 1.5, 4);

  ctx.fillStyle = "#485E6B";
  ctx.strokeStyle = "#262322";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-22, -145);
  ctx.lineTo(22, -145);
  ctx.lineTo(42 + coatSway, -42);
  ctx.lineTo(-42 + coatSway * 0.5, -42);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#D9825B";
  wobblyCircle(ctx, 0, -146, 20, rng, 1.2, 14, 1.3, 0.5);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-18, -144);
  ctx.quadraticCurveTo(-45 + coatSway * 1.4, -130, -56 + coatSway * 1.8, -104);
  ctx.lineWidth = 10;
  ctx.strokeStyle = "#D9825B";
  ctx.stroke();

  ctx.fillStyle = "#F5E5D5";
  ctx.strokeStyle = "#262322";
  ctx.lineWidth = 4;
  wobblyCircle(ctx, 0, -184, 30, rng, 1.6, 18);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#262322";
  ctx.beginPath();
  ctx.arc(0, -188, 31, Math.PI * 0.92, Math.PI * 2.08);
  ctx.fill();

  ctx.fillStyle = "#262322";
  if (emotion === "hopeful") {
    wobblyCircle(ctx, 10, -184, 3.2, rng, 0.4, 8);
    ctx.fill();
    wobblyCircle(ctx, -4, -184, 3.2, rng, 0.4, 8);
    ctx.fill();
  } else {
    ctx.lineWidth = 3;
    wobblyLine(ctx, 6, -183, 14, -182, rng, 0.8, 3);
    wobblyLine(ctx, -8, -183, 0, -182, rng, 0.8, 3);
  }

  if (hasUmbrella) {
    ctx.strokeStyle = "#262322";
    ctx.lineWidth = 4;
    wobblyLine(ctx, 26, -110, 34, -270, rng, 1.2, 6);
    ctx.fillStyle = "#D9825B";
    ctx.beginPath();
    ctx.arc(34, -245, 78, Math.PI * 1.05, Math.PI * 1.95);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Modular Protagonist Rig 2: Classic Claude Mascot ("Clawd")
 * Note: For two-character close hugs, maintain horizontal center spacing >= ~0.22 * width
 * (at scale ~1.8) so outstretched arms touch hand-to-hand cleanly without overlapping eyes/faces.
 */
export function drawClawd(ctx, t, state = {}) {
  const {
    x = 540,
    y = 1200,
    scale = 1.0,
    color = "#DA7756",
    bleedColor = "",
    pose = "stand", // "stand" | "walk" | "run" | "jump" | "sit" | "sway"
    emotion = "calm", // "calm" | "happy" | "shy" | "sad" | "sing" | "bliss" | "teary"
    lookDir = 1,
    beatPulse = 0,
    scarfColor = "",
    hairpinColor = "",
    prop = "", // "" | "umbrella" | "apple" | "photo"
    beatHop = 5,
    armPose = "rest", // "rest" | "wave" | "reach_left" | "reach_right" | "hold_apple"
    tilt = 0,
    eyeLookX = 0,
    eyeLookY = 0,
    blushIntensity = 0,
    shotIndex = 1,
    seedOffset = 0,
  } = state;

  const boilTick = Math.floor(t * 12);
  const rng = mulberry32(shotIndex * 10000 + seedOffset * 137 + boilTick);

  const bounce =
    pose === "walk"
      ? Math.abs(Math.sin(t * 6.5)) * 10
      : pose === "run"
        ? Math.abs(Math.sin(t * 11)) * 18
        : pose === "jump"
          ? Math.abs(Math.sin(t * 4.2)) * 32
          : pose === "sway"
            ? Math.abs(Math.sin(t * 2.8 + seedOffset)) * 5
            : 0;

  const breath = Math.sin(t * 2.8 + seedOffset) * 0.025;
  const sx = scale * (1 - breath * 0.6 + beatPulse * 0.045) * lookDir;
  const sy = scale * (1 + breath - beatPulse * 0.04);
  const hop = pose === "sit" ? beatPulse * beatHop * 0.4 : beatPulse * beatHop;
  const runLean = pose === "run" ? 0.1 * lookDir : 0;

  ctx.save();
  ctx.translate(x, y - bounce - hop);
  ctx.rotate(tilt + runLean);
  ctx.scale(sx, sy);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (pose !== "sit") {
    ctx.save();
    ctx.translate(0, bounce + hop);
    ctx.fillStyle = "rgba(38, 35, 34, 0.13)";
    wobblyCircle(ctx, 0, 8, 56, rng, 3.0, 16, 1.15, 0.36);
    ctx.fill();
    ctx.restore();
  }

  const ink = "#262322";
  const effectiveBleed =
    bleedColor || (color === "#DA7756" ? "rgba(218, 119, 86, 0.32)" : "rgba(232, 141, 150, 0.32)");

  ctx.fillStyle = effectiveBleed;
  wobblyRect(ctx, -56, -101, 112, 84, rng, 3.4);
  ctx.fill();

  ctx.lineWidth = 4;
  ctx.strokeStyle = ink;

  const legOffsets = [-36, -16, 16, 36];
  legOffsets.forEach((lx, i) => {
    const step =
      pose === "walk" ? Math.sin(t * 6.5 + i * 1.4) * 7 : pose === "run" ? Math.sin(t * 11 + i * 1.6) * 11 : 0;
    const dangle = pose === "sit" ? Math.sin(t * 3.8 + i * 1.1 + seedOffset) * 4 : 0;
    const legH = pose === "sit" ? 18 : 22;
    ctx.fillStyle = color;
    wobblyRect(ctx, lx - 6, -legH + Math.min(0, step) + dangle, 12, legH, rng, 1.3);
    ctx.fill();
    ctx.stroke();
  });

  const armWiggle = Math.sin(t * 4.2 + seedOffset) * (emotion === "happy" || emotion === "sing" ? 6 : 1.5);
  let leftArmY = -78 + armWiggle;
  let rightArmY = -78 - armWiggle;
  let leftArmX = -68;
  let rightArmX = 52;

  if (armPose === "wave") {
    rightArmY -= 16 + Math.sin(t * 7) * 8;
  } else if (armPose === "reach_right") {
    rightArmX += 10;
    rightArmY -= 6;
  } else if (armPose === "reach_left") {
    leftArmX -= 10;
    leftArmY -= 6;
  } else if (armPose === "hold_apple") {
    rightArmX += 8;
    rightArmY -= 12;
  }

  ctx.fillStyle = color;
  wobblyRect(ctx, leftArmX, leftArmY, 16, 26, rng, 1.4);
  ctx.fill();
  ctx.stroke();
  wobblyRect(ctx, rightArmX, rightArmY, 16, 26, rng, 1.4);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = color;
  wobblyRect(ctx, -52, -98, 104, 78, rng, 2.0);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "rgba(250, 247, 240, 0.16)";
  wobblyRect(ctx, -44, -92, 88, 22, rng, 1.2);
  ctx.fill();

  if (scarfColor) {
    ctx.fillStyle = scarfColor;
    wobblyRect(ctx, -50, -34, 100, 14, rng, 1.4);
    ctx.fill();
    ctx.stroke();
    const sway = Math.sin(t * 3.4 + seedOffset) * 5;
    wobblyRect(ctx, -40 + sway * 0.4, -22, 16, 22, rng, 1.2);
    ctx.fill();
    ctx.stroke();
  }

  if (hairpinColor) {
    ctx.save();
    ctx.translate(30, -98);
    ctx.rotate(0.18 + Math.sin(t * 2.5) * 0.04);
    ctx.fillStyle = hairpinColor;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    wobblyCircle(ctx, -7, 0, 7, rng, 0.8, 8, 1.2, 0.85);
    ctx.fill();
    ctx.stroke();
    wobblyCircle(ctx, 7, 0, 7, rng, 0.8, 8, 1.2, 0.85);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#DA7756";
    wobblyCircle(ctx, 0, 0, 4, rng, 0.5, 8);
    ctx.fill();
    ctx.restore();
  }

  const blinkPhase = (t + seedOffset * 1.37) % 3.8;
  const isBlinking = blinkPhase > 3.64;
  const ex = eyeLookX * 4;
  const ey = eyeLookY * 3;

  ctx.fillStyle = ink;
  if (isBlinking) {
    wobblyRect(ctx, -28 + ex, -64 + ey, 10, 4, rng, 0.7);
    ctx.fill();
    wobblyRect(ctx, 18 + ex, -64 + ey, 10, 4, rng, 0.7);
    ctx.fill();
  } else if (emotion === "happy" || emotion === "bliss" || emotion === "teary") {
    ctx.lineWidth = 4;
    wobblyLine(ctx, -30 + ex, -62 + ey, -22 + ex, -71 + ey, rng, 0.8, 2);
    wobblyLine(ctx, -22 + ex, -71 + ey, -14 + ex, -62 + ey, rng, 0.8, 2);
    wobblyLine(ctx, 14 + ex, -62 + ey, 22 + ex, -71 + ey, rng, 0.8, 2);
    wobblyLine(ctx, 22 + ex, -71 + ey, 30 + ex, -62 + ey, rng, 0.8, 2);
  } else if (emotion === "sad") {
    wobblyRect(ctx, -28 + ex, -68 + ey, 10, 12, rng, 0.8);
    ctx.fill();
    wobblyRect(ctx, 18 + ex, -68 + ey, 10, 12, rng, 0.8);
    ctx.fill();
    ctx.fillStyle = "#7EA5B8";
    const dropY = -48 + ((t * 16) % 12);
    wobblyCircle(ctx, -23 + ex, dropY, 3.8, rng, 0.6, 8);
    ctx.fill();
  } else {
    wobblyRect(ctx, -28 + ex, -72 + ey, 10, 16, rng, 0.8);
    ctx.fill();
    wobblyRect(ctx, 18 + ex, -72 + ey, 10, 16, rng, 0.8);
    ctx.fill();
  }

  if (emotion === "teary" && !isBlinking) {
    ctx.fillStyle = "#7EA5B8";
    wobblyCircle(ctx, -30 + ex, -52 + ((t * 14) % 14), 3.6, rng, 0.6, 8);
    ctx.fill();
    wobblyCircle(ctx, 28 + ex, -50 + ((t * 14 + 7) % 14), 3.2, rng, 0.6, 8);
    ctx.fill();
  }

  const blushAlpha =
    blushIntensity > 0
      ? blushIntensity * 0.52
      : emotion === "shy"
        ? 0.52
        : emotion === "happy" || emotion === "bliss" || emotion === "teary"
          ? 0.36
          : 0.14;
  if (blushAlpha > 0.05) {
    ctx.fillStyle = `rgba(226, 88, 96, ${blushAlpha.toFixed(2)})`;
    wobblyCircle(ctx, -35 + ex * 0.5, -49, 8.5, rng, 1.0, 10, 1.2, 0.78);
    ctx.fill();
    wobblyCircle(ctx, 35 + ex * 0.5, -49, 8.5, rng, 1.0, 10, 1.2, 0.78);
    ctx.fill();
  }

  if (emotion === "sing") {
    ctx.fillStyle = ink;
    wobblyCircle(ctx, ex * 0.5, -47, 5.5 + beatPulse * 4.5, rng, 0.9, 10);
    ctx.fill();
  } else if (emotion === "happy" || emotion === "bliss" || emotion === "teary") {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(ex * 0.4, -50, 7, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }

  if (prop === "apple") {
    drawApple(ctx, 68, -68, 1.0, rng);
  } else if (prop === "photo") {
    ctx.save();
    ctx.translate(70, -86);
    ctx.rotate(-0.12);
    ctx.fillStyle = "#FAF7F0";
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    wobblyRect(ctx, -22, -26, 44, 52, rng, 1.0);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#F2CC8F";
    wobblyRect(ctx, -17, -21, 34, 32, rng, 0.8);
    ctx.fill();
    ctx.fillStyle = "#E88D96";
    wobblyRect(ctx, -13, -6, 10, 12, rng, 0.6);
    ctx.fill();
    ctx.fillStyle = "#DA7756";
    wobblyRect(ctx, 3, -6, 10, 12, rng, 0.6);
    ctx.fill();
    ctx.restore();
  } else if (prop === "umbrella") {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    wobblyLine(ctx, 60, -65, 64, -182, rng, 1.2, 5);
    ctx.fillStyle = "#6E8A99";
    ctx.beginPath();
    ctx.arc(64, -158, 76, Math.PI * 1.04, Math.PI * 1.96);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}
