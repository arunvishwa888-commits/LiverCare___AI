"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import {
  aiAPI,
  FullHealthProfileResponse,
  HealthScoresResponse,
  RiskPredictionResponse,
} from "@/lib/api";

export default function HealthProfilePage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const router = useRouter();

  const [data, setData] = useState<FullHealthProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/login");
      return;
    }

    if (isAuthenticated) {
      aiAPI
        .getOverview()
        .then((res) => {
          setData(res);
          setLoading(false);
        })
        .catch((err) => {
          setError(
            err.response?.data?.detail ||
              "Could not load AI Health Profile. Ensure your patient profile is registered."
          );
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

  if (error || !data) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center">
        <div className="card space-y-4">
          <div className="text-4xl">⚠️</div>
          <h2 className="text-xl font-bold text-gray-800">
            Health Profile Unavailable
          </h2>
          <p className="text-sm text-gray-600">
            {error || "Complete your profile to generate AI health scores."}
          </p>
          <Link
            href="/patient/register"
            className="btn-primary text-sm inline-flex"
          >
            Complete Setup Wizard →
          </Link>
        </div>
      </div>
    );
  }

  const { scores, risk } = data;

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-green-600 bg-green-50 border-green-200";
    if (score >= 60) return "text-blue-600 bg-blue-50 border-blue-200";
    if (score >= 40) return "text-amber-600 bg-amber-50 border-amber-200";
    return "text-red-600 bg-red-50 border-red-200";
  };

  const getRiskBadge = (pred: string) => {
    if (pred === "Low")
      return "bg-green-100 text-green-800 border-green-300";
    if (pred === "Moderate")
      return "bg-amber-100 text-amber-800 border-amber-300";
    return "bg-red-100 text-red-800 border-red-300";
  };

  const scoreItems = [
    { label: "Overall Progress", data: scores.overall_progress, icon: "🎯", weight: "25%" },
    { label: "Liver Health", data: scores.liver_health, icon: "🫁", weight: "25%" },
    { label: "Lifestyle Score", data: scores.lifestyle, icon: "🌿", weight: "15%" },
    { label: "Nutrition Score", data: scores.nutrition, icon: "🥗", weight: "15%" },
    { label: "Exercise Score", data: scores.exercise, icon: "🏋️", weight: "10%" },
    { label: "Hydration Score", data: scores.hydration, icon: "💧", weight: "5%" },
    { label: "Sleep Score", data: scores.sleep, icon: "🌙", weight: "10%" },
    { label: "Medication Adherence", data: scores.medication_adherence, icon: "💊", weight: "5%" },
    { label: "Lab Trend Score", data: scores.lab_trend, icon: "📊", weight: "15%" },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            AI Liver Health Profile & Risk Indicator
          </h1>
          <p className="mt-1 text-sm text-gray-600">
            Transparent scoring and explainable machine learning risk analysis.
          </p>
        </div>
        <Link href="/labs/upload" className="btn-secondary text-sm">
          + Upload Lab Report for Higher Precision
        </Link>
      </div>

      {/* SECTION 1: Explainable Risk Indicator Card */}
      <div className="card border-l-4 border-l-primary-600 space-y-6">
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 border-b pb-4">
          <div>
            <span className="text-xs uppercase tracking-wider text-gray-500 font-bold">
              Predictive Decision Support
            </span>
            <h2 className="text-2xl font-bold text-gray-900 mt-0.5">
              Liver Health Risk Indicator
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <span className="text-xs text-gray-500 block">AI Confidence</span>
              <span className="text-sm font-bold text-primary-700">
                {Math.round(risk.confidence * 100)}%
              </span>
            </div>
            <span
              className={`px-4 py-1.5 rounded-full text-base font-bold border ${getRiskBadge(
                risk.prediction
              )}`}
            >
              {risk.prediction} Risk
            </span>
          </div>
        </div>

        {/* Plain Language Explanation */}
        <div className="bg-primary-50/50 p-4 rounded-xl border border-primary-100">
          <h3 className="text-sm font-bold text-primary-900 mb-1">
            💡 Clinical Context & Plain-Language Explanation:
          </h3>
          <p className="text-sm text-primary-950 leading-relaxed">
            {risk.explanation}
          </p>
        </div>

        {/* Top Contributing Feature Importances */}
        <div>
          <h3 className="text-sm font-bold text-gray-800 uppercase tracking-wider mb-3">
            Top Contributing Risk Factors (Feature Importance Breakdown)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {risk.top_factors.map((factor, idx) => (
              <div
                key={factor.feature}
                className="p-3 bg-gray-50 rounded-lg border border-gray-200 text-xs flex justify-between items-center"
              >
                <div>
                  <span className="text-gray-500 block">
                    #{idx + 1} {factor.feature}
                  </span>
                  <span className="font-bold text-gray-800 text-sm">
                    Current: {factor.value}
                  </span>
                </div>
                <span className="bg-primary-100 text-primary-800 font-semibold px-2 py-0.5 rounded text-[11px]">
                  {Math.round(factor.importance * 100)}% weight
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Risk Probability Distribution */}
        {risk.probabilities && (
          <div className="pt-2">
            <span className="text-xs font-semibold text-gray-500 block mb-2">
              Model Probability Distribution across Risk Categories:
            </span>
            <div className="flex h-3 w-full rounded-full overflow-hidden bg-gray-200">
              <div
                style={{ width: `${(risk.probabilities["Low"] || 0) * 100}%` }}
                className="bg-green-500"
                title={`Low: ${Math.round((risk.probabilities["Low"] || 0) * 100)}%`}
              />
              <div
                style={{
                  width: `${(risk.probabilities["Moderate"] || 0) * 100}%`,
                }}
                className="bg-amber-500"
                title={`Moderate: ${Math.round((risk.probabilities["Moderate"] || 0) * 100)}%`}
              />
              <div
                style={{
                  width: `${(risk.probabilities["Elevated"] || 0) * 100}%`,
                }}
                className="bg-red-500"
                title={`Elevated: ${Math.round((risk.probabilities["Elevated"] || 0) * 100)}%`}
              />
            </div>
            <div className="flex justify-between text-[11px] text-gray-500 mt-1">
              <span>Low: {Math.round((risk.probabilities["Low"] || 0) * 100)}%</span>
              <span>
                Moderate: {Math.round((risk.probabilities["Moderate"] || 0) * 100)}%
              </span>
              <span>
                Elevated: {Math.round((risk.probabilities["Elevated"] || 0) * 100)}%
              </span>
            </div>
          </div>
        )}

        {/* Non-Negotiable Medical Disclaimer */}
        <div className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900 border border-amber-200">
          <strong>⚠️ Disclaimer: </strong>
          {risk.disclaimer}
        </div>
      </div>

      {/* SECTION 2: 9 Transparent Health Scores & Explanations */}
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold text-gray-900">
            Health Domain Scores (0 – 100)
          </h2>
          <span className="text-xs text-gray-500">
            Click into each domain to view contributing habits
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {scoreItems.map((item) => (
            <div
              key={item.label}
              className="card flex flex-col justify-between space-y-4 hover:shadow-md transition-shadow"
            >
              <div>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-2xl">{item.icon}</span>
                  <span
                    className={`text-xl font-extrabold px-3 py-1 rounded-lg border ${getScoreColor(
                      item.data.score
                    )}`}
                  >
                    {item.data.score}
                    <span className="text-xs font-normal opacity-70">/100</span>
                  </span>
                </div>

                <h3 className="font-bold text-gray-900 text-base">
                  {item.label}
                </h3>

                {/* Progress bar */}
                <div className="w-full bg-gray-200 h-2 rounded-full mt-2 overflow-hidden">
                  <div
                    className="h-full bg-primary-600 rounded-full transition-all duration-500"
                    style={{ width: `${item.data.score}%` }}
                  />
                </div>
              </div>

              {/* Explainable factors */}
              <div className="pt-2 border-t border-gray-100">
                <span className="text-[11px] uppercase font-bold text-gray-400 block mb-1">
                  Why this score?
                </span>
                <ul className="text-xs text-gray-600 space-y-1">
                  {item.data.factors.map((factor, fIdx) => (
                    <li key={fIdx} className="flex items-start gap-1.5">
                      <span className="text-primary-600 mt-0.5">•</span>
                      <span>{factor}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
