import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Shield, Key, Bell, CheckCircle2, AlertCircle, Copy, Check, Eye, EyeOff } from "lucide-react";

import Input from "../components/Input";
import Button from "../components/Button";
import TwoFactorModal from "../components/TwoFactorModal";
import TwoFactorDisableModal from "../components/TwoFactorDisableModal";
import { changePassword, updateEmailNotification } from "../services/userService";
import {
  getStoredApiKey,
  getStoredApiId,
  clearStoredApiKey,
  generateApiKey,
  revokeApiKey,
} from "../services/fileService";

function Settings() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState(() => {
    const saved = localStorage.getItem("settings_notifications");
    return saved !== null ? saved === "true" : true;
  });

  const [twoFactor, setTwoFactor] = useState(() => {
    const saved = localStorage.getItem("settings_2fa");
    return saved !== null ? saved === "true" : false;
  });

  const [isUpdatingNotifications, setIsUpdatingNotifications] = useState(false);
  const [notificationsSuccessMsg, setNotificationsSuccessMsg] = useState("");
  const [notificationsErrorMsg, setNotificationsErrorMsg] = useState("");

  const [is2FAModalOpen, setIs2FAModalOpen] = useState(false);
  const [isDisable2FAModalOpen, setIsDisable2FAModalOpen] = useState(false);
  const [twoFactorSuccessMsg, setTwoFactorSuccessMsg] = useState("");

  // api key
  const [apiKey, setApiKey] = useState<string>(() => getStoredApiKey());
  const [apiId, setApiId] = useState<string>(() => getStoredApiId());
  const [showApiKey, setShowApiKey] = useState(false);
  const [apiKeyCopied, setApiKeyCopied] = useState(false);
  const [isGeneratingApiKey, setIsGeneratingApiKey] = useState(false);
  const [apiKeyMsg, setApiKeyMsg] = useState("");
  const [apiKeyError, setApiKeyError] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");
  const [isChangingPassword, setIsChangingPassword] = useState(false);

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
          clearStoredApiKey();
          navigate("/login");
        } else if (res.ok) {
          const data = await res.json().catch(() => null);
          const email = data?.user?.email || data?.email;
          if (email) {
            localStorage.setItem("user_email", email);
          }
          const id = data?.user?.id || data?.id;
          if (id) {
            localStorage.setItem("user_id", String(id));
          }
          // sync api key for this account
          setApiKey(getStoredApiKey());
          setApiId(getStoredApiId());

          if (data?.user?.totp_enabled !== undefined) {
            const isEnabled = Boolean(data.user.totp_enabled);
            setTwoFactor(isEnabled);
            localStorage.setItem("settings_2fa", String(isEnabled));
          } else if (localStorage.getItem("settings_2fa") === null) {
            setTwoFactor(false);
            localStorage.setItem("settings_2fa", "false");
          }

          if (data?.user?.email_notification !== undefined) {
            const isEmailNotif = Boolean(data.user.email_notification);
            setNotifications(isEmailNotif);
            localStorage.setItem("settings_notifications", String(isEmailNotif));
          }
        }
      } catch (err) {
        console.error("Auth check error in Settings:", err);
      }
    };
    checkAuth();
  }, [navigate]);

  function handleToggle2FA(e: React.ChangeEvent<HTMLInputElement>) {
    const checked = e.target.checked;
    setTwoFactorSuccessMsg("");
    if (checked) {
      setIs2FAModalOpen(true);
    } else {
      setIsDisable2FAModalOpen(true);
    }
  }

  async function handleToggleNotifications(e: React.ChangeEvent<HTMLInputElement>) {
    const checked = e.target.checked;
    setNotifications(checked);
    setIsUpdatingNotifications(true);
    setNotificationsSuccessMsg("");
    setNotificationsErrorMsg("");

    try {
      const token = localStorage.getItem("auth_token") || "";
      const res = await updateEmailNotification(token, checked);
      localStorage.setItem("settings_notifications", String(checked));
      setNotificationsSuccessMsg(
        res?.msg ||
          res?.message ||
          (checked
            ? t("settings.notificationsEnabled") || "Email notifications enabled successfully."
            : t("settings.notificationsDisabled") || "Email notifications disabled successfully.")
      );
      setTimeout(() => setNotificationsSuccessMsg(""), 4000);
    } catch (err) {
      setNotifications(!checked);
      localStorage.setItem("settings_notifications", String(!checked));
      setNotificationsErrorMsg(
        err instanceof Error
          ? err.message
          : t("settings.notificationsFailed") || "Failed to update notification settings."
      );
      setTimeout(() => setNotificationsErrorMsg(""), 5000);
    } finally {
      setIsUpdatingNotifications(false);
    }
  }

  async function handleGenerateApiKey() {
    setIsGeneratingApiKey(true);
    setApiKeyMsg("");
    setApiKeyError("");
    try {
      const res = await generateApiKey("Default API Key");
      setApiKey(res.randomKey);
      setApiId(String(res.apiId));
      setShowApiKey(true);
      setApiKeyMsg(t("settings.apiKeyGenerated") || "New API Key generated successfully! Make sure to copy it.");
    } catch (err) {
      setApiKeyError(
        err instanceof Error ? err.message : t("settings.apiKeyGenerateFailed") || "Failed to generate API Key."
      );
    } finally {
      setIsGeneratingApiKey(false);
    }
  }

  async function handleRevokeApiKey() {
    if (!apiId) {
      setApiKey("");
      setApiId("");
      setShowApiKey(false);
      clearStoredApiKey();
      return;
    }
    setApiKeyMsg("");
    setApiKeyError("");
    try {
      await revokeApiKey(apiId);
      setApiKey("");
      setApiId("");
      setShowApiKey(false);
      clearStoredApiKey();
      setApiKeyMsg(t("settings.apiKeyRevoked") || "API Key has been revoked.");
    } catch (err) {
      setApiKeyError(
        err instanceof Error ? err.message : t("settings.apiKeyRevokeFailed") || "Failed to revoke API Key."
      );
    }
  }

  function handleCopyApiKey() {
    if (!apiKey) return;
    navigator.clipboard.writeText(apiKey);
    setApiKeyCopied(true);
    setTimeout(() => setApiKeyCopied(false), 2000);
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
            <span>{t("profile.changePassword")}</span>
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
            <Key size={20} className="text-emerald" />
            <span>{t("settings.apiKeysTitle")}</span>
          </h3>
          <p className="setting-desc mb-4">
            {t("settings.apiKeysDesc")}
          </p>

          {apiKeyMsg && (
            <div className="feedback-alert success animate-fade-in mb-3">
              <CheckCircle2 size={18} />
              <span>{apiKeyMsg}</span>
            </div>
          )}

          {apiKeyError && (
            <div className="feedback-alert error animate-fade-in mb-3">
              <AlertCircle size={18} />
              <span>{apiKeyError}</span>
            </div>
          )}

          <div className="settings-row">
            <div>
              <p className="setting-label">{t("settings.activeApiKey")}</p>
              {apiKey ? (
                <div className="mt-2 flex items-center flex-wrap gap-2">
                  <span
                    className="api-key-badge font-mono text-sm px-2 py-1 bg-surface border border-border rounded max-w-full break-all select-all"
                    title={showApiKey ? "API Key (Click to select)" : "Masked API Key"}
                  >
                    {showApiKey ? apiKey : "••••••••••••••••••••••••••••••••"}
                  </span>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={(e) => {
                      e.preventDefault();
                      setShowApiKey((prev) => !prev);
                    }}
                    title={showApiKey ? t("common.hide") : t("common.show")}
                  >
                    {showApiKey ? <EyeOff size={14} /> : <Eye size={14} />}
                    <span>{showApiKey ? t("common.hide") : t("common.show")}</span>
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={(e) => {
                      e.preventDefault();
                      handleCopyApiKey();
                    }}
                    title={t("common.copy")}
                  >
                    {apiKeyCopied ? <Check size={14} className="text-emerald" /> : <Copy size={14} />}
                    <span>{apiKeyCopied ? t("common.copied") : t("common.copy")}</span>
                  </Button>
                </div>
              ) : (
                <p className="setting-desc mt-1">{t("settings.noApiKey")}</p>
              )}
            </div>

            <div className="flex gap-2">
              {apiKey ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleRevokeApiKey}
                >
                  {t("settings.revokeKey")}
                </Button>
              ) : (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleGenerateApiKey}
                  disabled={isGeneratingApiKey}
                >
                  <Key size={14} />
                  <span>{isGeneratingApiKey ? t("settings.generatingKey") : t("settings.generateKey")}</span>
                </Button>
              )}
            </div>
          </div>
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
              {notificationsSuccessMsg && (
                <p style={{ fontSize: "0.825rem", marginTop: "6px", color: "#16a34a", display: "flex", alignItems: "center", gap: "4px" }}>
                  <CheckCircle2 size={14} />
                  <span>{notificationsSuccessMsg}</span>
                </p>
              )}
              {notificationsErrorMsg && (
                <p style={{ fontSize: "0.825rem", marginTop: "6px", color: "var(--danger)", display: "flex", alignItems: "center", gap: "4px" }}>
                  <AlertCircle size={14} />
                  <span>{notificationsErrorMsg}</span>
                </p>
              )}
            </div>
            <label className="toggle-switch">
              <input
                type="checkbox"
                checked={notifications}
                disabled={isUpdatingNotifications}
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
