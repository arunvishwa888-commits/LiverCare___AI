"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import {
  medicineAPI,
  Medicine,
  MedicineCategory,
  MedicineSummary,
} from "@/lib/api";

export default function DoctorMedicineLibraryPage() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const router = useRouter();

  const [categories, setCategories] = useState<MedicineCategory[]>([]);
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [summary, setSummary] = useState<MedicineSummary | null>(null);
  const [loading, setLoading] = useState(true);

  // Filters State
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedContext, setSelectedContext] = useState("all");

  // Expanded medicine cards for clinical details
  const [expandedMedIds, setExpandedMedIds] = useState<Set<string>>(new Set());

  // Role Guard
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/login");
      return;
    }

    if (isAuthenticated && user?.role !== "doctor" && user?.role !== "admin") {
      router.push("/dashboard");
    }
  }, [isAuthenticated, authLoading, user, router]);

  // Fetch initial data
  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [cats, meds, sum] = await Promise.all([
        medicineAPI.getCategories(),
        medicineAPI.list(),
        medicineAPI.getSummary(),
      ]);
      setCategories(cats);
      setMedicines(meds);
      setSummary(sum);
    } catch (err) {
      console.error("Failed to load medicine library data", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      fetchData();
    }
  }, [isAuthenticated, fetchData]);

  // Filter medicines by search, category, and clinical context
  const filteredMedicines = useMemo(() => {
    return medicines.filter((med) => {
      // 1. Keyword search (name, generic, brand, therapeutic class, indications)
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = med.name.toLowerCase().includes(q);
        const matchesGeneric = med.generic_name.toLowerCase().includes(q);
        const matchesBrand = (med.brand_name || "").toLowerCase().includes(q);
        const matchesClass = med.therapeutic_class.toLowerCase().includes(q);
        const matchesIndications = med.indications.some((ind) => ind.toLowerCase().includes(q));
        if (!matchesName && !matchesGeneric && !matchesBrand && !matchesClass && !matchesIndications) {
          return false;
        }
      }

      // 2. Category filter
      if (selectedCategory !== "all") {
        const matchesCatName = med.category.toLowerCase() === selectedCategory.toLowerCase();
        const matchesCatCode = med.category_id === selectedCategory;
        if (!matchesCatName && !matchesCatCode) {
          return false;
        }
      }

      // 3. Clinical context filter (Section 11)
      if (selectedContext !== "all") {
        if (selectedContext === "primary_masld") {
          if (med.liver_relevance !== "primary_masld") return false;
        } else if (selectedContext === "cardiometabolic_support") {
          if (med.liver_relevance !== "cardiometabolic_support") return false;
        } else if (selectedContext === "lipid_management") {
          if (med.liver_relevance !== "lipid_management") return false;
        } else if (selectedContext === "antioxidant_hepatoprotective") {
          if (!["antioxidant_hepatoprotective", "primary_masld"].includes(med.liver_relevance)) return false;
        } else if (selectedContext === "requires_monitoring") {
          if (!med.requires_lab_monitoring) return false;
        } else if (selectedContext === "cautious_hepatotoxic") {
          if (med.liver_relevance !== "cautious_hepatotoxic") return false;
        }
      }

      return true;
    });
  }, [medicines, searchQuery, selectedCategory, selectedContext]);

  // Toggle card expansion
  const toggleExpand = (medId: string) => {
    setExpandedMedIds((prev) => {
      const next = new Set(prev);
      if (next.has(medId)) {
        next.delete(medId);
      } else {
        next.add(medId);
      }
      return next;
    });
  };

  // Expand / Collapse all
  const expandAll = () => {
    setExpandedMedIds(new Set(medicines.map((m) => m.medicine_id)));
  };

  const collapseAll = () => {
    setExpandedMedIds(new Set());
  };

  // Helper for Clinical Context Badges
  const renderClinicalContextBadge = (relevance: string) => {
    switch (relevance) {
      case "primary_masld":
        return (
          <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-800 border border-emerald-300 font-extrabold text-[11px] px-2.5 py-1 rounded-full">
            <span>🎯</span>
            <span>MASLD / MASH Primary</span>
          </span>
        );
      case "cardiometabolic_support":
        return (
          <span className="inline-flex items-center gap-1 bg-blue-50 text-blue-800 border border-blue-300 font-extrabold text-[11px] px-2.5 py-1 rounded-full">
            <span>⚡</span>
            <span>Cardiometabolic & Glycemic</span>
          </span>
        );
      case "lipid_management":
        return (
          <span className="inline-flex items-center gap-1 bg-purple-50 text-purple-800 border border-purple-300 font-extrabold text-[11px] px-2.5 py-1 rounded-full">
            <span>🩺</span>
            <span>Lipid Management</span>
          </span>
        );
      case "antioxidant_hepatoprotective":
        return (
          <span className="inline-flex items-center gap-1 bg-teal-50 text-teal-800 border border-teal-300 font-extrabold text-[11px] px-2.5 py-1 rounded-full">
            <span>🌿</span>
            <span>Antioxidant & Phytomedicine</span>
          </span>
        );
      case "cautious_hepatotoxic":
        return (
          <span className="inline-flex items-center gap-1 bg-rose-50 text-rose-800 border border-rose-300 font-extrabold text-[11px] px-2.5 py-1 rounded-full">
            <span>⚠️</span>
            <span>Caution: Strict Hepatic Cap</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 bg-gray-100 text-gray-800 border border-gray-300 font-semibold text-[11px] px-2.5 py-1 rounded-full">
            <span>💊</span>
            <span>{relevance}</span>
          </span>
        );
    }
  };

  if (authLoading || loading) {
    return (
      <div className="flex min-h-[80vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs uppercase font-extrabold tracking-widest text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-md border border-indigo-200">
              Section 10 & 11 • Clinical Formulary Reference
            </span>
          </div>
          <h1 className="text-3xl font-black text-gray-900 mt-2">
            Medicine Library
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Standardized pharmacopeia reference with fatty liver clinical context, required laboratory monitoring, and contraindications.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/doctor/prescriptions"
            className="btn-primary text-xs px-3 py-2 bg-indigo-700 hover:bg-indigo-800 flex items-center gap-1.5 font-bold"
          >
            <span>💊</span>
            <span>Manage Prescriptions</span>
          </Link>
          <Link
            href="/doctor/dashboard"
            className="btn-secondary text-xs px-3 py-2 flex items-center gap-1.5 font-bold"
          >
            <span>📋</span>
            <span>Patient Charts</span>
          </Link>
        </div>
      </div>

      {/* Mandatory Section 32 Development Notice Banner */}
      <div className="bg-amber-500 text-white rounded-2xl p-5 shadow-sm space-y-2 border border-amber-600">
        <div className="flex items-start gap-3">
          <span className="text-2xl">⚠️</span>
          <div>
            <h2 className="text-sm font-black tracking-wide uppercase">
              DEMO / DEVELOPMENT DATA — NOT A VALIDATED CLINICAL FORMULARY
            </h2>
            <p className="text-xs text-amber-100 font-medium leading-relaxed mt-1">
              This medicine catalog contains demonstration and developmental dataset models for LiverCare AI architectural testing. It is not an officially approved drug compendium or automated prescribing recommendation. All clinical decisions and dosing regimens must be individually validated by a licensed physician.
            </p>
          </div>
        </div>
      </div>

      {/* Stats Summary Bar */}
      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
            <span className="text-[10px] uppercase font-bold text-gray-400 block">Total Catalog Medicines</span>
            <span className="text-2xl font-black text-gray-900">{summary.total_medicines}</span>
          </div>
          <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
            <span className="text-[10px] uppercase font-bold text-gray-400 block">Pharmacological Categories</span>
            <span className="text-2xl font-black text-indigo-700">{summary.categories_count}</span>
          </div>
          <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
            <span className="text-[10px] uppercase font-bold text-gray-400 block">MASLD/MASH Specific</span>
            <span className="text-2xl font-black text-emerald-700">{summary.masld_specific_count}</span>
          </div>
          <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
            <span className="text-[10px] uppercase font-bold text-gray-400 block">Require Lab Monitoring</span>
            <span className="text-2xl font-black text-amber-600">{summary.requires_monitoring_count}</span>
          </div>
        </div>
      )}

      {/* Search & Filter Controls */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs space-y-4">
        {/* Search Bar & Category Dropdown */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-8 relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by drug name, generic name, brand (e.g. Ursochol, Evion, Ozempic), or indication..."
              className="input-field text-xs pl-10 py-2.5 w-full"
            />
            <span className="absolute left-3.5 top-3 text-gray-400 text-sm">🔍</span>
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-2.5 text-xs text-gray-400 hover:text-gray-600 font-bold"
              >
                ✕
              </button>
            )}
          </div>

          <div className="md:col-span-4">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="input-field text-xs py-2.5 w-full cursor-pointer font-semibold text-gray-800"
            >
              <option value="all">All Pharmacological Categories ({categories.length})</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.name}>
                  {cat.name} ({cat.medicines_count || 0})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Section 11 Fatty Liver Clinical Context Filter Tabs */}
        <div className="space-y-2 pt-2 border-t border-gray-100">
          <label className="text-[11px] uppercase font-black tracking-wider text-gray-500 block">
            Section 11 • Fatty Liver Clinical Context Filter
          </label>
          <div className="flex flex-wrap gap-2">
            {[
              { id: "all", label: "All Contexts", icon: "🌐" },
              { id: "primary_masld", label: "🎯 MASLD / MASH Primary", icon: "🎯" },
              { id: "cardiometabolic_support", label: "⚡ Cardiometabolic & Glycemic", icon: "⚡" },
              { id: "lipid_management", label: "🩺 Lipid Management", icon: "🩺" },
              { id: "antioxidant_hepatoprotective", label: "🌿 Antioxidant & Phytomedicine", icon: "🌿" },
              { id: "requires_monitoring", label: "🧪 Requires Lab Monitoring", icon: "🧪" },
              { id: "cautious_hepatotoxic", label: "⚠️ Caution / Strict Cap", icon: "⚠️" },
            ].map((tab) => {
              const active = selectedContext === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setSelectedContext(tab.id)}
                  className={`text-xs px-3.5 py-1.5 rounded-xl font-bold transition-all border ${
                    active
                      ? "bg-indigo-700 text-white border-indigo-800 shadow-xs"
                      : "bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100 hover:border-gray-300"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Results Summary & Accordion Toggle */}
        <div className="flex items-center justify-between pt-2 border-t border-gray-100 text-xs text-gray-500">
          <span>
            Showing <strong className="text-gray-900">{filteredMedicines.length}</strong> of {medicines.length} medicines
          </span>
          <div className="flex gap-3">
            <button
              onClick={expandAll}
              className="text-xs text-indigo-700 hover:text-indigo-900 font-semibold hover:underline"
            >
              Expand All Details
            </button>
            <span className="text-gray-300">|</span>
            <button
              onClick={collapseAll}
              className="text-xs text-indigo-700 hover:text-indigo-900 font-semibold hover:underline"
            >
              Collapse All
            </button>
          </div>
        </div>
      </div>

      {/* Medicines Cards List */}
      {filteredMedicines.length === 0 ? (
        <div className="card text-center py-16 space-y-3">
          <span className="text-4xl block">🔍</span>
          <h3 className="text-base font-bold text-gray-800">No medicines match your search criteria.</h3>
          <p className="text-xs text-gray-500">
            Try resetting the search keyword or selecting "All Contexts" in the filter tabs above.
          </p>
          <button
            onClick={() => {
              setSearchQuery("");
              setSelectedCategory("all");
              setSelectedContext("all");
            }}
            className="btn-secondary text-xs px-4 py-2 inline-block mt-2 font-bold"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredMedicines.map((med) => {
            const isExpanded = expandedMedIds.has(med.medicine_id);

            return (
              <div
                key={med.medicine_id}
                className="bg-white rounded-2xl border border-gray-200 shadow-xs p-6 space-y-4 transition-all hover:border-indigo-300"
              >
                {/* Top Row: Title, Codes, Badges */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-gray-100 pb-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-black text-gray-900">{med.name}</h3>
                      <span className="font-mono text-[10px] font-bold text-indigo-900 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded">
                        {med.medicine_id}
                      </span>
                      <span className="text-[10px] font-mono font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
                        DEMO / DEV DATA
                      </span>
                    </div>
                    <p className="text-xs text-gray-600 mt-1">
                      <strong className="text-gray-800">Generic:</strong> {med.generic_name}
                      {med.brand_name && (
                        <span>
                          {" "}• <strong className="text-gray-800">Sample Brands:</strong> {med.brand_name}
                        </span>
                      )}
                    </p>
                  </div>

                  {/* Context and Route Badges */}
                  <div className="flex flex-wrap items-center gap-2">
                    {renderClinicalContextBadge(med.liver_relevance)}
                    <span className="inline-flex items-center gap-1 bg-gray-100 text-gray-700 text-[11px] font-semibold px-2.5 py-1 rounded-full border border-gray-200">
                      <span>💊</span>
                      <span>{med.route} • {med.form}</span>
                    </span>
                  </div>
                </div>

                {/* Second Row: Category, Therapeutic Class, Lab Monitoring Pill */}
                <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="space-y-0.5">
                    <p className="text-gray-500 text-[11px]">
                      Category: <strong className="text-gray-800">{med.category}</strong>
                    </p>
                    <p className="text-gray-500 text-[11px]">
                      Class: <strong className="text-indigo-800">{med.therapeutic_class}</strong>
                    </p>
                  </div>

                  {/* Lab Monitoring Badge with specific parameters */}
                  {med.requires_lab_monitoring ? (
                    <div className="bg-amber-50 border border-amber-300 rounded-xl px-3.5 py-1.5 text-xs flex items-center gap-2">
                      <span className="text-amber-700 font-bold flex items-center gap-1">
                        <span>🧪</span>
                        <span>Lab Monitoring Required:</span>
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {med.monitoring_parameters.map((param, i) => (
                          <span
                            key={i}
                            className="bg-white font-mono font-extrabold text-[10px] text-amber-900 border border-amber-300 px-1.5 py-0.5 rounded"
                          >
                            {param}
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="text-[11px] text-gray-400 font-medium">
                      ✓ No mandatory frequent lab monitoring
                    </div>
                  )}
                </div>

                {/* Primary Indications Summary */}
                <div className="bg-gray-50 rounded-xl p-3.5 border border-gray-100 text-xs space-y-1">
                  <span className="text-[10px] uppercase font-bold text-gray-400 block tracking-wider">
                    Target Indications
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {med.indications.map((ind, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1 bg-white text-gray-800 border border-gray-200 px-2.5 py-1 rounded-lg text-xs font-semibold"
                      >
                        <span className="text-indigo-600">✓</span>
                        <span>{ind}</span>
                      </span>
                    ))}
                  </div>
                </div>

                {/* Accordion / Expandable Clinical Specifications */}
                {isExpanded && (
                  <div className="space-y-4 pt-3 border-t border-gray-100 animate-fade-in text-xs">
                    {/* Prescribing Specifications Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-indigo-50/40 p-3.5 rounded-xl border border-indigo-100">
                      <div>
                        <span className="text-[10px] uppercase font-bold text-indigo-900 block">
                          Available Dosages
                        </span>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {med.available_dosages.map((d, i) => (
                            <span
                              key={i}
                              className="bg-white text-indigo-950 font-mono text-[11px] font-bold border border-indigo-200 px-2 py-0.5 rounded"
                            >
                              {d}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div>
                        <span className="text-[10px] uppercase font-bold text-indigo-900 block">
                          Common Frequencies
                        </span>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {med.common_frequencies.map((f, i) => (
                            <span
                              key={i}
                              className="bg-white text-gray-800 text-[11px] font-semibold border border-indigo-100 px-2 py-0.5 rounded"
                            >
                              {f}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div>
                        <span className="text-[10px] uppercase font-bold text-indigo-900 block">
                          Default Durations
                        </span>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {med.default_duration_options.map((dur, i) => (
                            <span
                              key={i}
                              className="bg-white text-gray-800 text-[11px] font-semibold border border-indigo-100 px-2 py-0.5 rounded"
                            >
                              {dur}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Safety, Warnings, and Contraindications */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {/* Warnings */}
                      <div className="bg-amber-50/60 p-3.5 rounded-xl border border-amber-200 space-y-1">
                        <span className="text-[10px] uppercase font-black text-amber-900 flex items-center gap-1">
                          <span>⚠️</span>
                          <span>Clinical Warnings & Precautions</span>
                        </span>
                        <ul className="list-disc pl-4 space-y-1 text-[11px] text-amber-950">
                          {med.warnings.map((w, i) => (
                            <li key={i}>{w}</li>
                          ))}
                        </ul>
                      </div>

                      {/* Contraindications */}
                      <div className="bg-rose-50/60 p-3.5 rounded-xl border border-rose-200 space-y-1">
                        <span className="text-[10px] uppercase font-black text-rose-900 flex items-center gap-1">
                          <span>🚫</span>
                          <span>Contraindications</span>
                        </span>
                        <ul className="list-disc pl-4 space-y-1 text-[11px] text-rose-950">
                          {med.contraindications.map((c, i) => (
                            <li key={i}>{c}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* Interaction Groups */}
                    {med.interaction_groups && med.interaction_groups.length > 0 && (
                      <div className="bg-gray-100 p-3 rounded-xl border border-gray-200 text-xs">
                        <span className="text-[10px] uppercase font-bold text-gray-500 block">
                          Notable Drug Interaction Groups:
                        </span>
                        <p className="text-gray-700 text-[11px] mt-0.5">
                          {med.interaction_groups.join(" • ")}
                        </p>
                      </div>
                    )}

                    {/* Official Data Notice */}
                    <div className="text-[10px] text-gray-400 font-mono italic text-right">
                      Catalog Reference: {med.data_notice}
                    </div>
                  </div>
                )}

                {/* Details Toggle Button */}
                <div className="pt-2 flex justify-end">
                  <button
                    onClick={() => toggleExpand(med.medicine_id)}
                    className="text-xs font-bold text-indigo-700 hover:text-indigo-900 flex items-center gap-1"
                  >
                    <span>{isExpanded ? "▲ Hide Clinical Specifications" : "▼ View Clinical Specifications & Safety"}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
