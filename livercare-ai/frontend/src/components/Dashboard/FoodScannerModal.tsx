"use client";

import React, { useState } from "react";
import {
  Camera,
  Upload,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  X,
  Sparkles,
  Utensils,
  ChevronRight,
  Info,
} from "lucide-react";

interface MealSample {
  id: string;
  name: string;
  category: "Suitable" | "Moderate" | "Limit";
  calories: number;
  protein: number;
  fat: number;
  fiber: number;
  sugar: number;
  sodium: number;
  suitabilityText: string;
  clinicalReason: string;
  emoji: string;
}

const PRESET_MEALS: MealSample[] = [
  {
    id: "salmon",
    name: "Wild Grilled Salmon & Steamed Broccoli",
    category: "Suitable",
    calories: 420,
    protein: 38,
    fat: 16,
    fiber: 6.5,
    sugar: 2,
    sodium: 280,
    suitabilityText: "Hepatoprotective Superfood",
    clinicalReason:
      "Rich in Omega-3 fatty acids (EPA/DHA) and cruciferous indole compounds that upregulate glutathione peroxidase and attenuate hepatic steatosis.",
    emoji: "🥗",
  },
  {
    id: "samosa",
    name: "Deep Fried Samosas with Sugary Soda",
    category: "Limit",
    calories: 680,
    protein: 8,
    fat: 34,
    fiber: 1.5,
    sugar: 38,
    sodium: 780,
    suitabilityText: "Elevates Hepatic Stress",
    clinicalReason:
      "High concentrations of trans-fatty acids and high-fructose corn syrup directly trigger hepatic de novo lipogenesis (DNL), exacerbating steatohepatitis.",
    emoji: "🥟",
  },
  {
    id: "quinoa",
    name: "Mediterranean Quinoa, Avocado & Walnut Bowl",
    category: "Suitable",
    calories: 480,
    protein: 14,
    fat: 22,
    fiber: 9.0,
    sugar: 3,
    sodium: 210,
    suitabilityText: "Optimal Antioxidant Density",
    clinicalReason:
      "High fiber retards postprandial glycemic spikes, while monounsaturated fats from avocado and walnut polyphenols protect hepatocyte cell membranes.",
    emoji: "🥑",
  },
  {
    id: "burger",
    name: "Double Bacon Cheeseburger with Fries",
    category: "Limit",
    calories: 920,
    protein: 32,
    fat: 52,
    fiber: 2.0,
    sugar: 12,
    sodium: 1420,
    suitabilityText: "Severe Saturated Lipid Burden",
    clinicalReason:
      "High saturated palmitic acid promotes endoplasmic reticulum (ER) stress in liver cells and elevates inflammatory cytokine release (TNF-alpha).",
    emoji: "🍔",
  },
];

interface FoodScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function FoodScannerModal({ isOpen, onClose }: FoodScannerModalProps) {
  const [selectedMeal, setSelectedMeal] = useState<MealSample>(PRESET_MEALS[0]);
  const [isScanning, setIsScanning] = useState(false);
  const [scannedDone, setScannedDone] = useState(true);

  if (!isOpen) return null;

  const handleSelectMeal = (meal: MealSample) => {
    setIsScanning(true);
    setScannedDone(false);
    setSelectedMeal(meal);
    setTimeout(() => {
      setIsScanning(false);
      setScannedDone(true);
    }, 700);
  };

  const getCategoryBadge = (cat: "Suitable" | "Moderate" | "Limit") => {
    switch (cat) {
      case "Suitable":
        return {
          bg: "bg-emerald-50 text-emerald-800 border-emerald-300",
          icon: <CheckCircle2 className="h-4 w-4 text-emerald-600" />,
          label: "Suitable (Hepatoprotective)",
        };
      case "Moderate":
        return {
          bg: "bg-amber-50 text-amber-800 border-amber-300",
          icon: <AlertTriangle className="h-4 w-4 text-amber-600" />,
          label: "Moderate (Portion Control)",
        };
      case "Limit":
        return {
          bg: "bg-rose-50 text-rose-800 border-rose-300",
          icon: <XCircle className="h-4 w-4 text-rose-600" />,
          label: "Limit / Avoid (High Hepatic Load)",
        };
    }
  };

