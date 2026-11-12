import i18n from "i18next";
import { initReactI18next, useTranslation } from "react-i18next";

import en from "./en";
import fr from "./fr";
import ar from "./ar";

export type Language = "en" | "fr" | "ar";

i18n
  .use(initReactI18next)
  .init({
    resources: {
      en,
      fr,
      ar,
    },

    lng: "en",
    fallbackLng: "en",

    interpolation: {
      escapeValue: false,
    },
  });

export function useI18n() {
  const { t, i18n: i18nInstance } = useTranslation();
  const language = (i18nInstance.language || "en") as Language;

  const changeLanguage = (lang: Language) => {
    i18nInstance.changeLanguage(lang);
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.documentElement.lang = lang;
  };

  return {
    t,
    i18n: i18nInstance,
    language,
    setLanguage: changeLanguage,
    changeLanguage,
  };
}

export default i18n;
