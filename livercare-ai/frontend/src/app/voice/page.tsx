"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { voiceAPI, VoiceLanguageInfo, VoiceCommandResponse } from "@/lib/api";

interface MessageItem {
  id: string;
  sender: "user" | "ai";
  text: string;
  language: string;
  action_type?: string;
  action_data?: any;
  timestamp: string;
}

export default function VoiceAIPage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const router = useRouter();

  const [languages, setLanguages] = useState<VoiceLanguageInfo[]>([]);
  const [selectedLang, setSelectedLang] = useState<string>("en");
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [manualText, setManualText] = useState("");
  const [processing, setProcessing] = useState(false);
  const [messages, setMessages] = useState<MessageItem[]>([
    {
      id: "welcome",
      sender: "ai",
      text: "Hello! I am your LiverCare Multi-lingual Voice AI assistant. You can speak to me in English, தமிழ், or हिंदी to ask liver wellness questions or log meals hands-free.",
      language: "en",
      timestamp: "Just now",
    },
  ]);

  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/login");
      return;
    }

    if (isAuthenticated) {
      voiceAPI
        .getLanguages()
        .then((res) => {
          setLanguages(res);
        })
        .catch(() => {});
    }
  }, [isAuthenticated, authLoading, router]);

  // Initialize Speech Recognition if supported
  useEffect(() => {
    if (typeof window !== "undefined") {
      const SpeechRecognition =
        (window as any).SpeechRecognition ||
        (window as any).webkitSpeechRecognition;

      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = false;

        const currentLangObj = languages.find((l) => l.code === selectedLang);
        recognition.lang = currentLangObj ? currentLangObj.locale : "en-US";

        recognition.onresult = (event: any) => {
          const spokenText = event.results[0][0].transcript;
          setTranscript(spokenText);
          setIsListening(false);
          handleSendCommand(spokenText, selectedLang);
        };

        recognition.onerror = (event: any) => {
          console.warn("Speech recognition error:", event.error);
          setIsListening(false);
        };

        recognition.onend = () => {
          setIsListening(false);
        };

        recognitionRef.current = recognition;
      }
    }
  }, [selectedLang, languages]);

  const speakText = (text: string, langCode: string) => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel(); // Stop any active speech

      const utterance = new SpeechSynthesisUtterance(text);
      const langObj = languages.find((l) => l.code === langCode);
      utterance.lang = langObj ? langObj.locale : "en-US";
      utterance.rate = 0.95;
      utterance.pitch = 1.0;

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);

      window.speechSynthesis.speak(utterance);
    }
  };

  const stopSpeaking = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  };

  const toggleListening = () => {
    if (isSpeaking) {
      stopSpeaking();
    }

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    } else {
      setTranscript("");
      try {
        const currentLangObj = languages.find((l) => l.code === selectedLang);
        if (recognitionRef.current) {
          recognitionRef.current.lang = currentLangObj
            ? currentLangObj.locale
            : "en-US";
          recognitionRef.current.start();
          setIsListening(true);
        } else {
          // Fallback if browser doesn't support Web Speech
          alert(
            "Speech recognition is not supported in this browser. You can type or click sample voice prompts below!"
          );
        }
      } catch (err) {
        console.error("Speech recognition start failed:", err);
        setIsListening(false);
      }
    }
  };

  const handleSendCommand = async (text: string, lang: string) => {
    if (!text.trim()) return;

    // Add user message
    const userMsg: MessageItem = {
      id: Date.now().toString(),
      sender: "user",
      text,
      language: lang,
      timestamp: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setManualText("");
    setProcessing(true);

    try {
      const response: VoiceCommandResponse = await voiceAPI.sendCommand(
        text,
        lang
      );

      const aiMsg: MessageItem = {
        id: (Date.now() + 1).toString(),
        sender: "ai",
        text: response.answer_text,
        language: response.language,
        action_type: response.action_type,
        action_data: response.action_data,
        timestamp: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };

      setMessages((prev) => [...prev, aiMsg]);
      speakText(response.answer_text, response.language);
    } catch {
      const errorMsg: MessageItem = {
        id: (Date.now() + 1).toString(),
        sender: "ai",
        text: "Sorry, I had trouble processing your voice query. Please try again.",
        language: lang,
        timestamp: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setProcessing(false);
    }
  };

  if (authLoading) {
    return (
      <div className="flex min-h-[80vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
      </div>
    );
  }

  const activeLangObj = languages.find((l) => l.code === selectedLang);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-3xl">🎙️</span>
            <h1 className="text-3xl font-black text-gray-900">
              Multi-lingual Voice AI Companion
            </h1>
          </div>
          <p className="mt-1 text-sm text-gray-600">
            Ask questions about liver biomarkers, query meal suggestions, or log meals hands-free in English, தமிழ், or हिंदी.
          </p>
        </div>

        {/* Language Selection Switcher */}
        <div className="flex gap-2 bg-gray-100 p-1.5 rounded-2xl border">
          {languages.map((lang) => (
            <button
              key={lang.code}
              type="button"
              onClick={() => {
                setSelectedLang(lang.code);
                stopSpeaking();
              }}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                selectedLang === lang.code
                  ? "bg-white text-primary-800 shadow-sm border border-gray-200"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              <span>{lang.icon}</span>
              <span>{lang.native_name}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT COLUMN: Interactive Microphone Arena (5 cols) */}
        <div className="lg:col-span-5 card p-8 bg-gradient-to-b from-teal-900 via-primary-950 to-gray-950 text-white flex flex-col items-center justify-between text-center min-h-[480px] relative overflow-hidden shadow-xl border border-teal-500/30">
          <div className="space-y-1 relative z-10">
            <span className="text-xs uppercase font-extrabold tracking-widest text-teal-300">
              {activeLangObj?.name} Mode Active ({activeLangObj?.locale})
            </span>
            <h2 className="text-xl font-bold text-white">
              {isListening
                ? "Listening to your voice..."
                : isSpeaking
                ? "Speaking answer..."
                : "Tap Microphone to Speak"}
            </h2>
          </div>

          {/* Central Animated Mic Button */}
          <div className="relative my-8 flex items-center justify-center">
            {/* Glowing audio wave rings */}
            {isListening && (
              <>
                <div className="absolute w-44 h-44 rounded-full bg-teal-500/30 animate-ping pointer-events-none" />
                <div className="absolute w-36 h-36 rounded-full bg-teal-400/40 animate-pulse pointer-events-none" />
              </>
            )}

            {isSpeaking && (
              <div className="absolute w-40 h-40 rounded-full bg-amber-400/30 animate-pulse pointer-events-none" />
            )}

            <button
              type="button"
              onClick={toggleListening}
              className={`relative z-10 h-28 w-28 rounded-full flex flex-col items-center justify-center text-4xl shadow-2xl transition-all transform hover:scale-105 active:scale-95 ${
                isListening
                  ? "bg-red-500 text-white shadow-red-500/50 ring-4 ring-red-300 animate-pulse"
                  : isSpeaking
                  ? "bg-amber-500 text-white shadow-amber-500/50 ring-4 ring-amber-300"
                  : "bg-gradient-to-tr from-teal-400 to-primary-500 text-white hover:brightness-110"
              }`}
            >
              <span>{isListening ? "⏹️" : isSpeaking ? "🔊" : "🎙️"}</span>
              <span className="text-[10px] font-bold mt-1 uppercase tracking-tight">
                {isListening ? "Stop" : isSpeaking ? "Speaking" : "Listen"}
              </span>
            </button>
          </div>

          {/* Spoken Text Preview / Status */}
          <div className="w-full space-y-3 relative z-10">
            {transcript ? (
              <div className="p-3 bg-white/10 rounded-xl text-xs text-teal-100 italic border border-white/10">
                &ldquo;{transcript}&rdquo;
              </div>
            ) : (
              <p className="text-xs text-teal-200/70">
                Speak commands like &ldquo;What foods help liver health?&rdquo; or &ldquo;Log lunch&rdquo;
              </p>
            )}

            {isSpeaking && (
              <button
                type="button"
                onClick={stopSpeaking}
                className="text-xs font-semibold px-3 py-1 rounded-full bg-white/20 hover:bg-white/30 text-white transition-colors"
              >
                🔇 Stop Audio Playback
              </button>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Conversation Stream & Sample Prompts (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Quick Voice Prompt Chips */}
          {activeLangObj && (
            <div className="card p-4 space-y-2 bg-gradient-to-r from-teal-50/50 to-primary-50/50 border-primary-200">
              <span className="text-xs font-bold text-primary-900 uppercase tracking-wider block">
                💡 Sample Voice Prompts ({activeLangObj.native_name})
              </span>
              <div className="flex flex-wrap gap-2">
                {activeLangObj.sample_prompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => handleSendCommand(prompt, selectedLang)}
                    disabled={processing}
                    className="text-xs px-3 py-1.5 rounded-xl bg-white border border-primary-200 text-primary-800 font-medium hover:bg-primary-600 hover:text-white transition-all shadow-xs text-left"
                  >
                    🗣️ {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Conversation History Stream */}
          <div className="card p-5 space-y-4 max-h-[440px] overflow-y-auto">
            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 border-b pb-2">
              Voice Interaction Feed
            </h3>

            <div className="space-y-4">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.sender === "user" ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl p-4 text-xs space-y-2 shadow-xs ${
                      msg.sender === "user"
                        ? "bg-primary-600 text-white rounded-br-none"
                        : "bg-gray-100 text-gray-900 rounded-bl-none border border-gray-200"
                    }`}
                  >
                    <div className="flex justify-between items-center gap-4">
                      <span className="font-bold opacity-75 text-[10px]">
                        {msg.sender === "user" ? "👤 You Spoke" : "🤖 LiverCare Voice AI"}
                      </span>
                      <span className="text-[10px] opacity-60">
                        {msg.timestamp}
                      </span>
                    </div>

                    <p className="text-sm leading-relaxed whitespace-pre-wrap">
                      {msg.text}
                    </p>

                    {/* Action Confirmation Banner */}
                    {msg.action_type === "meal_logged" && msg.action_data && (
                      <div className="mt-2 p-2.5 rounded-xl bg-green-100 text-green-900 border border-green-300 space-y-1">
                        <div className="flex justify-between items-center font-bold text-xs">
                          <span>✓ Logged to Food Diary</span>
                          <span>{msg.action_data.estimated_calories} kcal</span>
                        </div>
                        <p className="text-[11px] text-green-800">
                          {msg.action_data.food_items?.map((f: any) => f.name).join(", ")}
                        </p>
                      </div>
                    )}

                    {msg.sender === "ai" && (
                      <div className="pt-1 flex justify-end">
                        <button
                          type="button"
                          onClick={() => speakText(msg.text, msg.language)}
                          className="text-[11px] font-semibold text-primary-700 hover:text-primary-900 flex items-center gap-1"
                        >
                          🔊 Listen Again
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {processing && (
                <div className="flex items-center gap-2 text-xs text-primary-700 p-2">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-primary-600 border-t-transparent" />
                  Generating voice response...
                </div>
              )}
            </div>
          </div>

          {/* Manual Input Fallback */}
          <div className="flex gap-2">
            <input
              type="text"
              placeholder={`Type in ${activeLangObj?.native_name || "your language"} or ask a question...`}
              className="input-field text-sm"
              value={manualText}
              onChange={(e) => setManualText(e.target.value)}
              onKeyDown={(e) =>
                e.key === "Enter" && handleSendCommand(manualText, selectedLang)
              }
            />
            <button
              type="button"
              onClick={() => handleSendCommand(manualText, selectedLang)}
              disabled={processing || !manualText.trim()}
              className="btn-primary text-sm whitespace-nowrap"
            >
              Send
            </button>
          </div>
        </div>
      </div>

      {/* Mandatory Disclaimer */}
      <div className="rounded-lg bg-amber-50 p-4 border border-amber-200 text-xs text-amber-900">
        <strong>Medical Educational Notice: </strong> LiverCare Voice AI provides educational lifestyle support in 3 languages. It does not provide medical diagnoses or alter prescribed dosages. Always consult a healthcare professional.
      </div>
    </div>
  );
}
