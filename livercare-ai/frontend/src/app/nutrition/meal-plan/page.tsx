"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { nutritionAPI, MealPlanResponse } from "@/lib/api";

export default function MealPlanPage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const router = useRouter();

  const [mealPlan, setMealPlan] = useState<MealPlanResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/login");
      return;
    }

    if (isAuthenticated) {
      nutritionAPI
        .getMealPlan()
        .then((res) => {
          setMealPlan(res);
          setLoading(false);
        })
        .catch((err) => {
          setError(
            err.response?.data?.detail ||
              "Could not generate meal plan. Please ensure your patient profile is registered."
          );
          setLoading(false);
        });
    }
  }, [isAuthenticated, authLoading, router]);

  if (authLoading || loading) {
    return (
      <div className="flex min-h-[80vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
      </div>
    );
  }

  if (error || !mealPlan) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center">
        <div className="card space-y-4">
          <div className="text-4xl">⚠️</div>
          <h2 className="text-xl font-bold text-gray-800">
            Meal Plan Not Available
          </h2>
          <p className="text-sm text-gray-600">{error}</p>
          <Link
            href="/patient/register"
            className="btn-primary text-sm inline-flex"
          >
            Complete Setup Wizard →
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            Personalized Liver Health Meal Plan
          </h1>
          <p className="mt-1 text-sm text-gray-600">
            Tailored to your {mealPlan.diet_type} diet and {mealPlan.cuisine_preference} cuisine preferences.
          </p>
        </div>
        <Link href="/nutrition/diary" className="btn-primary text-sm">
          + Open Food Diary & Log Meals
        </Link>
      </div>

      {/* Clinical Rationale Banner */}
      <div className="card bg-primary-50/70 border-primary-200 space-y-2">
        <div className="flex items-center gap-2">
          <span className="text-xl">🩺</span>
          <h3 className="font-bold text-primary-900 text-sm uppercase tracking-wider">
            Clinical AI Nutrition Rationale
          </h3>
        </div>
        <p className="text-sm text-primary-950 leading-relaxed">
          {mealPlan.clinical_rationale}
        </p>
      </div>

      {/* Daily Targets Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
        <div className="card p-4 text-center bg-white">
          <span className="text-xs text-gray-500 font-semibold block">Target Calories</span>
          <span className="text-2xl font-extrabold text-primary-700">
            {mealPlan.daily_target_calories}
          </span>
          <span className="text-[10px] text-gray-400 block">kcal/day</span>
        </div>
        <div className="card p-4 text-center bg-white">
          <span className="text-xs text-gray-500 font-semibold block">Total Carbs</span>
          <span className="text-2xl font-bold text-gray-800">
            {mealPlan.daily_totals.carbs_g}g
          </span>
        </div>
        <div className="card p-4 text-center bg-white">
          <span className="text-xs text-gray-500 font-semibold block">Total Protein</span>
          <span className="text-2xl font-bold text-gray-800">
            {mealPlan.daily_totals.protein_g}g
          </span>
        </div>
        <div className="card p-4 text-center bg-white">
          <span className="text-xs text-gray-500 font-semibold block">Healthy Fats</span>
          <span className="text-2xl font-bold text-gray-800">
            {mealPlan.daily_totals.fat_g}g
          </span>
        </div>
        <div className="card p-4 text-center bg-green-50 border-green-200">
          <span className="text-xs text-green-800 font-semibold block">Dietary Fiber</span>
          <span className="text-2xl font-bold text-green-900">
            {mealPlan.daily_totals.fiber_g}g
          </span>
          <span className="text-[10px] text-green-700">High Hepatic Clearance</span>
        </div>
      </div>

      {/* Meals Grid */}
      <div className="space-y-4">
        <h2 className="text-xl font-bold text-gray-900">
          Today&apos;s Recommended Meal Sequence
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {mealPlan.meals.map((meal) => (
            <div
              key={meal.meal_slot}
              className="card flex flex-col justify-between space-y-4 hover:shadow-md transition-shadow border-l-4 border-l-primary-600"
            >
              <div>
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-primary-700">
                      {meal.meal_slot}
                    </span>
                    <h3 className="text-lg font-bold text-gray-900 mt-0.5">
                      {meal.dish_name}
                    </h3>
                  </div>
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-gray-100 text-gray-700">
                    🕒 {meal.time_window}
                  </span>
                </div>

                <p className="text-xs text-gray-500 mt-1">
                  Serving Size: <strong>{meal.serving}</strong>
                </p>

                {/* Macro breakdown */}
                <div className="grid grid-cols-5 gap-1.5 text-center text-xs mt-3 p-2 bg-gray-50 rounded-lg border">
                  <div>
                    <span className="text-[10px] text-gray-400 block">Energy</span>
                    <span className="font-bold text-gray-800">{meal.calories} kcal</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-gray-400 block">Carbs</span>
                    <span className="font-semibold text-gray-700">{meal.macros.carbs_g}g</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-gray-400 block">Protein</span>
                    <span className="font-semibold text-gray-700">{meal.macros.protein_g}g</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-gray-400 block">Fat</span>
                    <span className="font-semibold text-gray-700">{meal.macros.fat_g}g</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-gray-400 block">Fiber</span>
                    <span className="font-bold text-green-700">{meal.macros.fiber_g}g</span>
                  </div>
                </div>
              </div>

              {/* Explainable AI Tag */}
              <div className="pt-3 border-t border-gray-100 bg-primary-50/40 p-3 rounded-lg">
                <span className="text-[11px] uppercase font-bold text-primary-800 block mb-1">
                  💡 Why this meal was suggested:
                </span>
                <p className="text-xs text-primary-950 leading-relaxed">
                  {meal.why_suggested}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Ground Rules Disclaimer */}
      <div className="rounded-lg bg-amber-50 p-4 border border-amber-200 text-xs text-amber-900">
        <strong>Educational Guidance: </strong> LiverCare AI meal suggestions are designed for lifestyle education and liver health support. They do not claim to treat, cure, or diagnose liver diseases. Always consult your dietitian or clinician.
      </div>
    </div>
  );
}
