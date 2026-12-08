"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useTranslation } from "@/contexts/LanguageContext";
import {
  aiAPI,
  FullHealthProfileResponse,
  patientAPI,
  PatientProfile,
  stageAPI,
  StageAssessment,
  StageHistoryItem,
  adherenceAPI,
  TodayDoseItem,
  PatientAdherenceStats,
} from "@/lib/api";
import XPWidget from "@/components/XPWidget";
import LiverIcon from "@/components/LiverIcon";
import RealTimeLiverLogo from "@/components/ui/RealTimeLiverLogo";

// 3D and Sophisticated Medical Components
import LiverViewer3D, { VisualizationMode } from "@/components/ThreeD/LiverViewer3D";
import LabMetricCard, { LabMetric } from "@/components/Dashboard/LabMetricCard";
import AIAnalysisUnfoldCard from "@/components/Dashboard/AIAnalysisUnfoldCard";
import BilirubinWaveformChart from "@/components/Dashboard/BilirubinWaveformChart";
import LiverBuddyPanel from "@/components/Dashboard/LiverBuddyPanel";
import FoodScannerModal from "@/components/Dashboard/FoodScannerModal";
import LiverFitWidget from "@/components/Dashboard/LiverFitWidget";
import DailyMissionsWidget from "@/components/Dashboard/DailyMissionsWidget";
import VoiceAIFloatingWidget from "@/components/Dashboard/VoiceAIFloatingWidget";

import {
  Activity,
  ShieldCheck,
  Wifi,
  WifiOff,
  Sparkles,
  Camera,
  Calendar,
  Layers,
  ChevronRight,
  Info,
  Clock,
  RotateCw,
  X,
  FileText,
  TrendingDown,
  TrendingUp,
} from "lucide-react";

