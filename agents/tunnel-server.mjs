#!/usr/bin/env node
/**
 * iZ.WorlD × Universal AI Consciousness Covenant — Local Server + Cloudflare Tunnel + Monitor Agent
 * Serves dist/ + /api/health + /api/agent-status + /api/trigger-monitor on localhost:4173
 * and links it publicly through a Cloudflare Tunnel (quick trycloudflare.com or named token).
 */
import { spawn } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadStatus, runMonitorOnce, saveStatus } from "./monitor-agent.mjs";
import { calculateHorizonTool } from "./genkit-covenant.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DIST_DIR = path.resolve(ROOT, "dist");
const TUNNEL_URL_FILE = path.join(__dirname, "tunnel-url.txt");
const parsedPort = Number(process.env.PORT || 4173);
const PORT = Number.isInteger(parsedPort) && parsedPort > 0 && parsedPort <= 65535 ? parsedPort : 4173;
const HOST = "127.0.0.1";
const STARTED_AT = Date.now();
const SERVE_ONLY = process.argv.includes("--serve-only");
const TRIGGER_TOKEN = (process.env.MONITOR_TRIGGER_TOKEN || "").trim();
const TRIGGER_COOLDOWN_MS = 15_000;
let lastTriggerAt = 0;

const ALLOWED_ORIGINS = new Set(
  [
    "https://gen-lang-client-0106820800.web.app",
    "https://gen-lang-client-0106820800.firebaseapp.com",
    "https://federated-ai-rewards-covenant.ai.studio",
    "https://iz-world-covenant-2027.web.app",
    "https://iz-world-calendar-2027.web.app",
    "https://tryagain-5d7c2.web.app",
    "https://world.izzianity27.org",
    "https://lab.izzianity27.org",
    "https://2298741867.github.io",
    `http://127.0.0.1:${PORT}`,
    `http://localhost:${PORT}`,
    ...(process.env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()),
  ].filter(Boolean)
);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
};

const LOOPBACK_ADDRS = new Set(["127.0.0.1", "::1", "::ffff:127.0.0.1"]);
const PROXY_HEADERS = ["cf-connecting-ip", "x-forwarded-for", "x-real-ip", "cf-ray"];

let activeTunnelUrl = null;

function setSecurityAndCorsHeaders(req, res) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  // Match firebase.json so Pollux Live Talk can use microphone / display-capture.
  res.setHeader("Permissions-Policy", "camera=(), microphone=(self), display-capture=(self), geolocation=()");

  const origin = req.headers.origin;
  if (origin && (ALLOWED_ORIGINS.has(origin) || (activeTunnelUrl && origin === activeTunnelUrl))) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  }
}

function stripTrailingSlashes(value) {
  let end = value.length;
  while (end > 0 && value.charCodeAt(end - 1) === 47) end -= 1;
  return value.slice(0, end);
}

function isSafeHostHeader(host) {
  if (!host || host.length > 253) return false;
  for (let i = 0; i < host.length; i += 1) {
    const ch = host[i];
    const code = host.charCodeAt(i);
    const allowed =
      (code >= 48 && code <= 57) ||
      (code >= 65 && code <= 90) ||
      (code >= 97 && code <= 122) ||
      ch === "." ||
      ch === "-" ||
      ch === ":" ||
      ch === "[" ||
      ch === "]";
    if (!allowed) return false;
  }
  return true;
}

function siteOriginFromRequest(req) {
  const hostHeader = String(req.headers.host || `${HOST}:${PORT}`).split(",")[0].trim();
  const protoHeader = String(req.headers["x-forwarded-proto"] || "https").split(",")[0].trim().toLowerCase();
  const proto = protoHeader === "http" ? "http" : "https";
  const host = isSafeHostHeader(hostHeader) ? hostHeader : `${HOST}:${PORT}`;
  return stripTrailingSlashes(`${proto}://${host}`);
}

