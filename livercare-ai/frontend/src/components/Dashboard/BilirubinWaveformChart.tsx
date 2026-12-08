"use client";

import React, { useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
  CartesianGrid,
} from "recharts";
import { Activity, Calendar, Table as TableIcon, LineChart as LineChartIcon, Info } from "lucide-react";

export type TimeRange = "7D" | "30D" | "3M" | "6M" | "1Y";

interface DataPoint {
  date: string;
  bilirubin: number; // mg/dL
  alt: number; // U/L
  event?: string;
}

const DATASETS: Record<TimeRange, DataPoint[]> = {
  "7D": [
    { date: "Day 1", bilirubin: 1.25, alt: 92 },
    { date: "Day 2", bilirubin: 1.22, alt: 90 },
    { date: "Day 3", bilirubin: 1.18, alt: 88, event: "Hydration target met" },
    { date: "Day 4", bilirubin: 1.15, alt: 86 },
    { date: "Day 5", bilirubin: 1.14, alt: 85 },
    { date: "Day 6", bilirubin: 1.12, alt: 85 },
    { date: "Today", bilirubin: 1.10, alt: 85, event: "Current Assessment" },
  ],
  "30D": [
    { date: "Week 1", bilirubin: 1.35, alt: 98, event: "Baseline assessment" },
    { date: "Week 2", bilirubin: 1.28, alt: 94 },
    { date: "Week 3", bilirubin: 1.20, alt: 89, event: "Mediterranean diet started" },
    { date: "Week 4", bilirubin: 1.10, alt: 85, event: "Latest Blood Panel" },
  ],
  "3M": [
    { date: "Jul 2026", bilirubin: 1.45, alt: 104, event: "Elevated ALT noted" },
    { date: "Aug 2026", bilirubin: 1.30, alt: 95 },
    { date: "Sep 2026", bilirubin: 1.10, alt: 85, event: "Current follow-up" },
  ],
  "6M": [
    { date: "Apr 2026", bilirubin: 1.50, alt: 110 },
    { date: "May 2026", bilirubin: 1.48, alt: 106 },
    { date: "Jun 2026", bilirubin: 1.42, alt: 102 },
    { date: "Jul 2026", bilirubin: 1.35, alt: 98 },
    { date: "Aug 2026", bilirubin: 1.25, alt: 92 },
    { date: "Sep 2026", bilirubin: 1.10, alt: 85, event: "Improving trend" },
  ],
  "1Y": [
    { date: "Q4 2025", bilirubin: 1.60, alt: 118, event: "Annual Physical" },
    { date: "Q1 2026", bilirubin: 1.52, alt: 112 },
    { date: "Q2 2026", bilirubin: 1.38, alt: 100 },
    { date: "Q3 2026", bilirubin: 1.10, alt: 85, event: "Current Status" },
  ],
};

