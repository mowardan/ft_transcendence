import { NavLink, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  LayoutDashboard,
  Activity,
  FolderOpen,
  Users,
  User,
  Settings as SettingsIcon,
  LogOut,
} from "lucide-react";
import { logout } from "../services/authService";
import { clearStoredApiKey } from "../services/fileService";

function Sidebar() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const navItems = [
    { to: "/dashboard", label: t("navigation.dashboard"), icon: <LayoutDashboard size={20} /> },
    { to: "/status", label: t("navigation.status"), icon: <Activity size={20} /> },
    { to: "/files", label: t("navigation.files"), icon: <FolderOpen size={20} /> },
    { to: "/shared", label: t("navigation.shared"), icon: <Users size={20} /> },
    { to: "/profile", label: t("navigation.profile"), icon: <User size={20} /> },
    { to: "/settings", label: t("navigation.settings"), icon: <SettingsIcon size={20} /> },
  ];

  async function handleLogout() {
    try {
      await logout();
    } catch (err) {
      // Continue clearing client session even if API is offline
      console.error(err);
    }
    clearStoredApiKey();
    localStorage.removeItem("auth_token");
    localStorage.removeItem("user_name");
    localStorage.removeItem("user_email");
    localStorage.removeItem("user_id");
    localStorage.removeItem("user_avatar");
    localStorage.removeItem("user_photo");
    localStorage.removeItem("user_avatar_customized");
    localStorage.removeItem("settings_2fa");
    localStorage.removeItem("is_authenticated");
    navigate("/login");
  }

  return (
    <nav className="app-sidebar" aria-label={t("navigation.main")}>
      <ul className="app-sidebar-nav">
        {navItems.map((item) => (
          <li key={item.to}>
            <NavLink
              to={item.to}
              className={({ isActive }) =>
                `app-sidebar-link ${isActive ? "active" : ""}`
              }
            >
              {item.icon}
              <span>{item.label}</span>
            </NavLink>
          </li>
        ))}
      </ul>

      <div className="app-sidebar-footer">
        <button
          type="button"
          onClick={handleLogout}
          className="app-sidebar-link app-sidebar-logout"
        >
          <LogOut size={20} />
          <span>{t("navigation.logout")}</span>
        </button>
      </div>
    </nav>
  );
}

export default Sidebar;
