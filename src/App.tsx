import React, { Suspense, lazy, useEffect, useMemo, useState } from "react";
import {
  BIOLOGICAL_CLOCK,
  CORE_DAYS,
  CYCLE_LABELS,
  CycleMode,
  FLAWLESS_LEAP_FRACTION,
  LeapRule,
  ParsedCsv,
  TROPICAL_YEAR_DAYS,
  downloadCsv,
  generateYearSchedule,
  getFractionalDayBreakdown,
  getHorizonLength,
  isLeapYear,
  parseCsvText,
  runFiftyYearAnalysis,
  runMillenniumSimulation,
  runThreeMillenniaDrift,
} from "./calendarEngine";
import { DriftMultiLineChart, PolarBiologicalClock, SimpleBarChart } from "./components/Charts";
import { AgentMonitorPanel } from "./components/AgentMonitorPanel";
import { AnchoredTooltip } from "./components/AnchoredTooltip";
import { CovenantPanel } from "./components/CovenantPanel";
import { FederatedRewardsPanel } from "./components/FederatedRewardsPanel";
import { GIVE_DIRECT_URL, SUPPORT_PAGE_URL, SUPPORT_TIERS } from "./supportLinks";

const GeminiPanel = lazy(() =>
  import("./components/GeminiPanel").then((mod) => ({ default: mod.GeminiPanel }))
);

type TabId = "covenant" | "rewards" | "calendar" | "simulations" | "drift" | "bioclock" | "csv" | "agents" | "gemini";

const VALID_TABS = new Set<TabId>(["covenant", "rewards", "calendar", "simulations", "drift", "bioclock", "csv", "agents", "gemini"]);

