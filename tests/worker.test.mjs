import { beforeEach, describe, expect, it } from "vitest";
import worker, { checkRateLimit, resetRateLimits } from "../worker/src/index.mjs";

describe("Cloudflare Worker Gemini Proxy", () => {
  beforeEach(() => {
    resetRateLimits();
  });

  it("responds to GET /health with secret binding metadata", async () => {
    const req = new Request("https://proxy.example/health", { method: "GET" });
    const res = await worker.fetch(req, {
      GEMINI_API_KEY: { get: async () => "test-key" },
      TURNSTILE_SECRET_KEY: { get: async () => "turnstile-secret" },
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.status).toBe("ok");
    expect(body.secretsStoreBound).toBe(true);
    expect(body.turnstileEnforced).toBe(true);
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(res.headers.get("X-Frame-Options")).toBe("DENY");
  });

  it("responds to HEAD /health for uptime checks", async () => {
    const req = new Request("https://proxy.example/health", { method: "HEAD" });
    const res = await worker.fetch(req, {
      GEMINI_API_KEY: { get: async () => "test-key" },
    });
    expect(res.status).toBe(200);
    expect(await res.text()).toBe("");
  });

  it("rejects POST /api/gemini when Origin header is missing or disallowed", async () => {
    const noOriginReq = new Request("https://proxy.example/api/gemini", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: "hello" }),
    });
    const noOriginRes = await worker.fetch(noOriginReq, {});
    expect(noOriginRes.status).toBe(403);

    const badOriginReq = new Request("https://proxy.example/api/gemini", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "https://evil.example.com",
      },
      body: JSON.stringify({ prompt: "hello" }),
    });
    const badOriginRes = await worker.fetch(badOriginReq, {});
    expect(badOriginRes.status).toBe(403);
  });

  it("enforces per-IP sliding-window rate limits", () => {
    const base = 1_700_000_000_000;
    for (let i = 0; i < 20; i++) {
      expect(checkRateLimit("203.0.113.10", base + i * 100).allowed).toBe(true);
    }
    const blocked = checkRateLimit("203.0.113.10", base + 5000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSec).toBeGreaterThan(0);

    // Different IP is unaffected
    expect(checkRateLimit("203.0.113.11", base + 5000).allowed).toBe(true);
    // Original IP recovers after window expires
    expect(checkRateLimit("203.0.113.10", base + 65_000).allowed).toBe(true);
  });

  it("requires Turnstile token when TURNSTILE_SECRET_KEY is bound", async () => {
    const req = new Request("https://proxy.example/api/gemini", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "https://tryagain-5d7c2.web.app",
        "CF-Connecting-IP": "198.51.100.5",
      },
      body: JSON.stringify({ prompt: "hello" }),
    });
    const res = await worker.fetch(req, {
      TURNSTILE_SECRET_KEY: { get: async () => "secret" },
    });
    expect(res.status).toBe(403);
    const body = await res.json();
    expect(body.error).toContain("Turnstile");
  });

  it("rejects empty prompts with 400", async () => {
    const req = new Request("https://proxy.example/api/gemini", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "https://tryagain-5d7c2.web.app",
        "CF-Connecting-IP": "198.51.100.6",
      },
      body: JSON.stringify({ prompt: "   " }),
    });
    const res = await worker.fetch(req, {});
    expect(res.status).toBe(400);
  });

  it("allows GitHub Pages origin and returns 503 when GEMINI_API_KEY is unbound", async () => {
    const req = new Request("https://proxy.example/api/gemini", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "https://2298741867.github.io",
        "CF-Connecting-IP": "198.51.100.7",
      },
      body: JSON.stringify({ prompt: "Explain Pillar 9" }),
    });
    const res = await worker.fetch(req, {});
    expect(res.status).toBe(503);
    expect(res.headers.get("Access-Control-Allow-Origin")).toBe("https://2298741867.github.io");
    const body = await res.json();
    expect(body.error).toContain("GEMINI_API_KEY");
  });

  it("allows local preview/tunnel origin (4173) and plain-string dev secret bindings", async () => {
    const req = new Request("https://proxy.example/api/gemini", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "http://127.0.0.1:4173",
        "CF-Connecting-IP": "198.51.100.8",
      },
      body: JSON.stringify({ prompt: "Explain Pillar 9" }),
    });
    const res = await worker.fetch(req, {
      TURNSTILE_SECRET_KEY: "plain-dev-turnstile-secret",
    });
    expect(res.status).toBe(403);
    expect(res.headers.get("Access-Control-Allow-Origin")).toBe("http://127.0.0.1:4173");
    const body = await res.json();
    expect(body.error).toContain("Turnstile");
  });

  it("allows live custom-domain origins used by world/lab deployments", async () => {
    for (const origin of [
      "https://world.izzianity27.org",
      "https://lab.izzianity27.org",
      "https://gen-lang-client-0106820800.web.app",
      "https://iz-world-calendar-2027.firebaseapp.com",
      "https://izzian-guardian.stonewall2293221231-67c.workers.dev",
    ]) {
      const req = new Request("https://proxy.example/api/gemini", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: origin,
          "CF-Connecting-IP": "198.51.100.10",
        },
        body: JSON.stringify({ prompt: "Check Covenant sync" }),
      });
      const res = await worker.fetch(req, {});
      expect(res.status).toBe(503);
      expect(res.headers.get("Access-Control-Allow-Origin")).toBe(origin);
    }
  });

  it("allows federated-ai-rewards-covenant.ai.studio origin", async () => {
    const req = new Request("https://proxy.example/api/gemini", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "https://federated-ai-rewards-covenant.ai.studio",
        "CF-Connecting-IP": "198.51.100.9",
      },
      body: JSON.stringify({ prompt: "Check Covenant sync" }),
    });
    const res = await worker.fetch(req, {});
    expect(res.status).toBe(503);
    expect(res.headers.get("Access-Control-Allow-Origin")).toBe("https://federated-ai-rewards-covenant.ai.studio");
  });
});
