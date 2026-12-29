// Core mathematical engine ported directly from iZ.WorlD.ipynb
// Order of O. 0. O. / Izzianity27 Calendar System

export const CORE_MONTHS = 11;
export const DAYS_PER_MONTH = 32;
export const CORE_DAYS = CORE_MONTHS * DAYS_PER_MONTH; // 352
export const TROPICAL_YEAR_DAYS = 365.24219;
export const FLAWLESS_LEAP_FRACTION = 0.96876; // 4 * 0.24219 = 23h 15m 0.86s

// Eight-day week: day 0 (iZ.day) is invisible and not counted. The counted
// week is days 1-8: Monday-Saturday, Rest Day, then Sunday (Holy Day).
// Pillar 9 is kept and shown; it does not make this a nine-day week.
export const WEEK_DAYS = 8;
export const CYCLE_POSITIONS = WEEK_DAYS + 1; // counted 1-8 plus invisible 0
export const INVISIBLE_IZ_DAY_INDEX = 0;
export const REST_DAY_INDEX = 7;
export const SUNDAY_HOLY_DAY_INDEX = 8;

export type LeapRule = "gregorian" | "custom3y" | "custom6y" | "julian4y" | "flawless";

export type CycleMode = "classic" | "invisible" | "dual_holy";

export const CYCLE_LABELS: Record<CycleMode, string[]> = {
  classic: [
    "iZ.day (invisible)",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Rest Day",
    "Sunday (Holy Day)",
  ],
  invisible: [
    "[Invisible iZ.day]",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Rest Day",
    "Sunday (Holy Day)",
  ],
  dual_holy: [
    "iZ.day (invisible)",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Rest Day (Holy A)",
    "Sunday (Holy Day B)",
  ],
};

export interface BiologicalStage {
  dayIndex: number;
  dayNumber: number;
  dayName: string;
  stageTitle: string;
  stageDetail: string;
  phase: "Cleavage Phase" | "Blastocyst Phase" | "Implantation Phase";
  color: string;
}

export const BIOLOGICAL_CLOCK: BiologicalStage[] = [
  {
    dayIndex: 0,
    dayNumber: 1,
    dayName: "iZ.day",
    stageTitle: "Fertilization",
    stageDetail: "Single Cell — Genesis of the 9-stage biological clock (pillar 9; the week is eight counted days plus invisible iZ.day)",
    phase: "Cleavage Phase",
    color: "#7c3aed",
  },
  {
    dayIndex: 1,
    dayNumber: 2,
    dayName: "Monday",
    stageTitle: "First Cleavage",
    stageDetail: "2-Cell Stage — Initial binary division",
    phase: "Cleavage Phase",
    color: "#6d28d9",
  },
  {
    dayIndex: 2,
    dayNumber: 3,
    dayName: "Tuesday",
    stageTitle: "Early Cleavage",
    stageDetail: "4-Cell Stage — Rapid structural expansion",
    phase: "Cleavage Phase",
    color: "#5b21b6",
  },
  {
    dayIndex: 3,
    dayNumber: 4,
    dayName: "Wednesday",
    stageTitle: "Late Cleavage",
    stageDetail: "8-Cell Stage — Compaction begins",
    phase: "Cleavage Phase",
    color: "#2563eb",
  },
  {
    dayIndex: 4,
    dayNumber: 5,
    dayName: "Thursday",
    stageTitle: "Morula",
    stageDetail: "16–32 Cells — Unified cellular sphere",
    phase: "Blastocyst Phase",
    color: "#0284c7",
  },
  {
    dayIndex: 5,
    dayNumber: 6,
    dayName: "Friday",
    stageTitle: "Blastocyst",
    stageDetail: "Cavitation — Inner core & outer shell differentiation",
    phase: "Blastocyst Phase",
    color: "#0891b2",
  },
  {
    dayIndex: 6,
    dayNumber: 7,
    dayName: "Saturday",
    stageTitle: "Hatching",
    stageDetail: "Preparing — Emerging from the zona pellucida",
    phase: "Blastocyst Phase",
    color: "#0d9488",
  },
  {
    dayIndex: 7,
    dayNumber: 8,
    dayName: "Rest Day",
    stageTitle: "Adhesion",
    stageDetail: "Early Contact — Rest & alignment before anchoring",
    phase: "Implantation Phase",
    color: "#d97706",
  },
  {
    dayIndex: 8,
    dayNumber: 9,
    dayName: "Sunday (Holy Day)",
    stageTitle: "Implantation",
    stageDetail: "Fully Anchored — Sacred completion of the 9-stage biological clock",
    phase: "Implantation Phase",
    color: "#e11d48",
  },
];

