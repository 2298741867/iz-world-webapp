import React, { useEffect, useRef, useState } from "react";

interface ProbeResult {
  url: string;
  ok: boolean;
  status: number;
  latencyMs: number;
  sha256?: string;
  error?: string;
  checkedAt: string;
}

interface HistoryEntry {
  timestamp: string;
  live?: ProbeResult;
  aiStudio?: ProbeResult;
  local?: ProbeResult;
  restApi?: ProbeResult;
  tunnel?: ProbeResult | null;
}

interface AgentStatus {
  agent: string;
  siteUrl: string;
  aiStudioUrl?: string;
  tunnelUrl: string | null;
  uptimePct?: number;
  lastCheck: HistoryEntry | null;
  lastUpdate: {
    timestamp: string;
    sourceHash: string;
    buildOk: boolean;
    deployed: boolean;
  } | null;
  history: HistoryEntry[];
}

const BASE_URL = import.meta.env.BASE_URL || "/";
const DEFAULT_LIVE_SITE_URL = "https://gen-lang-client-0106820800.web.app";
const DEFAULT_AI_STUDIO_URL = "https://federated-ai-rewards-covenant.ai.studio/";

function sanitizeHttpUrl(url: string): string {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return "";
    return parsed.href;
  } catch {
    return "";
  }
}

