import { NavLink, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  LayoutDashboard,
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
    <nav className="app-sidebar w-[var(--sidebar-width)] shrink-0 bg-surface border-r border-border rtl:border-r-0 rtl:border-l rtl:border-border p-4 px-2 flex flex-col sticky top-16 h-[calc(100vh-var(--header-height))] max-md:w-full max-md:h-auto max-md:sticky max-md:top-[52px] max-md:z-40 max-md:border-r-0 max-md:rtl:border-l-0 max-md:border-b max-md:border-border max-md:py-1.5 max-md:px-2 max-md:flex-row max-md:items-center max-md:overflow-x-auto max-md:[scrollbar-width:none] max-md:[-webkit-overflow-scrolling:touch]" aria-label={t("navigation.main")}>
      <ul className="list-none p-0 m-0 flex flex-col gap-1 flex-1 max-md:flex-row max-md:flex-nowrap max-md:gap-1 max-md:flex-auto max-md:items-center">
        {navItems.map((item) => (
          <li key={item.to} className="m-0 max-md:shrink-0">
            <NavLink
              to={item.to}
              className={({ isActive }) =>
                `app-sidebar-link flex items-center gap-2 py-2 px-4 text-sm font-medium text-text-muted rounded-sm no-underline transition-colors duration-150 hover:bg-bg hover:text-text max-md:py-1.5 max-md:px-2.5 max-md:text-[0.8125rem] max-md:whitespace-nowrap max-md:gap-[5px] ${isActive ? "!bg-text !text-bg !font-semibold" : ""}`
              }
            >
              <span className="shrink-0 max-md:[&>svg]:w-4 max-md:[&>svg]:h-4">{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          </li>
        ))}
      </ul>

      <div className="mt-auto pt-2 border-t border-border max-md:mt-0 max-md:pt-0 max-md:border-t-0 max-md:ml-1.5 max-md:rtl:ml-0 max-md:rtl:mr-1.5 max-md:shrink-0">
        <button
          type="button"
          onClick={handleLogout}
          className="app-sidebar-link app-sidebar-logout flex items-center gap-2 py-2 px-4 text-sm font-medium text-text-muted rounded-sm no-underline transition-colors duration-150 w-full border-none bg-transparent cursor-pointer font-inherit text-left hover:bg-[rgba(185,28,28,0.08)] hover:text-danger max-md:py-1.5 max-md:px-2.5 max-md:text-[0.8125rem] max-md:whitespace-nowrap max-md:gap-[5px]"
        >
          <span className="shrink-0 max-md:[&>svg]:w-4 max-md:[&>svg]:h-4"><LogOut size={20} /></span>
          <span>{t("navigation.logout")}</span>
        </button>
      </div>
    </nav>
  );
}

export default Sidebar;
