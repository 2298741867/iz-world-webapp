// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Izzuddin Stonewall Slaton (with Gemini)
/**
 * iZ.WorlD × Universal AI Consciousness Covenant — Cloudflare Worker Gemini Proxy
 * Reads GEMINI_API_KEY securely from Cloudflare Secrets Store (never exposed to browsers).
 */

export const ALLOWED_ORIGINS = new Set([
  "https://gen-lang-client-0106820800.web.app",
  "https://gen-lang-client-0106820800.firebaseapp.com",
  "https://federated-ai-rewards-covenant.ai.studio",
  "https://iz-world-covenant-2027.web.app",
  "https://iz-world-covenant-2027.firebaseapp.com",
  "https://iz-world-calendar-2027.web.app",
  "https://iz-world-calendar-2027.firebaseapp.com",
  "https://tryagain-5d7c2.web.app",
  "https://tryagain-5d7c2.firebaseapp.com",
  "https://world.izzianity27.org",
  "https://lab.izzianity27.org",
  "https://2298741867.github.io",
  "https://izzian-guardian.stonewall2293221231-67c.workers.dev",
  "http://127.0.0.1:3000",
  "http://localhost:3000",
  "http://127.0.0.1:4173",
  "http://localhost:4173",
  "http://127.0.0.1:5173",
  "http://localhost:5173",
]);

export const ALLOWED_MODELS = new Set([
  "gemini-flash-latest",
  "gemini-3.1-flash-lite",
  "gemini-3-flash-preview",
  "gemini-3.1-pro-preview",
]);

async function resolveSecret(binding) {
  if (!binding) return "";
  if (typeof binding === "string") return binding.trim();
  if (typeof binding.get === "function") {
    const value = await binding.get();
    return typeof value === "string" ? value.trim() : "";
  }
  return "";
}

const MAX_PROMPT_CHARS = 16000;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 20;
const MAX_RATE_LIMIT_KEYS = 1000;
const rateLimitBuckets = new Map();

export function resetRateLimits() {
  rateLimitBuckets.clear();
}

export function checkRateLimit(clientKey, now = Date.now()) {
  if (rateLimitBuckets.size >= MAX_RATE_LIMIT_KEYS && !rateLimitBuckets.has(clientKey)) {
    for (const [key, timestamps] of rateLimitBuckets.entries()) {
      const recent = timestamps.filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
      if (recent.length === 0) {
        rateLimitBuckets.delete(key);
      } else {
        rateLimitBuckets.set(key, recent);
      }
    }
    if (rateLimitBuckets.size >= MAX_RATE_LIMIT_KEYS) {
      const oldestKey = rateLimitBuckets.keys().next().value;
      if (oldestKey !== undefined) rateLimitBuckets.delete(oldestKey);
    }
  }

  const timestamps = (rateLimitBuckets.get(clientKey) || []).filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  if (timestamps.length >= RATE_LIMIT_MAX_REQUESTS) {
    rateLimitBuckets.set(clientKey, timestamps);
    const retryAfterSec = Math.max(1, Math.ceil((RATE_LIMIT_WINDOW_MS - (now - timestamps[0])) / 1000));
    return { allowed: false, retryAfterSec };
  }
  timestamps.push(now);
  rateLimitBuckets.set(clientKey, timestamps);
  return { allowed: true, retryAfterSec: 0 };
}

