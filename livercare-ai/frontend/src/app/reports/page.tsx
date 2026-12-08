"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { clinicalAPI } from "@/lib/api";
import { useTranslation } from "@/contexts/LanguageContext";
import LiverIcon from "@/components/LiverIcon";

export default function ClinicalReportPage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const { t } = useTranslation();

  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/login");
      return;
    }

    if (isAuthenticated) {
      clinicalAPI
        .getReport()
        .then((res) => {
          setReport(res);
          setLoading(false);
        })
        .catch(() => setLoading(false));
    }
  }, [isAuthenticated, authLoading, router]);

  const handlePrint = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  if (authLoading || loading) {
    return (
      <div className="flex min-h-[80vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
      </div>
    );
  }

  if (!report) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center">
        <div className="card space-y-4">
          <div className="text-4xl">📄</div>
          <h2 className="text-xl font-bold text-gray-800">{t("reports.unavailableTitle")}</h2>
          <p className="text-sm text-gray-600">
            {t("reports.unavailableDesc")}
          </p>
          <Link href="/patient/register" className="btn-primary text-sm inline-flex">
            {t("reports.completeReg")}
          </Link>
        </div>
      </div>
    );
  }

  const {
    report_id,
    generated_at,
    patient_demographics,
    biomarker_status,
    ai_risk_evaluation,
    lifestyle_adherence,
    clinician_signoff_section,
  } = report;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8 space-y-8 print:p-0 print:max-w-full">
      {/* Top Action Bar (hidden when printing) */}
      <div className="flex justify-between items-center print:hidden border-b pb-4">
        <Link href="/dashboard" className="btn-secondary text-xs">
          {t("reports.backToDashboard")}
        </Link>
        <button
          onClick={handlePrint}
          className="btn-primary text-xs bg-gray-900 hover:bg-black flex items-center gap-1.5"
        >
          <span>🖨️</span>
          <span>{t("reports.printExport")}</span>
        </button>
      </div>

      {/* FORMAL CLINICAL REPORT SHEET */}
      <div className="bg-white p-8 sm:p-12 rounded-2xl border border-gray-300 shadow-sm print:shadow-none print:border-none space-y-8">
        {/* Document Header */}
        <div className="flex justify-between items-start border-b-2 border-primary-900 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <LiverIcon className="w-8 h-8" />
              <h1 className="text-2xl font-black text-gray-900 tracking-tight">
                {t("reports.title")}
              </h1>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              {t("reports.subtitle")}
            </p>
          </div>

          <div className="text-right text-xs">
            <span className="font-bold text-gray-900 block">{report_id}</span>
            <span className="text-gray-500 block">{generated_at}</span>
          </div>
        </div>

        {/* Section 1: Patient Demographics */}
        <div className="space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-primary-900 bg-primary-50 p-2 rounded">
            {t("reports.section1")}
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <div>
              <span className="text-gray-400 block">{t("reports.patientName")}</span>
              <span className="font-bold text-gray-900">{patient_demographics.name}</span>
            </div>
            <div>
              <span className="text-gray-400 block">{t("reports.ageGender")}</span>
              <span className="font-bold text-gray-900">{patient_demographics.age} {t("reports.yrs")} / {patient_demographics.gender}</span>
            </div>
            <div>
              <span className="text-gray-400 block">{t("reports.bmi")}</span>
              <span className="font-bold text-gray-900">{patient_demographics.bmi} kg/m²</span>
            </div>
            <div>
              <span className="text-gray-400 block">{t("reports.bloodGroup")}</span>
              <span className="font-bold text-gray-900">{patient_demographics.blood_group}</span>
            </div>
          </div>
          <div className="text-xs text-gray-700 pt-2">
            <strong>{t("reports.comorbidities")}</strong> {patient_demographics.comorbidities}
          </div>
        </div>

        {/* Section 2: Latest Biomarker Laboratory Panel */}
        <div className="space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-primary-900 bg-primary-50 p-2 rounded">
            {t("reports.section2")}
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-2.5 bg-gray-50 rounded border">
              <span className="text-gray-500 block">{t("reports.altSgpt")}</span>
              <span className="font-extrabold text-gray-900 text-sm">{biomarker_status.alt_sgpt} U/L</span>
            </div>
            <div className="p-2.5 bg-gray-50 rounded border">
              <span className="text-gray-500 block">{t("reports.astSgot")}</span>
              <span className="font-extrabold text-gray-900 text-sm">{biomarker_status.ast_sgot} U/L</span>
            </div>
            <div className="p-2.5 bg-gray-50 rounded border">
              <span className="text-gray-500 block">{t("reports.alp")}</span>
              <span className="font-extrabold text-gray-900 text-sm">{biomarker_status.alp} U/L</span>
            </div>
            <div className="p-2.5 bg-gray-50 rounded border">
              <span className="text-gray-500 block">{t("reports.totalBilirubin")}</span>
              <span className="font-extrabold text-gray-900 text-sm">{biomarker_status.total_bilirubin} mg/dL</span>
            </div>
          </div>
        </div>

        {/* Section 3: AI Risk Evaluation & Explainable Drivers */}
        <div className="space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-primary-900 bg-primary-50 p-2 rounded">
            {t("reports.section3")}
          </h2>
          <div className="p-4 bg-gray-50 rounded-xl border space-y-2 text-xs">
            <div className="flex justify-between items-center">
              <span className="font-bold text-gray-900">
                {t("reports.riskClassification")} <strong>{ai_risk_evaluation.category} {t("reports.riskSuffix")}</strong>
              </span>
              <span className="text-gray-500">
                {t("reports.modelConfidence")} <strong>{ai_risk_evaluation.model_confidence}</strong>
              </span>
            </div>
            <p className="text-gray-700 leading-relaxed">
              {ai_risk_evaluation.clinical_notes}
            </p>
          </div>
        </div>

        {/* Section 4: Lifestyle & Adherence Metrics */}
        <div className="space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-primary-900 bg-primary-50 p-2 rounded">
            {t("reports.section4")}
          </h2>
          <div className="grid grid-cols-3 gap-3 text-xs">
            <div className="p-2.5 bg-gray-50 rounded border">
              <span className="text-gray-400 block">{t("reports.overallScore")}</span>
              <span className="font-bold text-primary-800">{lifestyle_adherence.overall_health_score}</span>
            </div>
            <div className="p-2.5 bg-gray-50 rounded border">
              <span className="text-gray-400 block">{t("reports.dietType")}</span>
              <span className="font-bold text-gray-900">{lifestyle_adherence.diet_type}</span>
            </div>
            <div className="p-2.5 bg-gray-50 rounded border">
              <span className="text-gray-400 block">{t("reports.exerciseFrequency")}</span>
              <span className="font-bold text-gray-900">{lifestyle_adherence.exercise_frequency}</span>
            </div>
          </div>
        </div>

        {/* Section 5: Physician Sign-Off & Recommendations Block */}
        <div className="space-y-4 pt-6 border-t-2 border-dashed border-gray-300">
          <h2 className="text-xs font-bold uppercase tracking-wider text-gray-900">
            {t("reports.section5")}
          </h2>
          <div className="space-y-4 text-xs">
            <p className="text-gray-500">
              Clinical Assessment & Directives: ____________________________________________________________________________
            </p>
            <div className="grid grid-cols-2 gap-8 pt-4">
              <div>
                <p className="text-gray-800 font-semibold">{clinician_signoff_section.attending_physician}</p>
                <p className="text-gray-400">{clinician_signoff_section.medical_license}</p>
              </div>
              <div className="text-right">
                <p className="text-gray-800 font-semibold">{clinician_signoff_section.signature}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Mandatory Legal Disclaimer */}
        <div className="pt-4 border-t text-[10px] text-gray-400 text-center">
          {report.disclaimer}
        </div>
      </div>
    </div>
  );
}
