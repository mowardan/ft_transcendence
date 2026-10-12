import { useEffect } from "react";
import { useTranslation } from "react-i18next";

function LanguageSwitcher() {
  const { i18n, t } = useTranslation();

  useEffect(() => {
    const isArabic = i18n.language === "ar";

    document.documentElement.dir = isArabic ? "rtl" : "ltr";
    document.documentElement.lang = i18n.language;
  }, [i18n.language]);

  function changeLanguage(language: string) {
    i18n.changeLanguage(language);
  }

  return (
    <div className="language-switcher">
      <label htmlFor="language-select" className="visually-hidden">
        {t("settings.language")}
      </label>

      <select
        id="language-select"
        value={i18n.language}
        onChange={(event) => changeLanguage(event.target.value)}
        className="language-select"
        aria-label={t("settings.language")}
      >
        <option value="en">
          {t("settings.languageEnglish")}
        </option>

        <option value="fr">
          {t("settings.languageFrench")}
        </option>

        <option value="ar">
          {t("settings.languageArabic")}
        </option>
      </select>
    </div>
  );
}

export default LanguageSwitcher;
