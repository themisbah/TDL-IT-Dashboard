"use client";

import { useState } from "react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Tooltip as ChartTooltip,
} from "chart.js";
import { Bar, Line } from "react-chartjs-2";
import type { TooltipItem, ChartOptions } from "chart.js";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ChartTooltip
);

// ─── TDL Reporting Design System — DO NOT MODIFY ─────────────────────
const COLORS: Record<string, string> = {
  "Personal Injury": "#4f9cf9",
  "PIP": "#34d399",
  "Property Damage": "#f59e0b",
  "Criminal": "#a78bfa",
  "Workers Comp": "#fb923c",
  "Medical Malpractice": "#f472b6",
};
export { COLORS };
const GRID_COLOR = "rgba(255,255,255,0.05)";
const TICK_COLOR = "#6b7280";
const TICK_FONT = { family: "IBM Plex Mono", size: 10 } as const;
const TOOLTIP_BASE = {
  backgroundColor: "#1a1e24" as const,
  borderColor: "rgba(255,255,255,0.08)" as const,
  borderWidth: 1 as const,
  titleColor: "#9ca3af" as const,
  bodyColor: "#e8eaed" as const,
  titleFont: TICK_FONT,
  bodyFont: { family: "IBM Plex Mono", size: 11 } as const,
};
// ─────────────────────────────────────────────────────────────────────

interface DailyRow {
  day: string;
  newTickets: number;
  inProgress: number;
  closed: number;
}

interface WeeklyRow {
  weekLabel: string;
  weekStart: string;
  newTickets: number;
  inProgress: number;
  closed: number;
  onboardings: number;
}

interface Props {
  daily: DailyRow[];
  weekly: WeeklyRow[];
}

const BAR_NEW    = "rgba(79,156,249,0.85)";
const BAR_WIP    = "rgba(251,237,36,0.80)";
const BAR_CLOSED = "rgba(52,211,153,0.85)";

const BAR_OPTIONS: ChartOptions<"bar"> = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { display: false },
    tooltip: {
      ...TOOLTIP_BASE,
      callbacks: {
        label: (c: TooltipItem<"bar">) =>
          ` ${String(c.dataset.label ?? "")}: ${(c.parsed.y ?? 0).toLocaleString()}`,
      },
    },
  },
  scales: {
    x: {
      grid: { display: false },
      ticks: { color: TICK_COLOR, font: TICK_FONT },
    },
    y: {
      grid: { color: GRID_COLOR },
      ticks: {
        color: TICK_COLOR,
        font: TICK_FONT,
        callback: (v: number | string) => Number(v).toLocaleString(),
      },
      beginAtZero: true,
    },
  },
};

const LINE_OPTIONS: ChartOptions<"line"> = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { display: false },
    tooltip: {
      ...TOOLTIP_BASE,
      callbacks: {
        label: (c: TooltipItem<"line">) =>
          ` Onboardings: ${(c.parsed.y ?? 0).toLocaleString()}`,
      },
    },
  },
  scales: {
    x: {
      grid: { display: false },
      ticks: { color: TICK_COLOR, font: TICK_FONT },
    },
    y: {
      grid: { color: GRID_COLOR },
      ticks: {
        color: TICK_COLOR,
        font: TICK_FONT,
        callback: (v: number | string) => Number(v).toLocaleString(),
      },
      beginAtZero: true,
    },
  },
};

const LEGEND_ITEMS = [
  { color: BAR_NEW, label: "New" },
  { color: BAR_WIP, label: "In Progress" },
  { color: BAR_CLOSED, label: "Closed" },
];

function Legend() {
  return (
    <div className="flex gap-4 mb-3">
      {LEGEND_ITEMS.map(({ color, label }) => (
        <span
          key={label}
          className="flex items-center gap-1.5 font-mono text-[10px] text-[#9ca3af]"
        >
          <span
            className="inline-block w-2.5 h-2.5 rounded-sm"
            style={{ background: color }}
          />
          {label}
        </span>
      ))}
    </div>
  );
}

