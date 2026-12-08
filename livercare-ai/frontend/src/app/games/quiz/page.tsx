"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { gamificationAPI, QuizScoreResult } from "@/lib/api";
import XPWidget from "@/components/XPWidget";
import {
  QUIZ_QUESTIONS_MASTER,
  QUIZ_UI_TEXT,
  QuizLanguage,
  QuizQuestionItem,
} from "@/locales/liverQuizData";

// Helper function to shuffle an array (Fisher-Yates)
function shuffleArray<T>(array: T[]): T[] {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export default function LiverQuizPage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const router = useRouter();

  // 1. Language state: English, Tamil, Hindi
  const [lang, setLang] = useState<QuizLanguage>("en");

  // Read language preference from localStorage
  useEffect(() => {
    try {
      const savedLang = localStorage.getItem("liverQuiz_lang");
      if (savedLang === "en" || savedLang === "ta" || savedLang === "hi") {
        setLang(savedLang);
      }
    } catch {
      // ignore
    }
  }, []);

  const handleLanguageChange = (newLang: QuizLanguage) => {
    setLang(newLang);
    try {
      localStorage.setItem("liverQuiz_lang", newLang);
    } catch {
      // ignore
    }
  };

  const t = QUIZ_UI_TEXT[lang];

  // 2. Shuffled questions and shuffled option order per question
  const [shuffledQuestionIds, setShuffledQuestionIds] = useState<number[]>([]);
  const [shuffledOptionIdsByQId, setShuffledOptionIdsByQId] = useState<
    Record<number, string[]>
  >({});

  // 3. Quiz progress and answers state
  const [currentIndex, setCurrentIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<Record<number, string>>({}); // questionId -> optionId or "timeout"
  const [answered, setAnswered] = useState(false);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);

  // 4. Streak Counter
  const [currentStreak, setCurrentStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);

  // 5. Timer state (Optional 20-second timer per question with toggle)
  const [timerEnabled, setTimerEnabled] = useState(true);
  const [timeLeft, setTimeLeft] = useState(20);
  const [isTimeOut, setIsTimeOut] = useState(false);

  // 6. Completion, Review, and Backend XP states
  const [quizFinished, setQuizFinished] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [quizResult, setQuizResult] = useState<QuizScoreResult | null>(null);
  const [refreshWidget, setRefreshWidget] = useState(0);
  const [showReview, setShowReview] = useState(false);

  // Initialize and shuffle quiz attempt
  const initQuiz = useCallback(() => {
    // 1. Shuffle question order
    const qIds = shuffleArray(QUIZ_QUESTIONS_MASTER.map((q) => q.id));
    setShuffledQuestionIds(qIds);

    // 2. Shuffle option order for each question
    const optMap: Record<number, string[]> = {};
    QUIZ_QUESTIONS_MASTER.forEach((q) => {
      optMap[q.id] = shuffleArray(q.options.map((opt) => opt.id));
    });
    setShuffledOptionIdsByQId(optMap);

    // 3. Reset all variables
    setCurrentIndex(0);
    setUserAnswers({});
    setAnswered(false);
    setSelectedOptionId(null);
    setCurrentStreak(0);
    setMaxStreak(0);
    setTimeLeft(20);
    setIsTimeOut(false);
    setQuizFinished(false);
    setShowReview(false);
    setQuizResult(null);
  }, []);

  // Initial load
  useEffect(() => {
    initQuiz();
  }, [initQuiz]);

  // Current question lookup
  const currentQId = shuffledQuestionIds[currentIndex];
  const currentQ: QuizQuestionItem | undefined = useMemo(() => {
    return QUIZ_QUESTIONS_MASTER.find((q) => q.id === currentQId);
  }, [currentQId]);

  // Ordered options for current question
  const currentOptionIds = useMemo(() => {
    if (!currentQ) return [];
    return shuffledOptionIdsByQId[currentQ.id] || currentQ.options.map((o) => o.id);
  }, [currentQ, shuffledOptionIdsByQId]);

  // Calculate current score
  const score = useMemo(() => {
    let s = 0;
    Object.entries(userAnswers).forEach(([qIdStr, optId]) => {
      const q = QUIZ_QUESTIONS_MASTER.find((item) => item.id === Number(qIdStr));
      if (q && q.correctOptionId === optId) {
        s++;
      }
    });
    return s;
  }, [userAnswers]);

  // 20-second countdown timer effect
  useEffect(() => {
    if (!timerEnabled || answered || quizFinished || !currentQ) return;

    if (timeLeft <= 0) {
      // Time is up! Lock options as unanswered/timeout
      setIsTimeOut(true);
      setAnswered(true);
      setUserAnswers((prev) => ({ ...prev, [currentQ.id]: "timeout" }));
      setCurrentStreak(0);
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [timerEnabled, answered, quizFinished, timeLeft, currentQ]);

  // Option selection handler
  const handleSelectOption = (optionId: string) => {
    if (answered || !currentQ) return;

    setSelectedOptionId(optionId);
    setAnswered(true);
    setIsTimeOut(false);
    setUserAnswers((prev) => ({ ...prev, [currentQ.id]: optionId }));

    const isCorrect = optionId === currentQ.correctOptionId;
    if (isCorrect) {
      setCurrentStreak((prev) => {
        const next = prev + 1;
        setMaxStreak((oldMax) => Math.max(oldMax, next));
        return next;
      });
    } else {
      setCurrentStreak(0);
    }
  };

  // Move to next question or finish
  const handleNext = async () => {
    if (currentIndex + 1 < shuffledQuestionIds.length) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOptionId(null);
      setAnswered(false);
      setIsTimeOut(false);
      setTimeLeft(20);
    } else {
      // Quiz finished - calculate final score and record XP
      const totalQuestions = shuffledQuestionIds.length;
      let finalScore = 0;
      Object.entries(userAnswers).forEach(([qIdStr, optId]) => {
        const q = QUIZ_QUESTIONS_MASTER.find((item) => item.id === Number(qIdStr));
        if (q && q.correctOptionId === optId) {
          finalScore++;
        }
      });

      setSubmitting(true);
      try {
        const res = await gamificationAPI.scoreQuiz(finalScore, totalQuestions);
        setQuizResult(res);
        setRefreshWidget((prev) => prev + 1);
      } catch (err) {
        console.error("Failed to post quiz XP score:", err);
      } finally {
        setSubmitting(false);
        setQuizFinished(true);
      }
    }
  };

  // Font family selector for authentic Tamil and Devanagari rendering
  const fontFamilyStyle =
    lang === "ta"
      ? {
          fontFamily:
            "'Noto Sans Tamil', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        }
      : lang === "hi"
      ? {
          fontFamily:
            "'Noto Sans Devanagari', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        }
      : {
          fontFamily: "inherit",
        };

  if (authLoading) {
    return (
      <div className="flex min-h-[80vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
      </div>
    );
  }

  const totalQuestions = shuffledQuestionIds.length || 10;
  const progressPercent = Math.round(
    ((currentIndex + (answered ? 1 : 0)) / totalQuestions) * 100
  );

  return (
    <div
      style={fontFamilyStyle}
      className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8 space-y-6 transition-all"
    >
      {/* Webfont loader for Noto Sans Tamil & Devanagari */}
      {/* eslint-disable-next-line @next/next/no-page-custom-font */}
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;500;600;700&family=Noto+Sans+Tamil:wght@400;500;600;700&display=swap"
      />

      {/* Dynamic XP Status Widget */}
      <XPWidget refreshTrigger={refreshWidget} />

      {/* TOP HEADER: Title, Back Button, and 3-Button Language Switcher */}
      <div className="card border-l-4 border-l-primary-600 p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-gray-100 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-2xl">🧠</span>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-primary-100 text-primary-800 tracking-wide uppercase">
                {t.badge}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-gray-900 mt-1 tracking-tight">
              {t.title}
            </h1>
            <p className="text-xs sm:text-sm text-gray-600 mt-1 max-w-xl">
              {t.subtitle}
            </p>
          </div>

          <div className="flex items-center gap-3 self-stretch sm:self-auto justify-between sm:justify-end">
            <Link href="/games" className="btn-secondary text-xs shrink-0">
              {t.allGamesLink}
            </Link>

            {/* 3-Button Language Switcher (English | தமிழ் | हिन्दी) */}
            <div className="bg-gray-100 p-1 rounded-xl border border-gray-200 flex items-center gap-1">
              <button
                type="button"
                onClick={() => handleLanguageChange("en")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  lang === "en"
                    ? "bg-white text-primary-700 shadow-xs border border-gray-200"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => handleLanguageChange("ta")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  lang === "ta"
                    ? "bg-white text-primary-700 shadow-xs border border-gray-200"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                தமிழ்
              </button>
              <button
                type="button"
                onClick={() => handleLanguageChange("hi")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  lang === "hi"
                    ? "bg-white text-primary-700 shadow-xs border border-gray-200"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                हिन्दी
              </button>
            </div>
          </div>
        </div>

        {/* STATUS BAR: Progress, Streak Counter, and 20s Timer Toggle */}
        {!quizFinished && (
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs pt-1">
            {/* Progress Text */}
            <div className="flex items-center gap-2 font-bold text-gray-700">
              <span className="bg-primary-50 text-primary-800 px-2.5 py-1 rounded-md border border-primary-100">
                {t.questionProgress} {currentIndex + 1} / {totalQuestions}
              </span>
              <span className="text-gray-400">|</span>
              <span className="text-emerald-700 font-semibold">
                ✓ {score} {lang === "ta" ? "சரி" : lang === "hi" ? "सही" : "Correct"}
              </span>
            </div>

            <div className="flex items-center gap-3">
              {/* Streak Counter */}
              <div
                className={`flex items-center gap-1.5 px-3 py-1 rounded-full font-bold transition-all ${
                  currentStreak >= 2
                    ? "bg-amber-100 text-amber-900 border border-amber-300 animate-pulse"
                    : "bg-gray-100 text-gray-600 border border-gray-200"
                }`}
                title={`Max streak this run: ${maxStreak}`}
              >
                <span>🔥</span>
                <span>
                  {t.streakLabel}: {currentStreak}
                </span>
                {maxStreak > 0 && (
                  <span className="text-[10px] opacity-75 font-normal ml-1">
                    ({t.bestStreakLabel}: {maxStreak})
                  </span>
                )}
              </div>

              {/* 20-Second Timer Toggle & Countdown */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setTimerEnabled((prev) => !prev);
                    if (!timerEnabled) setTimeLeft(20);
                  }}
                  className={`px-2.5 py-1 rounded-lg font-bold text-xs flex items-center gap-1 border transition-all ${
                    timerEnabled
                      ? "bg-blue-50 text-blue-800 border-blue-200 hover:bg-blue-100"
                      : "bg-gray-100 text-gray-500 border-gray-300 hover:bg-gray-200"
                  }`}
                  title="Toggle 20-second timer"
                >
                  <span>⏱️</span>
                  <span>{t.timerLabel}:</span>
                  <span className="uppercase underline">
                    {timerEnabled ? t.timerOn : t.timerOff}
                  </span>
                </button>

                {timerEnabled && (
                  <span
                    className={`font-mono font-black px-2 py-0.5 rounded-md border text-xs ${
                      timeLeft <= 5
                        ? "bg-red-100 text-red-700 border-red-300 animate-bounce"
                        : timeLeft <= 10
                        ? "bg-amber-100 text-amber-800 border-amber-300"
                        : "bg-gray-100 text-gray-700 border-gray-200"
                    }`}
                  >
                    {timeLeft}
                    {t.secondsSuffix}
                  </span>
                )}
              </div>
            </div>
          </div>
        )}

        {/* PROGRESS BAR */}
        {!quizFinished && (
          <div className="w-full bg-gray-200 rounded-full h-2.5 overflow-hidden">
            <div
              className="bg-primary-600 h-2.5 rounded-full transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        )}
      </div>

      {/* QUIZ INTERFACE: ONE QUESTION AT A TIME */}
      {!quizFinished && currentQ && (
        <div className="card p-6 sm:p-8 space-y-6 shadow-sm border border-gray-200 transition-all">
          {/* Question Text */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-primary-700 uppercase tracking-wider">
              <span>Q{currentIndex + 1}</span>
              <span>•</span>
              <span>4 Options</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-gray-900 leading-snug">
              {currentQ.question[lang]}
            </h2>
          </div>

          {/* Time Out Notice if timer expired */}
          {isTimeOut && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-800 font-bold flex items-center gap-2">
              <span>{t.timeOutNotice}</span>
            </div>
          )}

          {/* 4 Multiple-Choice Options */}
          <div className="space-y-3">
            {currentOptionIds.map((optId, idx) => {
              const optionItem = currentQ.options.find((o) => o.id === optId);
              if (!optionItem) return null;

              const isOptionCorrect = optId === currentQ.correctOptionId;
              const isOptionSelected = optId === selectedOptionId;

              let btnStyle =
                "bg-white border-gray-200 hover:border-primary-400 hover:bg-gray-50/60";

              if (answered) {
                if (isOptionCorrect) {
                  btnStyle =
                    "bg-green-100/90 border-green-500 text-green-950 font-bold shadow-xs";
                } else if (isOptionSelected) {
                  btnStyle =
                    "bg-red-100/90 border-red-500 text-red-950 font-bold shadow-xs";
                } else {
                  btnStyle = "bg-gray-50 border-gray-200 opacity-60 text-gray-500";
                }
              }

              const optionLabelLetters = ["A", "B", "C", "D"];

              return (
                <button
                  key={optId}
                  type="button"
                  onClick={() => handleSelectOption(optId)}
                  disabled={answered || submitting}
                  className={`w-full p-4 rounded-xl border text-left text-sm sm:text-base font-semibold transition-all flex items-center justify-between gap-3 ${btnStyle}`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`w-7 h-7 rounded-lg flex items-center justify-center font-mono text-xs font-bold border shrink-0 ${
                        answered && isOptionCorrect
                          ? "bg-green-600 text-white border-green-600"
                          : answered && isOptionSelected
                          ? "bg-red-600 text-white border-red-600"
                          : "bg-gray-100 text-gray-700 border-gray-300"
                      }`}
                    >
                      {optionLabelLetters[idx] || idx + 1}
                    </span>
                    <span className="leading-snug">{optionItem.text[lang]}</span>
                  </div>

                  {answered && isOptionCorrect && (
                    <span className="px-2.5 py-1 bg-green-200 text-green-900 rounded-lg text-xs font-bold shrink-0">
                      {t.correctBadge}
                    </span>
                  )}
                  {answered && isOptionSelected && !isOptionCorrect && (
                    <span className="px-2.5 py-1 bg-red-200 text-red-900 rounded-lg text-xs font-bold shrink-0">
                      {t.incorrectBadge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Explanation in Selected Language */}
          {answered && (
            <div className="p-4 sm:p-5 bg-gradient-to-r from-primary-50/70 to-blue-50/70 rounded-2xl border border-primary-200 text-xs sm:text-sm space-y-1.5 transition-all">
              <span className="font-bold text-primary-950 flex items-center gap-1.5">
                <span>{t.clinicalExplanationHeader}</span>
              </span>
              <p className="text-primary-900 leading-relaxed font-medium">
                {currentQ.explanation[lang]}
              </p>
            </div>
          )}

          {/* NEXT / FINISH BUTTON */}
          {answered && (
            <div className="flex justify-end pt-4 border-t border-gray-100">
              <button
                type="button"
                onClick={handleNext}
                disabled={submitting}
                className="btn-primary text-sm sm:text-base px-6 py-2.5 flex items-center gap-2 shadow-md hover:shadow-lg font-bold"
              >
                {submitting ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    <span>{t.recordingXP}</span>
                  </>
                ) : currentIndex + 1 < totalQuestions ? (
                  <span>{t.nextButton}</span>
                ) : (
                  <span>{t.finishButton}</span>
                )}
              </button>
            </div>
          )}
        </div>
      )}

      {/* FINAL RESULT SCREEN */}
      {quizFinished && (
        <div className="card p-6 sm:p-10 text-center space-y-6 shadow-md border border-gray-200">
          <div className="text-6xl animate-bounce">
            {score >= 9 ? "🏆" : score >= 6 ? "🌟" : "💡"}
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl sm:text-3xl font-black text-gray-900">
              {t.resultTitle}
            </h2>
            <p className="text-base sm:text-lg text-gray-700 font-medium">
              {t.resultScoreSummary
                .replace("{score}", String(score))
                .replace("{total}", String(totalQuestions))}
            </p>
          </div>

          {/* Score Tier Card (Green 9-10, Yellow 6-8, Red 0-5) */}
          <div className="max-w-xl mx-auto">
            {score >= 9 ? (
              <div className="p-5 rounded-2xl border-2 border-green-300 bg-green-50/90 text-green-950 text-center space-y-2 shadow-xs">
                <span className="inline-block px-3 py-1 bg-green-200 text-green-900 rounded-full text-sm font-extrabold">
                  {t.championBadge}
                </span>
                <p className="text-sm font-semibold leading-relaxed">
                  {t.championMessage}
                </p>
              </div>
            ) : score >= 6 ? (
              <div className="p-5 rounded-2xl border-2 border-amber-300 bg-amber-50/90 text-amber-950 text-center space-y-2 shadow-xs">
                <span className="inline-block px-3 py-1 bg-amber-200 text-amber-950 rounded-full text-sm font-extrabold">
                  {t.awareBadge}
                </span>
                <p className="text-sm font-semibold leading-relaxed">
                  {t.awareMessage}
                </p>
              </div>
            ) : (
              <div className="p-5 rounded-2xl border-2 border-rose-300 bg-rose-50/90 text-rose-950 text-center space-y-2 shadow-xs">
                <span className="inline-block px-3 py-1 bg-rose-200 text-rose-950 rounded-full text-sm font-extrabold">
                  {t.needsCareBadge}
                </span>
                <p className="text-sm font-semibold leading-relaxed">
                  {t.needsCareMessage}
                </p>
              </div>
            )}
          </div>

          {/* Confirmed Backend XP Response */}
          {quizResult && (
            <div className="max-w-md mx-auto">
              <div
                className={`p-4 rounded-xl border text-center space-y-1 ${
                  quizResult.xp_earned > 0
                    ? "bg-purple-100 border-purple-300 text-purple-950"
                    : "bg-gray-100 border-gray-300 text-gray-800"
                }`}
              >
                <div className="text-lg font-black">
                  {quizResult.xp_earned > 0
                    ? `🎉 +${quizResult.xp_earned} XP Awarded!`
                    : "✓ Quiz Completed"}
                </div>
                <p className="text-xs text-purple-900 font-medium">
                  {quizResult.message || "Recorded to your permanent health ledger."}
                </p>
                <div className="pt-2 border-t border-purple-200/60 text-xs font-bold text-purple-800 flex justify-between">
                  <span>Player Status: Level {quizResult.level}</span>
                  <span>{quizResult.total_xp} Total XP</span>
                </div>
              </div>
            </div>
          )}

          {/* Action Buttons: Play Again, Review Answers, Return to Games */}
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={initQuiz}
              className="btn-primary text-sm px-5 py-2.5 font-bold shadow-sm"
            >
              {t.playAgainButton}
            </button>
            <button
              type="button"
              onClick={() => setShowReview((prev) => !prev)}
              className="btn-secondary text-sm px-5 py-2.5 font-bold border-gray-300 shadow-sm"
            >
              {showReview ? t.hideReviewButton : t.reviewAnswersButton}
            </button>
            <Link href="/games" className="btn-secondary text-sm px-5 py-2.5 font-bold">
              {t.returnToGames}
            </Link>
          </div>

          {/* QUESTION-BY-QUESTION REVIEW MODE */}
          {showReview && (
            <div className="mt-8 pt-8 border-t border-gray-200 text-left space-y-5 animate-fadeIn">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-gray-900">
                  {t.reviewTitle}
                </h3>
                <span className="text-xs text-gray-500 font-medium">
                  {score} / {totalQuestions}{" "}
                  {lang === "ta" ? "சரி" : lang === "hi" ? "सही" : "Correct"}
                </span>
              </div>

              <div className="space-y-4">
                {shuffledQuestionIds.map((qId, idx) => {
                  const q = QUIZ_QUESTIONS_MASTER.find((item) => item.id === qId);
                  if (!q) return null;

                  const userAnswerId = userAnswers[q.id];
                  const isCorrect = userAnswerId === q.correctOptionId;
                  const isTimeout = userAnswerId === "timeout";
                  const correctOpt = q.options.find((o) => o.id === q.correctOptionId);
                  const userOpt = q.options.find((o) => o.id === userAnswerId);

                  return (
                    <div
                      key={q.id}
                      className={`p-4 sm:p-5 rounded-xl border ${
                        isCorrect
                          ? "bg-green-50/40 border-green-300"
                          : "bg-red-50/40 border-red-300"
                      } space-y-3`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2.5">
                          <span
                            className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 ${
                              isCorrect
                                ? "bg-green-600 text-white"
                                : "bg-red-600 text-white"
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <h4 className="text-sm font-bold text-gray-900 leading-snug">
                            {q.question[lang]}
                          </h4>
                        </div>
                        <span
                          className={`text-xs font-bold px-2.5 py-0.5 rounded-full shrink-0 ${
                            isCorrect
                              ? "bg-green-200 text-green-900"
                              : "bg-red-200 text-red-900"
                          }`}
                        >
                          {isCorrect
                            ? t.correctBadge
                            : isTimeout
                            ? t.unansweredLabel
                            : t.incorrectBadge}
                        </span>
                      </div>

                      {/* User's choice and Correct choice */}
                      <div className="text-xs space-y-1.5 pl-8">
                        {!isCorrect && (
                          <div className="text-red-900 font-medium">
                            <span className="font-bold">{t.yourAnswerLabel} </span>
                            <span>
                              {isTimeout
                                ? t.unansweredLabel
                                : userOpt?.text[lang] || "-"}
                            </span>
                          </div>
                        )}
                        <div className="text-green-950 font-bold">
                          <span>{t.correctAnswerLabel} </span>
                          <span>{correctOpt?.text[lang]}</span>
                        </div>
                        <div className="text-gray-700 pt-1 border-t border-gray-200/60 leading-relaxed">
                          <span className="font-bold">{t.explanationLabel} </span>
                          <span>{q.explanation[lang]}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* MANDATORY SAFETY NOTE (Requirement 6) */}
      <div className="rounded-xl bg-amber-50 p-4 text-xs text-amber-950 border border-amber-300 shadow-xs flex items-start gap-2.5">
        <span className="text-base leading-none">⚠️</span>
        <div className="space-y-0.5">
          <strong className="font-bold">Medical Disclaimer: </strong>
          <span className="font-semibold text-amber-900">{t.safetyNote}</span>
        </div>
      </div>
    </div>
  );
}
