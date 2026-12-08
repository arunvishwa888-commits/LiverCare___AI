"use client";

import React, { useState } from "react";
import { Award, CheckCircle2, Flame, Sparkles, Target, Trophy, Droplets, Footprints, Utensils, Moon, Activity } from "lucide-react";

interface Mission {
  id: string;
  title: string;
  xp: number;
  completed: boolean;
  icon: any;
  category: string;
}

const INITIAL_MISSIONS: Mission[] = [
  {
    id: "m1",
    title: "Hit 2.5L Daily Hydration Target",
    xp: 25,
    completed: true,
    icon: Droplets,
    category: "Biliary Flow",
  },
  {
    id: "m2",
    title: "Complete 30-Min Aerobic Walk",
    xp: 35,
    completed: true,
    icon: Footprints,
    category: "Fat Clearance",
  },
  {
    id: "m3",
    title: "Log 1 Hepatoprotective Antioxidant Meal",
    xp: 20,
    completed: false,
    icon: Utensils,
    category: "Nutrition",
  },
  {
    id: "m4",
    title: "Log 7.5+ Hours Restorative Sleep",
    xp: 30,
    completed: false,
    icon: Moon,
    category: "Hepatocyte Repair",
  },
  {
    id: "m5",
    title: "Review Today's Biomarker Analysis",
    xp: 15,
    completed: true,
    icon: Activity,
    category: "Self-Monitoring",
  },
];

export default function DailyMissionsWidget() {
  const [missions, setMissions] = useState<Mission[]>(INITIAL_MISSIONS);
  const [level, setLevel] = useState(3);
  const [totalXp, setTotalXp] = useState(485);
  const [toast, setToast] = useState<string | null>(null);

  const toggleMission = (id: string) => {
    setMissions((prev) =>
      prev.map((m) => {
        if (m.id === id) {
          const next = !m.completed;
          if (next) {
            setTotalXp((x) => x + m.xp);
            setToast(`+${m.xp} XP Earned! "${m.title}"`);
            setTimeout(() => setToast(null), 3000);
          } else {
            setTotalXp((x) => Math.max(x - m.xp, 0));
          }
          return { ...m, completed: next };
        }
        return m;
      })
    );
  };

  const completedCount = missions.filter((m) => m.completed).length;
  const progressPct = Math.round((completedCount / missions.length) * 100);

  return (
    <div className="rounded-2xl border border-purple-100 bg-gradient-to-br from-purple-50/50 via-white to-slate-50 p-5 shadow-xs">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-purple-100/80 pb-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-600 text-white shadow-xs">
            <Trophy className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-slate-900 text-base">Daily Liver Missions</h3>
              <span className="rounded-full bg-purple-100 px-2 py-0.5 text-[10px] font-bold text-purple-800 border border-purple-200">
                Level {level} Wellness
              </span>
            </div>
            <p className="text-xs text-slate-500">Educational habits for sustained metabolic recovery</p>
          </div>
        </div>

        <div className="text-right">
          <span className="text-xs text-slate-400 block font-medium">Total XP</span>
          <span className="text-base font-black text-purple-700">{totalXp} XP</span>
        </div>
      </div>

      {/* Level Progress Bar */}
      <div className="mt-3.5 rounded-xl border border-purple-100 bg-white p-3 shadow-2xs">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-slate-700">Missions Completed Today</span>
          <span className="font-extrabold text-purple-700">
            {completedCount} / {missions.length} ({progressPct}%)
          </span>
        </div>
        <div className="mt-2 h-2 w-full rounded-full bg-purple-100 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-purple-500 to-indigo-500 rounded-full transition-all duration-500"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {toast && (
        <div className="mt-2.5 flex items-center gap-2 rounded-xl bg-purple-50 border border-purple-200 p-2 text-xs font-bold text-purple-900 animate-fade-in">
          <Sparkles className="h-3.5 w-3.5 text-purple-600" />
          <span>{toast}</span>
        </div>
      )}

      {/* Mission Checklist */}
      <div className="mt-3.5 space-y-2">
        {missions.map((mission) => {
          const Icon = mission.icon;
          return (
            <div
              key={mission.id}
              onClick={() => toggleMission(mission.id)}
              className={`group flex cursor-pointer items-center justify-between rounded-xl border p-2.5 text-xs transition-all ${
                mission.completed
                  ? "border-purple-200 bg-purple-50/40 text-slate-700"
                  : "border-slate-200 bg-white hover:border-slate-300 hover:shadow-2xs text-slate-900"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-all ${
                    mission.completed
                      ? "border-purple-600 bg-purple-600 text-white"
                      : "border-slate-300 bg-white group-hover:border-purple-400"
                  }`}
                >
                  {mission.completed && <CheckCircle2 className="h-3.5 w-3.5" />}
                </button>
                <Icon className="h-4 w-4 text-purple-600 shrink-0" />
                <span className={mission.completed ? "line-through text-slate-500" : "font-medium"}>
                  {mission.title}
                </span>
              </div>

              <span className="shrink-0 font-bold text-purple-700 bg-purple-100/70 px-2 py-0.5 rounded-full text-[10px]">
                +{mission.xp} XP
              </span>
            </div>
          );
        })}
      </div>

      {/* Educational Mastery Badges */}
      <div className="mt-4 border-t border-purple-100 pt-3">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-2">
          Mastery Badges
        </span>
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <div
            className="flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800 shrink-0"
            title="Hydration Champion: Maintained >2.5L for 5 consecutive days"
          >
            <span>💧</span>
            <span>Hydration Champion</span>
          </div>
          <div
            className="flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1 text-[11px] font-bold text-teal-800 shrink-0"
            title="Hepatocyte Guardian: Zero alcohol logged this month"
          >
            <span>🛡️</span>
            <span>Cell Guardian</span>
          </div>
          <div
            className="flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-800 shrink-0"
            title="5-Day Active Streak"
          >
            <span>🔥</span>
            <span>5D Streak</span>
          </div>
        </div>
      </div>
    </div>
  );
}