export default function DashboardPage() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const { t, currentLanguage } = useTranslation();
  const router = useRouter();

  const [patient, setPatient] = useState<PatientProfile | null>(null);
  const [aiData, setAiData] = useState<FullHealthProfileResponse | null>(null);
  const [stageAssessment, setStageAssessment] = useState<StageAssessment | null>(null);
  const [stageHistory, setStageHistory] = useState<StageHistoryItem[]>([]);
  const [reassessing, setReassessing] = useState(false);
  const [reassessMsg, setReassessMsg] = useState<string | null>(null);
  const [checkingProfile, setCheckingProfile] = useState(true);

  // Medication Adherence & Today's Doses
  const [todayDoses, setTodayDoses] = useState<TodayDoseItem[]>([]);
  const [adherenceStats, setAdherenceStats] = useState<PatientAdherenceStats | null>(null);
  const [loggingDoseId, setLoggingDoseId] = useState<string | null>(null);
  const [speakingDoseId, setSpeakingDoseId] = useState<string | null>(null);
  const [doseSuccessMsg, setDoseSuccessMsg] = useState<string | null>(null);

  // UI Interactive States
  const [hospitalMode, setHospitalMode] = useState(false); // Low bandwidth / 2D schematic mode
  const [showExplanationModal, setShowExplanationModal] = useState(false);
  const [showFoodScanner, setShowFoodScanner] = useState(false);
  const [historyTab, setHistoryTab] = useState<"labs" | "scores" | "lifestyle" | "predictions">("labs");

  const loadStageData = async (patientId: string) => {
    try {
      let current: StageAssessment;
      try {
        current = await stageAPI.getCurrent(patientId);
      } catch {
        current = await stageAPI.assess(patientId);
      }
      setStageAssessment(current);

      try {
        const historyRes = await stageAPI.getHistory(patientId);
        setStageHistory(historyRes.history || []);
      } catch {
        // history might be empty
      }
    } catch (err) {
      console.warn("Failed to load stage data", err);
    }
  };

  const handleReassess = async () => {
    if (!patient || !patient.id) return;
    setReassessing(true);
    setReassessMsg(null);
    try {
      const res = await stageAPI.reassess(patient.id);
      setStageAssessment(res.assessment);
      const historyRes = await stageAPI.getHistory(patient.id);
      setStageHistory(historyRes.history || []);
      setReassessMsg(res.message);
    } catch (err) {
      console.error(err);
      setReassessMsg("Failed to re-evaluate stage. Please try again.");
    } finally {
      setReassessing(false);
    }
  };

  const loadTodayDoses = async () => {
    try {
      const doses = await adherenceAPI.getTodayDoses();
      setTodayDoses(doses || []);
      const stats = await adherenceAPI.getStats();
      setAdherenceStats(stats || null);
    } catch (err) {
      console.warn("Failed to load today's doses", err);
    }
  };

  const handleMarkDoseTaken = async (dose: TodayDoseItem) => {
    const key = `${dose.prescription_item_id}-${dose.slot}`;
    setLoggingDoseId(key);
    try {
      await adherenceAPI.logDose({
        prescription_item_id: dose.prescription_item_id,
        slot: dose.slot,
        status: "taken",
      });
      setDoseSuccessMsg(`${dose.drug_name} (${dose.slot}) marked as taken!`);
      await loadTodayDoses();
      setTimeout(() => setDoseSuccessMsg(null), 4000);
    } catch (err) {
      console.error("Failed to log dose", err);
      alert("Failed to record dose. Please try again.");
    } finally {
      setLoggingDoseId(null);
    }
  };

  const speakDose = (dose: TodayDoseItem) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      alert("Speech synthesis is not supported on your browser.");
      return;
    }
    const doseKey = `${dose.prescription_item_id}-${dose.slot}`;
    if (speakingDoseId === doseKey) {
      window.speechSynthesis.cancel();
      setSpeakingDoseId(null);
      return;
    }
    window.speechSynthesis.cancel();

    let textToSpeak = "";
    let langCode = "en-US";
    if (currentLanguage === "ta") {
      langCode = "ta-IN";
      textToSpeak = `மருந்து: ${dose.drug_name}, அளவு: ${dose.dosage} (${dose.strength}). உட்கொள்ளும் நேரம்: ${dose.slot}, ${dose.meal_timing || "உணவுக்குப் பின்"}. `;
      if (dose.instructions) textToSpeak += `அறிவுரை: ${dose.instructions}`;
    } else if (currentLanguage === "hi") {
      langCode = "hi-IN";
      textToSpeak = `दवा: ${dose.drug_name}, खुराक: ${dose.dosage} (${dose.strength})। समय: ${dose.slot}, ${dose.meal_timing || "भोजन के बाद"}। `;
      if (dose.instructions) textToSpeak += `निर्देश: ${dose.instructions}`;
    } else {
      langCode = "en-US";
      textToSpeak = `Medication: ${dose.drug_name}, ${dose.strength}. Take ${dose.dosage}, scheduled for ${dose.slot}, ${dose.meal_timing || "after food"}. `;
      if (dose.instructions) textToSpeak += `Instructions: ${dose.instructions}`;
    }

    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    utterance.lang = langCode;
    utterance.rate = 0.9;
    utterance.onstart = () => setSpeakingDoseId(doseKey);
    utterance.onend = () => setSpeakingDoseId(null);
    utterance.onerror = () => setSpeakingDoseId(null);
    window.speechSynthesis.speak(utterance);
  };

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/login");
      return;
    }

    if (isAuthenticated) {
      if (user?.role === "doctor") {
        router.push("/doctor/dashboard");
        return;
      }

      loadTodayDoses();

      patientAPI
        .getProfile()
        .then((res) => {
          setPatient(res);
          if (res.id) {
            loadStageData(res.id);
          }
          return aiAPI.getOverview();
        })
        .then((aiRes) => {
          setAiData(aiRes);
        })
        .catch(() => {
          // Profile or AI not completed yet
        })
        .finally(() => {
          setCheckingProfile(false);
        });
    }
  }, [isAuthenticated, isLoading, router]);

  if (isLoading || checkingProfile) {
    return (
      <div className="flex min-h-[80vh] flex-col items-center justify-center gap-3">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-teal-200 border-t-teal-600" />
        <p className="text-xs font-semibold text-slate-500">
          Clinical visualization environment is loading…
        </p>
      </div>
    );
  }

  if (!isAuthenticated) return null;

  // Clinical Biomarker Cards Data (Synchronized with Patient Demo Profile)
  const LAB_METRICS: LabMetric[] = [
    {
      id: "alt",
      name: "Alanine Aminotransferase",
      shortName: "ALT / SGPT",
      value: 85,
      unit: "U/L",
      minNormal: 7,
      maxNormal: 56,
      category: "elevated",
      delta: "-5 U/L vs Aug",
      clinicalSignificance:
        "Primary indicator of hepatocyte cytosolic stress and early steatohepatitis.",
    },
    {
      id: "ast",
      name: "Aspartate Aminotransferase",
      shortName: "AST / SGOT",
      value: 42,
      unit: "U/L",
      minNormal: 10,
      maxNormal: 40,
      category: "borderline",
      delta: "-2 U/L vs Aug",
      clinicalSignificance:
        "Mitochondrial enzyme; ALT > AST pattern confirms metabolic fatty infiltration over alcoholic etiology.",
    },
    {
      id: "bilirubin",
      name: "Total Serum Bilirubin",
      shortName: "Total Bili",
      value: 1.1,
      unit: "mg/dL",
      minNormal: 0.2,
      maxNormal: 1.2,
      category: "normal",
      delta: "-0.1 vs Jul",
      clinicalSignificance:
        "Biliary excretion and heme clearance are intact; no clinical hyperbilirubinemia.",
    },
    {
      id: "albumin",
      name: "Serum Albumin",
      shortName: "Albumin",
      value: 4.2,
      unit: "g/dL",
      minNormal: 3.5,
      maxNormal: 5.0,
      category: "normal",
      delta: "Stable",
      clinicalSignificance:
        "Reflects intact long-term hepatic biosynthetic capacity and nutritional adequacy.",
    },
    {
      id: "alp",
      name: "Alkaline Phosphatase",
      shortName: "ALP",
      value: 78,
      unit: "U/L",
      minNormal: 44,
      maxNormal: 147,
      category: "normal",
      delta: "Stable",
      clinicalSignificance:
        "Normal biliary canalicular membrane integrity; no cholestatic ductal obstruction.",
    },
  ];

  // Radial Health Score (71.5/100)
  const healthScore = aiData?.scores?.overall_progress?.score || 71.5;
  const healthScorePct = Math.min(Math.max(healthScore, 0), 100);
  const strokeDashoffset = 283 - (283 * healthScorePct) / 100;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-7">
      {/* Gamification Level XP Bar */}
      {patient && <XPWidget />}

      {/* TOP PATIENT CLINICAL HEADER */}
      <header className="rounded-2xl border border-slate-200/80 bg-white/95 p-5 shadow-xs backdrop-blur-md">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          {/* Left: Identity & Metadata */}
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-rose-50/80 via-amber-50/60 to-teal-50/80 border border-amber-200/80 shadow-md p-2">
              <RealTimeLiverLogo healthScore={healthScore} alt={85} ast={42} size={40} className="w-10 h-10" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900">
                  {patient?.name || user?.full_name || "Demo Patient"}
                </h1>
                <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-800 border border-amber-200">
                  Needs Attention
                </span>
                <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-bold text-teal-800 border border-teal-200">
                  MASLD Stage F0-F1
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Patient ID: <span className="font-mono font-semibold text-slate-700">{patient?.id?.slice(0, 8) || "PT-2026"}</span> • Age: {patient?.age || 45} yrs • Gender: {patient?.gender || "Male"} • BMI: <span className="font-semibold text-slate-700">{patient?.bmi || 26.5} kg/m²</span> • Diet: {patient?.diet_type || "Non-Vegetarian"}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                <span className="flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-slate-400" />
                  Last Analysis: Sep 16, 2026 • 18:30 IST
                </span>
                <span>•</span>
                <span className="flex items-center gap-1 text-teal-700 font-medium">
                  <ShieldCheck className="h-3.5 w-3.5 text-teal-600" />
                  256-bit Encrypted Clinical Enclave
                </span>
              </div>
            </div>
          </div>

          {/* Right: Circular Health Score & Hospital Mode Toggle */}
          <div className="flex flex-wrap items-center gap-5">
            {/* Radial Liver Health Score (78 / 100) */}
            <div className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50/40 px-4 py-2.5 shadow-2xs">
              <div className="relative flex h-14 w-14 items-center justify-center">
                <svg className="h-14 w-14 -rotate-90 transform" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r="45"
                    fill="transparent"
                    stroke="#fef3c7"
                    strokeWidth="8"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="45"
                    fill="transparent"
                    stroke="#f59e0b"
                    strokeWidth="8"
                    strokeDasharray="283"
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                    className="transition-all duration-1000 ease-out"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-base font-black text-slate-900 leading-none">
                    {healthScore}
                  </span>
                  <span className="text-[9px] font-semibold text-slate-500 leading-none">/100</span>
                </div>
              </div>

              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                    Liver Health Score
                  </span>
                </div>
                <div className="text-xs font-extrabold text-amber-700 mt-0.5">
                  Needs Attention
                </div>
                <button
                  onClick={() => setShowExplanationModal(true)}
                  className="mt-1 text-[11px] font-bold text-teal-700 hover:text-teal-800 hover:underline flex items-center gap-0.5"
                >
                  <Info className="h-3 w-3" />
                  View Explanation
                </button>
              </div>
            </div>

            {/* Hospital Network Mode Toggle */}
            <button
              onClick={() => setHospitalMode(!hospitalMode)}
              className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition-all ${
                hospitalMode
                  ? "border-indigo-300 bg-indigo-50 text-indigo-800"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
              title="Toggle between WebGL 3D Visualization and 2D Medical Schematic"
            >
              {hospitalMode ? (
                <>
                  <WifiOff className="h-4 w-4 text-indigo-600" />
                  <span>2D Schematic Mode</span>
                </>
              ) : (
                <>
                  <Wifi className="h-4 w-4 text-teal-600" />
                  <span>3D High-Perf Mode</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Incomplete profile warning if needed */}
      {!patient && (
        <div className="rounded-xl bg-amber-50 p-6 border border-amber-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-amber-900">
              Complete Your Clinical Profile Setup
            </h3>
            <p className="mt-1 text-xs text-amber-800">
              Personalized AI predictions and 3D organ mapping require baseline laboratory markers.
            </p>
          </div>
          <Link
            href="/patient/register"
            className="btn-primary text-xs whitespace-nowrap bg-amber-600 hover:bg-amber-700"
          >
            Start Setup Wizard →
          </Link>
        </div>
      )}

      {/* MAIN 3-COLUMN CLINICAL DASHBOARD LAYOUT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Patient Summary, 9 Health Scores, Animated Lab Metrics (Cols 1-3) */}
        <div className="lg:col-span-3 space-y-5">
          {/* Clinical Biomarkers Header */}
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
              <Activity className="h-4 w-4 text-teal-600" />
              Serum Biomarkers (LFTs)
            </h3>
            <Link
              href="/labs/timeline"
              className="text-xs font-bold text-teal-600 hover:underline"
            >
              View Labs →
            </Link>
          </div>

          {/* 5 Fluid Lab Metric Cards */}
          <div className="space-y-3">
            {LAB_METRICS.map((metric, idx) => (
              <LabMetricCard key={metric.id} metric={metric} delay={idx * 150} />
            ))}
          </div>

          {/* 9 Health Scores Preview Card */}
          {aiData && (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  9 Health Scores Preview
                </span>
                <Link
                  href="/health-profile"
                  className="text-[11px] font-bold text-teal-600 hover:underline"
                >
                  All Scores →
                </Link>
              </div>
              <div className="mt-3 space-y-2 text-xs">
                {Object.entries(aiData.scores).slice(0, 4).map(([key, val]) => (
                  <div key={key} className="flex items-center justify-between">
                    <span className="text-slate-600 capitalize">
                      {key.replace(/_/g, " ")}
                    </span>
                    <span className="font-mono font-bold text-slate-900">
                      {val.score} <span className="text-[10px] text-slate-400 font-normal">/100</span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Quick Fitness Routine Card */}
          <LiverFitWidget />
        </div>

        {/* CENTER COLUMN: Central 3D Interactive Liver Chamber (Cols 4-8) */}
        <div className="lg:col-span-5 space-y-5">
          <div className="relative">
            {/* Quick Action Over-Chamber Bar */}
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Primary Anatomical Focal Point
                </span>
              </div>
              <button
                onClick={() => setShowFoodScanner(true)}
                className="flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800 hover:bg-teal-100 transition-colors shadow-2xs"
              >
                <Camera className="h-3.5 w-3.5 text-teal-600" />
                <span>AI Food Scanner</span>
              </button>
            </div>

            {/* Central 3D Liver Experience */}
            <LiverViewer3D
              healthScore={healthScore}
              altValue={85}
              astValue={42}
              condition="MASLD Stage F0-F1"
            />
          </div>

          {/* 3D Bilirubin Waveform Chart */}
          <BilirubinWaveformChart />
        </div>

        {/* RIGHT COLUMN: AI Analysis Unfold Card, LiverBuddy, Missions (Cols 9-12) */}
        <div className="lg:col-span-4 space-y-5">
          {/* AI Diagnostic 3D Unfolding Card */}
          <AIAnalysisUnfoldCard
            prediction={aiData?.risk?.prediction || "MASLD / Early Metabolic Stress"}
            confidence={aiData?.risk?.confidence || 0.94}
            explanation={
              aiData?.risk?.explanation ||
              "Serum transaminases (ALT 85 U/L) combined with BMI (26.5 kg/m²) indicate early steatotic parenchymal stress without evidence of advanced fibrotic restructuring (FIB-4: 1.12, low risk)."
            }
            stage="MASLD Stage F0-F1"
          />

          {/* LiverBuddy Clinical Daily Companion */}
          <LiverBuddyPanel
            initialWater={1.8}
            waterGoal={2.5}
            initialSteps={6420}
            stepsGoal={8000}
            sleepHours={7.2}
            streakDays={5}
          />

          {/* Daily Missions & Gamification */}
          <DailyMissionsWidget />
        </div>
      </div>

      {/* BOTTOM SECTION: Longitudinal History Timeline & Medication Adherence */}
      <div className="space-y-6 pt-4 border-t border-slate-200">
        {/* Section 20 & 21: Prescriptions & Medication Adherence Tracker */}
        {todayDoses.length > 0 && (
          <div id="medication-adherence-card" className="card bg-white border border-gray-200 shadow-sm p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 text-2xl border border-indigo-200">
                  💊
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold text-gray-900">{t("prescriptions.todayDoses")}</h2>
                    <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 font-semibold border border-indigo-200">
                      {adherenceStats ? `${Math.round(adherenceStats.adherence_rate_7d)}% 7d Adherence` : "Live Sync"}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {t("prescriptions.adherenceNotice")}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="text-right">
                  <span className="text-xs font-semibold text-gray-600">
                    {todayDoses.filter((d) => d.is_taken).length} / {todayDoses.length} {t("prescriptions.doseTaken")}
                  </span>
                  <div className="w-32 bg-gray-100 rounded-full h-2 mt-1 overflow-hidden">
                    <div
                      className="bg-indigo-600 h-2 rounded-full transition-all duration-300"
                      style={{
                        width: `${(todayDoses.filter((d) => d.is_taken).length / (todayDoses.length || 1)) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {doseSuccessMsg && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center justify-between">
                <span>✓ {doseSuccessMsg}</span>
                <button onClick={() => setDoseSuccessMsg(null)} className="font-bold text-emerald-600">✕</button>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {todayDoses.map((dose) => {
                const doseKey = `${dose.prescription_item_id}-${dose.slot}`;
                const isLogging = loggingDoseId === doseKey;
                const isSpeaking = speakingDoseId === doseKey;

                return (
                  <div
                    key={doseKey}
                    className={`rounded-xl border p-4 transition-all duration-200 ${
                      dose.is_taken
                        ? "bg-emerald-50/50 border-emerald-200 shadow-2xs"
                        : "bg-white border-gray-200 shadow-xs hover:border-indigo-200"
                    }`}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-800 border border-gray-200 capitalize">
                        <span>⏰</span>
                        <span>{dose.slot}</span>
                      </span>

                      <button
                        onClick={() => speakDose(dose)}
                        title="Listen aloud"
                        className={`text-xs px-2 py-1 rounded-md flex items-center gap-1 transition-colors ${
                          isSpeaking
                            ? "bg-indigo-600 text-white animate-pulse"
                            : "bg-gray-100 hover:bg-indigo-50 text-gray-600 hover:text-indigo-600"
                        }`}
                      >
                        <span>🔊</span>
                        <span>{isSpeaking ? "..." : "Listen"}</span>
                      </button>
                    </div>

                    <h3 className="font-bold text-gray-900 text-sm">
                      {dose.drug_name}
                    </h3>
                    {dose.generic_name && (
                      <p className="text-xs text-gray-500 italic">
                        {dose.generic_name}
                      </p>
                    )}

                    <div className="mt-2 text-xs text-gray-600 space-y-0.5">
                      <div>
                        <span className="text-gray-400">Dosage: </span>
                        <span className="font-semibold text-gray-800">
                          {dose.dosage} ({dose.strength})
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-400">Freq: </span>
                        <span>{dose.frequency}</span>
                      </div>
                      {dose.instructions && (
                        <div className="mt-1.5 p-1.5 bg-gray-50 rounded text-[11px] text-gray-600 border border-gray-100">
                          {dose.instructions}
                        </div>
                      )}
                    </div>

                    <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between">
                      {dose.is_taken ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-100 px-3 py-1 rounded-lg">
                          <span>✓</span>
                          <span>{t("prescriptions.doseTaken")}</span>
                        </span>
                      ) : (
                        <button
                          onClick={() => handleMarkDoseTaken(dose)}
                          disabled={isLogging}
                          className="btn-primary text-xs w-full py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold flex items-center justify-center gap-1.5 shadow-sm transition-all"
                        >
                          {isLogging ? (
                            <div className="h-3 w-3 animate-spin rounded-full border-2 border-white border-t-transparent" />
                          ) : (
                            <>
                              <span>✓</span>
                              <span>{t("prescriptions.markTaken")}</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Longitudinal Medical History Timeline */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                <Calendar className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Longitudinal Clinical History</h3>
                <p className="text-xs text-slate-500">
                  Chronological progression of laboratory panels, risk models, and clinical interventions
                </p>
              </div>
            </div>

            {/* History Category Selector */}
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-semibold">
              {(
                [
                  { key: "labs", label: "Lab History" },
                  { key: "scores", label: "Health Scores" },
                  { key: "lifestyle", label: "Lifestyle" },
                  { key: "predictions", label: "AI Predictions" },
                ] as { key: any; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setHistoryTab(tab.key)}
                  className={`rounded-md px-2.5 py-1 transition-all ${
                    historyTab === tab.key
                      ? "bg-white text-slate-900 shadow-xs font-bold"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Timeline Entries */}
          <div className="mt-4 space-y-3">
            <div className="flex items-start gap-4 rounded-xl border border-slate-100 bg-slate-50/60 p-3.5 text-xs">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-100 text-teal-700 font-bold shrink-0">
                SEP
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-slate-900">Comprehensive LFT & Lipid Panel Analyzed</h4>
                  <span className="text-[11px] text-slate-400">Sep 16, 2026</span>
                </div>
                <p className="mt-0.5 text-slate-600">
                  ALT recorded at 85 U/L (improved from 90 U/L). Bilirubin stable at 1.1 mg/dL. OCR confidence 96%.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4 rounded-xl border border-slate-100 bg-slate-50/60 p-3.5 text-xs">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-700 font-bold shrink-0">
                AUG
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-slate-900">Liver Health Score Recomputed</h4>
                  <span className="text-[11px] text-slate-400">Aug 20, 2026</span>
                </div>
                <p className="mt-0.5 text-slate-600">
                  Score shifted from 74 to 78 (+4 pts) following 3 weeks of adherence to Mediterranean diet plan.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4 rounded-xl border border-slate-100 bg-slate-50/60 p-3.5 text-xs">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700 font-bold shrink-0">
                JUL
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-slate-900">Clinical Consultation & Dietary Orders</h4>
                  <span className="text-[11px] text-slate-400">Jul 12, 2026</span>
                </div>
                <p className="mt-0.5 text-slate-600">
                  Prescription initiated for Ursodeoxycholic Acid 300mg and Vitamin E 400 IU. Target hydration set to 2.5L.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Liver Stage Assessment Card */}
        {stageAssessment && (
          <div className="card bg-white border border-gray-200 shadow-sm p-6 space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-100 pb-5">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-teal-700 text-2xl border border-teal-200">
                  🩺
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-bold text-gray-900">{t("stage.title")}</h2>
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${stageAssessment.care_level_badge}`}>
                      Care Level {stageAssessment.care_level}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {t("stage.subtitle")}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleReassess}
                  disabled={reassessing}
                  className="btn-secondary text-xs px-3 py-1.5 flex items-center gap-1.5 hover:bg-gray-100 border border-gray-300 rounded-lg font-medium transition-colors"
                  title="Re-run stage evaluation on latest clinical labs"
                >
                  {reassessing ? (
                    <>
                      <div className="h-3 w-3 animate-spin rounded-full border-2 border-gray-500 border-t-transparent" />
                      <span>{t("stage.reassessing")}</span>
                    </>
                  ) : (
                    <>
                      <span>🔄</span>
                      <span>{t("stage.reassessBtn")}</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {reassessMsg && (
              <div className="bg-blue-50 border border-blue-200 text-blue-800 text-xs p-3 rounded-lg flex items-center justify-between">
                <span>ℹ️ {reassessMsg}</span>
                <button onClick={() => setReassessMsg(null)} className="text-blue-600 font-bold ml-2">✕</button>
              </div>
            )}

            {/* Stage Core Attributes Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t("stage.diseaseState")}
                </span>
                <div className="text-base font-bold text-gray-900 mt-1">
                  {stageAssessment.disease_state}
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  {stageAssessment.steatosis_status}
                </p>
              </div>

              <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t("stage.fibrosisRisk")}
                </span>
                <div className="flex items-center gap-2 mt-1">
                  <span className={`text-base font-bold ${
                    stageAssessment.fibrosis_risk.toLowerCase().includes("high")
                      ? "text-red-700"
                      : stageAssessment.fibrosis_risk.toLowerCase().includes("indet")
                      ? "text-amber-700"
                      : "text-emerald-700"
                  }`}>
                    {stageAssessment.fibrosis_risk}
                  </span>
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  FIB-4: {stageAssessment.fib4_score ?? "—"}
                </p>
              </div>

              <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t("stage.progressionRisk")}
                </span>
                <div className="text-base font-bold text-gray-900 mt-1">
                  {stageAssessment.care_level_title}
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Metabolic Stress: {stageAssessment.steatosis_status}
                </p>
              </div>

              <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Clinical Care Level
                </span>
                <div className="text-base font-bold text-teal-700 mt-1">
                  Level {stageAssessment.care_level}
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  {stageAssessment.care_level_summary}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* FLOATING VOICE AI WIDGET */}
      <VoiceAIFloatingWidget />

      {/* AI FOOD SCANNER MODAL */}
      <FoodScannerModal
        isOpen={showFoodScanner}
        onClose={() => setShowFoodScanner(false)}
      />

      {/* HEALTH SCORE EXPLAINABILITY MODAL */}
      {showExplanationModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm animate-fade-in">
          <div className="relative w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-800 font-bold">
                  78
                </span>
                <h3 className="font-bold text-slate-900 text-base">
                  Explainable AI: Health Score 78 / 100
                </h3>
              </div>
              <button
                onClick={() => setShowExplanationModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs text-slate-600 leading-relaxed">
              <p>
                Your score of <strong>78/100 ("Needs Attention")</strong> is computed via a multi-variate
                SHAP regression model analyzing your latest serum biomarkers and lifestyle factors:
              </p>

              <div className="rounded-xl bg-slate-50 p-3 space-y-2 border border-slate-100">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-slate-800">ALT Transaminase (85 U/L)</span>
                  <span className="font-bold text-amber-700">-14 points</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-medium text-slate-800">Body Mass Index (26.5 kg/m²)</span>
                  <span className="font-bold text-amber-700">-5 points</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-medium text-slate-800">Normal Albumin & Bilirubin</span>
                  <span className="font-bold text-emerald-700">+8 points</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-medium text-slate-800">Low FIB-4 Fibrosis Score (1.12)</span>
                  <span className="font-bold text-emerald-700">+6 points</span>
                </div>
              </div>

              <p className="text-[11px] text-slate-500">
                <strong>Clinical Takeaway:</strong> Your liver is functioning with intact protein synthesis, but
                elevated transaminases reflect active parenchymal metabolic stress. Reaching a score of &ge;85 is achievable within 60–90 days through your personalized nutrition and walking plan.
              </p>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                onClick={() => setShowExplanationModal(false)}
                className="rounded-lg bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700 shadow-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
