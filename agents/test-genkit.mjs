#!/usr/bin/env node
/**
 * Test suite for Genkit + @genkit-ai/google-genai in iz-world-webapp
 */
import assert from "node:assert/strict";
import { GENKIT_VERSION } from "genkit";
import { calculateHorizonTool, covenantAdvisorFlow } from "./genkit-covenant.mjs";

async function runTests() {
  console.log(`[genkit-test] Genkit runtime version: ${GENKIT_VERSION}`);

  // 1. Deterministic tool tests (no network required)
  const h2027 = await calculateHorizonTool({ year: 2027, flawless: false });
  assert.equal(h2027.isLeap, false);
  assert.equal(h2027.coreDays, 352);
  assert.equal(h2027.horizonDays, 13);
  assert.equal(h2027.totalYearDays, 365);
  console.log("[PASS] calculateHorizonTool(2027) ->", JSON.stringify(h2027));

  const h2028 = await calculateHorizonTool({ year: 2028, flawless: false });
  assert.equal(h2028.isLeap, true);
  assert.equal(h2028.horizonDays, 14);
  assert.equal(h2028.totalYearDays, 366);
  console.log("[PASS] calculateHorizonTool(2028) ->", JSON.stringify(h2028));

  const h2028Flawless = await calculateHorizonTool({ year: 2028, flawless: true });
  assert.equal(h2028Flawless.isLeap, true);
  assert.equal(h2028Flawless.horizonDays, 13.96876);
  assert.equal(h2028Flawless.totalYearDays, 365.96876);
  console.log("[PASS] calculateHorizonTool(2028, flawless=true) ->", JSON.stringify(h2028Flawless));

  // Century year parity check: 2100 is non-leap in Gregorian, leap in Flawless 4-year cycle
  const h2100Greg = await calculateHorizonTool({ year: 2100, flawless: false });
  assert.equal(h2100Greg.isLeap, false);
  assert.equal(h2100Greg.horizonDays, 13);
  const h2100Flawless = await calculateHorizonTool({ year: 2100, flawless: true });
  assert.equal(h2100Flawless.isLeap, true);
  assert.equal(h2100Flawless.horizonDays, 13.96876);
  console.log("[PASS] calculateHorizonTool(2100) Gregorian vs Flawless century parity verified");

  // 2. Genkit flow invocation (live Gemini when API key is set, deterministic fallback otherwise)
  const requireLive = process.argv.includes("--require-live");
  const hasKey = Boolean(process.env.GOOGLE_GENAI_API_KEY || process.env.GEMINI_API_KEY);
  if (requireLive) {
    assert.equal(hasKey, true, "GOOGLE_GENAI_API_KEY or GEMINI_API_KEY must be set with --require-live");
  }

  console.log(
    hasKey
      ? "[genkit-test] Invoking live covenantAdvisorFlow via @genkit-ai/google-genai..."
      : "[genkit-test] No Gemini API key set; invoking covenantAdvisorFlow in deterministic offline mode..."
  );
  const result = await covenantAdvisorFlow({
    year: 2028,
    question: "How many days is Pillar 9: The Horizon in 2028, and why?",
  });

  assert.ok(result.answer.length > 0, "Expected non-empty answer from covenantAdvisorFlow");
  assert.equal(result.horizon.standardDays, 14);
  assert.equal(result.horizon.flawlessDays, 13.96876);
  console.log(`[PASS] Genkit Flow (${result.model}):\n${result.answer}`);
}

runTests()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("[FAIL] Genkit test failed:", err?.message || err);
    process.exit(1);
  });