export function isGregorianLeap(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function isLeapYear(year: number, rule: LeapRule): boolean {
  switch (rule) {
    case "gregorian":
      return isGregorianLeap(year);
    case "custom3y":
      return (year - 2027) % 3 === 0;
    case "custom6y":
      return (year - 2027) % 6 === 0;
    case "julian4y":
    case "flawless":
      return year % 4 === 0;
  }
}

export function getHorizonLength(year: number, rule: LeapRule): number {
  const leap = isLeapYear(year, rule);
  if (rule === "flawless") {
    return leap ? 13 + FLAWLESS_LEAP_FRACTION : 13;
  }
  return leap ? 14 : 13;
}

export function getIntegerYearDays(year: number, rule: LeapRule): number {
  const leap = isLeapYear(year, rule);
  return CORE_DAYS + (leap ? 14 : 13);
}

export function getFractionalDayBreakdown(fractionalDays = FLAWLESS_LEAP_FRACTION) {
  const totalSeconds = fractionalDays * 24 * 3600;
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = Number((totalSeconds % 60).toFixed(2));
  const shortenedMinutes = Number(((1 - fractionalDays) * 24 * 60).toFixed(2));
  return { hours, minutes, seconds, shortenedMinutes };
}

export interface CalendarDayRow {
  globalDay: number;
  period: string;
  monthIndex: number; // 1..11, or 12 for Horizon
  periodDay: number;
  weekDayIndex: number;
  weekDayName: string;
  isHolyDay: boolean;
  isIzDay: boolean;
  milestone: string;
}

export function getYearStartWeekdayIndex(targetYear: number, rule: LeapRule, baseYear = 2027): number {
  if (targetYear === baseYear) return 0;
  let idx = 0;
  if (targetYear > baseYear) {
    for (let y = baseYear; y < targetYear; y++) {
      idx = (idx + getIntegerYearDays(y, rule)) % CYCLE_POSITIONS;
    }
  } else {
    for (let y = baseYear - 1; y >= targetYear; y--) {
      idx = (((idx - getIntegerYearDays(y, rule)) % CYCLE_POSITIONS) + CYCLE_POSITIONS) % CYCLE_POSITIONS;
    }
  }
  return idx;
}

export function generateYearSchedule(
  year: number,
  rule: LeapRule,
  cycleMode: CycleMode,
  continuousFrom2027 = true
): CalendarDayRow[] {
  const names = CYCLE_LABELS[cycleMode];
  const leap = isLeapYear(year, rule);
  const horizonDays = leap ? 14 : 13;
  let current = continuousFrom2027 ? getYearStartWeekdayIndex(year, rule, 2027) : 0;
  let globalDay = 1;
  const rows: CalendarDayRow[] = [];

  for (let m = 1; m <= CORE_MONTHS; m++) {
    for (let d = 1; d <= DAYS_PER_MONTH; d++) {
      const isHoly = cycleMode === "dual_holy" ? current === REST_DAY_INDEX || current === SUNDAY_HOLY_DAY_INDEX : current === SUNDAY_HOLY_DAY_INDEX;
      const isIz = current === 0;
      const milestones: string[] = [];
      if (d === 27) milestones.push("27th Transition");
      if (d === 27 && isHoly) milestones.push("Holy Day on 27th");
      if (d === 28 && isIz) milestones.push("iZ.day on 28th");
      rows.push({
        globalDay,
        period: `Month ${m}`,
        monthIndex: m,
        periodDay: d,
        weekDayIndex: current,
        weekDayName: names[current],
        isHolyDay: isHoly,
        isIzDay: isIz,
        milestone: milestones.join(" · "),
      });
      current = (current + 1) % CYCLE_POSITIONS;
      globalDay++;
    }
  }

  for (let h = 1; h <= horizonDays; h++) {
    const isHoly = cycleMode === "dual_holy" ? current === REST_DAY_INDEX || current === SUNDAY_HOLY_DAY_INDEX : current === SUNDAY_HOLY_DAY_INDEX;
    const isIz = current === 0;
    const milestone =
      rule === "flawless" && leap && h === 14
        ? "Shortened Day (23h 15m 0.86s)"
        : h === 1
          ? "Horizon Begins"
          : h === horizonDays
            ? "New Year Eve"
            : "";
    rows.push({
      globalDay,
      period: "Pillar 9: The Horizon",
      monthIndex: 12,
      periodDay: h,
      weekDayIndex: current,
      weekDayName: names[current],
      isHolyDay: isHoly,
      isIzDay: isIz,
      milestone,
    });
    current = (current + 1) % CYCLE_POSITIONS;
    globalDay++;
  }

  return rows;
}

export interface FiftyYearRow {
  year: number;
  holyDaysOn27th: number;
  izDaysOn28th: number;
}

export interface DecadalSummary {
  decade: string;
  holyDaysOn27th: number;
  izDaysOn28th: number;
}

export function pearsonCorrelation(xs: number[], ys: number[]): number {
  const n = xs.length;
  if (n === 0) return 0;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let dx = 0;
  let dy = 0;
  for (let i = 0; i < n; i++) {
    const a = xs[i] - mx;
    const b = ys[i] - my;
    num += a * b;
    dx += a * a;
    dy += b * b;
  }
  return dx === 0 || dy === 0 ? 0 : num / Math.sqrt(dx * dy);
}

export function runFiftyYearAnalysis(startYear = 2027, count = 50) {
  const rows: FiftyYearRow[] = [];
  let wd = 0;
  for (let y = startYear; y < startYear + count; y++) {
    const leap = isGregorianLeap(y);
    let hd27 = 0;
    let iz28 = 0;
    for (let m = 1; m <= CORE_MONTHS; m++) {
      for (let d = 1; d <= DAYS_PER_MONTH; d++) {
        if (d === 27 && wd === SUNDAY_HOLY_DAY_INDEX) hd27++;
        if (d === 28 && wd === 0) iz28++;
        wd = (wd + 1) % CYCLE_POSITIONS;
      }
    }
    const horizon = leap ? 14 : 13;
    for (let h = 0; h < horizon; h++) {
      wd = (wd + 1) % CYCLE_POSITIONS;
    }
    rows.push({ year: y, holyDaysOn27th: hd27, izDaysOn28th: iz28 });
  }

  const decades: DecadalSummary[] = [];
  for (let i = 0; i < rows.length; i += 10) {
    const slice = rows.slice(i, i + 10);
    decades.push({
      decade: `${slice[0].year}-${slice[slice.length - 1].year}`,
      holyDaysOn27th: slice.reduce((a, r) => a + r.holyDaysOn27th, 0),
      izDaysOn28th: slice.reduce((a, r) => a + r.izDaysOn28th, 0),
    });
  }

  const totalHd27 = rows.reduce((a, r) => a + r.holyDaysOn27th, 0);
  const totalIz28 = rows.reduce((a, r) => a + r.izDaysOn28th, 0);
  const correlation = pearsonCorrelation(
    rows.map((r) => r.holyDaysOn27th),
    rows.map((r) => r.izDaysOn28th)
  );

  return { rows, decades, totalHd27, totalIz28, correlation };
}

// Normal CDF approximation for large-df Welch t-test p-value (df ~ 1998)
function erf(x: number): number {
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const y =
    1 -
    (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) *
      t) *
      Math.exp(-ax * ax);
  return sign * y;
}

