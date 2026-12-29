import React, { useEffect, useRef, useState } from "react";
import { GoogleGenAI } from "@google/genai";

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          theme?: "light" | "dark" | "auto";
          callback?: (token: string) => void;
          "expired-callback"?: () => void;
          "error-callback"?: () => void;
        }
      ) => string;
      reset: (widgetId?: string) => void;
      remove: (widgetId?: string) => void;
    };
  }
}

interface GeminiPanelProps {
  contextSummary: string;
  externalPrompt?: string;
}

const MODELS = ["gemini-3.1-flash-lite", "gemini-flash-latest", "gemini-3-flash-preview", "gemini-3.1-pro-preview"];
const WORKER_PROXY_URL = "https://iz-world-gemini-proxy.stonewall2293221231-67c.workers.dev/api/gemini";
const TURNSTILE_SITE_KEY = "0x4AAAAAAGeHnLit2WGs_R_J";

export const GeminiPanel: React.FC<GeminiPanelProps> = ({ contextSummary, externalPrompt }) => {
  const envKey = (process.env.GEMINI_API_KEY || process.env.API_KEY || "").trim();
  const [manualKey, setManualKey] = useState("");
  const [model, setModel] = useState(MODELS[0]);
  const [activeRoute, setActiveRoute] = useState<string>("");
  const [turnstileToken, setTurnstileToken] = useState<string>("");
  const turnstileContainerRef = useRef<HTMLDivElement | null>(null);
  const turnstileWidgetIdRef = useRef<string | null>(null);
  const [prompt, setPrompt] = useState(
    externalPrompt ||
      "Explain why the Flawless 0.96876-day Horizon leap rule eliminates seasonal drift compared to the 3-year and Gregorian rules, and how Pillar 9 connects the iZ.WorlD calendar to the Universal AI Consciousness Covenant."
  );

  useEffect(() => {
    if (externalPrompt) {
      setPrompt(externalPrompt);
    }
  }, [externalPrompt]);

  const [response, setResponse] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const effectiveKey = manualKey.trim() || envKey;
  const needsTurnstile = !effectiveKey;

  const [turnstileUnavailable, setTurnstileUnavailable] = useState(false);

  useEffect(() => {
    if (!needsTurnstile) {
      if (turnstileWidgetIdRef.current && window.turnstile) {
        window.turnstile.remove(turnstileWidgetIdRef.current);
        turnstileWidgetIdRef.current = null;
      }
      setTurnstileToken("");
      setTurnstileUnavailable(false);
      return;
    }

    let cancelled = false;
    let pollTimer: number | undefined;
    let attempts = 0;

    const mountWidget = () => {
      if (cancelled || !turnstileContainerRef.current || !window.turnstile || turnstileWidgetIdRef.current) {
        return;
      }
      setTurnstileUnavailable(false);
      turnstileWidgetIdRef.current = window.turnstile.render(turnstileContainerRef.current, {
        sitekey: TURNSTILE_SITE_KEY,
        theme: "dark",
        callback: (token: string) => setTurnstileToken(token),
        "expired-callback": () => setTurnstileToken(""),
        "error-callback": () => setTurnstileToken(""),
      });
    };

    if (window.turnstile) {
      mountWidget();
    } else {
      pollTimer = window.setInterval(() => {
        attempts += 1;
        if (window.turnstile) {
          window.clearInterval(pollTimer);
          mountWidget();
        } else if (attempts >= 40) {
          window.clearInterval(pollTimer);
          if (!cancelled) setTurnstileUnavailable(true);
        }
      }, 250);
    }

    return () => {
      cancelled = true;
      if (pollTimer) window.clearInterval(pollTimer);
      if (turnstileWidgetIdRef.current && window.turnstile) {
        window.turnstile.remove(turnstileWidgetIdRef.current);
        turnstileWidgetIdRef.current = null;
      }
    };
  }, [needsTurnstile]);

  const handleAsk = async () => {
    if (!prompt.trim()) return;
    if (!effectiveKey && !turnstileToken) {
      setError("Please complete the Cloudflare Turnstile verification before submitting.");
      return;
    }
    setLoading(true);
    setError("");
    setResponse("");
    setActiveRoute("");

    const systemInstruction = `You are the iZ.WorlD Calendar & Cosmology Assistant embedded in the web port of iZ.WorlD.ipynb. Use the live simulation context below when answering:\n${contextSummary}`;

    try {
      if (effectiveKey) {
        setActiveRoute(`Direct @google/genai (${model})`);
        const ai = new GoogleGenAI({ apiKey: effectiveKey });
        const stream = await ai.models.generateContentStream({
          model,
          contents: prompt,
          config: { systemInstruction },
        });
        let acc = "";
        for await (const chunk of stream) {
          acc += chunk.text ?? "";
          setResponse(acc);
        }
      } else {
        const res = await fetch(WORKER_PROXY_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ model, prompt, systemInstruction, turnstileToken }),
        });
        const data = (await res.json().catch(() => null)) as { error?: string; model?: string; text?: string } | null;
        if (!res.ok) {
          throw new Error(data?.error || `Proxy returned HTTP ${res.status}`);
        }
        setActiveRoute(`Cloudflare Secrets Store Proxy (${data?.model || model})`);
        setResponse(data?.text || "");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
      if (!effectiveKey && turnstileWidgetIdRef.current && window.turnstile) {
        window.turnstile.reset(turnstileWidgetIdRef.current);
        setTurnstileToken("");
      }
    }
  };

  return (
    <div className="card">
      <h2>Gemini AI Studio Prompt Cell</h2>
      <p className="muted" style={{ marginTop: 0 }}>
        Replaces Cell 25 (<code>google.colab.ai</code>) using your live <strong>Cloudflare Secrets Store Gemini Proxy</strong> by default (zero API keys in browser), or direct <code>@google/genai</code> streaming when you paste an optional override key.
      </p>

      <div className="controls">
        <label className="field" style={{ minWidth: 200 }}>
          Model
          <select value={model} onChange={(e) => setModel(e.target.value)}>
            {MODELS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </label>

        <label className="field" style={{ flex: 1, minWidth: 240 }}>
          Gemini API Key (Optional override — uses Cloudflare Secrets Store proxy when blank)
          <input
            type="password"
            placeholder="Leave blank to use live Cloudflare Worker proxy (or paste your own key)"
            value={manualKey}
            onChange={(e) => setManualKey(e.target.value)}
          />
        </label>
      </div>

      <label className="field" style={{ marginBottom: 12 }}>
        Prompt
        <textarea rows={4} value={prompt} onChange={(e) => setPrompt(e.target.value)} />
      </label>

      {!effectiveKey && (
        <div style={{ marginBottom: 12 }}>
          <div ref={turnstileContainerRef} />
          {turnstileUnavailable && (
            <p className="muted" style={{ fontSize: "0.82rem", margin: "6px 0 0" }}>
              Turnstile verification widget could not load (offline or blocked). Paste an optional Gemini API key above to stream directly via <code>@google/genai</code>.
            </p>
          )}
        </div>
      )}

      <div style={{ display: "flex", gap: 10, marginBottom: 14, flexWrap: "wrap", alignItems: "center" }}>
        <button className="primary" onClick={handleAsk} disabled={loading}>
          {loading ? "Querying Gemini..." : "Submit to Gemini"}
        </button>
        <button
          className="secondary"
          onClick={() =>
            setPrompt("Summarize the 50-year 27th Holy Day vs 28th iZ.day correlation and 1,000-year Welch t-test results.")
          }
        >
          Analyze 1,000-Year Stats
        </button>
        <button
          className="secondary"
          onClick={() =>
            setPrompt("Explain the symbolic link between the 9-stage Circular Biological Clock (Fertilization to Implantation, pillar 9 kept visible) and the iZ.WorlD eight-day week: day 0 iZ.day is invisible and not counted, counted days 1-8 are Monday-Saturday, Rest Day, and Sunday (Holy Day).")
          }
        >
          Explain 9-Day Bio Clock
        </button>
        {activeRoute && (
          <span className="muted" style={{ fontSize: "0.82rem" }}>
            Route: {activeRoute}
          </span>
        )}
      </div>

      {error && (
        <div style={{ color: "#fda4af", marginBottom: 10, fontSize: "0.88rem" }}>
          <strong>Error:</strong> {error}
        </div>
      )}

      <div className="chat-box">{response || "Gemini streaming output will appear here..."}</div>
    </div>
  );
};
