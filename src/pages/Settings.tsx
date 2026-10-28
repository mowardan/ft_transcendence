import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Shield, Key, Bell, CheckCircle2, AlertCircle, QrCode } from "lucide-react";

import Input from "../components/Input";
import Button from "../components/Button";
import TwoFactorModal from "../components/TwoFactorModal";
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
          localStorage.removeItem("is_authenticated");
          navigate("/login");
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

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  function handleToggle2FA(e: React.ChangeEvent<HTMLInputElement>) {
    const checked = e.target.checked;
    if (checked) {
      setIs2FAModalOpen(true);
    } else {
      setTwoFactor(false);
      localStorage.setItem("settings_2fa", "false");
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

    setIsChangingPassword(true);
    try {
      const token = localStorage.getItem("auth_token") || "";
      await changePassword(token, {
        currentPassword,
        newPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      setPasswordSuccess(t("profile.passwordChanged"));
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
                  <span className="two-factor-badge">Active</span>
                  <button
                    type="button"
                    className="settings-link-btn"
                    onClick={() => setIs2FAModalOpen(true)}
                  >
                    <QrCode size={14} className="inline mr-1" />
                    <span>View QR Code / Key</span>
                  </button>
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
              label="Current Password"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="••••••••"
            />
            <Input
              label="New Password"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="••••••••"
            />
            <div className="mt-2">
              <Button
                type="submit"
                variant="secondary"
                size="md"
                disabled={isChangingPassword}
              >
                {isChangingPassword ? t("common.loading") : "Update Password"}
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
        }}
      />
    </div>
  );
}

export default Settings;
