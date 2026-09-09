"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import {
  chatAPI,
  ChatMessageItem,
  ChatQueryResponse,
  CitationItem,
  patientAPI,
  PatientProfile,
} from "@/lib/api";

export default function ChatAssistantPage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const router = useRouter();

  const [patient, setPatient] = useState<PatientProfile | null>(null);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [topics, setTopics] = useState<string[]>([]);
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
      Promise.all([
        patientAPI.getProfile().catch(() => null),
        chatAPI.getHistory().catch(() => []),
        chatAPI.getTopics().catch(() => []),
      ])
        .then(([pat, hist, top]) => {
          if (pat) setPatient(pat);
          setMessages(hist);
          setTopics(top);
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

    // Optimistic user message append
    const tempUserMsg: ChatMessageItem = {
      id: Date.now().toString(),
      role: "user",
      content: userText,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUserMsg]);

    try {
      const response: ChatQueryResponse = await chatAPI.ask(userText);

      const assistantMsg: ChatMessageItem = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: response.assistant_message,
        citations: response.citations,
        confidence: response.confidence,
        context_used: response.context_used,
        suggested_followups: response.suggested_followups,
        created_at: response.created_at,
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch {
      setError("Failed to get response from AI Health Assistant. Please retry.");
    } finally {
      setSending(false);
    }
  };

  const handleClearHistory = async () => {
    if (confirm("Are you sure you want to clear your conversation history?")) {
      try {
        await chatAPI.clearHistory();
        setMessages([]);
      } catch {
        setError("Failed to clear history.");
      }
    }
  };

  if (authLoading || loading) {
    return (
      <div className="flex min-h-[80vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
      {/* Header & Personal Grounding Context Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-3xl">🤖</span>
            <h1 className="text-2xl sm:text-3xl font-black text-gray-900">
              Generative AI Health Assistant (RAG)
            </h1>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-gray-600">
            Grounded in AASLD/EASL clinical hepatology guidelines & your personal biomarkers.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {messages.length > 0 && (
            <button
              onClick={handleClearHistory}
              className="text-xs text-red-600 hover:text-red-800 font-semibold px-3 py-1.5 rounded-lg border border-red-200 bg-red-50"
            >
              🗑️ Clear Chat
            </button>
          )}
          <Link href="/health-profile" className="btn-secondary text-xs">
            🫁 View Health Scores
          </Link>
        </div>
      </div>

      {/* Patient Biomarker Grounding Pill */}
      {patient && (
        <div className="p-3 bg-gradient-to-r from-teal-50 via-primary-50 to-blue-50 rounded-xl border border-primary-200 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-green-500 animate-pulse" />
            <span className="font-bold text-primary-900">
              Clinical Context Active:
            </span>
            <span className="text-primary-800">
              {patient.name} • BMI {patient.bmi} kg/m² • {patient.diet_type}
            </span>
          </div>
          <span className="text-[11px] font-semibold text-primary-700 bg-white/80 px-2 py-0.5 rounded-md border border-primary-200">
            Evidence-Grounded RAG
          </span>
        </div>
      )}

      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-xs text-red-700">
          {error}
        </div>
      )}

      {/* Main Chat Conversation Container */}
      <div className="card p-4 sm:p-6 min-h-[500px] flex flex-col justify-between space-y-6">
        {/* Messages Feed */}
        <div className="space-y-6 overflow-y-auto max-h-[520px] pr-2">
          {messages.length === 0 ? (
            <div className="text-center py-12 space-y-4">
              <div className="text-5xl">🩺</div>
              <h2 className="text-lg font-bold text-gray-800">
                Ask anything about your liver wellness & lab reports
              </h2>
              <p className="text-xs text-gray-500 max-w-md mx-auto">
                Our RAG assistant retrieves evidence from official hepatology consensus guidelines (AASLD, EASL, ACG) and personalizes answers to your logged values.
              </p>

              {/* Starter Question Chips */}
              <div className="pt-4 max-w-xl mx-auto space-y-2">
                <span className="text-xs uppercase font-bold text-gray-400 block">
                  Suggested Questions to Start:
                </span>
                <div className="flex flex-col gap-2 text-left">
                  {topics.map((t, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSendMessage(t)}
                      className="p-3 rounded-xl border border-gray-200 bg-gray-50/70 hover:bg-primary-50 hover:border-primary-300 text-xs text-gray-800 font-medium transition-all flex items-center justify-between"
                    >
                      <span>💬 {t}</span>
                      <span className="text-primary-600 font-bold text-xs">→</span>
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
                  className={`max-w-[90%] sm:max-w-[80%] rounded-2xl p-4 sm:p-5 text-xs sm:text-sm space-y-3 shadow-xs ${
                    msg.role === "user"
                      ? "bg-primary-600 text-white rounded-br-none"
                      : "bg-gray-50 text-gray-900 rounded-bl-none border border-gray-200"
                  }`}
                >
                  <div className="flex justify-between items-center gap-4 border-b pb-2 border-gray-200/40">
                    <span className="font-bold text-[11px] opacity-80 flex items-center gap-1.5">
                      {msg.role === "user" ? "👤 You" : "🤖 LiverCare Clinical AI"}
                    </span>
                    <span className="text-[10px] opacity-60">
                      {new Date(msg.created_at).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>

                  {/* Message Body */}
                  <div className="leading-relaxed whitespace-pre-wrap font-normal">
                    {msg.content}
                  </div>

                  {/* Citations & Evidence Drawer for Assistant */}
                  {msg.role === "assistant" && msg.citations && msg.citations.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-gray-200/70 space-y-2">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-primary-800 block">
                        📚 Clinical Evidence & Guideline Citations:
                      </span>
                      <div className="space-y-1.5">
                        {msg.citations.map((c, cIdx) => (
                          <div
                            key={cIdx}
                            className="p-2 bg-white rounded-lg border border-gray-200 text-[11px] space-y-0.5"
                          >
                            <div className="flex justify-between items-start">
                              <span className="font-bold text-gray-800">
                                [{cIdx + 1}] {c.title}
                              </span>
                              <span className="text-[9px] font-semibold px-1.5 py-0.2 rounded bg-green-100 text-green-800 whitespace-nowrap ml-2">
                                {c.evidence_level}
                              </span>
                            </div>
                            <p className="text-[10px] text-gray-500">
                              Source: {c.source} ({c.year})
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Suggested Follow-Up Prompts */}
                  {msg.role === "assistant" && msg.suggested_followups && msg.suggested_followups.length > 0 && (
                    <div className="pt-2 border-t border-gray-200 space-y-1.5">
                      <span className="text-[10px] font-bold text-gray-500 block">
                        Suggested Follow-Up:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {msg.suggested_followups.map((follow, fIdx) => (
                          <button
                            key={fIdx}
                            onClick={() => handleSendMessage(follow)}
                            disabled={sending}
                            className="text-[11px] px-2.5 py-1 rounded-lg bg-primary-100/70 hover:bg-primary-600 hover:text-white text-primary-800 font-medium transition-colors text-left"
                          >
                            ↳ {follow}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}

          {sending && (
            <div className="flex items-center gap-2 text-xs text-primary-700 p-2">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-primary-600 border-t-transparent" />
              Retrieving guidelines and analyzing your biomarkers...
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <div className="pt-3 border-t">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage(inputMessage);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              placeholder="Ask anything about liver diets, ALT/AST, coffee, exercise..."
              className="input-field text-sm flex-1"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              disabled={sending}
            />
            <button
              type="submit"
              disabled={sending || !inputMessage.trim()}
              className="btn-primary text-sm px-6 bg-gradient-to-r from-primary-600 to-teal-600"
            >
              {sending ? "Thinking..." : "Send →"}
            </button>
          </form>
        </div>
      </div>

      {/* Mandatory Clinical Disclaimer */}
      <div className="rounded-lg bg-amber-50 p-3.5 border border-amber-200 text-xs text-amber-900">
        <strong>Medical Notice: </strong> LiverCare Generative AI Assistant provides educational decision support and guideline citations. It does not provide clinical diagnoses or adjust medical dosages. Always consult your gastroenterologist.
      </div>
    </div>
  );
}
