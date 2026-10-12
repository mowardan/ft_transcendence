import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import LanguageSwitcher from "./LanguageSwitcher";
import { logout } from "../services/authService";

function Header() {
  const { t } = useTranslation();
  const navigate = useNavigate();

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

  async function handleLogout() {
    const token = localStorage.getItem("auth_token");
    if (token) {
      try {
        await logout(token);
      } catch {
        // Continue clearing client session even if API is offline
      }
    }
    localStorage.removeItem("auth_token");
    localStorage.removeItem("user_name");
    localStorage.removeItem("user_email");
    localStorage.removeItem("is_authenticated");
    navigate("/login");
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

        <button
          type="button"
          onClick={handleLogout}
          className="app-header-user app-header-logout"
        >
          {t("navigation.logout")}
        </button>
      </div>
    </header>
  );
}

export default Header;