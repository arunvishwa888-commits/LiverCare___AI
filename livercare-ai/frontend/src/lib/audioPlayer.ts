/**
 * Universal Multilingual Audio Player (English, Tamil, Hindi)
 * Uses high-quality Neural TTS from backend (/api/voice/tts)
 * with graceful fallback to browser Web SpeechSynthesis API.
 */
import { voiceAPI } from "./api";

let currentAudio: HTMLAudioElement | null = null;
let currentPlayingId: string | null = null;

export interface AudioPlaybackCallbacks {
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (errorMessage: string) => void;
}

/**
 * Stop any ongoing audio playback immediately (HTML5 Audio and SpeechSynthesis).
 */
export function stopAnyActiveAudio(): void {
  if (currentAudio) {
    try {
      currentAudio.pause();
      currentAudio.currentTime = 0;
      currentAudio.src = "";
    } catch {}
    currentAudio = null;
  }
  currentPlayingId = null;

  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {}
  }
}

/**
 * Check if the given item ID is currently playing.
 */
export function isCurrentlyPlaying(id: string): boolean {
  return currentPlayingId === id;
}

/**
 * Play spoken text in the selected language (en, ta, hi).
 * Attempts high-definition Neural TTS first, then falls back to browser SpeechSynthesis.
 */
export async function playExplanationAudio(
  text: string,
  language: string,
  id: string,
  callbacks?: AudioPlaybackCallbacks
): Promise<void> {
  // If this item is already playing, toggle stop
  if (currentPlayingId === id) {
    stopAnyActiveAudio();
    callbacks?.onEnd?.();
    return;
  }

  stopAnyActiveAudio();

  const cleanText = text?.trim();
  if (!cleanText) {
    callbacks?.onEnd?.();
    return;
  }

  const langCode = language === "ta" ? "ta" : language === "hi" ? "hi" : "en";
  currentPlayingId = id;

  // 1. Try Backend Neural TTS Stream
  try {
    const ttsUrl = voiceAPI.getTTSAudioUrl(cleanText, langCode);
    const audio = new Audio(ttsUrl);
    currentAudio = audio;

    let hasStarted = false;

    audio.onplay = () => {
      hasStarted = true;
      callbacks?.onStart?.();
    };

    audio.onended = () => {
      if (currentAudio === audio) {
        currentAudio = null;
        currentPlayingId = null;
      }
      callbacks?.onEnd?.();
    };

    audio.onerror = (e) => {
      console.warn("Backend Neural TTS failed, trying browser SpeechSynthesis fallback...", e);
      if (currentAudio === audio) {
        currentAudio = null;
      }
      // Attempt browser SpeechSynthesis fallback
      fallbackToBrowserSpeech(cleanText, langCode, id, callbacks);
    };

    const playPromise = audio.play();
    if (playPromise !== undefined) {
      await playPromise;
    }
  } catch (err) {
    console.warn("Audio element play exception, falling back to Web Speech:", err);
    fallbackToBrowserSpeech(cleanText, langCode, id, callbacks);
  }
}

/**
 * Fallback to browser Web Speech API
 */
function fallbackToBrowserSpeech(
  text: string,
  langCode: string,
  id: string,
  callbacks?: AudioPlaybackCallbacks
): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    currentPlayingId = null;
    callbacks?.onEnd?.();
    return;
  }

  try {
    const localeMap: Record<string, string> = {
      en: "en-IN",
      ta: "ta-IN",
      hi: "hi-IN",
    };
    const targetLocale = localeMap[langCode] || "en-IN";

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = targetLocale;
    utterance.rate = 0.95;

    const voices = window.speechSynthesis.getVoices();
    const matchedVoice =
      voices.find((v) => v.lang.toLowerCase() === targetLocale.toLowerCase()) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(langCode)) ||
      (langCode === "en"
        ? voices.find((v) => v.lang.toLowerCase().includes("en"))
        : undefined);

    if (matchedVoice) {
      utterance.voice = matchedVoice;
    }

    utterance.onstart = () => {
      currentPlayingId = id;
      callbacks?.onStart?.();
    };

    utterance.onend = () => {
      if (currentPlayingId === id) {
        currentPlayingId = null;
      }
      callbacks?.onEnd?.();
    };

    utterance.onerror = (e) => {
      if (currentPlayingId === id) {
        currentPlayingId = null;
      }
      callbacks?.onEnd?.();
    };

    window.speechSynthesis.speak(utterance);
  } catch {
    currentPlayingId = null;
    callbacks?.onEnd?.();
  }
}
