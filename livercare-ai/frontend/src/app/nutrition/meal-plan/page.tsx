"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import {
  nutritionAPI,
  MealPlanResponse,
  MealSuggestion,
  MealAlternativesResponse,
  MealAlternativeItem,
} from "@/lib/api";
import { useTranslation } from "@/contexts/LanguageContext";
import FeatureVoiceAssistant, { SupportedLanguage } from "@/components/FeatureVoiceAssistant";
import SectionLanguageSelector from "@/components/SectionLanguageSelector";
import {
  multilingualSpeech,
  SpeechState,
  SpeechItem,
} from "@/lib/multilingualSpeech";
import {
  getTranslatedDishName,
  getTranslatedMealSlot,
  getTranslatedServing,
  getTranslatedTiming,
  getCachedTranslation,
} from "@/locales/contentTranslations";

export default function MealPlanPage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const { t, currentLanguage } = useTranslation();

  const [mealPlan, setMealPlan] = useState<MealPlanResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Multilingual Speech State
  const [speechState, setSpeechState] = useState<SpeechState>(() =>
    multilingualSpeech.getState()
  );
  const [imgErrorMap, setImgErrorMap] = useState<Record<string, boolean>>({});

  // Food substitution / alternatives states
  const [isAltModalOpen, setIsAltModalOpen] = useState(false);
  const [activeModalSlot, setActiveModalSlot] = useState<string | null>(null);
  const [activeCurrentDish, setActiveCurrentDish] = useState<string | null>(null);
  const [alternativesData, setAlternativesData] = useState<MealAlternativesResponse | null>(null);
  const [loadingAlternatives, setLoadingAlternatives] = useState(false);
  const [alternativesError, setAlternativesError] = useState<string | null>(null);
  const [replacingDish, setReplacingDish] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // 1. Subscribe to speech synthesis state
  useEffect(() => {
    const unsubscribe = multilingualSpeech.subscribe((newState) => {
      setSpeechState(newState);
    });
    return () => {
      unsubscribe();
    };
  }, []);

  // 2. Stop audio playback whenever language is changed or on unmount
  useEffect(() => {
    multilingualSpeech.stop();
  }, [currentLanguage]);

  useEffect(() => {
    return () => {
      multilingualSpeech.stop();
    };
  }, []);

  // 3. Fetch Meal Plan on mount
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

  // Construct localized plain-speech explanation for a meal card
  const getMealSpeechText = useCallback(
    (meal: MealSuggestion, lang: SupportedLanguage): string => {
      const slotTrans = getTranslatedMealSlot(meal.meal_slot, lang);
      const dishTrans = getTranslatedDishName(meal.dish_name, lang);
      const servingTrans = getTranslatedServing(meal.serving, lang);
      const spokenExplanation =
        meal.spoken_explanation?.[lang] ||
        (lang === "en"
          ? meal.why_suggested
          : getCachedTranslation(meal.why_suggested, lang)) ||
        meal.why_suggested;

      if (lang === "ta") {
        return `${slotTrans}: ${dishTrans}. பரிமாறும் அளவு: ${servingTrans}. ${spokenExplanation}`;
      } else if (lang === "hi") {
        return `${slotTrans}: ${dishTrans}. मात्रा: ${servingTrans}. ${spokenExplanation}`;
      } else {
        return `${meal.meal_slot}: ${dishTrans}. Serving size: ${servingTrans}. ${spokenExplanation}`;
      }
    },
    []
  );

  // Play / Pause / Resume / Stop individual meal card speech
  const handleToggleMealAudio = (meal: MealSuggestion) => {
    const mealId = `meal-${meal.meal_slot}`;
    const textToSpeak = getMealSpeechText(meal, currentLanguage);
    multilingualSpeech.togglePlay(mealId, textToSpeak, currentLanguage);
  };

  // Play / Pause / Resume entire day's meal plan sequentially (Meal 1... Meal 2...)
  const handleTogglePlayFullSequence = () => {
    if (!mealPlan || mealPlan.meals.length === 0) return;

    const isSequenceActive =
      speechState.activeId === "sequence-meals" ||
      speechState.sequenceId === "sequence-meals";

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

    const items: SpeechItem[] = mealPlan.meals.map((meal) => ({
      id: `meal-${meal.meal_slot}`,
      title:
        currentLanguage === "ta"
          ? "உணவு"
          : currentLanguage === "hi"
          ? "भोजन"
          : "Meal",
      textToSpeak: getMealSpeechText(meal, currentLanguage),
    }));

    multilingualSpeech.playSequence(
      "sequence-meals",
      items,
      currentLanguage,
      1400 // 1.4s elder-friendly pause between meals
    );
  };

  // Open Alternatives Modal
  const handleOpenAlternatives = async (meal: MealSuggestion) => {
    multilingualSpeech.stop();
    setActiveModalSlot(meal.meal_slot);
    setActiveCurrentDish(meal.dish_name);
    setIsAltModalOpen(true);
    setLoadingAlternatives(true);
    setAlternativesError(null);
    setAlternativesData(null);

    try {
      const res = await nutritionAPI.getAlternatives(
        meal.meal_slot,
        meal.dish_name
      );
      setAlternativesData(res);
    } catch (err: any) {
      setAlternativesError(
        err.response?.data?.detail ||
          "Failed to load alternatives. Please try again."
      );
    } finally {
      setLoadingAlternatives(false);
    }
  };

  // Close Alternatives Modal
  const handleCloseModal = () => {
    multilingualSpeech.stop();
    setIsAltModalOpen(false);
    setAlternativesData(null);
    setActiveModalSlot(null);
    setActiveCurrentDish(null);
    setAlternativesError(null);
  };

  // Play / Stop Spoken Explanation for an Alternative
  const handleToggleAltAudio = (alt: MealAlternativeItem) => {
    const altId = `alt-${alt.dish_name}`;
    const spokenText =
      alt.spoken_explanation?.[currentLanguage] ||
      alt.substitution_reason?.[currentLanguage] ||
      alt.spoken_explanation?.en ||
      alt.substitution_reason?.en ||
      alt.liver_benefits;

    if (!spokenText) return;

    multilingualSpeech.togglePlay(altId, spokenText, currentLanguage);
  };

  // Pick Replacement Dish
  const handlePickReplacement = async (alt: MealAlternativeItem) => {
    if (!activeModalSlot || !activeCurrentDish || !mealPlan) return;
    setReplacingDish(alt.dish_name);
    try {
      const res = await nutritionAPI.replaceMeal({
        meal_slot: activeModalSlot,
        replaced_dish: activeCurrentDish,
        replacement_dish: alt.dish_name,
        log_to_diary: true,
      });
      if (res.success) {
        // Replace in meal plan state
        const updatedMeals = mealPlan.meals.map((m) =>
          m.meal_slot.toLowerCase() === activeModalSlot.toLowerCase()
            ? res.new_meal
            : m
        );
        setMealPlan({
          ...mealPlan,
          meals: updatedMeals,
          daily_totals: res.updated_daily_totals,
        });
        setToastMessage(t("nutrition.replacedSuccess"));
        setTimeout(() => {
          setToastMessage(null);
        }, 6000);
        handleCloseModal();
      }
    } catch (err: any) {
      alert(
        err.response?.data?.detail ||
          "Failed to replace meal. Please check connection."
      );
    } finally {
      setReplacingDish(null);
    }
  };

  // Sample Prompts for Voice Assistant in 3 Languages
  const mealPlanSamplePrompts: Record<SupportedLanguage, string[]> = {
    en: [
      "Replace breakfast",
      "Explain lunch",
      "Show total calories",
      "What is for dinner?",
    ],
    ta: [
      "காலை உணவு மாற்று",
      "மதிய உணவு விளக்கம்",
      "மொத்த கலோரிகள்",
      "இரவு உணவு என்ன?",
    ],
    hi: [
      "नाश्ता बदलो",
      "दोपहर का खाना समझाओ",
      "कुल कैलोरी बताओ",
      "रात का खाना क्या है?",
    ],
  };

  // Handle Voice Assistant Commands for Meal Plan
  const handleMealPlanVoiceCommand = async (
    transcriptText: string,
    lang: SupportedLanguage
  ): Promise<{ replyText: string; actionTaken?: string }> => {
    if (!mealPlan) {
      return {
        replyText:
          lang === "ta"
            ? "உணவுத் திட்டம் இன்னும் தயாராகவில்லை."
            : lang === "hi"
            ? "भोजन योजना अभी लोड नहीं हुई है।"
            : "Meal plan is not loaded yet.",
      };
    }

    const tLower = transcriptText.toLowerCase();

    // 1. Detect slot keywords
    const detectSlot = (): string | null => {
      if (
        tLower.includes("breakfast") ||
        tLower.includes("morning meal") ||
        tLower.includes("காலை") ||
        tLower.includes("காலை உணவு") ||
        tLower.includes("नाश्ता") ||
        tLower.includes("सुबह का नाश्ता")
      ) {
        return "breakfast";
      }
      if (
        tLower.includes("lunch") ||
        tLower.includes("noon") ||
        tLower.includes("மதிய") ||
        tLower.includes("மதிய உணவு") ||
        tLower.includes("दोपहर") ||
        tLower.includes("दोपहर का खाना")
      ) {
        return "lunch";
      }
      if (
        tLower.includes("dinner") ||
        tLower.includes("night") ||
        tLower.includes("இரவு") ||
        tLower.includes("இரவு உணவு") ||
        tLower.includes("रात") ||
        tLower.includes("रात का खाना")
      ) {
        return "dinner";
      }
      if (
        tLower.includes("snack") ||
        tLower.includes("tea") ||
        tLower.includes("சிற்றுண்டி") ||
        tLower.includes("ஸ்நாக்") ||
        tLower.includes("स्नैक")
      ) {
        return "evening_snack";
      }
      return null;
    };

    const targetSlot = detectSlot();

    // 2. Replacement / Alternative Command
    const isReplace =
      tLower.includes("replace") ||
      tLower.includes("substitute") ||
      tLower.includes("change") ||
      tLower.includes("alternative") ||
      tLower.includes("swap") ||
      tLower.includes("மாற்று") ||
      tLower.includes("மாத்து") ||
      tLower.includes("பதில்") ||
      tLower.includes("बदलो") ||
      tLower.includes("बदलना") ||
      tLower.includes("विकल्प");

    if (isReplace) {
      const matchedMeal = targetSlot
        ? mealPlan.meals.find((m) =>
            m.meal_slot.toLowerCase().includes(targetSlot)
          )
        : mealPlan.meals[0];

      if (matchedMeal) {
        handleOpenAlternatives(matchedMeal);
        const slotDisplay = matchedMeal.meal_slot;
        if (lang === "ta") {
          return {
            replyText: `${slotDisplay} உணவுக்கான ஆரோக்கியமான மாற்று உணவுப் பட்டியல் திறக்கப்பட்டுள்ளது. உங்களுக்கு ஏற்றதைத் தேர்ந்தெடுக்கவும்.`,
            actionTaken: `${slotDisplay} உணவு மாற்று திறக்கப்பட்டது`,
          };
        }
        if (lang === "hi") {
          return {
            replyText: `${slotDisplay} के लिए स्वस्थ विकल्प खोल दिए गए हैं। अपनी पसंद का भोजन चुनें।`,
            actionTaken: `${slotDisplay} के विकल्प प्रदर्शित किए गए`,
          };
        }
        return {
          replyText: `Opening liver-safe alternatives for ${slotDisplay}. You can select a replacement dish.`,
          actionTaken: `Opened alternatives for ${slotDisplay}`,
        };
      }
    }

    // 3. Calories / Macros Summary Command
    const isCalories =
      tLower.includes("calorie") ||
      tLower.includes("calories") ||
      tLower.includes("macro") ||
      tLower.includes("target") ||
      tLower.includes("protein") ||
      tLower.includes("fiber") ||
      tLower.includes("carbs") ||
      tLower.includes("கலோரி") ||
      tLower.includes("மொத்த") ||
      tLower.includes("புரதம்") ||
      tLower.includes("நார்ச்சத்து") ||
      tLower.includes("कैलोरी") ||
      tLower.includes("प्रोटीन") ||
      tLower.includes("फाइबर") ||
      tLower.includes("कुल");

    if (isCalories) {
      if (lang === "ta") {
        return {
          replyText: `உங்கள் தினசரி இலக்கு ${mealPlan.daily_target_calories} கலோரிகள். மாவுச்சத்து ${mealPlan.daily_totals.carbs_g} கிராம், புரதம் ${mealPlan.daily_totals.protein_g} கிராம், மற்றும் நார்ச்சத்து ${mealPlan.daily_totals.fiber_g} கிராம்.`,
          actionTaken: `தினசரி ஊட்டச்சத்து விவரம் காட்டப்பட்டது`,
        };
      }
      if (lang === "hi") {
        return {
          replyText: `आपका दैनिक लक्ष्य ${mealPlan.daily_target_calories} कैलोरी है। इसमें ${mealPlan.daily_totals.carbs_g} ग्राम कार्ब्स, ${mealPlan.daily_totals.protein_g} ग्राम प्रोटीन, और ${mealPlan.daily_totals.fiber_g} ग्राम फाइबर शामिल हैं।`,
          actionTaken: `दैनिक पोषण विवरण बताया गया`,
        };
      }
      return {
        replyText: `Your daily target is ${mealPlan.daily_target_calories} kcal. You have ${mealPlan.daily_totals.carbs_g}g carbs, ${mealPlan.daily_totals.protein_g}g protein, and ${mealPlan.daily_totals.fiber_g}g fiber.`,
        actionTaken: `Displayed daily calorie & macro targets`,
      };
    }

    // 4. Explanation / Why Suggested Command
    const isExplain =
      tLower.includes("explain") ||
      tLower.includes("why") ||
      tLower.includes("describe") ||
      tLower.includes("tell me") ||
      tLower.includes("what is") ||
      tLower.includes("விளக்கம்") ||
      tLower.includes("சொல்லு") ||
      tLower.includes("பற்றி") ||
      tLower.includes("ஏன்") ||
      tLower.includes("समझाओ") ||
      tLower.includes("बताओ") ||
      tLower.includes("क्यों") ||
      tLower.includes("क्या है");

    if (isExplain || targetSlot) {
      if (targetSlot) {
        const meal = mealPlan.meals.find((m) =>
          m.meal_slot.toLowerCase().includes(targetSlot)
        );
        if (meal) {
          const spoken =
            meal.spoken_explanation?.[lang] ||
            (lang === "en" ? meal.why_suggested : null) ||
            meal.why_suggested;
          return {
            replyText: `${meal.meal_slot}: ${meal.dish_name} (${meal.calories} kcal). ${spoken}`,
            actionTaken: `${meal.meal_slot} பற்றிய விளக்கம் வழங்கப்பட்டது`,
          };
        }
      }
      return {
        replyText: mealPlan.clinical_rationale,
        actionTaken: `மருத்துவ உணவு முறை விளக்கம் வழங்கப்பட்டது`,
      };
    }

    // Fallback: helpful guidance
    if (lang === "ta") {
      return {
        replyText: `"${transcriptText}" புரிந்துகொள்ளப்பட்டது. உங்கள் கல்லீரல் ஆரோக்கியத்திற்கான உணவுத் திட்டம் தயாராக உள்ளது. "காலை உணவு மாற்று" அல்லது "மொத்த கலோரிகள்" என்று கேட்கலாம்.`,
        actionTaken: `குரல் கட்டளை பதிவு செய்யப்பட்டது`,
      };
    }
    if (lang === "hi") {
      return {
        replyText: `"${transcriptText}" समझा गया। आप कह सकते हैं: "नाश्ता बदलो", "दोपहर का खाना समझाओ", या "कुल कैलोरी बताओ"।`,
        actionTaken: `आवाज कमांड प्राप्त हुई`,
      };
    }
    return {
      replyText: `Heard: "${transcriptText}". You can say "Replace breakfast", "Explain lunch", or "Show total calories".`,
      actionTaken: `Processed voice query`,
    };
  };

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
            {t("nutrition.mealPlanTitle")}
          </h1>
          <p className="mt-1 text-sm text-gray-600">
            {t("nutrition.mealPlanSubtitle")}
          </p>
        </div>
        <Link href="/nutrition/diary" className="btn-primary text-sm">
          {t("nutrition.diaryTitle")}
        </Link>
      </div>

      {/* Clinical Rationale Banner */}
      <div className="card bg-primary-50/70 border-primary-200 space-y-2">
        <div className="flex items-center gap-2">
          <span className="text-xl">🩺</span>
          <h3 className="font-bold text-primary-900 text-sm uppercase tracking-wider">
            {t("nutrition.rationaleTitle")}
          </h3>
        </div>
        <p className="text-sm text-primary-950 leading-relaxed">
          {mealPlan.clinical_rationale}
        </p>
      </div>

      {/* Daily Targets Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
        <div className="card p-4 text-center bg-white">
          <span className="text-xs text-gray-500 font-semibold block">
            {t("nutrition.targetCalories")}
          </span>
          <span className="text-2xl font-extrabold text-primary-700">
            {mealPlan.daily_target_calories}
          </span>
          <span className="text-[10px] text-gray-400 block">kcal/day</span>
        </div>
        <div className="card p-4 text-center bg-white">
          <span className="text-xs text-gray-500 font-semibold block">
            {t("nutrition.carbs")}
          </span>
          <span className="text-2xl font-bold text-gray-800">
            {mealPlan.daily_totals.carbs_g}g
          </span>
        </div>
        <div className="card p-4 text-center bg-white">
          <span className="text-xs text-gray-500 font-semibold block">
            {t("nutrition.protein")}
          </span>
          <span className="text-2xl font-bold text-gray-800">
            {mealPlan.daily_totals.protein_g}g
          </span>
        </div>
        <div className="card p-4 text-center bg-white">
          <span className="text-xs text-gray-500 font-semibold block">
            {t("nutrition.fat")}
          </span>
          <span className="text-2xl font-bold text-gray-800">
            {mealPlan.daily_totals.fat_g}g
          </span>
        </div>
        <div className="card p-4 text-center bg-green-50 border-green-200">
          <span className="text-xs text-green-800 font-semibold block">
            {t("nutrition.fiber")}
          </span>
          <span className="text-2xl font-bold text-green-900">
            {mealPlan.daily_totals.fiber_g}g
          </span>
          <span className="text-[10px] text-green-700">
            High Hepatic Clearance
          </span>
        </div>
      </div>

      {/* Multilingual Voice Assistant */}
      <FeatureVoiceAssistant
        featureName="Daily Meal Plan"
        featureDescription="Hands-free voice control in English, Tamil, and Hindi. Change meals, hear explanations, or query nutrition targets."
        samplePrompts={mealPlanSamplePrompts}
        onExecuteCommand={handleMealPlanVoiceCommand}
      />

      {/* Section Language Selector */}
      <SectionLanguageSelector sectionTitle={t("nutrition.sequenceTitle", "Today's Recommended Meal Sequence")} />

      {/* Sequential Playlist Reader & Fallback Notice */}
      <div className="card bg-gradient-to-r from-primary-50/90 via-primary-50/40 to-white border border-primary-200 p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="text-2xl">🎙️</span>
            <div>
              <h3 className="text-sm font-bold text-primary-950">
                {currentLanguage === "ta"
                  ? "முழு நாள் உணவு வரிசையை தொடர்ச்சியாக கேட்க (வரிசையாக)"
                  : currentLanguage === "hi"
                  ? "पूरे दिन का भोजन क्रम सुनें (क्रमबद्ध)"
                  : "Read Full Day Meal Sequence (Item-by-Item)"}
              </h3>
              <p className="text-xs text-primary-800">
                {currentLanguage === "ta"
                  ? "வயதானவர்கள் எளிதாக பின்பற்ற ஒவ்வொரு உணவுக்கும் இடையே 1.4 நொடிகள் இடைவெளி தரப்படுகிறது."
                  : currentLanguage === "hi"
                  ? "आसानी से समझने के लिए प्रत्येक भोजन के बीच 1.4 सेकंड का विराम दिया जाता है।"
                  : "Reads Meal 1, Meal 2 with gentle pauses (1.4s) between items for clarity."}
              </p>
            </div>
          </div>

          {/* Sequential Playlist Controls */}
          <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
            {speechState.activeId === "sequence-meals" || speechState.sequenceId === "sequence-meals" ? (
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
                    ? "முழு உணவுப் பட்டியலையும் கேள்"
                    : currentLanguage === "hi"
                    ? "पूरा भोजन क्रम सुनें"
                    : "Read Full Day Meal Plan"}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Active Sequence Progress Badge */}
        {(speechState.activeId === "sequence-meals" || speechState.sequenceId === "sequence-meals") && (
          <div className="flex items-center gap-2 pt-2 border-t border-primary-200/60 text-xs">
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-primary-600 animate-ping" />
            <span className="font-semibold text-primary-900">
              {currentLanguage === "ta"
                ? `ஒலிபரப்பப்படுகிறது: உணவு ${(speechState.sequenceIndex ?? 0) + 1} / ${speechState.sequenceTotal ?? mealPlan.meals.length}`
                : currentLanguage === "hi"
                ? `चल रहा है: भोजन ${(speechState.sequenceIndex ?? 0) + 1} / ${speechState.sequenceTotal ?? mealPlan.meals.length}`
                : `Playing: Meal ${(speechState.sequenceIndex ?? 0) + 1} of ${speechState.sequenceTotal ?? mealPlan.meals.length}`}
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

      {/* Meals Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900">
            {t("nutrition.sequenceTitle", "Today's Recommended Meal Sequence")}
          </h2>
          <div className="flex items-center gap-1.5 text-xs text-gray-500 bg-gray-50 px-3 py-1.5 rounded-full border border-gray-200">
            <span>🔊</span>
            <span>Click speaker on any meal card to listen in your language</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {mealPlan.meals.map((meal) => {
            const mealId = `meal-${meal.meal_slot}`;
            const isThisMealActive = speechState.activeId === mealId;
            const isPlaying = isThisMealActive && speechState.status === "playing";
            const isPaused = isThisMealActive && speechState.status === "paused";
            const isLoading = isThisMealActive && speechState.status === "loading";

            const translatedSlot = getTranslatedMealSlot(meal.meal_slot, currentLanguage);
            const translatedTime = getTranslatedTiming(meal.time_window, currentLanguage);
            const translatedDish = getTranslatedDishName(meal.dish_name, currentLanguage);
            const translatedServing = getTranslatedServing(meal.serving, currentLanguage);
            const plainExplanation =
              meal.spoken_explanation?.[currentLanguage] ||
              (currentLanguage === "en"
                ? meal.why_suggested
                : getCachedTranslation(meal.why_suggested, currentLanguage)) ||
              meal.why_suggested;

            return (
              <div
                key={meal.meal_slot}
                className={`card flex flex-col justify-between space-y-4 hover:shadow-lg transition-all border-l-4 ${
                  isPlaying
                    ? "border-l-primary-600 ring-2 ring-primary-500 bg-primary-50/20 shadow-md"
                    : isPaused
                    ? "border-l-amber-500 ring-2 ring-amber-300 bg-amber-50/20"
                    : "border-l-primary-600 bg-white"
                }`}
              >
                <div>
                  {/* Top Bar: Slot + Time Window + Audio Control Buttons */}
                  <div className="flex items-center justify-between gap-2 border-b border-gray-100 pb-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-primary-700 bg-primary-50 px-2 py-0.5 rounded">
                        {translatedSlot}
                      </span>
                      <span className="text-xs font-medium text-gray-500">
                        🕒 {translatedTime}
                      </span>
                    </div>

                    {/* Audio Controls (Play, Pause, Resume, Stop) */}
                    <div className="flex items-center gap-1.5">
                      {isPlaying ? (
                        <>
                          <button
                            type="button"
                            onClick={() => multilingualSpeech.pause()}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-full bg-amber-500 text-white shadow-sm hover:bg-amber-600 transition-all"
                            title="Pause"
                            aria-label={`Pause audio for ${translatedDish}`}
                          >
                            <span>⏸️</span>
                            <span>{t("common.pause", "Pause")}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => multilingualSpeech.stop()}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-full bg-gray-200 text-gray-800 hover:bg-gray-300 transition-all"
                            title="Stop"
                            aria-label={`Stop audio for ${translatedDish}`}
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
                            aria-label={`Resume audio for ${translatedDish}`}
                          >
                            <span>▶️</span>
                            <span>{t("common.resume", "Resume")}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => multilingualSpeech.stop()}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-full bg-gray-200 text-gray-800 hover:bg-gray-300 transition-all"
                            title="Stop"
                            aria-label={`Stop audio for ${translatedDish}`}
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
                          onClick={() => handleToggleMealAudio(meal)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-full transition-all shadow-sm bg-primary-50 hover:bg-primary-100 text-primary-700 border border-primary-200 active:scale-95"
                          title="Listen in chosen language"
                          aria-label={`Listen to spoken explanation for ${translatedDish}`}
                        >
                          <span className="text-sm">🔊</span>
                          <span>{t("nutrition.listenExplanation", "Listen")}</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Meal Item Content: Image + Details */}
                  <div className="flex flex-col sm:flex-row gap-4 mt-4 items-start">
                    {/* Representative Food Image */}
                    <div className="relative w-full sm:w-36 sm:h-36 h-48 rounded-xl overflow-hidden shrink-0 border border-gray-200 shadow-inner bg-gray-50 flex items-center justify-center">
                      {!imgErrorMap[meal.meal_slot] ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={
                            meal.image_url ||
                            "/images/food/oatmeal_berries_walnuts.jpg"
                          }
                          alt={translatedDish}
                          className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                          onError={() => {
                            setImgErrorMap((prev) => ({
                              ...prev,
                              [meal.meal_slot]: true,
                            }));
                          }}
                        />
                      ) : (
                        <div className="flex flex-col items-center justify-center text-center p-2">
                          <span className="text-4xl">🥗</span>
                          <span className="text-[10px] text-gray-500 mt-1 font-medium">
                            {translatedDish}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Dish Information */}
                    <div className="flex-1 min-w-0 space-y-2">
                      <h3 className="text-lg font-bold text-gray-900 leading-tight">
                        {translatedDish}
                      </h3>

                      <p className="text-xs text-gray-600">
                        {t("nutrition.servingSize", "Serving Size")}:{" "}
                        <strong className="text-gray-800">{translatedServing}</strong>
                      </p>

                      {/* Macronutrients breakdown */}
                      <div className="grid grid-cols-5 gap-1 text-center text-xs p-2 bg-gray-50 rounded-lg border border-gray-100">
                        <div>
                          <span className="text-[10px] text-gray-400 block">
                            {t("nutrition.energy", "Energy")}
                          </span>
                          <span className="font-bold text-gray-800">
                            {meal.calories} kcal
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-gray-400 block">
                            {t("nutrition.carbs", "Carbs")}
                          </span>
                          <span className="font-semibold text-gray-700">
                            {meal.macros.carbs_g}g
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-gray-400 block">
                            {t("nutrition.protein", "Protein")}
                          </span>
                          <span className="font-semibold text-gray-700">
                            {meal.macros.protein_g}g
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-gray-400 block">
                            {t("nutrition.fat", "Fat")}
                          </span>
                          <span className="font-semibold text-gray-700">
                            {meal.macros.fat_g}g
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-gray-400 block">
                            {t("nutrition.fiber", "Fiber")}
                          </span>
                          <span className="font-bold text-green-700">
                            {meal.macros.fiber_g}g
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Plain-Language Spoken Explanation & Rationale */}
                <div
                  className={`border rounded-lg p-3 transition-colors ${
                    isPlaying
                      ? "bg-primary-50/90 border-primary-300 ring-1 ring-primary-300"
                      : isPaused
                      ? "bg-amber-50/80 border-amber-200"
                      : "bg-primary-50/40 border-primary-100"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] uppercase font-bold text-primary-800 flex items-center gap-1">
                      {isPlaying ? (
                        <>
                          <span className="inline-block w-2 h-2 rounded-full bg-primary-600 animate-ping" />
                          🎙️ {t("nutrition.playingAudio", "Speaking...")}
                        </>
                      ) : isPaused ? (
                        <>
                          <span className="inline-block w-2 h-2 rounded-full bg-amber-500" />
                          ⏸️ {t("common.paused", "Paused")}
                        </>
                      ) : (
                        <>
                          💡 {t("nutrition.spokenWhyHeader", "Voice Explanation")}
                        </>
                      )}
                    </span>
                    {(isPlaying || isPaused) && (
                      <span className="text-[10px] font-semibold text-primary-700 bg-primary-100 px-2 py-0.5 rounded-full">
                        {currentLanguage.toUpperCase()} Audio
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-primary-950 leading-relaxed font-medium">
                    {plainExplanation}
                  </p>
                </div>

                {/* Food Substitution / Alternatives Trigger */}
                <div className="pt-2 border-t border-gray-100 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => handleOpenAlternatives(meal)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary-700 hover:text-primary-800 bg-primary-50 hover:bg-primary-100 px-3 py-1.5 rounded-lg border border-primary-200 transition-all shadow-sm active:scale-95"
                    aria-label={`See alternatives for ${translatedDish}`}
                  >
                    <span>🔄</span>
                    <span>
                      {t("nutrition.seeAlternatives", "Not available? See alternatives")}
                    </span>
                  </button>
                  <span className="text-[11px] text-gray-500">
                    2-3 tailored swaps
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Alternatives Modal */}
      {isAltModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/60 backdrop-blur-sm overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="alt-modal-title"
        >
          <div className="relative w-full max-w-3xl bg-white rounded-2xl shadow-2xl border border-gray-100 max-h-[92vh] flex flex-col overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="flex items-start justify-between p-5 border-b border-gray-100 bg-gradient-to-r from-primary-50/60 to-white">
              <div>
                <h3
                  id="alt-modal-title"
                  className="text-xl font-bold text-gray-900 flex items-center gap-2"
                >
                  <span>🔄</span>
                  <span>{t("nutrition.alternativesTitle", "Nutritionally Matched Alternatives")}</span>
                </h3>
                <p className="mt-1 text-xs text-gray-600">
                  <span className="font-semibold text-gray-700">
                    {t("nutrition.currentMeal", "Current Meal:")}{" "}
                  </span>
                  <span className="text-primary-700 font-medium">{activeCurrentDish}</span>{" "}
                  <span className="text-gray-400">({activeModalSlot})</span>
                </p>
              </div>
              <button
                type="button"
                onClick={handleCloseModal}
                className="text-gray-400 hover:text-gray-700 p-1.5 rounded-lg hover:bg-gray-100 transition-colors text-lg leading-none"
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 overflow-y-auto space-y-4 flex-1">
              {/* Profile Constraints Applied Banner */}
              {alternativesData?.patient_constraints_applied && (
                <div className="p-3 bg-blue-50/80 border border-blue-200 rounded-xl space-y-1.5 text-xs">
                  <div className="flex items-center gap-1.5 font-bold text-blue-900 uppercase tracking-wider text-[11px]">
                    <span>🛡️</span>
                    <span>{t("nutrition.constraintsApplied", "Profile Constraints Applied:")}</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {alternativesData.patient_constraints_applied.diet_type && (
                      <span className="inline-flex items-center gap-1 bg-white px-2.5 py-0.5 rounded-full border border-blue-200 text-blue-800 font-medium">
                        🌱 Diet: {alternativesData.patient_constraints_applied.diet_type}
                      </span>
                    )}
                    {alternativesData.patient_constraints_applied.food_allergies && (
                      <span className="inline-flex items-center gap-1 bg-amber-100 px-2.5 py-0.5 rounded-full border border-amber-300 text-amber-900 font-medium">
                        ⚠️ Allergy: {alternativesData.patient_constraints_applied.food_allergies}
                      </span>
                    )}
                    {alternativesData.patient_constraints_applied.doctor_restrictions && (
                      <span className="inline-flex items-center gap-1 bg-purple-100 px-2.5 py-0.5 rounded-full border border-purple-300 text-purple-900 font-medium">
                        🩺 Restriction: {alternativesData.patient_constraints_applied.doctor_restrictions}
                      </span>
                    )}
                    {alternativesData.patient_constraints_applied.food_dislikes &&
                      alternativesData.patient_constraints_applied.food_dislikes.length > 0 && (
                        <span className="inline-flex items-center gap-1 bg-gray-100 px-2.5 py-0.5 rounded-full border border-gray-300 text-gray-700 font-medium">
                          🚫 Dislikes: {alternativesData.patient_constraints_applied.food_dislikes.join(", ")}
                        </span>
                      )}
                  </div>
                </div>
              )}

              {/* Subtitle */}
              <p className="text-xs text-gray-500">
                {t(
                  "nutrition.alternativesSubtitle",
                  "Options respecting your dietary profile, cuisine, and allergy restrictions:"
                )}
              </p>

              {/* Fallback Notice in modal */}
              {speechState.usingFallback && speechState.fallbackMessage && (
                <div className="text-xs text-amber-800 bg-amber-50 p-2.5 rounded-lg border border-amber-200 flex items-center gap-1.5">
                  <span>📢</span>
                  <span>{speechState.fallbackMessage}</span>
                </div>
              )}

              {/* Loading State */}
              {loadingAlternatives && (
                <div className="py-12 flex flex-col items-center justify-center space-y-3">
                  <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
                  <p className="text-xs text-gray-600 font-medium">
                    {t(
                      "nutrition.loadingAlternatives",
                      "Finding clinically matched alternatives..."
                    )}
                  </p>
                </div>
              )}

              {/* Error State */}
              {alternativesError && !loadingAlternatives && (
                <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-center space-y-2">
                  <p className="text-xs text-red-800 font-medium">{alternativesError}</p>
                  <button
                    type="button"
                    onClick={() => {
                      if (activeModalSlot && activeCurrentDish) {
                        handleOpenAlternatives({
                          meal_slot: activeModalSlot,
                          dish_name: activeCurrentDish,
                          time_window: "",
                          serving: "",
                          calories: 0,
                          macros: { carbs_g: 0, protein_g: 0, fat_g: 0, fiber_g: 0 },
                          why_suggested: "",
                        });
                      }
                    }}
                    className="btn-primary text-xs py-1 px-3"
                  >
                    Retry
                  </button>
                </div>
              )}

              {/* Empty State */}
              {!loadingAlternatives &&
                !alternativesError &&
                alternativesData &&
                alternativesData.alternatives.length === 0 && (
                  <div className="py-8 text-center text-gray-500 text-xs">
                    {t(
                      "nutrition.noAlternativesFound",
                      "No alternative matches found for these exact constraints."
                    )}
                  </div>
                )}

              {/* Alternatives List */}
              {!loadingAlternatives &&
                !alternativesError &&
                alternativesData &&
                alternativesData.alternatives.map((alt) => {
                  const altId = `alt-${alt.dish_name}`;
                  const isPlayingAlt = speechState.activeId === altId && speechState.status === "playing";
                  const isPausedAlt = speechState.activeId === altId && speechState.status === "paused";
                  const translatedAltDish = getTranslatedDishName(alt.dish_name, currentLanguage);
                  const translatedAltServing = getTranslatedServing(alt.serving, currentLanguage);
                  const substitutionReason =
                    alt.substitution_reason?.[currentLanguage] ||
                    alt.substitution_reason?.en ||
                    alt.liver_benefits;

                  return (
                    <div
                      key={alt.dish_name}
                      className={`card p-4 flex flex-col gap-4 border rounded-xl transition-all ${
                        isPlayingAlt
                          ? "border-primary-500 ring-2 ring-primary-300 bg-primary-50/20 shadow-md"
                          : isPausedAlt
                          ? "border-amber-500 ring-2 ring-amber-300 bg-amber-50/20"
                          : "border-gray-200 hover:border-gray-300 bg-white"
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row gap-4 items-start">
                        {/* Food Image */}
                        <div className="relative w-full sm:w-28 sm:h-28 h-40 rounded-xl overflow-hidden shrink-0 border border-gray-200 shadow-inner bg-gray-50 flex items-center justify-center">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={alt.image_url || "/images/food/oatmeal_berries_walnuts.jpg"}
                            alt={translatedAltDish}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              (e.currentTarget as HTMLElement).style.display = "none";
                            }}
                          />
                        </div>

                        {/* Details */}
                        <div className="flex-1 min-w-0 space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h4 className="text-base font-bold text-gray-900 leading-snug">
                                {translatedAltDish}
                              </h4>
                              <p className="text-xs text-gray-500 mt-0.5">
                                {t("nutrition.servingSize", "Serving Size")}:{" "}
                                <strong className="text-gray-700">{translatedAltServing}</strong>
                              </p>
                            </div>

                            {/* Voice Explanation Controls */}
                            <div className="flex items-center gap-1.5 shrink-0">
                              {isPlayingAlt ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => multilingualSpeech.pause()}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-full bg-amber-500 text-white shadow-sm hover:bg-amber-600 transition-all"
                                    title="Pause"
                                  >
                                    <span>⏸️</span>
                                    <span>{t("common.pause", "Pause")}</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => multilingualSpeech.stop()}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-full bg-gray-200 text-gray-800 hover:bg-gray-300 transition-all"
                                    title="Stop"
                                  >
                                    <span>⏹️</span>
                                    <span>{t("common.stop", "Stop")}</span>
                                  </button>
                                </>
                              ) : isPausedAlt ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => multilingualSpeech.resume()}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-full bg-green-600 text-white shadow-sm hover:bg-green-700 transition-all"
                                    title="Resume"
                                  >
                                    <span>▶️</span>
                                    <span>{t("common.resume", "Resume")}</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => multilingualSpeech.stop()}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-full bg-gray-200 text-gray-800 hover:bg-gray-300 transition-all"
                                    title="Stop"
                                  >
                                    <span>⏹️</span>
                                    <span>{t("common.stop", "Stop")}</span>
                                  </button>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleToggleAltAudio(alt)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-full transition-all bg-primary-50 hover:bg-primary-100 text-primary-700 border border-primary-200 active:scale-95 shadow-sm"
                                  title="Listen in chosen language"
                                  aria-label={`Listen to spoken explanation for ${translatedAltDish}`}
                                >
                                  <span>🔊</span>
                                  <span>{t("nutrition.listenExplanation", "Listen")}</span>
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Nutrition Macro Pills & Comparison */}
                          <div className="flex flex-wrap items-center gap-2 text-xs pt-1">
                            <span className="font-bold text-gray-800 bg-gray-100 px-2 py-0.5 rounded">
                              {alt.calories} kcal
                            </span>
                            <span className="text-gray-600 bg-gray-50 px-2 py-0.5 rounded border border-gray-100">
                              {alt.macros.protein_g}g {t("nutrition.protein", "Protein")}
                            </span>
                            <span className="text-gray-600 bg-gray-50 px-2 py-0.5 rounded border border-gray-100">
                              {alt.macros.fiber_g}g {t("nutrition.fiber", "Fiber")}
                            </span>

                            {/* Comparison Deltas */}
                            {alt.nutritional_comparison && (
                              <span
                                className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                                  alt.nutritional_comparison.calorie_delta > 0
                                    ? "bg-amber-100 text-amber-800"
                                    : "bg-green-100 text-green-800"
                                }`}
                              >
                                {alt.nutritional_comparison.calorie_delta >= 0 ? "+" : ""}
                                {alt.nutritional_comparison.calorie_delta} kcal
                              </span>
                            )}
                          </div>

                          {/* Summary delta text */}
                          {alt.nutritional_comparison?.summary && (
                            <p className="text-[11px] text-gray-500 italic">
                              {alt.nutritional_comparison.summary}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Plain-Language Clinical Substitution Reason */}
                      <div className="bg-primary-50/40 border border-primary-100 rounded-lg p-3 text-xs space-y-1">
                        <span className="font-bold text-primary-900 flex items-center gap-1 text-[11px] uppercase tracking-wider">
                          💡 {t("nutrition.whyGoodSubstitute", "Why this is a suitable substitute:")}
                        </span>
                        <p className="text-primary-950 leading-relaxed font-medium">
                          {substitutionReason}
                        </p>
                      </div>

                      {/* Action: Pick Replacement */}
                      <button
                        type="button"
                        onClick={() => handlePickReplacement(alt)}
                        disabled={replacingDish !== null}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-xl bg-primary-600 hover:bg-primary-700 text-white shadow-sm transition-all disabled:opacity-50 active:scale-[0.99]"
                      >
                        {replacingDish === alt.dish_name ? (
                          <>
                            <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            <span>{t("nutrition.replacing", "Replacing...")}</span>
                          </>
                        ) : (
                          <>
                            <span>✓</span>
                            <span>
                              {t("nutrition.selectAlternative", "Pick this replacement")}
                            </span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-gray-100 bg-gray-50 flex justify-end">
              <button
                type="button"
                onClick={handleCloseModal}
                className="px-4 py-2 text-xs font-semibold text-gray-700 hover:text-gray-900 bg-white hover:bg-gray-100 border border-gray-300 rounded-lg shadow-sm transition-colors"
              >
                {t("nutrition.close", "Close")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Success Toast */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 bg-green-600 text-white px-5 py-3.5 rounded-xl shadow-2xl animate-in slide-in-from-bottom-5 text-sm font-medium">
          <span className="text-lg">✅</span>
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="ml-2 text-white/80 hover:text-white font-bold p-1 leading-none"
            aria-label="Dismiss toast"
          >
            ✕
          </button>
        </div>
      )}

      {/* Educational Disclaimer */}
      <div className="rounded-lg bg-amber-50 p-4 border border-amber-200 text-xs text-amber-900">
        <strong>Educational Guidance: </strong> LiverCare AI meal suggestions are designed for lifestyle education and liver health support. They do not claim to treat, cure, or diagnose liver diseases. Always consult your dietitian or clinician.
      </div>
    </div>
  );
}
