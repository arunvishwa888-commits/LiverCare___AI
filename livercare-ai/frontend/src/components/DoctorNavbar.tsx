"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";

export default function DoctorNavbar() {
  const { user, logout } = useAuth();
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-50 border-b border-indigo-200 bg-white/95 backdrop-blur-md shadow-xs">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          {/* Brand & Physician Portal Badge */}
          <div className="flex items-center gap-4">
            <Link
              href="/doctor/dashboard"
              className="flex items-center gap-2.5 group"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-700 to-blue-600 text-white shadow-xs group-hover:scale-105 transition-transform">
                <span className="text-xl">👨‍⚕️</span>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-lg font-black tracking-tight text-gray-900">
                    LiverCare <span className="text-indigo-600">AI</span>
                  </span>
                  <span className="text-[11px] font-extrabold uppercase tracking-wider bg-indigo-50 text-indigo-700 px-2.5 py-0.5 rounded-full border border-indigo-200">
                    Physician Portal
                  </span>
                </div>
                <p className="text-[10px] text-gray-500 font-medium">
                  Clinical Decision Support & Prescription System
                </p>
              </div>
            </Link>
          </div>

          {/* Physician Navigation Items */}
          <div className="flex items-center gap-2">
            <Link
              href="/doctor/dashboard"
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                pathname === "/doctor/dashboard"
                  ? "bg-indigo-50 text-indigo-800 border border-indigo-200 shadow-xs font-extrabold"
                  : "text-gray-700 hover:text-indigo-700 hover:bg-gray-50"
              }`}
            >
              <span>📋</span>
              <span>Patient Charts</span>
            </Link>

            <Link
              href="/doctor/prescriptions"
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                pathname.startsWith("/doctor/prescriptions")
                  ? "bg-indigo-50 text-indigo-800 border border-indigo-200 shadow-xs font-extrabold"
                  : "text-gray-700 hover:text-indigo-700 hover:bg-gray-50"
              }`}
            >
              <span>💊</span>
              <span>Prescriptions</span>
            </Link>

            <Link
              href="/doctor/medicines"
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                pathname.startsWith("/doctor/medicines")
                  ? "bg-indigo-50 text-indigo-800 border border-indigo-200 shadow-xs font-extrabold"
                  : "text-gray-700 hover:text-indigo-700 hover:bg-gray-50"
              }`}
            >
              <span>📚</span>
              <span>Medicine Library</span>
            </Link>
          </div>

          {/* Doctor Credentials & Session */}
          <div className="flex items-center gap-3">
            <LanguageSwitcher />

            <div className="text-right hidden sm:block border-l border-gray-200 pl-3">
              <p className="text-xs font-bold text-gray-900 leading-tight">
                {user?.full_name || "Dr. Arvind Sharma, MD"}
              </p>
              <p className="text-[10px] text-indigo-700 font-semibold truncate max-w-[240px]">
                {user?.qualification || "MBBS, MD (Hepatology & Internal Medicine), DM"}
              </p>
              {user?.medical_registration_id && (
                <p className="text-[9px] text-gray-400 font-mono">
                  Reg: {user.medical_registration_id}
                </p>
              )}
            </div>

            <button
              onClick={logout}
              className="text-xs font-bold text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100 px-3 py-1.5 rounded-lg border border-red-200 transition-colors"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
