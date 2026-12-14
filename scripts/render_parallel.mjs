#!/usr/bin/env node
/**
 * Chunked Parallel Headless Renderer & FFmpeg Muxer for Code-to-MV Director (v2.1).
 *
 * Enhancements from production testing:
 *  - Dedicated headless browser per worker chunk (prevents Chrome 130+ multi-tab
 *    background screenshot deadlocks & guarantees zero Canvas/WebGL memory leaks)
 *  - Auto-detects system Chrome/Edge and FFmpeg (PATH or Python imageio_ffmpeg)
 *  - Live per-50-frame progress + speed/ETA telemetry
 *  - Optional --clean-frames to reclaim multi-GB PNG sequences after successful MP4 export
 */

import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { parseArgs } from "node:util";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
};

function detectBrowserExecutable() {
  if (process.env.PUPPETEER_EXECUTABLE_PATH && fs.existsSync(process.env.PUPPETEER_EXECUTABLE_PATH)) {
    return process.env.PUPPETEER_EXECUTABLE_PATH;
  }
  const candidates =
    process.platform === "win32"
      ? [
          "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
          "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
          "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
          "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
        ]
      : process.platform === "darwin"
        ? [
            "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
            "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
          ]
        : ["/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"];

  return candidates.find((p) => fs.existsSync(p));
}

function detectFfmpegExecutable(explicitPath) {
  if (explicitPath && fs.existsSync(explicitPath)) return explicitPath;

  const probe = spawnSync("ffmpeg", ["-version"], { stdio: "ignore" });
  if (!probe.error && probe.status === 0) return "ffmpeg";

  // Fallback: check Python's imageio_ffmpeg bundled binary
  for (const py of ["python", "python3"]) {
    const res = spawnSync(py, ["-c", "import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())"], {
      encoding: "utf-8",
    });
    if (!res.error && res.status === 0) {
      const candidate = (res.stdout || "").trim();
      if (candidate && fs.existsSync(candidate)) return candidate;
    }
  }
  return "ffmpeg";
}

function getDirSizeMB(dirPath) {
  let bytes = 0;
  try {
    for (const entry of fs.readdirSync(dirPath)) {
      const st = fs.statSync(path.join(dirPath, entry));
      if (st.isFile()) bytes += st.size;
    }
  } catch {
    return 0;
  }
  return (bytes / (1024 * 1024)).toFixed(1);
}

function startStaticServer(rootDir) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
      const rel = urlPath === "/" ? "index.html" : urlPath.replace(/^\/+/, "");
      const filePath = path.resolve(rootDir, rel);
      if (!filePath.startsWith(path.resolve(rootDir))) {
        res.writeHead(403).end("Forbidden");
        return;
      }
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404).end("Not found");
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
      fs.createReadStream(filePath).pipe(res);
    });
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => resolve({ server, port: server.address().port }));
  });
}

async function loadPuppeteer() {
  try {
    return (await import("puppeteer")).default;
  } catch {
    console.error("[ERROR] `puppeteer` not installed. Run `PUPPETEER_SKIP_DOWNLOAD=true npm install` inside code-mv-director first.");
    process.exit(1);
  }
}

async function renderChunk(puppeteer, launchOpts, baseUrl, framesDir, width, height, fps, startFrame, endFrame, onFrameDone) {
  const browser = await puppeteer.launch(launchOpts);
  try {
    const page = await browser.newPage();
    await page.setViewport({ width, height, deviceScaleFactor: 1 });
    await page.goto(`${baseUrl}/index.html?render=1&t=0`, { waitUntil: "networkidle0" });
    await page.evaluate(() => document.fonts?.ready);

    for (let f = startFrame; f < endFrame; f++) {
      const t = f / fps;
      await page.evaluate((timeSec) => window.renderAt(timeSec), t);
      const fname = String(f).padStart(6, "0") + ".png";
      await page.screenshot({ path: path.join(framesDir, fname) });
      onFrameDone();
    }
  } finally {
    await browser.close();
  }
}

