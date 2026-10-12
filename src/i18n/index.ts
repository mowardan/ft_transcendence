import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import en from "./en";
import fr from "./fr";
import ar from "./ar";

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

export default i18n;