function mkDailyData(rows: DailyRow[]) {
  return {
    labels: rows.map((r) => r.day),
    datasets: [
      {
        label: "New",
        data: rows.map((r) => r.newTickets),
        backgroundColor: BAR_NEW,
        borderRadius: 3,
        borderSkipped: false as const,
      },
      {
        label: "In Progress",
        data: rows.map((r) => r.inProgress),
        backgroundColor: BAR_WIP,
        borderRadius: 3,
        borderSkipped: false as const,
      },
      {
        label: "Closed",
        data: rows.map((r) => r.closed),
        backgroundColor: BAR_CLOSED,
        borderRadius: 3,
        borderSkipped: false as const,
      },
    ],
  };
}

function mkWeeklyData(rows: WeeklyRow[]) {
  return {
    labels: rows.map((r) => r.weekLabel),
    datasets: [
      {
        label: "New",
        data: rows.map((r) => r.newTickets),
        backgroundColor: BAR_NEW,
        borderRadius: 3,
        borderSkipped: false as const,
      },
      {
        label: "In Progress",
        data: rows.map((r) => r.inProgress),
        backgroundColor: BAR_WIP,
        borderRadius: 3,
        borderSkipped: false as const,
      },
      {
        label: "Closed",
        data: rows.map((r) => r.closed),
        backgroundColor: BAR_CLOSED,
        borderRadius: 3,
        borderSkipped: false as const,
      },
    ],
  };
}

function netColor(n: number, c: number): string {
  const diff = c - n;
  if (diff > 0) return "#34d399";
  if (diff < 0) return "#f87171";
  return "#6b7280";
}

