import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import LanguageSwitcher from "./LanguageSwitcher";

function Header() {
  const { t } = useTranslation();

  const [theme, setTheme] = useState(() => {
    return (
      localStorage.getItem("theme") ||
      (typeof window !== "undefined" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light")
    );
  });

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("theme", theme);
  }, [theme]);

  function toggleTheme() {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }

  return (
    <header className="app-header">
      <div className="app-header-brand">
        <Link to="/dashboard">
          {t("app.name")}
        </Link>
      </div>

      <div className="app-header-actions">
        <LanguageSwitcher />

        <button
          type="button"
          onClick={toggleTheme}
          className="header-theme-toggle"
          aria-label={
            theme === "dark"
              ? t("settings.themeLight")
              : t("settings.themeDark")
          }
        >
          {theme === "dark"
            ? t("settings.themeLight")
            : t("settings.themeDark")}
        </button>

        <Link to="/profile" className="app-header-user">
          User
        </Link>
      </div>
    </header>
  );
}

export default Header;