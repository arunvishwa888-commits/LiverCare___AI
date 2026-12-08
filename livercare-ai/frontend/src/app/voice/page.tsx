"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { voiceAPI, VoiceLanguageInfo, VoiceCommandResponse } from "@/lib/api";
import { VOICE_CONFIG, SPEED_OPTIONS } from "@/config/voiceConfig";

interface MessageItem {
  id: string;
  sender: "user" | "ai";
  text: string;
  language: string;
  action_type?: string;
  action_data?: any;
  timestamp: string;
}

// Robust fallback language definitions so UI is never empty
const DEFAULT_LANGUAGES: VoiceLanguageInfo[] = [
  {
    code: "en",
    name: "English",
    native_name: "English",
    locale: "en-IN",
    icon: "🇬🇧",
    tts_voice: "en-US-JennyNeural",
    sample_prompts: [
      "What foods help liver health?",
      "How can I lower my ALT enzyme?",
      "Can fatty liver be reversed?",
      "Log breakfast 2 boiled eggs and green tea",
    ],
  },
  {
    code: "ta",
    name: "Tamil",
    native_name: "தமிழ்",
    locale: "ta-IN",
    icon: "🇮🇳",
    tts_voice: "ta-IN-PallaviNeural",
    sample_prompts: [
      "கல்லீரல் ஆரோக்கியத்திற்கு என்ன உணவு நல்லது?",
      "ALT என்சைம் அளவை எப்படிக் குறைப்பது?",
      "கொழுப்பு கல்லீரலை சரிசெய்ய முடியுமா?",
      "மதிய உணவு தயிர் சாதம் பதிவு செய்",
    ],
  },
  {
    code: "hi",
    name: "Hindi",
    native_name: "हिंदी",
    locale: "hi-IN",
    icon: "🇮🇳",
    tts_voice: "hi-IN-SwaraNeural",
    sample_prompts: [
      "लिवर को स्वस्थ रखने के लिए क्या खाएं?",
      "ALT एंजाइम को कैसे कम करें?",
      "फैटी लिवर को कैसे ठीक करें?",
      "लंच में दाल रोटी और सलाद दर्ज करें",
    ],
  },
];

// Strict speech recognition language codes for Tamil, Hindi, and English
const SPEECH_RECOGNITION_LOCALES: Record<string, string> = {
  en: "en-IN",
  ta: "ta-IN",
  hi: "hi-IN",
};

