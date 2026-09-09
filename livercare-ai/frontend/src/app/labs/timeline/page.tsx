"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { labAPI, LabReportResponse, LabTrendItem } from "@/lib/api";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

export default function LabTimelinePage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const router = useRouter();

  const [reports, setReports] = useState<LabReportResponse[]>([]);
  const [trends, setTrends] = useState<LabTrendItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedParam, setSelectedParam] = useState<string>("ALT");

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/login");
      return;
    }

    if (isAuthenticated) {
      labAPI
        .getHistory()
        .then((res) => {
          setReports(res.reports);
          setTrends(res.trends);
          setLoading(false);
        })
        .catch(() => {
          setLoading(false);
        });
    }
  }, [isAuthenticated, authLoading, router]);

  if (authLoading || loading) {
    return (
      <div className="flex min-h-[80vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
      </div>
    );
  }

  // Build chart data for selected parameter across reports
  const chartData = reports
    .filter(
      (r) =>
        r.extracted_values &&
        r.extracted_values[selectedParam] &&
        !isNaN(Number(r.extracted_values[selectedParam].value))
    )
    .map((r) => ({
      date: new Date(r.report_date).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "2-digit",
      }),
      value: Number(r.extracted_values[selectedParam].value),
      unit: r.extracted_values[selectedParam].unit,
    }));

  // Collect all unique parameter names across all reports
  const allParams = Array.from(
    new Set(
      reports.flatMap((r) =>
        r.extracted_values ? Object.keys(r.extracted_values) : []
      )
    )
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Medical Timeline</h1>
          <p className="mt-1 text-sm text-gray-600">
            Track liver biomarker progression and delta trends across your lab
            reports.
          </p>
        </div>
        <Link href="/labs/upload" className="btn-primary text-sm">
          + Upload New Lab Report
        </Link>
      </div>

      {reports.length === 0 ? (
        <div className="card text-center py-12">
          <div className="text-5xl mb-3">📋</div>
          <h2 className="text-xl font-bold text-gray-800">
            No Lab Reports Uploaded Yet
          </h2>
          <p className="text-sm text-gray-600 mt-2 max-w-md mx-auto">
            Upload your Liver Function Test (LFT) or Blood Report to visualize
            biomarker trends and enable clinical risk scoring.
          </p>
          <Link
            href="/labs/upload"
            className="btn-primary mt-6 text-sm inline-flex"
          >
            Upload First Report
          </Link>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Section 1: Recent Trend Deltas (Previous → Current) */}
          {trends.length > 0 && (
            <div>
              <h2 className="text-lg font-bold text-gray-900 mb-4">
                Biomarker Trend Deltas (Latest vs Previous)
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {trends.map((trend) => {
                  const isImproved =
                    trend.parameter === "Albumin"
                      ? trend.direction === "increased"
                      : trend.direction === "decreased";

                  return (
                    <div
                      key={trend.parameter}
                      className={`card cursor-pointer transition-all ${
                        selectedParam === trend.parameter
                          ? "border-primary-500 ring-2 ring-primary-200"
                          : ""
                      }`}
                      onClick={() => setSelectedParam(trend.parameter)}
                    >
                      <div className="flex justify-between items-start">
                        <span className="font-semibold text-gray-800 text-sm">
                          {trend.parameter}
                        </span>
                        <span
                          className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                            trend.direction === "unchanged"
                              ? "bg-gray-100 text-gray-700"
                              : isImproved
                              ? "bg-green-100 text-green-800"
                              : "bg-red-100 text-red-800"
                          }`}
                        >
                          {trend.direction === "increased" && "▲ "}
                          {trend.direction === "decreased" && "▼ "}
                          {trend.direction}
                        </span>
                      </div>

                      <div className="mt-3 flex items-baseline gap-2">
                        <span className="text-gray-400 text-sm line-through">
                          {trend.previous_value}
                        </span>
                        <span className="text-gray-400 text-xs">→</span>
                        <span className="text-2xl font-bold text-gray-900">
                          {trend.current_value}
                        </span>
                        <span className="text-xs text-gray-500">
                          {trend.unit}
                        </span>
                      </div>

                      {trend.delta !== undefined && trend.delta !== null && (
                        <p className="text-xs text-gray-500 mt-1">
                          Delta: {trend.delta > 0 ? `+${trend.delta}` : trend.delta}{" "}
                          {trend.unit}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Section 2: Recharts Trend Graph */}
          <div className="card space-y-4">
            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 border-b pb-3">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  Biomarker Trend Chart: {selectedParam}
                </h2>
                <p className="text-xs text-gray-500">
                  Select any parameter to view longitudinal history
                </p>
              </div>

              <select
                className="input-field text-xs py-1.5 w-auto"
                value={selectedParam}
                onChange={(e) => setSelectedParam(e.target.value)}
              >
                {allParams.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            {chartData.length > 0 ? (
              <div className="h-72 w-full pt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="date" stroke="#64748b" fontSize={12} />
                    <YAxis stroke="#64748b" fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#ffffff",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                      }}
                      formatter={(val: any) => [
                        `${val} ${chartData[0]?.unit || ""}`,
                        selectedParam,
                      ]}
                    />
                    <Line
                      type="monotone"
                      dataKey="value"
                      stroke="#0d9488"
                      strokeWidth={3}
                      dot={{ r: 6, fill: "#0d9488" }}
                      activeDot={{ r: 8 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="text-sm text-gray-500 italic py-8 text-center">
                Not enough historical data points for {selectedParam}.
              </p>
            )}
          </div>

          {/* Section 3: Historical Lab Reports Table */}
          <div className="card space-y-4">
            <h2 className="text-lg font-bold text-gray-900 border-b pb-2">
              All Uploaded Lab Reports ({reports.length})
            </h2>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead>
                  <tr className="bg-gray-50 text-left text-xs font-semibold text-gray-500">
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-3">Type</th>
                    <th className="py-2.5 px-3">Extracted Parameters</th>
                    <th className="py-2.5 px-3">OCR Confidence</th>
                    <th className="py-2.5 px-3">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {reports.map((report) => (
                    <tr key={report.id}>
                      <td className="py-3 px-3 font-semibold text-gray-900">
                        {new Date(report.report_date).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-3">
                        <span className="rounded bg-primary-50 px-2 py-0.5 text-xs font-medium text-primary-700">
                          {report.report_type}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-xs text-gray-600">
                        {Object.keys(report.extracted_values || {}).join(", ") ||
                          "None"}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`text-xs font-semibold px-2 py-0.5 rounded ${
                            report.extraction_confidence >= 0.8
                              ? "bg-green-100 text-green-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {Math.round(report.extraction_confidence * 100)}%
                        </span>
                      </td>
                      <td className="py-3 px-3 text-xs text-gray-500">
                        {report.notes || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
