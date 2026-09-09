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
} from "@/lib/api";
import XPWidget from "@/components/XPWidget";

export default function DashboardPage() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const { t } = useTranslation();
  const router = useRouter();
  const [patient, setPatient] = useState<PatientProfile | null>(null);
  const [aiData, setAiData] = useState<FullHealthProfileResponse | null>(null);
  const [checkingProfile, setCheckingProfile] = useState(true);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/login");
      return;
    }

    if (isAuthenticated) {
      patientAPI
        .getProfile()
        .then((res) => {
          setPatient(res);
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
      <div className="flex min-h-[80vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
      </div>
    );
  }

  if (!isAuthenticated) return null;

  const FEATURE_CARDS = [
    {
      icon: "🤖",
      title: "Generative AI Assistant (RAG)",
      desc: "Ask clinical questions grounded in AASLD/EASL guidelines and your live biomarkers.",
      color: "bg-teal-50 text-teal-600",
      href: "/chat",
      active: true,
    },
    {
      icon: "🫁",
      title: "AI Health & Risk Profile",
      desc: "View 9 explainable health scores, confidence breakdown, and ML risk indicators.",
      color: "bg-red-50 text-red-600",
      href: "/health-profile",
      active: true,
    },
    {
      icon: "📋",
      title: "Lab Reports & OCR",
      desc: "Upload blood tests/LFTs, run OCR extraction, and track longitudinal trends.",
      color: "bg-blue-50 text-blue-600",
      href: "/labs/timeline",
      active: true,
    },
    {
      icon: "🥗",
      title: "Nutrition & Food AI",
      desc: "Personalized liver-supportive meal plans, food photo recognition, and daily diary.",
      color: "bg-green-50 text-green-600",
      href: "/nutrition/diary",
      active: true,
    },
    {
      icon: "🏋️",
      title: "Workout Planner",
      desc: "Gym and home workout plans tailored to fitness level and clinical restrictions.",
      color: "bg-orange-50 text-orange-600",
      href: "/workouts",
      active: true,
    },
    {
      icon: "⏰",
      title: "24-Hour Daily Routine",
      desc: "Synchronized daily timeline merging hydration, meals, meds, and restorative sleep.",
      color: "bg-indigo-50 text-indigo-600",
      href: "/routine",
      active: true,
    },
    {
      icon: "🎮",
      title: "Healthy Plate Game & XP",
      desc: "Play Healthy Plate Builder & Quiz, earn game XP, unlock mastery badges, and level up.",
      color: "bg-purple-50 text-purple-600",
      href: "/games",
      active: true,
    },
    {
      icon: "🎙️",
      title: "Multi-lingual Voice AI",
      desc: "Talk to your assistant in English, தமிழ், or हिंदी to log meals and ask questions.",
      color: "bg-teal-50 text-teal-700",
      href: "/voice",
      active: true,
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Gamification XP Bar */}
      {patient && <XPWidget />}

      {/* Top Welcome & Summary Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
            {t("dashboard.welcome")}, {user?.full_name}! 👋
          </h1>
          <p className="mt-1 text-gray-600">
            {t("dashboard.subtitle")}
          </p>
        </div>

        {patient ? (
          <div className="flex items-center gap-3 bg-white p-3 rounded-xl border shadow-sm text-sm">
            <span className="text-2xl">👤</span>
            <div>
              <p className="font-semibold text-gray-900">{patient.name}</p>
              <p className="text-xs text-gray-500">
                BMI: {patient.bmi} kg/m² • {patient.diet_type}
              </p>
            </div>
            <Link
              href="/patient/profile"
              className="ml-2 text-xs text-primary-600 font-semibold hover:underline"
            >
              Edit
            </Link>
          </div>
        ) : (
          <Link
            href="/patient/register"
            className="btn-primary text-sm bg-amber-600 hover:bg-amber-700 animate-pulse"
          >
            ⚠️ Complete Health Profile Setup
          </Link>
        )}
      </div>

      {/* Incomplete profile warning */}
      {!patient && (
        <div className="rounded-xl bg-amber-50 p-6 border border-amber-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold text-amber-900">
              Personalized AI Features Require Your Patient Profile
            </h3>
            <p className="mt-1 text-sm text-amber-800">
              Complete the 5-step registration wizard to unlock custom nutrition plans, workout recommendations, and explainable liver risk scoring.
            </p>
          </div>
          <Link
            href="/patient/register"
            className="btn-primary text-sm whitespace-nowrap bg-amber-600 hover:bg-amber-700"
          >
            Start Setup Wizard →
          </Link>
        </div>
      )}

      {/* Quick AI Summary Widget (When AI data is available) */}
      {aiData && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* Overall Health Score */}
          <div className="card bg-gradient-to-br from-teal-500 to-teal-700 text-white flex justify-between items-center p-5 shadow-sm">
            <div>
              <span className="text-xs text-teal-100 uppercase tracking-wider font-semibold">
                Overall Progress
              </span>
              <div className="text-3xl font-extrabold mt-1">
                {aiData.scores.overall_progress.score}
                <span className="text-sm font-normal text-teal-200">/100</span>
              </div>
              <p className="text-xs text-teal-100 mt-1 line-clamp-1">
                {aiData.scores.overall_progress.factors[0] || "Active health tracking"}
              </p>
            </div>
            <span className="text-4xl opacity-80">🎯</span>
          </div>

          {/* AI Risk Indicator */}
          <div className="card bg-white border-l-4 border-l-primary-600 flex justify-between items-center p-5 shadow-sm">
            <div>
              <span className="text-xs text-gray-500 uppercase tracking-wider font-semibold">
                Estimated Risk Indicator
              </span>
              <div className="text-2xl font-extrabold text-gray-900 mt-1 flex items-center gap-2">
                <span>{aiData.risk.prediction}</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-primary-100 text-primary-800 font-semibold">
                  {Math.round(aiData.risk.confidence * 100)}% conf
                </span>
              </div>
              <p className="text-xs text-gray-500 mt-1 line-clamp-1">
                {aiData.risk.explanation}
              </p>
            </div>
            <Link
              href="/health-profile"
              className="text-primary-600 text-xs font-semibold hover:underline"
            >
              View →
            </Link>
          </div>

          {/* AI Health Assistant */}
          <div className="card bg-white flex justify-between items-center p-5 shadow-sm border-l-4 border-l-teal-500">
            <div>
              <span className="text-xs text-gray-500 uppercase tracking-wider font-semibold">
                Generative RAG AI
              </span>
              <div className="text-base font-bold text-gray-900 mt-1">
                Clinical Health Assistant
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Grounded in AASLD & EASL
              </p>
            </div>
            <Link href="/chat" className="btn-primary text-xs py-1.5 px-3 bg-gradient-to-r from-primary-600 to-teal-600">
              💬 Chat →
            </Link>
          </div>

          {/* Voice AI Shortcut */}
          <div className="card bg-white flex justify-between items-center p-5 shadow-sm border-l-4 border-l-teal-600">
            <div>
              <span className="text-xs text-gray-500 uppercase tracking-wider font-semibold">
                Multi-lingual Voice AI
              </span>
              <div className="text-base font-bold text-gray-900 mt-1">
                Hands-Free Voice
              </div>
              <p className="text-xs text-gray-500 mt-1">
                English • தமிழ் • हिंदी
              </p>
            </div>
            <Link href="/voice" className="btn-primary text-xs py-1.5 px-3 bg-gradient-to-r from-teal-600 to-primary-600">
              🎙️ Speak →
            </Link>
          </div>
        </div>
      )}

      {/* Feature Grid */}
      <div className="space-y-4">
        <h2 className="text-xl font-bold text-gray-900">
          {t("dashboard.featuresTitle")}
        </h2>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURE_CARDS.map((card) => {
            const cardBody = (
              <div className="card group relative transition-all hover:shadow-md cursor-pointer border-primary-200 hover:border-primary-400">
                <span className="absolute right-4 top-4 rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-800">
                  Active
                </span>

                <div
                  className={`inline-flex h-12 w-12 items-center justify-center rounded-lg text-2xl ${card.color}`}
                >
                  {card.icon}
                </div>
                <h3 className="mt-4 text-base font-semibold text-gray-900">
                  {card.title}
                </h3>
                <p className="mt-2 text-xs text-gray-600 leading-relaxed">
                  {card.desc}
                </p>
              </div>
            );

            return (
              <Link key={card.title} href={card.href}>
                {cardBody}
              </Link>
            );
          })}
        </div>
      </div>

      {/* Mandatory Disclaimer */}
      <div className="rounded-lg bg-primary-50 p-4 border border-primary-100">
        <p className="text-center text-xs text-primary-900">
          <strong>Medical Notice: </strong> LiverCare AI provides educational
          information, lifestyle support, monitoring, and AI-assisted decision
          support. It does not replace a qualified healthcare professional.
        </p>
      </div>
    </div>
  );
}
