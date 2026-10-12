import { NavLink } from "react-router-dom";
import { useTranslation } from "react-i18next";

function Sidebar() {
  const { t } = useTranslation();

  return (
    <nav className="app-sidebar" aria-label={t("navigation.main")}>
      <ul className="app-sidebar-nav">
        <li>
          <NavLink
            to="/dashboard"
            className={({ isActive }) =>
              `app-sidebar-link ${isActive ? "active" : ""}`
            }
          >
            {t("navigation.dashboard")}
          </NavLink>
        </li>

        <li>
          <NavLink
            to="/files"
            className={({ isActive }) =>
              `app-sidebar-link ${isActive ? "active" : ""}`
            }
          >
            {t("navigation.files")}
          </NavLink>
        </li>

        <li>
          <NavLink
            to="/shared"
            className={({ isActive }) =>
              `app-sidebar-link ${isActive ? "active" : ""}`
            }
          >
            {t("navigation.shared")}
          </NavLink>
        </li>

        <li>
          <NavLink
            to="/profile"
            className={({ isActive }) =>
              `app-sidebar-link ${isActive ? "active" : ""}`
            }
          >
            {t("navigation.profile")}
          </NavLink>
        </li>

        <li>
          <NavLink
            to="/settings"
            className={({ isActive }) =>
              `app-sidebar-link ${isActive ? "active" : ""}`
            }
          >
            {t("navigation.settings")}
          </NavLink>
        </li>
      </ul>
    </nav>
  );
}

export default Sidebar;