async function main() {
  const { values } = parseArgs({
    options: {
      "mv-dir": { type: "string", default: "mv" },
      audio: { type: "string", default: "" },
      out: { type: "string", default: "mv/final_mv.mp4" },
      width: { type: "string", default: "1080" },
      height: { type: "string", default: "1920" },
      fps: { type: "string", default: "24" },
      workers: { type: "string", default: "4" },
      chunk: { type: "string", default: "300" },
      duration: { type: "string", default: "0" },
      ffmpeg: { type: "string", default: "" },
      "clean-frames": { type: "boolean", default: false },
      help: { type: "boolean", short: "h", default: false },
    },
  });

  if (values.help) {
    console.log(`Usage: node scripts/render_parallel.mjs [options]

Options:
  --mv-dir <dir>     MV directory containing index.html (default: "mv")
  --audio <path>     Audio file (.mp3/.wav) to mux into final MP4
  --out <path>       Output MP4 path (default: "mv/final_mv.mp4")
  --width <px>       Viewport width (default: 1080)
  --height <px>      Viewport height (default: 1920)
  --fps <n>          Target frame rate (default: 24)
  --workers <n>      Concurrent headless browser workers (default: 4)
  --chunk <n>        Frames per chunk before browser recycle (default: 300)
  --duration <sec>   Override song duration in seconds (default: auto from window.__MV_DURATION__)
  --ffmpeg <path>    Explicit ffmpeg binary path (auto-detected by default)
  --clean-frames     Delete _frames/ PNG sequence after successful MP4 export
  -h, --help         Show this help message`);
    return;
  }

  const mvDir = path.resolve(values["mv-dir"]);
  const outMp4 = path.resolve(values.out);
  const framesDir = path.join(mvDir, "_frames");
  const width = Number(values.width);
  const height = Number(values.height);
  const fps = Number(values.fps);
  const workers = Math.max(1, Number(values.workers));
  const chunkSize = Math.max(30, Number(values.chunk));

  if (!fs.existsSync(path.join(mvDir, "index.html"))) {
    console.error(`[ERROR] Missing index.html in ${mvDir}`);
    process.exit(1);
  }

  fs.mkdirSync(framesDir, { recursive: true });
  fs.mkdirSync(path.dirname(outMp4), { recursive: true });

  const { server, port } = await startStaticServer(mvDir);
  const baseUrl = `http://127.0.0.1:${port}`;
  const puppeteer = await loadPuppeteer();
  const executablePath = detectBrowserExecutable();
  const launchOpts = { headless: true, args: ["--no-sandbox"] };
  if (executablePath) launchOpts.executablePath = executablePath;

  let totalFrames = 0;
  const tStart = Date.now();
  try {
    const probeBrowser = await puppeteer.launch(launchOpts);
    let detectedDuration = 20;
    try {
      const probe = await probeBrowser.newPage();
      await probe.goto(`${baseUrl}/index.html?render=1&t=0`, { waitUntil: "networkidle0" });
      detectedDuration = await probe.evaluate(() => window.__MV_DURATION__ || 20);
      await probe.close();
    } finally {
      await probeBrowser.close();
    }

    const duration = Number(values.duration) > 0 ? Number(values.duration) : detectedDuration;
    totalFrames = Math.ceil(duration * fps);
    console.log(`[INFO] Duration=${duration}s | ${width}x${height} @ ${fps}fps | TotalFrames=${totalFrames} | Workers=${workers}`);

    const chunks = [];
    for (let s = 0; s < totalFrames; s += chunkSize) {
      chunks.push([s, Math.min(totalFrames, s + chunkSize)]);
    }

    let nextIdx = 0;
    let completedFrames = 0;

    function onFrameDone() {
      completedFrames++;
      if (completedFrames % 50 === 0 || completedFrames === totalFrames) {
        const elapsedSec = Math.max(0.1, (Date.now() - tStart) / 1000);
        const rate = completedFrames / elapsedSec;
        const etaSec = Math.round((totalFrames - completedFrames) / Math.max(0.01, rate));
        const pct = ((completedFrames / totalFrames) * 100).toFixed(1);
        console.log(`[PROGRESS] ${completedFrames}/${totalFrames} (${pct}%) | ${rate.toFixed(2)} fps | ETA ~${etaSec}s`);
      }
    }

    async function workerLoop() {
      while (nextIdx < chunks.length) {
        const idx = nextIdx++;
        const [startF, endF] = chunks[idx];
        await renderChunk(puppeteer, launchOpts, baseUrl, framesDir, width, height, fps, startF, endF, onFrameDone);
      }
    }

    await Promise.all(Array.from({ length: Math.min(workers, chunks.length) }, () => workerLoop()));
  } finally {
    server.close();
  }

  // Encode PNG sequence + optional audio via FFmpeg
  const ffmpegBin = detectFfmpegExecutable(values.ffmpeg);
  const ffArgs = [
    "-y",
    "-framerate", String(fps),
    "-i", path.join(framesDir, "%06d.png"),
  ];
  if (values.audio && fs.existsSync(path.resolve(values.audio))) {
    ffArgs.push("-i", path.resolve(values.audio));
  }
  ffArgs.push(
    "-c:v", "libx264",
    "-pix_fmt", "yuv420p",
    "-crf", "18"
  );
  if (values.audio && fs.existsSync(path.resolve(values.audio))) {
    ffArgs.push("-c:a", "aac", "-b:a", "192k", "-shortest");
  }
  ffArgs.push(outMp4);

  console.log(`[INFO] Running FFmpeg (${ffmpegBin}) -> ${outMp4}`);
  const ff = spawnSync(ffmpegBin, ffArgs, { stdio: "inherit" });
  if (ff.error || ff.status !== 0) {
    console.error("[WARN] FFmpeg failed or not installed. PNG frames preserved in:", framesDir);
    process.exit(1);
  }
  console.log(`[OK] Final MV exported to: ${outMp4}`);

  if (values["clean-frames"]) {
    fs.rmSync(framesDir, { recursive: true, force: true });
    console.log("[OK] Cleaned temporary PNG frames directory:", framesDir);
  } else {
    const mb = getDirSizeMB(framesDir);
    console.log(`[TIP] Temporary PNG sequence kept at ${framesDir} (~${mb} MB). Re-run with --clean-frames or delete manually to free disk space.`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
