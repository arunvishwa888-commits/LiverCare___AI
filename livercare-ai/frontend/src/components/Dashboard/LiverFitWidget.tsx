"use client";

import React, { useState } from "react";
import { Dumbbell, Home, Footprints, Shield, CheckCircle2, Flame, Clock, Award } from "lucide-react";

type FitTab = "gym" | "home" | "walking" | "mobility";

interface ExerciseItem {
  id: string;
  name: string;
  duration: string;
  intensity: "Low" | "Moderate" | "Vigorous";
  calories: number;
  clinicalPurpose: string;
  completed: boolean;
}

const EXERCISE_ROUTINES: Record<FitTab, ExerciseItem[]> = {
  walking: [
    {
      id: "w1",
      name: "Brisk Aerobic Cadence Walk",
      duration: "30 mins",
      intensity: "Moderate",
      calories: 145,
      clinicalPurpose: "Directly stimulates hepatic mitochondrial beta-oxidation and insulin sensitivity.",
      completed: true,
    },
    {
      id: "w2",
      name: "Postprandial Glucose Blunting Walk",
      duration: "15 mins",
      intensity: "Low",
      calories: 60,
      clinicalPurpose: "Blunts post-meal insulin surges, preventing liver de novo lipogenesis.",
      completed: false,
    },
  ],
  home: [
    {
      id: "h1",
      name: "Bodyweight Squats & Wall Angels",
      duration: "15 mins",
      intensity: "Moderate",
      calories: 85,
      clinicalPurpose: "Large muscle recruitment increases non-hepatic glucose disposal.",
      completed: false,
    },
    {
      id: "h2",
      name: "Low-Impact Core Stabilization",
      duration: "12 mins",
      intensity: "Low",
      calories: 55,
      clinicalPurpose: "Strengthens abdominal wall without increasing intra-portal vascular pressure.",
      completed: false,
    },
  ],
  gym: [
    {
      id: "g1",
      name: "Seated Cable Row & Lat Pulls",
      duration: "25 mins",
      intensity: "Moderate",
      calories: 130,
      clinicalPurpose: "Resistance exercise safely promotes myokine release without liver strain.",
      completed: false,
    },
    {
      id: "g2",
      name: "Recumbent Stationary Bike Intervals",
      duration: "20 mins",
      intensity: "Moderate",
      calories: 110,
      clinicalPurpose: "Sustained cardio improves peripheral tissue microcirculation.",
      completed: false,
    },
  ],
  mobility: [
    {
      id: "m1",
      name: "Diaphragmatic Breathing & Thoracic Flow",
      duration: "10 mins",
      intensity: "Low",
      calories: 35,
      clinicalPurpose: "Promotes diaphragmatic massage of sub-phrenic liver venous return.",
      completed: true,
    },
    {
      id: "m2",
      name: "Gentle Hamstring & Hip Flexor Openers",
      duration: "12 mins",
      intensity: "Low",
      calories: 40,
      clinicalPurpose: "Reduces systemic musculoskeletal tension, optimizing autonomic vagal tone.",
      completed: false,
    },
  ],
};

export default function LiverFitWidget() {
  const [activeTab, setActiveTab] = useState<FitTab>("walking");
  const [routines, setRoutines] = useState(EXERCISE_ROUTINES);
  const [xpMessage, setXpMessage] = useState<string | null>(null);

  const toggleComplete = (tab: FitTab, id: string) => {
    setRoutines((prev) => {
      const updated = { ...prev };
      updated[tab] = updated[tab].map((item) => {
        if (item.id === id) {
          const nextState = !item.completed;
          if (nextState) {
            setXpMessage(`+25 XP! Completed ${item.name}`);
            setTimeout(() => setXpMessage(null), 3000);
          }
          return { ...item, completed: nextState };
        }
        return item;
      });
      return updated;
    });
  };

  const currentList = routines[activeTab];
  const completedCount = currentList.filter((e) => e.completed).length;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-50 text-orange-600 border border-orange-100">
            <Dumbbell className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">LiverFit™ Exercise Planner</h3>
            <p className="text-xs text-slate-500">
              Personalized for hepatic lipid clearance and insulin sensitivity
            </p>
          </div>
        </div>

        {/* Tab Pills */}
        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-semibold">
          {(
            [
              { key: "walking", label: "Walking", icon: Footprints },
              { key: "home", label: "Home", icon: Home },
              { key: "gym", label: "Gym", icon: Dumbbell },
              { key: "mobility", label: "Mobility", icon: Shield },
            ] as { key: FitTab; label: string; icon: any }[]
          ).map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`flex items-center gap-1 rounded-md px-2.5 py-1 transition-all ${
                  activeTab === tab.key
                    ? "bg-white text-orange-700 shadow-xs font-bold"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* XP Toast feedback */}
      {xpMessage && (
        <div className="mt-3 flex items-center gap-2 rounded-xl bg-amber-50 border border-amber-200 p-2.5 text-xs font-bold text-amber-900 animate-fade-in">
          <Award className="h-4 w-4 text-amber-600" />
          <span>{xpMessage}</span>
        </div>
      )}

      {/* Routine list */}
      <div className="mt-4 space-y-2.5">
        {currentList.map((item) => (
          <div
            key={item.id}
            onClick={() => toggleComplete(activeTab, item.id)}
            className={`group cursor-pointer rounded-xl border p-3.5 transition-all duration-200 ${
              item.completed
                ? "border-emerald-200 bg-emerald-50/40 opacity-90"
                : "border-slate-200 bg-white hover:border-slate-300 hover:shadow-xs"
            }`}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-3">
                <button
                  type="button"
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-all ${
                    item.completed
                      ? "border-emerald-500 bg-emerald-500 text-white"
                      : "border-slate-300 bg-white group-hover:border-slate-400"
                  }`}
                >
                  {item.completed && <CheckCircle2 className="h-3.5 w-3.5" />}
                </button>
                <div>
                  <h4
                    className={`text-sm font-bold ${
                      item.completed ? "text-slate-700 line-through" : "text-slate-900"
                    }`}
                  >
                    {item.name}
                  </h4>
                  <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                    {item.clinicalPurpose}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 text-xs">
                <span className="flex items-center gap-1 font-semibold text-slate-600">
                  <Clock className="h-3 w-3 text-slate-400" />
                  {item.duration}
                </span>
                <span className="flex items-center gap-1 font-semibold text-orange-700 bg-orange-50 px-2 py-0.5 rounded-full border border-orange-200 text-[11px]">
                  <Flame className="h-3 w-3" />
                  ~{item.calories} kcal
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Summary Footer */}
      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
        <span>
          Completed: <strong>{completedCount}</strong> of {currentList.length} routines
        </span>
        <span className="text-[11px] text-teal-700 font-medium">
          AASLD Exercise Protocol: 150–200 min/week
        </span>
      </div>
    </div>
  );
}
