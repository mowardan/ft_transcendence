import { createContext, useContext } from "react";
import type { i18n as I18nInstance, TFunction } from "i18next";
import type { Language } from "./languageUtils";

export interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  changeLanguage: (lang: Language) => void;
  t: TFunction;
  i18n: I18nInstance;
  dir: "ltr" | "rtl";
}

export const LanguageContext = createContext<LanguageContextType | null>(null);

export function useI18n(): LanguageContextType {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useI18n must be used within a LanguageProvider");
  }
  return context;
}

