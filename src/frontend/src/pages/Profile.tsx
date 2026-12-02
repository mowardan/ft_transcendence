import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  User as UserIcon,
  Mail,
  FolderOpen,
  ShieldCheck,
  CheckCircle2,
} from "lucide-react";

import Input from "../components/Input";
import Button from "../components/Button";
import ErrorMessage from "../components/ErrorMessage";
import { updateProfile, updateAvatar } from "../services/userService";
import { sanitizeAvatarUrl } from "../utils/avatar";

const AVATAR_OPTIONS = [
  "https://api.dicebear.com/10.x/croodles/svg?seed=ra2m7n3e",
  "https://api.dicebear.com/10.x/croodles/svg?seed=bazghoro",
  "https://api.dicebear.com/10.x/croodles/svg?seed=j7q28kaa",
  "https://api.dicebear.com/10.x/croodles/svg?seed=hqk5vcz6",
  "https://api.dicebear.com/10.x/croodles/svg?seed=zqjak2r7",
];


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
  const [sharedCount, setSharedCount] = useState<number>(0);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!success) return;
    const timer = setTimeout(() => setSuccess(""), 3000);
    return () => clearTimeout(timer);
  }, [success]);

  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(() => setError(""), 3000);
    return () => clearTimeout(timer);
  }, [error]);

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
          return null;
        }
        if (!res.ok) {
          throw new Error(`Failed to fetch profile: ${res.status}`);
        }
        return res.json();
      })
      .then((data) => {
        if (!data) return;
        const user = data.user || data;
        const name =
          user.fullName ||
          user.name ||
          user.username ||
          (typeof user === "string" ? user : null);
        const userEmail = user.email;
        const userPhoto = user.photo || user.picture;
        setAllFiles(user.file_count);
        setSharedCount(
          typeof user.shared_with_me === "number"
            ? user.shared_with_me
            : 0
        );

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

    updateAvatar(url).catch((err) => {
      console.warn("Could not save avatar to backend yet:", err);
    });
  }


  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setSuccess("");

    const trimmedName = fullName.trim();
    if (!trimmedName || trimmedName.length < 4 || trimmedName.length > 10) {
      setError(t("profile.nameTooShort", "Username must be at least between 4 and 10 characters long."));
      return;
    }

    setIsSaving(true);

    try {
      const res = await updateProfile({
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
    <div className="animate-[fadeIn_300ms_ease-out]">
      <div className="mb-6">
        <div>
          <h1 className="m-0 text-[var(--font-size-xl)] font-bold text-text">{t("profile.title")}</h1>
          <p className="mt-1 text-sm text-text-muted">
            Manage your personal information and view account summary.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[280px_1fr] gap-5 items-start max-[860px]:grid-cols-1">
        {/* Left Column: Avatar & Quick Stats */}
        <div className="bg-surface border border-border rounded-lg p-5">
          <div className="flex flex-col items-center text-center">
            <div className="mb-3">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={fullName || "User"}
                  className="w-24 h-24 rounded-full object-cover border-2 border-border"
                  referrerPolicy="no-referrer"
                  onError={() => {
                    setAvatarUrl("");
                    localStorage.removeItem("user_avatar");
                    localStorage.removeItem("user_photo");
                    window.dispatchEvent(new Event("user_avatar_changed"));
                  }}
                />
              ) : (
                <div className="w-24 h-24 rounded-full bg-bg border-2 border-border flex items-center justify-center text-text-muted">
                  <UserIcon size={54} />
                </div>
              )}
            </div>

            <h2 className="m-0 text-base font-bold text-text">{fullName || "User"}</h2>
            <span className="text-sm text-text-muted mt-0.5">
              {email || "user@example.com"}
            </span>

            {/* Avatar Switcher Gallery */}
            <div className="w-full mt-5 pt-4 border-t border-border">
              <span className="block text-xs font-medium text-text-muted mb-2">
                {t("profile.chooseAvatar") || "Choose Avatar"}
              </span>
              <div className="flex items-center justify-center gap-2 flex-wrap">
                {AVATAR_OPTIONS.map((url, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className={`w-9 h-9 rounded-full overflow-hidden border-2 cursor-pointer transition-all duration-150 p-0 bg-transparent ${avatarUrl === url ? 'border-button-bg scale-110' : 'border-border hover:border-text-muted'}`}
                    onClick={() => handleSelectAvatar(url)}
                    title={`Avatar ${idx + 1}`}
                  >
                    <img src={url} alt={`Avatar ${idx + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            </div>

            <div className="w-full mt-5 pt-4 border-t border-border flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FolderOpen size={18} className="text-[#3b82f6]" />
                  <span className="text-sm text-text">{t("profile.totalFiles") || "Total Files"}</span>
                </div>
                <span className="font-semibold text-sm text-text">{allFiles}</span>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShieldCheck size={18} className="text-[#10b981]" />
                  <span className="text-sm text-text">{t("profile.sharedFiles") || "Shared Files"}</span>
                </div>
                <span className="font-semibold text-sm text-text">{sharedCount}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Edit Account Form */}
        <div>
          <div className="bg-surface border border-border rounded-lg p-5">
            <h3 className="m-0 text-base font-bold text-text mb-4">
              {t("profile.accountDetails") || "Account Details"}
            </h3>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  id="name"
                  label={t("auth.fullName", "Full Name")}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your name"
                  required
                  showAsterisk={false}
                  leftIcon={<UserIcon size={18} className="text-text-muted" />}
                />

                <Input
                  id="email"
                  label={t("auth.email", "Email")}
                  type="email"
                  value={email}
                  readOnly
                  disabled
                  helperText={t("profile.emailReadOnly", "Email address cannot be changed.")}
                  leftIcon={<Mail size={18} className="text-text-muted" />}
                />
              </div>
                 {success && (
              <div className="flex items-center gap-2 px-3 py-1 rounded-sm text-[#16a34a] text-sm mt-2 animate-[fadeIn_200ms_ease-out]">
                <CheckCircle2 size={18} />
                <span>{success}</span>
              </div>
            )}
            {error && <ErrorMessage message={error} />}

              <div className="flex justify-end mt-2">
                <Button type="submit" variant="primary" disabled={isSaving}>
                  {isSaving ? t("common.loading") : t("common.save")}
                </Button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Profile;
