"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import {
  prescriptionAPI,
  medicineAPI,
  DoctorPatientSummary,
  Prescription,
  PrescriptionItem,
  SafetyCheckReport,
  StandardizedInstructionsCatalog,
  Medicine,
} from "@/lib/api";

interface FormItem {
  medicine_id?: string;
  drug_name: string;
  generic_name?: string;
  route?: string;
  form?: string;
  strength: string;
  dosage: string;
  frequency: string;
  duration: string;
  morning: boolean;
  afternoon: boolean;
  night: boolean;
  meal_timing: string;
  standardized_instructions: string[];
  instructions: string;
  // Available options from Medicine Library if linked
  available_dosages?: string[];
  common_frequencies?: string[];
  default_duration_options?: string[];
}

const DEFAULT_ITEM: FormItem = {
  medicine_id: "",
  drug_name: "",
  generic_name: "",
  route: "Oral",
  form: "Tablet",
  strength: "",
  dosage: "1 tablet",
  frequency: "Twice daily (BD)",
  duration: "30 days",
  morning: true,
  afternoon: false,
  night: true,
  meal_timing: "Take immediately after meals",
  standardized_instructions: [],
  instructions: "",
  available_dosages: [],
  common_frequencies: [
    "Once daily (OD)",
    "Twice daily (BD)",
    "Three times daily (TDS)",
    "Four times daily (QDS)",
    "Once daily at bedtime (OD)",
    "Every alternate day",
    "Once weekly",
    "As needed (SOS)",
  ],
  default_duration_options: ["7 days", "14 days", "30 days", "60 days", "90 days", "180 days"],
};

