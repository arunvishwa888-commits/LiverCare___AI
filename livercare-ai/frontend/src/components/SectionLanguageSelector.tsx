"use client";

import React from "react";
import { useTranslation } from "@/contexts/LanguageContext";
import { LanguageCode } from "@/locales";
import { multilingualSpeech } from "@/lib/multilingualSpeech";

interface SectionLanguageSelectorProps {
  sectionTitle?: string;
  className?: string;
}

const LANGUAGE_CONFIG: {
  code: LanguageCode;
  label: string;
  nativeName: string;
  flag: string;
}[] = [
  { code: "en", label: "English", nativeName: "English", flag: "🇬🇧" },
  { code: "ta", label: "Tamil", nativeName: "தமிழ்", flag: "🇮🇳" },
  { code: "hi", label: "Hindi", nativeName: "हिंदी", flag: "🇮🇳" },
];

export default function SectionLanguageSelector({
  sectionTitle,
  className = "",
}: SectionLanguageSelectorProps) {
  const { currentLanguage, setLanguage, t } = useTranslation();

  const handleLanguageChange = (lang: LanguageCode) => {
    if (lang === currentLanguage) return;
    // Requirement 6: Changing the language while speaking should stop current speech.
    multilingualSpeech.stop();
    setLanguage(lang);
  };

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 p-3 bg-gradient-to-r from-primary-50/80 via-white to-primary-50/50 rounded-xl border border-primary-100 shadow-sm ${className}`}
    >
      <div className="flex items-center gap-2">
        <span className="text-base">🌐</span>
        <div>
          <span className="text-xs font-bold text-gray-800 block">
            {sectionTitle || t("common.language", "Display & Voice Language")}
          </span>
          <span className="text-[11px] text-gray-500">
            {currentLanguage === "ta"
              ? "தமிழ் விளக்கங்கள் மற்றும் குரல் ஒலிப்பு"
              : currentLanguage === "hi"
              ? "हिंदी विवरण और स्पष्ट आवाज"
              : "Read and listen in your preferred language"}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-1.5 bg-gray-100 p-1 rounded-lg border border-gray-200">
        {LANGUAGE_CONFIG.map((lang) => {
          const isActive = currentLanguage === lang.code;
          return (
            <button
              key={lang.code}
              type="button"
              onClick={() => handleLanguageChange(lang.code)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-all ${
                isActive
                  ? "bg-white text-primary-700 shadow-sm ring-1 ring-primary-300"
                  : "text-gray-600 hover:text-gray-900 hover:bg-gray-50/80"
              }`}
              aria-pressed={isActive}
            >
              <span>{lang.flag}</span>
              <span>{lang.nativeName}</span>
              {isActive && (
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-primary-600 ml-0.5" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