  const badge = getCategoryBadge(selectedMeal.category);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 text-white shadow-xs">
              <Camera className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">AI Food & Nutrition Scanner</h3>
              <p className="text-xs text-slate-500">Computer Vision Macronutrient & Hepatoprotective Analysis</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {/* Sample Meals Quick Selector */}
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Select Meal to Scan or Simulate Photo Upload:
            </span>
            <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-2">
              {PRESET_MEALS.map((meal) => (
                <button
                  key={meal.id}
                  onClick={() => handleSelectMeal(meal)}
                  className={`flex flex-col items-center rounded-xl border p-2.5 text-center transition-all ${
                    selectedMeal.id === meal.id
                      ? "border-teal-500 bg-teal-50/80 shadow-xs ring-2 ring-teal-500/20"
                      : "border-slate-200 bg-slate-50/50 hover:bg-slate-100/70"
                  }`}
                >
                  <span className="text-2xl">{meal.emoji}</span>
                  <span className="mt-1 text-xs font-bold text-slate-900 line-clamp-1">
                    {meal.name.split(" ")[0]}
                  </span>
                  <span
                    className={`mt-0.5 text-[10px] font-semibold ${
                      meal.category === "Suitable"
                        ? "text-emerald-700"
                        : "text-rose-700"
                    }`}
                  >
                    {meal.category}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Computer Vision Scanning Simulation State */}
          {isScanning ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-teal-200 bg-teal-50/40 p-8 text-center animate-pulse">
              <Sparkles className="h-8 w-8 text-teal-600 animate-spin" />
              <p className="mt-2 text-sm font-bold text-teal-900">
                Segmenting Food Geometry & Macro Estimation...
              </p>
              <p className="text-xs text-teal-700">Cross-referencing AASLD Dietary Guidelines</p>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
              {/* Food Title & LiverCare Classification */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <h4 className="text-lg font-black text-slate-900 flex items-center gap-2">
                    <span>{selectedMeal.emoji}</span>
                    <span>{selectedMeal.name}</span>
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5">{selectedMeal.suitabilityText}</p>
                </div>

                <div className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${badge.bg}`}>
                  {badge.icon}
                  <span>{badge.label}</span>
                </div>
              </div>

              {/* Macronutrient Grid */}
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center">
                <div className="rounded-lg bg-slate-50 p-2 border border-slate-100">
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">Calories</span>
                  <div className="text-base font-black text-slate-900">{selectedMeal.calories}</div>
                  <span className="text-[10px] text-slate-500">kcal</span>
                </div>

                <div className="rounded-lg bg-slate-50 p-2 border border-slate-100">
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">Protein</span>
                  <div className="text-base font-black text-slate-900">{selectedMeal.protein}g</div>
                  <span className="text-[10px] text-slate-500">macro</span>
                </div>

                <div className="rounded-lg bg-slate-50 p-2 border border-slate-100">
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">Fat</span>
                  <div className="text-base font-black text-slate-900">{selectedMeal.fat}g</div>
                  <span className="text-[10px] text-slate-500">lipids</span>
                </div>

                <div className="rounded-lg bg-slate-50 p-2 border border-slate-100">
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">Fiber</span>
                  <div className="text-base font-black text-emerald-700">{selectedMeal.fiber}g</div>
                  <span className="text-[10px] text-slate-500">gut-liver</span>
                </div>

                <div className="rounded-lg bg-slate-50 p-2 border border-slate-100">
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">Added Sugar</span>
                  <div
                    className={`text-base font-black ${
                      selectedMeal.sugar > 10 ? "text-rose-600" : "text-slate-900"
                    }`}
                  >
                    {selectedMeal.sugar}g
                  </div>
                  <span className="text-[10px] text-slate-500">fructose</span>
                </div>

                <div className="rounded-lg bg-slate-50 p-2 border border-slate-100">
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">Sodium</span>
                  <div className="text-base font-black text-slate-900">{selectedMeal.sodium}mg</div>
                  <span className="text-[10px] text-slate-500">electrolyte</span>
                </div>
              </div>

              {/* Hepatoprotective Rationale */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs text-slate-700">
                <div className="flex items-start gap-2">
                  <Info className="h-4 w-4 text-teal-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-900">Clinical Mechanism: </span>
                    <span>{selectedMeal.clinicalReason}</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-6 py-3.5">
          <span className="text-xs text-slate-500">
            Powered by LiverCare AI DeepVision & AASLD Nutrition Protocol
          </span>
          <button
            onClick={onClose}
            className="rounded-lg bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700 transition-colors shadow-xs"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
