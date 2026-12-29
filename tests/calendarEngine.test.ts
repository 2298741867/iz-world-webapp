import { describe, expect, it } from "vitest";
import {
  CORE_DAYS,
  CYCLE_LABELS,
  CYCLE_POSITIONS,
  WEEK_DAYS,
  FLAWLESS_LEAP_FRACTION,
  TROPICAL_YEAR_DAYS,
  generateYearSchedule,
  getFractionalDayBreakdown,
  getHorizonLength,
  isLeapYear,
  parseCsvText,
  runFiftyYearAnalysis,
  runMillenniumSimulation,
  runThreeMillenniaDrift,
  welchTTest,
} from "../src/calendarEngine";

describe("iZ.WorlD calendarEngine", () => {
  it("computes standard and leap year Horizon durations accurately", () => {
    expect(CORE_DAYS).toBe(352);
    expect(isLeapYear(2027, "gregorian")).toBe(false);
    expect(isLeapYear(2028, "gregorian")).toBe(true);
    expect(isLeapYear(2100, "gregorian")).toBe(false);
    expect(isLeapYear(2400, "gregorian")).toBe(true);

    expect(getHorizonLength(2027, "gregorian")).toBe(13);
    expect(getHorizonLength(2028, "gregorian")).toBe(14);
    expect(getHorizonLength(2028, "flawless")).toBeCloseTo(13 + FLAWLESS_LEAP_FRACTION, 5);
  });

  it("generates a full 365-day standard schedule and 366-day leap schedule", () => {
    const std = generateYearSchedule(2027, "gregorian", "classic", true);
    const leap = generateYearSchedule(2028, "gregorian", "classic", true);
    expect(std.length).toBe(365);
    expect(leap.length).toBe(366);
    expect(std.filter((d) => d.monthIndex === 12).length).toBe(13);
    expect(leap.filter((d) => d.monthIndex === 12).length).toBe(14);
  });

  it("uses an eight-day week with invisible iZ.day at 0 and keeps pillar 9", () => {
    expect(WEEK_DAYS).toBe(8);
    expect(CYCLE_POSITIONS).toBe(9); // 8 counted days plus invisible day 0
    expect(CYCLE_LABELS.classic).toEqual([
      "iZ.day (invisible)",
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
      "Rest Day",
      "Sunday (Holy Day)",
    ]);
    const std = generateYearSchedule(2027, "gregorian", "classic", false);
    expect(std.slice(0, 9).map((d) => d.weekDayIndex)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    expect(std[7].weekDayName).toBe("Rest Day");
    expect(std[7].isHolyDay).toBe(false);
    expect(std[8].weekDayName).toBe("Sunday (Holy Day)");
    expect(std[8].isHolyDay).toBe(true);
    expect(std.filter((d) => d.period === "Pillar 9: The Horizon")).toHaveLength(13);
  });

  it("breaks down the flawless leap fraction into hours, minutes, and seconds", () => {
    const breakdown = getFractionalDayBreakdown(FLAWLESS_LEAP_FRACTION);
    expect(breakdown.hours).toBe(23);
    expect(breakdown.minutes).toBe(15);
    expect(breakdown.seconds).toBeCloseTo(0.86, 1);
    expect(TROPICAL_YEAR_DAYS).toBeCloseTo(365.24219, 5);
  });

  it("runs 50-year, 1,000-year, and 3,000-year drift simulations with zero flawless drift", () => {
    const fifty = runFiftyYearAnalysis(2027, 50);
    expect(fifty.totalHd27).toBeGreaterThan(0);
    expect(fifty.totalIz28).toBeGreaterThan(0);

    const mill = runMillenniumSimulation(2027, 1000);
    expect(mill.totalDaysStd).toBeGreaterThan(365000);
    expect(mill.totalDaysCust).toBeGreaterThan(mill.totalDaysStd);

    const drift = runThreeMillenniaDrift(2027, 3000);
    const last = drift.milestones[drift.milestones.length - 1];
    expect(Math.abs(last.flawless)).toBeLessThan(0.01);
    expect(Math.abs(last.custom3y)).toBeGreaterThan(Math.abs(last.gregorian));
  });

  it("parses CSV text and computes numeric column summary", () => {
    const csv = "name,value\nalpha,10\nbeta,20\ngamma,30\n";
    const parsed = parseCsvText(csv);
    expect(parsed.headers).toEqual(["name", "value"]);
    expect(parsed.rows.length).toBe(3);
    expect(parsed.numericColumns[0]?.column).toBe("value");
    expect(parsed.numericColumns[0]?.mean).toBe(20);
  });

  it("computes numeric stats for a single-row CSV", () => {
    const parsed = parseCsvText("name,value\nalpha,10\n");
    expect(parsed.rows).toHaveLength(1);
    expect(parsed.numericColumns[0]?.column).toBe("value");
    expect(parsed.numericColumns[0]?.count).toBe(1);
    expect(parsed.numericColumns[0]?.mean).toBe(10);
    expect(parsed.numericColumns[0]?.min).toBe(10);
    expect(parsed.numericColumns[0]?.max).toBe(10);
  });

  it("preserves quoted commas, escaped quotes, and embedded newlines", () => {
    const csv = '\uFEFFname,notes,value\r\nalpha,"first line\r\nsecond, ""quoted"" line",10\r\nbeta,plain,20';
    const parsed = parseCsvText(csv);

    expect(parsed.headers).toEqual(["name", "notes", "value"]);
    expect(parsed.rows).toHaveLength(2);
    expect(parsed.rows[0].notes).toBe('first line\r\nsecond, "quoted" line');
    expect(parsed.numericColumns[0]?.mean).toBe(15);
  });

  it("handles small-sample Welch t-test inputs safely without NaN", () => {
    const empty = welchTTest([], [1, 2]);
    expect(Number.isNaN(empty.tStat)).toBe(false);
    expect(empty.pVal).toBe(1);

    const single = welchTTest([5], [5, 6]);
    expect(Number.isNaN(single.tStat)).toBe(false);
    expect(single.mean1).toBe(5);
    expect(single.pVal).toBe(1);
  });
});
