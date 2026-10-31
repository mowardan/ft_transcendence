import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Shield, Key, Bell, CheckCircle2, AlertCircle } from "lucide-react";

import Input from "../components/Input";
import Button from "../components/Button";
import TwoFactorModal from "../components/TwoFactorModal";
import TwoFactorDisableModal from "../components/TwoFactorDisableModal";
import { changePassword } from "../services/userService";

function Settings() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch("/api/auth/me", {
          method: "GET",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
        });
        if (res.status === 401) {
          localStorage.removeItem("auth_token");
          localStorage.removeItem("settings_2fa");
          localStorage.removeItem("is_authenticated");
          navigate("/login");
        } else if (res.ok) {
          const data = await res.json().catch(() => null);
          if (data?.user?.totp_enabled !== undefined) {
            const isEnabled = Boolean(data.user.totp_enabled);
            setTwoFactor(isEnabled);
            localStorage.setItem("settings_2fa", String(isEnabled));
          } else if (localStorage.getItem("settings_2fa") === null) {
            setTwoFactor(false);
            localStorage.setItem("settings_2fa", "false");
          }
        }
      } catch (err) {
        console.error("Auth check error in Settings:", err);
      }
    };
    checkAuth();
  }, [navigate]);

  const [notifications, setNotifications] = useState(() => {
    const saved = localStorage.getItem("settings_notifications");
    return saved !== null ? saved === "true" : true;
  });

  const [twoFactor, setTwoFactor] = useState(() => {
    const saved = localStorage.getItem("settings_2fa");
    return saved !== null ? saved === "true" : false;
  });

  const [is2FAModalOpen, setIs2FAModalOpen] = useState(false);
  const [isDisable2FAModalOpen, setIsDisable2FAModalOpen] = useState(false);
  const [twoFactorSuccessMsg, setTwoFactorSuccessMsg] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  function handleToggle2FA(e: React.ChangeEvent<HTMLInputElement>) {
    const checked = e.target.checked;
    setTwoFactorSuccessMsg("");
    if (checked) {
      setIs2FAModalOpen(true);
    } else {
      setIsDisable2FAModalOpen(true);
    }
  }

  function handleToggleNotifications(e: React.ChangeEvent<HTMLInputElement>) {
    const checked = e.target.checked;
    setNotifications(checked);
    localStorage.setItem("settings_notifications", String(checked));
  }

  async function handlePasswordChange(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPasswordError("");
    setPasswordSuccess("");

    if (!currentPassword) {
      setPasswordError(t("profile.currentPassword") + " is required");
      return;
    }
    if (newPassword.length < 8) {
      setPasswordError(t("profile.passwordTooShort"));
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError(t("profile.passwordMismatch", "New passwords do not match."));
      return;
    }

    setIsChangingPassword(true);
    try {
      const token = localStorage.getItem("auth_token") || localStorage.getItem("token") || "";
      const res = await changePassword(token, {
        currentPassword,
        newPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordSuccess(res?.msg || res?.message || t("profile.passwordChanged"));
    } catch (err) {
      setPasswordError(
        err instanceof Error ? err.message : t("profile.passwordChangeError")
      );
    } finally {
      setIsChangingPassword(false);
    }
  }
  return (
    <div className="settings-page animate-fade-in">
      <div className="page-header-row">
        <h1 className="page-title">{t("settings.title")}</h1>
        <p className="page-subtitle">
          {t("settings.description")}
        </p>
      </div>

      <div className="settings-grid">
        <div className="settings-card">
          <h3 className="settings-section-title">
            <Shield size={20} className="text-emerald" />
            <span>{t("settings.security")}</span>
          </h3>

          <div className="settings-row">
            <div>
              <p className="setting-label">{t("settings.twoFactor")}</p>
              <p className="setting-desc">{t("settings.twoFactorDesc")}</p>
              {twoFactor && (
                <div className="two-factor-active-status">
                  <span className="two-factor-status-indicator">
                    <span className="two-factor-dot" />
                    <span>{t("common.active", "Active")}</span>
                  </span>
                </div>
              )}
            </div>
            <label className="toggle-switch">
              <input
                type="checkbox"
                checked={twoFactor}
                onChange={handleToggle2FA}
              />
              <span className="toggle-slider" />
            </label>
          </div>

          {twoFactorSuccessMsg && (
            <div className="feedback-alert success animate-fade-in mt-3">
              <CheckCircle2 size={18} />
              <span>{twoFactorSuccessMsg}</span>
            </div>
          )}

          <div className="settings-divider" />

          <h4 className="sub-heading mb-4">
            <Key size={18} className="inline mr-2 text-muted" />
            <span>Change Password</span>
          </h4>

          {passwordSuccess && (
            <div className="feedback-alert success animate-fade-in">
              <CheckCircle2 size={18} />
              <span>{passwordSuccess}</span>
            </div>
          )}

          {passwordError && (
            <div className="feedback-alert error animate-fade-in">
              <AlertCircle size={18} />
              <span>{passwordError}</span>
            </div>
          )}

          <form onSubmit={handlePasswordChange} className="password-form-grid">
            <Input
              label={t("profile.currentPassword", "Current Password")}
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
            <Input
              label={t("profile.newPassword", "New Password")}
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
            <Input
              label={t("profile.confirmPassword", "Confirm Password")}
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
            <div className="mt-2">
              <Button
                type="submit"
                variant="secondary"
                size="md"
                disabled={isChangingPassword}
              >
                {isChangingPassword ? t("common.loading") : t("profile.changePassword", "Update Password")}
              </Button>
            </div>
          </form>
        </div>

        <div className="settings-card">
          <h3 className="settings-section-title">
            <Bell size={20} className="text-blue" />
            <span>{t("settings.preferences")}</span>
          </h3>

          <div className="settings-row">
            <div>
              <p className="setting-label">{t("settings.notifications")}</p>
              <p className="setting-desc">{t("settings.notificationsDesc")}</p>
            </div>
            <label className="toggle-switch">
              <input
                type="checkbox"
                checked={notifications}
                onChange={handleToggleNotifications}
              />
              <span className="toggle-slider" />
            </label>
          </div>
        </div>
      </div>

      <TwoFactorModal
        isOpen={is2FAModalOpen}
        onClose={() => setIs2FAModalOpen(false)}
        onSuccess={() => {
          setTwoFactor(true);
          localStorage.setItem("settings_2fa", "true");
          setTwoFactorSuccessMsg(
            t("settings.twoFactorEnabledSuccess") ||
              "Two-factor authentication enabled successfully."
          );
        }}
      />

      <TwoFactorDisableModal
        isOpen={isDisable2FAModalOpen}
        onClose={() => setIsDisable2FAModalOpen(false)}
        onSuccess={() => {
          setTwoFactor(false);
          localStorage.setItem("settings_2fa", "false");
          setTwoFactorSuccessMsg(
            t("settings.twoFactorDisabledSuccess") ||
              "Two-factor authentication disabled successfully."
          );
        }}
      />
    </div>
  );
}

export default Settings;
