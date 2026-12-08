"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { clinicalAPI } from "@/lib/api";
import { useTranslation } from "@/contexts/LanguageContext";

export default function CaregiverDashboardPage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const { t } = useTranslation();

  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/login");
      return;
    }

    if (isAuthenticated) {
      clinicalAPI
        .getCaregiverView()
        .then((res) => {
          setData(res);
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

  if (!data) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center">
        <div className="card space-y-4">
          <div className="text-4xl">👨‍👩‍👧</div>
          <h2 className="text-xl font-bold text-gray-800">{t("caregiver.unavailableTitle")}</h2>
          <p className="text-sm text-gray-600">
            {t("caregiver.unavailableDesc")}
          </p>
          <Link href="/dashboard" className="btn-primary text-sm inline-flex">
            {t("caregiver.returnDashboard")}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-3xl">👨‍👩‍👧</span>
            <h1 className="text-3xl font-black text-gray-900">
              {t("caregiver.title")}
            </h1>
          </div>
          <p className="mt-1 text-sm text-gray-600">
            {t("caregiver.monitoringFor")} <strong className="text-primary-800">{data.patient_name}</strong>
          </p>
        </div>
      </div>

      {/* Wellness Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="card p-6 bg-gradient-to-br from-teal-50 to-primary-50 border-primary-200 text-center space-y-1">
          <span className="text-xs font-bold uppercase tracking-wider text-primary-700">
            {t("caregiver.dailyWellness")}
          </span>
          <div className="text-4xl font-extrabold text-primary-900">
            {data.today_adherence.overall_wellness_score}
            <span className="text-sm font-normal text-gray-500">/100</span>
          </div>
          <p className="text-xs text-primary-800 mt-1">{t("caregiver.healthyAdherence")}</p>
        </div>

        <div className="card p-6 text-center space-y-1">
          <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
            {t("caregiver.hydrationTarget")}
          </span>
          <div className="text-3xl font-bold text-gray-900">
            {data.today_adherence.water_intake_goal}
          </div>
          <p className="text-xs text-gray-400">{t("caregiver.dailyWaterIntake")}</p>
        </div>

        <div className="card p-6 text-center space-y-1">
          <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
            {t("caregiver.sleepTarget")}
          </span>
          <div className="text-3xl font-bold text-gray-900">
            {data.today_adherence.sleep_goal}
          </div>
          <p className="text-xs text-gray-400">{t("caregiver.sleepGoalDesc")}</p>
        </div>
      </div>

      {/* Routine & Medications Checklist */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="card space-y-4">
          <h3 className="text-base font-bold text-gray-900 border-b pb-2">
            {t("caregiver.medicationsTracker")}
          </h3>
          <div className="p-4 bg-gray-50 rounded-xl border text-xs">
            <span className="font-semibold text-gray-500 block">{t("caregiver.medicationSchedule")}</span>
            <p className="text-gray-900 font-bold text-sm mt-1">
              {data.today_adherence.medications_scheduled}
            </p>
          </div>
        </div>

        <div className="card space-y-4">
          <h3 className="text-base font-bold text-gray-900 border-b pb-2">
            {t("caregiver.emergencyContact")}
          </h3>
          <div className="p-4 bg-red-50/60 rounded-xl border border-red-200 text-xs">
            <span className="font-semibold text-red-700 block">{t("caregiver.primaryContact")}</span>
            <p className="text-red-950 font-bold text-sm mt-1">
              {data.emergency_contact}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
