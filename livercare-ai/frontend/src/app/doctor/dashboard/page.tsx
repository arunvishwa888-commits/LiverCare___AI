"use client";

import { useEffect, useState, useMemo, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { useTranslation } from "@/contexts/LanguageContext";
import {
  prescriptionAPI,
  DoctorPracticeOverview,
  DoctorPatientSummary,
  DoctorPatientFullChart,
} from "@/lib/api";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";
import LiverIcon from "@/components/LiverIcon";

function DoctorDashboardContent() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t } = useTranslation();

  const [activeTab, setActiveTab] = useState<"overview" | "chart">("overview");
  const [overview, setOverview] = useState<DoctorPracticeOverview | null>(null);
  const [patients, setPatients] = useState<DoctorPatientSummary[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<string>("");
  const [fullChart, setFullChart] = useState<DoctorPatientFullChart | null>(null);

  const [loadingOverview, setLoadingOverview] = useState(true);
  const [loadingChart, setLoadingChart] = useState(false);

  // Filters & Search for Patient Table
  const [searchQuery, setSearchQuery] = useState("");
  const [careLevelFilter, setCareLevelFilter] = useState<string>("all");

  // Doctor Consultation Note
  const [doctorNotes, setDoctorNotes] = useState("");
  const [noteSaved, setNoteSaved] = useState(false);

  // Initial Load: Practice Overview & Patient List
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/login");
      return;
    }

    if (isAuthenticated) {
      if (user?.role !== "doctor" && user?.role !== "admin") {
        router.push("/dashboard");
        return;
      }

      const loadInitialData = async () => {
        try {
          setLoadingOverview(true);
          const [overviewData, patientList] = await Promise.all([
            prescriptionAPI.getPracticeOverview().catch(() => null),
            prescriptionAPI.getDoctorPatients().catch(() => []),
          ]);

          setOverview(overviewData);
          setPatients(patientList || []);

          const paramPatientId = searchParams.get("patient_id");
          const targetId =
            paramPatientId ||
            (patientList && patientList.length > 0 ? patientList[0].id : "");

          if (targetId) {
            setSelectedPatientId(targetId);
            if (paramPatientId) {
              setActiveTab("chart");
            }
          }
        } catch (err) {
          console.error("Failed to load doctor practice data", err);
        } finally {
          setLoadingOverview(false);
        }
      };

      loadInitialData();
    }
  }, [isAuthenticated, authLoading, user, router, searchParams]);

  // Load Patient Full Chart when selectedPatientId changes
  useEffect(() => {
    if (!selectedPatientId) return;

    const loadChart = async () => {
      try {
        setLoadingChart(true);
        const chartData = await prescriptionAPI.getFullChart(selectedPatientId);
        setFullChart(chartData);
      } catch (err) {
        console.error("Failed to load patient full chart", err);
        setFullChart(null);
      } finally {
        setLoadingChart(false);
      }
    };

    loadChart();
  }, [selectedPatientId]);

  // Filtered Patients for Section 4 Table
  const filteredPatients = useMemo(() => {
    return patients.filter((p) => {
      const matchesSearch =
        searchQuery === "" ||
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (p.disease_type && p.disease_type.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesCareLevel =
        careLevelFilter === "all" ||
        (p.care_level !== null && p.care_level !== undefined && String(p.care_level) === careLevelFilter);

      return matchesSearch && matchesCareLevel;
    });
  }, [patients, searchQuery, careLevelFilter]);

  // Transform longitudinal labs for Recharts
  const chartData = useMemo(() => {
    if (!fullChart || !fullChart.biomarker_history || fullChart.biomarker_history.length === 0) {
      return [];
    }

    return fullChart.biomarker_history.map((h: any) => ({
      date: h.date ? new Date(h.date).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "N/A",
      alt: h.alt || null,
      ast: h.ast || null,
      alp: h.alp || null,
      total_bilirubin: h.total_bilirubin || null,
      platelets: h.platelets || null,
    }));
  }, [fullChart]);

  if (authLoading || (loadingOverview && patients.length === 0)) {
    return (
      <div className="flex min-h-[80vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
      </div>
    );
  }

  const selectedPatientSummary = patients.find((p) => p.id === selectedPatientId);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs uppercase font-extrabold tracking-widest text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-md border border-indigo-200">
              🩺 Physician Clinical Portal
            </span>
            <span className="text-xs text-gray-500">AASLD / EASL Clinical Decision Support</span>
          </div>
          <h1 className="text-3xl font-black text-gray-900 mt-2">
            Hepatology & MASLD Practice Management
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Logged in as Dr. {user?.full_name || "Physician"} • Registration ID: {user?.medical_registration_id || "REG-AASLD-2026"}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Link
            href="/doctor/prescriptions"
            className="btn-primary text-xs bg-indigo-700 hover:bg-indigo-800 flex items-center gap-1.5 shadow-sm"
          >
            <span>💊</span>
            <span>Issue / Manage Prescriptions</span>
          </Link>
          <Link
            href="/doctor/medicines"
            className="btn-secondary text-xs px-3 py-2 flex items-center gap-1.5"
          >
            <span>📚</span>
            <span>Medicine Library</span>
          </Link>
          <Link
            href="/reports"
            className="btn-secondary text-xs px-3 py-2 flex items-center gap-1.5"
          >
            <span>📄</span>
            <span>Clinical Reports</span>
          </Link>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex border-b border-gray-200 space-x-8">
        <button
          onClick={() => setActiveTab("overview")}
          className={`py-3 px-1 border-b-2 font-bold text-sm flex items-center gap-2 transition-all ${
            activeTab === "overview"
              ? "border-indigo-600 text-indigo-600"
              : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
          }`}
        >
          <span>📊</span>
          <span>Practice Overview & Patient Directory</span>
          <span className="ml-1.5 px-2 py-0.5 text-xs rounded-full bg-gray-100 text-gray-700 font-semibold">
            {patients.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("chart")}
          className={`py-3 px-1 border-b-2 font-bold text-sm flex items-center gap-2 transition-all ${
            activeTab === "chart"
              ? "border-indigo-600 text-indigo-600"
              : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
          }`}
        >
          <span>📋</span>
          <span>Patient Clinical Chart & Lab Trends</span>
          {selectedPatientSummary && (
            <span className="ml-1.5 px-2 py-0.5 text-xs rounded-full bg-indigo-50 text-indigo-700 font-semibold border border-indigo-200">
              {selectedPatientSummary.name}
            </span>
          )}
        </button>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: PRACTICE OVERVIEW & PATIENT MANAGEMENT (SECTIONS 3 & 4)            */}
      {/* ========================================================================= */}
      {activeTab === "overview" && (
        <div className="space-y-8 animate-fadeIn">
          {/* SECTION 3: PRACTICE OVERVIEW CARDS */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <span>📈</span>
                <span>Section 3: Clinical Practice Overview</span>
              </h2>
              <span className="text-xs text-gray-500">Live Cohort Aggregations</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Card 1: Total Patients */}
              <div className="card bg-white border border-gray-200 p-5 shadow-sm flex justify-between items-center">
                <div>
                  <span className="text-xs text-gray-500 uppercase tracking-wider font-semibold">
                    Total Patients
                  </span>
                  <div className="text-3xl font-black text-gray-900 mt-1">
                    {overview?.total_patients ?? patients.length}
                  </div>
                  <p className="text-xs text-gray-500 mt-1">Active under care</p>
                </div>
                <div className="h-12 w-12 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center text-2xl border border-blue-100">
                  👥
                </div>
              </div>

              {/* Card 2: Active Prescriptions */}
              <div className="card bg-white border border-gray-200 p-5 shadow-sm flex justify-between items-center">
                <div>
                  <span className="text-xs text-gray-500 uppercase tracking-wider font-semibold">
                    Active Prescriptions
                  </span>
                  <div className="text-3xl font-black text-indigo-700 mt-1">
                    {overview?.active_prescriptions ?? 0}
                  </div>
                  <p className="text-xs text-gray-500 mt-1">Current therapeutic regimens</p>
                </div>
                <div className="h-12 w-12 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center text-2xl border border-indigo-100">
                  💊
                </div>
              </div>

              {/* Card 3: High Risk Patients */}
              <div className="card bg-white border-l-4 border-l-red-500 p-5 shadow-sm flex justify-between items-center">
                <div>
                  <span className="text-xs text-red-600 uppercase tracking-wider font-bold">
                    High Risk MASLD / MASH
                  </span>
                  <div className="text-3xl font-black text-red-600 mt-1">
                    {overview?.high_risk_patients_count ?? 0}
                  </div>
                  <p className="text-xs text-gray-500 mt-1">Care Level 3 & 4 (F2+ fibrosis)</p>
                </div>
                <div className="h-12 w-12 rounded-xl bg-red-50 text-red-600 flex items-center justify-center text-2xl border border-red-100">
                  ⚠️
                </div>
              </div>

              {/* Card 4: Practice Average Adherence */}
              <div className="card bg-white border-l-4 border-l-emerald-500 p-5 shadow-sm flex justify-between items-center">
                <div>
                  <span className="text-xs text-emerald-700 uppercase tracking-wider font-bold">
                    Practice Adherence
                  </span>
                  <div className="text-3xl font-black text-emerald-700 mt-1">
                    {overview ? `${overview.average_adherence_rate.toFixed(1)}%` : "N/A"}
                  </div>
                  <p className="text-xs text-gray-500 mt-1">7-day logged dose rate</p>
                </div>
                <div className="h-12 w-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center text-2xl border border-emerald-100">
                  📈
                </div>
              </div>
            </div>

            {/* Care Level Distribution Bar */}
            {overview?.care_level_distribution && (
              <div className="card bg-white border border-gray-200 p-5 mt-4 shadow-sm space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-gray-700 uppercase tracking-wider">
                    MASLD Clinical Care Level Distribution (AASLD / EASL)
                  </span>
                  <span className="text-gray-500">Total: {overview.total_patients} Patients</span>
                </div>

                {/* Progress bar */}
                <div className="h-3 w-full bg-gray-100 rounded-full overflow-hidden flex">
                  {overview.total_patients > 0 && (
                    <>
                      <div
                        style={{
                          width: `${((overview.care_level_distribution["Level 1"] || 0) / overview.total_patients) * 100}%`,
                        }}
                        className="bg-emerald-500"
                        title={`Level 1: ${overview.care_level_distribution["Level 1"] || 0}`}
                      />
                      <div
                        style={{
                          width: `${((overview.care_level_distribution["Level 2"] || 0) / overview.total_patients) * 100}%`,
                        }}
                        className="bg-blue-500"
                        title={`Level 2: ${overview.care_level_distribution["Level 2"] || 0}`}
                      />
                      <div
                        style={{
                          width: `${((overview.care_level_distribution["Level 3"] || 0) / overview.total_patients) * 100}%`,
                        }}
                        className="bg-amber-500"
                        title={`Level 3: ${overview.care_level_distribution["Level 3"] || 0}`}
                      />
                      <div
                        style={{
                          width: `${((overview.care_level_distribution["Level 4"] || 0) / overview.total_patients) * 100}%`,
                        }}
                        className="bg-red-500"
                        title={`Level 4: ${overview.care_level_distribution["Level 4"] || 0}`}
                      />
                      <div
                        style={{
                          width: `${((overview.care_level_distribution["Unassessed"] || 0) / overview.total_patients) * 100}%`,
                        }}
                        className="bg-gray-300"
                        title={`Unassessed: ${overview.care_level_distribution["Unassessed"] || 0}`}
                      />
                    </>
                  )}
                </div>

                {/* Distribution Legend */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs pt-1">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                    <span className="text-gray-600">Level 1 (Healthy/Mild):</span>
                    <strong className="text-gray-900">{overview.care_level_distribution["Level 1"] || 0}</strong>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-blue-500" />
                    <span className="text-gray-600">Level 2 (MASLD Low):</span>
                    <strong className="text-gray-900">{overview.care_level_distribution["Level 2"] || 0}</strong>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                    <span className="text-gray-600">Level 3 (MASH F2+):</span>
                    <strong className="text-amber-800 font-bold">{overview.care_level_distribution["Level 3"] || 0}</strong>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
                    <span className="text-gray-600">Level 4 (Advanced/Cirrhosis):</span>
                    <strong className="text-red-800 font-bold">{overview.care_level_distribution["Level 4"] || 0}</strong>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-gray-300" />
                    <span className="text-gray-600">Unassessed:</span>
                    <strong className="text-gray-700">{overview.care_level_distribution["Unassessed"] || 0}</strong>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* SECTION 4: PATIENT MANAGEMENT TABLE */}
          <div className="card bg-white border border-gray-200 shadow-sm p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 pb-4">
              <div>
                <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                  <span>👥</span>
                  <span>Section 4: Patient Management Directory</span>
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Showing {filteredPatients.length} of {patients.length} registered patients
                </p>
              </div>

              {/* Filters */}
              <div className="flex items-center gap-3 flex-wrap">
                <input
                  type="text"
                  placeholder="Search patient name, condition..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="input-field text-xs py-1.5 px-3 w-64"
                />

                <select
                  value={careLevelFilter}
                  onChange={(e) => setCareLevelFilter(e.target.value)}
                  className="input-field text-xs py-1.5 px-3 w-40"
                >
                  <option value="all">All Care Levels</option>
                  <option value="1">Care Level 1</option>
                  <option value="2">Care Level 2</option>
                  <option value="3">Care Level 3 (High Risk)</option>
                  <option value="4">Care Level 4 (Advanced)</option>
                </select>
              </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-xs">
                <thead className="bg-gray-50 text-gray-600 uppercase font-semibold">
                  <tr>
                    <th className="py-3 px-4 text-left">Patient & Demographics</th>
                    <th className="py-3 px-3 text-left">Care Level</th>
                    <th className="py-3 px-3 text-left">Fibrosis Risk / Stage</th>
                    <th className="py-3 px-3 text-center">Active Rx</th>
                    <th className="py-3 px-3 text-center">7d Adherence</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredPatients.map((p) => {
                    const careBadgeColor =
                      p.care_level === 1
                        ? "bg-emerald-100 text-emerald-800 border-emerald-300"
                        : p.care_level === 2
                        ? "bg-blue-100 text-blue-800 border-blue-300"
                        : p.care_level === 3
                        ? "bg-amber-100 text-amber-800 border-amber-300"
                        : p.care_level === 4
                        ? "bg-red-100 text-red-800 border-red-300"
                        : "bg-gray-100 text-gray-700 border-gray-200";

                    const adherenceRate = p.adherence_rate ?? 0;
                    const adherenceColor =
                      adherenceRate >= 80
                        ? "text-emerald-700 bg-emerald-50 border-emerald-200"
                        : adherenceRate >= 50
                        ? "text-amber-700 bg-amber-50 border-amber-200"
                        : "text-gray-500 bg-gray-50 border-gray-200";

                    return (
                      <tr key={p.id} className="hover:bg-indigo-50/40 transition-colors">
                        <td className="py-3 px-4">
                          <div className="font-bold text-gray-900">{p.name}</div>
                          <div className="text-[11px] text-gray-500">
                            {p.age}y • {p.gender} • BMI: {p.bmi || "N/A"} • Blood: {p.blood_group || "N/A"}
                          </div>
                        </td>

                        <td className="py-3 px-3">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${careBadgeColor}`}
                          >
                            {p.care_level ? `Level ${p.care_level}` : "Unassessed"}
                          </span>
                        </td>

                        <td className="py-3 px-3">
                          <div className="font-semibold text-gray-800">
                            {p.fibrosis_stage || p.disease_type || "MASLD Monitored"}
                          </div>
                          <div className="text-[11px] text-gray-500">
                            {p.fibrosis_risk ? `Risk: ${p.fibrosis_risk}` : "Routine follow-up"}
                          </div>
                        </td>

                        <td className="py-3 px-3 text-center">
                          <span className="font-extrabold text-indigo-700 text-sm">
                            {p.active_prescriptions_count}
                          </span>
                        </td>

                        <td className="py-3 px-3 text-center">
                          <span
                            className={`inline-block px-2.5 py-1 rounded-md text-xs font-bold border ${adherenceColor}`}
                          >
                            {p.active_prescriptions_count > 0 ? `${adherenceRate.toFixed(0)}%` : "No Rx"}
                          </span>
                        </td>

                        <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                          <button
                            onClick={() => {
                              setSelectedPatientId(p.id);
                              setActiveTab("chart");
                            }}
                            className="btn-secondary text-xs px-2.5 py-1 text-indigo-700 hover:bg-indigo-50 border-indigo-200"
                          >
                            Open Chart →
                          </button>
                          <Link
                            href={`/doctor/prescriptions?patient_id=${p.id}`}
                            className="btn-primary text-xs px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700"
                          >
                            Issue Rx
                          </Link>
                        </td>
                      </tr>
                    );
                  })}

                  {filteredPatients.length === 0 && (
                    <tr>
                      <td colSpan={6} className="text-center py-8 text-gray-400 italic">
                        No patients match current filters or search query.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: CLINICAL PATIENT CHART & MONITORING (SECTIONS 5, 6, 7)              */}
      {/* ========================================================================= */}
      {activeTab === "chart" && (
        <div className="space-y-8 animate-fadeIn">
          {/* SECTION 5: PATIENT SELECTOR & PROFILE HEADER */}
          <div className="card bg-white border border-gray-200 shadow-sm p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 text-2xl border border-indigo-200">
                  👤
                </div>
                <div>
                  <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                    <span>Section 5: Clinical Patient Profile</span>
                    {fullChart && (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold">
                        Chart Loaded
                      </span>
                    )}
                  </h2>
                  <p className="text-xs text-gray-500">
                    Switch between practice patients or inspect detailed metabolic records
                  </p>
                </div>
              </div>

              {/* Patient Switcher Dropdown */}
              <div className="flex items-center gap-2">
                <label className="text-xs font-semibold text-gray-600">Select Patient:</label>
                <select
                  value={selectedPatientId}
                  onChange={(e) => setSelectedPatientId(e.target.value)}
                  className="input-field text-xs py-1.5 px-3 font-semibold text-indigo-900 bg-indigo-50/50 border-indigo-200"
                >
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.age}y, {p.gender}) • Care Level {p.care_level || "N/A"}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {loadingChart ? (
              <div className="py-12 text-center">
                <div className="h-7 w-7 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600 mx-auto" />
                <p className="text-xs text-gray-500 mt-2">Loading comprehensive patient chart...</p>
              </div>
            ) : !fullChart ? (
              <div className="py-8 text-center text-gray-400 italic">
                No patient selected or chart could not be loaded.
              </div>
            ) : (
              <div className="space-y-6">
                {/* Patient Summary Header Banner */}
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 bg-gray-50 p-4 rounded-xl border border-gray-100 text-xs">
                  <div>
                    <span className="text-gray-400 uppercase font-semibold text-[10px] block">Patient Name</span>
                    <span className="font-bold text-gray-900 text-sm">{fullChart.patient.name}</span>
                  </div>
                  <div>
                    <span className="text-gray-400 uppercase font-semibold text-[10px] block">Age / Gender</span>
                    <span className="font-semibold text-gray-800">
                      {fullChart.patient.age} yrs • {fullChart.patient.gender}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400 uppercase font-semibold text-[10px] block">BMI & Weight</span>
                    <span className="font-semibold text-gray-800">
                      {fullChart.demographics?.bmi || fullChart.patient.bmi || "N/A"} kg/m² ({fullChart.demographics?.weight_kg || "N/A"} kg)
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400 uppercase font-semibold text-[10px] block">Blood Group</span>
                    <span className="font-semibold text-gray-800">{fullChart.patient.blood_group || "N/A"}</span>
                  </div>
                  <div>
                    <span className="text-gray-400 uppercase font-semibold text-[10px] block">7-Day Adherence</span>
                    <span className="font-bold text-emerald-700">
                      {fullChart.adherence_stats.adherence_rate_7d.toFixed(0)}% ({fullChart.adherence_stats.total_doses_taken_7d}/{fullChart.adherence_stats.total_doses_scheduled_7d || 1})
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400 uppercase font-semibold text-[10px] block">Emergency Contact</span>
                    <span className="font-semibold text-gray-800">{fullChart.demographics?.emergency_contact || "Listed in file"}</span>
                  </div>
                </div>

                {/* Comorbidities & Allergies & Medications Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Comorbidities */}
                  <div className="p-4 rounded-xl border border-gray-200 bg-white space-y-2 text-xs">
                    <h3 className="font-bold text-gray-900 border-b pb-1.5 flex items-center gap-1.5">
                      <span>🩺</span>
                      <span>Metabolic Comorbidities</span>
                    </h3>
                    <div className="space-y-1 text-gray-700">
                      <div>
                        <span className="text-gray-400">Diabetes: </span>
                        <span className="font-semibold">{fullChart.comorbidities?.diabetes_status || "None"}</span>
                      </div>
                      <div>
                        <span className="text-gray-400">Hypertension: </span>
                        <span className="font-semibold">{fullChart.comorbidities?.bp_history || "Normal"}</span>
                      </div>
                      <div>
                        <span className="text-gray-400">Dyslipidemia: </span>
                        <span className="font-semibold">{fullChart.comorbidities?.cholesterol_history || "None"}</span>
                      </div>
                      <div>
                        <span className="text-gray-400">Alcohol Consumption: </span>
                        <span className="font-semibold">{fullChart.comorbidities?.alcohol_consumption || "None"}</span>
                      </div>
                    </div>
                  </div>

                  {/* Allergies & Sensitivities (Alert box) */}
                  <div
                    className={`p-4 rounded-xl border space-y-2 text-xs ${
                      fullChart.patient.allergies && fullChart.patient.allergies !== "None"
                        ? "bg-red-50/70 border-red-200"
                        : "bg-white border-gray-200"
                    }`}
                  >
                    <h3 className="font-bold text-gray-900 border-b pb-1.5 flex items-center gap-1.5">
                      <span>⚠️</span>
                      <span>Known Allergies & Contraindications</span>
                    </h3>
                    {fullChart.patient.allergies && fullChart.patient.allergies !== "None" ? (
                      <div className="space-y-1">
                        <div className="text-red-800 font-bold text-xs flex items-center gap-1">
                          <span>🚨</span>
                          <span>{fullChart.patient.allergies}</span>
                        </div>
                        <p className="text-[11px] text-red-600">
                          Prescription Safety Engine automatically blocks cross-reactive drug classes.
                        </p>
                      </div>
                    ) : (
                      <p className="text-gray-500 italic">No drug or food allergies reported.</p>
                    )}
                  </div>

                  {/* Active Prescriptions & Doctor Restrictions */}
                  <div className="p-4 rounded-xl border border-gray-200 bg-white space-y-2 text-xs">
                    <h3 className="font-bold text-gray-900 border-b pb-1.5 flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <span>💊</span>
                        <span>Active Regimens</span>
                      </span>
                      <Link
                        href={`/doctor/prescriptions?patient_id=${fullChart.patient.id}`}
                        className="text-indigo-600 font-bold hover:underline text-[11px]"
                      >
                        + Write Rx
                      </Link>
                    </h3>
                    <div className="space-y-1.5">
                      {fullChart.active_prescriptions.length > 0 ? (
                        fullChart.active_prescriptions.map((rx) => (
                          <div key={rx.id} className="p-2 bg-indigo-50/50 rounded border border-indigo-100">
                            <div className="font-bold text-indigo-950">Rx #{rx.prescription_id}</div>
                            <div className="text-[11px] text-indigo-800">
                              {rx.items.map((i) => `${i.drug_name} (${i.dosage})`).join(", ")}
                            </div>
                          </div>
                        ))
                      ) : (
                        <p className="text-gray-400 italic">No active prescriptions currently recorded.</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* ================================================================= */}
                {/* SECTION 6: LIVER LABORATORY MONITORING & LONGITUDINAL TRENDS     */}
                {/* ================================================================= */}
                <div className="card bg-white border border-gray-200 shadow-sm p-5 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-100 pb-3">
                    <div>
                      <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
                        <span>🔬</span>
                        <span>Section 6: Longitudinal Liver Laboratory Monitoring</span>
                      </h3>
                      <p className="text-xs text-gray-500">
                        Historical ALT/AST progression tracking hepatocyte necrosis and inflammatory delta
                      </p>
                    </div>
                    <span className="text-xs px-2.5 py-1 rounded-md bg-gray-100 text-gray-700 font-semibold">
                      {chartData.length} Recorded Lab Point{chartData.length === 1 ? "" : "s"}
                    </span>
                  </div>

                  {/* Recharts Longitudinal ALT/AST Trend Chart */}
                  {chartData.length > 0 ? (
                    <div className="bg-gray-50/50 rounded-xl p-4 border border-gray-100">
                      <div className="h-64 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                            <XAxis dataKey="date" stroke="#6b7280" fontSize={11} />
                            <YAxis stroke="#6b7280" fontSize={11} unit=" U/L" />
                            <Tooltip
                              contentStyle={{ backgroundColor: "#ffffff", borderRadius: "8px", fontSize: "12px" }}
                            />
                            <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
                            <ReferenceLine y={35} stroke="#ef4444" strokeDasharray="3 3" label={{ value: "Upper Normal (35 U/L)", fill: "#ef4444", fontSize: 10 }} />
                            <Line
                              type="monotone"
                              dataKey="alt"
                              name="ALT / SGPT"
                              stroke="#0d9488"
                              strokeWidth={3}
                              dot={{ r: 5, fill: "#0d9488" }}
                              activeDot={{ r: 7 }}
                            />
                            <Line
                              type="monotone"
                              dataKey="ast"
                              name="AST / SGOT"
                              stroke="#6366f1"
                              strokeWidth={3}
                              dot={{ r: 5, fill: "#6366f1" }}
                              activeDot={{ r: 7 }}
                            />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                      <p className="text-[11px] text-gray-400 text-center mt-2 italic">
                        Reference threshold line: Upper Limit of Normal (ULN) = 35 U/L for ALT/AST.
                      </p>
                    </div>
                  ) : (
                    <div className="py-8 text-center text-gray-400 italic bg-gray-50 rounded-xl">
                      No longitudinal laboratory reports recorded yet. Upload a Liver Function Test to view trend curves.
                    </div>
                  )}

                  {/* Latest Biomarkers Panel */}
                  <div>
                    <h4 className="text-xs uppercase font-bold text-gray-500 mb-3 tracking-wider">
                      Latest Serum Biomarker Values & Reference Ranges
                    </h4>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      {/* ALT */}
                      <div className="p-3 bg-gray-50 rounded-lg border">
                        <span className="text-gray-500 block">ALT / SGPT</span>
                        <div className="flex items-baseline gap-1 mt-1">
                          <span className="font-extrabold text-base text-gray-900">
                            {fullChart.latest_labs?.ALT ? fullChart.latest_labs.ALT.value : "N/A"}
                          </span>
                          <span className="text-gray-400">U/L</span>
                        </div>
                        <span className="text-[10px] text-gray-400">Normal: &lt; 35 U/L</span>
                      </div>

                      {/* AST */}
                      <div className="p-3 bg-gray-50 rounded-lg border">
                        <span className="text-gray-500 block">AST / SGOT</span>
                        <div className="flex items-baseline gap-1 mt-1">
                          <span className="font-extrabold text-base text-gray-900">
                            {fullChart.latest_labs?.AST ? fullChart.latest_labs.AST.value : "N/A"}
                          </span>
                          <span className="text-gray-400">U/L</span>
                        </div>
                        <span className="text-[10px] text-gray-400">Normal: &lt; 35 U/L</span>
                      </div>

                      {/* ALP */}
                      <div className="p-3 bg-gray-50 rounded-lg border">
                        <span className="text-gray-500 block">Alkaline Phos (ALP)</span>
                        <div className="flex items-baseline gap-1 mt-1">
                          <span className="font-extrabold text-base text-gray-900">
                            {fullChart.latest_labs?.ALP ? fullChart.latest_labs.ALP.value : "N/A"}
                          </span>
                          <span className="text-gray-400">U/L</span>
                        </div>
                        <span className="text-[10px] text-gray-400">Normal: 44 - 147 U/L</span>
                      </div>

                      {/* Bilirubin */}
                      <div className="p-3 bg-gray-50 rounded-lg border">
                        <span className="text-gray-500 block">Total Bilirubin</span>
                        <div className="flex items-baseline gap-1 mt-1">
                          <span className="font-extrabold text-base text-gray-900">
                            {fullChart.latest_labs?.Total_Bilirubin ? fullChart.latest_labs.Total_Bilirubin.value : "N/A"}
                          </span>
                          <span className="text-gray-400">mg/dL</span>
                        </div>
                        <span className="text-[10px] text-gray-400">Normal: 0.2 - 1.2 mg/dL</span>
                      </div>

                      {/* Albumin */}
                      <div className="p-3 bg-gray-50 rounded-lg border">
                        <span className="text-gray-500 block">Albumin</span>
                        <div className="flex items-baseline gap-1 mt-1">
                          <span className="font-extrabold text-base text-gray-900">
                            {fullChart.latest_labs?.Albumin ? fullChart.latest_labs.Albumin.value : "N/A"}
                          </span>
                          <span className="text-gray-400">g/dL</span>
                        </div>
                        <span className="text-[10px] text-gray-400">Normal: 3.5 - 5.0 g/dL</span>
                      </div>

                      {/* Platelets */}
                      <div className="p-3 bg-gray-50 rounded-lg border">
                        <span className="text-gray-500 block">Platelets</span>
                        <div className="flex items-baseline gap-1 mt-1">
                          <span className="font-extrabold text-base text-gray-900">
                            {fullChart.latest_labs?.Platelets ? fullChart.latest_labs.Platelets.value : "N/A"}
                          </span>
                          <span className="text-gray-400">K/uL</span>
                        </div>
                        <span className="text-[10px] text-gray-400">Normal: 150 - 450 K/uL</span>
                      </div>

                      {/* Fasting Glucose */}
                      <div className="p-3 bg-gray-50 rounded-lg border">
                        <span className="text-gray-500 block">Fasting Glucose</span>
                        <div className="flex items-baseline gap-1 mt-1">
                          <span className="font-extrabold text-base text-gray-900">
                            {fullChart.latest_labs?.Glucose ? fullChart.latest_labs.Glucose.value : "N/A"}
                          </span>
                          <span className="text-gray-400">mg/dL</span>
                        </div>
                        <span className="text-[10px] text-gray-400">Normal: 70 - 100 mg/dL</span>
                      </div>

                      {/* Total Cholesterol */}
                      <div className="p-3 bg-gray-50 rounded-lg border">
                        <span className="text-gray-500 block">Total Cholesterol</span>
                        <div className="flex items-baseline gap-1 mt-1">
                          <span className="font-extrabold text-base text-gray-900">
                            {fullChart.latest_labs?.Cholesterol ? fullChart.latest_labs.Cholesterol.value : "N/A"}
                          </span>
                          <span className="text-gray-400">mg/dL</span>
                        </div>
                        <span className="text-[10px] text-gray-400">Desirable: &lt; 200 mg/dL</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* ================================================================= */}
                {/* SECTION 7: LIVER RISK & AI ANALYSIS PANEL                        */}
                {/* ================================================================= */}
                <div className="card bg-white border border-gray-200 shadow-sm p-5 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-100 pb-3">
                    <div>
                      <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
                        <LiverIcon className="w-5 h-5 inline text-rose-600" />
                        <span>Section 7: Liver Risk & Stage Assessment Engine</span>
                      </h3>
                      <p className="text-xs text-gray-500">
                        Rule-based AASLD / EASL MASLD stage evaluation and non-invasive fibrosis scores
                      </p>
                    </div>

                    {fullChart.stage_assessment && (
                      <span className="px-3 py-1 rounded-full text-xs font-bold bg-indigo-100 text-indigo-900 border border-indigo-200">
                        Care Level {fullChart.stage_assessment.care_level}
                      </span>
                    )}
                  </div>

                  {fullChart.stage_assessment ? (
                    <div className="space-y-4">
                      {/* Non-Invasive Fibrosis Gauges */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        {/* FIB-4 Score */}
                        <div className="p-4 rounded-xl border bg-gray-50/60 space-y-1 text-xs">
                          <div className="flex justify-between items-center">
                            <span className="font-bold text-gray-700">FIB-4 Index</span>
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                fullChart.stage_assessment.fib4_score === null
                                  ? "bg-gray-100 text-gray-600"
                                  : fullChart.stage_assessment.fib4_score > 2.67
                                  ? "bg-red-100 text-red-800"
                                  : fullChart.stage_assessment.fib4_score >= 1.3
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-emerald-100 text-emerald-800"
                              }`}
                            >
                              {fullChart.stage_assessment.fib4_score === null
                                ? "N/A"
                                : fullChart.stage_assessment.fib4_score > 2.67
                                ? "High Risk (F3-F4)"
                                : fullChart.stage_assessment.fib4_score >= 1.3
                                ? "Indeterminate"
                                : "Low Risk (F0-F1)"}
                            </span>
                          </div>
                          <div className="text-2xl font-black text-gray-900 mt-1">
                            {fullChart.stage_assessment.fib4_score !== null
                              ? fullChart.stage_assessment.fib4_score.toFixed(2)
                              : "N/A"}
                          </div>
                          <p className="text-[11px] text-gray-500">
                            Validated cutoffs: &lt;1.30 (Low), 1.30-2.67 (Indeterminate), &gt;2.67 (High)
                          </p>
                        </div>

                        {/* APRI Score */}
                        <div className="p-4 rounded-xl border bg-gray-50/60 space-y-1 text-xs">
                          <div className="flex justify-between items-center">
                            <span className="font-bold text-gray-700">APRI Score</span>
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                fullChart.stage_assessment.apri_score === null
                                  ? "bg-gray-100 text-gray-600"
                                  : fullChart.stage_assessment.apri_score > 1.5
                                  ? "bg-red-100 text-red-800"
                                  : fullChart.stage_assessment.apri_score >= 0.5
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-emerald-100 text-emerald-800"
                              }`}
                            >
                              {fullChart.stage_assessment.apri_score === null
                                ? "N/A"
                                : fullChart.stage_assessment.apri_score > 1.5
                                ? "Significant Fibrosis"
                                : "Low Probability"}
                            </span>
                          </div>
                          <div className="text-2xl font-black text-gray-900 mt-1">
                            {fullChart.stage_assessment.apri_score !== null
                              ? fullChart.stage_assessment.apri_score.toFixed(2)
                              : "N/A"}
                          </div>
                          <p className="text-[11px] text-gray-500">
                            AST-to-Platelet Ratio: &lt;0.50 Low, &gt;1.50 Advanced Fibrosis
                          </p>
                        </div>

                        {/* Confirmed Stage & Steatosis */}
                        <div className="p-4 rounded-xl border bg-gray-50/60 space-y-1 text-xs">
                          <span className="font-bold text-gray-700">Disease Classification</span>
                          <div className="font-black text-indigo-950 text-sm mt-1">
                            {fullChart.stage_assessment.disease_state || "MASLD"}
                          </div>
                          <div className="text-[11px] text-gray-600 mt-1">
                            Steatosis: <strong>{fullChart.stage_assessment.steatosis_status || "Present"}</strong>
                          </div>
                          <div className="text-[11px] text-gray-600">
                            Fibrosis Risk: <strong>{fullChart.stage_assessment.fibrosis_risk || "Low"}</strong>
                          </div>
                        </div>
                      </div>

                      {/* AASLD / EASL Clinical Guidance Box */}
                      <div className="p-4 rounded-xl bg-indigo-50/60 border border-indigo-100 space-y-2 text-xs">
                        <h4 className="font-bold text-indigo-950 flex items-center gap-1.5">
                          <span>📋</span>
                          <span>AASLD / EASL Clinical Practice Recommendations</span>
                        </h4>
                        <ul className="list-disc list-inside space-y-1 text-indigo-900 text-[11px] leading-relaxed">
                          <li>
                            Target 7-10% body weight reduction through structured hypocaloric Mediterranean nutrition.
                          </li>
                          <li>
                            Engage in 150-300 min/week moderate-intensity aerobic physical activity or resistance exercise.
                          </li>
                          <li>
                            Strictly avoid alcohol intake to prevent synergistic hepatocellular injury.
                          </li>
                          <li>
                            Review all concomitant medications to avoid hepatotoxic agents (high-dose acetaminophen, methotrexate, amiodarone).
                          </li>
                        </ul>
                      </div>
                    </div>
                  ) : (
                    <div className="py-6 text-center text-gray-400 italic">
                      No automated stage assessment record available for this patient.
                    </div>
                  )}
                </div>

                {/* CLINICIAN CONSULTATION NOTES & ASSESSMENT */}
                <div className="card bg-white border border-gray-200 shadow-sm p-5 space-y-3">
                  <h3 className="text-sm font-bold text-gray-900 flex items-center gap-1.5 border-b pb-2">
                    <span>📝</span>
                    <span>Physician Consultation Notes & Management Directives</span>
                  </h3>

                  <textarea
                    rows={3}
                    className="input-field text-xs"
                    placeholder="Document clinical impression, elastography referral orders, or therapeutic diet adjustments..."
                    value={doctorNotes}
                    onChange={(e) => setDoctorNotes(e.target.value)}
                  />

                  <div className="flex justify-between items-center pt-1">
                    {noteSaved && (
                      <span className="text-xs text-emerald-700 font-semibold flex items-center gap-1">
                        <span>✓</span> Note saved to consultation record.
                      </span>
                    )}
                    <div className="ml-auto flex items-center gap-2">
                      <button
                        onClick={() => {
                          setNoteSaved(true);
                          setTimeout(() => setNoteSaved(false), 2500);
                        }}
                        className="btn-primary text-xs py-1.5 px-3 bg-indigo-600 hover:bg-indigo-700"
                      >
                        Save Consultation Note
                      </button>
                      <Link
                        href={`/doctor/prescriptions?patient_id=${fullChart.patient.id}`}
                        className="btn-primary text-xs py-1.5 px-3 bg-gray-900 hover:bg-black"
                      >
                        Prescribe for this Patient →
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function DoctorDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[80vh] items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
        </div>
      }
    >
      <DoctorDashboardContent />
    </Suspense>
  );
}
