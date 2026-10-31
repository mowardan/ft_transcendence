import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { User as UserIcon, LogIn } from "lucide-react";
import LanguageSwitcher from "./LanguageSwitcher";
import ThemeSwitcher from "./ThemeSwitcher";
import { useTheme } from "../lib/useTheme";
import { sanitizeAvatarUrl } from "../utils/avatar";

export interface HeaderUser {
  username: string;
  avatarUrl?: string;
}

export interface HeaderProps {
  user?: HeaderUser | null;
}

function Header({ user: propUser }: HeaderProps = {}) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  // Keep theme applied at the top level
  useTheme();

  const [localUser, setLocalUser] = useState<HeaderUser | null>(() => {
    const token = localStorage.getItem("auth_token");
    const isAuth = localStorage.getItem("is_authenticated") === "true";
    const storedUsername = localStorage.getItem("user_name");
    const storedAvatar = sanitizeAvatarUrl(localStorage.getItem("user_avatar"));

    if (token || isAuth || storedUsername) {
      return {
        username: storedUsername || "User",
        avatarUrl: storedAvatar || undefined,
      };
    }
    return null;
  });

  // propUser from parent always wins; fall back to local/fetched user
  const user = propUser !== undefined ? propUser : localUser;

  useEffect(() => {
    // propUser is controlled by the parent — no local fetch needed
    if (propUser !== undefined) return;

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };

    // Fetch fresh profile data from backend
    fetch("/api/auth/me", {
      method: "GET",
      credentials: 'include',
      headers,
    })
      .then((res) => {
        if (res.status === 401) {
          localStorage.removeItem("auth_token");
          localStorage.removeItem("is_authenticated");
          navigate("/login");
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (!data) return;
        const user = data.user || data;
        const name =
          (typeof user === "string" ? user : null) ||
          user?.fullName ||
          user?.user ||
          user?.username ||
          user?.name ||
          data.username;
        const userPhoto = user?.photo || user?.picture;
        if (name) {
          localStorage.setItem("user_name", name);
        }
        const validPhoto = sanitizeAvatarUrl(userPhoto);
        if (validPhoto) {
          localStorage.setItem("user_photo", validPhoto);
          const isCustomized =
            localStorage.getItem("user_avatar_customized") === "true";
          if (!isCustomized) {
            localStorage.setItem("user_avatar", validPhoto);
          }
        } else {
          localStorage.removeItem("user_photo");
          const isCustomized =
            localStorage.getItem("user_avatar_customized") === "true";
          if (!isCustomized) {
            localStorage.removeItem("user_avatar");
          }
        }
        const currentAvatar =
          sanitizeAvatarUrl(localStorage.getItem("user_avatar")) || validPhoto;
        setLocalUser({
          username: name || "User",
          avatarUrl: currentAvatar || undefined,
        });
      })
      .catch((err) => {
        console.error("Header /api/auth/me error:", err);
      });
  }, [propUser, navigate]);

  useEffect(() => {
    const handleSync = () => {
      const storedUsername = localStorage.getItem("user_name");
      const storedAvatar = sanitizeAvatarUrl(localStorage.getItem("user_avatar"));
      if (storedUsername || storedAvatar !== undefined) {
        setLocalUser((prev) => ({
          username: storedUsername || prev?.username || "User",
          avatarUrl: storedAvatar || undefined,
        }));
      }
    };

    window.addEventListener("user_avatar_changed", handleSync);
    window.addEventListener("storage", handleSync);
    return () => {
      window.removeEventListener("user_avatar_changed", handleSync);
      window.removeEventListener("storage", handleSync);
    };
  }, []);

  return (
    <header className="app-header">
      <div className="app-header-brand">
        <Link to="/dashboard">
          {t("app.name")}
        </Link>
      </div>

      <div className="app-header-actions">
        <LanguageSwitcher />

        <ThemeSwitcher />

        {user ? (
          <Link
            to="/profile"
            className="header-user-profile"
            title={t("navigation.profile")}
          >
            {user.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.username}
                className="header-avatar-img"
                referrerPolicy="no-referrer"
                onError={() => {
                  setLocalUser((prev) =>
                    prev ? { ...prev, avatarUrl: undefined } : null
                  );
                  localStorage.removeItem("user_avatar");
                  localStorage.removeItem("user_photo");
                }}
              />
            ) : (
              <div className="header-avatar-placeholder">
                <UserIcon size={18} />
              </div>
            )}
            <span className="header-username">{user.username}</span>
          </Link>
        ) : (
          <Link
            to="/login"
            className="app-header-login-btn"
            title={t("navigation.login")}
          >
            <LogIn size={16} />
            <span>{t("navigation.login")}</span>
          </Link>
        )}
      </div>
    </header>
  );
}

export default Header;