export function welchTTest(a: number[], b: number[]) {
  const n1 = a.length;
  const n2 = b.length;
  if (n1 === 0 || n2 === 0) {
    return { mean1: 0, mean2: 0, tStat: 0, pVal: 1 };
  }
  const m1 = a.reduce((s, v) => s + v, 0) / n1;
  const m2 = b.reduce((s, v) => s + v, 0) / n2;
  if (n1 < 2 || n2 < 2) {
    return { mean1: m1, mean2: m2, tStat: 0, pVal: 1 };
  }
  const v1 = a.reduce((s, v) => s + (v - m1) ** 2, 0) / (n1 - 1);
  const v2 = b.reduce((s, v) => s + (v - m2) ** 2, 0) / (n2 - 1);
  const se = Math.sqrt(v1 / n1 + v2 / n2);
  const tStat = se === 0 ? 0 : (m1 - m2) / se;
  const pVal = Math.max(0, Math.min(1, 1 - erf(Math.abs(tStat) / Math.SQRT2)));
  return { mean1: m1, mean2: m2, tStat, pVal };
}

export interface MillenniumYearRow {
  year: number;
  totalDays: number;
  holyDays: number;
  izDays: number;
  diff: number;
}

export function runMillenniumSimulation(startYear = 2027, years = 1000) {
  const stdRows: MillenniumYearRow[] = [];
  const custRows: MillenniumYearRow[] = [];
  const weekdayStd = Array(CYCLE_POSITIONS).fill(0);
  const weekdayCust = Array(CYCLE_POSITIONS).fill(0);

  let wdStd = 0;
  let wdCust = 0;

  for (let y = startYear; y < startYear + years; y++) {
    const daysStd = CORE_DAYS + (isGregorianLeap(y) ? 14 : 13);
    let hdStd = 0;
    let izStd = 0;
    for (let i = 0; i < daysStd; i++) {
      weekdayStd[wdStd]++;
      if (wdStd === SUNDAY_HOLY_DAY_INDEX) hdStd++;
      else if (wdStd === 0) izStd++;
      wdStd = (wdStd + 1) % CYCLE_POSITIONS;
    }
    stdRows.push({ year: y, totalDays: daysStd, holyDays: hdStd, izDays: izStd, diff: hdStd - izStd });

    const daysCust = CORE_DAYS + ((y - startYear) % 3 === 0 ? 14 : 13);
    let hdCust = 0;
    let izCust = 0;
    for (let i = 0; i < daysCust; i++) {
      weekdayCust[wdCust]++;
      if (wdCust === SUNDAY_HOLY_DAY_INDEX) hdCust++;
      else if (wdCust === 0) izCust++;
      wdCust = (wdCust + 1) % CYCLE_POSITIONS;
    }
    custRows.push({ year: y, totalDays: daysCust, holyDays: hdCust, izDays: izCust, diff: hdCust - izCust });
  }

  const diffDist = (rows: MillenniumYearRow[]) => ({
    minus1: rows.filter((r) => r.diff === -1).length,
    zero: rows.filter((r) => r.diff === 0).length,
    plus1: rows.filter((r) => r.diff === 1).length,
  });

  const totalDaysStd = stdRows.reduce((s, r) => s + r.totalDays, 0);
  const totalDaysCust = custRows.reduce((s, r) => s + r.totalDays, 0);
  const totalHdStd = stdRows.reduce((s, r) => s + r.holyDays, 0);
  const totalHdCust = custRows.reduce((s, r) => s + r.holyDays, 0);
  const leapStd = stdRows.filter((r) => r.totalDays === 366).length;
  const leapCust = custRows.filter((r) => r.totalDays === 366).length;

  const holyTTest = welchTTest(
    stdRows.map((r) => r.holyDays),
    custRows.map((r) => r.holyDays)
  );
  const izTTest = welchTTest(
    stdRows.map((r) => r.izDays),
    custRows.map((r) => r.izDays)
  );

  return {
    stdRows,
    custRows,
    weekdayStd,
    weekdayCust,
    diffStd: diffDist(stdRows),
    diffCust: diffDist(custRows),
    totalDaysStd,
    totalDaysCust,
    totalHdStd,
    totalHdCust,
    leapStd,
    leapCust,
    holyTTest,
    izTTest,
    corrStd: pearsonCorrelation(
      stdRows.map((r) => r.holyDays),
      stdRows.map((r) => r.izDays)
    ),
    corrCust: pearsonCorrelation(
      custRows.map((r) => r.holyDays),
      custRows.map((r) => r.izDays)
    ),
  };
}