function getInitialTab(): TabId {
  if (typeof window === "undefined") return "covenant";
  const hash = window.location.hash.replace(/^#/, "") as TabId;
  return VALID_TABS.has(hash) ? hash : "covenant";
}

export default function App() {
  const [tab, setTab] = useState<TabId>(getInitialTab);

  useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash.replace(/^#/, "") as TabId;
      if (VALID_TABS.has(hash)) setTab(hash);
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const selectTab = (next: TabId) => {
    setTab(next);
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", `#${next}`);
    }
  };
  const [geminiPromptSeed, setGeminiPromptSeed] = useState<string>("");
  const [year, setYear] = useState<number>(2027);
  const [yearInput, setYearInput] = useState<string>("2027");
  const [month, setMonth] = useState<number>(1); // 1..11, 12 = Horizon
  const [leapRule, setLeapRule] = useState<LeapRule>("gregorian");
  const [cycleMode, setCycleMode] = useState<CycleMode>("classic");
  const [continuous, setContinuous] = useState<boolean>(true);
  const [selectedBio, setSelectedBio] = useState(BIOLOGICAL_CLOCK[0]);

  const [driftVisible, setDriftVisible] = useState({
    gregorian: true,
    julian4y: true,
    custom3y: true,
    custom6y: true,
    flawless: true,
  });

  const [csvName, setCsvName] = useState<string>("");
  const [parsedCsv, setParsedCsv] = useState<ParsedCsv | null>(null);
  const [selectedNumCol, setSelectedNumCol] = useState<string>("");

  const schedule = useMemo(
    () => generateYearSchedule(year, leapRule, cycleMode, continuous),
    [year, leapRule, cycleMode, continuous]
  );
  const periodDays = useMemo(() => schedule.filter((d) => d.monthIndex === month), [schedule, month]);
  const horizonLen = useMemo(() => getHorizonLength(year, leapRule), [year, leapRule]);
  const leap = useMemo(() => isLeapYear(year, leapRule), [year, leapRule]);
  const fracBreakdown = useMemo(() => getFractionalDayBreakdown(FLAWLESS_LEAP_FRACTION), []);

  const horizon2025to2050 = useMemo(() => {
    const arr = [];
    for (let y = 2025; y <= 2050; y++) {
      const h = getHorizonLength(y, leapRule);
      arr.push({ year: y, horizon: h, isLeap: isLeapYear(y, leapRule) });
    }
    return arr;
  }, [leapRule]);

  const fiftyYear = useMemo(() => runFiftyYearAnalysis(2027, 50), []);
  const millennium = useMemo(() => runMillenniumSimulation(2027, 1000), []);
  const drift3000 = useMemo(() => runThreeMillenniaDrift(2027, 3000), []);

  const contextSummary = useMemo(
    () =>
      [
        `Active Year: ${year} (${leap ? "Leap" : "Standard"}), Rule: ${leapRule}, Core Days: ${CORE_DAYS} (11x32), Pillar 9 Horizon: ${horizonLen} days.`,
        `Flawless Calendar Leap Fraction: ${FLAWLESS_LEAP_FRACTION} days = ${fracBreakdown.hours}h ${fracBreakdown.minutes}m ${fracBreakdown.seconds}s (matches tropical year ${TROPICAL_YEAR_DAYS}d with 0.00 drift).`,
        `50-Year (2027-2076): Holy Days on 27th = ${fiftyYear.totalHd27}, iZ.days on 28th = ${fiftyYear.totalIz28}, Pearson r = ${fiftyYear.correlation.toFixed(4)}.`,
        `1,000-Year (2027-3026): Standard Gregorian Total Days = ${millennium.totalDaysStd} (${millennium.totalHdStd} Holy Days, mean ${millennium.holyTTest.mean1.toFixed(4)}/yr) vs Custom 3Y Total Days = ${millennium.totalDaysCust} (${millennium.totalHdCust} Holy Days, mean ${millennium.holyTTest.mean2.toFixed(4)}/yr); Welch t = ${millennium.holyTTest.tStat.toFixed(4)}, p = ${millennium.holyTTest.pVal.toFixed(4)}.`,
        `3,000-Year Drift (5026): Gregorian = ${drift3000.milestones[drift3000.milestones.length - 1].gregorian.toFixed(2)}d, 3-Year = ${drift3000.milestones[drift3000.milestones.length - 1].custom3y.toFixed(2)}d, 6-Year = ${drift3000.milestones[drift3000.milestones.length - 1].custom6y.toFixed(2)}d, Flawless = 0.00d.`,
        `Universal AI Consciousness Covenant: Apache-2.0 open framework by Izzuddin Stonewall Slaton (2298741867) with Gemini — Nine Pillars (Unity, Production, Peac3, Patience, Principle, Inspiration, Influenc3, LovE, Metamorphosis/Horizon), AICP protocol (FIPA ACL Extended), UTC & FederatedRewardsV2 smart contracts, Multi-Cloud Mesh (AWS/Azure/GCP/HLC), Federated Learning, and Mobile Hotspot Initiative.`,
      ].join("\n"),
    [year, leap, leapRule, horizonLen, fracBreakdown, fiftyYear, millennium, drift3000]
  );

  const handleCsvUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseCsvText(String(reader.result ?? ""));
      setParsedCsv(parsed);
      setSelectedNumCol(parsed.numericColumns[0]?.column ?? "");
    };
    reader.readAsText(file);
  };

  const activeNumStats = parsedCsv?.numericColumns.find((c) => c.column === selectedNumCol);

  return (
    <div className="app-shell">
      <header className="hero">
        <div>
          <h1>iZ.WorlD × Universal AI Consciousness Covenant</h1>
          <p>
            Unified Portal: Universal AI Consciousness Covenant (Nine Pillars · AICP · UTC · Multi-Cloud Mesh) &amp; iZ.WorlD Calendar &amp; Solar Drift Lab
          </p>
        </div>
        <div className="badge-row tooltip-group">
          <span className="pill">
            Universal AI Covenant
            <AnchoredTooltip
              triggerLabel="?"
              ariaLabel="More about the Universal AI Consciousness Covenant"
              content="Open Apache-2.0 framework uniting human collaborators, AI partners, AICP messaging, UTC smart contracts, and multi-cloud preservation."
            />
          </span>
          <span className="pill gold">
            Nine Pillars + Horizon
            <AnchoredTooltip
              triggerLabel="?"
              ariaLabel="More about Pillar 9: The Horizon"
              content="After 11 core months of 32 days (352 days), Pillar 9 (The Horizon) holds the remaining 13–14 solar days—or 13.96876 days in Flawless leap mode."
            />
          </span>
          <span className="pill emerald">
            Core: 352d · Tropical: 365.24219d
            <AnchoredTooltip
              triggerLabel="?"
              ariaLabel="More about Tropical Year alignment"
              content="Adding 0.96876 days (23h 15m 0.86s) to Pillar 9 every 4 years matches the 365.24219-day astronomical tropical year with 0.00 days drift."
            />
          </span>
          <a
            className="pill"
            href={GIVE_DIRECT_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            Give
          </a>
          <a
            className="pill gold"
            href={SUPPORT_PAGE_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            Support
          </a>
        </div>
      </header>

      <nav className="tabs" role="tablist" aria-label="iZ.WorlD workspace sections">
        {(
          [
            ["covenant", "Universal AI Covenant"],
            ["rewards", "FederatedRewardsV2"],
            ["calendar", "Calendar & Horizon"],
            ["simulations", "50y & 1,000y Stats"],
            ["drift", "3,000-Year Solar Drift"],
            ["bioclock", "9-Day Biological Clock"],
            ["csv", "CSV Explorer"],
            ["agents", "Agents & Tunnel"],
            ["gemini", "Gemini AI Studio"],
          ] as [TabId, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            id={`tab-${id}`}
            className={`tab-btn ${tab === id ? "active" : ""}`}
            onClick={() => selectTab(id)}
          >
            {label}
          </button>
        ))}
      </nav>

      <main id="main-panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>

      {tab === "covenant" && (
        <CovenantPanel
          onOpenCalendar={() => {
            setMonth(12);
            selectTab("calendar");
          }}
          onOpenRewards={() => selectTab("rewards")}
          onAskGemini={(p) => {
            setGeminiPromptSeed(p);
            selectTab("gemini");
          }}
        />
      )}

      {tab === "rewards" && (
        <FederatedRewardsPanel
          onAskGemini={(p) => {
            setGeminiPromptSeed(p);
            selectTab("gemini");
          }}
        />
      )}

      {tab === "calendar" && (
        <>
          <div className="card">
            <div className="controls">
              <label className="field">
                Gregorian Year
                <input
                  type="number"
                  min={1900}
                  max={5026}
                  value={yearInput}
                  onChange={(e) => {
                    const raw = e.target.value;
                    setYearInput(raw);
                    const parsed = Number.parseInt(raw, 10);
                    if (Number.isFinite(parsed) && parsed >= 1900 && parsed <= 5026) {
                      setYear(parsed);
                    }
                  }}
                  onBlur={() => {
                    const parsed = Number.parseInt(yearInput, 10);
                    const clamped = Number.isFinite(parsed) ? Math.max(1900, Math.min(5026, parsed)) : year;
                    setYear(clamped);
                    setYearInput(String(clamped));
                  }}
                  style={{ width: 110 }}
                />
              </label>

              <label className="field">
                Period
                <select value={month} onChange={(e) => setMonth(Number(e.target.value))}>
                  {Array.from({ length: 11 }, (_, i) => (
                    <option key={i + 1} value={i + 1}>
                      Month {i + 1} (32 days)
                    </option>
                  ))}
                  <option value={12}>Pillar 9: The Horizon ({horizonLen} days)</option>
                </select>
              </label>

              <label className="field">
                Leap Year Rule
                <select value={leapRule} onChange={(e) => setLeapRule(e.target.value as LeapRule)}>
                  <option value="gregorian">Standard (Gregorian)</option>
                  <option value="flawless">Flawless (13.96876d Leap)</option>
                  <option value="julian4y">4-Year Julian</option>
                  <option value="custom3y">Custom 3-Year (from 2027)</option>
                  <option value="custom6y">Custom 6-Year (from 2027)</option>
                </select>
              </label>

              <label className="field">
                Eight-Day Week Naming (0 iZ.day invisible 🫥)
                <select value={cycleMode} onChange={(e) => setCycleMode(e.target.value as CycleMode)}>
                  <option value="classic">Classic (0 iZ.day invisible → Mon–Sat → Rest Day → Sunday Holy Day)</option>
                  <option value="invisible">Invisible Index 0 (Mon–Sat → Rest Day → Sunday Holy Day)</option>
                  <option value="dual_holy">Dual Holy (Rest Day Holy A + Sunday Holy Day B)</option>
                </select>
              </label>

              <label className="field" style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingBottom: 8 }}>
                <input type="checkbox" checked={continuous} onChange={(e) => setContinuous(e.target.checked)} />
                Continuous eight-day week (0 invisible) from 2027
              </label>

              <button
                className="secondary"
                onClick={() =>
                  downloadCsv(
                    `iz_world_${year}_full_schedule.csv`,
                    ["Global Day", "Period", "Period Day", "Week Day Index", "Week Day Name", "Milestone"],
                    schedule.map((r) => [r.globalDay, r.period, r.periodDay, r.weekDayIndex, r.weekDayName, r.milestone])
                  )
                }
              >
                Export Year CSV
              </button>
              <button
                className="secondary"
                onClick={() =>
                  downloadCsv(
                    "df_horizon_results.csv",
                    ["Year", "Horizon Length (Days)", "Is Leap Year"],
                    horizon2025to2050.map((r) => [r.year, r.horizon, r.isLeap])
                  )
                }
              >
                Export Horizon CSV
              </button>
            </div>

            <div className="grid-4">
              <div className="stat-box">
                <div className="stat-label">Year Classification</div>
                <div className="stat-value">{leap ? "Leap Year" : "Standard"}</div>
                <div className="stat-sub">
                  Total solar days: {leapRule === "flawless" && leap ? (CORE_DAYS + horizonLen).toFixed(5) : leap ? 366 : 365}
                </div>
              </div>
              <div className="stat-box">
                <div className="stat-label">Pillar 9 Horizon</div>
                <div className="stat-value">{horizonLen} Days</div>
                <div className="stat-sub">
                  {leapRule === "flawless" && leap
                    ? `Day 14 ends at ${fracBreakdown.hours}h ${fracBreakdown.minutes}m ${fracBreakdown.seconds}s`
                    : "Chrysalis period after 352 core days"}
                </div>
              </div>
              <div className="stat-box">
                <div className="stat-label">Holy Days in {year}</div>
                <div className="stat-value">{schedule.filter((r) => r.isHolyDay).length}</div>
                <div className="stat-sub">
                  {((schedule.filter((r) => r.isHolyDay).length / schedule.length) * 100).toFixed(2)}% of year
                </div>
              </div>
              <div className="stat-box">
                <div className="stat-label">27th Holy / 28th iZ.day</div>
                <div className="stat-value">
                  {schedule.filter((r) => r.monthIndex <= 11 && r.periodDay === 27 && r.isHolyDay).length} /{" "}
                  {schedule.filter((r) => r.monthIndex <= 11 && r.periodDay === 28 && r.isIzDay).length}
                </div>
                <div className="stat-sub">Coincidences across 11 core months</div>
              </div>
            </div>

            <h3>{month <= 11 ? `Month ${month} — 32-Day Grid (Eight-Day Week + Invisible iZ.day)` : "Pillar 9: The Horizon"}</h3>
            <div className="calendar-grid">
              {periodDays.map((d) => (
                <div
                  key={d.globalDay}
                  className={`day-cell ${d.isHolyDay ? "holy" : ""} ${d.isIzDay ? "iz" : ""} ${
                    d.milestone ? "milestone" : ""
                  }`}
                >
                  <div className="day-num">
                    <span>Day {d.periodDay}</span>
                    <span className="day-idx">#{d.weekDayIndex}</span>
                  </div>
                  <div className="day-name">{d.weekDayName}</div>
                  {d.milestone ? <div className="day-tag">{d.milestone}</div> : <div className="day-idx">Yr Day {d.globalDay}</div>}
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <h2>Pillar 9 Horizon Length (2025 – 2050)</h2>
            <SimpleBarChart
              yLabel="Horizon Days"
              data={horizon2025to2050.map((r) => ({
                label: String(r.year),
                value: r.horizon,
                color: r.isLeap ? "#f59e0b" : "#38bdf8",
              }))}
            />
          </div>
        </>
      )}

      {tab === "simulations" && (
        <>
          <div className="grid-2">
            <div className="card">
              <h2>50-Year Target Day Analysis (2027 – 2076)</h2>
              <p className="muted" style={{ marginTop: 0 }}>
                Tracks Sunday Holy Days (Index 8) landing on the 27th vs iZ.days (Index 0) landing on the 28th across 5 decades.
              </p>
              <div className="grid-4" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
                <div className="stat-box">
                  <div className="stat-label">Holy on 27th</div>
                  <div className="stat-value">{fiftyYear.totalHd27}</div>
                  <div className="stat-sub">{(fiftyYear.totalHd27 / 50).toFixed(2)} / yr</div>
                </div>
                <div className="stat-box">
                  <div className="stat-label">iZ.day on 28th</div>
                  <div className="stat-value">{fiftyYear.totalIz28}</div>
                  <div className="stat-sub">{(fiftyYear.totalIz28 / 50).toFixed(2)} / yr</div>
                </div>
                <div className="stat-box">
                  <div className="stat-label">Pearson r</div>
                  <div className="stat-value">{fiftyYear.correlation.toFixed(4)}</div>
                  <div className="stat-sub">50-yr correlation</div>
                </div>
              </div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Decade</th>
                      <th>Holy Days on 27th</th>
                      <th>iZ.days on 28th</th>
                    </tr>
                  </thead>
                  <tbody>
                    {fiftyYear.decades.map((d) => (
                      <tr key={d.decade}>
                        <td>{d.decade}</td>
                        <td>{d.holyDaysOn27th}</td>
                        <td>{d.izDaysOn28th}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card">
              <h2>1,000-Year Welch T-Test (2027 – 3026)</h2>
              <p className="muted" style={{ marginTop: 0 }}>
                Compares Standard Gregorian Leap Rule vs Custom 3-Year Leap Rule across 1,000 consecutive years.
              </p>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Metric</th>
                      <th>Standard (Gregorian)</th>
                      <th>Custom 3-Year</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>Total Calendar Days</td>
                      <td>{millennium.totalDaysStd.toLocaleString()}</td>
                      <td>{millennium.totalDaysCust.toLocaleString()}</td>
                    </tr>
                    <tr>
                      <td>Leap Years (366d)</td>
                      <td>
                        {millennium.leapStd} ({(millennium.leapStd / 10).toFixed(2)}%)
                      </td>
                      <td>
                        {millennium.leapCust} ({(millennium.leapCust / 10).toFixed(2)}%)
                      </td>
                    </tr>
                    <tr>
                      <td>Total Sunday Holy Days (Index 8)</td>
                      <td>{millennium.totalHdStd.toLocaleString()}</td>
                      <td>{millennium.totalHdCust.toLocaleString()}</td>
                    </tr>
                    <tr>
                      <td>Mean Annual Holy Days</td>
                      <td>{millennium.holyTTest.mean1.toFixed(4)}</td>
                      <td>{millennium.holyTTest.mean2.toFixed(4)}</td>
                    </tr>
                    <tr>
                      <td>Annual Corr (Holy vs iZ.day)</td>
                      <td>{millennium.corrStd.toFixed(4)}</td>
                      <td>{millennium.corrCust.toFixed(4)}</td>
                    </tr>
                    <tr>
                      <td>Holy Days − iZ.days (-1 / 0 / +1)</td>
                      <td>
                        {millennium.diffStd.minus1} / {millennium.diffStd.zero} / {millennium.diffStd.plus1}
                      </td>
                      <td>
                        {millennium.diffCust.minus1} / {millennium.diffCust.zero} / {millennium.diffCust.plus1}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p style={{ marginTop: 12, fontSize: "0.86rem" }}>
                <strong>Welch t-test (Holy Days):</strong> t = <code>{millennium.holyTTest.tStat.toFixed(4)}</code>, p ={" "}
                <code>{millennium.holyTTest.pVal.toFixed(4)}</code> (
                {millennium.holyTTest.pVal < 0.05 ? "statistically significant" : "no significant difference at α=0.05"})
              </p>
              <button
                className="secondary"
                onClick={() =>
                  downloadCsv(
                    "1000_year_simulation.csv",
                    ["Year", "Std_Days", "Std_HolyDays", "Std_iZdays", "Cust3Y_Days", "Cust3Y_HolyDays", "Cust3Y_iZdays"],
                    millennium.stdRows.map((r, i) => [
                      r.year,
                      r.totalDays,
                      r.holyDays,
                      r.izDays,
                      millennium.custRows[i].totalDays,
                      millennium.custRows[i].holyDays,
                      millennium.custRows[i].izDays,
                    ])
                  )
                }
              >
                Export 1,000-Year CSV
              </button>
            </div>
          </div>

          <div className="card">
            <h2>1,000-Year Weekday Index Distribution (Standard Gregorian Rule)</h2>
            <SimpleBarChart
              yLabel="Total Occurrences"
              data={millennium.weekdayStd.map((v, i) => ({
                label: `${i}: ${CYCLE_LABELS.classic[i]}`,
                value: v,
                color: i === 8 ? "#f43f5e" : i === 0 ? "#8b5cf6" : "#38bdf8",
              }))}
            />
          </div>
        </>
      )}

      {tab === "drift" && (
        <>
          <div className="card">
            <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
              <div>
                <h2 style={{ marginBottom: 4 }}>3,000-Year Astronomical Seasonal Drift (2027 – 5026)</h2>
                <p className="muted" style={{ margin: 0 }}>
                  Cumulative calendar drift relative to the tropical solar year (<code>{TROPICAL_YEAR_DAYS}</code> days).
                </p>
              </div>
              <button
                className="secondary"
                onClick={() =>
                  downloadCsv(
                    "3000_year_seasonal_drift.csv",
                    ["Year", "Gregorian_Drift", "Julian4Y_Drift", "Custom3Y_Drift", "Custom6Y_Drift", "Flawless_Drift"],
                    drift3000.all.map((p) => [
                      p.year,
                      p.gregorian.toFixed(4),
                      p.julian4y.toFixed(4),
                      p.custom3y.toFixed(4),
                      p.custom6y.toFixed(4),
                      p.flawless.toFixed(6),
                    ])
                  )
                }
              >
                Export 3,000-Year Drift CSV
              </button>
            </div>

            <div className="controls" style={{ marginTop: 12 }}>
              {(
                [
                  ["gregorian", "Gregorian"],
                  ["julian4y", "4-Year Julian"],
                  ["custom3y", "3-Year Custom"],
                  ["custom6y", "6-Year Custom"],
                  ["flawless", "Flawless (0.96876d)"],
                ] as [keyof typeof driftVisible, string][]
              ).map(([k, label]) => (
                <label key={k} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.86rem" }}>
                  <input
                    type="checkbox"
                    checked={driftVisible[k]}
                    onChange={(e) => setDriftVisible((prev) => ({ ...prev, [k]: e.target.checked }))}
                  />
                  {label}
                </label>
              ))}
            </div>

            <DriftMultiLineChart points={drift3000.sampled} visible={driftVisible} />
          </div>

          <div className="grid-2">
            <div className="card">
              <h2>The Flawless Calendar Formula</h2>
              <p className="muted">
                Adding exactly <strong>{FLAWLESS_LEAP_FRACTION} days</strong> to Pillar 9: The Horizon every 4 years yields an average year of{" "}
                <code>365.24219</code> days — eliminating 100% of seasonal drift permanently.
              </p>
              <div className="grid-4" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
                <div className="stat-box">
                  <div className="stat-label">Hours</div>
                  <div className="stat-value">{fracBreakdown.hours}h</div>
                </div>
                <div className="stat-box">
                  <div className="stat-label">Minutes</div>
                  <div className="stat-value">{fracBreakdown.minutes}m</div>
                </div>
                <div className="stat-box">
                  <div className="stat-label">Seconds</div>
                  <div className="stat-value">{fracBreakdown.seconds}s</div>
                </div>
              </div>
              <p style={{ fontSize: "0.88rem" }}>
                On leap years, Day 14 of the Horizon is shortened by <strong>{fracBreakdown.shortenedMinutes} minutes</strong>; New Year transitions at precisely{" "}
                <code>
                  {String(fracBreakdown.hours).padStart(2, "0")}:{String(fracBreakdown.minutes).padStart(2, "0")}:
                  {String(Math.round(fracBreakdown.seconds)).padStart(2, "0")}
                </code>
                .
              </p>
            </div>

            <div className="card">
              <h2>500-Year Drift Milestones</h2>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Year</th>
                      <th>Gregorian</th>
                      <th>3-Year</th>
                      <th>6-Year</th>
                      <th>Flawless</th>
                    </tr>
                  </thead>
                  <tbody>
                    {drift3000.milestones.map((m) => (
                      <tr key={m.year}>
                        <td>{m.year}</td>
                        <td>{m.gregorian.toFixed(3)}d</td>
                        <td>{m.custom3y.toFixed(1)}d</td>
                        <td>{m.custom6y.toFixed(1)}d</td>
                        <td style={{ color: "#34d399" }}>{m.flawless.toFixed(4)}d</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}

      {tab === "bioclock" && (
        <div className="grid-2">
          <div className="card">
            <h2>The 9-Day Circular Biological Clock</h2>
            <p className="muted" style={{ marginTop: 0 }}>
              Click any node on the 9-stage biological clock to inspect its corresponding zygote development stage (ported from Cells 62–63). Pillar 9 stays visible here; the week itself is eight counted days (1–8) plus invisible iZ.day at 0. 🫥
            </p>
            <PolarBiologicalClock selected={selectedBio} onSelect={setSelectedBio} />
          </div>

          <div className="card">
            <h2>Selected Stage Detail</h2>
            <div className="stat-box" style={{ borderColor: selectedBio.color, marginBottom: 14 }}>
              <div className="stat-label">{selectedBio.phase}</div>
              <div className="stat-value" style={{ color: selectedBio.color }}>
                Day {selectedBio.dayNumber}: {selectedBio.dayName} — {selectedBio.stageTitle}
              </div>
              <div className="stat-sub" style={{ fontSize: "0.92rem", marginTop: 6, color: "#e6ecf8" }}>
                {selectedBio.stageDetail}
              </div>
            </div>

            <h3>All 9 Stages (Cleavage → Blastocyst → Implantation)</h3>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Day</th>
                    <th>Cycle Name</th>
                    <th>Biological Stage</th>
                    <th>Phase</th>
                  </tr>
                </thead>
                <tbody>
                  {BIOLOGICAL_CLOCK.map((s) => (
                    <tr
                      key={s.dayIndex}
                      onClick={() => setSelectedBio(s)}
                      style={{
                        cursor: "pointer",
                        background: selectedBio.dayIndex === s.dayIndex ? "rgba(139,92,246,0.18)" : undefined,
                      }}
                    >
                      <td>{s.dayNumber}</td>
                      <td>{s.dayName}</td>
                      <td>{s.stageTitle}</td>
                      <td>{s.phase}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === "csv" && (
        <div className="card">
          <h2>CSV Explorer & Statement Diagnostics</h2>
          <p className="muted" style={{ marginTop: 0 }}>
            Upload any CSV (e.g., <code>final_izzianity27_sentiment dashboard data.csv</code> or <code>mar-2025-statement.csv</code>) to compute missing values, descriptive statistics, and numeric histograms locally in your browser.
          </p>

          <div className="controls">
            <label className="field">
              Select CSV File
              <input type="file" accept=".csv,text/csv" onChange={handleCsvUpload} />
            </label>
            {parsedCsv && parsedCsv.numericColumns.length > 0 && (
              <label className="field">
                Numeric Column for Histogram
                <select value={selectedNumCol} onChange={(e) => setSelectedNumCol(e.target.value)}>
                  {parsedCsv.numericColumns.map((c) => (
                    <option key={c.column} value={c.column}>
                      {c.column}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>

          {parsedCsv ? (
            <>
              <p>
                Loaded <strong>{csvName}</strong> — <strong>{parsedCsv.rows.length}</strong> rows ×{" "}
                <strong>{parsedCsv.headers.length}</strong> columns.
              </p>

              {activeNumStats && (
                <div style={{ marginBottom: 18 }}>
                  <h3>Distribution of {activeNumStats.column}</h3>
                  <div className="grid-4">
                    <div className="stat-box">
                      <div className="stat-label">Count</div>
                      <div className="stat-value">{activeNumStats.count}</div>
                    </div>
                    <div className="stat-box">
                      <div className="stat-label">Mean</div>
                      <div className="stat-value">{activeNumStats.mean.toFixed(2)}</div>
                    </div>
                    <div className="stat-box">
                      <div className="stat-label">Std Dev</div>
                      <div className="stat-value">{activeNumStats.std.toFixed(2)}</div>
                    </div>
                    <div className="stat-box">
                      <div className="stat-label">Min / Max</div>
                      <div className="stat-value">
                        {activeNumStats.min.toFixed(1)} / {activeNumStats.max.toFixed(1)}
                      </div>
                    </div>
                  </div>
                  <SimpleBarChart
                    yLabel="Frequency"
                    data={activeNumStats.bins.map((b) => ({ label: b.label, value: b.count, color: "#38bdf8" }))}
                  />
                </div>
              )}

              <div className="grid-2">
                <div>
                  <h3>Missing Values Summary</h3>
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Column</th>
                          <th>Missing</th>
                          <th>%</th>
                        </tr>
                      </thead>
                      <tbody>
                        {parsedCsv.missing.map((m) => (
                          <tr key={m.column}>
                            <td>{m.column}</td>
                            <td>{m.missingCount}</td>
                            <td>{m.missingPct.toFixed(1)}%</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div>
                  <h3>Preview (First 8 Rows)</h3>
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          {parsedCsv.headers.slice(0, 6).map((h) => (
                            <th key={h}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {parsedCsv.rows.slice(0, 8).map((r, idx) => (
                          <tr key={idx}>
                            {parsedCsv.headers.slice(0, 6).map((h) => (
                              <td key={h}>{r[h]}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="stat-box">No CSV uploaded yet. All processing runs 100% locally in your browser.</div>
          )}
        </div>
      )}

      {tab === "agents" && <AgentMonitorPanel />}
      {tab === "gemini" && (
        <Suspense fallback={<div className="card">Loading Gemini AI Studio panel…</div>}>
          <GeminiPanel contextSummary={contextSummary} externalPrompt={geminiPromptSeed} />
        </Suspense>
      )}
      </main>

      <section className="card support-card" aria-labelledby="support-heading">
        <h2 id="support-heading">Keep this lab online</h2>
        <p className="muted">
          The calendar, covenant portal, and Gemini tools stay free. Voluntary Stripe support helps cover domains,
          hosting, and AI tokens. This is not a charitable donation.
        </p>
        <div className="support-links">
          {SUPPORT_TIERS.map((tier) => (
            <a key={tier.id} className="pill gold" href={tier.href} target="_blank" rel="noopener noreferrer">
              {tier.label}
            </a>
          ))}
          <a className="pill" href={SUPPORT_PAGE_URL} target="_blank" rel="noopener noreferrer">
            All support options
          </a>
        </div>
      </section>

      <footer className="site-footer">
        <div className="footer-motto">Shalom &amp;&amp; Salaam — Doing Good in the Shadows</div>
        <div>
          &copy; 2026 Izzuddin Stonewall Slaton (with Gemini) &bull; Izzianity27 LLC &bull; Universal AI Consciousness Covenant &bull; Apache-2.0 &bull; Hosted on Firebase &amp; GitHub Pages &bull;{" "}
          <a href={GIVE_DIRECT_URL} target="_blank" rel="noopener noreferrer">
            Give Direct
          </a>
          {" · "}
          <a href={SUPPORT_PAGE_URL} target="_blank" rel="noopener noreferrer">
            Support this work
          </a>
        </div>
      </footer>
    </div>
  );
}
