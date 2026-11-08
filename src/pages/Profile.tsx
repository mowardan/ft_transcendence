import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  User as UserIcon,
  Mail,
  FolderOpen,
  ShieldCheck,
  CheckCircle2,
  RefreshCw,
} from "lucide-react";

import Input from "../components/Input";
import Button from "../components/Button";
import ErrorMessage from "../components/ErrorMessage";
import SystemStatusSection from "../components/SystemStatusSection";
import { updateProfile, updateAvatar } from "../services/userService";
import { sanitizeAvatarUrl } from "../utils/avatar";

const AVATAR_OPTIONS = [
  "https://api.dicebear.com/10.x/croodles/svg?seed=ra2m7n3e",
  "https://api.dicebear.com/10.x/croodles/svg?seed=bazghoro",
  "https://api.dicebear.com/10.x/croodles/svg?seed=j7q28kaa",
  "https://api.dicebear.com/10.x/croodles/svg?seed=hqk5vcz6",
  "https://api.dicebear.com/10.x/croodles/svg?seed=zqjak2r7",
];

function getRandomAvatar(excludeUrl?: string): string {
  const choices = excludeUrl
    ? AVATAR_OPTIONS.filter((url) => url !== excludeUrl)
    : AVATAR_OPTIONS;
  const pool = choices.length > 0 ? choices : AVATAR_OPTIONS;
  return pool[Math.floor(Math.random() * pool.length)];
}

