import { en, type TranslationDict } from "./en";
import { ta } from "./ta";
import { hi } from "./hi";

export type LanguageCode = "en" | "ta" | "hi";

export interface LanguageOption {
  code: LanguageCode;
  name: string;
  nativeName: string;
  flag: string;
  dbName: string; // matches patient.preferred_language
}

export const LANGUAGES: LanguageOption[] = [
  { code: "en", name: "English", nativeName: "English", flag: "🇬🇧", dbName: "English" },
  { code: "ta", name: "Tamil", nativeName: "தமிழ்", flag: "🇮🇳", dbName: "Tamil" },
  { code: "hi", name: "Hindi", nativeName: "हिंदी", flag: "🇮🇳", dbName: "Hindi" },
];

export const DICTIONARIES: Record<LanguageCode, TranslationDict> = {
  en,
  ta,
  hi,
};

export { en, ta, hi };
export type { TranslationDict };
