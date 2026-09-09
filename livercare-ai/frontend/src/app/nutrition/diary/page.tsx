"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { useTranslation } from "@/contexts/LanguageContext";
import {
  nutritionAPI,
  FoodLogEntry,
  FoodPhotoRecognition,
} from "@/lib/api";

export default function NutritionDiaryPage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { t } = useTranslation();
  const router = useRouter();

  const [logs, setLogs] = useState<FoodLogEntry[]>([]);
  const [loading, setLoading] = useState(true);

  // Form State
  const [mealType, setMealType] = useState("breakfast");
  const [inputMode, setInputMode] = useState<"text" | "photo">("text");

  // Text lookup state
  const [searchQuery, setSearchQuery] = useState("");
  const [portion, setPortion] = useState(1.0);
  const [lookupResult, setLookupResult] = useState<any>(null);
  const [isSearching, setIsSearching] = useState(false);

  // Photo state
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoResult, setPhotoResult] = useState<FoodPhotoRecognition | null>(null);
  const [isRecognizing, setIsRecognizing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/login");
      return;
    }

    if (isAuthenticated) {
      fetchLogs();
    }
  }, [isAuthenticated, authLoading, router]);

  const fetchLogs = async () => {
    try {
      const data = await nutritionAPI.getTodayLogs();
      setLogs(data);
    } catch {
      // Handled
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    setIsSearching(true);
    setError(null);
    try {
      const res = await nutritionAPI.lookup(searchQuery, portion);
      setLookupResult(res);
    } catch (err: any) {
      const msg = err.response?.data?.detail || "Could not find nutrition info. Enter details manually.";
      setError(msg);
    } finally {
      setIsSearching(false);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setPhotoFile(file);
      setPhotoPreview(URL.createObjectURL(file));
      setIsRecognizing(true);
      setError(null);

      try {
        const res = await nutritionAPI.recognizePhoto(file);
        setPhotoResult(res);
      } catch (err: any) {
        const msg = err.response?.data?.detail || "Food photo recognition failed. Try entering meal name.";
        setError(msg);
      } finally {
        setIsRecognizing(false);
      }
    }
  };

  const handleSaveTextEntry = async () => {
    if (!lookupResult) return;
    setSubmitting(true);
    setError(null);
    try {
      await nutritionAPI.logFood({
        meal_type: mealType,
        input_method: "text",
        food_items: [
          {
            name: lookupResult.name,
            portion: `${portion}x (${lookupResult.serving})`,
            calories: lookupResult.calories,
            macros: lookupResult.macros,
            liver_benefits: lookupResult.liver_benefits,
          },
        ],
        estimated_calories: lookupResult.calories,
        estimated_macros: lookupResult.macros,
        confidence: lookupResult.confidence || 0.9,
      });

      setSuccess(`Logged ${lookupResult.name} successfully!`);
      setLookupResult(null);
      setSearchQuery("");
      fetchLogs();
    } catch {
      setError("Failed to save food entry.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSavePhotoEntry = async () => {
    if (!photoResult) return;
    setSubmitting(true);
    setError(null);
    try {
      await nutritionAPI.logFood({
        meal_type: mealType,
        input_method: "photo",
        food_items: [
          {
            name: photoResult.detected_dish,
            portion: photoResult.portion_estimate,
            calories: photoResult.calorie_range.estimated_mid,
            macros: photoResult.macros,
            liver_benefits: photoResult.liver_benefits,
          },
        ],
        estimated_calories: photoResult.calorie_range.estimated_mid,
        estimated_macros: photoResult.macros,
        confidence: photoResult.confidence,
        notes: `Photo recognition (${Math.round(photoResult.confidence * 100)}% conf)`,
      });

      setSuccess(`Logged ${photoResult.detected_dish} via photo!`);
      setPhotoResult(null);
      setPhotoPreview(null);
      setPhotoFile(null);
      fetchLogs();
    } catch {
      setError("Failed to save photo entry.");
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="flex min-h-[80vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
      </div>
    );
  }

  // Calculate today's totals
  const totalCalories = logs.reduce((acc, l) => acc + (l.estimated_calories || 0), 0);
  const totalCarbs = logs.reduce(
    (acc, l) => acc + (l.estimated_macros?.carbs_g || 0),
    0
  );
  const totalProtein = logs.reduce(
    (acc, l) => acc + (l.estimated_macros?.protein_g || 0),
    0
  );
  const totalFat = logs.reduce(
    (acc, l) => acc + (l.estimated_macros?.fat_g || 0),
    0
  );
  const totalFiber = logs.reduce(
    (acc, l) => acc + (l.estimated_macros?.fiber_g || 0),
    0
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">{t("nutrition.diaryTitle")}</h1>
          <p className="mt-1 text-sm text-gray-600">
            {t("nutrition.diarySubtitle")}
          </p>
        </div>
        <Link href="/nutrition/meal-plan" className="btn-secondary text-sm">
          🥗 {t("nutrition.mealPlanTitle")} →
        </Link>
      </div>

      {success && (
        <div className="rounded-lg bg-green-50 p-4 text-sm text-green-700">
          {success}
        </div>
      )}

      {error && (
        <div className="rounded-lg bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* SECTION 1: Today's Nutritional Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
        <div className="card p-4 bg-primary-50 border-primary-200 text-center">
          <span className="text-xs text-primary-700 font-semibold block">{t("nutrition.calories")}</span>
          <span className="text-2xl font-extrabold text-primary-900">{Math.round(totalCalories)}</span>
          <span className="text-[11px] text-primary-600 block">kcal</span>
        </div>
        <div className="card p-4 text-center">
          <span className="text-xs text-gray-500 font-semibold block">{t("nutrition.carbs")}</span>
          <span className="text-2xl font-bold text-gray-800">{Math.round(totalCarbs)}g</span>
        </div>
        <div className="card p-4 text-center">
          <span className="text-xs text-gray-500 font-semibold block">{t("nutrition.protein")}</span>
          <span className="text-2xl font-bold text-gray-800">{Math.round(totalProtein)}g</span>
        </div>
        <div className="card p-4 text-center">
          <span className="text-xs text-gray-500 font-semibold block">{t("nutrition.fat")}</span>
          <span className="text-2xl font-bold text-gray-800">{Math.round(totalFat)}g</span>
        </div>
        <div className="card p-4 text-center bg-green-50/50 border-green-200">
          <span className="text-xs text-green-700 font-semibold block">{t("nutrition.fiber")}</span>
          <span className="text-2xl font-bold text-green-800">{Math.round(totalFiber)}g</span>
          <span className="text-[10px] text-green-600">&gt;25g</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* SECTION 2: Logging Interface (Left 2 cols) */}
        <div className="lg:col-span-2 card space-y-6">
          <div className="flex justify-between items-center border-b pb-3">
            <h2 className="text-lg font-bold text-gray-900">{t("nutrition.addLog")}</h2>
            <div className="flex gap-2">
              <button
                onClick={() => setInputMode("text")}
                className={`text-xs px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                  inputMode === "text"
                    ? "bg-primary-600 text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                🔍 {t("nutrition.lookupTab")}
              </button>
              <button
                onClick={() => setInputMode("photo")}
                className={`text-xs px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                  inputMode === "photo"
                    ? "bg-primary-600 text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                📷 {t("nutrition.photoTab")}
              </button>
            </div>
          </div>

          {/* Meal Slot Selector */}
          <div className="flex gap-3">
            {(["breakfast", "lunch", "dinner", "snack"] as const).map((slot) => (
              <button
                key={slot}
                type="button"
                onClick={() => setMealType(slot)}
                className={`capitalize text-xs font-semibold px-3 py-1.5 rounded-lg border ${
                  mealType === slot
                    ? "bg-primary-50 border-primary-500 text-primary-800"
                    : "border-gray-200 text-gray-600 hover:bg-gray-50"
                }`}
              >
                {t(`nutrition.mealSlots.${slot}`)}
              </button>
            ))}
          </div>

          {/* MODE 1: Text Search */}
          {inputMode === "text" && (
            <div className="space-y-4">
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="e.g. Oatmeal with berries, Grilled chicken salad, Idli sambar..."
                  className="input-field text-sm"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                />
                <button
                  type="button"
                  onClick={handleSearch}
                  disabled={isSearching || !searchQuery.trim()}
                  className="btn-primary text-sm whitespace-nowrap"
                >
                  {isSearching ? "Searching..." : "Lookup Nutrition"}
                </button>
              </div>

              {lookupResult && (
                <div className="p-4 bg-gray-50 rounded-xl border space-y-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-bold text-gray-900">{lookupResult.name}</h3>
                      <p className="text-xs text-gray-500">{lookupResult.serving}</p>
                    </div>
                    <span className="text-lg font-bold text-primary-700">
                      {lookupResult.calories} kcal
                    </span>
                  </div>

                  <div className="grid grid-cols-4 gap-2 text-center text-xs">
                    <div className="p-2 bg-white rounded border">
                      <span className="text-gray-400 block">Carbs</span>
                      <span className="font-bold">{lookupResult.macros.carbs_g}g</span>
                    </div>
                    <div className="p-2 bg-white rounded border">
                      <span className="text-gray-400 block">Protein</span>
                      <span className="font-bold">{lookupResult.macros.protein_g}g</span>
                    </div>
                    <div className="p-2 bg-white rounded border">
                      <span className="text-gray-400 block">Fat</span>
                      <span className="font-bold">{lookupResult.macros.fat_g}g</span>
                    </div>
                    <div className="p-2 bg-white rounded border">
                      <span className="text-gray-400 block">Fiber</span>
                      <span className="font-bold text-green-700">{lookupResult.macros.fiber_g}g</span>
                    </div>
                  </div>

                  {lookupResult.liver_benefits && (
                    <p className="text-xs text-primary-800 bg-primary-50/70 p-2.5 rounded">
                      🌿 <strong>Liver Benefit:</strong> {lookupResult.liver_benefits}
                    </p>
                  )}

                  <div className="flex items-center justify-between pt-2">
                    <div className="flex items-center gap-2 text-xs">
                      <span>Portion:</span>
                      <select
                        className="input-field py-1 text-xs w-20"
                        value={portion}
                        onChange={(e) => {
                          const p = parseFloat(e.target.value);
                          setPortion(p);
                          nutritionAPI.lookup(searchQuery, p).then(setLookupResult);
                        }}
                      >
                        <option value="0.5">0.5x</option>
                        <option value="1.0">1.0x</option>
                        <option value="1.5">1.5x</option>
                        <option value="2.0">2.0x</option>
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={handleSaveTextEntry}
                      disabled={submitting}
                      className="btn-primary text-xs"
                    >
                      {submitting ? "Logging..." : "✓ Add to Daily Log"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* MODE 2: Photo Recognition */}
          {inputMode === "photo" && (
            <div className="space-y-4">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handlePhotoUpload}
              />

              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-gray-300 hover:border-primary-500 rounded-xl p-6 text-center cursor-pointer bg-gray-50 hover:bg-primary-50/20 transition-colors"
              >
                <div className="text-3xl mb-1">📸</div>
                <p className="text-sm font-semibold text-gray-700">
                  Upload or snap a photo of your plate
                </p>
                <p className="text-xs text-gray-500">
                  AI will recognize food items and compute approximate macronutrient ranges
                </p>
              </div>

              {isRecognizing && (
                <div className="flex items-center justify-center gap-2 p-4 text-sm text-primary-700">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-primary-600 border-t-transparent" />
                  Analyzing food photo & estimating nutritional ranges...
                </div>
              )}

              {photoResult && (
                <div className="p-4 bg-gray-50 rounded-xl border space-y-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-xs text-gray-500 block">AI Detected Dish</span>
                      <h3 className="font-bold text-gray-900 text-base">
                        {photoResult.detected_dish}
                      </h3>
                      <span className="inline-block mt-1 text-[11px] font-semibold px-2 py-0.5 rounded bg-primary-100 text-primary-800">
                        {Math.round(photoResult.confidence * 100)}% Confidence ({photoResult.confidence_level})
                      </span>
                    </div>

                    <div className="text-right">
                      <span className="text-xs text-gray-500 block">Estimated Calorie Range</span>
                      <span className="text-lg font-extrabold text-primary-700">
                        {photoResult.calorie_range.min} – {photoResult.calorie_range.max} kcal
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-2 text-center text-xs">
                    <div className="p-2 bg-white rounded border">
                      <span className="text-gray-400 block">Carbs</span>
                      <span className="font-bold">~{photoResult.macros.carbs_g}g</span>
                    </div>
                    <div className="p-2 bg-white rounded border">
                      <span className="text-gray-400 block">Protein</span>
                      <span className="font-bold">~{photoResult.macros.protein_g}g</span>
                    </div>
                    <div className="p-2 bg-white rounded border">
                      <span className="text-gray-400 block">Fat</span>
                      <span className="font-bold">~{photoResult.macros.fat_g}g</span>
                    </div>
                    <div className="p-2 bg-white rounded border">
                      <span className="text-gray-400 block">Fiber</span>
                      <span className="font-bold text-green-700">~{photoResult.macros.fiber_g}g</span>
                    </div>
                  </div>

                  <p className="text-xs text-gray-500 italic bg-amber-50 p-2.5 rounded border border-amber-200">
                    ℹ️ {photoResult.disclaimer}
                  </p>

                  <div className="flex justify-end pt-2">
                    <button
                      type="button"
                      onClick={handleSavePhotoEntry}
                      disabled={submitting}
                      className="btn-primary text-xs"
                    >
                      {submitting ? "Logging..." : "✓ Confirm & Add Photo Meal"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* SECTION 3: Today's Logged Meals Feed (Right 1 col) */}
        <div className="card space-y-4">
          <h2 className="text-lg font-bold text-gray-900 border-b pb-2">
            {t("nutrition.todayMeals")} ({logs.length})
          </h2>

          {logs.length === 0 ? (
            <p className="text-sm text-gray-500 italic py-6 text-center">
              {t("nutrition.noMeals")}
            </p>
          ) : (
            <div className="space-y-3 overflow-y-auto max-h-[500px]">
              {logs.map((log, idx) => (
                <div
                  key={log.id || idx}
                  className="p-3 bg-gray-50 rounded-lg border text-xs space-y-1.5"
                >
                  <div className="flex justify-between items-center">
                    <span className="font-bold uppercase text-primary-700 tracking-wider text-[10px]">
                      {log.meal_type} • {log.input_method}
                    </span>
                    <span className="font-extrabold text-gray-900">
                      {Math.round(log.estimated_calories)} kcal
                    </span>
                  </div>

                  {log.food_items?.map((item, fIdx) => (
                    <p key={fIdx} className="font-medium text-gray-800">
                      {item.name} <span className="text-gray-400 font-normal">({item.portion})</span>
                    </p>
                  ))}

                  {log.estimated_macros && (
                    <div className="flex gap-2 text-[10px] text-gray-500 pt-1 border-t border-gray-200">
                      <span>C: {log.estimated_macros.carbs_g || 0}g</span>
                      <span>P: {log.estimated_macros.protein_g || 0}g</span>
                      <span>F: {log.estimated_macros.fat_g || 0}g</span>
                      <span className="text-green-700 font-semibold">
                        Fiber: {log.estimated_macros.fiber_g || 0}g
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
