import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useTranslation } from "react-i18next";
import {
  type Language,
  LANGUAGE_STORAGE_KEY,
  getStoredLanguage,
  applyDocumentLanguage,
} from "./languageUtils";
import { LanguageContext, type LanguageContextType } from "./LanguageContext";

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { t, i18n: i18nInstance } = useTranslation();
  const [language, setLanguageState] = useState<Language>(() => getStoredLanguage());

  const changeLanguage = useCallback(
    (newLang: Language) => {
      try {
        localStorage.setItem(LANGUAGE_STORAGE_KEY, newLang);
      } catch (err) {
        console.warn("Failed to save language in localStorage:", err);
      }
      setLanguageState(newLang);
      i18nInstance.changeLanguage(newLang);
      applyDocumentLanguage(newLang);
    },
    [i18nInstance]
  );

  useEffect(() => {
    const saved = getStoredLanguage();
    if (i18nInstance.language !== saved) {
      i18nInstance.changeLanguage(saved);
    }
    applyDocumentLanguage(saved);

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === LANGUAGE_STORAGE_KEY && e.newValue) {
        if (
          e.newValue === "en" ||
          e.newValue === "fr" ||
          e.newValue === "ar"
        ) {
          const newLang = e.newValue as Language;
          setLanguageState(newLang);
          i18nInstance.changeLanguage(newLang);
          applyDocumentLanguage(newLang);
        }
      }
    };

    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, [i18nInstance]);

  const dir = language === "ar" ? "rtl" : "ltr";

  const value = useMemo<LanguageContextType>(
    () => ({
      language,
      setLanguage: changeLanguage,
      changeLanguage,
      t,
      i18n: i18nInstance,
      dir,
    }),
    [language, changeLanguage, t, i18nInstance, dir]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
};

