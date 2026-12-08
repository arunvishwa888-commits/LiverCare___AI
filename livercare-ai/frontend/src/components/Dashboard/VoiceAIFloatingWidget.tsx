"use client";

import React, { useState, useEffect, useRef } from "react";
import { Mic, MicOff, Volume2, Sparkles, X, ChevronRight, MessageSquare } from "lucide-react";
import Link from "next/link";
import { voiceAPI } from "@/lib/api";

type VoiceState = "idle" | "listening" | "processing" | "speaking";
type Language = "en" | "ta" | "hi";

const SAMPLE_QUERIES = [
  { text: "What does my ALT of 85 mean?", answer: "ALT is a liver enzyme. A level of 85 U/L indicates mild cellular stress and lipid storage in hepatocytes, which is reversible with diet and daily walking." },
  { text: "Can I eat fried food today?", answer: "It is best to limit deep-fried foods. Saturated and trans fats increase hepatic fat storage and cellular inflammation. Opt for grilled or steamed options instead." },
  { text: "Why is my health score 78?", answer: "Your score of 78 is primarily driven by your elevated ALT transaminase and BMI of 26.5. Your albumin and bilirubin remain healthy and stable." },
];

export default function VoiceAIFloatingWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [voiceState, setVoiceState] = useState<VoiceState>("idle");
  const [language, setLanguage] = useState<Language>("en");
  const [transcript, setTranscript] = useState<string>("");
  const [response, setResponse] = useState<string>("");
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);

  const stopActiveAudio = () => {
    if (activeAudioRef.current) {
      activeAudioRef.current.pause();
      activeAudioRef.current.currentTime = 0;
      activeAudioRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  };

  const speakText = (text: string) => {
    stopActiveAudio();

    const audioUrl = voiceAPI.getTTSAudioUrl(text, language);
    try {
      const audio = new Audio(audioUrl);
      activeAudioRef.current = audio;
      audio.onplay = () => setVoiceState("speaking");
      audio.onended = () => {
        setVoiceState("idle");
        activeAudioRef.current = null;
      };
      audio.onerror = () => {
        // Fallback to browser synthesis
        if (typeof window !== "undefined" && "speechSynthesis" in window) {
          const utterance = new SpeechSynthesisUtterance(text);
          utterance.rate = 1.0;
          if (language === "ta") utterance.lang = "ta-IN";
          else if (language === "hi") utterance.lang = "hi-IN";
          else utterance.lang = "en-US";
          utterance.onstart = () => setVoiceState("speaking");
          utterance.onend = () => setVoiceState("idle");
          utterance.onerror = () => setVoiceState("idle");
          window.speechSynthesis.speak(utterance);
        } else {
          setVoiceState("idle");
        }
      };
      audio.play().catch(() => {
        setVoiceState("idle");
      });
    } catch {
      setVoiceState("idle");
    }
  };

  const handleQuery = (q: { text: string; answer: string }) => {
    setTranscript(q.text);
    setVoiceState("listening");

    setTimeout(() => {
      setVoiceState("processing");
      setTimeout(() => {
        setResponse(q.answer);
        speakText(q.answer);
      }, 700);
    }, 600);
  };

  const simulateMicListen = () => {
    if (voiceState !== "idle") {
      stopActiveAudio();
      setVoiceState("idle");
      return;
    }

    setVoiceState("listening");
    setTranscript("Listening for your voice...");
    setResponse("");

    setTimeout(() => {
      const sample = SAMPLE_QUERIES[Math.floor(Math.random() * SAMPLE_QUERIES.length)];
      handleQuery(sample);
    }, 1800);
  };

  return (
    <>
      {/* Floating Trigger Button */}
      <div className="fixed bottom-6 right-6 z-40">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className={`group flex items-center gap-2.5 rounded-full px-4 py-3 text-white shadow-xl transition-all duration-300 hover:scale-105 ${
            isOpen
              ? "bg-slate-900 border border-slate-700"
              : "bg-gradient-to-r from-teal-600 to-cyan-600 border border-teal-400/40 animate-chamber-glow"
          }`}
          aria-label="Talk to LiverCare Voice AI"
        >
          <div className="relative flex h-6 w-6 items-center justify-center">
            <Mic className={`h-5 w-5 ${voiceState === "listening" ? "animate-pulse text-amber-300" : ""}`} />
            {voiceState === "speaking" && (
              <span className="absolute -top-1 -right-1 flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-300 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-teal-400"></span>
              </span>
            )}
          </div>
          <span className="text-xs font-bold tracking-wide">
            {isOpen ? "Close AI" : "Talk to LiverCare AI"}
          </span>
        </button>
      </div>

      {/* Floating Interactive Drawer */}
      {isOpen && (
        <div className="fixed bottom-20 right-6 z-50 w-88 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-teal-500/30 bg-slate-900/95 p-5 text-white shadow-2xl backdrop-blur-xl animate-scale-up">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-500/20 text-teal-400 border border-teal-500/30">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-white">LiverCare Voice AI</h4>
                <p className="text-[10px] text-slate-400">Multi-lingual Clinical Assistant</p>
              </div>
            </div>

            {/* Language Selector */}
            <div className="flex items-center gap-1 rounded-md bg-slate-800 p-0.5 text-[10px] font-bold">
              {(["en", "ta", "hi"] as Language[]).map((l) => (
                <button
                  key={l}
                  onClick={() => setLanguage(l)}
                  className={`rounded px-1.5 py-0.5 uppercase transition-colors ${
                    language === l ? "bg-teal-600 text-white" : "text-slate-400 hover:text-white"
                  }`}
                >
                  {l}
                </button>
              ))}
              <button
                onClick={() => setIsOpen(false)}
                className="ml-1 p-1 text-slate-400 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Reactive Waveform / Status Display */}
          <div className="mt-4 flex flex-col items-center justify-center rounded-xl border border-slate-800 bg-slate-950/70 p-4 text-center">
            {/* Waveform Visualization Circles */}
            <div className="relative flex h-16 w-16 items-center justify-center">
              {voiceState === "listening" && (
                <div className="absolute inset-0 animate-ping rounded-full bg-teal-500/30" />
              )}
              {voiceState === "speaking" && (
                <div className="absolute inset-0 animate-pulse rounded-full bg-cyan-500/30" />
              )}
              <button
                onClick={simulateMicListen}
                className={`relative flex h-14 w-14 items-center justify-center rounded-full transition-all duration-300 shadow-md ${
                  voiceState === "listening"
                    ? "bg-amber-500 text-slate-950 scale-110"
                    : voiceState === "processing"
                    ? "bg-teal-500 text-slate-950 animate-spin"
                    : voiceState === "speaking"
                    ? "bg-cyan-500 text-slate-950"
                    : "bg-teal-600 text-white hover:bg-teal-500"
                }`}
                title="Click to speak"
              >
                {voiceState === "speaking" ? (
                  <Volume2 className="h-6 w-6" />
                ) : (
                  <Mic className="h-6 w-6" />
                )}
              </button>
            </div>

            <div className="mt-3">
              <span className="text-xs font-bold uppercase tracking-wider text-teal-300">
                {voiceState === "idle" && "Tap microphone to speak"}
                {voiceState === "listening" && "Listening..."}
                {voiceState === "processing" && "Analyzing with Clinical LLM..."}
                {voiceState === "speaking" && "Speaking AI Guidance..."}
              </span>
              {transcript && (
                <p className="mt-1 text-xs text-slate-300 italic line-clamp-2">
                  &ldquo;{transcript}&rdquo;
                </p>
              )}
            </div>
          </div>

          {/* AI Response Box */}
          {response && (
            <div className="mt-3 rounded-xl border border-teal-500/30 bg-teal-950/40 p-3 text-xs text-teal-100 leading-relaxed animate-fade-in">
              <p>{response}</p>
            </div>
          )}

          {/* Quick Preset Questions */}
          <div className="mt-3">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">
              Or Ask Clinical Question:
            </span>
            <div className="space-y-1.5">
              {SAMPLE_QUERIES.map((q, idx) => (
                <button
                  key={idx}
                  onClick={() => handleQuery(q)}
                  className="w-full text-left rounded-lg border border-slate-800 bg-slate-950/60 p-2 text-xs text-slate-300 hover:border-teal-500/50 hover:bg-slate-800 transition-all flex items-center justify-between"
                >
                  <span className="line-clamp-1">{q.text}</span>
                  <ChevronRight className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                </button>
              ))}
            </div>
          </div>

          {/* Link to Dedicated Voice Page */}
          <div className="mt-3 border-t border-slate-800 pt-2.5 flex items-center justify-between text-[11px] text-slate-400">
            <span>Hands-free continuous STT</span>
            <Link
              href="/voice"
              className="text-teal-400 font-bold hover:underline flex items-center gap-1"
            >
              Open Full Voice Hub →
            </Link>
          </div>
        </div>
      )}
    </>
  );
}
