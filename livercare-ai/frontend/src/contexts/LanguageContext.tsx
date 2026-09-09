"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from "react";
import {
  DICTIONARIES,
  LANGUAGES,
  type LanguageCode,
  type LanguageOption,
  type TranslationDict,
} from "@/locales";
import { patientAPI } from "@/lib/api";
import { useAuth } from "./AuthContext";

interface LanguageContextType {
  currentLanguage: LanguageCode;
  languageInfo: LanguageOption;
  setLanguage: (code: LanguageCode) => Promise<void>;
  languages: LanguageOption[];
  t: (keyPath: string, fallback?: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

const STORAGE_KEY = "livercare_language";

function getNestedValue(obj: any, path: string): string | undefined {
  const parts = path.split(".");
  let curr = obj;
  for (const p of parts) {
    if (curr && typeof curr === "object" && p in curr) {
      curr = curr[p];
    } else {
      return undefined;
    }
  }
  return typeof curr === "string" ? curr : undefined;
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [currentLanguage, setCurrentLangState] = useState<LanguageCode>("en");

  // 1. Initialize from localStorage on mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem(STORAGE_KEY) as LanguageCode | null;
      if (saved && (saved === "en" || saved === "ta" || saved === "hi")) {
        setCurrentLangState(saved);
      }
    }
  }, []);

  // 2. If authenticated, fetch patient profile's preferred_language and sync
  useEffect(() => {
    if (isAuthenticated) {
      patientAPI
        .getProfile()
        .then((profile) => {
          if (profile && profile.preferred_language) {
            const match = LANGUAGES.find(
              (l) => l.dbName.toLowerCase() === profile.preferred_language.toLowerCase()
            );
            if (match && match.code !== currentLanguage) {
              setCurrentLangState(match.code);
              localStorage.setItem(STORAGE_KEY, match.code);
            }
          }
        })
        .catch(() => {
          // Profile might not exist yet during initial registration
        });
    }
  }, [isAuthenticated]);

  // 3. setLanguage updates local state, localStorage, and DB profile if logged in
  const setLanguage = useCallback(
    async (code: LanguageCode) => {
      setCurrentLangState(code);
      if (typeof window !== "undefined") {
        localStorage.setItem(STORAGE_KEY, code);
      }

      // If user is authenticated, persist to backend DB profile
      if (isAuthenticated) {
        const langOpt = LANGUAGES.find((l) => l.code === code);
        if (langOpt) {
          try {
            await patientAPI.updateProfile({
              preferred_language: langOpt.dbName,
            });
          } catch (e) {
            console.warn("Failed to persist preferred_language to backend profile:", e);
          }
        }
      }
    },
    [isAuthenticated]
  );

  // 4. t() lookup function with fallback to English then to keyPath
  const t = useCallback(
    (keyPath: string, fallback?: string): string => {
      const activeDict = DICTIONARIES[currentLanguage];
      const val = getNestedValue(activeDict, keyPath);
      if (val !== undefined) return val;

      // Fallback to English
      const enVal = getNestedValue(DICTIONARIES.en, keyPath);
      if (enVal !== undefined) return enVal;

      return fallback || keyPath;
    },
    [currentLanguage]
  );

  const languageInfo = LANGUAGES.find((l) => l.code === currentLanguage) || LANGUAGES[0];

  return (
    <LanguageContext.Provider
      value={{
        currentLanguage,
        languageInfo,
        setLanguage,
        languages: LANGUAGES,
        t,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useTranslation() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useTranslation must be used within a LanguageProvider");
  }
  return context;
}
