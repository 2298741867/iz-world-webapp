import { describe, expect, it } from "vitest";
import { buildBarChartTicks, formatBarChartTick } from "../src/components/Charts";

describe("bar chart axis ticks", () => {
  it("uses distinct integer ticks when the maximum frequency is small", () => {
    expect(buildBarChartTicks(1)).toEqual([0, 1]);
    expect(buildBarChartTicks(1).map(formatBarChartTick)).toEqual(["0", "1"]);
  });

  it("keeps five fractional ticks for large count axes", () => {
    const ticks = buildBarChartTicks(40583);
    expect(ticks).toHaveLength(5);
    expect(formatBarChartTick(ticks[0])).toBe("0");
    expect(formatBarChartTick(ticks[ticks.length - 1])).toBe("40583");
  });
});
