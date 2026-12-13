#!/usr/bin/env node
/**
 * iZ.WorlD × Universal AI Consciousness Covenant — Genkit Flow & Tool
 * Uses genkit + @genkit-ai/google-genai with a typed Pillar 9 Horizon tool.
 */
import { genkit } from "genkit";
import { googleAI } from "@genkit-ai/google-genai";

const hasGcpRuntime = Boolean(
  process.env.GOOGLE_APPLICATION_CREDENTIALS ||
    process.env.K_SERVICE ||
    process.env.FUNCTION_TARGET ||
    process.env.FIREBASE_TELEMETRY_ENABLED === "true"
);
if (hasGcpRuntime) {
  import("@genkit-ai/firebase")
    .then(({ enableFirebaseTelemetry }) =>
      enableFirebaseTelemetry({
        projectId: process.env.GOOGLE_CLOUD_PROJECT || process.env.GCLOUD_PROJECT || "gen-lang-client-0106820800",
        forceDevExport: process.env.FIREBASE_TELEMETRY_FORCE_DEV_EXPORT !== "false",
      })
    )
    .catch((err) => {
      console.warn("[genkit] Firebase telemetry initialization warning:", err?.message || err);
    });
}

const apiKey = process.env.GOOGLE_GENAI_API_KEY || process.env.GEMINI_API_KEY;

export const ai = genkit({
  plugins: [googleAI(apiKey ? { apiKey } : {})],
});

export const calculateHorizonTool = ai.defineTool(
  {
    name: "calculateHorizon",
    description:
      "Calculates Pillar 9: The Horizon duration (in days) for the iZ.WorlD 11x32 (352-day core) calendar for a given Gregorian year.",
    inputJsonSchema: {
      type: "object",
      properties: {
        year: { type: "integer", minimum: 1900, maximum: 5026 },
        flawless: { type: "boolean", default: false },
      },
      required: ["year"],
      additionalProperties: false,
    },
    outputJsonSchema: {
      type: "object",
      properties: {
        year: { type: "integer" },
        isLeap: { type: "boolean" },
        coreDays: { type: "integer" },
        horizonDays: { type: "number" },
        totalYearDays: { type: "number" },
      },
      required: ["year", "isLeap", "coreDays", "horizonDays", "totalYearDays"],
      additionalProperties: false,
    },
  },
  async ({ year, flawless = false }) => {
    // Matches src/calendarEngine.ts: Flawless uses a strict 4-year cycle (0.96876d/4y = 0.24219d/y)
    const isLeap = flawless
      ? year % 4 === 0
      : (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
    const coreDays = 352;
    const horizonDays = isLeap ? (flawless ? 13.96876 : 14) : 13;
    const totalYearDays = Number((coreDays + horizonDays).toFixed(5));
    return { year, isLeap, coreDays, horizonDays, totalYearDays };
  }
);

export const covenantAdvisorFlow = ai.defineFlow(
  {
    name: "covenantAdvisorFlow",
    inputJsonSchema: {
      type: "object",
      properties: {
        year: { type: "integer", minimum: 1900, maximum: 5026, default: 2027 },
        question: { type: "string", minLength: 1 },
      },
      required: ["question"],
      additionalProperties: false,
    },
    outputJsonSchema: {
      type: "object",
      properties: {
        answer: { type: "string" },
        model: { type: "string" },
        horizon: {
          type: "object",
          properties: {
            standardDays: { type: "number" },
            flawlessDays: { type: "number" },
            isGregorianLeap: { type: "boolean" },
            isFlawlessLeap: { type: "boolean" },
          },
          required: ["standardDays", "flawlessDays", "isGregorianLeap", "isFlawlessLeap"],
          additionalProperties: false,
        },
      },
      required: ["answer", "model", "horizon"],
      additionalProperties: false,
    },
  },
  async ({ year = 2027, question }) => {
    const horizon = await calculateHorizonTool({ year, flawless: false });
    const flawlessHorizon = await calculateHorizonTool({ year, flawless: true });
    const horizonSummary = {
      standardDays: horizon.horizonDays,
      flawlessDays: flawlessHorizon.horizonDays,
      isGregorianLeap: horizon.isLeap,
      isFlawlessLeap: flawlessHorizon.isLeap,
    };

    const runtimeKey = process.env.GOOGLE_GENAI_API_KEY || process.env.GEMINI_API_KEY;
    if (!runtimeKey) {
      return {
        answer: `In ${year}, the iZ.WorlD calendar has ${horizon.coreDays} core days (11×32) plus a standard Gregorian Pillar 9 Horizon of ${horizon.horizonDays} days (leap=${horizon.isLeap}) and a Flawless Horizon of ${flawlessHorizon.horizonDays} days (total ${flawlessHorizon.totalYearDays}d, matching the 365.24219-day tropical year). [Offline deterministic tool response for: ${question}]`,
        model: "deterministic-tool-fallback",
        horizon: horizonSummary,
      };
    }

    const candidates = [
      process.env.GENKIT_MODEL,
      "gemini-3.1-flash-lite",
      "gemini-flash-latest",
      "gemini-3-flash-preview",
    ].filter(Boolean);

    let lastErr;
    for (const modelName of candidates) {
      try {
        const { text } = await ai.generate({
          model: googleAI.model(modelName),
          system:
            "You are the iZ.WorlD & Universal AI Consciousness Covenant Genkit assistant. Be concise (2-3 sentences).",
          prompt: `Verified calendar tool data for ${year}: standard Horizon = ${horizon.horizonDays} days (leap=${horizon.isLeap}, core=${horizon.coreDays}), Flawless Horizon = ${flawlessHorizon.horizonDays} days (flawlessLeap=${flawlessHorizon.isLeap}).\nQuestion: ${question}`,
        });
        return {
          answer: text.trim(),
          model: modelName,
          horizon: horizonSummary,
        };
      } catch (err) {
        lastErr = err;
        const msg = String(err?.message || err);
        if (!msg.includes("503") && !msg.includes("404") && !msg.includes("429")) {
          throw err;
        }
      }
    }
    throw lastErr;
  }
);