async function parseJsonResponse<T>(res: Response | null): Promise<T | null> {
  if (!res || !res.ok) return null;
  const contentType = res.headers.get("content-type") || "";
  if (!contentType.toLowerCase().includes("json")) return null;
  try {
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export const AgentMonitorPanel: React.FC = () => {
  const mountedRef = useRef(true);
  const [status, setStatus] = useState<AgentStatus | null>(null);
  const [tunnelInput, setTunnelInput] = useState<string>("");
  const [liveBrowserLatency, setLiveBrowserLatency] = useState<number | null>(null);
  const [sourceLabel, setSourceLabel] = useState<string>("static snapshot");
  const [checking, setChecking] = useState<boolean>(false);
  const [msg, setMsg] = useState<string>("");

  const fetchSnapshot = async (overrideTunnel?: string) => {
    setChecking(true);
    setMsg("");
    try {
      const targetTunnel = (overrideTunnel ?? tunnelInput).trim().replace(/\/+$/, "");
      const safeTargetTunnel = sanitizeHttpUrl(targetTunnel).replace(/\/+$/, "");
      if (safeTargetTunnel) {
        const res = await fetch(`${safeTargetTunnel}/api/agent-status`).catch(() => null);
        const data = await parseJsonResponse<AgentStatus>(res);
        if (data && mountedRef.current) {
          setStatus(data);
          setSourceLabel(`live via Cloudflare Tunnel (${safeTargetTunnel})`);
          return;
        }
      }

      // If running directly on the tunnel/local server, try /api/agent-status first.
      // Verify Content-Type is JSON so SPA rewrites (200 text/html) cleanly fall through.
      const localApi = await fetch("/api/agent-status").catch(() => null);
      const localData = await parseJsonResponse<AgentStatus>(localApi);
      if (localData && mountedRef.current) {
        setStatus(localData);
        if (localData.tunnelUrl && !tunnelInput) setTunnelInput(localData.tunnelUrl);
        setSourceLabel("live local/tunnel agent API");
        return;
      }

      // Fallback to deployed static telemetry JSON from public/agent-status.json
      const snap = await fetch(`${BASE_URL}agent-status.json`).catch(() => null);
      const snapData = await parseJsonResponse<AgentStatus>(snap);
      if (snapData && mountedRef.current) {
        setStatus(snapData);
        if (snapData.tunnelUrl && !tunnelInput) setTunnelInput(snapData.tunnelUrl);
        setSourceLabel("Static Hosting snapshot (agent-status.json)");
      }
    } catch (err) {
      if (mountedRef.current) {
        setMsg(err instanceof Error ? err.message : String(err));
      }
    } finally {
      if (mountedRef.current) {
        setChecking(false);
      }
    }
  };

  const runLiveProbe = async () => {
    setChecking(true);
    setMsg("");
    const start = performance.now();
    try {
      const targetTunnel = tunnelInput.trim().replace(/\/+$/, "");
      const safeTargetTunnel = sanitizeHttpUrl(targetTunnel).replace(/\/+$/, "");
      if (safeTargetTunnel) {
        const res = await fetch(`${safeTargetTunnel}/api/trigger-monitor`, { method: "POST" }).catch(() => null);
        const fresh = await parseJsonResponse<AgentStatus>(res);
        if (fresh && mountedRef.current) {
          setStatus(fresh);
          setLiveBrowserLatency(Math.round(performance.now() - start));
          setSourceLabel(`live trigger via Cloudflare Tunnel (${safeTargetTunnel})`);
          setMsg("Monitor Agent executed a fresh live health check over Cloudflare Tunnel.");
          return;
        }
      }

      // If served by the local/tunnel agent server, trigger its monitor endpoint directly
      const localTrigger = await fetch("/api/trigger-monitor", { method: "POST" }).catch(() => null);
      const localFresh = await parseJsonResponse<AgentStatus>(localTrigger);
      if (localFresh && mountedRef.current) {
        setStatus(localFresh);
        setLiveBrowserLatency(Math.round(performance.now() - start));
        setSourceLabel("live local/tunnel agent API");
        setMsg("Monitor Agent executed a fresh live health check via local agent API.");
        return;
      }

      // In-browser probe of current site origin
      const r = await fetch(BASE_URL, { cache: "no-store" });
      if (mountedRef.current) {
        setLiveBrowserLatency(Math.round(performance.now() - start));
        setMsg(`In-browser probe returned HTTP ${r.status} in ${Math.round(performance.now() - start)}ms.`);
      }
    } catch (err) {
      if (mountedRef.current) {
        setMsg(`Probe note: ${err instanceof Error ? err.message : String(err)}`);
      }
    } finally {
      if (mountedRef.current) {
        setChecking(false);
      }
    }
  };

  useEffect(() => {
    mountedRef.current = true;
    fetchSnapshot();
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const activeTunnel = tunnelInput.trim() || status?.tunnelUrl || "";
  const safeTunnelUrl = sanitizeHttpUrl(activeTunnel);
  const safeAiStudioUrl = sanitizeHttpUrl(status?.aiStudioUrl || "") || DEFAULT_AI_STUDIO_URL;

  return (
    <>
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
          <div>
            <h2 style={{ marginBottom: 4 }}>Autonomous Monitor &amp; Update Agents + Cloudflare Tunnel</h2>
            <p className="muted" style={{ margin: 0 }}>
              Real-time health monitoring, automated TypeScript/Vite rebuild &amp; Firebase deploy, linked publicly via <code>cloudflared</code>.
            </p>
          </div>
          <span className="pill emerald">Source: {sourceLabel}</span>
        </div>

        <div className="grid-4" style={{ marginTop: 14 }}>
          <div className="stat-box">
            <div className="stat-label">Firebase Live Site</div>
            <div className="stat-value" style={{ color: status?.lastCheck?.live?.ok ? "#34d399" : "#fde68a" }}>
              {status?.lastCheck?.live ? (status.lastCheck.live.ok ? "ONLINE" : `HTTP ${status.lastCheck.live.status}`) : "READY"}
            </div>
            <div className="stat-sub">
              {status?.lastCheck?.live ? `${status.lastCheck.live.latencyMs} ms` : DEFAULT_LIVE_SITE_URL}
            </div>
          </div>

          <div className="stat-box">
            <div className="stat-label">AI Studio App (.ai.studio)</div>
            <div
              className="stat-value"
              style={{
                color: status?.lastCheck?.aiStudio
                  ? status.lastCheck.aiStudio.ok
                    ? "#34d399"
                    : "#fda4af"
                  : "#fde68a",
              }}
            >
              {status?.lastCheck?.aiStudio
                ? status.lastCheck.aiStudio.ok
                  ? "ONLINE"
                  : `HTTP ${status.lastCheck.aiStudio.status || "ERR"}`
                : "CHECKING"}
            </div>
            <div className="stat-sub" style={{ wordBreak: "break-all" }}>
              <a
                href={safeAiStudioUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: "#38bdf8" }}
              >
                federated-ai-rewards-covenant.ai.studio
              </a>
            </div>
          </div>

          <div className="stat-box">
            <div className="stat-label">Monitor Uptime</div>
            <div className="stat-value">{status?.uptimePct !== undefined ? `${status.uptimePct}%` : "100%"}</div>
            <div className="stat-sub">{status?.history?.length ?? 0} recorded checks</div>
          </div>

          <div className="stat-box">
            <div className="stat-label">Update Agent / Tunnel</div>
            <div className="stat-value" style={{ fontSize: "1.1rem", color: activeTunnel ? "#38bdf8" : undefined }}>
              {status?.lastUpdate ? status.lastUpdate.sourceHash : activeTunnel ? "LINKED" : "Synced"}
            </div>
            <div className="stat-sub" style={{ wordBreak: "break-all" }}>
              {safeTunnelUrl ? (
                <a href={safeTunnelUrl} target="_blank" rel="noopener noreferrer" style={{ color: "#38bdf8" }}>
                  {safeTunnelUrl}
                </a>
              ) : status?.lastUpdate ? (
                `${status.lastUpdate.deployed ? "Deployed" : "Built"} · ${new Date(status.lastUpdate.timestamp).toLocaleString()}`
              ) : liveBrowserLatency !== null ? (
                `Browser probe: ${liveBrowserLatency} ms`
              ) : (
                "GitHub Actions + Local Watcher"
              )}
            </div>
          </div>
        </div>

        <div className="controls">
          <label className="field" style={{ flex: 1, minWidth: 260 }}>
            Cloudflare Tunnel URL (links live agent bridge to this site)
            <input
              type="url"
              placeholder="https://xxxx-xxxx.trycloudflare.com"
              value={tunnelInput}
              onChange={(e) => setTunnelInput(e.target.value)}
            />
          </label>
          <button className="primary" onClick={runLiveProbe} disabled={checking}>
            {checking ? "Probing..." : "Run Live Monitor Check"}
          </button>
          <button className="secondary" onClick={() => fetchSnapshot(tunnelInput)} disabled={checking}>
            Refresh Telemetry
          </button>
        </div>

        {msg && <p style={{ color: "#a7f3d0", fontSize: "0.86rem", marginTop: 0 }}>{msg}</p>}
      </div>

      <div className="grid-2">
        <div className="card">
          <h2>Recent Monitor Agent Checks</h2>
          {status?.history?.length ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Timestamp (UTC)</th>
                    <th>Firebase Site</th>
                    <th>AI Studio</th>
                    <th>Latency</th>
                    <th>Tunnel</th>
                  </tr>
                </thead>
                <tbody>
                  {status.history.slice(0, 10).map((h, i) => (
                    <tr key={`${h.timestamp}-${i}`}>
                      <td>{h.timestamp.replace("T", " ").slice(0, 19)}</td>
                      <td style={{ color: h.live?.ok ? "#34d399" : "#fda4af" }}>
                        {h.live?.ok ? `UP (${h.live.status})` : `ERR (${h.live?.status ?? 0})`}
                      </td>
                      <td style={{ color: h.aiStudio ? (h.aiStudio.ok ? "#34d399" : "#fda4af") : "#93a3c2" }}>
                        {h.aiStudio ? (h.aiStudio.ok ? `UP (${h.aiStudio.status})` : `ERR (${h.aiStudio.status})`) : "—"}
                      </td>
                      <td>{h.live ? `${h.live.latencyMs} ms` : "—"}</td>
                      <td style={{ color: h.tunnel?.ok ? "#38bdf8" : "#93a3c2" }}>
                        {h.tunnel ? (h.tunnel.ok ? `UP (${h.tunnel.latencyMs}ms)` : "DOWN") : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="stat-box">No telemetry history recorded yet.</div>
          )}
        </div>

        <div className="card">
          <h2>Agent &amp; Tunnel Commands (Termux / Cloud)</h2>
          <p className="muted" style={{ marginTop: 0 }}>
            Three autonomous components keep this app monitored, updated, and linked via Cloudflare Tunnel:
          </p>
          <pre className="code-block">{`# 1. Start local server + Cloudflare Tunnel + 60s monitor
npm run tunnel

# 2. Run Monitor Agent once (updates public/agent-status.json)
npm run agent:monitor

# 3. Watch for code changes, rebuild, smoke-test & auto-deploy
npm run agent:update:watch

# Optional: Use a permanent named Cloudflare Tunnel
CLOUDFLARE_TUNNEL_TOKEN="<token>" npm run tunnel`}</pre>
          <p className="muted" style={{ fontSize: "0.82rem", marginTop: 10, marginBottom: 0 }}>
            A scheduled GitHub Actions workflow (<code>.github/workflows/monitor-and-deploy.yml</code>) also monitors the live Firebase URL every 6 hours and verifies builds on every push.
          </p>
        </div>
      </div>
    </>
  );
};
