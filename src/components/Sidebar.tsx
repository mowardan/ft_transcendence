import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

function Sidebar() {
  const { t } = useTranslation();

  return (
    <nav aria-label={t("navigation.main")}>
      <ul>
        <li>
          <Link to="/dashboard">
            {t("navigation.dashboard")}
          </Link>
        </li>

        <li>
          <Link to="/files">
            {t("navigation.files")}
          </Link>
        </li>

        <li>
          <Link to="/shared">
            {t("navigation.shared")}
          </Link>
        </li>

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
  );
}

export default Sidebar;
