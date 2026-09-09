"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { workoutAPI, WorkoutPlan, WorkoutLogItem } from "@/lib/api";

const DAYS_OF_WEEK = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
];

export default function WorkoutsPage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const router = useRouter();

  const [plan, setPlan] = useState<WorkoutPlan | null>(null);
  const [activeDay, setActiveDay] = useState<string>("monday");
  const [completedExercises, setCompletedExercises] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [loggingId, setLoggingId] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/login");
      return;
    }

    if (isAuthenticated) {
      workoutAPI
        .getPlan()
        .then((res) => {
          setPlan(res);
          // Set current day of week
          const currentDayStr = new Date()
            .toLocaleDateString("en-US", { weekday: "long" })
            .toLowerCase();
          if (DAYS_OF_WEEK.includes(currentDayStr)) {
            setActiveDay(currentDayStr);
          }
          return workoutAPI.getLogs();
        })
        .then((logs: WorkoutLogItem[]) => {
          const map: Record<string, boolean> = {};
          const today = new Date().toISOString().split("T")[0];
          logs
            .filter((l) => l.date === today && l.completed)
            .forEach((l) => {
              map[l.exercise_name] = true;
            });
          setCompletedExercises(map);
          setLoading(false);
        })
        .catch(() => {
          setLoading(false);
        });
    }
  }, [isAuthenticated, authLoading, router]);

  const handleToggleComplete = async (exerciseName: string, category: string) => {
    const isCompleted = !!completedExercises[exerciseName];
    setLoggingId(exerciseName);
    setSuccess(null);

    const today = new Date().toISOString().split("T")[0];

    try {
      await workoutAPI.logExercise({
        date: today,
        day_of_week: activeDay,
        exercise_name: exerciseName,
        category: category,
        completed: !isCompleted,
        duration_minutes: 15,
        sets: 1,
        reps: 1,
        perceived_exertion: 5,
      });

      setCompletedExercises((prev) => ({
        ...prev,
        [exerciseName]: !isCompleted,
      }));

      if (!isCompleted) {
        setSuccess(`Great job! Completed ${exerciseName}.`);
      }
    } catch {
      // Ignored
    } finally {
      setLoggingId(null);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="flex min-h-[80vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
      </div>
    );
  }

  if (!plan) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center">
        <div className="card space-y-4">
          <div className="text-4xl">⚠️</div>
          <h2 className="text-xl font-bold text-gray-800">
            Workout Plan Unavailable
          </h2>
          <p className="text-sm text-gray-600">
            Complete your patient profile to generate a tailored workout plan.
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

  const selectedDayData = plan.weekly_schedule[activeDay];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            Personalized Workout Planner
          </h1>
          <p className="mt-1 text-sm text-gray-600">
            {plan.modality} • {plan.available_minutes_per_day} mins/day ({plan.fitness_level})
          </p>
        </div>
        <Link href="/routine" className="btn-secondary text-sm">
          ⏰ View 24-Hour Daily Routine →
        </Link>
      </div>

      {success && (
        <div className="rounded-lg bg-green-50 p-3 text-sm text-green-800 border border-green-200">
          {success}
        </div>
      )}

      {/* Safety & Clinical Notes */}
      {plan.safety_notes && (
        <div className="card bg-amber-50/70 border-amber-200 space-y-1">
          <h3 className="font-bold text-amber-900 text-xs uppercase tracking-wider">
            🛡️ Safety & Medical Clearance Notice
          </h3>
          <p className="text-xs text-amber-950 leading-relaxed">
            {plan.safety_notes}
          </p>
        </div>
      )}

      {/* Rationale */}
      <div className="p-4 bg-primary-50 rounded-xl border border-primary-200 text-xs text-primary-900">
        <strong>Plan Rationale: </strong> {plan.explanation}
      </div>

      {/* Day Selector Tabs */}
      <div className="flex overflow-x-auto gap-2 pb-2">
        {DAYS_OF_WEEK.map((day) => {
          const daySchedule = plan.weekly_schedule[day];
          const isToday =
            new Date().toLocaleDateString("en-US", { weekday: "long" }).toLowerCase() === day;

          return (
            <button
              key={day}
              onClick={() => setActiveDay(day)}
              className={`flex-shrink-0 px-4 py-2.5 rounded-xl border text-xs font-semibold capitalize transition-all ${
                activeDay === day
                  ? "bg-primary-600 text-white border-primary-600 shadow-sm"
                  : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
              }`}
            >
              <span className="block">{day}</span>
              {isToday && (
                <span
                  className={`inline-block mt-0.5 text-[9px] px-1.5 py-0.2 rounded-full ${
                    activeDay === day ? "bg-white/20 text-white" : "bg-primary-100 text-primary-800"
                  }`}
                >
                  Today
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Selected Day Workout Details */}
      {selectedDayData ? (
        <div className="card space-y-6">
          <div className="flex flex-col sm:flex-row justify-between sm:items-center border-b pb-4 gap-2">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-primary-700">
                {selectedDayData.day} Routine
              </span>
              <h2 className="text-2xl font-bold text-gray-900 mt-0.5">
                {selectedDayData.focus}
              </h2>
            </div>

            <div className="flex gap-3">
              <span className="px-3 py-1 bg-gray-100 text-gray-800 rounded-full text-xs font-semibold">
                ⏱️ {selectedDayData.duration_mins} Mins
              </span>
              <span className="px-3 py-1 bg-primary-100 text-primary-800 rounded-full text-xs font-semibold">
                🔥 {selectedDayData.intensity}
              </span>
            </div>
          </div>

          {/* Section Breakdown (Warmup / Main / Cooldown) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-3 bg-blue-50/50 rounded-lg border border-blue-100">
              <span className="font-bold text-blue-900 uppercase block mb-1">
                1. Warm-Up (5 Mins)
              </span>
              <p className="text-blue-950">{selectedDayData.sections.warmup}</p>
            </div>

            <div className="p-3 bg-green-50/50 rounded-lg border border-green-100">
              <span className="font-bold text-green-900 uppercase block mb-1">
                2. Main Focus ({selectedDayData.duration_mins - 10} Mins)
              </span>
              <p className="text-green-950">{selectedDayData.sections.main}</p>
            </div>

            <div className="p-3 bg-purple-50/50 rounded-lg border border-purple-100">
              <span className="font-bold text-purple-900 uppercase block mb-1">
                3. Cool-Down (5 Mins)
              </span>
              <p className="text-purple-950">{selectedDayData.sections.cooldown}</p>
            </div>
          </div>

          {/* Exercise Items List with Completion Checkmarks */}
          <div className="space-y-3">
            <h3 className="text-base font-bold text-gray-900">
              Exercise Checklist
            </h3>

            <div className="space-y-2.5">
              {selectedDayData.exercises.map((exercise) => {
                const isDone = !!completedExercises[exercise.name];
                const isLogging = loggingId === exercise.name;

                return (
                  <div
                    key={exercise.name}
                    className={`flex items-center justify-between p-3.5 rounded-xl border transition-all ${
                      isDone
                        ? "bg-green-50/60 border-green-300 opacity-90"
                        : "bg-white border-gray-200 hover:border-primary-300"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          handleToggleComplete(exercise.name, exercise.category)
                        }
                        disabled={isLogging}
                        className={`h-6 w-6 rounded-md flex items-center justify-center text-xs font-bold border transition-colors ${
                          isDone
                            ? "bg-green-600 border-green-600 text-white"
                            : "border-gray-300 hover:border-primary-600 bg-white"
                        }`}
                      >
                        {isDone ? "✓" : ""}
                      </button>

                      <div>
                        <h4
                          className={`text-sm font-semibold ${
                            isDone
                              ? "line-through text-gray-500"
                              : "text-gray-900"
                          }`}
                        >
                          {exercise.name}
                        </h4>
                        <span className="text-xs text-gray-500">
                          {exercise.reps_or_time} • {exercise.category}
                        </span>
                      </div>
                    </div>

                    <span
                      className={`text-xs px-2 py-0.5 rounded font-medium ${
                        isDone
                          ? "bg-green-200/60 text-green-900 font-bold"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {isDone ? "Completed" : "Pending"}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <p className="text-sm text-gray-500 italic">No schedule for this day.</p>
      )}
    </div>
  );
}
