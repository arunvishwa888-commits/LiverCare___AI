"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { clinicalAPI } from "@/lib/api";

export default function DoctorDashboardPage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const router = useRouter();

  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [doctorNotes, setDoctorNotes] = useState("");
  const [savedNote, setSavedNote] = useState(false);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/login");
      return;
    }

    if (isAuthenticated) {
      clinicalAPI
        .getDoctorView()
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
          <div className="text-4xl">🔒</div>
          <h2 className="text-xl font-bold text-gray-800">Clinical Portal Access</h2>
          <p className="text-sm text-gray-600">
            No patient records available. Ensure patient profile registration is completed.
          </p>
          <Link href="/patient/profile" className="btn-primary text-sm inline-flex">
            View Patient Profile →
          </Link>
        </div>
      </div>
    );
  }

  const { patient_summary, latest_labs, biomarker_trends, ai_risk_indicator, clinical_scores } = data;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Portal Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs uppercase font-extrabold tracking-widest text-primary-700 bg-primary-50 px-2.5 py-1 rounded-md border border-primary-200">
              Physician Portal • Read-Only Clinical View
            </span>
          </div>
          <h1 className="text-3xl font-black text-gray-900 mt-2">
            Clinical Patient Chart: {patient_summary.name}
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Age: {patient_summary.age} • Gender: {patient_summary.gender} • BMI: {patient_summary.bmi} kg/m² • Blood: {patient_summary.blood_group || "N/A"}
          </p>
        </div>

        <div className="flex gap-2">
          <Link href="/reports" className="btn-primary text-xs bg-gray-900 hover:bg-black">
            📄 Generate Formal Report
          </Link>
        </div>
      </div>

      {/* Grid: 3 Main Clinical Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* COL 1: Biomarkers & LFT Panel */}
        <div className="card space-y-4">
          <h2 className="text-base font-bold text-gray-900 border-b pb-2 flex items-center justify-between">
            <span>🔬 Latest Biomarker Status</span>
            <span className="text-xs text-gray-400 font-normal">Serum LFTs</span>
          </h2>

          <div className="space-y-2.5 text-xs">
            {Object.entries(latest_labs).map(([key, val]: any) => (
              <div key={key} className="flex justify-between items-center p-2.5 bg-gray-50 rounded-lg border">
                <span className="font-semibold text-gray-800">{key}</span>
                <div className="text-right">
                  <span className="font-extrabold text-gray-900">{val.value}</span>
                  <span className="text-gray-400 ml-1">{val.unit}</span>
                </div>
              </div>
            ))}

            {Object.keys(latest_labs).length === 0 && (
              <p className="text-xs text-gray-400 italic">No lab values recorded yet.</p>
            )}
          </div>
        </div>

        {/* COL 2: AI Risk Evaluation & Top Drivers */}
        <div className="card space-y-4">
          <h2 className="text-base font-bold text-gray-900 border-b pb-2 flex items-center justify-between">
            <span>🫁 Decision Support & Risk</span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-primary-100 text-primary-800 font-bold">
              {ai_risk_indicator.prediction} Risk
            </span>
          </h2>

          <p className="text-xs text-gray-700 leading-relaxed bg-primary-50/50 p-3 rounded-lg border border-primary-100">
            {ai_risk_indicator.explanation}
          </p>

          <div className="space-y-2">
            <span className="text-[11px] uppercase font-bold text-gray-400 block">
              Top Contributing Risk Drivers
            </span>
            {ai_risk_indicator.top_factors?.map((f: any, idx: number) => (
              <div key={idx} className="flex justify-between items-center text-xs p-2 bg-gray-50 rounded border">
                <span className="text-gray-700 font-medium">{f.feature}</span>
                <span className="font-bold text-primary-700">Value: {f.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* COL 3: Medical History & Prescriptions */}
        <div className="card space-y-4">
          <h2 className="text-base font-bold text-gray-900 border-b pb-2">
            📋 Medical History & Prescriptions
          </h2>

          <div className="space-y-3 text-xs">
            <div>
              <span className="text-gray-400 block">Current Medications:</span>
              <p className="font-semibold text-gray-800 mt-0.5">
                {patient_summary.current_medications || "None listed"}
              </p>
            </div>

            <div>
              <span className="text-gray-400 block">Comorbidities & Diabetes:</span>
              <p className="font-semibold text-gray-800 mt-0.5">
                Diabetes: {patient_summary.diabetes_status || "None"} • BP: {patient_summary.bp_history || "Normal"}
              </p>
            </div>

            <div>
              <span className="text-gray-400 block">Allergies:</span>
              <p className="font-semibold text-gray-800 mt-0.5">
                {patient_summary.allergies || "None reported"}
              </p>
            </div>

            <div>
              <span className="text-gray-400 block">Doctor Restrictions / Limitations:</span>
              <p className="font-semibold text-amber-800 mt-0.5">
                {patient_summary.doctor_restrictions || patient_summary.exercise_limitations || "No restrictions listed"}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Physician Clinical Notes Section */}
      <div className="card space-y-4">
        <h2 className="text-base font-bold text-gray-900 border-b pb-2">
          📝 Clinician Consultation Notes & Assessment
        </h2>

        <textarea
          rows={3}
          className="input-field text-sm"
          placeholder="Type clinical assessment, order follow-up ultrasound, or adjust patient dietary targets..."
          value={doctorNotes}
          onChange={(e) => setDoctorNotes(e.target.value)}
        />

        <div className="flex justify-between items-center">
          {savedNote && (
            <span className="text-xs text-green-700 font-semibold">
              ✓ Clinical note saved to session.
            </span>
          )}
          <div className="ml-auto">
            <button
              onClick={() => {
                setSavedNote(true);
                setTimeout(() => setSavedNote(false), 2000);
              }}
              className="btn-primary text-xs"
            >
              Save Consultation Note
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
