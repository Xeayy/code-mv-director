#!/usr/bin/env node
/**
 * Series Video Cover Exporter for Code-to-MV Director.
 *
 * Renders `mv/cover.html?render=1` via headless Chrome/Edge into:
 *  - `mv/cover.png` (1080x1920 9:16 full cover by default)
 *  - Optional `mv/cover_3x4.png` (1080x1440 center crop preview for Douyin/XHS profile grids)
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
      const rel = urlPath === "/" ? "cover.html" : urlPath.replace(/^\/+/, "");
      const filePath = path.resolve(rootDir, rel);
      if (!filePath.startsWith(path.resolve(rootDir)) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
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
    console.error("[ERROR] `puppeteer` not installed. Run `PUPPETEER_SKIP_DOWNLOAD=true npm install` (PowerShell: `$env:PUPPETEER_SKIP_DOWNLOAD='true'; npm install`) first.");
    process.exit(1);
  }
}

async function main() {
  const { values } = parseArgs({
    options: {
      "mv-dir": { type: "string", default: "mv" },
      out: { type: "string", default: "" },
      width: { type: "string", default: "1080" },
      height: { type: "string", default: "1920" },
      "also-34": { type: "boolean", default: true },
      help: { type: "boolean", short: "h", default: false },
    },
  });

  if (values.help) {
    console.log(`Usage: node scripts/render_cover.mjs [options]

Options:
  --mv-dir <dir>     MV directory containing cover.html (default: "mv")
  --out <path>       Output PNG path (default: "<mv-dir>/cover.png")
  --width <px>       Cover width (default: 1080)
  --height <px>      Cover height (default: 1920)
  --no-also-34       Skip exporting 1080x1440 3:4 center crop (cover_3x4.png)
  -h, --help         Show this help message`);
    return;
  }

  const mvDir = path.resolve(values["mv-dir"]);
  const coverHtml = path.join(mvDir, "cover.html");
  if (!fs.existsSync(coverHtml)) {
    console.error(`[ERROR] Missing cover.html in ${mvDir}`);
    process.exit(1);
  }

  const width = Number(values.width);
  const height = Number(values.height);
  const outPng = values.out ? path.resolve(values.out) : path.join(mvDir, "cover.png");
  fs.mkdirSync(path.dirname(outPng), { recursive: true });

  const { server, port } = await startStaticServer(mvDir);
  const puppeteer = await loadPuppeteer();
  const executablePath = detectBrowserExecutable();
  const browser = await puppeteer.launch({
    headless: true,
    ...(executablePath ? { executablePath } : {}),
    args: ["--no-sandbox"],
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width, height, deviceScaleFactor: 1 });
    await page.goto(`http://127.0.0.1:${port}/cover.html?render=1`, { waitUntil: "networkidle0" });
    await page.evaluate(() => document.fonts?.ready);
    await page.screenshot({ path: outPng });
    console.log(`[OK] Cover exported: ${outPng} (${width}x${height})`);

    if (values["also-34"] && width === 1080 && height === 1920) {
      const out34 = path.join(path.dirname(outPng), "cover_3x4.png");
      await page.screenshot({
        path: out34,
        clip: { x: 0, y: 240, width: 1080, height: 1440 },
      });
      console.log(`[OK] 3:4 profile crop exported: ${out34} (1080x1440)`);
    }
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
