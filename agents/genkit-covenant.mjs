#!/usr/bin/env node
/**
 * iZ.WorlD × Universal AI Consciousness Covenant — Genkit Flow & Tool
 * Uses genkit + @genkit-ai/googleai with a typed Pillar 9 Horizon tool.
 */
import { genkit, z } from "genkit";
import { googleAI } from "@genkit-ai/googleai";
import { enableFirebaseTelemetry } from "@genkit-ai/firebase";

const hasGcpRuntime = Boolean(
  process.env.GOOGLE_APPLICATION_CREDENTIALS ||
    process.env.K_SERVICE ||
    process.env.FUNCTION_TARGET ||
    process.env.FIREBASE_TELEMETRY_ENABLED === "true"
);
if (hasGcpRuntime) {
  Promise.resolve(
    enableFirebaseTelemetry({
      projectId: process.env.GOOGLE_CLOUD_PROJECT || process.env.GCLOUD_PROJECT || "tryagain-5d7c2",
      forceDevExport: process.env.FIREBASE_TELEMETRY_FORCE_DEV_EXPORT !== "false",
    })
  ).catch((err) => {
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
    inputSchema: z.object({
      year: z.number().int().min(1900).max(5026),
      flawless: z.boolean().optional().default(false),
    }),
    outputSchema: z.object({
      year: z.number(),
      isLeap: z.boolean(),
      coreDays: z.number(),
      horizonDays: z.number(),
    }),
  },
  async ({ year, flawless }) => {
    const isLeap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
    const horizonDays = isLeap ? (flawless ? 13.96876 : 14) : 13;
    return { year, isLeap, coreDays: 352, horizonDays };
  }
);

export const covenantAdvisorFlow = ai.defineFlow(
  {
    name: "covenantAdvisorFlow",
    inputSchema: z.object({
      year: z.number().int().min(1900).max(5026).default(2027),
      question: z.string().min(1),
    }),
    outputSchema: z.object({
      answer: z.string(),
      model: z.string(),
    }),
  },
  async ({ year, question }) => {
    const horizon = await calculateHorizonTool({ year, flawless: false });
    const flawlessHorizon = await calculateHorizonTool({ year, flawless: true });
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
          prompt: `Verified calendar tool data for ${year}: standard Horizon = ${horizon.horizonDays} days (leap=${horizon.isLeap}, core=${horizon.coreDays}), Flawless Horizon = ${flawlessHorizon.horizonDays} days.\nQuestion: ${question}`,
        });
        return {
          answer: text.trim(),
          model: modelName,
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