export default function HelpdeskCharts({ daily, weekly }: Props) {
  const [onboardings, setOnboardings] = useState<number[]>(
    weekly.map(() => 0)
  );
  const [saved, setSaved] = useState(false);
  const [committed, setCommitted] = useState<number[]>(weekly.map(() => 0));

  function handleSave() {
    setCommitted([...onboardings]);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }

  function handleChange(i: number, val: string) {
    const next = [...onboardings];
    next[i] = parseInt(val, 10) || 0;
    setOnboardings(next);
  }

  const weeklyWithOnboard: WeeklyRow[] = weekly.map((row, i) => ({
    ...row,
    onboardings: committed[i] ?? 0,
  }));

  const onboardLineData = {
    labels: weekly.map((r) => r.weekLabel),
    datasets: [
      {
        label: "Onboardings",
        data: committed,
        borderColor: "#a78bfa",
        backgroundColor: "rgba(167,139,250,0.10)",
        borderWidth: 2,
        pointRadius: 4,
        pointBackgroundColor: "#a78bfa",
        tension: 0.4,
        fill: true,
      },
    ],
  };

  return (
    <div>
      {/* ── Bar charts ── */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="bg-[#13161a] border border-white/7 rounded-xl p-5">
          <div className="font-mono text-[10px] tracking-widest uppercase text-[#6b7280] mb-1">
            Daily View
          </div>
          <div className="font-mono text-[9px] text-[#4b5563] mb-3 uppercase tracking-widest">
            New · In Progress · Closed — current week
          </div>
          <Legend />
          <div style={{ position: "relative", height: 220 }}>
            <Bar data={mkDailyData(daily)} options={BAR_OPTIONS} />
          </div>
        </div>
        <div className="bg-[#13161a] border border-white/7 rounded-xl p-5">
          <div className="font-mono text-[10px] tracking-widest uppercase text-[#6b7280] mb-1">
            Weekly View
          </div>
          <div className="font-mono text-[9px] text-[#4b5563] mb-3 uppercase tracking-widest">
            New · In Progress · Closed — last 6 weeks
          </div>
          <Legend />
          <div style={{ position: "relative", height: 220 }}>
            <Bar data={mkWeeklyData(weekly)} options={BAR_OPTIONS} />
          </div>
        </div>
      </div>

      {/* ── Onboarding input panel ── */}
      <div className="bg-[#13161a] border border-[#FBED24] rounded-xl p-5 mb-4">
        <div className="flex items-start justify-between flex-wrap gap-3 mb-4">
          <div>
            <div className="font-mono text-[10px] tracking-widest uppercase text-[#6b7280]">
              Weekly Onboardings
            </div>
            <div className="font-mono text-[9px] text-[#4b5563] mt-1 uppercase tracking-widest">
              Manually enter new hire counts — updates trend chart &amp; summary
            </div>
          </div>
          {saved && (
            <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest text-[#34d399]">
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#34d399]" />{" "}
              Saved
            </span>
          )}
        </div>
        <div
          className="grid gap-3 mb-4"
          style={{
            gridTemplateColumns: `repeat(${weekly.length}, 1fr)`,
          }}
        >
          {weekly.map((row, i) => (
            <div key={row.weekStart} className="flex flex-col gap-1.5">
              <label className="font-mono text-[9px] uppercase tracking-widest text-[#6b7280]">
                {row.weekLabel}
              </label>
              <input
                type="number"
                min={0}
                max={999}
                value={onboardings[i]}
                onChange={(e) => handleChange(i, e.target.value)}
                className="bg-[#2D2D2D] border border-[#5E5E5E] rounded text-center text-[#e8eaed] font-mono text-lg py-2 px-1 outline-none focus:border-[#FBED24] w-full"
              />
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between flex-wrap gap-3 bg-[#a78bfa]/10 border border-[#a78bfa]/25 rounded-lg px-4 py-3">
          <div>
            <div className="font-mono text-[9px] uppercase tracking-widest text-[#6b7280]">
              6-Week Total
            </div>
            <div className="font-mono text-2xl text-[#a78bfa] leading-none mt-1">
              {onboardings.reduce((a, b) => a + b, 0)}
            </div>
          </div>
          <button
            onClick={handleSave}
            className="bg-[#FBED24] text-[#1F1F1F] font-mono text-xs uppercase tracking-widest font-bold px-5 py-2.5 rounded hover:opacity-90 transition-opacity"
          >
            Save &amp; Update Charts
          </button>
        </div>
      </div>

      {/* ── Onboarding trend ── */}
      <div className="bg-[#13161a] border border-white/7 rounded-xl p-5 mb-4">
        <div className="font-mono text-[10px] tracking-widest uppercase text-[#6b7280] mb-1">
          Onboarding Trend
        </div>
        <div className="font-mono text-[9px] text-[#4b5563] mb-4 uppercase tracking-widest">
          New hire count per week — manually entered
        </div>
        <div style={{ position: "relative", height: 160 }}>
          <Line data={onboardLineData} options={LINE_OPTIONS} />
        </div>
      </div>

      {/* ── Weekly summary table ── */}
      <div className="bg-[#13161a] border border-white/7 rounded-xl p-5">
        <div className="font-mono text-[10px] tracking-widest uppercase text-[#6b7280] mb-4">
          Weekly Summary
        </div>
        <table className="w-full text-xs font-mono border-collapse">
          <thead>
            <tr className="border-b border-white/7">
              {[
                "Week",
                "New",
                "In Progress",
                "Closed",
                "Onboardings",
                "Net Δ",
                "Resolution",
              ].map((h) => (
                <th
                  key={h}
                  className="text-left text-[9px] uppercase tracking-widest text-[#6b7280] pb-2 pr-4 last:text-right last:pr-0"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {weeklyWithOnboard.map((row) => {
              const net = row.closed - row.newTickets;
              const rate = Math.round(
                (row.closed / (row.newTickets || 1)) * 100
              );
              const rateColor =
                rate >= 90 ? "#34d399" : rate >= 70 ? "#FBED24" : "#f87171";
              return (
                <tr
                  key={row.weekStart}
                  className="border-b border-white/5 last:border-0"
                >
                  <td className="py-2.5 pr-4 text-[#e8eaed] font-semibold">
                    {row.weekLabel}
                  </td>
                  <td className="py-2.5 pr-4" style={{ color: "#4f9cf9" }}>
                    {row.newTickets}
                  </td>
                  <td className="py-2.5 pr-4" style={{ color: "#FBED24" }}>
                    {row.inProgress}
                  </td>
                  <td className="py-2.5 pr-4" style={{ color: "#34d399" }}>
                    {row.closed}
                  </td>
                  <td className="py-2.5 pr-4" style={{ color: "#a78bfa" }}>
                    {row.onboardings > 0 ? (
                      row.onboardings
                    ) : (
                      <span className="text-[#4b5563]">—</span>
                    )}
                  </td>
                  <td
                    className="py-2.5 pr-4 font-semibold"
                    style={{ color: netColor(row.newTickets, row.closed) }}
                  >
                    {net > 0 ? `+${net}` : String(net)}
                  </td>
                  <td
                    className="py-2.5 text-right font-semibold"
                    style={{ color: rateColor }}
                  >
                    {rate}%
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
