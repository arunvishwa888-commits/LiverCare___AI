"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useTranslation } from "@/contexts/LanguageContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import DoctorNavbar from "@/components/DoctorNavbar";
import LiverIcon from "@/components/LiverIcon";
import RealTimeLiverLogo from "@/components/ui/RealTimeLiverLogo";

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const { t } = useTranslation();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [labsDropdown, setLabsDropdown] = useState(false);
  const [lifestyleDropdown, setLifestyleDropdown] = useState(false);
  const [gamesDropdown, setGamesDropdown] = useState(false);
  const [clinicalDropdown, setClinicalDropdown] = useState(false);

  const role = user?.role || "patient";

  if (isAuthenticated && role === "doctor") {
    return <DoctorNavbar />;
  }

  const isCurrent = (path: string) => pathname === path;
  const isSectionActive = (paths: string[]) => paths.some((p) => pathname.startsWith(p));

  return (
    <header className="sticky top-0 z-50 border-b border-gray-200 bg-white/95 backdrop-blur-md shadow-xs">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          {/* Logo & Brand */}
          <Link href={isAuthenticated ? "/dashboard" : "/"} className="flex items-center gap-2.5 group">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-rose-500/10 via-amber-500/10 to-teal-500/10 border border-amber-200/60 shadow-xs group-hover:scale-105 transition-transform p-1">
              <RealTimeLiverLogo healthScore={71.5} alt={85} size={28} className="w-7 h-7" />
            </div>
            <div>
              <span className="text-lg font-black tracking-tight text-gray-900 group-hover:text-primary-700 transition-colors">
                LiverCare <span className="text-primary-600">AI</span>
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          {isAuthenticated ? (
            <div className="hidden items-center gap-1.5 lg:flex">
              {/* 1. Dashboard & Health Risk */}
              <Link
                href="/dashboard"
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  isCurrent("/dashboard")
                    ? "bg-primary-50 text-primary-800 border border-primary-200"
                    : "text-gray-700 hover:text-primary-700 hover:bg-gray-50"
                }`}
              >
                {t("nav.dashboard")}
              </Link>

              <Link
                href="/health-profile"
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  isCurrent("/health-profile")
                    ? "bg-primary-50 text-primary-800 border border-primary-200"
                    : "text-gray-700 hover:text-primary-700 hover:bg-gray-50"
                }`}
              >
                {t("nav.riskProfile")}
              </Link>

              {/* 2. AI Companions: Chat & Voice */}
              <Link
                href="/chat"
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
                  isCurrent("/chat")
                    ? "bg-primary-100 text-primary-900 border border-primary-300 font-extrabold"
                    : "text-primary-700 bg-primary-50/70 hover:bg-primary-100/70"
                }`}
              >
                <span>🤖</span>
                <span>{t("nav.aiAssistant")}</span>
              </Link>

              <Link
                href="/voice"
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
                  isCurrent("/voice")
                    ? "bg-teal-100 text-teal-900 border border-teal-300 font-extrabold"
                    : "text-teal-700 bg-teal-50/70 hover:bg-teal-100/70"
                }`}
              >
                <span>🎙️</span>
                <span>{t("nav.voiceAi")}</span>
              </Link>

              {/* 3. Labs & Diagnostics Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setLabsDropdown(!labsDropdown)}
                  onBlur={() => setTimeout(() => setLabsDropdown(false), 200)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
                    isSectionActive(["/labs", "/analytics/predictive"])
                      ? "bg-blue-50 text-blue-800 border border-blue-200"
                      : "text-gray-700 hover:text-primary-700 hover:bg-gray-50"
                  }`}
                >
                  <span>🔬</span>
                  <span>Labs & Forecasting</span>
                  <span className="text-[10px]">▾</span>
                </button>

                {labsDropdown && (
                  <div className="absolute top-full left-0 mt-1.5 w-52 rounded-xl bg-white p-2 shadow-xl border border-gray-200 z-50 animate-fade-in space-y-1">
                    <Link
                      href="/labs/upload"
                      className="block px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-primary-50 hover:text-primary-800 rounded-lg"
                    >
                      📄 Upload & OCR Lab Report
                    </Link>
                    <Link
                      href="/labs/timeline"
                      className="block px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-primary-50 hover:text-primary-800 rounded-lg"
                    >
                      📈 Biomarker Timeline
                    </Link>
                    <Link
                      href="/analytics/predictive"
                      className="block px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-primary-50 hover:text-primary-800 rounded-lg"
                    >
                      🔮 90-Day Trajectory Forecast
                    </Link>
                  </div>
                )}
              </div>

              {/* 4. Nutrition & Workouts Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setLifestyleDropdown(!lifestyleDropdown)}
                  onBlur={() => setTimeout(() => setLifestyleDropdown(false), 200)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
                    isSectionActive(["/nutrition", "/workouts", "/routine"])
                      ? "bg-green-50 text-green-800 border border-green-200"
                      : "text-gray-700 hover:text-primary-700 hover:bg-gray-50"
                  }`}
                >
                  <span>🥗</span>
                  <span>Lifestyle</span>
                  <span className="text-[10px]">▾</span>
                </button>

                {lifestyleDropdown && (
                  <div className="absolute top-full left-0 mt-1.5 w-48 rounded-xl bg-white p-2 shadow-xl border border-gray-200 z-50 animate-fade-in space-y-1">
                    <Link
                      href="/nutrition/diary"
                      className="block px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-green-50 hover:text-green-800 rounded-lg"
                    >
                      🥗 Food Diary & Photo AI
                    </Link>
                    <Link
                      href="/nutrition/meal-plan"
                      className="block px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-green-50 hover:text-green-800 rounded-lg"
                    >
                      🍽️ Personalized Meal Plan
                    </Link>
                    <Link
                      href="/workouts"
                      className="block px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-green-50 hover:text-green-800 rounded-lg"
                    >
                      🏋️ Workout Planner
                    </Link>
                    <Link
                      href="/routine"
                      className="block px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-green-50 hover:text-green-800 rounded-lg"
                    >
                      ⏰ 24-Hour Daily Routine
                    </Link>
                    <Link
                      href="/prescriptions"
                      className="block px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 hover:text-indigo-900 rounded-lg"
                    >
                      💊 My Prescriptions
                    </Link>
                  </div>
                )}
              </div>

              {/* 5. Games & XP Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setGamesDropdown(!gamesDropdown)}
                  onBlur={() => setTimeout(() => setGamesDropdown(false), 200)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
                    isSectionActive(["/games"])
                      ? "bg-purple-50 text-purple-800 border border-purple-200"
                      : "text-purple-700 hover:bg-purple-50"
                  }`}
                >
                  <span>🎮</span>
                  <span>Games & XP</span>
                  <span className="text-[10px]">▾</span>
                </button>

                {gamesDropdown && (
                  <div className="absolute top-full left-0 mt-1.5 w-48 rounded-xl bg-white p-2 shadow-xl border border-gray-200 z-50 animate-fade-in space-y-1">
                    <Link
                      href="/games"
                      className="block px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-purple-50 hover:text-purple-800 rounded-lg"
                    >
                      🏆 Game Center & Badges
                    </Link>
                    <Link
                      href="/games/plate-builder"
                      className="block px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-purple-50 hover:text-purple-800 rounded-lg"
                    >
                      🍽️ Plate Builder Game
                    </Link>
                    <Link
                      href="/games/quiz"
                      className="block px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-purple-50 hover:text-purple-800 rounded-lg"
                    >
                      🧠 Liver Health Quiz
                    </Link>
                  </div>
                )}
              </div>

              {/* 6. Clinical Reports & Role-Specific Portals */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setClinicalDropdown(!clinicalDropdown)}
                  onBlur={() => setTimeout(() => setClinicalDropdown(false), 200)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
                    isSectionActive(["/reports", "/prescriptions", "/caregiver"])
                      ? "bg-gray-100 text-gray-900 border border-gray-300"
                      : "text-gray-700 hover:text-primary-700 hover:bg-gray-50"
                  }`}
                >
                  <span>📑</span>
                  <span>Portals & Reports</span>
                  <span className="text-[10px]">▾</span>
                </button>

                {clinicalDropdown && (
                  <div className="absolute top-full right-0 mt-1.5 w-52 rounded-xl bg-white p-2 shadow-xl border border-gray-200 z-50 animate-fade-in space-y-1">
                    <Link
                      href="/prescriptions"
                      className="block px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 rounded-lg"
                    >
                      💊 My Prescriptions
                    </Link>
                    <Link
                      href="/reports"
                      className="block px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 hover:text-primary-800 rounded-lg"
                    >
                      📄 Clinical Report Export
                    </Link>
                    {role === "admin" && (
                      <Link
                        href="/doctor/dashboard"
                        className="block px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50 rounded-lg"
                      >
                        👨‍⚕️ Physician Portal View
                      </Link>
                    )}
                    {(role === "caregiver" || role === "admin" || role === "patient") && (
                      <Link
                        href="/caregiver/dashboard"
                        className="block px-3 py-2 text-xs font-semibold text-teal-700 hover:bg-teal-50 rounded-lg"
                      >
                        👨‍👩‍👧 Caregiver Portal View
                      </Link>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="hidden items-center gap-2 md:flex">
              <LanguageSwitcher />
              <Link href="/login" className="btn-secondary text-xs px-4 py-2">
                {t("nav.signIn")}
              </Link>
              <Link href="/patient/register" className="btn-primary text-xs px-4 py-2">
                {t("nav.getStarted")}
              </Link>
            </div>
          )}

          {/* User Profile & Logout / Auth status */}
          {isAuthenticated && (
            <div className="hidden items-center gap-2 lg:flex">
              <LanguageSwitcher />
              <Link
                href="/patient/profile"
                className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-gray-100 border border-transparent hover:border-gray-200 transition-all"
              >
                <div className="h-7 w-7 rounded-lg bg-primary-100 text-primary-800 font-bold flex items-center justify-center text-xs">
                  {user?.full_name?.charAt(0) || "U"}
                </div>
                <div className="text-left">
                  <span className="text-xs font-bold text-gray-900 block leading-tight truncate max-w-[100px]">
                    {user?.full_name}
                  </span>
                  <span className="text-[10px] uppercase font-extrabold tracking-wider text-primary-700 block">
                    {role}
                  </span>
                </div>
              </Link>

              <button
                onClick={logout}
                className="text-xs font-semibold text-gray-500 hover:text-red-600 px-2.5 py-1 rounded-lg hover:bg-red-50 transition-colors"
              >
                {t("nav.logout")}
              </button>
            </div>
          )}

          {/* Mobile hamburger button */}
          <button
            type="button"
            className="inline-flex items-center justify-center rounded-lg p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 lg:hidden"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <span className="sr-only">Open main menu</span>
            <svg
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth="2"
              stroke="currentColor"
            >
              {menuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>

        {/* Mobile menu dropdown */}
        {menuOpen && (
          <div className="border-t border-gray-200 pb-4 pt-3 lg:hidden space-y-3 animate-fade-in">
            {isAuthenticated ? (
              <div className="space-y-3 px-2 text-xs">
                <div className="flex items-center justify-between border-b pb-2 px-2">
                  <div>
                    <p className="font-bold text-gray-900">{user?.full_name}</p>
                    <p className="text-[10px] text-primary-700 font-extrabold uppercase">{role} Account</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <LanguageSwitcher />
                    <button onClick={logout} className="text-red-600 font-bold hover:underline">
                      {t("nav.logout")}
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] uppercase font-bold text-gray-400 px-2 block">Core</span>
                  <Link href="/dashboard" className="block px-2 py-1.5 rounded-lg text-gray-800 font-semibold hover:bg-gray-100" onClick={() => setMenuOpen(false)}>
                    📊 Dashboard
                  </Link>
                  <Link href="/health-profile" className="flex items-center gap-2 px-2 py-1.5 rounded-lg text-gray-800 font-semibold hover:bg-gray-100" onClick={() => setMenuOpen(false)}>
                    <RealTimeLiverLogo healthScore={71.5} alt={85} size={18} className="w-4.5 h-4.5 inline" showStatusDot={false} showPulseRing={false} /> AI Health & Risk
                  </Link>
                  <Link href="/chat" className="block px-2 py-1.5 rounded-lg text-primary-800 font-bold bg-primary-50" onClick={() => setMenuOpen(false)}>
                    🤖 Generative AI Assistant
                  </Link>
                  <Link href="/voice" className="block px-2 py-1.5 rounded-lg text-teal-800 font-bold bg-teal-50" onClick={() => setMenuOpen(false)}>
                    🎙️ Multi-lingual Voice AI
                  </Link>
                </div>

                <div className="space-y-1 border-t pt-2">
                  <span className="text-[10px] uppercase font-bold text-gray-400 px-2 block">Labs & Diagnostics</span>
                  <Link href="/labs/upload" className="block px-2 py-1.5 rounded-lg text-gray-800 font-semibold hover:bg-gray-100" onClick={() => setMenuOpen(false)}>
                    📄 Upload & OCR Lab Report
                  </Link>
                  <Link href="/labs/timeline" className="block px-2 py-1.5 rounded-lg text-gray-800 font-semibold hover:bg-gray-100" onClick={() => setMenuOpen(false)}>
                    📈 Biomarker Timeline
                  </Link>
                  <Link href="/analytics/predictive" className="block px-2 py-1.5 rounded-lg text-gray-800 font-semibold hover:bg-gray-100" onClick={() => setMenuOpen(false)}>
                    🔮 90-Day Trajectory Forecast
                  </Link>
                </div>

                <div className="space-y-1 border-t pt-2">
                  <span className="text-[10px] uppercase font-bold text-gray-400 px-2 block">Nutrition & Fitness</span>
                  <Link href="/nutrition/diary" className="block px-2 py-1.5 rounded-lg text-gray-800 font-semibold hover:bg-gray-100" onClick={() => setMenuOpen(false)}>
                    🥗 Food Diary & Photo AI
                  </Link>
                  <Link href="/nutrition/meal-plan" className="block px-2 py-1.5 rounded-lg text-gray-800 font-semibold hover:bg-gray-100" onClick={() => setMenuOpen(false)}>
                    🍽️ Personalized Meal Plan
                  </Link>
                  <Link href="/workouts" className="block px-2 py-1.5 rounded-lg text-gray-800 font-semibold hover:bg-gray-100" onClick={() => setMenuOpen(false)}>
                    🏋️ Workout Planner
                  </Link>
                  <Link href="/routine" className="block px-2 py-1.5 rounded-lg text-gray-800 font-semibold hover:bg-gray-100" onClick={() => setMenuOpen(false)}>
                    ⏰ 24-Hour Routine Timeline
                  </Link>
                </div>

                <div className="space-y-1 border-t pt-2">
                  <span className="text-[10px] uppercase font-bold text-gray-400 px-2 block">Game Center</span>
                  <Link href="/games" className="block px-2 py-1.5 rounded-lg text-purple-800 font-bold bg-purple-50" onClick={() => setMenuOpen(false)}>
                    🏆 Game Center & Badges
                  </Link>
                  <Link href="/games/plate-builder" className="block px-2 py-1.5 rounded-lg text-gray-800 font-semibold hover:bg-gray-100" onClick={() => setMenuOpen(false)}>
                    🍽️ Plate Builder Game
                  </Link>
                  <Link href="/games/quiz" className="block px-2 py-1.5 rounded-lg text-gray-800 font-semibold hover:bg-gray-100" onClick={() => setMenuOpen(false)}>
                    🧠 Liver Health Quiz
                  </Link>
                </div>

                <div className="space-y-1 border-t pt-2">
                  <span className="text-[10px] uppercase font-bold text-gray-400 px-2 block">Portals & Prescriptions</span>
                  <Link href="/prescriptions" className="block px-2 py-1.5 rounded-lg text-indigo-800 font-bold bg-indigo-50" onClick={() => setMenuOpen(false)}>
                    💊 My Prescriptions
                  </Link>
                  <Link href="/reports" className="block px-2 py-1.5 rounded-lg text-gray-800 font-semibold hover:bg-gray-100" onClick={() => setMenuOpen(false)}>
                    📄 Clinical Health Report
                  </Link>
                  {role === "admin" && (
                    <Link href="/doctor/dashboard" className="block px-2 py-1.5 rounded-lg text-blue-800 font-semibold hover:bg-blue-50" onClick={() => setMenuOpen(false)}>
                      👨‍⚕️ Physician Portal
                    </Link>
                  )}
                  <Link href="/caregiver/dashboard" className="block px-2 py-1.5 rounded-lg text-teal-800 font-semibold hover:bg-teal-50" onClick={() => setMenuOpen(false)}>
                    👨‍👩‍👧 Caregiver Portal
                  </Link>
                  <Link href="/patient/profile" className="block px-2 py-1.5 rounded-lg text-gray-800 font-semibold hover:bg-gray-100" onClick={() => setMenuOpen(false)}>
                    👤 Patient Profile Settings
                  </Link>
                </div>
              </div>
            ) : (
              <div className="space-y-3 px-3 py-2">
                <div className="flex items-center justify-between border-b pb-2">
                  <span className="text-xs font-bold text-gray-500">{t("nav.language")}</span>
                  <LanguageSwitcher />
                </div>
                <Link
                  href="/login"
                  className="block text-center rounded-lg border border-gray-300 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                  onClick={() => setMenuOpen(false)}
                >
                  {t("nav.signIn")}
                </Link>
                <Link
                  href="/patient/register"
                  className="block text-center rounded-lg bg-primary-600 py-2.5 text-sm font-semibold text-white hover:bg-primary-700"
                  onClick={() => setMenuOpen(false)}
                >
                  {t("nav.getStarted")}
                </Link>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
