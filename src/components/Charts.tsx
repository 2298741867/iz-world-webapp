import React from "react";
import { BIOLOGICAL_CLOCK, BiologicalStage, DriftPoint } from "../calendarEngine";

export function buildBarChartTicks(maxVal: number): number[] {
  const safeMax = Math.max(1, maxVal);
  if (safeMax <= 5) {
    const top = Math.ceil(safeMax);
    return Array.from({ length: top + 1 }, (_, i) => i);
  }
  return [0, 0.25, 0.5, 0.75, 1].map((t) => safeMax * t);
}

export function formatBarChartTick(value: number): string {
  if (Math.abs(value - Math.round(value)) < 1e-6) return String(Math.round(value));
  if (Math.abs(value) >= 100) return String(Math.round(value));
  return value.toFixed(1);
}

export const SimpleBarChart: React.FC<{
  data: { label: string; value: number; color?: string }[];
  yLabel?: string;
  height?: number;
}> = ({ data, yLabel, height = 220 }) => {
  const width = 760;
  const pad = { top: 20, right: 20, bottom: 58, left: 68 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;
  const maxVal = Math.max(1, ...data.map((d) => d.value));
  const ticks = buildBarChartTicks(maxVal);
  const barW = plotW / Math.max(1, data.length);
  const rotateLabels = data.length > 6 || data.some((d) => d.label.length > 8);

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="svg-chart">
      {ticks.map((tick) => {
        const y = pad.top + plotH * (1 - tick / maxVal);
        return (
          <g key={tick}>
            <line x1={pad.left} x2={width - pad.right} y1={y} y2={y} stroke="#26314a" strokeDasharray="3 3" />
            <text x={pad.left - 8} y={y + 4} textAnchor="end" fontSize="10" fill="#93a3c2">
              {formatBarChartTick(tick)}
            </text>
          </g>
        );
      })}
      {data.map((d, i) => {
        const h = Math.max(0, (d.value / maxVal) * plotH);
        const x = pad.left + i * barW + barW * 0.14;
        const w = Math.max(4, barW * 0.72);
        const y = pad.top + plotH - h;
        return (
          <g key={`${d.label}-${i}`}>
            <rect x={x} y={y} width={w} height={h} rx="4" fill={d.color || "#38bdf8"} opacity="0.88">
              <title>{`${d.label}: ${d.value}`}</title>
            </rect>
            <text x={x + w / 2} y={y - 4} textAnchor="middle" fontSize="10" fill="#e6ecf8">
              {d.value}
            </text>
            <text
              x={x + w / 2}
              y={height - pad.bottom + 16}
              textAnchor={rotateLabels ? "end" : "middle"}
              fontSize="10"
              fill="#93a3c2"
              transform={rotateLabels ? `rotate(-32 ${x + w / 2} ${height - pad.bottom + 16})` : undefined}
            >
              {d.label}
            </text>
          </g>
        );
      })}
      {yLabel && (
        <text x={16} y={height / 2} textAnchor="middle" fontSize="11" fill="#93a3c2" transform={`rotate(-90 16 ${height / 2})`}>
          {yLabel}
        </text>
      )}
    </svg>
  );
};

