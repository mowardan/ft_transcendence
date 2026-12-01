import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { User as UserIcon, LogIn } from "lucide-react";
import LanguageSwitcher from "./LanguageSwitcher";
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


  const [localUser, setLocalUser] = useState<HeaderUser | null>(() => {
    const isAuth = localStorage.getItem("is_authenticated") === "true";
    const storedUsername = localStorage.getItem("user_name");
    const storedAvatar = sanitizeAvatarUrl(localStorage.getItem("user_avatar"));

    if (isAuth || storedUsername) {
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
    <header className="app-header h-16 max-md:h-[52px] sticky top-0 z-50 flex items-center justify-between px-6 max-md:px-3 max-md:gap-2 bg-surface border-b border-border text-text">
      <div className="text-lg font-bold tracking-[-0.02em]">
        <Link to="/dashboard" className="inline-flex items-center max-md:text-base max-md:whitespace-nowrap max-md:overflow-hidden max-md:text-ellipsis">
          {t("app.name")}
        </Link>
      </div>

      <div className="flex items-center gap-4 max-md:gap-1.5 max-md:shrink-0">
        <LanguageSwitcher />

        {user ? (
          <Link
            to="/profile"
            className="inline-flex items-center gap-1 py-1 px-2.5 rounded-full no-underline text-text bg-surface border border-border text-sm font-medium transition-colors duration-150 hover:bg-bg hover:border-text-muted max-md:p-[3px] max-md:gap-0"
            title={t("navigation.profile")}
          >
            {user.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.username}
                className="w-[22px] h-[22px] rounded-full object-cover"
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
              <div className="flex items-center justify-center w-[22px] h-[22px] rounded-full text-text-muted">
                <UserIcon size={18} />
              </div>
            )}
            <span className="leading-none max-md:hidden">{user.username}</span>
          </Link>
        ) : (
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 py-1.5 px-3.5 rounded-sm bg-button-bg text-button-text text-sm font-medium no-underline transition-colors duration-150 hover:bg-button-hover hover:text-button-text"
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
