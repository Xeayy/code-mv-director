#!/usr/bin/env node
/**
 * Visual Self-Audit Contact Sheet Generator for Code-to-MV Director (v2.1).
 *
 * Enhancements from production testing:
 *  - Auto-detects system Chrome/Edge when installed with PUPPETEER_SKIP_DOWNLOAD=true
 *  - Explicitly calls bringToFront() before switching tabs to prevent Chrome 130+
 *    headless background-tab screenshot deadlocks
 */

import http from "node:http";
import fs from "node:fs";
import path from "node:path";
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
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({ server, port: addr.port });
    });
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

async function stitchGrid(page, shots, cols, cellW, cellH, outPath, title) {
  await page.bringToFront();
  const rows = Math.ceil(shots.length / cols);
  const headerH = 44;
  const totalW = cols * cellW;
  const totalH = headerH + rows * cellH;

  await page.setViewport({ width: totalW, height: totalH, deviceScaleFactor: 1 });
  await page.setContent(`
    <!doctype html>
    <html>
    <body style="margin:0;background:#141416;color:#f3f0e8;font-family:monospace;">
      <div style="height:${headerH}px;display:flex;align-items:center;padding:0 16px;font-size:16px;font-weight:bold;border-bottom:1px solid #2b2b30;">
        ${title}
      </div>
      <div style="display:grid;grid-template-columns:repeat(${cols},${cellW}px);">
        ${shots
          .map(
            (s) => `
          <div style="position:relative;width:${cellW}px;height:${cellH}px;border:1px solid #2b2b30;box-sizing:border-box;overflow:hidden;">
            <img src="data:image/png;base64,${s.b64}" style="width:100%;height:100%;object-fit:contain;display:block;background:#0b0b0d;" />
            <div style="position:absolute;top:6px;left:6px;background:rgba(0,0,0,0.72);color:#ffea9f;padding:2px 6px;border-radius:4px;font-size:12px;">
              ${s.label}
            </div>
          </div>`
          )
          .join("")}
      </div>
    </body>
    </html>
  `);
  await page.screenshot({ path: outPath });
}

async function main() {
  const { values } = parseArgs({
    options: {
      "mv-dir": { type: "string", default: "mv" },
      "out-dir": { type: "string", default: "mv/audit" },
      width: { type: "string", default: "540" },
      height: { type: "string", default: "960" },
      samples: { type: "string", default: "16" },
      cuts: { type: "string", default: "" },
      help: { type: "boolean", short: "h", default: false },
    },
  });

  if (values.help) {
    console.log(`Usage: node scripts/contact_sheet.mjs [options]

Options:
  --mv-dir <dir>     MV project directory containing index.html (default: "mv")
  --out-dir <dir>    Output directory for contact sheets (default: "mv/audit")
  --width <px>       Cell capture width (default: 540)
  --height <px>      Cell capture height (default: 960)
  --samples <n>      Number of overview frames (default: 16)
  --cuts <csv>       Comma-separated cut timestamps in seconds
  -h, --help         Show this help message`);
    return;
  }

  const mvDir = path.resolve(values["mv-dir"]);
  const outDir = path.resolve(values["out-dir"]);
  const width = Number(values.width);
  const height = Number(values.height);
  const sampleCount = Number(values.samples);

  if (!fs.existsSync(path.join(mvDir, "index.html"))) {
    console.error(`[ERROR] Missing index.html in ${mvDir}`);
    process.exit(1);
  }
  fs.mkdirSync(outDir, { recursive: true });

  const { server, port } = await startStaticServer(mvDir);
  const puppeteer = await loadPuppeteer();
  const executablePath = detectBrowserExecutable();
  const launchOpts = { headless: true, args: ["--no-sandbox"] };
  if (executablePath) launchOpts.executablePath = executablePath;
  const browser = await puppeteer.launch(launchOpts);

  try {
    const page = await browser.newPage();
    await page.setViewport({ width, height, deviceScaleFactor: 1 });
    await page.goto(`http://127.0.0.1:${port}/index.html?render=1&t=0`, { waitUntil: "networkidle0" });
    await page.evaluate(() => document.fonts?.ready);

    const meta = await page.evaluate(() => ({
      duration: window.__MV_DURATION__ || 20,
      cuts: window.__MV_CUTS__ || [],
    }));

    const duration = meta.duration;
    const overviewTimes = [];
    for (let i = 0; i < sampleCount; i++) {
      const t = Number(((i / Math.max(1, sampleCount - 1)) * Math.max(0.1, duration - 0.1)).toFixed(2));
      overviewTimes.push({ t, label: `t=${t.toFixed(2)}s` });
    }

    const overviewShots = [];
    await page.bringToFront();
    for (const item of overviewTimes) {
      await page.evaluate((t) => window.renderAt(t), item.t);
      const b64 = await page.screenshot({ encoding: "base64" });
      overviewShots.push({ label: item.label, b64 });
    }

    const gridPage = await browser.newPage();
    const cellW = Math.min(360, width);
    const cellH = Math.round((cellW / width) * height);
    await stitchGrid(
      gridPage,
      overviewShots,
      4,
      cellW,
      cellH,
      path.join(outDir, "contact_sheet_overview.png"),
      `MV Overview Contact Sheet (${overviewShots.length} samples | Duration ${duration}s)`
    );

    const cutPoints = values.cuts
      ? values.cuts.split(",").map((s) => Number(s.trim())).filter((n) => !Number.isNaN(n))
      : meta.cuts.slice(0, 4);

    if (cutPoints.length > 0) {
      await page.bringToFront();
      const transShots = [];
      for (const cutT of cutPoints) {
        for (const offset of [-0.15, 0, 0.15]) {
          const t = Math.max(0, Math.min(duration, Number((cutT + offset).toFixed(2))));
          await page.evaluate((val) => window.renderAt(val), t);
          const b64 = await page.screenshot({ encoding: "base64" });
          transShots.push({ label: `cut@${cutT}s (${offset >= 0 ? "+" : ""}${offset}s)`, b64 });
        }
      }
      await stitchGrid(
        gridPage,
        transShots,
        3,
        cellW,
        cellH,
        path.join(outDir, "contact_sheet_transitions.png"),
        `Transition Audit Sheet (-0.15s / cut / +0.15s)`
      );
    }

    if (fs.existsSync(path.join(mvDir, "cover.html"))) {
      await page.bringToFront();
      await page.setViewport({ width, height, deviceScaleFactor: 1 });
      await page.goto(`http://127.0.0.1:${port}/cover.html?render=1`, { waitUntil: "networkidle0" });
      await page.evaluate(() => document.fonts?.ready);
      await page.screenshot({ path: path.join(outDir, "cover_preview.png") });
    }

    console.log(`[OK] Contact sheets generated in: ${outDir}`);
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