export const DriftMultiLineChart: React.FC<{
  points: DriftPoint[];
  visible: Record<"gregorian" | "julian4y" | "custom3y" | "custom6y" | "flawless", boolean>;
}> = ({ points, visible }) => {
  const width = 820;
  const height = 320;
  const pad = { top: 20, right: 24, bottom: 40, left: 60 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const seriesMeta: {
    key: "gregorian" | "julian4y" | "custom3y" | "custom6y" | "flawless";
    label: string;
    color: string;
    dash?: string;
  }[] = [
    { key: "gregorian", label: "Gregorian (~1d / 3,200y)", color: "#38bdf8" },
    { key: "julian4y", label: "4-Year Julian (+23d / 3,000y)", color: "#a855f7" },
    { key: "custom3y", label: "3-Year Custom (+0.091d/y)", color: "#f43f5e" },
    { key: "custom6y", label: "6-Year Custom (-0.075d/y)", color: "#f59e0b" },
    { key: "flawless", label: "Flawless 0.96876d (0.00d drift)", color: "#10b981", dash: "6 4" },
  ];

  const activeKeys = seriesMeta.filter((s) => visible[s.key]).map((s) => s.key);
  let minY = -10;
  let maxY = 10;
  for (const p of points) {
    for (const k of activeKeys) {
      if (p[k] < minY) minY = p[k];
      if (p[k] > maxY) maxY = p[k];
    }
  }
  const margin = (maxY - minY) * 0.08 || 1;
  minY -= margin;
  maxY += margin;

  const minX = points[0]?.year ?? 2027;
  const maxX = points[points.length - 1]?.year ?? 5026;
  const mapX = (yr: number) => pad.left + ((yr - minX) / Math.max(1, maxX - minX)) * plotW;
  const mapY = (val: number) => pad.top + ((maxY - val) / Math.max(1e-6, maxY - minY)) * plotH;

  const yTicks = 5;
  const zeroY = mapY(0);

  return (
    <div>
      <svg viewBox={`0 0 ${width} ${height}`} className="svg-chart">
        {Array.from({ length: yTicks + 1 }, (_, i) => {
          const val = minY + ((maxY - minY) * i) / yTicks;
          const y = mapY(val);
          return (
            <g key={i}>
              <line x1={pad.left} x2={width - pad.right} y1={y} y2={y} stroke="#222d45" strokeDasharray="3 3" />
              <text x={pad.left - 8} y={y + 4} textAnchor="end" fontSize="10" fill="#93a3c2">
                {val.toFixed(0)}d
              </text>
            </g>
          );
        })}
        {zeroY >= pad.top && zeroY <= height - pad.bottom && (
          <line x1={pad.left} x2={width - pad.right} y1={zeroY} y2={zeroY} stroke="#64748b" strokeWidth="1.2" />
        )}
        {Array.from({ length: 6 }, (_, idx) => Math.round(minX + ((maxX - minX) * idx) / 5)).map((yr, idx) => {
          const x = mapX(yr);
          return (
            <text key={`${yr}-${idx}`} x={x} y={height - 14} textAnchor="middle" fontSize="10" fill="#93a3c2">
              {yr}
            </text>
          );
        })}
        {seriesMeta.map((s) => {
          if (!visible[s.key]) return null;
          const d = points
            .map((p, idx) => `${idx === 0 ? "M" : "L"}${mapX(p.year).toFixed(1)},${mapY(p[s.key]).toFixed(1)}`)
            .join(" ");
          return (
            <path
              key={s.key}
              d={d}
              fill="none"
              stroke={s.color}
              strokeWidth={s.key === "flawless" ? 3 : 2.2}
              strokeDasharray={s.dash}
            />
          );
        })}
      </svg>
      <div className="legend">
        {seriesMeta
          .filter((s) => visible[s.key])
          .map((s) => (
            <span key={s.key} className="legend-item">
              <span className="dot" style={{ background: s.color }} />
              {s.label}
            </span>
          ))}
      </div>
    </div>
  );
};

export const PolarBiologicalClock: React.FC<{
  selected: BiologicalStage;
  onSelect: (stage: BiologicalStage) => void;
}> = ({ selected, onSelect }) => {
  const size = 420;
  const cx = size / 2;
  const cy = size / 2;
  const r = 135;

  const coords = BIOLOGICAL_CLOCK.map((s, idx) => {
    // 12 o'clock = -PI/2, moving clockwise
    const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / 9;
    return {
      stage: s,
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
      lx: cx + (r + 44) * Math.cos(angle),
      ly: cy + (r + 44) * Math.sin(angle),
    };
  });

  const pathD = coords.map((c, i) => `${i === 0 ? "M" : "L"}${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ") + " Z";

  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="svg-chart" style={{ maxWidth: 430, margin: "0 auto" }}>
      {[55, 95, r].map((ring) => (
        <circle key={ring} cx={cx} cy={cy} r={ring} fill="none" stroke="#26314a" strokeDasharray="3 4" />
      ))}
      <path d={pathD} fill="rgba(139, 92, 246, 0.08)" stroke="#7c3aed" strokeWidth="2" strokeDasharray="5 4" />
      <circle cx={cx} cy={cy} r={42} fill="#131826" stroke="#334155" />
      <text x={cx} y={cy - 4} textAnchor="middle" fontSize="11" fontWeight="700" fill="#e6ecf8">
        9-Day
      </text>
      <text x={cx} y={cy + 12} textAnchor="middle" fontSize="10" fill="#93a3c2">
        Bio Clock
      </text>

      {coords.map(({ stage, x, y, lx, ly }) => {
        const isSel = selected.dayIndex === stage.dayIndex;
        return (
          <g
            key={stage.dayIndex}
            role="button"
            tabIndex={0}
            aria-label={`Day ${stage.dayNumber}: ${stage.dayName} — ${stage.stageTitle}`}
            aria-pressed={isSel}
            className="bio-node"
            style={{ cursor: "pointer" }}
            onClick={() => onSelect(stage)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onSelect(stage);
              }
            }}
          >
            <circle
              cx={x}
              cy={y}
              r={isSel ? 18 : 13}
              fill={stage.color}
              stroke={isSel ? "#ffffff" : "#0b0e17"}
              strokeWidth={isSel ? 3 : 2}
            />
            <text x={x} y={y + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill="#ffffff">
              {stage.dayNumber}
            </text>
            <text x={lx} y={ly - 3} textAnchor="middle" fontSize="10" fontWeight="700" fill="#e6ecf8">
              {stage.dayName}
            </text>
            <text x={lx} y={ly + 10} textAnchor="middle" fontSize="9" fill="#93a3c2">
              {stage.stageTitle}
            </text>
          </g>
        );
      })}
    </svg>
  );
};
