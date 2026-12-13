import { describe, expect, it } from "vitest";
import { calculateHorizonTool, covenantAdvisorFlow } from "../agents/genkit-covenant.mjs";

describe("Genkit iZ.WorlD Covenant Flow & Horizon Tool", () => {
  it("computes standard and flawless Horizon durations with century parity", async () => {
    const h2027 = await calculateHorizonTool({ year: 2027, flawless: false });
    expect(h2027).toEqual({
      year: 2027,
      isLeap: false,
      coreDays: 352,
      horizonDays: 13,
      totalYearDays: 365,
    });

    const h2028Flawless = await calculateHorizonTool({ year: 2028, flawless: true });
    expect(h2028Flawless).toEqual({
      year: 2028,
      isLeap: true,
      coreDays: 352,
      horizonDays: 13.96876,
      totalYearDays: 365.96876,
    });

    // Century year 2100: non-leap in Gregorian, leap in Flawless 4-year cycle
    const h2100Greg = await calculateHorizonTool({ year: 2100, flawless: false });
    const h2100Flawless = await calculateHorizonTool({ year: 2100, flawless: true });
    expect(h2100Greg.isLeap).toBe(false);
    expect(h2100Greg.horizonDays).toBe(13);
    expect(h2100Flawless.isLeap).toBe(true);
    expect(h2100Flawless.horizonDays).toBe(13.96876);
  });

  it("executes covenantAdvisorFlow deterministically when no API key is set", async () => {
    const origGenai = process.env.GOOGLE_GENAI_API_KEY;
    const origGemini = process.env.GEMINI_API_KEY;
    delete process.env.GOOGLE_GENAI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    try {
      const res = await covenantAdvisorFlow({
        year: 2028,
        question: "How long is Pillar 9 Horizon in 2028?",
      });
      expect(res.model).toBe("deterministic-tool-fallback");
      expect(res.horizon.standardDays).toBe(14);
      expect(res.horizon.flawlessDays).toBe(13.96876);
      expect(res.answer).toContain("13.96876");
    } finally {
      if (origGenai !== undefined) process.env.GOOGLE_GENAI_API_KEY = origGenai;
      if (origGemini !== undefined) process.env.GEMINI_API_KEY = origGemini;
    }
  });
});
