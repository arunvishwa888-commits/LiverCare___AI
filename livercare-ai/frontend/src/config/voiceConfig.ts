/**
 * Centralized Voice AI Frontend Configuration.
 * 
 * Configures:
 * 1. Default high-definition neural voices per language
 * 2. Playback speed, pitch, and audio engine preferences
 * 3. Fallback voices for native browser speech synthesis
 */

export interface NeuralVoiceOption {
  id: string;
  name: string;
  gender: "Female" | "Male";
  accent: string;
  recommended: boolean;
}

export interface LanguageVoiceConfig {
  code: string;
  name: string;
  locale: string;
  defaultVoice: string;
  defaultRate: string; // e.g. "+0%" or "1.0"
  defaultPitch: string;
  availableVoices: NeuralVoiceOption[];
  browserFallbackVoicePattern: string[]; // Patterns to look for in window.speechSynthesis.getVoices()
}

export const VOICE_CONFIG: {
  ttsProvider: string;
  sampleRate: string;
  languages: Record<string, LanguageVoiceConfig>;
} = {
  ttsProvider: "edge-tts", // Microsoft Neural Studio Voice Engine (24kHz HD MP3)
  sampleRate: "24kHz",
  languages: {
    en: {
      code: "en",
      name: "English",
      locale: "en-US",
      defaultVoice: "en-US-JennyNeural", // High-quality natural US English female voice
      defaultRate: "+0%",
      defaultPitch: "+0Hz",
      availableVoices: [
        {
          id: "en-US-JennyNeural",
          name: "Jenny (US Female • Natural & Clear)",
          gender: "Female",
          accent: "US",
          recommended: true,
        },
        {
          id: "en-US-GuyNeural",
          name: "Guy (US Male • Professional Doctor)",
          gender: "Male",
          accent: "US",
          recommended: false,
        },
        {
          id: "en-US-AriaNeural",
          name: "Aria (US Female • Crisp Clinical Guide)",
          gender: "Female",
          accent: "US",
          recommended: false,
        },
        {
          id: "en-US-ChristopherNeural",
          name: "Christopher (US Male • Warm & Grounded)",
          gender: "Male",
          accent: "US",
          recommended: false,
        },
        {
          id: "en-GB-SoniaNeural",
          name: "Sonia (UK Female • Precise & Caring)",
          gender: "Female",
          accent: "UK",
          recommended: false,
        },
      ],
      browserFallbackVoicePattern: [
        "Google US English",
        "Natural",
        "Jenny",
        "Samantha",
        "Victoria",
        "en-US",
      ],
    },
    ta: {
      code: "ta",
      name: "Tamil",
      locale: "ta-IN",
      defaultVoice: "ta-IN-PallaviNeural", // Natural Tamil female voice
      defaultRate: "+0%",
      defaultPitch: "+0Hz",
      availableVoices: [
        {
          id: "ta-IN-PallaviNeural",
          name: "Pallavi (Tamil Female • Natural)",
          gender: "Female",
          accent: "IN",
          recommended: true,
        },
        {
          id: "ta-IN-ValluvarNeural",
          name: "Valluvar (Tamil Male • Reassuring)",
          gender: "Male",
          accent: "IN",
          recommended: false,
        },
      ],
      browserFallbackVoicePattern: ["Tamil", "ta-IN", "ta_IN"],
    },
    hi: {
      code: "hi",
      name: "Hindi",
      locale: "hi-IN",
      defaultVoice: "hi-IN-SwaraNeural", // Natural Hindi female voice
      defaultRate: "+0%",
      defaultPitch: "+0Hz",
      availableVoices: [
        {
          id: "hi-IN-SwaraNeural",
          name: "Swara (Hindi Female • Clear & Warm)",
          gender: "Female",
          accent: "IN",
          recommended: true,
        },
        {
          id: "hi-IN-MadhurNeural",
          name: "Madhur (Hindi Male • Empathetic)",
          gender: "Male",
          accent: "IN",
          recommended: false,
        },
      ],
      browserFallbackVoicePattern: [
        "Google हिन्दी",
        "Hindi",
        "hi-IN",
        "hi_IN",
        "Kalpana",
      ],
    },
  },
};

export const SPEED_OPTIONS = [
  { label: "0.85x (Slow)", value: "-15%" },
  { label: "1.0x (Normal)", value: "+0%" },
  { label: "1.15x (Brisk)", value: "+15%" },
  { label: "1.25x (Fast)", value: "+25%" },
];