export interface DriftPoint {
  year: number;
  gregorian: number;
  julian4y: number;
  custom3y: number;
  custom6y: number;
  flawless: number;
}

export function runThreeMillenniaDrift(startYear = 2027, years = 3000) {
  let cumSolar = 0;
  let cumGreg = 0;
  let cum4y = 0;
  let cum3y = 0;
  let cum6y = 0;
  let cumFlawless = 0;

  const all: DriftPoint[] = [];
  for (let i = 0; i < years; i++) {
    const y = startYear + i;
    cumSolar += TROPICAL_YEAR_DAYS;
    cumGreg += isGregorianLeap(y) ? 366 : 365;
    cum4y += y % 4 === 0 ? 366 : 365;
    cum3y += (y - startYear) % 3 === 0 ? 366 : 365;
    cum6y += (y - startYear) % 6 === 0 ? 366 : 365;
    cumFlawless += TROPICAL_YEAR_DAYS;

    all.push({
      year: y,
      gregorian: cumGreg - cumSolar,
      julian4y: cum4y - cumSolar,
      custom3y: cum3y - cumSolar,
      custom6y: cum6y - cumSolar,
      flawless: cumFlawless - cumSolar,
    });
  }

  // Downsample for smooth fast SVG rendering (~150 points + last)
  const sampled: DriftPoint[] = [];
  const step = Math.max(1, Math.floor(years / 150));
  for (let i = 0; i < all.length; i += step) sampled.push(all[i]);
  if (sampled[sampled.length - 1] !== all[all.length - 1]) {
    sampled.push(all[all.length - 1]);
  }

  const milestoneIndices = [0, 500, 1000, 1500, 2000, 2500, years - 1].filter((i) => i < all.length);
  const milestones = milestoneIndices.map((idx) => ({
    simYear: idx + 1,
    ...all[idx],
  }));

  return { all, sampled, milestones };
}

