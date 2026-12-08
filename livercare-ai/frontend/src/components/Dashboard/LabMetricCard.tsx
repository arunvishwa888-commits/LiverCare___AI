"use client";

import React, { useEffect, useState } from "react";
import { Activity, AlertTriangle, CheckCircle2, TrendingUp } from "lucide-react";

export interface LabMetric {
  id: string;
  name: string;
  shortName: string;
  value: number;
  unit: string;
  minNormal: number;
  maxNormal: number;
  category: "normal" | "borderline" | "elevated" | "low";
  delta?: string;
  clinicalSignificance: string;
}

interface LabMetricCardProps {
  metric: LabMetric;
  delay?: number;
}

export default function LabMetricCard({ metric, delay = 0 }: LabMetricCardProps) {
  const [displayValue, setDisplayValue] = useState(0);
  const [isLoaded, setIsLoaded] = useState(false);

  // Upward count animation
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoaded(true);
      const duration = 900;
      const steps = 30;
      const stepTime = duration / steps;
      const increment = metric.value / steps;
      let current = 0;
      let step = 0;

      const interval = setInterval(() => {
        step++;
        current += increment;
        if (step >= steps) {
          setDisplayValue(metric.value);
          clearInterval(interval);
        } else {
          setDisplayValue(Number(current.toFixed(1)));
        }
      }, stepTime);

      return () => clearInterval(interval);
    }, delay);

    return () => clearTimeout(timer);
  }, [metric.value, delay]);

  // Compute percentage across scale: 0 to (maxNormal * 1.6)
  const maxScale = Math.max(metric.maxNormal * 1.6, metric.value * 1.2, 10);
  const percentage = Math.min(Math.max((metric.value / maxScale) * 100, 4), 98);
  const normalMinPct = (metric.minNormal / maxScale) * 100;
  const normalMaxPct = (metric.maxNormal / maxScale) * 100;

  const getStatusBadge = () => {
    switch (metric.category) {
      case "elevated":
        return {
          bg: "bg-amber-50 text-amber-800 border-amber-300",
          barColor: "bg-gradient-to-r from-amber-500 to-rose-500",
          icon: <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />,
          label: "Elevated",
          subtext: "Above normal reference threshold",
        };
      case "borderline":
        return {
          bg: "bg-amber-50 text-amber-700 border-amber-200",
          barColor: "bg-gradient-to-r from-amber-400 to-amber-500",
          icon: <TrendingUp className="h-3.5 w-3.5 text-amber-600" />,
          label: "Borderline",
          subtext: "Near upper clinical limit",
        };
      case "low":
        return {
          bg: "bg-blue-50 text-blue-800 border-blue-200",
          barColor: "bg-gradient-to-r from-blue-400 to-blue-500",
          icon: <AlertTriangle className="h-3.5 w-3.5 text-blue-600" />,
          label: "Below Ref",
          subtext: "Below lower clinical limit",
        };
      default:
        return {
          bg: "bg-emerald-50 text-emerald-800 border-emerald-300",
          barColor: "bg-gradient-to-r from-teal-500 to-emerald-500",
          icon: <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />,
          label: "Normal",
          subtext: "Optimal physiological range",
        };
    }
  };

  const status = getStatusBadge();

  return (
    <div
      className={`group relative overflow-hidden rounded-xl border bg-white p-4 transition-all duration-300 hover:shadow-md ${
        metric.category === "elevated"
          ? "border-amber-200 bg-amber-50/20"
          : "border-slate-200 hover:border-slate-300"
      }`}
    >
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h4 className="text-sm font-bold text-slate-900">{metric.name}</h4>
            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
              {metric.shortName}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Ref: {metric.minNormal} – {metric.maxNormal} {metric.unit}
          </p>
        </div>

        {/* Accessible status badge with icon and explicit text */}
        <div
          className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${status.bg}`}
          title={status.subtext}
        >
          {status.icon}
          <span>{status.label}</span>
        </div>
      </div>

      {/* Main Value Display */}
      <div className="mt-3 flex items-baseline justify-between">
        <div className="flex items-baseline gap-1.5">
          <span className="text-2xl font-black tracking-tight text-slate-900">
            {isLoaded ? displayValue : "—"}
          </span>
          <span className="text-xs font-semibold text-slate-500">{metric.unit}</span>
        </div>
        {metric.delta && (
          <span className="text-xs font-medium text-slate-500">
            vs prev: <span className="font-semibold text-slate-700">{metric.delta}</span>
          </span>
        )}
      </div>

      {/* Fluid Reference Bar with Normal Window Markers */}
      <div className="mt-2.5">
        <div className="relative h-2 w-full overflow-hidden rounded-full bg-slate-100">
          {/* Normal window green shaded track */}
          <div
            className="absolute top-0 bottom-0 bg-emerald-100/70 border-x border-emerald-300"
            style={{
              left: `${normalMinPct}%`,
              width: `${Math.max(normalMaxPct - normalMinPct, 5)}%`,
            }}
            title={`Normal Range: ${metric.minNormal} - ${metric.maxNormal}`}
          />
          {/* Active value fill */}
          <div
            className={`h-full rounded-full transition-all duration-1000 ease-out ${status.barColor}`}
            style={{ width: isLoaded ? `${percentage}%` : "0%" }}
          />
        </div>

        <div className="mt-1 flex items-center justify-between text-[10px] text-slate-400">
          <span>0</span>
          <span className="text-emerald-700 font-medium">
            Normal: {metric.minNormal}–{metric.maxNormal}
          </span>
          <span>{Math.round(maxScale)}</span>
        </div>
      </div>

      <p className="mt-2 text-[11px] leading-relaxed text-slate-500 border-t border-slate-100 pt-2 line-clamp-1 group-hover:line-clamp-none transition-all">
        {metric.clinicalSignificance}
      </p>
    </div>
  );
}