export default function BilirubinWaveformChart() {
  const [range, setRange] = useState<TimeRange>("30D");
  const [activeMetric, setActiveMetric] = useState<"bilirubin" | "alt">("bilirubin");
  const [showTable, setShowTable] = useState(false);

  const data = DATASETS[range];
  const ulnThreshold = activeMetric === "bilirubin" ? 1.2 : 56;
  const unit = activeMetric === "bilirubin" ? "mg/dL" : "U/L";

  const latestVal = data[data.length - 1][activeMetric];
  const firstVal = data[0][activeMetric];
  const delta = Number((latestVal - firstVal).toFixed(2));
  const isImproving = delta <= 0;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      {/* Chart Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-600 border border-teal-100">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Longitudinal Biomarker Waveform
              </h3>
              <p className="text-xs text-slate-500">
                Continuous physiological interpolation across laboratory milestones
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Metric Selector Toggle */}
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-semibold">
            <button
              onClick={() => setActiveMetric("bilirubin")}
              className={`rounded-md px-2.5 py-1 transition-all ${
                activeMetric === "bilirubin"
                  ? "bg-white text-teal-800 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Total Bilirubin
            </button>
            <button
              onClick={() => setActiveMetric("alt")}
              className={`rounded-md px-2.5 py-1 transition-all ${
                activeMetric === "alt"
                  ? "bg-white text-teal-800 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Serum ALT
            </button>
          </div>

          {/* Time Range Selector */}
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-semibold">
            {(["7D", "30D", "3M", "6M", "1Y"] as TimeRange[]).map((r) => (
              <button
                key={r}
                onClick={() => setRange(r)}
                className={`rounded-md px-2 py-1 transition-all ${
                  range === r
                    ? "bg-teal-600 text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          {/* Accessible Table View Toggle */}
          <button
            onClick={() => setShowTable(!showTable)}
            className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
            title="Toggle accessible tabular data"
          >
            {showTable ? <LineChartIcon className="h-3.5 w-3.5" /> : <TableIcon className="h-3.5 w-3.5" />}
            <span>{showTable ? "Chart" : "Table"}</span>
          </button>
        </div>
      </div>

      {/* Metric Delta Stat Bar */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 bg-slate-50/80 rounded-xl p-3 text-xs">
        <div className="flex items-center gap-4">
          <div>
            <span className="text-slate-400 text-[11px] block">Current Value</span>
            <span className="text-lg font-black text-slate-900">
              {latestVal} {unit}
            </span>
          </div>
          <div className="border-l border-slate-200 pl-4">
            <span className="text-slate-400 text-[11px] block">ULN Reference Threshold</span>
            <span className="font-semibold text-slate-700">
              &le; {ulnThreshold} {unit}
            </span>
          </div>
          <div className="border-l border-slate-200 pl-4">
            <span className="text-slate-400 text-[11px] block">Trend over {range}</span>
            <span
              className={`font-bold ${
                isImproving ? "text-emerald-700" : "text-amber-700"
              }`}
            >
              {delta > 0 ? `+${delta}` : delta} {unit} ({isImproving ? "Clearing / Improving" : "Slight Increase"})
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 text-[11px] text-slate-500">
          <span className="inline-block h-2 w-2 rounded-full bg-teal-500" />
          <span>Interpolated curve</span>
          <span className="ml-2 inline-block h-2 w-4 border-b-2 border-dashed border-rose-500" />
          <span>ULN threshold</span>
        </div>
      </div>

      {/* Chart View or Tabular Accessible View */}
      <div className="mt-4">
        {showTable ? (
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-4">Milestone / Date</th>
                  <th className="py-2.5 px-4">Bilirubin (mg/dL)</th>
                  <th className="py-2.5 px-4">ALT (U/L)</th>
                  <th className="py-2.5 px-4">Clinical Annotations</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/50">
                    <td className="py-2.5 px-4 font-medium text-slate-900">{row.date}</td>
                    <td className="py-2.5 px-4 font-mono text-slate-700">{row.bilirubin}</td>
                    <td className="py-2.5 px-4 font-mono text-slate-700">{row.alt}</td>
                    <td className="py-2.5 px-4 text-slate-500">{row.event || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="waveformGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0d9488" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#0d9488" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis
                  dataKey="date"
                  tickLine={false}
                  axisLine={{ stroke: "#cbd5e1" }}
                  tick={{ fontSize: 11, fill: "#64748b" }}
                />
                <YAxis
                  domain={[0, "auto"]}
                  tickLine={false}
                  axisLine={{ stroke: "#cbd5e1" }}
                  tick={{ fontSize: 11, fill: "#64748b" }}
                  unit={activeMetric === "bilirubin" ? "mg" : "U"}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const p = payload[0].payload as DataPoint;
                      return (
                        <div className="rounded-xl border border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur-sm text-xs">
                          <p className="font-bold text-slate-900">{p.date}</p>
                          <p className="mt-1 font-semibold text-teal-700">
                            {activeMetric === "bilirubin" ? "Total Bilirubin" : "Serum ALT"}:{" "}
                            {p[activeMetric]} {unit}
                          </p>
                          {p.event && (
                            <p className="mt-1 text-[11px] text-slate-500 border-t border-slate-100 pt-1">
                              Note: {p.event}
                            </p>
                          )}
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <ReferenceLine
                  y={ulnThreshold}
                  stroke="#f43f5e"
                  strokeDasharray="4 4"
                  label={{
                    value: `ULN: ${ulnThreshold}`,
                    position: "right",
                    fill: "#e11d48",
                    fontSize: 10,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey={activeMetric}
                  stroke="#0d9488"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#waveformGradient)"
                  animationDuration={600}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
