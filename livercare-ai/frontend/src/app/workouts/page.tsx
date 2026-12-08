"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { workoutAPI, WorkoutPlan, WorkoutLogItem, Exercise } from "@/lib/api";
import { useTranslation } from "@/contexts/LanguageContext";
import FeatureVoiceAssistant, { SupportedLanguage } from "@/components/FeatureVoiceAssistant";
import SectionLanguageSelector from "@/components/SectionLanguageSelector";
import {
  multilingualSpeech,
  SpeechState,
  SpeechItem,
} from "@/lib/multilingualSpeech";
import {
  getTranslatedExerciseName,
  getTranslatedCategory,
  getTranslatedRepsOrTime,
  getCachedTranslation,
} from "@/locales/contentTranslations";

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
  const { t, currentLanguage } = useTranslation();

  const [plan, setPlan] = useState<WorkoutPlan | null>(null);
  const [selectedModality, setSelectedModality] = useState<"home" | "gym" | null>(null);
  const [activeDay, setActiveDay] = useState<string>("monday");
  const [completedExercises, setCompletedExercises] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [loggingId, setLoggingId] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Multilingual Speech State
  const [speechState, setSpeechState] = useState<SpeechState>(() =>
    multilingualSpeech.getState()
  );
  const [imgErrorMap, setImgErrorMap] = useState<Record<string, boolean>>({});

  // 1. Subscribe to speech synthesis state
  useEffect(() => {
    const unsubscribe = multilingualSpeech.subscribe((newState) => {
      setSpeechState(newState);
    });
    return () => {
      unsubscribe();
    };
  }, []);

  // 2. Stop audio playback whenever language, day, or modality changes
  useEffect(() => {
    multilingualSpeech.stop();
  }, [currentLanguage, activeDay, selectedModality]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      multilingualSpeech.stop();
    };
  }, []);

  // 3. Fetch workout plan on mount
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

  // Fetch plan with specific modality (home or gym)
  const fetchPlan = async (modality: "home" | "gym") => {
    setSelectedModality(modality);
    setLoading(true);
    multilingualSpeech.stop();
    try {
      const res = await workoutAPI.getPlan(modality);
      setPlan(res);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  // Localized spoken explanation for an exercise card
  const getExerciseSpeechText = useCallback(
    (exercise: Exercise, lang: SupportedLanguage): string => {
      const transName = getTranslatedExerciseName(exercise.name, lang);
      const transCat = getTranslatedCategory(exercise.category, lang);
      const transReps = getTranslatedRepsOrTime(exercise.reps_or_time, lang);
      const instructions =
        exercise.instructions?.[lang] ||
        exercise.spoken_explanation?.[lang] ||
        (lang === "en"
          ? exercise.instructions?.en
          : getCachedTranslation(exercise.instructions?.en || "", lang)) ||
        exercise.reps_or_time;
      const why =
        exercise.why_included?.[lang] ||
        (lang === "en"
          ? exercise.why_included?.en
          : getCachedTranslation(exercise.why_included?.en || "", lang)) ||
        "";

      if (lang === "ta") {
        return `${transName}. பயிற்சி வகை: ${transCat}. அளவு: ${transReps}. ${instructions ? "செய்முறை: " + instructions : ""} ${why ? "காரணம்: " + why : ""}`;
      } else if (lang === "hi") {
        return `${transName}. श्रेणी: ${transCat}. समय: ${transReps}. ${instructions ? "निर्देश: " + instructions : ""} ${why ? "महत्व: " + why : ""}`;
      } else {
        return `${exercise.name}. Category: ${transCat}. Reps or time: ${transReps}. ${instructions ? "Instructions: " + instructions : ""} ${why ? "Why included: " + why : ""}`;
      }
    },
    []
  );

  // Play / Pause / Resume / Stop individual exercise speech
  const handleToggleExerciseAudio = (exercise: Exercise) => {
    const exerciseId = `exercise-${exercise.name}`;
    const textToSpeak = getExerciseSpeechText(exercise, currentLanguage);
    multilingualSpeech.togglePlay(exerciseId, textToSpeak, currentLanguage);
  };

  // Play / Pause / Resume entire day's workout plan sequentially (Exercise 1... Exercise 2...)
  const handleTogglePlayFullSequence = () => {
    const dayData = plan?.weekly_schedule[activeDay];
    if (!dayData || dayData.exercises.length === 0) return;

    const isSequenceActive =
      speechState.activeId === "sequence-exercises" ||
      speechState.sequenceId === "sequence-exercises";

    if (isSequenceActive) {
      if (speechState.status === "playing") {
        multilingualSpeech.pause();
        return;
      }
      if (speechState.status === "paused") {
        multilingualSpeech.resume();
        return;
      }
      if (speechState.status === "loading") {
        multilingualSpeech.stop();
        return;
      }
    }

    const items: SpeechItem[] = dayData.exercises.map((ex) => ({
      id: `exercise-${ex.name}`,
      title:
        currentLanguage === "ta"
          ? "பயிற்சி"
          : currentLanguage === "hi"
          ? "व्यायाम"
          : "Exercise",
      textToSpeak: getExerciseSpeechText(ex, currentLanguage),
    }));

    multilingualSpeech.playSequence(
      "sequence-exercises",
      items,
      currentLanguage,
      1400 // 1.4s elder-friendly pause between exercises
    );
  };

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
        setSuccess(`${t("workouts.greatJob")} ${exerciseName}.`);
      }
    } catch {
      // Ignored
    } finally {
      setLoggingId(null);
    }
  };

  // Sample Prompts for Voice Assistant in 3 Languages
  const workoutSamplePrompts: Record<SupportedLanguage, string[]> = {
    en: [
      "Switch to Wednesday",
      "Switch to gym plan",
      "Explain today's routine",
      "Mark exercise done",
    ],
    ta: [
      "புதன்கிழமைக்கு மாற்று",
      "ஜிம் பயிற்சிக்கு மாற்று",
      "இன்றைய உடற்பயிற்சி விளக்கம்",
      "பயிற்சி முடிந்தது",
    ],
    hi: [
      "बुधवार पर स्विच करें",
      "जिम वर्कआउट पर बदलें",
      "आज का वर्कआउट समझाओ",
      "व्यायाम पूरा हुआ",
    ],
  };

  // Handle Voice Assistant Commands for Workouts
  const handleWorkoutVoiceCommand = async (
    transcriptText: string,
    lang: SupportedLanguage
  ): Promise<{ replyText: string; actionTaken?: string }> => {
    if (!plan) {
      return {
        replyText:
          lang === "ta"
            ? "உடற்பயிற்சி திட்டம் இன்னும் தயாராகவில்லை."
            : lang === "hi"
            ? "वर्कआउट प्लान अभी लोड नहीं हुआ है।"
            : "Workout plan is not loaded yet.",
      };
    }

    const tLower = transcriptText.toLowerCase();

    // 1. Detect Day Switch
    const detectDay = (): string | null => {
      // English
      if (tLower.includes("monday")) return "monday";
      if (tLower.includes("tuesday")) return "tuesday";
      if (tLower.includes("wednesday")) return "wednesday";
      if (tLower.includes("thursday")) return "thursday";
      if (tLower.includes("friday")) return "friday";
      if (tLower.includes("saturday")) return "saturday";
      if (tLower.includes("sunday")) return "sunday";

      // Tamil
      if (tLower.includes("திங்கள்")) return "monday";
      if (tLower.includes("செவ்வாய்")) return "tuesday";
      if (tLower.includes("புதன்")) return "wednesday";
      if (tLower.includes("வியாழன்")) return "thursday";
      if (tLower.includes("வெள்ளி")) return "friday";
      if (tLower.includes("சனி")) return "saturday";
      if (tLower.includes("ஞாயிறு")) return "sunday";

      // Hindi
      if (tLower.includes("सोमवार")) return "monday";
      if (tLower.includes("मंगलवार")) return "tuesday";
      if (tLower.includes("बुधवार")) return "wednesday";
      if (tLower.includes("गुरुवार") || tLower.includes("बृहस्पतिवार")) return "thursday";
      if (tLower.includes("शुक्रवार")) return "friday";
      if (tLower.includes("शनिवार")) return "saturday";
      if (tLower.includes("रविवार") || tLower.includes("इतवार")) return "sunday";

      // Today
      if (tLower.includes("today") || tLower.includes("இன்று") || tLower.includes("आज")) {
        return new Date().toLocaleDateString("en-US", { weekday: "long" }).toLowerCase();
      }

      return null;
    };

    const targetDay = detectDay();
    if (targetDay && DAYS_OF_WEEK.includes(targetDay)) {
      setActiveDay(targetDay);
      const capDay = targetDay.charAt(0).toUpperCase() + targetDay.slice(1);
      if (lang === "ta") {
        return {
          replyText: `${capDay} உடற்பயிற்சி அட்டவணைக்கு மாற்றப்பட்டது.`,
          actionTaken: `${capDay} அட்டவணை தேர்ந்தெடுக்கப்பட்டது`,
        };
      }
      if (lang === "hi") {
        return {
          replyText: `${capDay} के वर्कआउट रूटीन पर स्विच कर दिया गया है।`,
          actionTaken: `${capDay} रूटीन चुना गया`,
        };
      }
      return {
        replyText: `Switched to ${capDay} workout routine.`,
        actionTaken: `Switched to ${capDay}`,
      };
    }

    // 2. Detect Modality Switch (Gym vs Home)
    const isGym =
      tLower.includes("gym") ||
      tLower.includes("ஜிம்") ||
      tLower.includes("जिम");
    const isHome =
      tLower.includes("home") ||
      tLower.includes("வீட்டு") ||
      tLower.includes("வீடு") ||
      tLower.includes("घर") ||
      tLower.includes("होम");

    if (isGym && !isHome) {
      await fetchPlan("gym");
      if (lang === "ta") {
        return {
          replyText: "ஜிம் உடற்பயிற்சி முறைக்கு வெற்றிகரமாக மாற்றப்பட்டது.",
          actionTaken: "ஜிம் திட்டம் ஏற்றப்பட்டது",
        };
      }
      if (lang === "hi") {
        return {
          replyText: "जिम वर्कआउट प्लान पर सफलतापूर्वक स्विच कर दिया गया।",
          actionTaken: "जिम प्लान लोड किया गया",
        };
      }
      return {
        replyText: "Successfully switched to Gym workout plan.",
        actionTaken: "Switched to Gym plan",
      };
    }

    if (isHome && !isGym) {
      await fetchPlan("home");
      if (lang === "ta") {
        return {
          replyText: "வீட்டு உடற்பயிற்சி முறைக்கு வெற்றிகரமாக மாற்றப்பட்டது.",
          actionTaken: "வீட்டுத் திட்டம் ஏற்றப்பட்டது",
        };
      }
      if (lang === "hi") {
        return {
          replyText: "होम वर्कआउट प्लान पर सफलतापूर्वक स्विच कर दिया गया।",
          actionTaken: "होम प्लान लोड किया गया",
        };
      }
      return {
        replyText: "Successfully switched to Home workout plan.",
        actionTaken: "Switched to Home plan",
      };
    }

    // 3. Mark Exercise as Completed
    const isCompleteCmd =
      tLower.includes("complete") ||
      tLower.includes("completed") ||
      tLower.includes("finish") ||
      tLower.includes("finished") ||
      tLower.includes("done") ||
      tLower.includes("mark") ||
      tLower.includes("முடிந்தது") ||
      tLower.includes("முடித்தேன்") ||
      tLower.includes("முடித்தாச்சு") ||
      tLower.includes("पूरा") ||
      tLower.includes("कर लिया") ||
      tLower.includes("हो गया");

    if (isCompleteCmd) {
      const dayData = plan.weekly_schedule[activeDay];
      const allDayExercises = dayData?.exercises || [];

      let matchedEx = allDayExercises.find((ex) =>
        tLower.includes(ex.name.toLowerCase())
      );

      if (!matchedEx) {
        matchedEx = allDayExercises.find((ex) => !completedExercises[ex.name]);
      }

      if (matchedEx) {
        await handleToggleComplete(matchedEx.name, matchedEx.category);
        if (lang === "ta") {
          return {
            replyText: `அருமை! "${matchedEx.name}" பயிற்சி முடித்ததாகப் பதிவு செய்யப்பட்டது.`,
            actionTaken: `${matchedEx.name} முடிந்தது எனப் பதிவானது`,
          };
        }
        if (lang === "hi") {
          return {
            replyText: `शाबाश! "${matchedEx.name}" व्यायाम पूरा हुआ चिह्नित कर दिया गया है।`,
            actionTaken: `${matchedEx.name} पूरा हुआ`,
          };
        }
        return {
          replyText: `Great job! Marked "${matchedEx.name}" as completed.`,
          actionTaken: `Completed ${matchedEx.name}`,
        };
      }
    }

    // 4. Explain Routine / Exercises
    const isExplainCmd =
      tLower.includes("explain") ||
      tLower.includes("routine") ||
      tLower.includes("schedule") ||
      tLower.includes("what is") ||
      tLower.includes("tell me") ||
      tLower.includes("விளக்கம்") ||
      tLower.includes("என்ன") ||
      tLower.includes("சொல்லு") ||
      tLower.includes("समझाओ") ||
      tLower.includes("बताओ") ||
      tLower.includes("रूटीन");

    if (isExplainCmd) {
      const dayData = plan.weekly_schedule[activeDay];
      if (dayData) {
        const count = dayData.exercises.length;
        const dur = dayData.duration_mins;
        const focus = dayData.focus;
        if (lang === "ta") {
          return {
            replyText: `${activeDay} பயிற்சி: ${focus}. மொத்த நேரம் ${dur} நிமிடங்கள், ${count} முக்கிய பயிற்சிகள் உள்ளன.`,
            actionTaken: `${activeDay} பயிற்சி விளக்கம் தரப்பட்டது`,
          };
        }
        if (lang === "hi") {
          return {
            replyText: `${activeDay} का वर्कआउट: ${focus}। कुल समय ${dur} मिनट, ${count} मुख्य व्यायाम शामिल हैं।`,
            actionTaken: `${activeDay} वर्कआउट समझाया गया`,
          };
        }
        return {
          replyText: `${activeDay.toUpperCase()} Routine: Focus is ${focus}. Total duration ${dur} minutes across ${count} main exercises.`,
          actionTaken: `Explained ${activeDay} routine`,
        };
      }
    }

    // Fallback: Echo and suggest
    if (lang === "ta") {
      return {
        replyText: `"${transcriptText}" புரிந்துகொள்ளப்பட்டது. "புதன்கிழமைக்கு மாற்று", "ஜிம் பயிற்சிக்கு மாற்று", அல்லது "பயிற்சி முடிந்தது" என்று சொல்லலாம்.`,
        actionTaken: "குரல் கட்டளை பதிவு செய்யப்பட்டது",
      };
    }
    if (lang === "hi") {
      return {
        replyText: `"${transcriptText}" समझा गया। आप कह सकते हैं: "बुधवार पर स्विच करें", "जिम वर्कआउट पर बदलें", या "व्यायाम पूरा हुआ"।`,
        actionTaken: "आवाज कमांड प्राप्त हुई",
      };
    }
    return {
      replyText: `Heard: "${transcriptText}". You can say "Switch to Wednesday", "Switch to gym plan", or "Mark exercise done".`,
      actionTaken: "Processed voice query",
    };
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
            {t("workouts.unavailableTitle")}
          </h2>
          <p className="text-sm text-gray-600">
            {t("workouts.unavailableDesc")}
          </p>
          <Link
            href="/patient/register"
            className="btn-primary text-sm inline-flex"
          >
            {t("workouts.completeWizard")}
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
            {t("workouts.title")}
          </h1>
          <p className="mt-1 text-sm text-gray-600">
            {plan.modality} • {plan.available_minutes_per_day} {t("workouts.minutes")} ({plan.fitness_level})
          </p>
        </div>
        <Link href="/routine" className="btn-secondary text-sm">
          {t("workouts.viewRoutine")}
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
            {t("workouts.safetyNotice")}
          </h3>
          <p className="text-xs text-amber-950 leading-relaxed">
            {plan.safety_notes}
          </p>
        </div>
      )}

      {/* Rationale */}
      <div className="p-4 bg-primary-50 rounded-xl border border-primary-200 text-xs text-primary-900">
        <strong>{t("workouts.planRationale")} </strong> {plan.explanation}
      </div>

      {/* Multilingual Voice Assistant */}
      <FeatureVoiceAssistant
        featureName="Workout Planner"
        featureDescription="Hands-free voice control in English, Tamil, and Hindi. Switch days, toggle gym/home, explain routines, or mark exercises complete."
        samplePrompts={workoutSamplePrompts}
        onExecuteCommand={handleWorkoutVoiceCommand}
      />

      {/* Modality Switcher: Home Workout Plan vs Gym Workout Plan */}
      <div className="flex items-center justify-between flex-wrap gap-3 pb-2 border-b border-gray-100">
        <div className="inline-flex rounded-xl bg-gray-100 p-1 border border-gray-200 shadow-inner">
          <button
            type="button"
            onClick={() => fetchPlan("home")}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              (selectedModality ||
                (plan.modality.toLowerCase().includes("gym") ? "gym" : "home")) === "home"
                ? "bg-white text-primary-700 shadow-sm"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            {t("workouts.homePlan", "🏠 Home Workout Plan")}
          </button>
          <button
            type="button"
            onClick={() => fetchPlan("gym")}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              (selectedModality ||
                (plan.modality.toLowerCase().includes("gym") ? "gym" : "home")) === "gym"
                ? "bg-white text-primary-700 shadow-sm"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            {t("workouts.gymPlan", "🏋️ Gym Workout Plan")}
          </button>
        </div>

        <div className="flex items-center gap-1.5 text-xs text-gray-500 bg-gray-50 px-3 py-1.5 rounded-full border border-gray-200">
          <span>🔊</span>
          <span>Click speaker on any exercise to listen in your language</span>
        </div>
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
                {selectedDayData.day} {t("workouts.routine")}
              </span>
              <h2 className="text-2xl font-bold text-gray-900 mt-0.5">
                {selectedDayData.focus}
              </h2>
            </div>

            <div className="flex gap-3">
              <span className="px-3 py-1 bg-gray-100 text-gray-800 rounded-full text-xs font-semibold">
                ⏱️ {selectedDayData.duration_mins} {t("workouts.minutes")}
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
                {t("workouts.warmUp")}
              </span>
              <p className="text-blue-950">{selectedDayData.sections.warmup}</p>
            </div>

            <div className="p-3 bg-green-50/50 rounded-lg border border-green-100">
              <span className="font-bold text-green-900 uppercase block mb-1">
                {t("workouts.mainFocus")} ({selectedDayData.duration_mins - 10} {t("workouts.minutes")})
              </span>
              <p className="text-green-950">{selectedDayData.sections.main}</p>
            </div>

            <div className="p-3 bg-purple-50/50 rounded-lg border border-purple-100">
              <span className="font-bold text-purple-900 uppercase block mb-1">
                {t("workouts.coolDown")}
              </span>
              <p className="text-purple-950">{selectedDayData.sections.cooldown}</p>
            </div>
          </div>

          {/* Section Language Selector */}
          <SectionLanguageSelector sectionTitle={t("workouts.exerciseChecklist", "Exercise Checklist Language")} />

          {/* Sequential Playlist Reader & Fallback Notice */}
          <div className="card bg-gradient-to-r from-primary-50/90 via-primary-50/40 to-white border border-primary-200 p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="text-2xl">🎙️</span>
                <div>
                  <h3 className="text-sm font-bold text-primary-950">
                    {currentLanguage === "ta"
                      ? "அனைத்து பயிற்சிகளையும் தொடர்ச்சியாக கேட்க (வரிசையாக)"
                      : currentLanguage === "hi"
                      ? "सभी व्यायाम क्रमबद्ध रूप से सुनें (एक-एक करके)"
                      : "Read All Exercises (Item-by-Item)"}
                  </h3>
                  <p className="text-xs text-primary-800">
                    {currentLanguage === "ta"
                      ? "வயதானவர்கள் எளிதாக பின்பற்ற ஒவ்வொரு பயிற்சிக்கும் இடையே 1.4 நொடிகள் இடைவெளி தரப்படுகிறது."
                      : currentLanguage === "hi"
                      ? "आसानी से समझने के लिए प्रत्येक व्यायाम के बीच 1.4 सेकंड का विराम दिया जाता है।"
                      : "Reads Exercise 1, Exercise 2 with gentle pauses (1.4s) between items for clarity."}
                  </p>
                </div>
              </div>

              {/* Sequential Playlist Controls */}
              <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
                {speechState.activeId === "sequence-exercises" || speechState.sequenceId === "sequence-exercises" ? (
                  <>
                    {speechState.status === "playing" ? (
                      <button
                        type="button"
                        onClick={() => multilingualSpeech.pause()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-lg bg-amber-500 hover:bg-amber-600 text-white shadow-sm transition-all"
                      >
                        <span>⏸️</span>
                        <span>{t("common.pause", "Pause")}</span>
                      </button>
                    ) : speechState.status === "paused" ? (
                      <button
                        type="button"
                        onClick={() => multilingualSpeech.resume()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-lg bg-green-600 hover:bg-green-700 text-white shadow-sm transition-all"
                      >
                        <span>▶️</span>
                        <span>{t("common.resume", "Resume")}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => multilingualSpeech.stop()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-lg bg-primary-100 hover:bg-primary-200 text-primary-800 transition-all cursor-pointer"
                        title="Click to cancel"
                      >
                        <span className="h-3 w-3 animate-spin rounded-full border-2 border-primary-600 border-t-transparent" />
                        <span>Loading...</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => multilingualSpeech.stop()}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold rounded-lg bg-gray-200 hover:bg-gray-300 text-gray-800 transition-all"
                      title="Stop sequence"
                    >
                      <span>⏹️</span>
                      <span>{t("common.stop", "Stop")}</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={handleTogglePlayFullSequence}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-primary-600 hover:bg-primary-700 text-white shadow-sm transition-all active:scale-95"
                  >
                    <span>🔊</span>
                    <span>
                      {currentLanguage === "ta"
                        ? "அனைத்து பயிற்சிகளையும் கேள்"
                        : currentLanguage === "hi"
                        ? "सभी व्यायाम सुनें"
                        : "Read All Exercises"}
                    </span>
                  </button>
                )}
              </div>
            </div>

            {/* Active Sequence Progress Badge */}
            {(speechState.activeId === "sequence-exercises" || speechState.sequenceId === "sequence-exercises") && (
              <div className="flex items-center gap-2 pt-2 border-t border-primary-200/60 text-xs">
                <span className="inline-block w-2.5 h-2.5 rounded-full bg-primary-600 animate-ping" />
                <span className="font-semibold text-primary-900">
                  {currentLanguage === "ta"
                    ? `ஒலிபரப்பப்படுகிறது: பயிற்சி ${(speechState.sequenceIndex ?? 0) + 1} / ${speechState.sequenceTotal ?? selectedDayData.exercises.length}`
                    : currentLanguage === "hi"
                    ? `चल रहा है: व्यायाम ${(speechState.sequenceIndex ?? 0) + 1} / ${speechState.sequenceTotal ?? selectedDayData.exercises.length}`
                    : `Playing: Exercise ${(speechState.sequenceIndex ?? 0) + 1} of ${speechState.sequenceTotal ?? selectedDayData.exercises.length}`}
                </span>
                <span className="text-primary-700 text-[11px] font-medium ml-auto bg-primary-100 px-2 py-0.5 rounded-full">
                  {currentLanguage.toUpperCase()} Speech
                </span>
              </div>
            )}

            {/* Fallback Notice Banner */}
            {speechState.usingFallback && speechState.fallbackMessage && (
              <div className="flex items-center gap-2 text-xs bg-amber-50 text-amber-900 p-2.5 rounded-lg border border-amber-200">
                <span>📢</span>
                <span className="font-medium">{speechState.fallbackMessage}</span>
              </div>
            )}
          </div>

          {/* Exercise Items List with Completion Checkmarks, Images, and Voice Explanations */}
          <div className="space-y-3">
            <h3 className="text-base font-bold text-gray-900">
              {t("workouts.exerciseChecklist", "Exercise Checklist")}
            </h3>

            <div className="space-y-3">
              {selectedDayData.exercises.map((exercise) => {
                const isDone = !!completedExercises[exercise.name];
                const isLogging = loggingId === exercise.name;
                const exerciseId = `exercise-${exercise.name}`;
                const isThisExerciseActive = speechState.activeId === exerciseId;
                const isPlaying = isThisExerciseActive && speechState.status === "playing";
                const isPaused = isThisExerciseActive && speechState.status === "paused";
                const isLoading = isThisExerciseActive && speechState.status === "loading";

                const translatedName = getTranslatedExerciseName(exercise.name, currentLanguage);
                const translatedCategory = getTranslatedCategory(exercise.category, currentLanguage);
                const translatedReps = getTranslatedRepsOrTime(exercise.reps_or_time, currentLanguage);
                const translatedInstructions =
                  exercise.instructions?.[currentLanguage] ||
                  (currentLanguage === "en"
                    ? exercise.instructions?.en
                    : getCachedTranslation(exercise.instructions?.en || "", currentLanguage)) ||
                  exercise.reps_or_time;
                const translatedWhy =
                  exercise.why_included?.[currentLanguage] ||
                  (currentLanguage === "en"
                    ? exercise.why_included?.en
                    : getCachedTranslation(exercise.why_included?.en || "", currentLanguage));

                return (
                  <div
                    key={exercise.name}
                    className={`p-4 rounded-xl border transition-all flex flex-col gap-3.5 ${
                      isPlaying
                        ? "bg-primary-50/30 border-primary-400 ring-2 ring-primary-300 shadow-md"
                        : isPaused
                        ? "bg-amber-50/20 border-amber-300 ring-2 ring-amber-300"
                        : isDone
                        ? "bg-green-50/40 border-green-300 opacity-95"
                        : "bg-white border-gray-200 hover:border-gray-300 hover:shadow-sm"
                    }`}
                  >
                    {/* Top Row: Checkbox + Movement Details + Audio Button + Status */}
                    <div className="flex flex-col sm:flex-row gap-3.5 items-start sm:items-center justify-between">
                      <div className="flex items-start sm:items-center gap-3 w-full sm:w-auto">
                        {/* Checkbox button */}
                        <button
                          type="button"
                          onClick={() =>
                            handleToggleComplete(exercise.name, exercise.category)
                          }
                          disabled={isLogging}
                          title={isDone ? "Mark as pending" : "Mark as completed"}
                          className={`h-7 w-7 rounded-lg flex items-center justify-center text-xs font-bold border transition-colors shrink-0 mt-1 sm:mt-0 ${
                            isDone
                              ? "bg-green-600 border-green-600 text-white shadow-sm"
                              : "border-gray-300 hover:border-primary-600 bg-white text-transparent"
                          }`}
                        >
                          {isDone ? "✓" : ""}
                        </button>

                        {/* Movement Representative Image */}
                        <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden shrink-0 border border-gray-200 shadow-inner bg-gray-50 flex items-center justify-center">
                          {!imgErrorMap[exercise.name] ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={exercise.image_url || "/images/workouts/gentle_walking.jpg"}
                              alt={translatedName}
                              className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                              onError={() => {
                                setImgErrorMap((prev) => ({ ...prev, [exercise.name]: true }));
                              }}
                            />
                          ) : (
                            <div className="flex flex-col items-center justify-center text-center p-1">
                              <span className="text-3xl">🏋️</span>
                            </div>
                          )}
                        </div>

                        {/* Title & Metadata */}
                        <div className="space-y-1 min-w-0">
                          <h4
                            className={`text-base font-bold leading-snug ${
                              isDone ? "line-through text-gray-500" : "text-gray-900"
                            }`}
                          >
                            {translatedName}
                          </h4>
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-semibold text-primary-700 bg-primary-50 px-2.5 py-0.5 rounded-full border border-primary-100">
                              ⏱️ {translatedReps}
                            </span>
                            <span className="text-gray-600 bg-gray-100 px-2 py-0.5 rounded-md font-medium">
                              {translatedCategory}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Right Controls: Voice Audio Button + Completed Badge */}
                      <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                        {/* Audio Controls */}
                        {isPlaying ? (
                          <>
                            <button
                              type="button"
                              onClick={() => multilingualSpeech.pause()}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-full bg-amber-500 text-white shadow-sm hover:bg-amber-600 transition-all"
                              title="Pause"
                              aria-label={`Pause audio for ${translatedName}`}
                            >
                              <span>⏸️</span>
                              <span>{t("common.pause", "Pause")}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => multilingualSpeech.stop()}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-full bg-gray-200 text-gray-800 hover:bg-gray-300 transition-all"
                              title="Stop"
                              aria-label={`Stop audio for ${translatedName}`}
                            >
                              <span>⏹️</span>
                              <span>{t("common.stop", "Stop")}</span>
                            </button>
                          </>
                        ) : isPaused ? (
                          <>
                            <button
                              type="button"
                              onClick={() => multilingualSpeech.resume()}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-full bg-green-600 text-white shadow-sm hover:bg-green-700 transition-all"
                              title="Resume"
                              aria-label={`Resume audio for ${translatedName}`}
                            >
                              <span>▶️</span>
                              <span>{t("common.resume", "Resume")}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => multilingualSpeech.stop()}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-full bg-gray-200 text-gray-800 hover:bg-gray-300 transition-all"
                              title="Stop"
                              aria-label={`Stop audio for ${translatedName}`}
                            >
                              <span>⏹️</span>
                              <span>{t("common.stop", "Stop")}</span>
                            </button>
                          </>
                        ) : isLoading ? (
                          <button
                            type="button"
                            disabled
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-full bg-primary-100 text-primary-800 animate-pulse"
                          >
                            <span className="h-3 w-3 animate-spin rounded-full border-2 border-primary-600 border-t-transparent" />
                            <span>Loading...</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleToggleExerciseAudio(exercise)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-full transition-all shadow-sm bg-primary-50 hover:bg-primary-100 text-primary-700 border border-primary-200 active:scale-95"
                            title="Listen in chosen language"
                            aria-label={`Listen to spoken explanation for ${translatedName}`}
                          >
                            <span className="text-sm">🔊</span>
                            <span>{t("workouts.listenExercise", "Listen")}</span>
                          </button>
                        )}

                        {/* Completed status badge */}
                        <span
                          className={`text-xs px-2.5 py-1 rounded-full font-semibold ${
                            isDone
                              ? "bg-green-100 text-green-800"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {isDone ? t("workouts.completed") : t("workouts.pending")}
                        </span>
                      </div>
                    </div>

                    {/* Plain-Language Instructions & Clinical Rationale Box */}
                    <div
                      className={`p-3 rounded-lg border text-xs space-y-1.5 transition-colors ${
                        isPlaying
                          ? "bg-primary-50/90 border-primary-300 ring-1 ring-primary-300"
                          : isPaused
                          ? "bg-amber-50/80 border-amber-200"
                          : "bg-gray-50/80 border-gray-100"
                      }`}
                    >
                      {(isPlaying || isPaused) && (
                        <div className="flex items-center justify-between pb-1 border-b border-primary-200">
                          <span className="text-[11px] font-bold text-primary-800 flex items-center gap-1.5">
                            {isPlaying ? (
                              <>
                                <span className="inline-block w-2 h-2 rounded-full bg-primary-600 animate-ping" />
                                🎙️ {t("workouts.playingAudio", "Speaking...")}
                              </>
                            ) : (
                              <>
                                <span className="inline-block w-2 h-2 rounded-full bg-amber-500" />
                                ⏸️ {t("common.paused", "Paused")}
                              </>
                            )}
                          </span>
                          <span className="text-[10px] font-semibold text-primary-700 bg-primary-100 px-2 py-0.5 rounded-full">
                            {currentLanguage.toUpperCase()} Audio
                          </span>
                        </div>
                      )}

                      {/* How to do it */}
                      <div className="text-gray-800 leading-relaxed font-medium">
                        <span className="font-bold text-primary-950">
                          {t("workouts.instructionsHeader", "How to do it:")}{" "}
                        </span>
                        <span>{translatedInstructions}</span>
                      </div>

                      {/* Clinical why included */}
                      {translatedWhy && (
                        <div className="text-primary-950 leading-relaxed font-medium">
                          <span className="font-bold text-primary-900">
                            💡 {t("workouts.whyIncludedHeader", "Why this is included for you:")}{" "}
                          </span>
                          <span>{translatedWhy}</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <p className="text-sm text-gray-500 italic">{t("workouts.noSchedule")}</p>
      )}
    </div>
  );
}
