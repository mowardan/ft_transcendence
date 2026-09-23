import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import LanguageSwitcher from "./LanguageSwitcher";

function Header() {
  const { t } = useTranslation();

  return (
    <header>
      <div>
        <Link to="/dashboard">
          {t("app.name")}
        </Link>
      </div>

      <nav aria-label={t("navigation.user")}>
        <ul>
          <li>
            <Link to="/profile">
              {t("navigation.profile")}
            </Link>
          </li>

          <li>
            <Link to="/settings">
              {t("navigation.settings")}
            </Link>
          </li>
        </ul>
      </nav>

      <LanguageSwitcher />
    </header>
  );
}

export default Header;