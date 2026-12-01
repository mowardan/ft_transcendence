export type Language = "en" | "fr" | "ar";

export const LANGUAGE_STORAGE_KEY = "app_language";

export function getStoredLanguage(): Language {
  try {
    const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (saved === "en" || saved === "fr" || saved === "ar") {
      return saved;
    }
  } catch {
    // Return default on storage access restriction
  }
  return "en";
}

export function applyDocumentLanguage(lang: Language) {
  if (typeof document !== "undefined") {
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.documentElement.lang = lang;
  }
}

