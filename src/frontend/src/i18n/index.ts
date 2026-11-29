import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import en from "./en";
import fr from "./fr";
import ar from "./ar";
import { getStoredLanguage, applyDocumentLanguage } from "./languageUtils";

export type { Language } from "./languageUtils";
export * from "./languageUtils";
export * from "./LanguageContext";
export * from "./LanguageProvider";

const initialLanguage = getStoredLanguage();

i18n
  .use(initReactI18next)
  .init({
    resources: {
      en,
      fr,
      ar,
    },
    lng: initialLanguage,
    fallbackLng: "en",
    interpolation: {
      escapeValue: false,
    },
  });

applyDocumentLanguage(initialLanguage);

export default i18n;
