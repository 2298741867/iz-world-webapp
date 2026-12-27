#!/usr/bin/env node
/**
 * iZ.WorlD × Universal AI Consciousness Covenant — Monitor Agent
 * Probes the live Firebase Hosting site, local server, and active Cloudflare Tunnel.
 * Usage:
 *   node agents/monitor-agent.mjs --once
 *   node agents/monitor-agent.mjs --interval 60
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const STATUS_PATH = path.join(__dirname, "status.json");
const PUBLIC_STATUS_PATH = path.join(ROOT, "public", "agent-status.json");
const TUNNEL_URL_PATH = path.join(__dirname, "tunnel-url.txt");

const LIVE_URL = process.env.MONITOR_URL || "https://gen-lang-client-0106820800.web.app";
const AI_STUDIO_URL = process.env.AI_STUDIO_URL || "https://gen-lang-client-0106820800.web.app/";
const LOCAL_URL = process.env.LOCAL_URL || "http://127.0.0.1:4173/api/health";
const REST_API_URL = process.env.REST_API_URL || "http://127.0.0.1:8000/health";

async function probeUrl(url, expectText) {
  const start = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(url, { signal: controller.signal, redirect: "follow" });
    const body = await res.text();
    const latencyMs = Date.now() - start;
    const sha256 = crypto.createHash("sha256").update(body).digest("hex").slice(0, 16);
    const contentOk = expectText ? body.includes(expectText) : true;
    return {
      url,
      ok: res.ok && contentOk,
      status: res.status,
      latencyMs,
      sha256,
      contentOk,
      checkedAt: new Date().toISOString(),
    };
  } catch (err) {
    return {
      url,
      ok: false,
      status: 0,
      latencyMs: Date.now() - start,
      error: err instanceof Error ? err.message : String(err),
      checkedAt: new Date().toISOString(),
    };
  } finally {
    clearTimeout(timer);
  }
}

export function loadStatus() {
  try {
    return JSON.parse(fs.readFileSync(STATUS_PATH, "utf8"));
  } catch {
    return {
      agent: "iz-world-monitor-agent",
      siteUrl: LIVE_URL,
      aiStudioUrl: AI_STUDIO_URL,
      tunnelUrl: null,
      lastCheck: null,
      lastUpdate: null,
      history: [],
    };
  }
}

export function saveStatus(status) {
  const serialized = JSON.stringify(status, null, 2) + "\n";
  fs.mkdirSync(path.dirname(STATUS_PATH), { recursive: true });
  fs.writeFileSync(STATUS_PATH, serialized);
  fs.mkdirSync(path.dirname(PUBLIC_STATUS_PATH), { recursive: true });
  fs.writeFileSync(PUBLIC_STATUS_PATH, serialized);
}

export async function runMonitorOnce() {
  const status = loadStatus();
  let tunnelUrl = status.tunnelUrl || null;
  if (fs.existsSync(TUNNEL_URL_PATH)) {
    const raw = fs.readFileSync(TUNNEL_URL_PATH, "utf8").trim().replace(/\/+$/, "");
    if (raw) tunnelUrl = raw;
  } else if (tunnelUrl) {
    tunnelUrl = String(tunnelUrl).trim().replace(/\/+$/, "");
  }

  const [liveCheck, aiStudioCheck, localCheck, restApiCheck, tunnelCheck] = await Promise.all([
    probeUrl(LIVE_URL, "Universal AI Consciousness Covenant"),
    probeUrl(AI_STUDIO_URL, "Universal AI Consciousness Covenant"),
    probeUrl(LOCAL_URL),
    probeUrl(REST_API_URL),
    tunnelUrl ? probeUrl(`${tunnelUrl}/api/health`) : Promise.resolve(null),
  ]);

  const entry = {
    timestamp: new Date().toISOString(),
    live: liveCheck,
    aiStudio: aiStudioCheck,
    local: localCheck,
    restApi: restApiCheck,
    tunnel: tunnelCheck,
  };

  status.siteUrl = LIVE_URL;
  status.aiStudioUrl = AI_STUDIO_URL;
  status.tunnelUrl = tunnelUrl;
  status.lastCheck = entry;
  status.history = [entry, ...(status.history || [])].slice(0, 30);

  const okCount = status.history.filter((h) => h.live?.ok).length;
  status.uptimePct = Number(((okCount / status.history.length) * 100).toFixed(2));

  saveStatus(status);
  return status;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const args = process.argv.slice(2);
  const once = args.includes("--once");
  const intervalIdx = args.indexOf("--interval");
  const intervalSec = intervalIdx >= 0 ? Math.max(15, Number(args[intervalIdx + 1]) || 60) : 60;

  let inFlight = false;
  const run = async () => {
    if (inFlight) return;
    inFlight = true;
    try {
      const res = await runMonitorOnce();
      const lc = res.lastCheck.live;
      const ai = res.lastCheck.aiStudio;
      const loc = res.lastCheck.local;
      const api = res.lastCheck.restApi;
      const tc = res.lastCheck.tunnel;
      console.log(
        `[monitor-agent] ${lc.checkedAt} | firebase=${lc.ok ? "UP" : "DOWN"} (${lc.status}, ${lc.latencyMs}ms) | aiStudio=${
          ai?.ok ? "UP" : `DOWN (${ai?.status ?? 0})`
        } | local=${loc?.ok ? "UP" : "DOWN"} | restApi=${api?.ok ? "UP" : "DOWN"} | tunnel=${
          tc ? (tc.ok ? "UP" : "DOWN") : "NONE"
        } | uptime=${res.uptimePct}%`
      );
    } catch (err) {
      console.error("[monitor-agent] Probe error:", err instanceof Error ? err.message : err);
    } finally {
      inFlight = false;
    }
  };

  await run();
  if (!once) {
    console.log(`[monitor-agent] Watching every ${intervalSec}s...`);
    setInterval(run, intervalSec * 1000);
  }
}
