"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import {
  chatAPI,
  ChatMessageItem,
  ChatQueryResponse,
  patientAPI,
  PatientProfile,
} from "@/lib/api";
import {
  chatTranslations,
  ChatLanguage,
} from "@/locales/chatTranslations";

export default function ChatAssistantPage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const router = useRouter();

  // 1. Language state: English, Tamil, Hindi
  const [lang, setLang] = useState<ChatLanguage>("en");

  // Read saved preference from localStorage
  useEffect(() => {
    try {
      const savedLang = localStorage.getItem("liverChat_lang");
      if (savedLang === "en" || savedLang === "ta" || savedLang === "hi") {
        setLang(savedLang);
      }
    } catch {
      // ignore
    }
  }, []);

  const handleLanguageChange = (newLang: ChatLanguage) => {
    setLang(newLang);
    try {
      localStorage.setItem("liverChat_lang", newLang);
    } catch {
      // ignore
    }
  };

  const t = chatTranslations[lang];

  // 2. Chat state (Privacy-first: Session state, not persisted on server)
  const [patient, setPatient] = useState<PatientProfile | null>(null);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [inputMessage, setInputMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/login");
      return;
    }

    if (isAuthenticated) {
      patientAPI
        .getProfile()
        .then((pat) => {
          if (pat) setPatient(pat);
          setLoading(false);
        })
        .catch(() => setLoading(false));
    }
  }, [isAuthenticated, authLoading, router]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  const handleSendMessage = async (textToSend: string) => {
    if (!textToSend.trim() || sending) return;

    const userText = textToSend.trim();
    setInputMessage("");
    setSending(true);
    setError(null);

    // Optimistic user message append in client state
    const tempUserMsg: ChatMessageItem = {
      id: Date.now().toString(),
      role: "user",
      content: userText,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUserMsg]);

    try {
      // Request RAG answer passing active language
      const response: ChatQueryResponse = await chatAPI.ask(
        userText,
        "default",
        lang
      );

      const assistantMsg: ChatMessageItem = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: response.assistant_message,
        citations: response.citations,
        sources: response.sources || [],
        confidence: response.confidence,
        context_used: response.context_used,
        suggested_followups: response.suggested_followups,
        disclaimer: response.disclaimer || t.disclaimerText,
        created_at: response.created_at,
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: any) {
      if (err.response?.status === 429) {
        setError(t.errorRateLimit);
      } else {
        setError(t.errorFetch);
      }
    } finally {
      setSending(false);
    }
  };

  const handleClearHistory = () => {
    if (confirm(t.clearConfirm)) {
      setMessages([]);
      setError(null);
    }
  };

  // Font family selector for authentic Tamil and Devanagari typography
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

  if (authLoading || loading) {
    return (
      <div className="flex min-h-[80vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
      </div>
    );
  }

  return (
    <div
      style={fontFamilyStyle}
      className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8 space-y-6 transition-all"
    >
      {/* Webfont loader for Noto Sans Tamil & Devanagari */}
      {/* eslint-disable-next-line @next/next/no-page-custom-font */}
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;500;600;700&family=Noto+Sans+Tamil:wght@400;500;600;700&display=swap"
      />

      {/* HEADER: Title, 3-Button Language Switcher & Actions */}
      <div className="card border-l-4 border-l-primary-600 p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-gray-100 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-2xl">🤖</span>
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

          <div className="flex flex-wrap items-center gap-2 self-stretch sm:self-auto justify-between sm:justify-end">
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

            {messages.length > 0 && (
              <button
                type="button"
                onClick={handleClearHistory}
                className="text-xs text-red-600 hover:text-red-800 font-bold px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 transition-colors"
              >
                {t.clearChat}
              </button>
            )}

            <Link href="/health-profile" className="btn-secondary text-xs">
              {t.viewHealthScores}
            </Link>
          </div>
        </div>

        {/* Patient Biomarker Grounding Context Pill */}
        {patient && (
          <div className="p-3 bg-gradient-to-r from-teal-50 via-primary-50 to-blue-50 rounded-xl border border-primary-200 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-green-500 animate-pulse" />
              <span className="font-bold text-primary-900">
                {t.clinicalContextActive}
              </span>
              <span className="text-primary-800 font-medium">
                {patient.name} • BMI {patient.bmi} kg/m² • {patient.diet_type}
              </span>
            </div>
            <span className="text-[11px] font-semibold text-primary-700 bg-white/80 px-2 py-0.5 rounded-md border border-primary-200">
              {t.evidenceGrounded}
            </span>
          </div>
        )}
      </div>

      {/* Error Message */}
      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 p-3.5 text-xs text-red-800 font-semibold flex items-center gap-2 animate-fadeIn">
          <span>⚠️</span>
          <span>{error}</span>
        </div>
      )}

      {/* MAIN CHAT CONVERSATION CONTAINER */}
      <div className="card p-4 sm:p-6 min-h-[500px] flex flex-col justify-between space-y-6 shadow-sm border border-gray-200">
        {/* Messages Feed */}
        <div className="space-y-6 overflow-y-auto max-h-[520px] pr-2">
          {messages.length === 0 ? (
            <div className="text-center py-10 space-y-5">
              <div className="text-5xl">🩺</div>
              <div className="space-y-1">
                <h2 className="text-lg font-bold text-gray-800">
                  {t.emptyTitle}
                </h2>
                <p className="text-xs text-gray-500 max-w-md mx-auto leading-relaxed">
                  {t.emptyDesc}
                </p>
              </div>

              {/* 4 Suggested Question Buttons in active language */}
              <div className="pt-2 max-w-xl mx-auto space-y-2">
                <span className="text-xs uppercase font-extrabold text-primary-700 block tracking-wider">
                  {t.suggestedQuestions}
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left">
                  {t.suggestedQuestionsList.map((qText, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSendMessage(qText)}
                      className="p-3 rounded-xl border border-gray-200 bg-gray-50/80 hover:bg-primary-50 hover:border-primary-300 text-xs text-gray-800 font-semibold transition-all flex items-start justify-between gap-2 shadow-2xs group"
                    >
                      <span>💬 {qText}</span>
                      <span className="text-primary-600 font-bold group-hover:translate-x-0.5 transition-transform">
                        →
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            messages.map((msg, idx) => (
              <div
                key={msg.id || idx}
                className={`flex flex-col ${
                  msg.role === "user" ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`max-w-[92%] sm:max-w-[85%] rounded-2xl p-4 sm:p-5 text-xs sm:text-sm space-y-3 shadow-xs ${
                    msg.role === "user"
                      ? "bg-primary-600 text-white rounded-br-none"
                      : "bg-gray-50 text-gray-900 rounded-bl-none border border-gray-200"
                  }`}
                >
                  <div className="flex justify-between items-center gap-4 border-b pb-2 border-gray-200/40">
                    <span className="font-bold text-[11px] opacity-85 flex items-center gap-1.5">
                      {msg.role === "user" ? t.you : t.assistant}
                    </span>
                    <span className="text-[10px] opacity-65">
                      {new Date(msg.created_at).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>

                  {/* Message Content */}
                  <div className="leading-relaxed whitespace-pre-wrap font-medium">
                    {msg.content}
                  </div>

                  {/* Assistant Sources & Disclaimers Display */}
                  {msg.role === "assistant" && (
                    <div className="pt-2 border-t border-gray-200/80 space-y-2">
                      {/* Sources used */}
                      {msg.sources && msg.sources.length > 0 && (
                        <div className="text-[11px] text-gray-700 space-y-0.5">
                          <span className="font-bold text-gray-900 block">
                            {t.sourcesLabel}
                          </span>
                          <ul className="list-disc pl-4 space-y-0.5 text-gray-600">
                            {msg.sources.map((src, sIdx) => (
                              <li key={sIdx}>{src}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Mandatory Disclaimer under every assistant answer */}
                      <div className="p-2 rounded-lg bg-amber-50/80 border border-amber-200 text-[10px] text-amber-900 flex items-start gap-1.5 font-medium">
                        <span>ℹ️</span>
                        <span>
                          {msg.disclaimer || t.disclaimerText}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}

          {/* Live Typing Indicator */}
          {sending && (
            <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl border border-gray-200 text-xs text-gray-600 w-fit animate-fadeIn">
              <div className="flex gap-1 items-center">
                <span className="h-2 w-2 rounded-full bg-primary-600 animate-bounce" />
                <span
                  className="h-2 w-2 rounded-full bg-primary-600 animate-bounce"
                  style={{ animationDelay: "150ms" }}
                />
                <span
                  className="h-2 w-2 rounded-full bg-primary-600 animate-bounce"
                  style={{ animationDelay: "300ms" }}
                />
              </div>
              <span className="font-medium">{t.typingIndicator}</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <div className="pt-3 border-t border-gray-100">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage(inputMessage);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              placeholder={t.inputPlaceholder}
              className="input-field text-sm flex-1"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              disabled={sending}
            />
            <button
              type="submit"
              disabled={sending || !inputMessage.trim()}
              className="btn-primary text-sm px-6 font-bold shadow-sm"
            >
              {sending ? t.thinking : t.send}
            </button>
          </form>
        </div>
      </div>

      {/* Mandatory Clinical Notice at Bottom */}
      <div className="rounded-xl bg-amber-50 p-4 border border-amber-300 text-xs text-amber-950 shadow-xs flex items-start gap-2.5">
        <span className="text-base leading-none">⚠️</span>
        <div className="space-y-0.5">
          <strong className="font-bold">{t.medicalNotice} </strong>
          <span className="font-semibold text-amber-900">{t.disclaimerText}</span>
        </div>
      </div>
    </div>
  );
}
