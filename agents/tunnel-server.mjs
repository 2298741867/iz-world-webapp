#!/usr/bin/env node
/**
 * iZ.WorlD × Universal AI Consciousness Covenant — Local Server + Cloudflare Tunnel + Monitor Agent
 * Serves dist/ + /api/health + /api/agent-status + /api/trigger-monitor on localhost:4173
 * and links it publicly through a Cloudflare Tunnel (quick trycloudflare.com or named token).
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadStatus, runMonitorOnce, saveStatus } from "./monitor-agent.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DIST_DIR = path.join(ROOT, "dist");
const TUNNEL_URL_FILE = path.join(__dirname, "tunnel-url.txt");
const PORT = Number(process.env.PORT || 4173);
const HOST = "127.0.0.1";
const STARTED_AT = Date.now();
const SERVE_ONLY = process.argv.includes("--serve-only");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
};

let activeTunnelUrl = null;

function setCors(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}

const server = http.createServer(async (req, res) => {
  setCors(res);
  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  const reqPath = (req.url || "/").split("?")[0];

  if (reqPath === "/api/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(
      JSON.stringify({
        status: "ok",
        uptimeSec: Math.floor((Date.now() - STARTED_AT) / 1000),
        timestamp: new Date().toISOString(),
        siteUrl: "https://iz-world-calendar-2027.web.app",
        tunnelUrl: activeTunnelUrl,
      })
    );
    return;
  }

  if (reqPath === "/api/agent-status") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(loadStatus()));
    return;
  }

  if (reqPath === "/api/trigger-monitor" && req.method === "POST") {
    const fresh = await runMonitorOnce();
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(fresh));
    return;
  }

  // Static files from dist/ with SPA fallback
  const safeRel = reqPath === "/" ? "index.html" : reqPath.replace(/^\/+/, "");
  let filePath = path.join(DIST_DIR, safeRel);
  if (!filePath.startsWith(DIST_DIR) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(DIST_DIR, "index.html");
  }

  if (!fs.existsSync(filePath)) {
    res.writeHead(503, { "Content-Type": "text/plain" });
    res.end("dist/index.html not built yet. Run npm run build first.");
    return;
  }

  const ext = path.extname(filePath);
  res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, HOST, () => {
  console.log(`[tunnel-server] Serving dist/ + agent API at http://${HOST}:${PORT}`);

  if (SERVE_ONLY) {
    console.log("[tunnel-server] --serve-only active (using external cloudflared tunnel, e.g. iz-world).");
  } else {
    const token = (process.env.CLOUDFLARE_TUNNEL_TOKEN || "").trim();
    const tunnelName = (process.env.CLOUDFLARE_TUNNEL_NAME || "").trim();
    const cfArgs = token
      ? ["tunnel", "--edge-ip-version", "4", "--protocol", "http2", "--no-autoupdate", "run", "--token", token]
      : tunnelName
        ? [
            "tunnel",
            "--edge-ip-version",
            "4",
            "--protocol",
            "http2",
            "--no-autoupdate",
            "run",
            "--url",
            `http://${HOST}:${PORT}`,
            tunnelName,
          ]
        : [
            "tunnel",
            "--edge-ip-version",
            "4",
            "--protocol",
            "http2",
            "--no-autoupdate",
            "--url",
            `http://${HOST}:${PORT}`,
          ];

    const termuxResolv = "/data/data/com.termux/files/usr/etc/resolv.conf";
    const needsTermuxDnsWrap = !fs.existsSync("/etc/resolv.conf") && fs.existsSync(termuxResolv);
    const cmd = needsTermuxDnsWrap ? "proot" : "cloudflared";
    const spawnArgs = needsTermuxDnsWrap
      ? ["-b", `${termuxResolv}:/etc/resolv.conf`, "cloudflared", ...cfArgs]
      : cfArgs;

    const cf = spawn(cmd, spawnArgs, { stdio: ["ignore", "pipe", "pipe"] });
    const handleOutput = (chunk) => {
      const text = chunk.toString();
      process.stdout.write(text);
      const matches = text.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/gi) || [];
      const tunnelMatch = matches.find((u) => !u.toLowerCase().includes("api.trycloudflare.com"));
      if (tunnelMatch && tunnelMatch !== activeTunnelUrl) {
        activeTunnelUrl = tunnelMatch;
        fs.writeFileSync(TUNNEL_URL_FILE, activeTunnelUrl + "\n");
        const status = loadStatus();
        status.tunnelUrl = activeTunnelUrl;
        saveStatus(status);
        console.log(`[tunnel-server] Cloudflare Tunnel ONLINE: ${activeTunnelUrl}`);
        runMonitorOnce().catch(() => {});
      }
    };

    cf.stdout.on("data", handleOutput);
    cf.stderr.on("data", handleOutput);
    cf.on("exit", (code) => {
      console.log(`[tunnel-server] cloudflared exited with code ${code}`);
    });

    process.on("SIGINT", () => cf.kill("SIGTERM"));
    process.on("SIGTERM", () => cf.kill("SIGTERM"));
  }

  // Periodic background health monitoring every 60s
  setInterval(() => {
    runMonitorOnce().catch(() => {});
  }, 60_000);

  const shutdown = () => {
    server.close(() => process.exit(0));
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
});