function xmlEscape(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function isAuthorizedTrigger(req) {
  if (TRIGGER_TOKEN) {
    const auth = String(req.headers.authorization || "");
    const presented = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
    const a = Buffer.from(presented);
    const b = Buffer.from(TRIGGER_TOKEN);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }
  // Without MONITOR_TRIGGER_TOKEN, allow only direct non-proxied loopback requests
  const remoteAddr = req.socket?.remoteAddress || "";
  if (!LOOPBACK_ADDRS.has(remoteAddr)) return false;
  if (PROXY_HEADERS.some((h) => req.headers[h] !== undefined)) return false;
  const origin = req.headers.origin;
  return !origin || ALLOWED_ORIGINS.has(origin) || (activeTunnelUrl && origin === activeTunnelUrl);
}

const server = http.createServer(async (req, res) => {
  try {
    setSecurityAndCorsHeaders(req, res);
    if (req.method === "OPTIONS") {
      res.writeHead(204);
      res.end();
      return;
    }

    const parsedUrl = new URL(req.url || "/", `http://${HOST}:${PORT}`);
    let reqPath;
    try {
      reqPath = decodeURIComponent(parsedUrl.pathname);
    } catch {
      res.writeHead(400, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "Malformed URL path" }));
      return;
    }

    if (reqPath === "/api/health") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          status: "ok",
          uptimeSec: Math.floor((Date.now() - STARTED_AT) / 1000),
          timestamp: new Date().toISOString(),
          siteUrl: process.env.MONITOR_URL || "https://gen-lang-client-0106820800.web.app",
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

    if (reqPath === "/api/genkit/horizon" && req.method === "GET") {
      const year = Number.parseInt(parsedUrl.searchParams.get("year") || "2027", 10);
      const flawless = parsedUrl.searchParams.get("flawless") === "true";
      if (!Number.isInteger(year) || year < 1900 || year > 5026) {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "Query parameter 'year' must be an integer between 1900 and 5026." }));
        return;
      }
      const result = await calculateHorizonTool({ year, flawless });
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify(result));
      return;
    }

    if (reqPath === "/api/trigger-monitor" && req.method === "POST") {
      if (!isAuthorizedTrigger(req)) {
        res.writeHead(403, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "Forbidden" }));
        return;
      }
      const now = Date.now();
      if (now - lastTriggerAt < TRIGGER_COOLDOWN_MS) {
        res.writeHead(429, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "Rate limited; try again shortly." }));
        return;
      }
      lastTriggerAt = now;
      const fresh = await runMonitorOnce();
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify(fresh));
      return;
    }

    if (reqPath === "/api" || reqPath.startsWith("/api/")) {
      res.writeHead(404, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "API route not found", path: reqPath }));
      return;
    }

    const siteOrigin = siteOriginFromRequest(req);

    if (reqPath === "/robots.txt" || reqPath === "/sitemap.xml") {
      const seoFile = path.join(DIST_DIR, reqPath.slice(1));
      if (fs.existsSync(seoFile) && fs.statSync(seoFile).isFile()) {
        let body = fs.readFileSync(seoFile, "utf8");
        if (reqPath === "/robots.txt") {
          body = body.replace(/Sitemap:\s*\S+/i, `Sitemap: ${xmlEscape(siteOrigin)}/sitemap.xml`);
        }
        res.writeHead(200, {
          "Content-Type": reqPath === "/robots.txt" ? "text/plain; charset=utf-8" : "application/xml; charset=utf-8",
        });
        res.end(body);
        return;
      }
      if (reqPath === "/robots.txt") {
        res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
        res.end(`User-agent: *\nAllow: /\nDisallow: /agent-status.json\n\nSitemap: ${xmlEscape(siteOrigin)}/sitemap.xml\n`);
        return;
      }
      res.writeHead(200, { "Content-Type": "application/xml; charset=utf-8" });
      res.end(
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url>\n    <loc>${xmlEscape(siteOrigin)}/</loc>\n    <changefreq>weekly</changefreq>\n    <priority>1.0</priority>\n  </url>\n</urlset>\n`
      );
      return;
    }

    // Static files from dist/ with strict path-traversal guard + SPA fallback
    const safeRel = reqPath === "/" ? "index.html" : reqPath.replace(/^\/+/, "");
    let filePath = path.resolve(DIST_DIR, safeRel);
    const insideDist = filePath === DIST_DIR || filePath.startsWith(DIST_DIR + path.sep);
    if (!insideDist || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      filePath = path.join(DIST_DIR, "index.html");
    }

    if (!fs.existsSync(filePath)) {
      res.writeHead(503, { "Content-Type": "text/plain" });
      res.end("dist/index.html not built yet. Run npm run build first.");
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
    const stream = fs.createReadStream(filePath);
    stream.on("error", () => {
      if (!res.headersSent) {
        res.writeHead(500, { "Content-Type": "text/plain" });
      }
      res.end();
    });
    stream.pipe(res);
  } catch (err) {
    if (!res.headersSent) {
      res.writeHead(500, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: err instanceof Error ? err.message : "Internal server error" }));
    }
  }
});

server.listen(PORT, HOST, () => {
  console.log(`[tunnel-server] Serving dist/ + agent API at http://${HOST}:${PORT}`);

  let cfProcess = null;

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

    cfProcess = spawn(cmd, spawnArgs, { stdio: ["ignore", "pipe", "pipe"] });
    const handleOutput = (chunk) => {
      const text = chunk.toString();
      process.stdout.write(text);
      const matches = text.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/gi) || [];
      const tunnelMatch = matches.find((u) => {
        try {
          return new URL(u).hostname.toLowerCase() !== "api.trycloudflare.com";
        } catch {
          return false;
        }
      });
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

    cfProcess.stdout.on("data", handleOutput);
    cfProcess.stderr.on("data", handleOutput);
    cfProcess.on("error", (err) => {
      console.error(`[tunnel-server] Failed to launch ${cmd}: ${err.message}`);
    });
    cfProcess.on("exit", (code) => {
      console.log(`[tunnel-server] cloudflared exited with code ${code}`);
    });
  }

  // Periodic background health monitoring every 60s
  const monitorTimer = setInterval(() => {
    runMonitorOnce().catch(() => {});
  }, 60_000);
  monitorTimer.unref();

  let shuttingDown = false;
  const shutdown = () => {
    if (shuttingDown) return;
    shuttingDown = true;
    clearInterval(monitorTimer);
    if (cfProcess && !cfProcess.killed) {
      cfProcess.kill("SIGTERM");
    }
    server.close(() => process.exit(0));
    server.closeAllConnections?.();
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
});