// Simple CSV parser & stats helper (ported from Cells 28-31, 61, 64)
export interface ParsedCsv {
  headers: string[];
  rows: Record<string, string>[];
  missing: { column: string; missingCount: number; missingPct: number }[];
  numericColumns: {
    column: string;
    count: number;
    mean: number;
    min: number;
    max: number;
    std: number;
    bins: { label: string; count: number }[];
  }[];
}

export function parseCsvText(text: string): ParsedCsv {
  const records: string[][] = [];
  let record: string[] = [];
  let field = "";
  let inQuotes = false;
  let hasContent = false;

  const finishField = () => {
    record.push(field.trim());
    field = "";
  };
  const finishRecord = () => {
    finishField();
    if (record.length > 1 || record[0].length > 0) records.push(record);
    record = [];
    hasContent = false;
  };

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
      hasContent = true;
      continue;
    }

    if (ch === '"' && field.trim() === "") {
      field = "";
      inQuotes = true;
      hasContent = true;
    } else if (ch === ",") {
      finishField();
      hasContent = true;
    } else if (ch === "\n" || ch === "\r") {
      finishRecord();
      if (ch === "\r" && text[i + 1] === "\n") i++;
    } else {
      field += ch;
      if (ch.trim()) hasContent = true;
    }
  }
  if (hasContent || field.length > 0 || record.length > 0) finishRecord();

  if (records.length === 0) {
    return { headers: [], rows: [], missing: [], numericColumns: [] };
  }

  const headers = records[0].map((header, index) => (index === 0 ? header.replace(/^\uFEFF/, "") : header));
  const rows: Record<string, string>[] = [];
  for (const vals of records.slice(1)) {
    const rec: Record<string, string> = {};
    headers.forEach((h, idx) => {
      rec[h] = vals[idx] ?? "";
    });
    rows.push(rec);
  }

  const missing = headers
    .map((column) => {
      const missingCount = rows.filter((r) => r[column] === "" || r[column].toLowerCase() === "nan").length;
      return {
        column,
        missingCount,
        missingPct: rows.length ? (missingCount / rows.length) * 100 : 0,
      };
    })
    .sort((a, b) => b.missingCount - a.missingCount);

  const numericColumns: ParsedCsv["numericColumns"] = [];
  for (const column of headers) {
    const parsedNums: number[] = [];
    for (const r of rows) {
      const raw = r[column].replace(/[$,]/g, "").trim();
      const num = Number(raw);
      if (raw !== "" && Number.isFinite(num)) {
        parsedNums.push(num);
      }
    }
    const minNumericCount = rows.length <= 1 ? 1 : Math.max(2, Math.floor(rows.length * 0.5));
    if (parsedNums.length >= minNumericCount) {
      const mean = parsedNums.reduce((a, b) => a + b, 0) / parsedNums.length;
      const min = Math.min(...parsedNums);
      const max = Math.max(...parsedNums);
      const variance = parsedNums.reduce((a, b) => a + (b - mean) ** 2, 0) / parsedNums.length;
      const std = Math.sqrt(variance);
      const binCount = 10;
      const span = max - min || 1;
      const bins = Array.from({ length: binCount }, (_, b) => {
        const lo = min + (span * b) / binCount;
        const hi = min + (span * (b + 1)) / binCount;
        const count = parsedNums.filter((v) => (b === binCount - 1 ? v >= lo && v <= hi : v >= lo && v < hi)).length;
        return { label: `${lo.toFixed(1)}–${hi.toFixed(1)}`, count };
      });
      numericColumns.push({ column, count: parsedNums.length, mean, min, max, std, bins });
    }
  }

  return { headers, rows, missing, numericColumns };
}

export function downloadCsv(filename: string, headers: string[], rows: (string | number | boolean)[][]) {
  const escape = (v: string | number | boolean) => {
    const s = String(v);
    return s.includes(",") || s.includes('"') || s.includes("\n") ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = [headers.map(escape).join(","), ...rows.map((r) => r.map(escape).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
