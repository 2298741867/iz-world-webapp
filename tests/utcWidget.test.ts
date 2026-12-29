import { describe, expect, it } from "vitest";
import { formatUtcWholeBalance, safeNumber } from "../src/components/UTCWidget";

describe("UTCWidget helpers", () => {
  it("normalizes finite numbers and rejects NaN/Infinity", () => {
    expect(safeNumber(42)).toBe(42);
    expect(safeNumber(100n)).toBe(100);
    expect(safeNumber(Number.NaN, 7)).toBe(7);
    expect(safeNumber(Number.POSITIVE_INFINITY, 0)).toBe(0);
  });

  it("converts 18-decimal hex wei balances to whole UTC tokens", () => {
    // 50 * 10^18 = 0x2b5e3af16b1880000
    expect(formatUtcWholeBalance("0x2b5e3af16b1880000")).toBe(50);
    expect(formatUtcWholeBalance("0x0")).toBe(0);
    expect(() => formatUtcWholeBalance("0x")).toThrow("Empty RPC result");
    expect(() => formatUtcWholeBalance("")).toThrow("Empty RPC result");
  });
});
