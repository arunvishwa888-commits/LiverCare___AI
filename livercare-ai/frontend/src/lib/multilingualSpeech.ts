/**
 * Multilingual Speech Synthesis & Audio Engine for LiverCare AI.
 * 
 * Supports English (en-IN), Tamil (ta-IN), and Hindi (hi-IN).
 * Features:
 * 1. Primary Engine: High-Definition 24kHz Studio Neural Audio (/api/voice/tts)
 *    matching English (Jenny), Tamil (Pallavi), and Hindi (Swara) neural profiles.
 * 2. Secondary Engine: Resilient browser SpeechSynthesis API fallback with Chrome GC protection.
 * 3. Full playback lifecycle: play, pause, resume, stop with cancellation before new speech.
 * 4. Sequential item-by-item playlist player with shared persistent audio element to satisfy browser autoplay.
 * 5. Global reactive state subscriber for UI synchronization (playing/paused/stopped/active ID/sequence ID).
 */

import { voiceAPI } from "@/lib/api";

export type SupportedLanguage = "en" | "ta" | "hi";

export interface SpeechItem {
  id: string;
  title: string;
  textToSpeak: string;
}

export interface SpeechState {
  status: "idle" | "playing" | "paused" | "loading";
  activeId: string | null;
  sequenceId: string | null;
  activeLanguage: SupportedLanguage;
  usingFallback: boolean;
  fallbackMessage: string | null;
  sequenceIndex: number | null;
  sequenceTotal: number | null;
}

type StateListener = (state: SpeechState) => void;