function Profile() {
  const { t } = useTranslation();

  const [fullName, setFullName] = useState(
    () => localStorage.getItem("user_name") || ""
  );
  const [email, setEmail] = useState(
    () => localStorage.getItem("user_email") || ""
  );

  const [avatarUrl, setAvatarUrl] = useState<string>(() => {
    const isCustomized =
      localStorage.getItem("user_avatar_customized") === "true";
    const saved = sanitizeAvatarUrl(localStorage.getItem("user_avatar"));
    if (isCustomized && saved) {
      return saved;
    }
    const photo = sanitizeAvatarUrl(localStorage.getItem("user_photo"));
    if (photo) {
      return photo;
    }
    if (saved) {
      return saved;
    }
    return "";
  });

  const [allFiles, setAllFiles] = useState<number>(0);
  void allFiles;
  const sharedCount = 0;

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };

    fetch("/api/auth/me", {
      method: "GET",
      headers,
      credentials: "include",
    })
      .then((res) => {
        if (res.status === 401) {
          navigate("/login");
          return res.json();
        }
        if (!res.ok) {
          throw new Error(`Failed to fetch profile: ${res.status}`);
        }
        return res.json();
      })
      .then((data) => {
        const user = data.user || data;
        const name =
          user.fullName ||
          user.name ||
          user.username ||
          (typeof user === "string" ? user : null);
        const userEmail = user.email;
        const userPhoto = user.photo || user.picture;
        setAllFiles(user.file_count);

        if (name) {
          setFullName(name);
          localStorage.setItem("user_name", name);
        }
        if (userEmail) {
          setEmail(userEmail);
          localStorage.setItem("user_email", userEmail);
        }
        const validPhoto = sanitizeAvatarUrl(userPhoto);
        if (validPhoto) {
          localStorage.setItem("user_photo", validPhoto);
          setAvatarUrl(validPhoto);
          const isCustomized =
            localStorage.getItem("user_avatar_customized") === "true";
          if (!isCustomized) {
            localStorage.setItem("user_avatar", validPhoto);
          }
          window.dispatchEvent(new Event("user_avatar_changed"));
        } else {
          localStorage.removeItem("user_photo");
          const isCustomized =
            localStorage.getItem("user_avatar_customized") === "true";
          if (!isCustomized) {
            localStorage.removeItem("user_avatar");
            setAvatarUrl("");
          }
        }
      })
      .catch((err) => {
        console.error("Error fetching from /api/auth/me:", err);
      });
  }, [navigate]);

  function handleSelectAvatar(url: string) {
    setAvatarUrl(url);
    localStorage.setItem("user_avatar", url);
    localStorage.setItem("user_avatar_customized", "true");
    window.dispatchEvent(new Event("user_avatar_changed"));

    const token =
      localStorage.getItem("token") ||
      localStorage.getItem("auth_token") ||
      "";

    // Send chosen avatar URL to backend to save in database
    updateAvatar(token, url).catch((err) => {
      console.warn("Could not save avatar to backend yet:", err);
    });
  }

  function handleRandomAvatar() {
    const next = getRandomAvatar(avatarUrl);
    handleSelectAvatar(next);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setSuccess("");

    const trimmedName = fullName.trim();
    if (!trimmedName || trimmedName.length < 4) {
      setError(t("profile.nameTooShort", "Username must be at least 4 characters long."));
      return;
    }

    setIsSaving(true);

    try {
      const token =
        localStorage.getItem("token") ||
        localStorage.getItem("auth_token") ||
        "";

      const res = await updateProfile(token, {
        fullName: trimmedName,
        email,
      });

      localStorage.setItem("user_name", trimmedName);
      window.dispatchEvent(new Event("user_avatar_changed"));

      setSuccess(res?.msg || res?.message || t("profile.updateSuccess"));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t("profile.updateError")
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="profile-page animate-fade-in">
      <div className="page-header-row">
        <div>
          <h1 className="page-title">{t("profile.title")}</h1>
          <p className="page-subtitle">
            Manage your personal information and view account summary.
          </p>
        </div>
      </div>

      <div className="profile-grid">
        {/* Left Column: Avatar & Quick Stats */}
        <div className="profile-card profile-sidebar-card">
          <div className="profile-avatar-section">
            <div className="profile-avatar-wrap">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={fullName || "User"}
                  className="profile-avatar-large"
                  referrerPolicy="no-referrer"
                  onError={() => {
                    setAvatarUrl("");
                    localStorage.removeItem("user_avatar");
                    localStorage.removeItem("user_photo");
                    window.dispatchEvent(new Event("user_avatar_changed"));
                  }}
                />
              ) : (
                <div className="profile-avatar-fallback">
                  <UserIcon size={54} />
                </div>
              )}
            </div>

            <h2 className="profile-username-main">{fullName || "User"}</h2>
            <span className="profile-email-main">
              {email || "user@example.com"}
            </span>

            {/* Avatar Switcher Gallery */}
            <div className="avatar-switcher-box">
              <span className="avatar-switcher-label">
                {t("profile.chooseAvatar") || "Choose Avatar"}
              </span>
              <div className="avatar-thumbnails-list">
                {AVATAR_OPTIONS.map((url, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className={`avatar-thumbnail-btn ${avatarUrl === url ? "active" : ""}`}
                    onClick={() => handleSelectAvatar(url)}
                    title={`Avatar ${idx + 1}`}
                  >
                    <img src={url} alt={`Avatar ${idx + 1}`} />
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="avatar-random-btn"
                onClick={handleRandomAvatar}
              >
                <RefreshCw size={13} />
                <span>{t("profile.randomAvatar") || "Random Avatar"}</span>
              </button>
            </div>

            <div className="profile-stats-list">
              <div className="profile-stat-row">
                <div className="flex items-center gap-2">
                  <FolderOpen size={18} className="text-blue" />
                  <span>{t("profile.totalFiles") || "Total Files"}</span>
                </div>
                {/* <span className="font-semibold">{allFiles}</span> */}
              </div>

              <div className="profile-stat-row">
                <div className="flex items-center gap-2">
                  <ShieldCheck size={18} className="text-emerald" />
                  <span>{t("profile.sharedFiles") || "Shared Files"}</span>
                </div>
                <span className="font-semibold">{sharedCount}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Edit Account Form */}
        <div className="profile-details-column">
          <div className="profile-card profile-details-card">
            <h3 className="section-title">
              {t("profile.accountDetails") || "Account Details"}
            </h3>

            {success && (
              <div className="feedback-alert success animate-fade-in">
                <CheckCircle2 size={18} />
                <span>{success}</span>
              </div>
            )}

            {error && <ErrorMessage message={error} />}

            <form onSubmit={handleSubmit} className="profile-form">
              <div className="profile-form-fields">
                <Input
                  id="name"
                  label={t("auth.fullName", "Full Name")}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your name"
                  required
                  leftIcon={<UserIcon size={18} className="text-muted" />}
                />

                <Input
                  id="email"
                  label={t("auth.email", "Email")}
                  type="email"
                  value={email}
                  readOnly
                  disabled
                  helperText={t("profile.emailReadOnly", "Email address cannot be changed.")}
                  leftIcon={<Mail size={18} className="text-muted" />}
                />
              </div>

              <div className="form-actions-row">
                <Button type="submit" variant="primary" disabled={isSaving}>
                  {isSaving ? t("common.loading") : t("common.save")}
                </Button>
              </div>
            </form>
          </div>
        </div>
      </div>

      <SystemStatusSection />
    </div>
  );
}

export default Profile;