export default function DoctorPrescriptionsPage() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const router = useRouter();

  // Patients & Current Selection
  const [patients, setPatients] = useState<DoctorPatientSummary[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<string>("");
  const [selectedPatient, setSelectedPatient] = useState<DoctorPatientSummary | null>(null);

  // Doctor Profile
  const [doctorProfile, setDoctorProfile] = useState<{
    full_name: string;
    qualification?: string;
    medical_registration_id?: string;
  } | null>(null);

  // Catalogs
  const [standardizedCatalog, setStandardizedCatalog] = useState<StandardizedInstructionsCatalog | null>(null);
  const [medicineLibrary, setMedicineLibrary] = useState<Medicine[]>([]);
  const [medicineFilterQuery, setMedicineFilterQuery] = useState("");
  const [medicineCategoryFilter, setMedicineCategoryFilter] = useState("all");

  // History & Filtering
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchFilter, setSearchFilter] = useState<string>("");
  const [loadingPatients, setLoadingPatients] = useState(true);
  const [loadingPrescriptions, setLoadingPrescriptions] = useState(false);

  // Form State
  const [items, setItems] = useState<FormItem[]>([{ ...DEFAULT_ITEM }]);
  const [doctorNotes, setDoctorNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Safety Engine State
  const [safetyReport, setSafetyReport] = useState<SafetyCheckReport | null>(null);
  const [checkingSafety, setCheckingSafety] = useState(false);
  const [safetyOverrideAcknowledged, setSafetyOverrideAcknowledged] = useState(false);
  const [safetyOverrideReason, setSafetyOverrideReason] = useState("");

  // Preview Modal State
  const [showPreviewModal, setShowPreviewModal] = useState(false);

  // Medicine Selector Modal / Dropdown state
  const [activeItemSelectorIndex, setActiveItemSelectorIndex] = useState<number | null>(null);

  // Expanded Audit Trail ID
  const [expandedAuditId, setExpandedAuditId] = useState<string | null>(null);

  // Status change & PDF loading
  const [statusUpdatingId, setStatusUpdatingId] = useState<string | null>(null);
  const [downloadingPdfId, setDownloadingPdfId] = useState<string | null>(null);

  // Load doctor profile
  const fetchDoctorProfile = useCallback(async () => {
    try {
      const data = await prescriptionAPI.getDoctorProfile();
      setDoctorProfile(data);
    } catch (err) {
      console.warn("Could not load doctor profile", err);
    }
  }, []);

  // Load standardized instructions catalog
  const fetchStandardizedInstructions = useCallback(async () => {
    try {
      const data = await prescriptionAPI.getStandardizedInstructions();
      setStandardizedCatalog(data);
    } catch (err) {
      console.warn("Could not load standardized instructions catalog", err);
    }
  }, []);

  // Load medicine library
  const fetchMedicineLibrary = useCallback(async () => {
    try {
      const data = await medicineAPI.list();
      setMedicineLibrary(data);
    } catch (err) {
      console.warn("Could not load medicine library", err);
    }
  }, []);

  // Load patients list
  const fetchPatients = useCallback(async () => {
    try {
      setLoadingPatients(true);
      const data = await prescriptionAPI.getDoctorPatients();
      setPatients(data);
      if (data.length > 0 && !selectedPatientId) {
        setSelectedPatientId(data[0].id);
        setSelectedPatient(data[0]);
      }
    } catch (err) {
      console.error("Failed to load doctor patients", err);
    } finally {
      setLoadingPatients(false);
    }
  }, [selectedPatientId]);

  // Load prescriptions for selected patient
  const fetchPatientPrescriptions = useCallback(
    async (patientId: string, status?: string, search?: string) => {
      try {
        setLoadingPrescriptions(true);
        const list = await prescriptionAPI.getByPatient(patientId, status, search);
        setPrescriptions(list);
      } catch (err) {
        console.error("Failed to load prescriptions for patient", err);
        setPrescriptions([]);
      } finally {
        setLoadingPrescriptions(false);
      }
    },
    []
  );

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
      fetchDoctorProfile();
      fetchStandardizedInstructions();
      fetchMedicineLibrary();
      fetchPatients();
    }
  }, [
    isAuthenticated,
    authLoading,
    user,
    router,
    fetchDoctorProfile,
    fetchStandardizedInstructions,
    fetchMedicineLibrary,
    fetchPatients,
  ]);

  useEffect(() => {
    if (selectedPatientId) {
      const p = patients.find((pat) => pat.id === selectedPatientId) || null;
      setSelectedPatient(p);
      fetchPatientPrescriptions(selectedPatientId, statusFilter, searchFilter);
    }
  }, [selectedPatientId, patients, statusFilter, searchFilter, fetchPatientPrescriptions]);

  // Handle patient selection change
  const handleSelectPatient = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const id = e.target.value;
    setSelectedPatientId(id);
    const p = patients.find((pat) => pat.id === id) || null;
    setSelectedPatient(p);
    // Reset form & safety checks
    setItems([{ ...DEFAULT_ITEM }]);
    setSafetyReport(null);
    setSafetyOverrideAcknowledged(false);
    setSafetyOverrideReason("");
    setFormError(null);
    setFormSuccess(null);
  };

  // Format timing string
  const formatTimingString = (item: FormItem): string => {
    const slots: string[] = [];
    if (item.morning) slots.push("Morning");
    if (item.afternoon) slots.push("Afternoon");
    if (item.night) slots.push("Night");
    const slotStr = slots.length > 0 ? slots.join(" & ") : "As directed";
    const mealStr = item.meal_timing ? item.meal_timing : "after meals";
    return `${slotStr} • ${mealStr}`;
  };

  // Run Safety Engine Check
  const runSafetyCheck = useCallback(async () => {
    if (!selectedPatientId) return;

    // Filter items with medication name
    const validItems = items.filter((it) => it.drug_name.trim().length > 0);
    if (validItems.length === 0) {
      setSafetyReport(null);
      return;
    }

    setCheckingSafety(true);
    try {
      const payloadItems = validItems.map((it) => ({
        medicine_id: it.medicine_id || undefined,
        drug_name: it.drug_name.trim(),
        generic_name: it.generic_name || undefined,
        route: it.route || "Oral",
        form: it.form || "Tablet",
        strength: it.strength.trim() || "Standard",
        dosage: it.dosage.trim() || "1 unit",
        frequency: it.frequency.trim(),
        duration: it.duration.trim(),
        timing: formatTimingString(it),
        meal_timing: it.meal_timing || undefined,
        standardized_instructions: it.standardized_instructions,
        instructions: it.instructions.trim() || undefined,
      }));

      const report = await prescriptionAPI.checkSafety({
        patient_id: selectedPatientId,
        items: payloadItems,
      });
      setSafetyReport(report);
    } catch (err: any) {
      console.error("Safety check error:", err);
    } finally {
      setCheckingSafety(false);
    }
  }, [selectedPatientId, items]);

  // Debounced safety check whenever items change
  useEffect(() => {
    const timer = setTimeout(() => {
      runSafetyCheck();
    }, 400);
    return () => clearTimeout(timer);
  }, [runSafetyCheck]);

  // Form item handlers
  const handleItemChange = (index: number, field: keyof FormItem, value: any) => {
    setItems((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  };

  // Toggle standardized instruction chip for an item
  const toggleInstruction = (itemIndex: number, instruction: string) => {
    setItems((prev) => {
      const next = [...prev];
      const currentList = next[itemIndex].standardized_instructions || [];
      if (currentList.includes(instruction)) {
        next[itemIndex] = {
          ...next[itemIndex],
          standardized_instructions: currentList.filter((s) => s !== instruction),
        };
      } else {
        next[itemIndex] = {
          ...next[itemIndex],
          standardized_instructions: [...currentList, instruction],
        };
      }
      return next;
    });
  };

  // Select medication from Medicine Library
  const selectMedicineForLine = (index: number, med: Medicine) => {
    setItems((prev) => {
      const next = [...prev];
      const defaultDose = med.available_dosages && med.available_dosages.length > 0 ? med.available_dosages[0] : "";
      const defaultFreq =
        med.common_frequencies && med.common_frequencies.length > 0
          ? med.common_frequencies[0]
          : "Twice daily (BD)";
      const defaultDur =
        med.default_duration_options && med.default_duration_options.length > 0
          ? med.default_duration_options[0]
          : "30 days";

      next[index] = {
        ...next[index],
        medicine_id: med.medicine_id,
        drug_name: med.name,
        generic_name: med.generic_name,
        route: med.route || "Oral",
        form: med.form || "Tablet",
        strength: defaultDose,
        dosage: `1 ${med.form.toLowerCase() || "tablet"}`,
        frequency: defaultFreq,
        duration: defaultDur,
        available_dosages: med.available_dosages || [],
        common_frequencies: med.common_frequencies || [],
        default_duration_options: med.default_duration_options || [],
        instructions: med.warnings && med.warnings.length > 0 ? med.warnings[0] : "",
      };
      return next;
    });
    setActiveItemSelectorIndex(null);
  };

  const addItem = () => {
    setItems((prev) => [...prev, { ...DEFAULT_ITEM }]);
  };

  const removeItem = (index: number) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  // Check if submission is blocked by RED alerts
  const hasRedAlerts = safetyReport?.overall_level === "RED" || (safetyReport?.red_count ?? 0) > 0;
  const isSubmissionBlocked = hasRedAlerts && (!safetyOverrideAcknowledged || safetyOverrideReason.trim().length < 5);

  // Submit new prescription (draft or active)
  const handleSaveOrIssue = async (targetStatus: "draft" | "active") => {
    if (!selectedPatientId) {
      setFormError("Please select a patient.");
      return;
    }

    // Validate items
    for (let i = 0; i < items.length; i++) {
      if (!items[i].drug_name.trim()) {
        setFormError(`Please select or enter a medication name for Item #${i + 1}.`);
        return;
      }
      if (!items[i].strength.trim()) {
        setFormError(`Please specify strength/potency for ${items[i].drug_name || `Item #${i + 1}`}.`);
        return;
      }
    }

    // Validate RED safety block
    if (hasRedAlerts && targetStatus === "active") {
      if (!safetyOverrideAcknowledged) {
        setFormError(
          "Clinical Safety Block: You must check the acknowledgment box to override severe safety alerts."
        );
        return;
      }
      if (safetyOverrideReason.trim().length < 5) {
        setFormError(
          "Clinical Safety Block: Please enter a clinical rationale (at least 5 characters) for overriding the safety alert."
        );
        return;
      }
    }

    setSubmitting(true);
    setFormError(null);
    setFormSuccess(null);

    try {
      const payloadItems = items.map((item) => ({
        medicine_id: item.medicine_id || undefined,
        drug_name: item.drug_name.trim(),
        generic_name: item.generic_name || undefined,
        route: item.route || "Oral",
        form: item.form || "Tablet",
        strength: item.strength.trim(),
        dosage: item.dosage.trim(),
        frequency: item.frequency.trim(),
        duration: item.duration.trim(),
        timing: formatTimingString(item),
        meal_timing: item.meal_timing || undefined,
        standardized_instructions: item.standardized_instructions,
        instructions: item.instructions.trim() || undefined,
      }));

      await prescriptionAPI.create({
        patient_id: selectedPatientId,
        notes: doctorNotes.trim() || undefined,
        status: targetStatus,
        safety_override_acknowledged: safetyOverrideAcknowledged,
        safety_override_reason: safetyOverrideAcknowledged ? safetyOverrideReason.trim() : undefined,
        safety_check_results: safetyReport || undefined,
        items: payloadItems,
      });

      setFormSuccess(
        targetStatus === "active"
          ? "Prescription successfully signed, issued, and recorded in patient chart."
          : "Prescription successfully saved as draft."
      );

      // Close preview modal if open
      setShowPreviewModal(false);

      // Reset form & safety checks
      setItems([{ ...DEFAULT_ITEM }]);
      setDoctorNotes("");
      setSafetyOverrideAcknowledged(false);
      setSafetyOverrideReason("");
      setSafetyReport(null);

      // Refresh prescriptions and patient list
      fetchPatientPrescriptions(selectedPatientId, statusFilter, searchFilter);
      fetchPatients();
    } catch (err: any) {
      setFormError(err.response?.data?.detail || "Failed to issue prescription. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  // Sign Draft Prescription
  const handleSignDraft = async (rx: Prescription) => {
    let overrideAck = false;
    let overrideReason = "";

    // If prescription has red alerts, prompt acknowledgment
    if (rx.safety_check_results?.requires_override) {
      const confirmAck = window.confirm(
        `Critical Safety Alert Recorded on this Draft:\n\n${rx.safety_check_results.summary}\n\nDo you want to acknowledge and clinically override this alert to sign?`
      );
      if (!confirmAck) return;
      overrideAck = true;

      const reason = window.prompt("Enter clinical override justification for signing this prescription:", rx.safety_override_reason || "Medically justified under attending physician supervision");
      if (!reason || reason.trim().length < 5) {
        alert("Signing aborted: Clinical justification must be at least 5 characters.");
        return;
      }
      overrideReason = reason.trim();
    }

    setStatusUpdatingId(rx.id);
    try {
      await prescriptionAPI.sign(rx.id, {
        override_acknowledged: overrideAck,
        override_reason: overrideReason || undefined,
      });
      fetchPatientPrescriptions(selectedPatientId, statusFilter, searchFilter);
      fetchPatients();
    } catch (err: any) {
      alert(err.response?.data?.detail || "Failed to sign prescription draft.");
    } finally {
      setStatusUpdatingId(null);
    }
  };

  // Handle status update (completed, discontinued, cancelled)
  const handleUpdateStatus = async (
    prescriptionId: string,
    newStatus: "completed" | "discontinued" | "cancelled"
  ) => {
    const defaultReason =
      newStatus === "completed"
        ? "Treatment course completed successfully"
        : newStatus === "discontinued"
        ? "Medication discontinued / changed"
        : "Draft cancelled by physician";

    const reason = window.prompt(
      `Enter clinical reason for marking this prescription as ${newStatus}:`,
      defaultReason
    );
    if (reason === null) return;

    setStatusUpdatingId(prescriptionId);
    try {
      await prescriptionAPI.updateStatus(prescriptionId, newStatus, reason || undefined);
      if (selectedPatientId) {
        fetchPatientPrescriptions(selectedPatientId, statusFilter, searchFilter);
        fetchPatients();
      }
    } catch (err: any) {
      alert(err.response?.data?.detail || "Failed to update prescription status.");
    } finally {
      setStatusUpdatingId(null);
    }
  };

  // Handle PDF download
  const handleDownloadPdf = async (prescriptionId: string) => {
    setDownloadingPdfId(prescriptionId);
    try {
      await prescriptionAPI.downloadPdf(prescriptionId);
    } catch (err) {
      console.error("Failed to download PDF", err);
      alert("Failed to generate and download pharmacy PDF.");
    } finally {
      setDownloadingPdfId(null);
    }
  };

  // Filtered medicine library for quick picker
  const filteredMedicines = useMemo(() => {
    return medicineLibrary.filter((med) => {
      const matchesQ =
        !medicineFilterQuery ||
        med.name.toLowerCase().includes(medicineFilterQuery.toLowerCase()) ||
        med.generic_name.toLowerCase().includes(medicineFilterQuery.toLowerCase()) ||
        (med.brand_name && med.brand_name.toLowerCase().includes(medicineFilterQuery.toLowerCase()));
      const matchesCat =
        medicineCategoryFilter === "all" ||
        med.category.toLowerCase().includes(medicineCategoryFilter.toLowerCase());
      return matchesQ && matchesCat;
    });
  }, [medicineLibrary, medicineFilterQuery, medicineCategoryFilter]);

  if (authLoading || loadingPatients) {
    return (
      <div className="flex min-h-[80vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Header & Doctor Credentials */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs uppercase font-extrabold tracking-widest text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-md border border-indigo-200">
              Physician Portal • Official Prescribing Workflow
            </span>
          </div>
          <h1 className="text-3xl font-black text-gray-900 mt-2">
            Prescription & Clinical Safety Engine
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Author structured prescriptions cross-referenced against MASLD clinical safety checks, drug-drug
            interactions, and patient allergy profiles.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="text-right hidden md:block">
            <div className="text-xs font-bold text-gray-800">
              {doctorProfile?.full_name || user?.full_name || "Dr. Arvind Sharma"}
            </div>
            <div className="text-[11px] text-gray-500">
              {doctorProfile?.qualification || "MD (Hepatology)"} • Reg:{" "}
              {doctorProfile?.medical_registration_id || "MCI-TN-2014-84920"}
            </div>
          </div>
          <Link
            href="/doctor/medicines"
            className="btn-secondary text-xs px-3 py-2 flex items-center gap-1.5"
          >
            <span>📚</span>
            <span>Medicine Library</span>
          </Link>
          <Link
            href="/doctor/dashboard"
            className="btn-secondary text-xs px-3 py-2 flex items-center gap-1.5"
          >
            <span>📋</span>
            <span>Patient Charts</span>
          </Link>
        </div>
      </div>

      {/* Non-Auto-Prescribe Clinical Boundary Notice */}
      <div className="bg-amber-50 border-l-4 border-amber-500 p-4 rounded-r-xl text-xs text-amber-900 flex items-start gap-3">
        <span className="text-xl">🛡️</span>
        <div>
          <span className="font-bold block">Strict Record-Keeping & Clinical Communication Boundary</span>
          <span>
            This tool stores and formats prescriptions authored directly by the licensed clinician. It does not
            substitute for clinical judgment. All choices of medications, dosages, and override rationales remain
            the sole responsibility of the attending physician.
          </span>
        </div>
      </div>

      {/* STEP 1 & 2: Patient Selector & Section 9 Patient Context with Warning Banners */}
      <div className="bg-gradient-to-r from-indigo-900 via-indigo-800 to-indigo-950 text-white rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <label className="text-xs font-bold text-indigo-200 uppercase tracking-wider block">
              Step 1: Select Active Patient Chart
            </label>
            <div className="relative inline-block min-w-[320px]">
              <select
                value={selectedPatientId}
                onChange={handleSelectPatient}
                className="w-full bg-indigo-950 text-white font-bold text-sm px-4 py-2.5 rounded-xl border border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-300 cursor-pointer"
              >
                {patients.map((p) => (
                  <option key={p.id} value={p.id} className="text-gray-900 bg-white">
                    {p.name} ({p.age}y, {p.gender}) • {p.active_prescriptions_count} Active Rx
                  </option>
                ))}
              </select>
            </div>
          </div>

          {selectedPatient && (
            <div className="flex flex-wrap gap-3 text-xs bg-indigo-950/70 p-3 rounded-xl border border-indigo-700/60">
              <div>
                <span className="text-indigo-300 block text-[10px] uppercase font-bold">Demographics</span>
                <span className="font-semibold text-white">
                  {selectedPatient.name} • {selectedPatient.age}y ({selectedPatient.gender})
                </span>
              </div>
              <div className="border-l border-indigo-700/60 pl-3">
                <span className="text-indigo-300 block text-[10px] uppercase font-bold">Clinical Stage</span>
                <span className="font-bold text-yellow-300">
                  {selectedPatient.care_level_title || `Level ${selectedPatient.care_level || 1}`}
                </span>
              </div>
              <div className="border-l border-indigo-700/60 pl-3">
                <span className="text-indigo-300 block text-[10px] uppercase font-bold">BMI & Blood Group</span>
                <span className="font-semibold text-white">
                  {selectedPatient.bmi ? `${selectedPatient.bmi} kg/m²` : "N/A"} • {selectedPatient.blood_group || "N/A"}
                </span>
              </div>
              <div className="border-l border-indigo-700/60 pl-3">
                <span className="text-indigo-300 block text-[10px] uppercase font-bold">Active Rx</span>
                <span className="font-extrabold text-emerald-400">{selectedPatient.active_prescriptions_count} active</span>
              </div>
            </div>
          )}
        </div>

        {/* Section 9: Context Warning Banners */}
        {selectedPatient && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
            {/* Known Allergies Banner */}
            <div
              className={`p-3 rounded-xl border text-xs flex items-start gap-2.5 transition-all ${
                selectedPatient.allergies || selectedPatient.food_allergies
                  ? "bg-red-950/80 border-red-500/80 text-red-100"
                  : "bg-emerald-950/40 border-emerald-600/40 text-emerald-200"
              }`}
            >
              <span className="text-base mt-0.5">
                {selectedPatient.allergies || selectedPatient.food_allergies ? "🚨" : "✓"}
              </span>
              <div>
                <span className="font-bold uppercase tracking-wide block text-[11px]">
                  {selectedPatient.allergies || selectedPatient.food_allergies
                    ? "Known Patient Allergies Recorded"
                    : "Allergies: No Recorded Hypersensitivities"}
                </span>
                <p className="mt-0.5 font-medium">
                  {selectedPatient.allergies
                    ? `Drug Allergies: ${selectedPatient.allergies}`
                    : "No documented drug allergies."}
                  {selectedPatient.food_allergies ? ` • Food: ${selectedPatient.food_allergies}` : ""}
                </p>
                {(selectedPatient.allergies || selectedPatient.food_allergies) && (
                  <p className="text-[10px] text-red-300 mt-1">
                    Safety Engine will automatically block prescriptions containing cross-reactive allergens.
                  </p>
                )}
              </div>
            </div>

            {/* Existing Active Medications Banner */}
            <div className="p-3 rounded-xl border bg-blue-950/60 border-blue-500/60 text-blue-100 text-xs flex items-start gap-2.5">
              <span className="text-base mt-0.5">💊</span>
              <div>
                <span className="font-bold uppercase tracking-wide block text-[11px]">
                  Current Active Medications
                </span>
                <p className="mt-0.5 font-medium">
                  {selectedPatient.current_medications || "No active baseline medications recorded in chart."}
                </p>
                <p className="text-[10px] text-blue-300 mt-1">
                  Active drugs will be cross-checked for therapeutic duplication and interaction warnings.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Main Grid: Issue/Author Prescription (Left) + Patient History (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Prescription Authoring Builder (7 Columns) */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-6">
          <div className="flex items-center justify-between border-b border-gray-100 pb-4">
            <div>
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <span>✍️</span>
                <span>Author Prescription (Steps 3 - 11)</span>
              </h2>
              <p className="text-xs text-gray-500">
                Prescribing for <strong className="text-indigo-900">{selectedPatient?.name || "Selected Patient"}</strong>
              </p>
            </div>
            <span className="text-xs font-mono font-semibold bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-md border border-indigo-100">
              Structured ℞ Workflow
            </span>
          </div>

          {formSuccess && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-xs text-emerald-800 font-semibold flex items-center gap-2 animate-fade-in">
              <span>✓</span>
              <span>{formSuccess}</span>
            </div>
          )}

          {formError && (
            <div className="rounded-xl bg-red-50 border border-red-200 p-3.5 text-xs text-red-800 font-semibold flex items-center gap-2 animate-fade-in">
              <span>⚠️</span>
              <span>{formError}</span>
            </div>
          )}

          {/* Form Medication Lines */}
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-gray-700">
                Medication Line Items ({items.length})
              </label>
              <button
                type="button"
                onClick={addItem}
                className="text-xs font-bold text-indigo-700 hover:text-indigo-900 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1"
              >
                <span>+</span>
                <span>Add Medication Line</span>
              </button>
            </div>

            {items.map((item, idx) => (
              <div
                key={idx}
                className="p-5 rounded-2xl border border-gray-200 bg-gray-50/40 space-y-4 relative transition-all hover:border-indigo-300 shadow-2xs"
              >
                {/* Line Header */}
                <div className="flex items-center justify-between border-b border-gray-200/70 pb-2.5">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black text-indigo-800 bg-indigo-100 px-2 py-0.5 rounded">
                      Item #{idx + 1}
                    </span>
                    {item.generic_name && (
                      <span className="text-[11px] font-semibold text-gray-600">
                        Generic: {item.generic_name}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        setActiveItemSelectorIndex(activeItemSelectorIndex === idx ? null : idx)
                      }
                      className="text-xs text-indigo-700 hover:text-indigo-900 font-bold bg-white px-2.5 py-1 rounded border border-indigo-200 shadow-2xs flex items-center gap-1"
                    >
                      <span>🔍</span>
                      <span>Pick from Medicine Library</span>
                    </button>
                    {items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeItem(idx)}
                        className="text-xs text-red-600 hover:text-red-800 font-semibold hover:underline"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>

                {/* Medicine Library Quick Dropdown Modal/Selector */}
                {activeItemSelectorIndex === idx && (
                  <div className="bg-white p-4 rounded-xl border-2 border-indigo-400 shadow-lg space-y-3 animate-scale-up">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-indigo-900 uppercase">
                        Select from LiverCare Medicine Library
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveItemSelectorIndex(null)}
                        className="text-gray-400 hover:text-gray-600 text-xs font-bold"
                      >
                        ✕ Close
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        placeholder="Search by drug name or generic..."
                        value={medicineFilterQuery}
                        onChange={(e) => setMedicineFilterQuery(e.target.value)}
                        className="input-field text-xs py-1.5"
                      />
                      <select
                        value={medicineCategoryFilter}
                        onChange={(e) => setMedicineCategoryFilter(e.target.value)}
                        className="input-field text-xs py-1.5"
                      >
                        <option value="all">All Categories</option>
                        <option value="hepatoprotective">Hepatoprotective Agents</option>
                        <option value="statins">Statins & Lipid Regulators</option>
                        <option value="antidiabetic">Antidiabetic & Insulin Sensitizers</option>
                        <option value="antioxidants">Antioxidants & Cytoprotective</option>
                        <option value="antiviral">Antiviral Agents</option>
                        <option value="analgesics">Analgesics & Antipyretics</option>
                      </select>
                    </div>

                    <div className="max-h-48 overflow-y-auto space-y-1.5 border border-gray-200 rounded-lg p-1.5">
                      {filteredMedicines.length === 0 ? (
                        <p className="text-xs text-gray-500 text-center py-3">
                          No matching medicines found.
                        </p>
                      ) : (
                        filteredMedicines.map((med) => (
                          <div
                            key={med.medicine_id}
                            onClick={() => selectMedicineForLine(idx, med)}
                            className="p-2 rounded-md hover:bg-indigo-50 border border-transparent hover:border-indigo-200 cursor-pointer flex items-center justify-between text-xs transition-colors"
                          >
                            <div>
                              <span className="font-bold text-gray-900">{med.name}</span>
                              <span className="text-gray-500 text-[11px] block">
                                {med.generic_name} • {med.form} ({med.route})
                              </span>
                            </div>
                            <div className="text-right">
                              <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700">
                                {med.category}
                              </span>
                              {med.requires_lab_monitoring && (
                                <span className="text-[10px] text-amber-700 font-bold block">
                                  🔬 Lab Monitoring
                                </span>
                              )}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {/* Step 3: Drug Name & Generic Name */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">
                      Drug / Medication Name *
                    </label>
                    <input
                      type="text"
                      value={item.drug_name}
                      onChange={(e) => handleItemChange(idx, "drug_name", e.target.value)}
                      placeholder="e.g. Ursodeoxycholic Acid (UDCA)"
                      className="input-field text-xs py-2"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">
                      Route & Formulation
                    </label>
                    <div className="flex gap-2">
                      <select
                        value={item.route || "Oral"}
                        onChange={(e) => handleItemChange(idx, "route", e.target.value)}
                        className="input-field text-xs py-2 w-1/2"
                      >
                        <option value="Oral">Oral</option>
                        <option value="Subcutaneous">Subcutaneous</option>
                        <option value="Intravenous">Intravenous</option>
                        <option value="Topical">Topical</option>
                      </select>
                      <select
                        value={item.form || "Tablet"}
                        onChange={(e) => handleItemChange(idx, "form", e.target.value)}
                        className="input-field text-xs py-2 w-1/2"
                      >
                        <option value="Tablet">Tablet</option>
                        <option value="Capsule">Capsule</option>
                        <option value="Syrup / Liquid">Syrup / Liquid</option>
                        <option value="Pre-filled Pen">Pre-filled Pen</option>
                        <option value="Injection">Injection</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Step 4, 5, 6: Structured Dosage, Frequency, Duration (No free-text when structured options exist) */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* Step 4: Strength / Potency */}
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">
                      Strength / Dosage Option *
                    </label>
                    {item.available_dosages && item.available_dosages.length > 0 ? (
                      <select
                        value={item.strength}
                        onChange={(e) => handleItemChange(idx, "strength", e.target.value)}
                        className="input-field text-xs py-2 font-semibold text-indigo-900 bg-indigo-50/50"
                      >
                        {item.available_dosages.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        value={item.strength}
                        onChange={(e) => handleItemChange(idx, "strength", e.target.value)}
                        placeholder="e.g. 300 mg, 500 mg, 10 mg"
                        className="input-field text-xs py-2"
                        required
                      />
                    )}
                  </div>

                  {/* Step 5: Frequency */}
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">
                      Frequency (Schedule) *
                    </label>
                    <select
                      value={item.frequency}
                      onChange={(e) => handleItemChange(idx, "frequency", e.target.value)}
                      className="input-field text-xs py-2"
                    >
                      {item.common_frequencies && item.common_frequencies.length > 0 ? (
                        item.common_frequencies.map((freq) => (
                          <option key={freq} value={freq}>
                            {freq}
                          </option>
                        ))
                      ) : (
                        <>
                          <option value="Once daily (OD)">Once daily (OD)</option>
                          <option value="Twice daily (BD)">Twice daily (BD)</option>
                          <option value="Three times daily (TDS)">Three times daily (TDS)</option>
                          <option value="Four times daily (QDS)">Four times daily (QDS)</option>
                          <option value="Once daily at bedtime (OD)">Once daily at bedtime (OD)</option>
                          <option value="Every alternate day">Every alternate day</option>
                          <option value="Once weekly">Once weekly</option>
                          <option value="As needed (SOS)">As needed (SOS)</option>
                        </>
                      )}
                    </select>
                  </div>

                  {/* Step 6: Duration */}
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">
                      Duration *
                    </label>
                    <select
                      value={item.duration}
                      onChange={(e) => handleItemChange(idx, "duration", e.target.value)}
                      className="input-field text-xs py-2"
                    >
                      {item.default_duration_options && item.default_duration_options.length > 0 ? (
                        item.default_duration_options.map((dur) => (
                          <option key={dur} value={dur}>
                            {dur}
                          </option>
                        ))
                      ) : (
                        <>
                          <option value="7 days">7 days</option>
                          <option value="14 days">14 days</option>
                          <option value="30 days">30 days</option>
                          <option value="60 days">60 days</option>
                          <option value="90 days">90 days</option>
                          <option value="180 days">180 days (6 months)</option>
                          <option value="Continuous / Chronic">Continuous / Chronic</option>
                        </>
                      )}
                    </select>
                  </div>
                </div>

                {/* Step 7: Timing & Food Schedule */}
                <div className="space-y-2 pt-2 border-t border-gray-200">
                  <label className="block text-[11px] font-bold text-gray-700">
                    Step 7: Daily Administration Timing & Meal Relation
                  </label>
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-lg border border-gray-200">
                      <label className="flex items-center gap-1.5 cursor-pointer text-xs font-semibold text-gray-800">
                        <input
                          type="checkbox"
                          checked={item.morning}
                          onChange={(e) => handleItemChange(idx, "morning", e.target.checked)}
                          className="rounded text-indigo-600 focus:ring-indigo-500"
                        />
                        <span>🌅 Morning</span>
                      </label>
                      <span className="text-gray-300">|</span>
                      <label className="flex items-center gap-1.5 cursor-pointer text-xs font-semibold text-gray-800">
                        <input
                          type="checkbox"
                          checked={item.afternoon}
                          onChange={(e) => handleItemChange(idx, "afternoon", e.target.checked)}
                          className="rounded text-indigo-600 focus:ring-indigo-500"
                        />
                        <span>☀️ Afternoon</span>
                      </label>
                      <span className="text-gray-300">|</span>
                      <label className="flex items-center gap-1.5 cursor-pointer text-xs font-semibold text-gray-800">
                        <input
                          type="checkbox"
                          checked={item.night}
                          onChange={(e) => handleItemChange(idx, "night", e.target.checked)}
                          className="rounded text-indigo-600 focus:ring-indigo-500"
                        />
                        <span>🌙 Night</span>
                      </label>
                    </div>

                    <select
                      value={item.meal_timing}
                      onChange={(e) => handleItemChange(idx, "meal_timing", e.target.value)}
                      className="input-field text-xs py-1.5 max-w-[240px]"
                    >
                      <option value="Take immediately after meals">🍽️ Take after meals</option>
                      <option value="Take 30 minutes before breakfast">🍽️ 30 mins before breakfast</option>
                      <option value="Take with meals">🍽️ Take with meals</option>
                      <option value="Take on an empty stomach">🍽️ On empty stomach</option>
                      <option value="Take at bedtime">🌙 Take at bedtime</option>
                    </select>
                  </div>
                </div>

                {/* Step 8: Standardized Instructions Chip Multi-Selector (Section 14) */}
                <div className="space-y-2 pt-2 border-t border-gray-200">
                  <div className="flex items-center justify-between">
                    <label className="block text-[11px] font-bold text-gray-700">
                      Step 8: Standardized Patient Instructions (Section 14 Catalog)
                    </label>
                    <span className="text-[10px] text-indigo-600 font-semibold">
                      {item.standardized_instructions.length} selected
                    </span>
                  </div>

                  {standardizedCatalog && (
                    <div className="space-y-2 bg-white p-3 rounded-xl border border-gray-200">
                      <div>
                        <span className="text-[10px] font-bold uppercase text-gray-400 block mb-1">
                          🍽️ Meal & Timing
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {standardizedCatalog.meal_timing.map((inst) => {
                            const active = item.standardized_instructions.includes(inst);
                            return (
                              <button
                                key={inst}
                                type="button"
                                onClick={() => toggleInstruction(idx, inst)}
                                className={`text-[10px] px-2.5 py-1 rounded-full font-medium transition-all ${
                                  active
                                    ? "bg-indigo-600 text-white shadow-2xs"
                                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                                }`}
                              >
                                {active ? "✓ " : "+ "}
                                {inst}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <span className="text-[10px] font-bold uppercase text-gray-400 block mb-1">
                          💧 Administration & Safety
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {standardizedCatalog.administration.map((inst) => {
                            const active = item.standardized_instructions.includes(inst);
                            return (
                              <button
                                key={inst}
                                type="button"
                                onClick={() => toggleInstruction(idx, inst)}
                                className={`text-[10px] px-2.5 py-1 rounded-full font-medium transition-all ${
                                  active
                                    ? "bg-indigo-600 text-white shadow-2xs"
                                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                                }`}
                              >
                                {active ? "✓ " : "+ "}
                                {inst}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <span className="text-[10px] font-bold uppercase text-gray-400 block mb-1">
                          🛡️ Lifestyle & Precautions
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {standardizedCatalog.lifestyle_precautions.map((inst) => {
                            const active = item.standardized_instructions.includes(inst);
                            return (
                              <button
                                key={inst}
                                type="button"
                                onClick={() => toggleInstruction(idx, inst)}
                                className={`text-[10px] px-2.5 py-1 rounded-full font-medium transition-all ${
                                  active
                                    ? "bg-indigo-600 text-white shadow-2xs"
                                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                                }`}
                              >
                                {active ? "✓ " : "+ "}
                                {inst}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <span className="text-[10px] font-bold uppercase text-gray-400 block mb-1">
                          🔬 Clinical Monitoring
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {standardizedCatalog.monitoring_safety.map((inst) => {
                            const active = item.standardized_instructions.includes(inst);
                            return (
                              <button
                                key={inst}
                                type="button"
                                onClick={() => toggleInstruction(idx, inst)}
                                className={`text-[10px] px-2.5 py-1 rounded-full font-medium transition-all ${
                                  active
                                    ? "bg-indigo-600 text-white shadow-2xs"
                                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                                }`}
                              >
                                {active ? "✓ " : "+ "}
                                {inst}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}

                  <input
                    type="text"
                    value={item.instructions}
                    onChange={(e) => handleItemChange(idx, "instructions", e.target.value)}
                    placeholder="Specific clinician instructions (optional)..."
                    className="input-field text-xs py-1.5 mt-1"
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Doctor Consultation Notes */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 mb-1.5">
              Doctor Consultation Notes & Overall Clinical Advice
            </label>
            <textarea
              value={doctorNotes}
              onChange={(e) => setDoctorNotes(e.target.value)}
              placeholder="Provide overall clinical recommendations, follow-up schedule (e.g. repeat ultrasound & LFTs in 60 days), and dietary guidance..."
              rows={3}
              className="input-field text-xs"
            />
          </div>

          {/* STEP 10: Clinical Safety Engine Verification Card (Section 15) */}
          <div className="rounded-2xl border border-gray-200 p-5 bg-gray-50/50 space-y-4">
            <div className="flex items-center justify-between border-b border-gray-200 pb-3">
              <div className="flex items-center gap-2">
                <span className="text-lg">🛡️</span>
                <div>
                  <h3 className="text-sm font-bold text-gray-900">
                    Step 10: Clinical Safety Engine Evaluation
                  </h3>
                  <p className="text-[11px] text-gray-500">
                    Automated allergy, duplicate therapy, contraindication, and lab monitoring check.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {checkingSafety && (
                  <span className="text-xs text-indigo-600 flex items-center gap-1">
                    <span className="h-3 w-3 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
                    Checking...
                  </span>
                )}
                <button
                  type="button"
                  onClick={runSafetyCheck}
                  className="text-xs text-indigo-700 hover:text-indigo-900 font-bold bg-white px-2.5 py-1 rounded-md border border-indigo-200 shadow-2xs"
                >
                  🔄 Re-verify
                </button>
              </div>
            </div>

            {/* Safety Result Status */}
            {safetyReport ? (
              <div className="space-y-3">
                {/* Level Badge Banner */}
                <div
                  className={`p-3.5 rounded-xl border flex items-start gap-3 ${
                    safetyReport.overall_level === "RED"
                      ? "bg-red-50 border-red-300 text-red-900"
                      : safetyReport.overall_level === "AMBER"
                      ? "bg-amber-50 border-amber-300 text-amber-900"
                      : "bg-emerald-50 border-emerald-300 text-emerald-900"
                  }`}
                >
                  <span className="text-2xl mt-0.5">
                    {safetyReport.overall_level === "RED"
                      ? "🚨"
                      : safetyReport.overall_level === "AMBER"
                      ? "⚠️"
                      : "✓"}
                  </span>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <span className="font-black text-xs uppercase tracking-wide">
                        Safety Status: {safetyReport.overall_level}
                      </span>
                      <span className="text-[11px] font-bold">
                        {safetyReport.red_count} Critical • {safetyReport.amber_count} Warnings
                      </span>
                    </div>
                    <p className="text-xs mt-1 font-medium">{safetyReport.summary}</p>
                  </div>
                </div>

                {/* Individual Safety Check Cards */}
                {safetyReport.checks && safetyReport.checks.length > 0 && (
                  <div className="space-y-2 pt-1">
                    {safetyReport.checks.map((c, cIdx) => (
                      <div
                        key={cIdx}
                        className={`p-3 rounded-xl border text-xs space-y-1 ${
                          c.severity === "RED"
                            ? "bg-red-50/60 border-red-200 text-red-950"
                            : c.severity === "AMBER"
                            ? "bg-amber-50/60 border-amber-200 text-amber-950"
                            : "bg-emerald-50/60 border-emerald-200 text-emerald-950"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold flex items-center gap-1.5">
                            <span>{c.severity === "RED" ? "🛑" : c.severity === "AMBER" ? "⚠️" : "✓"}</span>
                            <span>{c.title}</span>
                          </span>
                          <span
                            className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${
                              c.severity === "RED"
                                ? "bg-red-200 text-red-800"
                                : c.severity === "AMBER"
                                ? "bg-amber-200 text-amber-800"
                                : "bg-emerald-200 text-emerald-800"
                            }`}
                          >
                            {c.severity} • {c.type}
                          </span>
                        </div>
                        <p className="text-[11px] text-gray-700">{c.message}</p>
                        {c.recommendation && (
                          <p className="text-[11px] font-semibold text-indigo-900 bg-white/70 p-1.5 rounded border border-gray-200/50">
                            💡 Action: {c.recommendation}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* STEP 11: Non-Bypassable RED Warning Acknowledgment Section */}
                {hasRedAlerts && (
                  <div className="bg-red-950 text-white p-4 rounded-xl space-y-3 border-2 border-red-500 shadow-md animate-fade-in">
                    <div className="flex items-center gap-2">
                      <span className="text-xl">🛑</span>
                      <div>
                        <h4 className="font-extrabold text-xs text-red-200 uppercase tracking-wider">
                          Step 11: Mandatory Physician Acknowledgment Required
                        </h4>
                        <p className="text-[11px] text-red-300">
                          Critical safety alerts detected. You cannot issue or preview this prescription without
                          explicitly acknowledging the clinical risk and documenting your medical justification.
                        </p>
                      </div>
                    </div>

                    <label className="flex items-start gap-2.5 cursor-pointer bg-red-900/60 p-2.5 rounded-lg border border-red-700/80">
                      <input
                        type="checkbox"
                        checked={safetyOverrideAcknowledged}
                        onChange={(e) => setSafetyOverrideAcknowledged(e.target.checked)}
                        className="mt-0.5 rounded text-red-600 focus:ring-red-400 h-4 w-4"
                      />
                      <span className="text-xs font-bold text-red-100">
                        I acknowledge the severe clinical risk(s) identified above and confirm this prescription
                        is medically justified under my clinical supervision.
                      </span>
                    </label>

                    <div>
                      <label className="block text-[11px] font-bold text-red-200 uppercase mb-1">
                        Clinical Justification / Desensitization Rationale * (Min 5 chars)
                      </label>
                      <textarea
                        value={safetyOverrideReason}
                        onChange={(e) => setSafetyOverrideReason(e.target.value)}
                        placeholder="Document clinical rationale, specific patient monitoring plan, or risk-benefit evaluation..."
                        rows={2}
                        className="w-full bg-red-900/40 text-white placeholder-red-300/60 text-xs p-2 rounded-lg border border-red-700 focus:outline-none focus:ring-2 focus:ring-red-400"
                        required
                      />
                      {safetyOverrideAcknowledged && safetyOverrideReason.trim().length < 5 && (
                        <p className="text-[10px] text-yellow-300 mt-1">
                          * Please enter at least 5 characters of medical rationale to proceed.
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-xs text-gray-500 text-center py-3">
                Add medications above to trigger automatic safety verification.
              </div>
            )}
          </div>

          {/* Action Bar (Preview & Save / Issue) */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => handleSaveOrIssue("draft")}
              disabled={submitting}
              className="btn-secondary text-xs px-4 py-2.5 font-bold w-full sm:w-auto"
            >
              <span>💾 Save as Draft</span>
            </button>

            <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
              {/* Review Preview Modal Trigger */}
              <button
                type="button"
                onClick={() => setShowPreviewModal(true)}
                disabled={isSubmissionBlocked}
                className="btn-secondary text-xs px-4 py-2.5 font-bold border-indigo-300 text-indigo-800 hover:bg-indigo-50 flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
                title={
                  isSubmissionBlocked
                    ? "Acknowledge RED safety alerts to enable preview"
                    : "Review full prescription sheet before issuing"
                }
              >
                <span>👁️</span>
                <span>Review Preview (Step 12)</span>
              </button>

              {/* Direct Sign & Issue */}
              <button
                type="button"
                onClick={() => handleSaveOrIssue("active")}
                disabled={submitting || isSubmissionBlocked}
                className="btn-primary text-xs px-6 py-2.5 bg-indigo-700 hover:bg-indigo-800 shadow-md font-bold disabled:opacity-50 disabled:cursor-not-allowed"
                title={
                  isSubmissionBlocked
                    ? "Acknowledge RED safety alerts to issue prescription"
                    : "Sign and issue official prescription"
                }
              >
                {submitting ? (
                  <span className="flex items-center gap-2">
                    <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    Issuing...
                  </span>
                ) : (
                  <span>✍️ Sign & Issue Prescription</span>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Prescription History & Status Lifecycle (Right 5 Columns) */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
                  <span>💊</span>
                  <span>Prescription History & Lifecycle</span>
                </h2>
                <p className="text-xs text-gray-500">
                  {prescriptions.length} recorded prescription{prescriptions.length === 1 ? "" : "s"}
                </p>
              </div>
            </div>

            {/* Filter Tabs & Search */}
            <div className="space-y-2">
              <div className="flex flex-wrap gap-1 bg-gray-100 p-1 rounded-xl text-xs font-semibold">
                {["all", "active", "draft", "completed", "discontinued"].map((st) => (
                  <button
                    key={st}
                    onClick={() => setStatusFilter(st)}
                    className={`px-2.5 py-1 rounded-lg capitalize transition-all ${
                      statusFilter === st
                        ? "bg-white text-indigo-800 shadow-2xs"
                        : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              <input
                type="text"
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                placeholder="Search by Rx ID or medicine name..."
                className="input-field text-xs py-1.5"
              />
            </div>

            {loadingPrescriptions ? (
              <div className="py-12 text-center text-gray-400 text-xs">
                <div className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent mx-auto mb-2" />
                Loading prescriptions...
              </div>
            ) : prescriptions.length === 0 ? (
              <div className="py-12 text-center text-gray-500 space-y-2">
                <span className="text-3xl block">📋</span>
                <p className="text-xs font-semibold">No prescriptions match current filters.</p>
                <p className="text-[11px] text-gray-400">
                  Author and issue a prescription on the left to add to the patient chart.
                </p>
              </div>
            ) : (
              <div className="space-y-4 max-h-[900px] overflow-y-auto pr-1">
                {prescriptions.map((rx) => {
                  const isActive = rx.status === "active";
                  const isDraft = rx.status === "draft";
                  const isCompleted = rx.status === "completed";
                  const isDiscontinued = rx.status === "discontinued";

                  return (
                    <div
                      key={rx.id}
                      className={`p-4 rounded-xl border transition-all space-y-3 ${
                        isActive
                          ? "border-emerald-300 bg-emerald-50/20 shadow-2xs"
                          : isDraft
                          ? "border-amber-300 bg-amber-50/20 shadow-2xs"
                          : "border-gray-200 bg-gray-50/40 opacity-95"
                      }`}
                    >
                      {/* Rx Header */}
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-extrabold text-xs text-indigo-900 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded">
                              {rx.prescription_id}
                            </span>
                            <span
                              className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                                isActive
                                  ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                                  : isDraft
                                  ? "bg-amber-100 text-amber-800 border border-amber-300"
                                  : isCompleted
                                  ? "bg-blue-100 text-blue-800 border border-blue-300"
                                  : "bg-gray-200 text-gray-700 border border-gray-300"
                              }`}
                            >
                              {rx.status}
                            </span>
                          </div>
                          <p className="text-[11px] text-gray-500 mt-1">
                            Issued: {rx.issued_date} • {rx.issued_time}
                            {rx.signed_at && (
                              <span className="text-emerald-700 font-semibold block">
                                ✓ Signed: {new Date(rx.signed_at).toLocaleDateString()}
                              </span>
                            )}
                          </p>
                        </div>

                        {/* PDF Download Button */}
                        <button
                          onClick={() => handleDownloadPdf(rx.id)}
                          disabled={downloadingPdfId === rx.id}
                          className="btn-secondary text-[11px] py-1 px-2.5 text-indigo-800 border-indigo-200 hover:bg-indigo-50 flex items-center gap-1 font-bold"
                          title="Download official pharmacy PDF"
                        >
                          {downloadingPdfId === rx.id ? (
                            <span>Generating...</span>
                          ) : (
                            <>
                              <span>📄</span>
                              <span>PDF</span>
                            </>
                          )}
                        </button>
                      </div>

                      {/* Safety Status Stamp */}
                      {rx.safety_override_acknowledged && (
                        <div className="bg-red-50 border border-red-200 rounded p-2 text-[10px] text-red-800 font-medium">
                          <span className="font-bold block">🛑 Clinician Safety Override Acknowledged:</span>
                          <span>"{rx.safety_override_reason}"</span>
                        </div>
                      )}

                      {/* Items List */}
                      <div className="space-y-2 border-t border-gray-200/60 pt-2">
                        {rx.items.map((it) => (
                          <div
                            key={it.id}
                            className="bg-white p-2.5 rounded-lg border border-gray-200/80 text-xs space-y-1"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-gray-900">
                                {it.drug_name} {it.strength}
                              </span>
                              <span className="text-[10px] font-semibold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded">
                                {it.frequency}
                              </span>
                            </div>
                            <div className="text-[11px] text-gray-600 flex flex-wrap gap-x-3">
                              <span>
                                Dosage: <strong>{it.dosage}</strong>
                              </span>
                              <span>
                                Duration: <strong>{it.duration}</strong>
                              </span>
                              {it.route && (
                                <span>
                                  Route: <strong>{it.route}</strong>
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-indigo-950 bg-indigo-50/60 px-2 py-0.5 rounded border border-indigo-100 font-medium">
                              ⏰ {it.timing}
                            </div>
                            {it.standardized_instructions && it.standardized_instructions.length > 0 && (
                              <div className="flex flex-wrap gap-1 pt-1">
                                {it.standardized_instructions.map((inst, sIdx) => (
                                  <span
                                    key={sIdx}
                                    className="text-[9px] bg-gray-100 text-gray-700 px-1.5 py-0.5 rounded"
                                  >
                                    • {inst}
                                  </span>
                                ))}
                              </div>
                            )}
                            {it.instructions && (
                              <p className="text-[10px] text-gray-500 italic">
                                Note: {it.instructions}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>

                      {/* Doctor Notes */}
                      {rx.notes && (
                        <div className="bg-gray-100 p-2.5 rounded-lg text-xs text-gray-700">
                          <span className="font-bold text-[10px] uppercase text-gray-500 block">
                            Doctor Consultation Notes:
                          </span>
                          <span>{rx.notes}</span>
                        </div>
                      )}

                      {/* Status Lifecycle Actions */}
                      <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-gray-200/60">
                        {isDraft && (
                          <>
                            <button
                              onClick={() => handleSignDraft(rx)}
                              disabled={statusUpdatingId === rx.id}
                              className="text-xs font-bold text-white bg-indigo-700 hover:bg-indigo-800 px-2.5 py-1 rounded-lg transition-colors shadow-2xs"
                            >
                              ✍️ Sign & Issue
                            </button>
                            <button
                              onClick={() => handleUpdateStatus(rx.id, "cancelled")}
                              disabled={statusUpdatingId === rx.id}
                              className="text-xs font-bold text-gray-700 bg-gray-100 hover:bg-gray-200 px-2.5 py-1 rounded-lg transition-colors"
                            >
                              Cancel Draft
                            </button>
                          </>
                        )}

                        {isActive && (
                          <>
                            <button
                              onClick={() => handleUpdateStatus(rx.id, "completed")}
                              disabled={statusUpdatingId === rx.id}
                              className="text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 px-2.5 py-1 rounded-lg transition-colors"
                            >
                              Mark Completed
                            </button>
                            <button
                              onClick={() => handleUpdateStatus(rx.id, "discontinued")}
                              disabled={statusUpdatingId === rx.id}
                              className="text-xs font-bold text-red-700 bg-red-50 hover:bg-red-100 px-2.5 py-1 rounded-lg transition-colors"
                            >
                              Discontinue
                            </button>
                          </>
                        )}
                      </div>

                      {/* Audit Trail Drawer Toggle */}
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedAuditId(expandedAuditId === rx.id ? null : rx.id)
                          }
                          className="text-[11px] text-indigo-700 hover:text-indigo-900 font-semibold flex items-center gap-1"
                        >
                          <span>{expandedAuditId === rx.id ? "▼" : "▶"}</span>
                          <span>Audit Trail ({rx.audit_logs?.length || 0} events)</span>
                        </button>

                        {expandedAuditId === rx.id && rx.audit_logs && (
                          <div className="mt-2 bg-gray-100 p-2.5 rounded-lg text-[10px] space-y-1.5 animate-fade-in border border-gray-200 font-mono">
                            {rx.audit_logs.map((log) => (
                              <div
                                key={log.id}
                                className="border-b border-gray-200 pb-1 last:border-none"
                              >
                                <div className="flex justify-between font-bold text-gray-800">
                                  <span>{log.action}</span>
                                  <span>{new Date(log.timestamp).toLocaleString()}</span>
                                </div>
                                <div className="text-gray-600">
                                  By: {log.performed_by_name} ({log.performed_by_role})
                                  {log.previous_status && log.new_status && (
                                    <span>
                                      {" "}
                                      • {log.previous_status} → {log.new_status}
                                    </span>
                                  )}
                                </div>
                                {log.notes && (
                                  <div className="text-gray-500 italic">"{log.notes}"</div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* STEP 12: Prescription Review & Preview Modal (Section 16) */}
      {showPreviewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full my-8 p-6 sm:p-8 space-y-6 border border-gray-200 animate-scale-up">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-gray-200 pb-4">
              <div>
                <span className="text-[11px] font-extrabold uppercase text-indigo-700 tracking-wider">
                  Step 12: Clinical Review & Verification
                </span>
                <h3 className="text-xl font-black text-gray-900">
                  Prescription Preview Sheet
                </h3>
              </div>
              <button
                onClick={() => setShowPreviewModal(false)}
                className="text-gray-400 hover:text-gray-600 font-bold text-lg"
              >
                ✕
              </button>
            </div>

            {/* High-Fidelity Prescription Facsimile Sheet */}
            <div className="border-2 border-gray-800 rounded-xl p-6 bg-white space-y-6 font-serif">
              {/* Clinic & Physician Header */}
              <div className="flex flex-col sm:flex-row justify-between items-start border-b-2 border-gray-800 pb-4 gap-4">
                <div>
                  <h2 className="text-lg font-black tracking-tight text-gray-900 font-sans uppercase">
                    LiverCare AI Hepatology Center
                  </h2>
                  <p className="text-xs text-gray-600 font-sans">
                    Metabolic & Advanced Liver Disease Specialized Care
                  </p>
                </div>
                <div className="sm:text-right font-sans">
                  <p className="font-extrabold text-sm text-gray-900">
                    {doctorProfile?.full_name || "Dr. Arvind Sharma"}
                  </p>
                  <p className="text-xs text-gray-600">
                    {doctorProfile?.qualification || "MD (Hepatology)"}
                  </p>
                  <p className="text-[11px] text-gray-500 font-mono">
                    Reg No: {doctorProfile?.medical_registration_id || "MCI-TN-2014-84920"}
                  </p>
                </div>
              </div>

              {/* Patient Demographics & Date */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-gray-50 p-3 rounded-lg border border-gray-200 font-sans text-xs">
                <div>
                  <span className="text-gray-400 block text-[10px] uppercase font-bold">Patient Name</span>
                  <span className="font-bold text-gray-900">{selectedPatient?.name}</span>
                </div>
                <div>
                  <span className="text-gray-400 block text-[10px] uppercase font-bold">Age / Gender</span>
                  <span className="font-semibold text-gray-900">
                    {selectedPatient?.age} yrs • {selectedPatient?.gender}
                  </span>
                </div>
                <div>
                  <span className="text-gray-400 block text-[10px] uppercase font-bold">Clinical Care Stage</span>
                  <span className="font-bold text-indigo-900">
                    {selectedPatient?.care_level_title || `Level ${selectedPatient?.care_level || 1}`}
                  </span>
                </div>
                <div>
                  <span className="text-gray-400 block text-[10px] uppercase font-bold">Prescription Date</span>
                  <span className="font-semibold text-gray-900">
                    {new Date().toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}
                  </span>
                </div>
              </div>

              {/* ℞ Symbol & Medications Table */}
              <div className="space-y-2">
                <div className="flex items-center gap-2 font-serif text-3xl font-black text-indigo-950">
                  <span>℞</span>
                  <span className="text-xs font-sans font-extrabold uppercase tracking-widest text-gray-500">
                    Prescribed Medication Orders
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left font-sans text-xs border border-gray-200">
                    <thead className="bg-gray-100 border-b border-gray-200 text-gray-700 text-[11px] uppercase font-bold">
                      <tr>
                        <th className="p-2.5">#</th>
                        <th className="p-2.5">Medication & Strength</th>
                        <th className="p-2.5">Form / Route</th>
                        <th className="p-2.5">Frequency & Dosage</th>
                        <th className="p-2.5">Duration</th>
                        <th className="p-2.5">Schedule & Instructions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {items.map((it, i) => (
                        <tr key={i} className="hover:bg-gray-50/60">
                          <td className="p-2.5 font-bold text-gray-400">{i + 1}</td>
                          <td className="p-2.5">
                            <span className="font-bold text-gray-900 block">
                              {it.drug_name} {it.strength}
                            </span>
                            {it.generic_name && (
                              <span className="text-[10px] text-gray-500 block">
                                Generic: {it.generic_name}
                              </span>
                            )}
                          </td>
                          <td className="p-2.5 text-gray-600">
                            {it.form} • {it.route}
                          </td>
                          <td className="p-2.5 text-gray-800">
                            <strong>{it.dosage}</strong> — {it.frequency}
                          </td>
                          <td className="p-2.5 font-semibold text-gray-700">{it.duration}</td>
                          <td className="p-2.5">
                            <span className="text-indigo-900 font-bold block">
                              {formatTimingString(it)}
                            </span>
                            {it.standardized_instructions && it.standardized_instructions.length > 0 && (
                              <p className="text-[10px] text-gray-600 mt-0.5">
                                {it.standardized_instructions.join("; ")}
                              </p>
                            )}
                            {it.instructions && (
                              <p className="text-[10px] text-gray-500 italic mt-0.5">
                                Note: {it.instructions}
                              </p>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Consultation Notes */}
              {doctorNotes && (
                <div className="bg-gray-50 p-3 rounded-lg border border-gray-200 font-sans text-xs space-y-1">
                  <span className="font-bold text-gray-700 uppercase text-[10px] block">
                    Attending Physician Clinical Notes:
                  </span>
                  <p className="text-gray-800">{doctorNotes}</p>
                </div>
              )}

              {/* Clinical Safety Attestation Block */}
              <div className="bg-indigo-50/60 p-3 rounded-lg border border-indigo-200 font-sans text-xs space-y-1">
                <span className="font-bold text-indigo-900 uppercase text-[10px] flex items-center gap-1.5">
                  <span>🛡️</span>
                  <span>Clinical Safety Engine Attestation</span>
                </span>
                {safetyReport?.overall_level === "RED" ? (
                  <p className="text-red-900 font-semibold">
                    🛑 Physician Override Recorded: Severe clinical alerts acknowledged. Justification: "
                    {safetyOverrideReason}"
                  </p>
                ) : (
                  <p className="text-emerald-900 font-semibold">
                    ✓ Verified: Prescription screened against patient allergies, active medications, and MASLD
                    guidelines.
                  </p>
                )}
              </div>

              {/* Section 19 Legal Disclaimer */}
              <div className="text-[10px] text-gray-400 font-sans border-t border-gray-200 pt-3 text-center">
                This document is an official clinical prescription record generated for patient care communication
                and medical chart documentation. Direct electronic pharmacy transmission (EDI e-prescribing) is
                not implied.
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowPreviewModal(false)}
                className="btn-secondary text-xs px-4 py-2.5 font-bold w-full sm:w-auto"
              >
                ← Back to Edit
              </button>

              <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
                <button
                  type="button"
                  onClick={() => handleSaveOrIssue("draft")}
                  disabled={submitting}
                  className="btn-secondary text-xs px-4 py-2.5 font-bold"
                >
                  💾 Save as Draft
                </button>

                <button
                  type="button"
                  onClick={() => handleSaveOrIssue("active")}
                  disabled={submitting || isSubmissionBlocked}
                  className="btn-primary text-xs px-6 py-2.5 bg-indigo-700 hover:bg-indigo-800 shadow-md font-bold"
                >
                  {submitting ? (
                    <span className="flex items-center gap-2">
                      <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      Signing & Issuing...
                    </span>
                  ) : (
                    <span>✍️ Confirm & Issue Prescription</span>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
