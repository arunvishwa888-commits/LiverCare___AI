"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { Mic, MicOff, Volume2, VolumeX, Sparkles, AlertCircle, CheckCircle, Info } from "lucide-react";
import { playExplanationAudio, stopAnyActiveAudio } from "@/lib/audioPlayer";

export type SupportedLanguage = "en" | "ta" | "hi";

interface LanguageOption {
  code: SupportedLanguage;
  locale: string;
  name: string;
  nativeName: string;
  flag: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: "en", locale: "en-IN", name: "English", nativeName: "English", flag: "🇬🇧" },
  { code: "ta", locale: "ta-IN", name: "Tamil", nativeName: "தமிழ்", flag: "🇮🇳" },
  { code: "hi", locale: "hi-IN", name: "Hindi", nativeName: "हिंदी", flag: "🇮🇳" },
];

export interface FeatureVoiceAssistantProps {
  featureName: string;
  featureDescription?: string;
  samplePrompts: Record<SupportedLanguage, string[]>;
  onExecuteCommand: (
    transcript: string,
    language: SupportedLanguage
  ) => Promise<{ replyText: string; actionTaken?: string } | string | null | void>;
  className?: string;
}

export default function FeatureVoiceAssistant({
  featureName,
  featureDescription,
  samplePrompts,
  onExecuteCommand,
  className = "",
}: FeatureVoiceAssistantProps) {
  const [selectedLang, setSelectedLang] = useState<SupportedLanguage>("en");
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [transcript, setTranscript] = useState<string>("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [micPermissionDenied, setMicPermissionDenied] = useState(false);
  const [isBrowserSupported, setIsBrowserSupported] = useState(true);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [assistantReply, setAssistantReply] = useState<string | null>(null);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  const recognitionRef = useRef<any>(null);
  const activeUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  // Check browser support on mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      const supported = Boolean(
        (window as any).SpeechRecognition ||
        (window as any).webkitSpeechRecognition
      );
      setIsBrowserSupported(supported);
    }
  }, []);

  // Cancel any speech synthesis on unmount or language change
  useEffect(() => {
    return () => {
      stopSpeaking();
      stopListening();
    };
  }, []);

  useEffect(() => {
    stopSpeaking();
    stopListening();
    setErrorMessage(null);
    setVoiceNotice(null);
  }, [selectedLang]);

  const stopSpeaking = useCallback(() => {
    stopAnyActiveAudio();
    setIsSpeaking(false);
  }, []);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {}
      recognitionRef.current = null;
    }
    setIsListening(false);
  }, []);

  /**
   * Spoken voice replies with Neural TTS (supporting Tamil, English, Hindi)
   */
  const speakReply = useCallback(
    (text: string, langCode: SupportedLanguage) => {
      stopSpeaking();
      setVoiceNotice(null);

      playExplanationAudio(text, langCode, "assistant-voice-reply", {
        onStart: () => setIsSpeaking(true),
        onEnd: () => setIsSpeaking(false),
        onError: () => setIsSpeaking(false),
      });
    },
    [stopSpeaking]
  );

  /**
   * Request microphone permission explicitly via getUserMedia
   */
  const requestMicrophoneAccess = async (): Promise<boolean> => {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      return true;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((track) => track.stop());
      setMicPermissionDenied(false);
      return true;
    } catch (err: any) {
      if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
        setMicPermissionDenied(true);
        setErrorMessage(
          "Microphone permission denied. Please allow microphone access in your browser address bar (lock/camera icon) to speak."
        );
        return false;
      }
      return true;
    }
  };

  /**
   * Handle parsed voice command result
   */
  const handleProcessTranscript = async (text: string) => {
    setProcessing(true);
    setActionSuccess(null);
    setAssistantReply(null);
    try {
      const result = await onExecuteCommand(text, selectedLang);
      if (typeof result === "string") {
        setAssistantReply(result);
        speakReply(result, selectedLang);
      } else if (result && typeof result === "object") {
        setAssistantReply(result.replyText);
        if (result.actionTaken) {
          setActionSuccess(result.actionTaken);
        }
        speakReply(result.replyText, selectedLang);
      }
    } catch (err: any) {
      const errMsg = err?.message || "Failed to process voice command. Please try again.";
      setErrorMessage(errMsg);
    } finally {
      setProcessing(false);
    }
  };

  /**
   * Start SpeechRecognition with strict language configuration before start()
   */
  const startListening = async () => {
    stopSpeaking();
    setErrorMessage(null);
    setTranscript("");
    setActionSuccess(null);
    setVoiceNotice(null);

    if (!isBrowserSupported) {
      setErrorMessage(
        "Speech recognition is not supported in this browser. Please use Google Chrome or Microsoft Edge for voice interaction."
      );
      return;
    }

    const hasPermission = await requestMicrophoneAccess();
    if (!hasPermission) return;

    try {
      const SpeechRecognition =
        (window as any).SpeechRecognition ||
        (window as any).webkitSpeechRecognition;

      stopListening();

      const recognition = new SpeechRecognition();
      recognitionRef.current = recognition;

      recognition.continuous = false;
      recognition.interimResults = false;

      // Map selected language to recognition.lang before starting
      const langConfig = SUPPORTED_LANGUAGES.find((l) => l.code === selectedLang);
      const targetLocale = langConfig ? langConfig.locale : "en-IN";
      recognition.lang = targetLocale;

      recognition.onstart = () => {
        setIsListening(true);
        setErrorMessage(null);
      };

      recognition.onresult = (event: any) => {
        const text = event.results[0]?.[0]?.transcript || "";
        setTranscript(text);
        setIsListening(false);
        if (text.trim()) {
          handleProcessTranscript(text.trim());
        }
      };

      recognition.onerror = (event: any) => {
        setIsListening(false);
        const errType = event.error;

        if (errType === "not-allowed" || errType === "service-not-allowed") {
          setMicPermissionDenied(true);
          setErrorMessage(
            "Microphone access blocked. Click the lock/tune icon in your browser address bar and set Microphone to 'Allow'."
          );
        } else if (errType === "no-speech") {
          setErrorMessage("No speech detected. Please speak closer to your microphone and try again.");
        } else if (errType === "language-not-supported") {
          setErrorMessage(
            `Speech recognition in ${langConfig?.name} (${targetLocale}) is not supported on this browser/OS. Try English.`
          );
        } else if (errType === "network") {
          setErrorMessage("Speech recognition network error. Ensure your internet connection is active.");
        } else if (errType === "audio-capture") {
          setErrorMessage("No microphone was detected. Please plug in a microphone or headset.");
        } else {
          setErrorMessage(`Voice recognition error: ${errType}`);
        }
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.start();
    } catch (err: any) {
      console.error("SpeechRecognition start exception:", err);
      setIsListening(false);
      setErrorMessage(`Failed to activate speech listener: ${err?.message || err}`);
    }
  };

  const toggleListening = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  const currentLangMeta = SUPPORTED_LANGUAGES.find((l) => l.code === selectedLang) || SUPPORTED_LANGUAGES[0];
  const promptsForLang = samplePrompts[selectedLang] || [];

  return (
    <div
      className={`rounded-2xl border border-teal-200 bg-gradient-to-r from-teal-50/70 via-white to-primary-50/70 p-4 sm:p-5 shadow-xs transition-all ${className}`}
    >
      {/* Top Header & Language Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-teal-100 pb-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 text-white shadow-xs">
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
              <span>{featureName} Voice Assistant</span>
              <span className="inline-flex items-center rounded-full bg-teal-100 px-2 py-0.5 text-[10px] font-extrabold uppercase text-teal-800">
                Multi-lingual
              </span>
            </h3>
            {featureDescription && (
              <p className="text-xs text-gray-500">{featureDescription}</p>
            )}
          </div>
        </div>

        {/* 3-Language Selector Tabs */}
        <div className="flex items-center gap-1.5 self-start sm:self-auto rounded-xl bg-gray-100 p-1 border border-gray-200">
          {SUPPORTED_LANGUAGES.map((lang) => (
            <button
              key={lang.code}
              type="button"
              onClick={() => setSelectedLang(lang.code)}
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold transition-all ${
                selectedLang === lang.code
                  ? "bg-white text-teal-800 shadow-xs border border-gray-200"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              <span>{lang.flag}</span>
              <span>{lang.nativeName}</span>
              <span className="text-[10px] text-gray-400 font-normal">({lang.locale})</span>
            </button>
          ))}
        </div>
      </div>

      {/* Browser Support Warning Banner */}
      {!isBrowserSupported && (
        <div className="mt-3 flex items-start gap-2.5 rounded-xl bg-amber-50 p-3 text-xs text-amber-900 border border-amber-200">
          <AlertCircle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
          <div>
            <strong>Browser Speech Not Supported: </strong>
            Your current browser does not support the Web Speech Recognition API. For voice control in Tamil, English, and Hindi, please open this app in <strong>Google Chrome</strong> or <strong>Microsoft Edge</strong>.
          </div>
        </div>
      )}

      {/* Microphone Permission Warning Banner */}
      {micPermissionDenied && (
        <div className="mt-3 flex items-start gap-2.5 rounded-xl bg-red-50 p-3 text-xs text-red-900 border border-red-200">
          <AlertCircle className="h-4 w-4 shrink-0 text-red-600 mt-0.5" />
          <div>
            <strong>Microphone Access Blocked: </strong>
            Microphone permission was denied. Please allow microphone access in your browser settings (look for the lock/camera icon in your address bar), then click Speak again.
          </div>
        </div>
      )}

      {/* Main Interactive Mic Arena */}
      <div className="mt-4 flex flex-col sm:flex-row items-center gap-4">
        {/* Animated Mic Button */}
        <div className="relative flex items-center justify-center shrink-0">
          {isListening && (
            <div className="absolute h-16 w-16 rounded-full bg-teal-400/40 animate-ping pointer-events-none" />
          )}
          {isSpeaking && (
            <div className="absolute h-16 w-16 rounded-full bg-amber-400/40 animate-pulse pointer-events-none" />
          )}

          <button
            type="button"
            onClick={toggleListening}
            disabled={!isBrowserSupported || processing}
            className={`relative flex h-14 w-14 items-center justify-center rounded-2xl shadow-md transition-all transform hover:scale-105 active:scale-95 ${
              isListening
                ? "bg-red-500 text-white ring-4 ring-red-200 animate-pulse"
                : isSpeaking
                ? "bg-amber-500 text-white ring-4 ring-amber-200"
                : "bg-teal-600 text-white hover:bg-teal-700"
            } ${(!isBrowserSupported || processing) ? "opacity-60 cursor-not-allowed" : ""}`}
            title={
              isListening
                ? "Listening... Click to stop"
                : `Click to speak in ${currentLangMeta.name} (${currentLangMeta.locale})`
            }
          >
            {isListening ? (
              <MicOff className="h-6 w-6" />
            ) : isSpeaking ? (
              <Volume2 className="h-6 w-6 animate-bounce" />
            ) : (
              <Mic className="h-6 w-6" />
            )}
          </button>
        </div>

        {/* Live Status & Transcript Display */}
        <div className="flex-1 w-full space-y-1.5 text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-xs">
            <span className="font-bold text-gray-700">
              {isListening
                ? `🎙️ Listening in ${currentLangMeta.name} (${currentLangMeta.locale})...`
                : isSpeaking
                ? "🔊 Assistant is speaking..."
                : processing
                ? "⏳ Processing voice command..."
                : `Tap microphone to speak in ${currentLangMeta.name}`}
            </span>

            {isSpeaking && (
              <button
                type="button"
                onClick={stopSpeaking}
                className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 hover:bg-amber-200"
              >
                <VolumeX className="h-3 w-3" /> Stop Voice
              </button>
            )}
          </div>

          {/* Transcript Pill */}
          {transcript && (
            <div className="rounded-xl bg-white p-2.5 text-xs text-gray-900 border border-teal-200 shadow-2xs font-medium">
              <span className="text-gray-400 font-bold mr-1">You said:</span>
              &ldquo;{transcript}&rdquo;
            </div>
          )}

          {/* Assistant Reply Pill */}
          {assistantReply && !isListening && (
            <div className="rounded-xl bg-teal-500/10 p-2.5 text-xs text-teal-950 border border-teal-300 shadow-2xs space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-bold text-teal-800 flex items-center gap-1">
                  <span>🤖 Assistant:</span>
                </span>
                {actionSuccess && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 text-[10px] font-bold text-green-800">
                    <CheckCircle className="h-3 w-3" /> {actionSuccess}
                  </span>
                )}
              </div>
              <p className="text-xs leading-relaxed">{assistantReply}</p>
            </div>
          )}

          {/* On-screen Voice Notice (if speech fallback was text-only) */}
          {voiceNotice && (
            <p className="text-[11px] text-amber-700 italic flex items-center gap-1">
              <Info className="h-3 w-3" /> {voiceNotice}
            </p>
          )}

          {/* Error Message Box */}
          {errorMessage && (
            <div className="rounded-lg bg-red-50 p-2 text-xs text-red-700 border border-red-200 flex items-start gap-1.5 text-left">
              <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}
        </div>
      </div>

      {/* Suggested Quick Voice Prompts */}
      {promptsForLang.length > 0 && (
        <div className="mt-4 pt-3 border-t border-teal-100">
          <span className="text-[11px] font-bold text-teal-900 uppercase tracking-wider block mb-1.5">
            💡 Sample voice commands in {currentLangMeta.nativeName}:
          </span>
          <div className="flex flex-wrap gap-1.5">
            {promptsForLang.map((prompt, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setTranscript(prompt);
                  handleProcessTranscript(prompt);
                }}
                disabled={isListening || processing}
                className="rounded-lg bg-white px-2.5 py-1 text-xs text-teal-800 border border-teal-200 hover:bg-teal-600 hover:text-white transition-all shadow-2xs text-left font-medium"
              >
                🗣️ &ldquo;{prompt}&rdquo;
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