function cleanTextForSpeech(text: string): string {
  if (!text) return "";
  return text
    .replace(/```[\s\S]*?```/g, "")
    .replace(/`[^`]*`/g, "")
    .replace(/\[([^\]]+)\]\([^\)]+\)/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/_([^_]+)_/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^\s*[-*•]\s+/gm, "")
    .replace(/\[\s*[\w\s\d,.-]+\s*\]/g, "")
    .replace(/[\uD83C-\uDBFF\uDC00-\uDFFF]+/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

class MultilingualSpeechManager {
  private voices: SpeechSynthesisVoice[] = [];
  private voicesLoaded = false;
  private sharedAudio: HTMLAudioElement | null = null;
  private currentAudio: HTMLAudioElement | null = null;
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  private stateListeners: Set<StateListener> = new Set();
  
  // Sequence queue management
  private sequenceQueue: SpeechItem[] = [];
  private currentSequenceId: string | null = null;
  private sequenceLanguage: SupportedLanguage = "en";
  private currentSequenceIndex = -1;
  private sequenceTimer: any = null;
  private isSequenceRunning = false;
  private isSequencePausedDuringDelay = false;
  private sequenceDelayMs = 1400; // Comfortable pause for elderly patients

  private state: SpeechState = {
    status: "idle",
    activeId: null,
    sequenceId: null,
    activeLanguage: "en",
    usingFallback: false,
    fallbackMessage: null,
    sequenceIndex: null,
    sequenceTotal: null,
  };

  constructor() {
    if (typeof window !== "undefined") {
      this.initVoices();
    }
  }

  private getOrCreateAudioElement(): HTMLAudioElement {
    if (!this.sharedAudio && typeof window !== "undefined") {
      this.sharedAudio = new Audio();
      this.sharedAudio.crossOrigin = "anonymous";
      this.sharedAudio.preload = "auto";
    }
    return this.sharedAudio!;
  }

  /**
   * Initialize and listen for asynchronous voice loading in browsers (Chrome / Edge / Safari).
   */
  private initVoices(): void {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;

    const loadVoices = () => {
      try {
        const list = window.speechSynthesis.getVoices();
        if (list && list.length > 0) {
          this.voices = list;
          this.voicesLoaded = true;
        }
      } catch {}
    };

    loadVoices();

    if (window.speechSynthesis.onvoiceschanged !== undefined) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
    window.speechSynthesis.addEventListener("voiceschanged", loadVoices);
  }

  /**
   * Subscribe to playback state changes.
   */
  public subscribe(listener: StateListener): () => void {
    this.stateListeners.add(listener);
    listener(this.state);
    return () => {
      this.stateListeners.delete(listener);
    };
  }

  private updateState(updates: Partial<SpeechState>): void {
    this.state = { ...this.state, ...updates };
    this.stateListeners.forEach((listener) => {
      try {
        listener(this.state);
      } catch (e) {
        console.error("State listener error:", e);
      }
    });
  }

  public getState(): SpeechState {
    return this.state;
  }

  /**
   * Returns list of currently cached device voices.
   */
  public getAvailableVoices(): SpeechSynthesisVoice[] {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      return [];
    }
    if (this.voices.length === 0) {
      this.voices = window.speechSynthesis.getVoices() || [];
    }
    return this.voices;
  }

  /**
   * Find matching device voice for specified language code.
   */
  public getBestVoiceForLanguage(lang: SupportedLanguage): SpeechSynthesisVoice | null {
    const voices = this.getAvailableVoices();
    if (voices.length === 0) return null;

    const targetCode = lang === "ta" ? "ta-IN" : lang === "hi" ? "hi-IN" : "en-IN";
    const prefix = lang === "ta" ? "ta" : lang === "hi" ? "hi" : "en";

    // 1. Exact locale match (e.g. en-IN, ta-IN, hi-IN)
    let matched = voices.find(
      (v) => v.lang.toLowerCase() === targetCode.toLowerCase()
    );
    if (matched) return matched;

    // 2. Prefix match (e.g. starts with ta, hi, en)
    matched = voices.find((v) =>
      v.lang.toLowerCase().startsWith(prefix)
    );
    if (matched) return matched;

    // 3. For English fallback, match any English voice
    if (lang === "en") {
      matched = voices.find((v) => v.lang.toLowerCase().includes("en"));
      if (matched) return matched;
    }

    return null;
  }

  /**
   * Stop all active speech synthesis, HTML5 audio, and sequential queues immediately.
   */
  public stop(): void {
    if (this.sequenceTimer) {
      clearTimeout(this.sequenceTimer);
      this.sequenceTimer = null;
    }
    this.isSequenceRunning = false;
    this.isSequencePausedDuringDelay = false;
    this.sequenceQueue = [];
    this.currentSequenceId = null;
    this.currentSequenceIndex = -1;

    // Stop HTML5 Audio
    if (this.sharedAudio) {
      try {
        this.sharedAudio.pause();
        this.sharedAudio.currentTime = 0;
        this.sharedAudio.removeAttribute("src");
        this.sharedAudio.load();
      } catch {}
      this.currentAudio = null;
    }

    // Cancel Web SpeechSynthesis
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {}
      this.currentUtterance = null;
      if ((window as any)._activeSpeechUtterance) {
        delete (window as any)._activeSpeechUtterance;
      }
    }

    this.updateState({
      status: "idle",
      activeId: null,
      sequenceId: null,
      usingFallback: false,
      fallbackMessage: null,
      sequenceIndex: null,
      sequenceTotal: null,
    });
  }

  /**
   * Pause current playback (SpeechSynthesis or HTML5 Audio).
   */
  public pause(): void {
    if (this.state.status !== "playing" && this.state.status !== "loading") return;

    if (this.sequenceTimer) {
      clearTimeout(this.sequenceTimer);
      this.sequenceTimer = null;
      this.isSequencePausedDuringDelay = true;
    }

    if (this.sharedAudio) {
      try {
        this.sharedAudio.pause();
      } catch {}
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.pause();
      } catch {}
    }

    this.updateState({ status: "paused" });
  }

  /**
   * Resume paused playback (SpeechSynthesis or HTML5 Audio).
   */
  public resume(): void {
    if (this.state.status !== "paused") return;

    if (this.isSequencePausedDuringDelay) {
      this.isSequencePausedDuringDelay = false;
      this.updateState({ status: "loading" });
      this.sequenceTimer = setTimeout(() => {
        this.playNextSequenceItem();
      }, 400);
      return;
    }

    if (this.sharedAudio && this.currentAudio) {
      try {
        const p = this.sharedAudio.play();
        if (p !== undefined) {
          p.then(() => {
            this.updateState({ status: "playing" });
          }).catch(() => {
            this.stop();
          });
        } else {
          this.updateState({ status: "playing" });
        }
      } catch {
        this.stop();
      }
    } else if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.resume();
        this.updateState({ status: "playing" });
      } catch {
        this.stop();
      }
    }
  }

  /**
   * Toggle Play / Pause / Resume / Stop for a specific item.
   */
  public togglePlay(
    id: string,
    textToSpeak: string,
    lang: SupportedLanguage
  ): void {
    if (this.state.activeId === id) {
      if (this.state.status === "playing") {
        this.pause();
      } else if (this.state.status === "paused") {
        this.resume();
      } else if (this.state.status === "loading") {
        this.stop();
      } else {
        this.speakSingle(id, textToSpeak, lang);
      }
    } else {
      this.speakSingle(id, textToSpeak, lang);
    }
  }

  /**
   * Speak a single text item in the specified language.
   * Primary: Studio-grade 24kHz Neural Audio via backend (/api/voice/tts).
   * Secondary: Resilient browser SpeechSynthesis API fallback.
   */
  public speakSingle(
    id: string,
    textToSpeak: string,
    lang: SupportedLanguage,
    onFinish?: () => void
  ): void {
    // If not running a sequence, stop completely to reset state
    if (!this.isSequenceRunning) {
      this.stop();
    } else {
      if (this.sharedAudio) {
        try {
          this.sharedAudio.pause();
        } catch {}
      }
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {}
      }
    }

    const cleanText = cleanTextForSpeech(textToSpeak);
    if (!cleanText) {
      onFinish?.();
      return;
    }

    // Try Primary Neural Audio Engine
    this.speakViaNeuralAudio(id, cleanText, lang, () => {
      onFinish?.();
    });
  }

  /**
   * Primary Engine: High-definition 24kHz neural speech audio via /api/voice/tts.
   */
  private speakViaNeuralAudio(
    id: string,
    text: string,
    lang: SupportedLanguage,
    onFinish?: () => void
  ): void {
    this.updateState({
      status: "loading",
      activeId: id,
      sequenceId: this.currentSequenceId,
      activeLanguage: lang,
      usingFallback: false,
      fallbackMessage: null,
    });

    try {
      const audioUrl = voiceAPI.getTTSAudioUrl(text, lang);
      const audio = this.getOrCreateAudioElement();
      this.currentAudio = audio;

      // Clean up previous event listeners on the shared element
      audio.onplay = null;
      audio.onplaying = null;
      audio.onpause = null;
      audio.onended = null;
      audio.onerror = null;

      let hasFinished = false;

      const finishAndProceed = () => {
        if (hasFinished) return;
        hasFinished = true;
        this.currentAudio = null;
        if (!this.isSequenceRunning) {
          this.updateState({
            status: "idle",
            activeId: null,
            sequenceId: null,
            usingFallback: false,
            fallbackMessage: null,
          });
        }
        onFinish?.();
      };

      const handlePlaying = () => {
        this.updateState({
          status: "playing",
          activeId: id,
          sequenceId: this.currentSequenceId,
          activeLanguage: lang,
          usingFallback: false,
          fallbackMessage: null,
        });
      };

      audio.onplay = handlePlaying;
      audio.onplaying = handlePlaying;

      audio.onpause = () => {
        if (this.state.status === "playing") {
          this.updateState({ status: "paused" });
        }
      };

      audio.onended = finishAndProceed;

      audio.onerror = (e) => {
        console.warn("Neural audio streaming error, falling back to browser speech synthesis:", e);
        if (hasFinished) return;
        hasFinished = true;
        this.currentAudio = null;
        this.speakViaDeviceSpeech(id, text, lang, onFinish);
      };

      // Set audio source and trigger playback
      audio.src = audioUrl;
      audio.currentTime = 0;

      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            handlePlaying();
          })
          .catch((err) => {
            console.warn("Audio autoplay blocked or failed, using device fallback:", err);
            if (hasFinished) return;
            hasFinished = true;
            this.currentAudio = null;
            this.speakViaDeviceSpeech(id, text, lang, onFinish);
          });
      }
    } catch (err) {
      console.warn("Audio initialization failed, using device fallback:", err);
      this.speakViaDeviceSpeech(id, text, lang, onFinish);
    }
  }

  /**
   * Secondary Fallback Engine: Play speech using the browser's native SpeechSynthesis API.
   */
  private speakViaDeviceSpeech(
    id: string,
    text: string,
    lang: SupportedLanguage,
    onFinish?: () => void
  ): void {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      if (!this.isSequenceRunning) {
        this.stop();
      }
      onFinish?.();
      return;
    }

    try {
      // Wake up browser speech engine
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }

      const matchedVoice = this.getBestVoiceForLanguage(lang);
      const targetLocale = lang === "ta" ? "ta-IN" : lang === "hi" ? "hi-IN" : "en-IN";
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = targetLocale;
      if (matchedVoice) {
        utterance.voice = matchedVoice;
      }
      utterance.rate = 0.95;
      utterance.pitch = 1.0;

      // Chrome GC protection: store reference on window
      (window as any)._activeSpeechUtterance = utterance;
      this.currentUtterance = utterance;

      const fallbackMsg =
        lang === "ta"
          ? "சாதனத்தின் உலாவி குரல் மூலம் இயக்கப்படுகிறது."
          : lang === "hi"
          ? "डिवाइस के ब्राउज़र वॉयस से चलाया जा रहा है।"
          : "Playing using browser speech synthesis.";

      let hasFinished = false;

      utterance.onstart = () => {
        this.updateState({
          status: "playing",
          activeId: id,
          sequenceId: this.currentSequenceId,
          activeLanguage: lang,
          usingFallback: true,
          fallbackMessage: fallbackMsg,
        });
      };

      utterance.onpause = () => {
        this.updateState({ status: "paused" });
      };

      utterance.onresume = () => {
        this.updateState({ status: "playing" });
      };

      utterance.onend = () => {
        if (hasFinished) return;
        hasFinished = true;
        this.currentUtterance = null;
        delete (window as any)._activeSpeechUtterance;
        if (!this.isSequenceRunning) {
          this.updateState({
            status: "idle",
            activeId: null,
            sequenceId: null,
            usingFallback: false,
            fallbackMessage: null,
          });
        }
        onFinish?.();
      };

      utterance.onerror = (e) => {
        if (hasFinished) return;
        hasFinished = true;
        this.currentUtterance = null;
        delete (window as any)._activeSpeechUtterance;
        if (!this.isSequenceRunning) {
          this.updateState({
            status: "idle",
            activeId: null,
            sequenceId: null,
            usingFallback: false,
            fallbackMessage: null,
          });
        }
        onFinish?.();
      };

      window.speechSynthesis.speak(utterance);
    } catch (err) {
      console.warn("Device SpeechSynthesis exception:", err);
      if (!this.isSequenceRunning) {
        this.stop();
      }
      onFinish?.();
    }
  }

  /**
   * Play an entire sequence of items (e.g. Meal 1... Meal 2... or Exercise 1... Exercise 2...)
   * with configurable pauses between items for elderly accessibility.
   */
  public playSequence(
    sequenceId: string,
    items: SpeechItem[],
    lang: SupportedLanguage,
    delayMs = 1400
  ): void {
    this.stop();

    if (!items || items.length === 0) return;

    this.sequenceQueue = [...items];
    this.currentSequenceId = sequenceId;
    this.sequenceLanguage = lang;
    this.currentSequenceIndex = 0;
    this.isSequenceRunning = true;
    this.sequenceDelayMs = delayMs;

    this.updateState({
      status: "loading",
      activeId: items[0].id,
      sequenceId: sequenceId,
      activeLanguage: lang,
      sequenceIndex: 0,
      sequenceTotal: items.length,
    });

    this.playNextSequenceItem();
  }

  private playNextSequenceItem(): void {
    if (!this.isSequenceRunning) return;

    if (this.currentSequenceIndex >= this.sequenceQueue.length) {
      // Completed all items in sequence
      this.stop();
      return;
    }

    const item = this.sequenceQueue[this.currentSequenceIndex];
    const itemNumber = this.currentSequenceIndex + 1;

    // Build elder-friendly announcement prefix
    let prefix = "";
    if (this.sequenceLanguage === "ta") {
      prefix = `${item.title} ${itemNumber}: `;
    } else if (this.sequenceLanguage === "hi") {
      prefix = `${item.title} ${itemNumber}: `;
    } else {
      prefix = `${item.title} ${itemNumber}: `;
    }

    const fullSpokenText = `${prefix}${item.textToSpeak}`;

    this.updateState({
      activeId: item.id,
      sequenceId: this.currentSequenceId,
      sequenceIndex: this.currentSequenceIndex,
      sequenceTotal: this.sequenceQueue.length,
    });

    this.speakSingle(item.id, fullSpokenText, this.sequenceLanguage, () => {
      // When item speech finishes, wait for the configured delay before reading next item
      if (!this.isSequenceRunning) return;

      this.currentSequenceIndex++;
      if (this.currentSequenceIndex < this.sequenceQueue.length) {
        this.updateState({
          status: "loading",
          activeId: this.sequenceQueue[this.currentSequenceIndex].id,
          sequenceId: this.currentSequenceId,
          sequenceIndex: this.currentSequenceIndex,
        });
        this.sequenceTimer = setTimeout(() => {
          this.playNextSequenceItem();
        }, this.sequenceDelayMs);
      } else {
        this.stop();
      }
    });
  }
}

// Singleton export
export const multilingualSpeech = new MultilingualSpeechManager();
