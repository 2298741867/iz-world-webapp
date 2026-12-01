import React, { useEffect, useState } from "react";
import { GoogleGenAI } from "@google/genai";

interface GeminiPanelProps {
  contextSummary: string;
  externalPrompt?: string;
}

const MODELS = ["gemini-flash-latest", "gemini-3.1-flash-lite", "gemini-3-flash-preview", "gemini-3.1-pro-preview"];

export const GeminiPanel: React.FC<GeminiPanelProps> = ({ contextSummary, externalPrompt }) => {
  const envKey = (process.env.GEMINI_API_KEY || process.env.API_KEY || "").trim();
  const [manualKey, setManualKey] = useState("");
  const [model, setModel] = useState(MODELS[0]);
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

  const handleAsk = async () => {
    if (!prompt.trim()) return;
    if (!effectiveKey) {
      setError("Enter a Gemini API key below (or launch inside Google AI Studio / set GEMINI_API_KEY in .env.local).");
      return;
    }
    setLoading(true);
    setError("");
    setResponse("");

    try {
      const ai = new GoogleGenAI({ apiKey: effectiveKey });
      const stream = await ai.models.generateContentStream({
        model,
        contents: prompt,
        config: {
          systemInstruction: `You are the iZ.WorlD Calendar & Cosmology Assistant embedded in the web port of iZ.WorlD.ipynb. Use the live simulation context below when answering:\n${contextSummary}`,
        },
      });
      let acc = "";
      for await (const chunk of stream) {
        acc += chunk.text ?? "";
        setResponse(acc);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card">
      <h2>Gemini AI Studio Prompt Cell</h2>
      <p className="muted" style={{ marginTop: 0 }}>
        Replaces Cell 25 (<code>google.colab.ai</code>) using the official <code>@google/genai</code> SDK. Works automatically inside Google AI Studio Build or locally with your <code>GEMINI_API_KEY</code>.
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
          Gemini API Key {envKey ? "(Loaded from environment — optional override)" : "(Required for local run)"}
          <input
            type="password"
            placeholder={envKey ? "Using GEMINI_API_KEY from env" : "Paste Gemini API key (stays in browser memory only)"}
            value={manualKey}
            onChange={(e) => setManualKey(e.target.value)}
          />
        </label>
      </div>

      <label className="field" style={{ marginBottom: 12 }}>
        Prompt
        <textarea rows={4} value={prompt} onChange={(e) => setPrompt(e.target.value)} />
      </label>

      <div style={{ display: "flex", gap: 10, marginBottom: 14, flexWrap: "wrap" }}>
        <button className="primary" onClick={handleAsk} disabled={loading}>
          {loading ? "Streaming from Gemini..." : "Submit to Gemini"}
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
            setPrompt("Explain the symbolic link between the 9-Day Circular Biological Clock (Fertilization to Implantation) and the iZ.WorlD week.")
          }
        >
          Explain 9-Day Bio Clock
        </button>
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
