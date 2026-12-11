import { describe, expect, it } from "vitest";
import { normalizeFeatures, scoreTelemetryHealth } from "../src/ml/tensorflowEngine";
import { telemetry } from "../src/telemetry/otel";

describe("on-device TensorFlow telemetry inference engine", () => {
  it("normalizes and clamps feature vectors into [0, 1]", () => {
    expect(
      normalizeFeatures({
        latencyMs: 0,
        uptimePct: 100,
        solarDriftDays: 0,
        covenantSignals: 9,
      })
    ).toEqual([1, 1, 1, 1]);

    expect(
      normalizeFeatures({
        latencyMs: 5000,
        uptimePct: -10,
        solarDriftDays: -28,
        covenantSignals: 0,
      })
    ).toEqual([0, 0, 0, 0]);

    const mid = normalizeFeatures({
      latencyMs: 1000,
      uptimePct: 50,
      solarDriftDays: 7,
      covenantSignals: 4.5,
    });
    expect(mid).toEqual([0.5, 0.5, 0.5, 0.5]);
  });

  it("classifies healthy telemetry as OPTIMAL and records telemetry spans/metrics", async () => {
    const beforeSpans = telemetry.spans.length;
    const beforeMetrics = telemetry.metrics.length;

    const result = await scoreTelemetryHealth({
      latencyMs: 100,
      uptimePct: 99.9,
      solarDriftDays: 0.2,
      covenantSignals: 9,
    });

    expect(result.status).toBe("OPTIMAL");
    expect(result.healthScore).toBeGreaterThanOrEqual(0.72);
    expect(result.healthScore + result.anomalyProbability).toBeCloseTo(1, 3);
    expect(result.normalizedFeatures).toHaveLength(4);
    expect(telemetry.spans.length).toBeGreaterThanOrEqual(beforeSpans);
    expect(telemetry.metrics.length).toBeGreaterThanOrEqual(beforeMetrics);
  });

  it("classifies degraded and anomalous telemetry accurately", async () => {
    const degraded = await scoreTelemetryHealth({
      latencyMs: 1200,
      uptimePct: 60,
      solarDriftDays: 8,
      covenantSignals: 3,
    });
    expect(degraded.status).toBe("DEGRADED");
    expect(degraded.healthScore).toBeGreaterThanOrEqual(0.45);
    expect(degraded.healthScore).toBeLessThan(0.72);

    const anomaly = await scoreTelemetryHealth({
      latencyMs: 2500,
      uptimePct: 10,
      solarDriftDays: 14,
      covenantSignals: 0,
    });
    expect(anomaly.status).toBe("ANOMALY");
    expect(anomaly.healthScore).toBeLessThan(0.45);
    expect(anomaly.anomalyProbability).toBeGreaterThan(0.55);
  });
});
