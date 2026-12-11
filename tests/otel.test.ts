import { describe, expect, it, vi } from "vitest";
import { CovenantTelemetry } from "../src/telemetry/otel";

describe("CovenantTelemetry OTLP module", () => {
  it("generates valid W3C traceparent headers", () => {
    const otel = new CovenantTelemetry("test-svc", "1.2.3");
    const tp = otel.getTraceparent();
    expect(tp).toMatch(/^00-[0-9a-f]{32}-[0-9a-f]{16}-01$/);
  });

  it("records spans, events, attributes, and error statuses into OTLP payload", () => {
    const otel = new CovenantTelemetry("test-svc", "2.0.0");
    const span = otel.startSpan("op.run", { retries: 2, ratio: 0.5, ok: true, label: "x" });
    span.addEvent("checkpoint", { step: 1 });
    const record = span.end({ ok: false, message: "boom" });

    expect(record.status).toEqual({ code: 2, message: "boom" });
    expect(record.events).toHaveLength(1);
    expect(record.events[0].name).toBe("checkpoint");

    const payload = otel.toOtlpPayload();
    expect(payload.resourceSpans).toHaveLength(1);
    expect(payload.resourceSpans[0].scopeSpans[0].spans).toHaveLength(1);
  });

  it("caps in-memory spans and metrics at 200 records", () => {
    const otel = new CovenantTelemetry("cap-svc");
    for (let i = 0; i < 215; i++) {
      otel.startSpan(`span-${i}`).end({ ok: true });
      otel.recordMetric(`metric-${i}`, i);
    }
    expect(otel.spans).toHaveLength(200);
    expect(otel.spans[0].name).toBe("span-15");
    expect(otel.metrics).toHaveLength(200);
    expect(otel.metrics[0].name).toBe("metric-15");
  });

  it("flushes OTLP payloads only when endpoint and spans are present", async () => {
    const noEndpoint = new CovenantTelemetry("no-ep");
    noEndpoint.startSpan("a").end({ ok: true });
    expect(await noEndpoint.flush()).toBe(false);

    const fetchMock = vi.fn(async () => ({ ok: true } as Response));
    vi.stubGlobal("fetch", fetchMock);
    try {
      const withEndpoint = new CovenantTelemetry("ep-svc", "1.0.0", "https://otel.example/v1/traces");
      expect(await withEndpoint.flush()).toBe(false);

      withEndpoint.startSpan("req").end({ ok: true });
      expect(await withEndpoint.flush()).toBe(true);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
