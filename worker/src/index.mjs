// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Izzuddin Stonewall Slaton (with Gemini)
/**
 * iZ.WorlD × Universal AI Consciousness Covenant — Cloudflare Worker Gemini Proxy
 * Reads GEMINI_API_KEY securely from Cloudflare Secrets Store (never exposed to browsers).
 */

const ALLOWED_ORIGINS = new Set([
  "https://iz-world-covenant-2027.web.app",
  "https://iz-world-calendar-2027.web.app",
  "https://tryagain-5d7c2.web.app",
  "http://127.0.0.1:3000",
  "http://localhost:3000",
  "http://127.0.0.1:5173",
  "http://localhost:5173",
]);

const ALLOWED_MODELS = new Set([
  "gemini-flash-latest",
  "gemini-3.1-flash-lite",
  "gemini-3-flash-preview",
  "gemini-3.1-pro-preview",
]);

const MAX_PROMPT_CHARS = 16000;

function makeHeaders(origin) {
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

    if (request.method === "GET" && url.pathname === "/health") {
      return new Response(
        JSON.stringify({
          status: "ok",
          service: "iz-world-gemini-proxy",
          secretsStoreBound: Boolean(env.GEMINI_API_KEY && env.JWT_SECRET),
          turnstileEnforced: Boolean(env.TURNSTILE_SECRET_KEY),
          timestamp: new Date().toISOString(),
        }),
        { status: 200, headers }
      );
    }

    if (request.method === "POST" && url.pathname === "/api/gemini") {
      if (origin && !ALLOWED_ORIGINS.has(origin)) {
        return new Response(JSON.stringify({ error: "Origin not allowed" }), { status: 403, headers });
      }

      let body;
      try {
        body = await request.json();
      } catch {
        return new Response(JSON.stringify({ error: "Invalid JSON body" }), { status: 400, headers });
      }

      // Enforce Cloudflare Turnstile verification when TURNSTILE_SECRET_KEY is bound
      if (env.TURNSTILE_SECRET_KEY) {
        const turnstileSecret = await env.TURNSTILE_SECRET_KEY.get();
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

        const verifyRes = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: form.toString(),
          signal: AbortSignal.timeout(10000),
        });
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

      const apiKey = await env.GEMINI_API_KEY.get();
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
