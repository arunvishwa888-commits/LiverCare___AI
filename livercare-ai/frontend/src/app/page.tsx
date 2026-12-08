"use client";

import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import { useTranslation } from "@/contexts/LanguageContext";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import LiverIcon from "@/components/LiverIcon";

export default function Home() {
  const { isAuthenticated, isLoading } = useAuth();
  const { t } = useTranslation();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.push("/dashboard");
    }
  }, [isAuthenticated, isLoading, router]);

  if (isLoading) {
    return (
      <div className="flex min-h-[80vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
      </div>
    );
  }

  const HOW_IT_WORKS = [
    {
      step: "01",
      title: t("landing.step1Title"),
      desc: t("landing.step1Desc"),
      icon: "📋",
    },
    {
      step: "02",
      title: t("landing.step2Title"),
      desc: t("landing.step2Desc"),
      icon: <LiverIcon className="w-8 h-8" />,
    },
    {
      step: "03",
      title: t("landing.step3Title"),
      desc: t("landing.step3Desc"),
      icon: "🥗",
    },
    {
      step: "04",
      title: t("landing.step4Title"),
      desc: t("landing.step4Desc"),
      icon: "🎮",
    },
  ];

  const WORKING_FEATURES = [
    {
      icon: <LiverIcon className="w-8 h-8" />,
      title: "9-Domain AI Health Scoring",
      desc: "Transparent scores across liver enzymes, lifestyle, nutrition, hydration, and sleep with explainable factor breakdowns.",
      tag: "Explainable ML",
    },
    {
      icon: "🔬",
      title: "Lab Report OCR & Timeline",
      desc: "Automated extraction of ALT, AST, Bilirubin, and Platelets with multi-report longitudinal Recharts trend graphs.",
      tag: "Longitudinal Tracking",
    },
    {
      icon: "🥗",
      title: "Personalized Nutrition & Food AI",
      desc: "Cuisine-specific meal planning, verified macronutrient lookup, and instant food photo recognition with calorie ranges.",
      tag: "Dietary Support",
    },
    {
      icon: "🏋️",
      title: "Adaptive Workouts & 24h Routine",
      desc: "Gym and home routines with joint/liver safety overrides, plus a synchronized 24-hour hydration, meals, and sleep timeline.",
      tag: "Clinical Safety",
    },
    {
      icon: "🎮",
      title: "Gamified Learning & Plate Builder",
      desc: "Interactive Healthy Plate Builder, clinical Liver Health Quiz, 6 player mastery tiers, and achievement badges.",
      tag: "Decoupled XP",
    },
    {
      icon: "👨‍⚕️",
      title: "Doctor & Caregiver Portals",
      desc: "Dedicated read-only physician dashboard, consultation notes, caregiver adherence monitoring, and one-click PDF reports.",
      tag: "Clinical Integration",
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-gray-900 selection:bg-primary-500 selection:text-white">
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden border-b border-gray-200 bg-gradient-to-b from-teal-50/60 via-white to-slate-50 py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            {/* Clinical Badge */}
            <div className="inline-flex items-center gap-2 rounded-full border border-primary-200 bg-primary-50/80 px-3.5 py-1.5 text-xs font-bold text-primary-900 shadow-2xs">
              <span className="flex h-2 w-2 rounded-full bg-primary-600 animate-pulse" />
              <span>{t("landing.badge")}</span>
            </div>

            {/* Main Headline */}
            <h1 className="mt-6 text-3xl font-black tracking-tight text-gray-900 sm:text-5xl sm:leading-[1.15]">
              {t("landing.heroTitle")} —{" "}
              <span className="text-primary-700">{t("landing.heroHighlight")}</span>
            </h1>

            {/* Sub-headline */}
            <p className="mt-5 text-base sm:text-lg text-gray-600 leading-relaxed font-normal">
              {t("landing.heroSubtitle")}
            </p>

            {/* CTAs */}
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                href="/patient/register"
                className="btn-primary px-7 py-3.5 text-sm font-bold shadow-md hover:shadow-lg transition-all"
              >
                {t("landing.getStarted")}
              </Link>
              <Link
                href="/login"
                className="btn-secondary px-7 py-3.5 text-sm font-bold"
              >
                {t("landing.signIn")}
              </Link>
            </div>

            {/* Accurate Product & Compliance Points */}
            <div className="mt-10 flex flex-wrap items-center gap-y-2 gap-x-6 text-xs text-gray-500 font-medium">
              <div className="flex items-center gap-1.5">
                <span className="text-primary-600 font-bold">✓</span>
                <span>Informed by publicly available clinical guidance — not clinically certified</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-primary-600 font-bold">✓</span>
                <span>Explainable AI — every score comes with a plain-language reason</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-primary-600 font-bold">✓</span>
                <span>Non-diagnostic, education-first design</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. HOW IT WORKS */}
      <section className="py-16 sm:py-20 border-b border-gray-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <span className="text-xs font-extrabold uppercase tracking-widest text-primary-700">
              {t("landing.howItWorksTitle")}
            </span>
            <h2 className="mt-2 text-2xl sm:text-3xl font-black text-gray-900">
              {t("landing.howItWorksTitle")}
            </h2>
            <p className="mt-2 text-sm text-gray-600">
              {t("landing.howItWorksSubtitle")}
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {HOW_IT_WORKS.map((item) => (
              <div
                key={item.step}
                className="relative rounded-2xl border border-gray-200 bg-slate-50/50 p-6 transition-all hover:border-primary-300 hover:shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="text-3xl">{item.icon}</span>
                  <span className="text-xs font-black text-primary-700 bg-primary-50 px-2.5 py-1 rounded-md border border-primary-200">
                    Step {item.step}
                  </span>
                </div>
                <h3 className="mt-5 text-base font-bold text-gray-900">
                  {item.title}
                </h3>
                <p className="mt-2 text-xs text-gray-600 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. FEATURE HIGHLIGHTS */}
      <section className="py-16 sm:py-20 bg-slate-50 border-b border-gray-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <span className="text-xs font-extrabold uppercase tracking-widest text-primary-700">
              Verified Capabilities
            </span>
            <h2 className="mt-2 text-2xl sm:text-3xl font-black text-gray-900">
              Core Subsystems & Clinical Tools
            </h2>
            <p className="mt-2 text-sm text-gray-600">
              Explore the working features built to support your daily metabolic health and lifestyle adjustments.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {WORKING_FEATURES.map((feat) => (
              <div
                key={feat.title}
                className="card flex flex-col justify-between hover:shadow-md hover:border-primary-300 transition-all bg-white"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-3xl">{feat.icon}</span>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-primary-800 bg-primary-50 px-2 py-0.5 rounded border border-primary-200">
                      {feat.tag}
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-bold text-gray-900">
                    {feat.title}
                  </h3>
                  <p className="mt-2 text-xs text-gray-600 leading-relaxed">
                    {feat.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. PROMINENT TRUST & SAFETY SECTION */}
      <section className="py-14 sm:py-16 bg-gradient-to-br from-teal-900 via-primary-950 to-slate-950 text-white">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl border border-teal-500/30 bg-white/5 p-8 sm:p-12 shadow-2xl backdrop-blur-xs space-y-6">
            <div className="flex items-center gap-3">
              <span className="text-3xl">🛡️</span>
              <div>
                <span className="text-xs font-extrabold uppercase tracking-widest text-teal-300">
                  Clinical Integrity & Safety Notice
                </span>
                <h2 className="text-xl sm:text-2xl font-bold text-white">
                  Built for Education & Transparent Support
                </h2>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-400/30 text-amber-200 text-sm leading-relaxed font-medium">
              &ldquo;{t("landing.disclaimerText")}&rdquo;
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 text-xs text-teal-100">
              <div className="p-3 bg-white/5 rounded-xl border border-white/10 space-y-1">
                <span className="font-bold text-white block">No Medical Diagnoses</span>
                <p className="text-teal-200/80">
                  Outputs represent lifestyle indicators and educational estimates, never definitive clinical diagnoses.
                </p>
              </div>

              <div className="p-3 bg-white/5 rounded-xl border border-white/10 space-y-1">
                <span className="font-bold text-white block">No Auto-Prescribing</span>
                <p className="text-teal-200/80">
                  We never prescribe pharmaceuticals or modify medication dosages.
                </p>
              </div>

              <div className="p-3 bg-white/5 rounded-xl border border-white/10 space-y-1">
                <span className="font-bold text-white block">Decoupled Game Rewards</span>
                <p className="text-teal-200/80">
                  Game XP and badges are strictly motivational rewards and never alter clinical risk scores.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. FINAL CALL TO ACTION */}
      <section className="py-16 sm:py-20 bg-white text-center border-b border-gray-200">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 space-y-6">
          <h2 className="text-2xl sm:text-3xl font-black text-gray-900">
            Start Your Liver Health Journey Today
          </h2>
          <p className="text-sm text-gray-600 max-w-xl mx-auto leading-relaxed">
            Create an account to complete your health profile, upload your lab reports, and access personalized AI insights.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <Link
              href="/patient/register"
              className="btn-primary px-8 py-3 text-sm font-bold shadow-sm"
            >
              Get Started
            </Link>
            <Link
              href="/login"
              className="btn-secondary px-8 py-3 text-sm font-bold"
            >
              Log In
            </Link>
          </div>
        </div>
      </section>

      {/* 6. FOOTER */}
      <footer className="bg-slate-100 py-10 text-xs text-gray-500">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <LiverIcon className="w-5 h-5" />
            <span className="font-bold text-gray-800">LiverCare AI</span>
            <span className="text-gray-400">|</span>
            <span>Educational Lifestyle Decision Support</span>
          </div>

          <div className="flex items-center gap-6">
            <span className="hover:text-gray-800 cursor-pointer">About</span>
            <span className="hover:text-gray-800 cursor-pointer">Clinical Guidelines</span>
            <span className="hover:text-gray-800 cursor-pointer">Privacy Policy</span>
            <span className="hover:text-gray-800 cursor-pointer">Terms of Service</span>
            <span className="hover:text-gray-800 cursor-pointer">Contact</span>
          </div>
        </div>
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-4 text-center sm:text-left text-[11px] text-gray-400">
          © 2026 LiverCare AI. All rights reserved. Designed for hepatology education and metabolic habit formation.
        </div>
      </footer>
    </div>
  );
}
