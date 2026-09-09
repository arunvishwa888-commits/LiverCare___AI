"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { gamificationAPI, QuizScoreResult } from "@/lib/api";
import XPWidget from "@/components/XPWidget";

const QUIZ_QUESTIONS = [
  {
    id: 1,
    question: "Which type of dietary sugar is primarily metabolized by the liver into fat (de novo lipogenesis)?",
    options: ["Glucose", "Fructose (High-fructose corn syrup)", "Lactose", "Maltose"],
    correct_index: 1,
    explanation: "Liquid fructose is metabolized almost exclusively in hepatocytes, rapidly converting into intrahepatic triglycerides.",
    xp_reward: 5,
  },
  {
    id: 2,
    question: "What is the clinical effect of drinking 2-3 cups of filtered black coffee daily on liver health?",
    options: ["Increases ALT enzymes", "Lowers liver enzymes and slows fibrosis", "Causes acute liver inflammation", "No measurable effect"],
    correct_index: 1,
    explanation: "Polyphenols in coffee (chlorogenic acid) stimulate antioxidant pathways and significantly reduce cirrhosis progression risk.",
    xp_reward: 5,
  },
  {
    id: 3,
    question: "Which of these vegetables is rich in sulforaphane, a potent stimulator of liver detoxification enzymes?",
    options: ["Broccoli & Brussels Sprouts", "Potatoes", "White Onions", "Iceberg Lettuce"],
    correct_index: 0,
    explanation: "Cruciferous vegetables contain glucoraphanin, which converts into sulforaphane, activating cellular Nrf2 detox pathways.",
    xp_reward: 5,
  },
  {
    id: 4,
    question: "According to AASLD guidelines, what percentage of body weight loss resolves hepatic steatohepatitis (NASH)?",
    options: ["1-2%", "3-4%", "7-10%", "25-30%"],
    correct_index: 2,
    explanation: "A 7-10% sustained weight reduction leads to resolution of steatohepatitis and regression of liver fibrosis.",
    xp_reward: 5,
  },
  {
    id: 5,
    question: "What does a healthy ALT (Alanine Aminotransferase) upper limit of normal range around for males according to modern guidelines?",
    options: ["29-33 U/L", "70-85 U/L", "100-120 U/L", "10-15 U/L"],
    correct_index: 0,
    explanation: "Modern clinical guidelines (ACG 2022) define true healthy ALT limits as 29-33 U/L for men and 19-25 U/L for women.",
    xp_reward: 5,
  },
];

