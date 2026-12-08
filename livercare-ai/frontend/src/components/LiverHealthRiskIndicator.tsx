"use client";

import React, { useState, useEffect } from "react";
import {
  liverRiskTranslations,
  RiskLanguage,
} from "@/locales/liverHealthRiskTranslations";
import { RiskPredictionResponse } from "@/lib/api";

interface LiverHealthRiskIndicatorProps {
  risk?: RiskPredictionResponse | null;
}

export default function LiverHealthRiskIndicator({
  risk,
}: LiverHealthRiskIndicatorProps) {
  // 1. Language state: English, Tamil, Hindi
  const [lang, setLang] = useState<RiskLanguage>("en");

  // Read saved preference from localStorage if present
  useEffect(() => {
    try {
      const savedLang = localStorage.getItem("liverRiskIndicator_lang");
      if (savedLang === "en" || savedLang === "ta" || savedLang === "hi") {
        setLang(savedLang);
      }
    } catch {
      // ignore
    }
  }, []);

  const handleLanguageChange = (newLang: RiskLanguage) => {
    setLang(newLang);
    try {
      localStorage.setItem("liverRiskIndicator_lang", newLang);
    } catch {
      // ignore
    }
  };

  const t = liverRiskTranslations[lang];

  // 2. Interactive Calculator State
  const [age, setAge] = useState<string>("");
  const [ast, setAst] = useState<string>("");
  const [alt, setAlt] = useState<string>("");
  const [platelets, setPlatelets] = useState<string>("");
  const [calcError, setCalcError] = useState<string | null>(null);
  const [calculatedScore, setCalculatedScore] = useState<number | null>(null);
  const [calculatedTier, setCalculatedTier] = useState<
    "low" | "moderate" | "high" | null
  >(null);

  // Active tab to organize content cleanly on mobile and desktop
  const [activeTab, setActiveTab] = useState<
    "overview" | "factors" | "calculator" | "lifestyle" | "warnings"
  >("overview");

  // Interactive FIB-4 calculation with strict validation
  const handleCalculate = (e: React.FormEvent) => {
    e.preventDefault();
    setCalcError(null);

    const numAge = parseFloat(age.trim());
    const numAst = parseFloat(ast.trim());
    const numAlt = parseFloat(alt.trim());
    const numPlt = parseFloat(platelets.trim());

    // Validate: no empty, negative, or zero values
    if (
      isNaN(numAge) ||
      isNaN(numAst) ||
      isNaN(numAlt) ||
      isNaN(numPlt) ||
      numAge <= 0 ||
      numAst <= 0 ||
      numAlt <= 0 ||
      numPlt <= 0
    ) {
      setCalcError(t.validationError);
      setCalculatedScore(null);
      setCalculatedTier(null);
      return;
    }

    // Formula: (Age x AST) / (Platelets x sqrt(ALT))
    const score = (numAge * numAst) / (numPlt * Math.sqrt(numAlt));
    const roundedScore = Math.round(score * 100) / 100;
    setCalculatedScore(roundedScore);

    // Cutoffs: < 1.3 = Low, 1.3 to 2.67 = Moderate/Uncertain, > 2.67 = High
    if (roundedScore < 1.3) {
      setCalculatedTier("low");
    } else if (roundedScore <= 2.67) {
      setCalculatedTier("moderate");
    } else {
      setCalculatedTier("high");
    }
  };

  const handleReset = () => {
    setAge("");
    setAst("");
    setAlt("");
    setPlatelets("");
    setCalcError(null);
    setCalculatedScore(null);
    setCalculatedTier(null);
  };

  // Font family selector for proper rendering of Tamil and Devanagari
  const fontFamilyStyle =
    lang === "ta"
      ? {
          fontFamily:
            "'Noto Sans Tamil', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        }
      : lang === "hi"
      ? {
          fontFamily:
            "'Noto Sans Devanagari', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        }
      : {
          fontFamily:
            "inherit",
        };

  return (
    <div
      style={fontFamilyStyle}
      className="card border-l-4 border-l-primary-600 space-y-6 shadow-md transition-all"
    >
      {/* External WebFont loader for Noto Sans Tamil and Devanagari */}
      {/* eslint-disable-next-line @next/next/no-page-custom-font */}
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;500;600;700&family=Noto+Sans+Tamil:wght@400;500;600;700&display=swap"
      />

      {/* TOP HEADER: Title & 3-Button Language Switcher */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-gray-100 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary-100 text-primary-800 tracking-wide uppercase">
              {t.badge}
            </span>
            <span className="text-xs text-gray-400">|</span>
            <span className="text-xs text-gray-500 font-medium">FIB-4 Protocol</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 mt-1 tracking-tight">
            {t.sectionTitle}
          </h2>
          <p className="text-sm text-gray-600 mt-1 max-w-2xl leading-relaxed">
            {t.subtitle}
          </p>
        </div>

        {/* 3-Button Language Switcher (English | தமிழ் | हिन्दी) */}
        <div className="bg-gray-100/90 p-1.5 rounded-xl border border-gray-200 flex items-center gap-1 shadow-xs self-stretch md:self-auto justify-center">
          <button
            type="button"
            onClick={() => handleLanguageChange("en")}
            className={`px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-all ${
              lang === "en"
                ? "bg-white text-primary-700 shadow-sm border border-gray-200"
                : "text-gray-600 hover:text-gray-900 hover:bg-gray-200/60"
            }`}
          >
            English
          </button>
          <button
            type="button"
            onClick={() => handleLanguageChange("ta")}
            className={`px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-all ${
              lang === "ta"
                ? "bg-white text-primary-700 shadow-sm border border-gray-200"
                : "text-gray-600 hover:text-gray-900 hover:bg-gray-200/60"
            }`}
          >
            தமிழ்
          </button>
          <button
            type="button"
            onClick={() => handleLanguageChange("hi")}
            className={`px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-all ${
              lang === "hi"
                ? "bg-white text-primary-700 shadow-sm border border-gray-200"
                : "text-gray-600 hover:text-gray-900 hover:bg-gray-200/60"
            }`}
          >
            हिन्दी
          </button>
        </div>
      </div>

      {/* QUICK SECTION NAVIGATION TABS */}
      <div className="flex overflow-x-auto no-scrollbar gap-2 border-b border-gray-100 pb-2">
        <button
          type="button"
          onClick={() => setActiveTab("overview")}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
            activeTab === "overview"
              ? "bg-primary-600 text-white shadow-xs"
              : "bg-gray-100 text-gray-700 hover:bg-gray-200"
          }`}
        >
          📖 {lang === "ta" ? "விளக்கம் & அளவீடுகள்" : lang === "hi" ? "परिचय व स्तर" : "Overview & Levels"}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("calculator")}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
            activeTab === "calculator"
              ? "bg-primary-600 text-white shadow-xs"
              : "bg-gray-100 text-gray-700 hover:bg-gray-200"
          }`}
        >
          🧮 {lang === "ta" ? "FIB-4 கால்குலேட்டர்" : lang === "hi" ? "FIB-4 कैलकुलेटर" : "FIB-4 Calculator"}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("factors")}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
            activeTab === "factors"
              ? "bg-primary-600 text-white shadow-xs"
              : "bg-gray-100 text-gray-700 hover:bg-gray-200"
          }`}
        >
          🔬 {lang === "ta" ? "10 முக்கிய காரணிகள்" : lang === "hi" ? "10 मुख्य कारक" : "10 Key Factors"}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("lifestyle")}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
            activeTab === "lifestyle"
              ? "bg-primary-600 text-white shadow-xs"
              : "bg-gray-100 text-gray-700 hover:bg-gray-200"
          }`}
        >
          🌿 {lang === "ta" ? "அபாயத்தைக் குறைக்க 7 வழிகள்" : lang === "hi" ? "जोखिम घटाने के 7 उपाय" : "7 Ways to Lower Risk"}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("warnings")}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
            activeTab === "warnings"
              ? "bg-red-600 text-white shadow-xs"
              : "bg-red-50 text-red-700 border border-red-200 hover:bg-red-100"
          }`}
        >
          🚨 {lang === "ta" ? "எச்சரிக்கை அறிகுறிகள்" : lang === "hi" ? "चेतावनी लक्षण" : "Warning Signs"}
        </button>
      </div>

      {/* TAB 1: OVERVIEW & RISK LEVELS & FIB-4 FORMULA */}
      {(activeTab === "overview" || activeTab === "calculator") && (
        <div className="space-y-6">
          {/* What it is: Screening tool, not a diagnosis */}
          <div className="bg-gradient-to-r from-blue-50/80 via-indigo-50/60 to-primary-50/80 p-5 rounded-2xl border border-blue-200/80 shadow-xs">
            <div className="flex items-start gap-3">
              <span className="text-2xl mt-0.5">💡</span>
              <div className="space-y-1.5">
                <h3 className="text-base font-bold text-blue-950">
                  {t.whatItIsTitle}
                </h3>
                <p className="text-sm text-blue-900/90 leading-relaxed">
                  {t.whatItIsDesc}
                </p>
                <div className="text-xs text-blue-800/80 font-medium italic pt-1">
                  ✓ {t.whatItIsNote}
                </div>
              </div>
            </div>
          </div>

          {/* Risk Levels (Low - Green, Moderate - Yellow, High - Red) */}
          <div className="space-y-3">
            <div>
              <h3 className="text-base font-bold text-gray-900">
                {t.riskLevelsTitle}
              </h3>
              <p className="text-xs text-gray-500">{t.riskLevelsSubtitle}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Low Risk Card - Green */}
              <div className="rounded-xl border-2 border-green-300 bg-green-50/60 p-4.5 flex flex-col justify-between shadow-xs hover:shadow-sm transition-all">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-green-200 text-green-900">
                      🟢 {t.riskLevels.low.label}
                    </span>
                    <span className="text-xs font-mono font-bold text-green-800 bg-white/80 px-2 py-0.5 rounded border border-green-200">
                      {t.riskLevels.low.range}
                    </span>
                  </div>
                  <p className="text-xs text-green-950 leading-relaxed">
                    {t.riskLevels.low.message}
                  </p>
                </div>
                <div className="mt-3 pt-3 border-t border-green-200/70 text-xs font-semibold text-green-900 flex items-start gap-1.5">
                  <span>👉</span>
                  <span>{t.riskLevels.low.action}</span>
                </div>
              </div>

              {/* Moderate Risk Card - Yellow */}
              <div className="rounded-xl border-2 border-amber-300 bg-amber-50/70 p-4.5 flex flex-col justify-between shadow-xs hover:shadow-sm transition-all">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-200 text-amber-950">
                      🟡 {t.riskLevels.moderate.label}
                    </span>
                    <span className="text-xs font-mono font-bold text-amber-900 bg-white/80 px-2 py-0.5 rounded border border-amber-200">
                      {t.riskLevels.moderate.range}
                    </span>
                  </div>
                  <p className="text-xs text-amber-950 leading-relaxed">
                    {t.riskLevels.moderate.message}
                  </p>
                </div>
                <div className="mt-3 pt-3 border-t border-amber-200/70 text-xs font-semibold text-amber-950 flex items-start gap-1.5">
                  <span>👉</span>
                  <span>{t.riskLevels.moderate.action}</span>
                </div>
              </div>

              {/* High Risk Card - Red */}
              <div className="rounded-xl border-2 border-red-300 bg-red-50/70 p-4.5 flex flex-col justify-between shadow-xs hover:shadow-sm transition-all">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-red-200 text-red-950">
                      🔴 {t.riskLevels.high.label}
                    </span>
                    <span className="text-xs font-mono font-bold text-red-900 bg-white/80 px-2 py-0.5 rounded border border-red-200">
                      {t.riskLevels.high.range}
                    </span>
                  </div>
                  <p className="text-xs text-red-950 leading-relaxed">
                    {t.riskLevels.high.message}
                  </p>
                </div>
                <div className="mt-3 pt-3 border-t border-red-200/70 text-xs font-semibold text-red-950 flex items-start gap-1.5">
                  <span>👉</span>
                  <span>{t.riskLevels.high.action}</span>
                </div>
              </div>
            </div>
          </div>

          {/* FIB-4 Formula Display Card */}
          <div className="rounded-xl border border-gray-200 bg-slate-900 text-white p-5 shadow-xs space-y-3">
            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 border-b border-slate-800 pb-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-teal-400">
                  Clinical Hepatology Standard
                </span>
                <h3 className="text-lg font-bold text-white mt-0.5">
                  {t.fib4Title}
                </h3>
              </div>
              <div className="bg-slate-800/90 text-teal-300 px-3.5 py-1.5 rounded-lg font-mono text-sm font-bold border border-slate-700">
                {t.fib4Formula}
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              {t.fib4Description}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-xs">
              <div className="bg-slate-800/60 p-2.5 rounded-lg border border-emerald-900/40">
                <span className="font-bold text-emerald-400 block mb-0.5">
                  FIB-4 &lt; 1.30
                </span>
                <span className="text-slate-300 text-[11px]">
                  {t.fib4Cutoffs.low}
                </span>
              </div>
              <div className="bg-slate-800/60 p-2.5 rounded-lg border border-amber-900/40">
                <span className="font-bold text-amber-400 block mb-0.5">
                  FIB-4 1.30 – 2.67
                </span>
                <span className="text-slate-300 text-[11px]">
                  {t.fib4Cutoffs.moderate}
                </span>
              </div>
              <div className="bg-slate-800/60 p-2.5 rounded-lg border border-rose-900/40">
                <span className="font-bold text-rose-400 block mb-0.5">
                  FIB-4 &gt; 2.67
                </span>
                <span className="text-slate-300 text-[11px]">
                  {t.fib4Cutoffs.high}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: INTERACTIVE CALCULATOR */}
      {(activeTab === "calculator" || activeTab === "overview") && (
        <div className="rounded-2xl border-2 border-primary-200 bg-white p-5 sm:p-6 shadow-sm space-y-5">
          <div className="border-b border-gray-100 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <span className="text-xs font-bold text-primary-700 uppercase tracking-wider">
                Live Clinical Tool
              </span>
              <h3 className="text-xl font-extrabold text-gray-900 mt-0.5">
                {t.calculatorTitle}
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                {t.calculatorSubtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="text-xs font-medium text-gray-500 hover:text-gray-800 underline self-start sm:self-auto"
            >
              🔄 {t.resetButton}
            </button>
          </div>

          <form onSubmit={handleCalculate} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Age */}
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  {t.ageLabel} <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  step="any"
                  min="1"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  placeholder={t.agePlaceholder}
                  className="input-field text-sm font-semibold"
                />
              </div>

              {/* AST */}
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  {t.astLabel} <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  step="any"
                  min="0.1"
                  value={ast}
                  onChange={(e) => setAst(e.target.value)}
                  placeholder={t.astPlaceholder}
                  className="input-field text-sm font-semibold"
                />
              </div>

              {/* ALT */}
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  {t.altLabel} <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  step="any"
                  min="0.1"
                  value={alt}
                  onChange={(e) => setAlt(e.target.value)}
                  placeholder={t.altPlaceholder}
                  className="input-field text-sm font-semibold"
                />
              </div>

              {/* Platelets */}
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  {t.plateletsLabel} <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  step="any"
                  min="1"
                  value={platelets}
                  onChange={(e) => setPlatelets(e.target.value)}
                  placeholder={t.plateletsPlaceholder}
                  className="input-field text-sm font-semibold"
                />
              </div>
            </div>

            {/* Error Message in selected language */}
            {calcError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 font-semibold flex items-center gap-2 animate-fadeIn">
                <span>⚠️</span>
                <span>{calcError}</span>
              </div>
            )}

            {/* Calculate Button */}
            <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
              <button
                type="submit"
                className="btn-primary w-full sm:w-auto px-6 py-2.5 text-sm font-bold shadow-md hover:shadow-lg"
              >
                📊 {t.calculateButton}
              </button>
              <span className="text-[11px] text-gray-400">
                FIB-4 Formula: (Age × AST) ÷ (Platelets × √ALT)
              </span>
            </div>
          </form>

          {/* DYNAMIC RESULT CARD - Re-evaluates in current language reactively */}
          {calculatedScore !== null && calculatedTier !== null && (
            <div
              className={`mt-4 p-5 rounded-2xl border-2 transition-all animate-fadeIn ${
                calculatedTier === "low"
                  ? "bg-green-50 border-green-400 text-green-950"
                  : calculatedTier === "moderate"
                  ? "bg-amber-50 border-amber-400 text-amber-950"
                  : "bg-red-50 border-red-400 text-red-950"
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-black/10 pb-3">
                <div className="flex items-center gap-3">
                  <span className="text-3xl">
                    {calculatedTier === "low"
                      ? "🟢"
                      : calculatedTier === "moderate"
                      ? "🟡"
                      : "🔴"}
                  </span>
                  <div>
                    <span className="text-xs uppercase font-bold tracking-wider opacity-70">
                      {t.resultTitle}
                    </span>
                    <h4 className="text-xl font-extrabold">
                      {t.riskLevels[calculatedTier].label}
                    </h4>
                  </div>
                </div>

                <div className="flex items-center gap-2 bg-white/90 px-4 py-2 rounded-xl shadow-xs border border-black/5">
                  <span className="text-xs font-semibold text-gray-600">
                    {t.resultScoreLabel}
                  </span>
                  <span className="text-2xl font-black text-gray-900 font-mono">
                    {calculatedScore.toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="pt-3 space-y-2">
                <p className="text-sm font-medium leading-relaxed">
                  {t.riskLevels[calculatedTier].message}
                </p>
                <div className="p-3 bg-white/70 rounded-xl text-xs font-bold flex items-start gap-2 shadow-xs">
                  <span>📌</span>
                  <span>{t.riskLevels[calculatedTier].action}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: 10 ASSESSED FACTORS */}
      {activeTab === "factors" && (
        <div className="space-y-4 animate-fadeIn">
          <div>
            <h3 className="text-lg font-bold text-gray-900">
              {t.factorsTitle}
            </h3>
            <p className="text-xs text-gray-500">{t.factorsSubtitle}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {t.factors.map((factor, idx) => (
              <div
                key={factor.name}
                className="p-4 bg-gray-50/80 rounded-xl border border-gray-200 hover:border-primary-300 hover:bg-white transition-all shadow-2xs space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xl p-1.5 bg-white rounded-lg border border-gray-200 shadow-2xs">
                      {factor.icon}
                    </span>
                    <div>
                      <h4 className="text-sm font-bold text-gray-900">
                        {factor.name}
                      </h4>
                      <span className="text-[11px] text-gray-500 block">
                        {factor.code}
                      </span>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-primary-700 bg-primary-50 px-2 py-0.5 rounded-full border border-primary-100">
                    #{idx + 1}
                  </span>
                </div>
                <p className="text-xs text-gray-600 leading-relaxed pt-1 border-t border-gray-100">
                  {factor.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: 7 WAYS TO LOWER RISK */}
      {activeTab === "lifestyle" && (
        <div className="space-y-4 animate-fadeIn">
          <div>
            <h3 className="text-lg font-bold text-gray-900">
              {t.waysToLowerTitle}
            </h3>
            <p className="text-xs text-gray-500">{t.waysToLowerSubtitle}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {t.waysToLower.map((way, idx) => (
              <div
                key={way.title}
                className="p-4 bg-emerald-50/40 rounded-xl border border-emerald-200/80 flex items-start gap-3 hover:bg-emerald-50/80 transition-all shadow-2xs"
              >
                <span className="text-2xl p-2 bg-white rounded-xl border border-emerald-200 shadow-2xs shrink-0">
                  {way.icon}
                </span>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full">
                      Step {idx + 1}
                    </span>
                    <h4 className="text-sm font-bold text-emerald-950">
                      {way.title}
                    </h4>
                  </div>
                  <p className="text-xs text-emerald-900/90 leading-relaxed">
                    {way.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: URGENT WARNING SIGNS */}
      {activeTab === "warnings" && (
        <div className="space-y-4 animate-fadeIn">
          <div className="bg-red-50 p-4 rounded-xl border border-red-200 text-red-950">
            <div className="flex items-center gap-2 text-red-800 font-bold text-sm mb-1">
              <span>🚨</span>
              <span>{t.warningSignsTitle}</span>
            </div>
            <p className="text-xs text-red-900/90 leading-relaxed">
              {t.warningSignsAlert}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {t.warningSigns.map((sign, idx) => (
              <div
                key={sign.sign}
                className="p-4 bg-rose-50/50 rounded-xl border border-rose-200 hover:bg-rose-50 transition-all shadow-2xs space-y-2"
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-2xl p-1.5 bg-white rounded-lg border border-rose-200 shadow-2xs">
                    {sign.icon}
                  </span>
                  <div>
                    <span className="text-[10px] font-bold text-rose-700 uppercase tracking-wide">
                      Sign #{idx + 1}
                    </span>
                    <h4 className="text-xs font-bold text-rose-950 leading-tight">
                      {sign.sign}
                    </h4>
                  </div>
                </div>
                <p className="text-xs text-rose-900 leading-relaxed pt-1 border-t border-rose-100">
                  {sign.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* AI PROFILE SUMMARY (If patient has existing backend risk data) */}
      {risk && (
        <div className="pt-2 border-t border-gray-100 space-y-3">
          <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2">
            <div>
              <span className="text-[11px] font-bold text-primary-700 uppercase tracking-wider">
                {t.aiOverviewTitle}
              </span>
              <div className="text-xs text-gray-500">
                {t.aiConfidenceLabel}:{" "}
                <strong className="text-gray-800">
                  {Math.round(risk.confidence * 100)}%
                </strong>
              </div>
            </div>
            <span
              className={`px-3 py-1 rounded-full text-xs font-bold border self-start sm:self-auto ${
                risk.prediction === "Low"
                  ? "bg-green-100 text-green-800 border-green-300"
                  : risk.prediction === "Moderate"
                  ? "bg-amber-100 text-amber-800 border-amber-300"
                  : "bg-red-100 text-red-800 border-red-300"
              }`}
            >
              {risk.prediction} Risk Level
            </span>
          </div>

          {risk.explanation && (
            <div className="bg-gray-50 p-3.5 rounded-xl border border-gray-200 text-xs text-gray-700 leading-relaxed">
              <strong className="text-gray-900 block mb-1">
                {t.aiExplanationLabel}:
              </strong>
              {risk.explanation}
            </div>
          )}

          {risk.top_factors && risk.top_factors.length > 0 && (
            <div>
              <span className="text-xs font-bold text-gray-700 block mb-2">
                {t.topFactorsLabel}:
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {risk.top_factors.map((f, i) => (
                  <div
                    key={f.feature}
                    className="p-2.5 bg-white rounded-lg border border-gray-200 text-xs flex justify-between items-center"
                  >
                    <div>
                      <span className="text-gray-500 block text-[11px]">
                        #{i + 1} {f.feature}
                      </span>
                      <span className="font-bold text-gray-800">
                        {f.value}
                      </span>
                    </div>
                    <span className="bg-primary-50 text-primary-700 font-semibold px-2 py-0.5 rounded text-[10px]">
                      {Math.round(f.importance * 100)}% {t.importanceWeightLabel}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* MANDATORY SAFETY MEDICAL DISCLAIMER (Requirement 5) */}
      <div className="rounded-xl bg-amber-50/90 p-4 text-xs text-amber-950 border border-amber-300 shadow-xs flex items-start gap-2.5">
        <span className="text-base leading-none">⚠️</span>
        <div className="space-y-0.5">
          <strong className="font-bold">{t.disclaimerPrefix} </strong>
          <span className="font-semibold text-amber-900">
            {t.disclaimerText}
          </span>
        </div>
      </div>
    </div>
  );
}
