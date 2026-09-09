"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { workoutAPI, DailyRoutine, RoutineTimelineItem } from "@/lib/api";

export default function DailyRoutinePage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const router = useRouter();

  const [routine, setRoutine] = useState<DailyRoutine | null>(null);
  const [completedItems, setCompletedItems] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/login");
      return;
    }

    if (isAuthenticated) {
      workoutAPI
        .getDailyRoutine()
        .then((res) => {
          setRoutine(res);
          setLoading(false);
        })
        .catch(() => {
          setLoading(false);
        });
    }
  }, [isAuthenticated, authLoading, router]);

  const handleToggle = (title: string) => {
    setCompletedItems((prev) => ({
      ...prev,
      [title]: !prev[title],
    }));
  };

  if (authLoading || loading) {
    return (
      <div className="flex min-h-[80vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
      </div>
    );
  }

  if (!routine) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center">
        <div className="card space-y-4">
          <div className="text-4xl">⚠️</div>
          <h2 className="text-xl font-bold text-gray-800">
            Daily Routine Unavailable
          </h2>
          <p className="text-sm text-gray-600">
            Complete your patient profile to generate your customized 24-hour daily timeline.
          </p>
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

  const completedCount = Object.values(completedItems).filter(Boolean).length;
  const progressPercent = Math.round(
    (completedCount / (routine.timeline.length || 1)) * 100
  );

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            24-Hour Liver Wellness Routine
          </h1>
          <p className="mt-1 text-sm text-gray-600">
            Ordered daily timeline synchronizing hydration, nutrition, workouts, and restorative sleep.
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/nutrition/diary" className="btn-secondary text-xs">
            🥗 Food Diary
          </Link>
          <Link href="/workouts" className="btn-secondary text-xs">
            🏋️ Workouts
          </Link>
        </div>
      </div>

      {/* Progress & Targets Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card p-4 bg-primary-50 border-primary-200 text-center">
          <span className="text-xs text-primary-700 font-semibold block">
            Routine Progress Today
          </span>
          <span className="text-2xl font-extrabold text-primary-900">
            {progressPercent}%
          </span>
          <span className="text-[10px] text-primary-600 block">
            {completedCount} of {routine.timeline.length} completed
          </span>
        </div>

        <div className="card p-4 text-center">
          <span className="text-xs text-gray-500 font-semibold block">
            Hydration Goal
          </span>
          <span className="text-2xl font-bold text-gray-800">
            {routine.hydration_target_liters} Liters
          </span>
          <span className="text-[10px] text-gray-400 block">
            Distributed across 4 slots
          </span>
        </div>

        <div className="card p-4 text-center">
          <span className="text-xs text-gray-500 font-semibold block">
            Restorative Sleep
          </span>
          <span className="text-2xl font-bold text-gray-800">
            {routine.sleep_target_hours} Hours
          </span>
          <span className="text-[10px] text-gray-400 block">
            Optimal hepatocyte repair window
          </span>
        </div>
      </div>

      {/* Ordered Timeline */}
      <div className="card space-y-6">
        <h2 className="text-xl font-bold text-gray-900 border-b pb-3">
          Chronological Daily Schedule
        </h2>

        <div className="relative border-l-2 border-primary-200 ml-4 space-y-6 pl-6 py-2">
          {routine.timeline.map((item, idx) => {
            const isDone = !!completedItems[item.title];

            return (
              <div key={idx} className="relative group">
                {/* Timeline node icon */}
                <div
                  className={`absolute -left-[35px] top-1.5 h-8 w-8 rounded-full border-2 flex items-center justify-center text-sm transition-colors ${
                    isDone
                      ? "bg-green-600 border-green-600 text-white"
                      : "bg-white border-primary-500 text-gray-800"
                  }`}
                >
                  {isDone ? "✓" : item.icon}
                </div>

                {/* Timeline content box */}
                <div
                  onClick={() => handleToggle(item.title)}
                  className={`p-4 rounded-xl border cursor-pointer transition-all ${
                    isDone
                      ? "bg-green-50/50 border-green-200 opacity-80"
                      : "bg-white border-gray-200 hover:border-primary-300 hover:shadow-sm"
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <span className="text-xs font-bold text-primary-700 bg-primary-50 px-2.5 py-0.5 rounded-full w-fit">
                      🕒 {item.time}
                    </span>
                    <span
                      className={`text-[11px] font-semibold ${
                        isDone ? "text-green-700" : "text-gray-400"
                      }`}
                    >
                      {isDone ? "✓ Completed" : "Click to mark done"}
                    </span>
                  </div>

                  <h3
                    className={`text-base font-bold mt-2 ${
                      isDone ? "line-through text-gray-500" : "text-gray-900"
                    }`}
                  >
                    {item.title}
                  </h3>

                  <p className="text-xs text-gray-600 mt-1 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