export default function LiverQuizPage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const router = useRouter();

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [answered, setAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [quizFinished, setQuizFinished] = useState(false);
  const [quizResult, setQuizResult] = useState<QuizScoreResult | null>(null);
  const [refreshWidget, setRefreshWidget] = useState(0);

  const currentQ = QUIZ_QUESTIONS[currentIndex];

  const handleSelectOption = (index: number) => {
    if (answered) return;
    setSelectedOption(index);
    setAnswered(true);

    if (index === currentQ.correct_index) {
      setScore((prev) => prev + 1);
    }
  };

  const handleNext = async () => {
    if (currentIndex + 1 < QUIZ_QUESTIONS.length) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOption(null);
      setAnswered(false);
    } else {
      // Quiz finished - Post score to backend XP ledger
      setSubmitting(true);
      try {
        const finalScore = score;
        const res = await gamificationAPI.scoreQuiz(finalScore, QUIZ_QUESTIONS.length);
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

  const handleRestart = () => {
    setCurrentIndex(0);
    setSelectedOption(null);
    setAnswered(false);
    setScore(0);
    setQuizResult(null);
    setQuizFinished(false);
  };

  if (authLoading) {
    return (
      <div className="flex min-h-[80vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Dynamic XP Status Widget synced with backend */}
      <XPWidget refreshTrigger={refreshWidget} />

      {/* Header */}
      <div className="flex justify-between items-center border-b pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-3xl">🧠</span>
            <h1 className="text-2xl sm:text-3xl font-black text-gray-900">
              Liver Health Quiz Challenge
            </h1>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            Test your hepatology nutrition knowledge and earn up to +25 XP in your health ledger!
          </p>
        </div>
        <Link href="/games" className="btn-secondary text-xs">
          ← All Games
        </Link>
      </div>

      {!quizFinished ? (
        <div className="card p-6 sm:p-8 space-y-6">
          <div className="flex justify-between items-center text-xs font-bold text-gray-500">
            <span>Question {currentIndex + 1} of {QUIZ_QUESTIONS.length}</span>
            <span className="text-purple-700 bg-purple-50 px-2.5 py-1 rounded-full">
              Current Correct: {score}/{QUIZ_QUESTIONS.length}
            </span>
          </div>

          <h2 className="text-lg sm:text-xl font-bold text-gray-900 leading-snug">
            {currentQ.question}
          </h2>

          <div className="space-y-3">
            {currentQ.options.map((option, idx) => {
              let btnStyle = "bg-white border-gray-200 hover:border-primary-400";
              if (answered) {
                if (idx === currentQ.correct_index) {
                  btnStyle = "bg-green-100 border-green-500 text-green-900 font-bold";
                } else if (idx === selectedOption) {
                  btnStyle = "bg-red-100 border-red-500 text-red-900 font-bold";
                }
              }

              return (
                <button
                  key={idx}
                  onClick={() => handleSelectOption(idx)}
                  disabled={answered || submitting}
                  className={`w-full p-4 rounded-xl border text-left text-sm font-medium transition-all flex items-center justify-between ${btnStyle}`}
                >
                  <span>{option}</span>
                  {answered && idx === currentQ.correct_index && (
                    <span className="text-green-700 font-bold">✓ Correct</span>
                  )}
                  {answered && idx === selectedOption && idx !== currentQ.correct_index && (
                    <span className="text-red-700 font-bold">✗ Incorrect</span>
                  )}
                </button>
              );
            })}
          </div>

          {answered && (
            <div className="p-4 bg-primary-50 rounded-xl border border-primary-200 text-xs space-y-1">
              <span className="font-bold text-primary-900 block">
                💡 Clinical Explanation:
              </span>
              <p className="text-primary-950 leading-relaxed">
                {currentQ.explanation}
              </p>
            </div>
          )}

          {answered && (
            <div className="flex justify-end pt-4 border-t">
              <button
                onClick={handleNext}
                disabled={submitting}
                className="btn-primary text-sm px-6 flex items-center gap-2"
              >
                {submitting ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    Recording XP...
                  </>
                ) : currentIndex + 1 < QUIZ_QUESTIONS.length ? (
                  "Next Question →"
                ) : (
                  "Finish Quiz & Claim XP 🏆"
                )}
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="card p-8 text-center space-y-6">
          <div className="text-6xl animate-bounce">🏆</div>
          <h2 className="text-2xl font-black text-gray-900">
            Quiz Challenge Completed!
          </h2>
          <p className="text-sm text-gray-600">
            You answered <strong className="text-gray-900 font-bold">{score}</strong> out of{" "}
            <strong>{QUIZ_QUESTIONS.length}</strong> questions correctly.
          </p>

          {/* Confirmed Backend XP Response */}
          {quizResult ? (
            <div className="max-w-md mx-auto space-y-3">
              <div
                className={`p-5 rounded-2xl border text-center space-y-1 ${
                  quizResult.xp_earned > 0
                    ? "bg-purple-100 border-purple-300 text-purple-950"
                    : "bg-amber-50 border-amber-300 text-amber-950"
                }`}
              >
                <div className="text-2xl font-black">
                  {quizResult.xp_earned > 0 ? `🎉 +${quizResult.xp_earned} XP Awarded!` : "✓ Quiz Completed"}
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
          ) : (
            <div className="p-4 bg-purple-100 rounded-2xl text-purple-900 font-bold text-sm">
              Quiz score recorded.
            </div>
          )}

          <div className="flex justify-center gap-4 pt-4">
            <button onClick={handleRestart} className="btn-secondary text-sm">
              🔄 Retake Quiz
            </button>
            <Link href="/games" className="btn-primary text-sm">
              Return to Game Center 🎮
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