export default function VoiceAIPage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const router = useRouter();

  const [languages, setLanguages] = useState<VoiceLanguageInfo[]>(DEFAULT_LANGUAGES);
  const [selectedLang, setSelectedLang] = useState<string>("en");
  const [selectedVoice, setSelectedVoice] = useState<string>(
    VOICE_CONFIG.languages.en.defaultVoice
  );
  const [selectedSpeed, setSelectedSpeed] = useState<string>(
    VOICE_CONFIG.languages.en.defaultRate
  );

  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [manualText, setManualText] = useState("");
  const [processing, setProcessing] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [micPermissionDenied, setMicPermissionDenied] = useState(false);
  const [isBrowserSupported, setIsBrowserSupported] = useState(true);

  const [messages, setMessages] = useState<MessageItem[]>([
    {
      id: "welcome",
      sender: "ai",
      text: "Hello! I am your LiverCare Multi-lingual Voice AI Companion. You can speak to me in English, தமிழ், or हिंदी to ask liver wellness questions or log meals hands-free.",
      language: "en",
      timestamp: "Just now",
    },
  ]);

  const recognitionRef = useRef<any>(null);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);

  // Check browser speech recognition capability
  useEffect(() => {
    if (typeof window !== "undefined") {
      const supported = Boolean(
        (window as any).SpeechRecognition ||
        (window as any).webkitSpeechRecognition
      );
      setIsBrowserSupported(supported);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/login");
      return;
    }

    if (isAuthenticated) {
      voiceAPI
        .getLanguages()
        .then((res) => {
          if (res && res.length > 0) {
            setLanguages(res);
          }
        })
        .catch(() => {});
    }
  }, [isAuthenticated, authLoading, router]);

  // Update default voice and reset speech/listening when language changes
  useEffect(() => {
    const langConf = VOICE_CONFIG.languages[selectedLang];
    if (langConf) {
      setSelectedVoice(langConf.defaultVoice);
      setSelectedSpeed(langConf.defaultRate);
    }
    stopSpeaking();
    stopListening();
    setErrorMessage(null);
    setTranscript("");
  }, [selectedLang]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopSpeaking();
      stopListening();
    };
  }, []);

  /**
   * Stop audio playback
   */
  const stopSpeaking = useCallback(() => {
    if (activeAudioRef.current) {
      try {
        activeAudioRef.current.pause();
        activeAudioRef.current.currentTime = 0;
      } catch {}
      activeAudioRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {}
    }
    setIsSpeaking(false);
  }, []);

  /**
   * Enhanced Browser Speech Synthesis fallback if neural audio streaming is unavailable.
   */
  const fallbackBrowserSpeech = useCallback((text: string, langCode: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setIsSpeaking(false);
      return;
    }

    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      const targetLocale = SPEECH_RECOGNITION_LOCALES[langCode] || "en-IN";
      utterance.lang = targetLocale;

      utterance.rate =
        selectedSpeed === "-15%"
          ? 0.85
          : selectedSpeed === "+15%"
          ? 1.15
          : selectedSpeed === "+25%"
          ? 1.25
          : 1.0;
      utterance.pitch = 1.0;

      const voices = window.speechSynthesis.getVoices();
      if (voices && voices.length > 0) {
        const langConfig = VOICE_CONFIG.languages[langCode];
        const patterns = langConfig ? langConfig.browserFallbackVoicePattern : [];

        let matchedVoice = voices.find((v) =>
          patterns.some((pattern) =>
            v.name.toLowerCase().includes(pattern.toLowerCase())
          )
        );

        if (!matchedVoice) {
          matchedVoice = voices.find((v) =>
            v.lang.toLowerCase().startsWith(langCode.toLowerCase())
          );
        }

        if (matchedVoice) {
          utterance.voice = matchedVoice;
        }
      }

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);

      window.speechSynthesis.speak(utterance);
    } catch (e) {
      console.error("Browser speech fallback failed:", e);
      setIsSpeaking(false);
    }
  }, [selectedSpeed]);

  /**
   * Primary Speech Engine: Plays studio-grade 24kHz Neural MP3 audio from backend /api/voice/tts.
   */
  const speakText = useCallback((text: string, langCode: string, customVoice?: string) => {
    stopSpeaking();

    const voiceToUse = customVoice || selectedVoice;
    const audioUrl = voiceAPI.getTTSAudioUrl(
      text,
      langCode,
      voiceToUse,
      selectedSpeed
    );

    try {
      const audio = new Audio(audioUrl);
      activeAudioRef.current = audio;

      audio.onplay = () => setIsSpeaking(true);
      audio.onended = () => {
        setIsSpeaking(false);
        activeAudioRef.current = null;
      };
      audio.onerror = (e) => {
        console.warn(
          "Neural audio playback error, falling back to enhanced browser voice:",
          e
        );
        activeAudioRef.current = null;
        fallbackBrowserSpeech(text, langCode);
      };

      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise.catch((err) => {
          console.warn("Audio autoplay blocked or failed, using fallback:", err);
          fallbackBrowserSpeech(text, langCode);
        });
      }
    } catch (err) {
      console.warn("Audio constructor error, using fallback:", err);
      fallbackBrowserSpeech(text, langCode);
    }
  }, [selectedVoice, selectedSpeed, stopSpeaking, fallbackBrowserSpeech]);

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
        const permMsg =
          selectedLang === "ta"
            ? "மைக்ரோஃபோன் அனுமதி மறுக்கப்பட்டுள்ளது. தயவுசெய்து உங்கள் முகவரிப் பட்டியில் மைக்ரோஃபோன் அனுமதியை இயக்கவும்."
            : selectedLang === "hi"
            ? "माइक्रोफ़ोन की अनुमति अस्वीकार कर दी गई है। कृपया अपने ब्राउज़र के एड्रेस बार में माइक्रोफ़ोन की अनुमति दें।"
            : "Microphone permission was denied. Please allow microphone access in your browser address bar (lock/camera icon) to speak.";
        setErrorMessage(permMsg);
        return false;
      }
      return true;
    }
  };

  /**
   * Stop active speech recognition safely
   */
  const stopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {}
      recognitionRef.current = null;
    }
    setIsListening(false);
  };

  /**
   * Start SpeechRecognition configured for Tamil (ta-IN), Hindi (hi-IN), or English (en-IN)
   */
  const startListening = async () => {
    stopSpeaking();
    setErrorMessage(null);
    setTranscript("");

    if (!isBrowserSupported) {
      setErrorMessage(
        selectedLang === "ta"
          ? "உங்கள் உலாவியில் குரல் அறிதல் ஆதரிக்கப்படவில்லை. தயவுசெய்து Google Chrome அல்லது Microsoft Edge-ஐப் பயன்படுத்தவும்."
          : selectedLang === "hi"
          ? "इस ब्राउज़र में स्पीच रिकग्निशन समर्थित नहीं है। कृपया Google Chrome या Microsoft Edge का उपयोग करें।"
          : "Speech recognition is not supported in this browser. Please use Google Chrome or Microsoft Edge."
      );
      return;
    }

    const hasPermission = await requestMicrophoneAccess();
    if (!hasPermission) return;

    // Clean up any existing recognition instance
    stopListening();

    try {
      const SpeechRecognition =
        (window as any).SpeechRecognition ||
        (window as any).webkitSpeechRecognition;

      const recognition = new SpeechRecognition();
      recognitionRef.current = recognition;

      recognition.continuous = false;
      recognition.interimResults = true; // Live transcription as the user speaks!
      recognition.maxAlternatives = 1;

      // CRITICAL: Explicitly set recognition language locale before every start()
      const targetLocale = SPEECH_RECOGNITION_LOCALES[selectedLang] || "en-IN";
      recognition.lang = targetLocale;

      let finalSpokenText = "";

      recognition.onstart = () => {
        setIsListening(true);
        setErrorMessage(null);
      };

      recognition.onresult = (event: any) => {
        let interim = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const item = event.results[i];
          if (item.isFinal) {
            finalSpokenText += item[0].transcript;
          } else {
            interim += item[0].transcript;
          }
        }
        const currentText = finalSpokenText || interim;
        setTranscript(currentText);
      };

      recognition.onerror = (event: any) => {
        console.warn("Speech recognition error:", event.error);
        setIsListening(false);
        const errType = event.error;

        if (errType === "not-allowed" || errType === "permission-denied") {
          setMicPermissionDenied(true);
          setErrorMessage(
            selectedLang === "ta"
              ? "மைக்ரோஃபோன் அனுமதி மறுக்கப்பட்டுள்ளது. உங்கள் உலாவியில் மைக்ரோஃபோன் அனுமதியை இயக்கவும்."
              : selectedLang === "hi"
              ? "माइक्रोफ़ोन अनुमति अस्वीकृत। कृपया अपने ब्राउज़र में माइक्रोफ़ोन अनुमति दें।"
              : "Microphone permission was denied. Please allow microphone access in your browser."
          );
        } else if (errType === "no-speech") {
          setErrorMessage(
            selectedLang === "ta"
              ? "குரல் எதுவும் கேட்கவில்லை. தயவுசெய்து மைக்ரோஃபோனுக்கு அருகில் பேசவும்."
              : selectedLang === "hi"
              ? "कोई आवाज़ नहीं सुनी गई। कृपया माइक्रोफ़ोन के पास आकर स्पष्ट बोलें।"
              : "No speech detected. Please speak closer to your microphone and try again."
          );
        } else if (errType === "network") {
          setErrorMessage(
            selectedLang === "ta"
              ? "குரல் அறிதலில் இணையப் பிழை ஏற்பட்டது. இணைய இணைப்பைச் சரிபார்க்கவும்."
              : selectedLang === "hi"
              ? "नेटवर्क त्रुटि। कृपया अपना इंटरनेट कनेक्शन जांचें।"
              : "Network error occurred during speech recognition. Please check your internet connection."
          );
        } else if (errType === "language-not-supported") {
          setErrorMessage(
            selectedLang === "ta"
              ? "இந்த மொழிக்கான குரல் அறிதல் உங்கள் உலாவியில் ஆதரிக்கப்படவில்லை."
              : selectedLang === "hi"
              ? "इस भाषा के लिए स्पीच रिकग्निशन समर्थित नहीं है।"
              : "Speech recognition is not supported for this language on your browser."
          );
        }
      };

      recognition.onend = () => {
        setIsListening(false);
        if (finalSpokenText.trim()) {
          handleSendCommand(finalSpokenText.trim(), selectedLang);
        }
      };

      recognition.start();
    } catch (err: any) {
      console.error("Speech recognition start failed:", err);
      setIsListening(false);
      setErrorMessage("Could not start microphone session. Please check browser settings or permissions.");
    }
  };

  /**
   * Toggle listening session on / off
   */
  const toggleListening = () => {
    if (isSpeaking) {
      stopSpeaking();
    }

    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  /**
   * Send recognized transcript to Voice AI backend
   */
  const handleSendCommand = async (text: string, lang: string) => {
    if (!text.trim()) return;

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
    setErrorMessage(null);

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
    } catch (err: any) {
      const detailMsg =
        err?.response?.data?.detail ||
        err?.message ||
        "Sorry, I had trouble processing your voice query. Please try again.";
      const errorMsg: MessageItem = {
        id: (Date.now() + 1).toString(),
        sender: "ai",
        text: detailMsg,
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

  const testCurrentVoice = () => {
    const testPhrases: Record<string, string> = {
      en: "Hello! This is Jenny, your natural American English liver wellness assistant.",
      ta: "வணக்கம்! நான் உங்கள் கல்லீரல் நலப் பயிற்சியாளர். நலமாக இருக்கிறீர்களா?",
      hi: "नमस्ते! मैं आपकी लिवर केयर वॉइस असिस्टेंट हूँ। मैं आपकी क्या मदद कर सकती हूँ?",
    };
    speakText(testPhrases[selectedLang] || testPhrases.en, selectedLang);
  };

  // Font family selector for authentic Tamil and Devanagari rendering
  const fontFamilyStyle =
    selectedLang === "ta"
      ? {
          fontFamily:
            "'Noto Sans Tamil', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        }
      : selectedLang === "hi"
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

  const activeLangObj = languages.find((l) => l.code === selectedLang) || DEFAULT_LANGUAGES[0];
  const activeVoiceConfig = VOICE_CONFIG.languages[selectedLang];
  const activeVoiceInfo = activeVoiceConfig?.availableVoices.find(
    (v) => v.id === selectedVoice
  );

  return (
    <div
      style={fontFamilyStyle}
      className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-8 transition-all"
    >
      {/* Webfont loader for Noto Sans Tamil & Devanagari */}
      {/* eslint-disable-next-line @next/next/no-page-custom-font */}
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;500;600;700&family=Noto+Sans+Tamil:wght@400;500;600;700&display=swap"
      />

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

        {/* Language Selection Switcher & Settings Toggle */}
        <div className="flex items-center gap-3">
          <div className="flex gap-2 bg-gray-100 p-1.5 rounded-2xl border">
            {languages.map((lang) => (
              <button
                key={lang.code}
                type="button"
                onClick={() => {
                  setSelectedLang(lang.code);
                  stopSpeaking();
                  stopListening();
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

          <button
            type="button"
            onClick={() => setShowSettings(!showSettings)}
            className={`p-2 rounded-xl border text-sm font-semibold transition-all flex items-center gap-1.5 ${
              showSettings
                ? "bg-primary-50 text-primary-700 border-primary-300 shadow-xs"
                : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50"
            }`}
            title="Configure Neural Voice & Speed"
          >
            <span>⚙️</span>
            <span className="hidden sm:inline text-xs">Voice Settings</span>
          </button>
        </div>
      </div>

      {/* Browser Support Notice if needed */}
      {!isBrowserSupported && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-900 flex items-start gap-2.5">
          <span className="text-base">⚠️</span>
          <div>
            <strong className="font-bold">Browser Recommendation: </strong>
            <span>
              Web Speech recognition works best in <strong>Google Chrome</strong> or <strong>Microsoft Edge</strong>. If voice input is inactive on your browser, you can also type below or click any of the sample prompts!
            </span>
          </div>
        </div>
      )}

      {/* Voice Configuration Tray (Expandable) */}
      {showSettings && (
        <div className="card p-5 bg-gradient-to-r from-teal-50 via-white to-primary-50 border-primary-300 shadow-sm transition-all space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-3">
            <div>
              <h2 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                <span>🔊</span>
                <span>Neural Voice Settings ({activeLangObj?.name})</span>
                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-teal-100 text-teal-800 border border-teal-300">
                  ⚡ Studio 24kHz HD
                </span>
              </h2>
              <p className="text-xs text-gray-600 mt-0.5">
                Powered by high-definition neural synthesis for clear, natural, and human-like spoken responses.
              </p>
            </div>

            <button
              type="button"
              onClick={testCurrentVoice}
              disabled={isSpeaking}
              className="px-3.5 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-xs transition-all flex items-center gap-1.5 self-start sm:self-auto"
            >
              <span>{isSpeaking ? "🔊 Speaking..." : "▶ Test Voice"}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Voice Model Selector */}
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Select Natural Voice Profile:
              </label>
              <select
                value={selectedVoice}
                onChange={(e) => {
                  setSelectedVoice(e.target.value);
                  stopSpeaking();
                }}
                className="w-full text-xs rounded-xl border-gray-300 bg-white py-2 px-3 shadow-xs focus:border-primary-500 focus:ring-primary-500 font-medium"
              >
                {activeVoiceConfig?.availableVoices.map((voice) => (
                  <option key={voice.id} value={voice.id}>
                    {voice.name} {voice.recommended ? "★ (Recommended)" : ""}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-gray-500 mt-1">
                Active: {activeVoiceInfo?.name || selectedVoice}
              </p>
            </div>

            {/* Speaking Rate / Speed Selector */}
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Speaking Speed / Pacing:
              </label>
              <select
                value={selectedSpeed}
                onChange={(e) => {
                  setSelectedSpeed(e.target.value);
                  stopSpeaking();
                }}
                className="w-full text-xs rounded-xl border-gray-300 bg-white py-2 px-3 shadow-xs focus:border-primary-500 focus:ring-primary-500 font-medium"
              >
                {SPEED_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-gray-500 mt-1">
                Pacing offset: {selectedSpeed}
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT COLUMN: Interactive Microphone Arena (5 cols) */}
        <div className="lg:col-span-5 card p-8 bg-gradient-to-b from-teal-900 via-primary-950 to-gray-950 text-white flex flex-col items-center justify-between text-center min-h-[500px] relative overflow-hidden shadow-xl border border-teal-500/30">
          <div className="space-y-1 relative z-10">
            <div className="flex items-center justify-center gap-2">
              <span className="text-xs uppercase font-extrabold tracking-widest text-teal-300 bg-teal-950/80 px-2.5 py-0.5 rounded-md border border-teal-500/40">
                {activeLangObj?.name} Mode ({SPEECH_RECOGNITION_LOCALES[selectedLang] || "en-IN"})
              </span>
            </div>
            <p className="text-[11px] text-teal-200/80">
              Voice: {activeVoiceInfo?.name || selectedVoice}
            </p>
            <h2 className="text-xl font-bold text-white pt-1">
              {isListening
                ? selectedLang === "ta"
                  ? "உங்கள் குரலைக் கேட்கிறது (தமிழ்)..."
                  : selectedLang === "hi"
                  ? "आपकी आवाज़ सुन रहा हूँ (हिंदी)..."
                  : "Listening to your voice (English)..."
                : isSpeaking
                ? "Speaking answer..."
                : "Tap Microphone to Speak"}
            </h2>
          </div>

          {/* Error Message Display if Permission Denied or Recognition Error */}
          {errorMessage && (
            <div className="w-full p-3 bg-rose-950/90 border border-rose-500/50 rounded-xl text-xs text-rose-200 flex items-start gap-2 text-left relative z-10 animate-fadeIn my-2">
              <span className="text-sm shrink-0">⚠️</span>
              <div className="space-y-0.5">
                <span className="leading-snug block">{errorMessage}</span>
                {micPermissionDenied && (
                  <span className="text-[10px] text-rose-300 block">
                    Hint: Click the camera/microphone icon in the browser address bar and select &quot;Always allow&quot;.
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Central Animated Mic Button */}
          <div className="relative my-6 flex items-center justify-center">
            {/* Glowing audio wave rings */}
            {isListening && (
              <>
                <div className="absolute w-48 h-48 rounded-full bg-teal-500/30 animate-ping pointer-events-none" />
                <div className="absolute w-40 h-40 rounded-full bg-teal-400/40 animate-pulse pointer-events-none" />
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
              <div className="p-3 bg-white/10 rounded-xl text-xs text-teal-100 italic border border-white/10 flex items-center gap-2 justify-center">
                <span className="h-2 w-2 rounded-full bg-teal-400 animate-pulse" />
                <span>&ldquo;{transcript}&rdquo;</span>
              </div>
            ) : isListening ? (
              <p className="text-xs text-teal-200/90 animate-pulse">
                🎙️ Speak now in {activeLangObj.native_name}...
              </p>
            ) : (
              <p className="text-xs text-teal-200/70">
                Speak commands like &ldquo;{activeLangObj.sample_prompts[0]}&rdquo;
              </p>
            )}

            {isSpeaking && (
              <button
                type="button"
                onClick={stopSpeaking}
                className="text-xs font-semibold px-4 py-1.5 rounded-full bg-white/20 hover:bg-white/30 text-white transition-colors border border-white/20"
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
            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 border-b pb-2 flex items-center justify-between">
              <span>Voice Interaction Feed</span>
              <span className="text-[10px] text-teal-700 bg-teal-50 px-2 py-0.5 rounded-md font-semibold">
                Studio Neural Audio
              </span>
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
                      <div className="pt-1 flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => speakText(msg.text, msg.language)}
                          className="text-[11px] font-semibold text-primary-700 hover:text-primary-900 flex items-center gap-1 bg-white/70 px-2.5 py-1 rounded-lg border border-primary-200 shadow-2xs hover:bg-white"
                        >
                          🔊 Listen (Neural)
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
