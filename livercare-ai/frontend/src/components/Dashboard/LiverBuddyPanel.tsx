"use client";

import React, { useState } from "react";
import {
  Droplets,
  Footprints,
  Moon,
  Flame,
  Plus,
  HeartHandshake,
  Sparkles,
  CheckCircle2,
} from "lucide-react";

interface LiverBuddyProps {
  initialWater?: number;
  waterGoal?: number;
  initialSteps?: number;
  stepsGoal?: number;
  sleepHours?: number;
  streakDays?: number;
}

export default function LiverBuddyPanel({
  initialWater = 1.8,
  waterGoal = 2.5,
  initialSteps = 6420,
  stepsGoal = 8000,
  sleepHours = 7.2,
  streakDays = 5,
}: LiverBuddyProps) {
  const [water, setWater] = useState(initialWater);
  const [steps, setSteps] = useState(initialSteps);
  const [streak, setStreak] = useState(streakDays);
  const [justLoggedWater, setJustLoggedWater] = useState(false);

  const addGlassOfWater = () => {
    setWater((prev) => {
      const next = Number((prev + 0.25).toFixed(2));
      return next > 4.0 ? 4.0 : next;
    });
    setJustLoggedWater(true);
    setTimeout(() => setJustLoggedWater(false), 2000);
  };

  const waterPct = Math.min(Math.round((water / waterGoal) * 100), 100);
  const stepsPct = Math.min(Math.round((steps / stepsGoal) * 100), 100);

  return (
    <div className="rounded-2xl border border-teal-100 bg-gradient-to-br from-teal-50/70 via-white to-slate-50 p-5 shadow-xs">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-teal-100/80 pb-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 text-white shadow-xs">
            <HeartHandshake className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-slate-900 text-base">LiverBuddy</h3>
              <span className="flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 border border-amber-200">
                <Flame className="h-3 w-3 text-amber-600" />
                {streak} Day Streak
              </span>
            </div>
            <p className="text-xs text-slate-500">Your daily liver-care clinical companion</p>
          </div>
        </div>
      </div>

      {/* Warm Clinical Guidance Message */}
      <div className="mt-3.5 rounded-xl border border-teal-200/70 bg-white/90 p-3.5 shadow-xs text-xs text-slate-700 leading-relaxed">
        <div className="flex items-start gap-2">
          <Sparkles className="h-4 w-4 text-teal-600 shrink-0 mt-0.5" />
          <p>
            <strong>Good afternoon!</strong> You’re making steady progress toward lowering liver parenchymal
            stress. Reaching your hydration target of {waterGoal}L supports biliary circulation, while tonight’s
            sleep window facilitates critical hepatocyte lipid autophagy.
          </p>
        </div>
      </div>

      {/* Daily Vital Metrics Grid */}
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* Hydration */}
        <div className="rounded-xl border border-sky-100 bg-sky-50/50 p-3 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-sky-900 uppercase tracking-wide flex items-center gap-1">
              <Droplets className="h-3.5 w-3.5 text-sky-600" />
              Hydration
            </span>
            <button
              onClick={addGlassOfWater}
              className="flex items-center gap-0.5 rounded-md bg-white border border-sky-200 px-1.5 py-0.5 text-[10px] font-bold text-sky-700 hover:bg-sky-100 transition-colors shadow-2xs"
              title="Add 250ml glass of water"
            >
              <Plus className="h-3 w-3" />
              250ml
            </button>
          </div>

          <div className="mt-2">
            <div className="flex items-baseline gap-1">
              <span className="text-xl font-black text-sky-950">{water}</span>
              <span className="text-xs text-sky-700 font-medium">/ {waterGoal} L</span>
            </div>
            <div className="mt-1.5 h-1.5 w-full rounded-full bg-sky-200 overflow-hidden">
              <div
                className="h-full bg-sky-500 rounded-full transition-all duration-500"
                style={{ width: `${waterPct}%` }}
              />
            </div>
          </div>
          {justLoggedWater && (
            <span className="text-[10px] text-sky-700 font-bold mt-1 animate-fade-in flex items-center gap-1">
              <CheckCircle2 className="h-3 w-3 text-sky-600" /> +250ml logged!
            </span>
          )}
        </div>

        {/* Steps / Physical Activity */}
        <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-3 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-emerald-900 uppercase tracking-wide flex items-center gap-1">
              <Footprints className="h-3.5 w-3.5 text-emerald-600" />
              Activity
            </span>
            <span className="text-[10px] font-semibold text-emerald-700">{stepsPct}%</span>
          </div>

          <div className="mt-2">
            <div className="flex items-baseline gap-1">
              <span className="text-xl font-black text-emerald-950">
                {steps.toLocaleString()}
              </span>
              <span className="text-xs text-emerald-700 font-medium">
                / {stepsGoal.toLocaleString()}
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-full rounded-full bg-emerald-200 overflow-hidden">
              <div
                className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                style={{ width: `${stepsPct}%` }}
              />
            </div>
          </div>
          <span className="text-[10px] text-emerald-700 mt-1 font-medium">
            Aerobic fat clearance
          </span>
        </div>

        {/* Restorative Sleep */}
        <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-3 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-indigo-900 uppercase tracking-wide flex items-center gap-1">
              <Moon className="h-3.5 w-3.5 text-indigo-600" />
              Sleep
            </span>
            <span className="rounded bg-indigo-100 px-1 py-0.2 text-[9px] font-bold text-indigo-700">
              Optimal
            </span>
          </div>

          <div className="mt-2">
            <div className="flex items-baseline gap-1">
              <span className="text-xl font-black text-indigo-950">{sleepHours}</span>
              <span className="text-xs text-indigo-700 font-medium">hrs</span>
            </div>
            <div className="mt-1.5 h-1.5 w-full rounded-full bg-indigo-200 overflow-hidden">
              <div className="h-full bg-indigo-500 rounded-full" style={{ width: "95%" }} />
            </div>
          </div>
          <span className="text-[10px] text-indigo-700 mt-1 font-medium">
            Hepatocyte repair window
          </span>
        </div>
      </div>
    </div>
  );
}
