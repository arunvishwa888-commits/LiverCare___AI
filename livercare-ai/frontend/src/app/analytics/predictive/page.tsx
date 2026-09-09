"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { clinicalAPI } from "@/lib/api";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Area,
  AreaChart,
} from "recharts";

export default function PredictiveAnalyticsPage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const router = useRouter();

  const [forecast, setForecast] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedMetric, setSelectedMetric] = useState<"alt" | "weight" | "score">("alt");

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/login");
      return;
    }

    if (isAuthenticated) {
      clinicalAPI
        .getPredictiveForecast()
        .then((res) => {
          setForecast(res);
          setLoading(false);
        })
        .catch(() => setLoading(false));
    }
  }, [isAuthenticated, authLoading, router]);

  if (authLoading || loading) {
    return (
      <div className="flex min-h-[80vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
      </div>
    );
  }

  if (!forecast) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center">
        <div className="card space-y-4">
          <div className="text-4xl">⚠️</div>
          <h2 className="text-xl font-bold text-gray-800">Forecast Unavailable</h2>
          <p className="text-sm text-gray-600">
            Please upload a lab report to calculate personalized 90-day trajectory models.
          </p>
          <Link href="/labs/upload" className="btn-primary text-sm inline-flex">
            + Upload Lab Report →
          </Link>
        </div>
      </div>
    );
  }

  const currentChartData =
    selectedMetric === "alt"
      ? forecast.metrics.alt_trajectory
      : selectedMetric === "weight"
      ? forecast.metrics.weight_trajectory
      : forecast.metrics.score_trajectory;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-3xl">📈</span>
            <h1 className="text-3xl font-black text-gray-900">
              90-Day Predictive Trajectory Analytics
            </h1>
          </div>
          <p className="mt-1 text-sm text-gray-600">
            Mathematical simulation comparing baseline maintenance vs optimized adherence.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-primary-50 px-3 py-1.5 rounded-xl border border-primary-200 text-xs">
          <span>Model Confidence:</span>
          <strong className="text-primary-800 font-bold">
            {Math.round(forecast.confidence_score * 100)}%
          </strong>
        </div>
      </div>

      {/* Key Takeaways Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {forecast.key_takeaways.map((takeaway: string, idx: number) => (
          <div
            key={idx}
            className="card p-4 bg-gradient-to-br from-white to-primary-50/40 border-primary-200 text-xs space-y-1.5"
          >
            <span className="font-extrabold text-primary-700 uppercase tracking-wider text-[10px]">
              Projection Insight #{idx + 1}
            </span>
            <p className="text-gray-800 font-medium leading-relaxed">
              {takeaway}
            </p>
          </div>
        ))}
      </div>

      {/* Main Chart Section */}
      <div className="card space-y-6">
        <div className="flex flex-col sm:flex-row justify-between sm:items-center border-b pb-4 gap-4">
          <div>
            <h2 className="text-xl font-bold text-gray-900">
              Longitudinal Forecast Curve
            </h2>
            <p className="text-xs text-gray-500">
              Confidence interval bands illustrate 95% forecast variance
            </p>
          </div>

          {/* Metric Selector Tabs */}
          <div className="flex gap-2 bg-gray-100 p-1 rounded-xl border">
            <button
              onClick={() => setSelectedMetric("alt")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                selectedMetric === "alt"
                  ? "bg-white text-primary-800 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              ALT Enzyme (U/L)
            </button>
            <button
              onClick={() => setSelectedMetric("weight")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                selectedMetric === "weight"
                  ? "bg-white text-primary-800 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              Body Weight (kg)
            </button>
            <button
              onClick={() => setSelectedMetric("score")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                selectedMetric === "score"
                  ? "bg-white text-primary-800 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              Liver Health Score
            </button>
          </div>
        </div>

        {/* Recharts Trajectory Graph */}
        <div className="h-80 w-full pt-4">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={currentChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="date" stroke="#64748b" fontSize={12} />
              <YAxis stroke="#64748b" fontSize={12} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#ffffff",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                }}
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="baseline"
                name="Current Baseline Trend"
                stroke="#94a3b8"
                strokeWidth={2}
                strokeDasharray="5 5"
                dot={{ r: 5 }}
              />
              <Line
                type="monotone"
                dataKey="optimized"
                name="Optimized Protocol Trajectory"
                stroke="#0d9488"
                strokeWidth={3}
                dot={{ r: 6, fill: "#0d9488" }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Mandatory Disclaimer */}
      <div className="rounded-lg bg-amber-50 p-4 border border-amber-200 text-xs text-amber-900">
        <strong>Forecasting Notice: </strong> {forecast.disclaimer}
      </div>
    </div>
  );
}
