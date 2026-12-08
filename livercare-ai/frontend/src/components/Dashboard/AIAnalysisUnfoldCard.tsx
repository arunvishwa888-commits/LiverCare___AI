"use client";

import React, { useState, useEffect } from "react";
import {
  BrainCircuit,
  Cpu,
  CheckCircle2,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  RotateCw,
  Info,
} from "lucide-react";

interface AIAnalysisProps {
  prediction?: string;
  confidence?: number;
  explanation?: string;
  contributingFactors?: string[];
  recommendations?: string[];
  stage?: string;
}

export default function AIAnalysisUnfoldCard({
  prediction = "MASLD / Early Metabolic Stress",
  confidence = 0.94,
  explanation = "Serum transaminases (ALT 85 U/L, AST 42 U/L) combined with BMI (26.5 kg/m²) indicate early steatotic parenchymal stress without evidence of advanced fibrotic restructuring (FIB-4: 1.12, low risk).",
  contributingFactors = [
    "Elevated ALT (85 U/L) — Primary driver (+35% weight)",
    "BMI 26.5 kg/m² — Mild overweight classification (+20% weight)",
    "Dietary Lipid & Sugar Intake (+15% weight)",
    "Normal Platelet Count (245k/μL) — RxFibrosis rule-out",
  ],
  recommendations = [
    "Repeat Serum LFT Panel in 60 days to monitor transaminase clearance.",
    "Adopt Mediterranean anti-inflammatory nutrition protocol (rich in polyphenols & omega-3s).",
    "Engage in 150–200 mins/week moderate aerobic activity (e.g. brisk walking).",
    "Avoid alcohol and non-prescribed hepatotoxic NSAIDs/supplements.",
  ],
  stage = "MASLD Stage F0-F1",
}: AIAnalysisProps) {
  const [isSimulating, setIsSimulating] = useState(false);
  const [activeStep, setActiveStep] = useState(4); // 0 to 4 (4 = complete)
  const [isExpanded, setIsExpanded] = useState(true);

  const pipelineSteps = [
    { id: 0, label: "Input Data", detail: "Labs, Demographics, Vitals" },
    { id: 1, label: "Feature Analysis", detail: "ALT/AST Delta, FIB-4 Score" },
    { id: 2, label: "AI Model", detail: "DeepRisk ML & AASLD Guideline Engine" },
    { id: 3, label: "Risk Assessment", detail: "Steatosis vs Fibrosis Grading" },
    { id: 4, label: "Explanation", detail: "SHAP Values & Clinical Rationale" },
  ];

  const runPipelineSimulation = () => {
    setIsSimulating(true);
    setActiveStep(0);

    const stepDuration = 550;
    pipelineSteps.forEach((_, idx) => {
      setTimeout(() => {
        setActiveStep(idx);
        if (idx === pipelineSteps.length - 1) {
          setIsSimulating(false);
          setIsExpanded(true);
        }
      }, (idx + 1) * stepDuration);
    });
  };

  return (
    <div className="perspective-1000 w-full">
      <div
        className={`relative overflow-hidden rounded-2xl border transition-all duration-500 preserve-3d ${
          isExpanded
            ? "border-teal-500/30 bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950 text-white shadow-xl shadow-teal-950/30"
            : "border-slate-800 bg-slate-900 text-slate-200 shadow-md"
        }`}
        style={{
          transform: isExpanded ? "rotateX(0deg) translateZ(0px)" : "rotateX(2deg) translateZ(-5px)",
        }}
      >
        {/* Header with 3D Neural Badge & Toggle */}
        <div className="flex items-center justify-between border-b border-slate-800/80 p-5">
          <div className="flex items-center gap-3">
            <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-teal-500 to-cyan-500 text-white shadow-md shadow-teal-500/20">
              <BrainCircuit className="h-5 w-5" />
              {isSimulating && (
                <span className="absolute -top-1 -right-1 flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-teal-500"></span>
                </span>
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-white text-base">AI Liver Diagnostics & Prediction</h3>
                <span className="rounded-full bg-teal-500/20 px-2 py-0.5 text-[11px] font-semibold text-teal-300 border border-teal-500/30">
                  {stage}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                AASLD / EASL Clinical Hepatology Inference Network
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={runPipelineSimulation}
              disabled={isSimulating}
              className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-xs font-semibold text-slate-300 transition-all hover:bg-slate-700 hover:text-white disabled:opacity-50"
              title="Re-run neural network prediction pipeline"
            >
              <RotateCw className={`h-3.5 w-3.5 ${isSimulating ? "animate-spin text-teal-400" : ""}`} />
              <span className="hidden sm:inline">Re-analyze</span>
            </button>
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
              aria-label={isExpanded ? "Collapse prediction card" : "Expand prediction card"}
            >
              {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Neural Network Progression Pipeline */}
        <div className="border-b border-slate-800/80 bg-slate-950/60 px-5 py-3">
          <div className="flex items-center justify-between gap-1 overflow-x-auto">
            {pipelineSteps.map((step, idx) => {
              const isCurrent = activeStep === idx && isSimulating;
              const isPassed = activeStep >= idx;
              return (
                <React.Fragment key={step.id}>
                  <div className="flex flex-col items-center min-w-[72px] text-center">
                    <div
                      className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition-all duration-300 ${
                        isCurrent
                          ? "bg-teal-400 text-slate-950 ring-4 ring-teal-500/30 scale-110"
                          : isPassed
                          ? "bg-teal-600 text-white"
                          : "bg-slate-800 text-slate-500 border border-slate-700"
                      }`}
                    >
                      {isPassed && !isCurrent ? (
                        <CheckCircle2 className="h-4 w-4" />
                      ) : (
                        step.id + 1
                      )}
                    </div>
                    <span
                      className={`mt-1.5 text-[10px] font-semibold transition-colors ${
                        isPassed ? "text-slate-200" : "text-slate-500"
                      }`}
                    >
                      {step.label}
                    </span>
                  </div>
                  {idx < pipelineSteps.length - 1 && (
                    <div
                      className={`h-0.5 flex-1 transition-all duration-500 ${
                        activeStep > idx ? "bg-teal-500" : "bg-slate-800"
                      }`}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* Unfolded 3D Diagnostic Content */}
        {isExpanded && (
          <div className="p-5 space-y-4 animate-fade-in">
            {/* Risk Category & Confidence Meter */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                    Risk Category
                  </span>
                  <AlertTriangle className="h-4 w-4 text-amber-400" />
                </div>
                <div className="mt-1 text-lg font-black text-amber-100">{prediction}</div>
                <p className="mt-0.5 text-[11px] text-amber-200/80">
                  Transaminase elevation without fibrotic stiffness
                </p>
              </div>

              <div className="rounded-xl border border-teal-500/30 bg-teal-500/10 p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-teal-300">
                    Model Confidence
                  </span>
                  <ShieldCheck className="h-4 w-4 text-teal-400" />
                </div>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-2xl font-black text-teal-100">
                    {Math.round(confidence * 100)}%
                  </span>
                  <span className="text-xs text-teal-300">High Statistical Agreement</span>
                </div>
                {/* Confidence Bar */}
                <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-teal-400 to-cyan-400 rounded-full"
                    style={{ width: `${confidence * 100}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Contributing Factors (SHAP Drivers) */}
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <Cpu className="h-3.5 w-3.5 text-teal-400" />
                Key Contributing Risk Drivers (Feature Weights)
              </h4>
              <ul className="mt-2.5 space-y-2 text-xs">
                {contributingFactors.map((factor, idx) => (
                  <li key={idx} className="flex items-center gap-2 text-slate-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-teal-400" />
                    <span>{factor}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Explainable AI Plain-Language Rationale */}
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-cyan-400" />
                Clinical AI Explanation
              </h4>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">
                {explanation}
              </p>
            </div>

            {/* Recommended Next Steps */}
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <ArrowRight className="h-3.5 w-3.5 text-emerald-400" />
                Recommended Clinical Next Steps
              </h4>
              <div className="mt-2.5 space-y-1.5">
                {recommendations.map((rec, idx) => (
                  <div key={idx} className="flex items-start gap-2 text-xs text-slate-300">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{rec}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Mandatory Clinical Disclaimer */}
            <div className="flex items-start gap-2.5 rounded-xl border border-slate-800 bg-slate-950/90 p-3 text-[11px] leading-relaxed text-slate-400">
              <Info className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
              <span>
                <strong>Clinical Notice:</strong> AI-generated information is intended to support health
                monitoring and clinical decision-making. It does not replace professional medical diagnosis
                or treatment. Always consult your attending hepatologist or physician.
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