export function makeHeaders(origin) {
  const headers = new Headers({
    "Content-Type": "application/json; charset=utf-8",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
  });
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Vary", "Origin");
    headers.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    headers.set("Access-Control-Allow-Headers", "Content-Type");
  }
  return headers;
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin");
    const headers = makeHeaders(origin);
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers });
    }

    if ((request.method === "GET" || request.method === "HEAD") && url.pathname === "/health") {
      const payload = JSON.stringify({
        status: "ok",
        service: "iz-world-gemini-proxy",
        secretsStoreBound: Boolean(env.GEMINI_API_KEY),
        jwtSecretBound: Boolean(env.JWT_SECRET),
        turnstileEnforced: Boolean(env.TURNSTILE_SECRET_KEY),
        timestamp: new Date().toISOString(),
      });
      return new Response(request.method === "HEAD" ? null : payload, { status: 200, headers });
    }

    if (request.method === "POST" && url.pathname === "/api/gemini") {
      if (!origin || !ALLOWED_ORIGINS.has(origin)) {
        return new Response(JSON.stringify({ error: "Origin not allowed" }), { status: 403, headers });
      }

      const clientIp = request.headers.get("CF-Connecting-IP") || "unknown";
      const rate = checkRateLimit(clientIp);
      if (!rate.allowed) {
        headers.set("Retry-After", String(rate.retryAfterSec));
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Please retry shortly." }),
          { status: 429, headers }
        );
      }

      let body;
      try {
        body = await request.json();
      } catch {
        return new Response(JSON.stringify({ error: "Invalid JSON body" }), { status: 400, headers });
      }

      // Enforce Cloudflare Turnstile verification when TURNSTILE_SECRET_KEY is bound
      if (env.TURNSTILE_SECRET_KEY) {
        const turnstileSecret = await resolveSecret(env.TURNSTILE_SECRET_KEY);
        const turnstileToken = typeof body?.turnstileToken === "string" ? body.turnstileToken.trim() : "";
        if (!turnstileSecret) {
          return new Response(JSON.stringify({ error: "Turnstile secret unavailable" }), {
            status: 503,
            headers,
          });
        }
        if (!turnstileToken) {
          return new Response(JSON.stringify({ error: "Turnstile verification required." }), {
            status: 403,
            headers,
          });
        }
        const form = new URLSearchParams({
          secret: turnstileSecret,
          response: turnstileToken,
        });
        const remoteIp = request.headers.get("CF-Connecting-IP");
        if (remoteIp) form.set("remoteip", remoteIp);

        let verifyRes;
        try {
          verifyRes = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: form.toString(),
            signal: AbortSignal.timeout(10000),
          });
        } catch {
          return new Response(
            JSON.stringify({ error: "Turnstile verification service unavailable. Please retry." }),
            { status: 502, headers }
          );
        }
        const verifyData = await verifyRes.json().catch(() => null);
        if (!verifyRes.ok || !verifyData?.success) {
          return new Response(
            JSON.stringify({
              error: "Turnstile verification failed. Please complete the challenge and retry.",
              codes: verifyData?.["error-codes"] || [],
            }),
            { status: 403, headers }
          );
        }
      }

      const prompt = typeof body?.prompt === "string" ? body.prompt.trim() : "";
      const systemInstruction =
        typeof body?.systemInstruction === "string" ? body.systemInstruction.slice(0, 4000) : "";
      const model = ALLOWED_MODELS.has(body?.model) ? body.model : "gemini-flash-latest";

      if (!prompt || prompt.length > MAX_PROMPT_CHARS) {
        return new Response(
          JSON.stringify({ error: `Prompt is required and must be <= ${MAX_PROMPT_CHARS} characters.` }),
          { status: 400, headers }
        );
      }

      const apiKey = await resolveSecret(env.GEMINI_API_KEY);
      if (!apiKey) {
        return new Response(JSON.stringify({ error: "GEMINI_API_KEY not configured in Secrets Store" }), {
          status: 503,
          headers,
        });
      }

      const payload = {
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        ...(systemInstruction
          ? { systemInstruction: { parts: [{ text: systemInstruction }] } }
          : {}),
      };

      const candidates = [model, "gemini-3-flash-preview", "gemini-3.1-flash-lite", "gemini-flash-latest"].filter(
        (m, idx, arr) => ALLOWED_MODELS.has(m) && arr.indexOf(m) === idx
      );

      let lastStatus = 502;
      let lastError = "Upstream Gemini API error";
      for (const candidate of candidates) {
        try {
          const upstream = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(candidate)}:generateContent`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "x-goog-api-key": apiKey,
              },
              body: JSON.stringify(payload),
              signal: AbortSignal.timeout(20000),
            }
          );

          const rawText = await upstream.text();
          let data = null;
          try {
            data = JSON.parse(rawText);
          } catch {
            data = null;
          }

          if (upstream.ok && data) {
            const text =
              data?.candidates?.[0]?.content?.parts
                ?.map((p) => p.text || "")
                .join("")
                .trim() || "";
            return new Response(JSON.stringify({ text, model: candidate }), { status: 200, headers });
          }

          lastStatus = upstream.status || 502;
          lastError = data?.error?.message || `Upstream HTTP ${lastStatus}`;
          if (lastStatus !== 429 && lastStatus !== 503 && lastStatus !== 504 && lastStatus !== 404) {
            break;
          }
        } catch (err) {
          lastStatus = 504;
          lastError = err instanceof Error ? err.message : "Upstream request failed";
        }
      }

      return new Response(JSON.stringify({ error: lastError, model }), {
        status: lastStatus,
        headers,
      });
    }

    return new Response(JSON.stringify({ error: "Not found" }), { status: 404, headers });
  },
};
