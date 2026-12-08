import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { RectangleEllipsis, KeyRound, Bell, CheckCircle2, AlertCircle, Copy, Check } from "lucide-react";

import Input from "../components/Input";
import Button from "../components/Button";
import Modal from "../components/Modal";
import TwoFactorModal from "../components/TwoFactorModal";
import TwoFactorDisableModal from "../components/TwoFactorDisableModal";
import { changePassword, updateEmailNotification } from "../services/userService";
import {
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

  const [oneTimeApiKey, setOneTimeApiKey] = useState<string>("");
  const [apiId, setApiId] = useState<string>("");
  const [isApiKeyModalOpen, setIsApiKeyModalOpen] = useState(false);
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
    return () => {
      setOneTimeApiKey("");
    };
  }, []);

  useEffect(() => {
    if (!apiKeyMsg) return;
    const timer = setTimeout(() => setApiKeyMsg(""), 3000);
    return () => clearTimeout(timer);
  }, [apiKeyMsg]);

  useEffect(() => {
    if (!apiKeyError) return;
    const timer = setTimeout(() => setApiKeyError(""), 3000);
    return () => clearTimeout(timer);
  }, [apiKeyError]);

  useEffect(() => {
    if (!passwordSuccess) return;
    const timer = setTimeout(() => setPasswordSuccess(""), 3000);
    return () => clearTimeout(timer);
  }, [passwordSuccess]);

  useEffect(() => {
    if (!passwordError) return;
    const timer = setTimeout(() => setPasswordError(""), 3000);
    return () => clearTimeout(timer);
  }, [passwordError]);

  useEffect(() => {
    if (!twoFactorSuccessMsg) return;
    const timer = setTimeout(() => setTwoFactorSuccessMsg(""), 3000);
    return () => clearTimeout(timer);
  }, [twoFactorSuccessMsg]);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch("/api/auth/me", {
          method: "GET",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
        });
        if (res.status === 401) {
          localStorage.removeItem("settings_2fa");
          localStorage.removeItem("is_authenticated");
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
      const res = await updateEmailNotification(checked);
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
    if (isGeneratingApiKey) return;
    setIsGeneratingApiKey(true);
    setApiKeyMsg("");
    setApiKeyError("");
    try {
      const res = await generateApiKey("Default API Key");
      setOneTimeApiKey(res.randomKey);
      setApiId(String(res.apiId));
      setApiKeyCopied(false);
      setIsApiKeyModalOpen(true);
      setApiKeyMsg(t("settings.apiKeyGenerated") || "New API Key generated successfully! Make sure to copy it.");
    } catch (err) {
      setApiKeyError(
        err instanceof Error ? err.message : t("settings.apiKeyGenerateFailed") || "Failed to generate API Key."
      );
    } finally {
      setIsGeneratingApiKey(false);
    }
  }

  function handleCloseApiKeyModal() {
    setIsApiKeyModalOpen(false);
    setOneTimeApiKey("");
    setApiKeyCopied(false);
  }

  async function handleRevokeApiKey() {
    if (!apiId) {
      setOneTimeApiKey("");
      setApiId("");
      setIsApiKeyModalOpen(false);
      return;
    }
    setApiKeyMsg("");
    setApiKeyError("");
    try {
      await revokeApiKey(apiId);
      setOneTimeApiKey("");
      setApiId("");
      setIsApiKeyModalOpen(false);
      setApiKeyMsg(t("settings.apiKeyRevoked") || "API Key has been revoked.");
    } catch (err) {
      setApiKeyError(
        err instanceof Error ? err.message : t("settings.apiKeyRevokeFailed") || "Failed to revoke API Key."
      );
    }
  }

  function handleCopyApiKey() {
    if (!oneTimeApiKey) return;
    navigator.clipboard.writeText(oneTimeApiKey);
    setApiKeyCopied(true);
    setTimeout(() => setApiKeyCopied(false), 2000);
  }

  async function handlePasswordChange(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPasswordError("");
    setPasswordSuccess("");

    if (!currentPassword) {
      setPasswordError(t("profile.currentPasswordRequired", "Current password is required."));
      return;
    }
    if (newPassword.length < 8 || newPassword.length > 32) {
      setPasswordError(t("auth.passwordTooShort"));
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError(t("profile.passwordMismatch", "New passwords do not match."));
      return;
    }

    setIsChangingPassword(true);
    try {
      const res = await changePassword({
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
    <div className="animate-[fadeIn_300ms_ease-out]">
      <div className="mb-6">
        <h1 className="m-0 text-[var(--font-size-xl)] font-bold text-text">{t("settings.title")}</h1>
        <p className="mt-1 text-sm text-text-muted">
          {t("settings.description")}
        </p>
      </div>

      <div className="flex flex-col gap-5">
        <div className="bg-surface border border-border rounded-lg p-5">
          <h3 className="m-0 text-base font-bold text-text flex items-center gap-2 mb-4">
            <RectangleEllipsis size={20} className="text-[#10b981]" />
            <span>{t("settings.security")}</span>
          </h3>

          <div className="flex items-start justify-between gap-4 py-3">
            <div>
              <p className="m-0 text-sm font-medium text-text">{t("settings.twoFactor")}</p>
              <p className="m-0 mt-0.5 text-xs text-text-muted">{t("settings.twoFactorDesc")}</p>
              {twoFactor && (
                <div className="mt-1.5">
                  <span className="inline-flex items-center gap-1.5 text-xs text-[#16a34a]">
                    <span className="w-2 h-2 rounded-full bg-[#16a34a]" />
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
            <div className="flex items-center gap-2 px-3 py-1 rounded-sm text-[#16a34a] text-sm mt-3 animate-[fadeIn_200ms_ease-out]">
              <CheckCircle2 size={18} />
              <span>{twoFactorSuccessMsg}</span>
            </div>
          )}

          <div className="h-px bg-border my-4" />

          <h4 className="m-0 text-sm font-semibold text-text flex items-center gap-2 mb-4">
            <KeyRound size={18} className="text-text-muted" />
            <span>{t("profile.changePassword")}</span>
          </h4>

          <form onSubmit={handlePasswordChange} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label={t("profile.currentPassword", "Current Password")}
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="••••••••"
              required
              showAsterisk={false}
            />
            <Input
              label={t("profile.newPassword", "New Password")}
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="••••••••"
              required
              showAsterisk={false}
            />
            <Input
              label={t("profile.confirmPassword", "Confirm Password")}
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              required
              showAsterisk={false}
            />
            {passwordSuccess && (
              <div className="sm:col-span-3 flex items-center gap-2 px-3 py-1 rounded-sm text-[#16a34a] text-sm animate-[fadeIn_200ms_ease-out]">
                <CheckCircle2 size={18} />
                <span>{passwordSuccess}</span>
              </div>
            )}

            {passwordError && (
              <div className="sm:col-span-3 flex items-center gap-2 px-3 py-1 rounded-sm text-danger text-sm animate-[fadeIn_200ms_ease-out]">
                <AlertCircle size={18} />
                <span>{passwordError}</span>
              </div>
            )}
            <div className="sm:col-span-3 flex justify-start">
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

        <div className="bg-surface border border-border rounded-lg p-5">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="m-0 text-base font-bold text-text flex items-center gap-2">
              <KeyRound size={20} className="text-[#10b981] shrink-0" />
              <span className="whitespace-nowrap">
                {t("settings.apiKeysTitle")}
              </span>
            </h3>

            <Link
              to="/api-docs"
              className="ms-auto whitespace-nowrap text-sm text-text-muted hover:text-text transition-colors duration-150 no-underline"
            >
              {t("settings.apiDocsLink")} →
            </Link>
          </div>
          <p className="m-0 text-xs text-text-muted mb-4">
            {t("settings.apiKeysDesc")}
          </p>
          <div className="flex items-start justify-between gap-4 py-3">
            <div>
              <p className="m-0 text-sm font-medium text-text">{t("settings.activeApiKey")}</p>
              {apiId ? (
                <p className="m-0 mt-1 text-xs text-text-muted">
                  {t("settings.apiKeyActiveStatus")}
                </p>
              ) : (
                <p className="m-0 mt-1 text-xs text-text-muted">{t("settings.noApiKey")}</p>
              )}
            </div>

            <div className="flex gap-2">
              {apiId ? (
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
                  <KeyRound size={14} />
                  <span>{isGeneratingApiKey ? t("settings.generatingKey") : t("settings.generateKey")}</span>
                </Button>
              )}
            </div>
          </div>
          {apiKeyMsg && (
            <div className="flex items-center gap-2 px-3 py-1 rounded-sm text-[#16a34a] text-sm mt-3 animate-[fadeIn_200ms_ease-out]">
              <CheckCircle2 size={18} />
              <span>{apiKeyMsg}</span>
            </div>
          )}
          {apiKeyError && (
            <div className="flex items-center gap-2 px-3 py-1 rounded-sm text-danger text-sm mt-3 animate-[fadeIn_200ms_ease-out]">
              <AlertCircle size={18} />
              <span>{apiKeyError}</span>
            </div>
          )}
        </div>
        <div className="bg-surface border border-border rounded-lg p-5">
          <h3 className="m-0 text-base font-bold text-text flex items-center gap-2 mb-4">
            <Bell size={20} className="text-[#3b82f6]" />
            <span>{t("settings.preferences")}</span>
          </h3>

          <div className="flex items-start justify-between gap-4 py-3">
            <div>
              <p className="m-0 text-sm font-medium text-text">{t("settings.notifications")}</p>
              <p className="m-0 mt-0.5 text-xs text-text-muted">{t("settings.notificationsDesc")}</p>
              {notificationsSuccessMsg && (
                <p className="m-0 mt-1.5 text-xs text-[#16a34a] flex items-center gap-1">
                  <CheckCircle2 size={14} />
                  <span>{notificationsSuccessMsg}</span>
                </p>
              )}
              {notificationsErrorMsg && (
                <p className="m-0 mt-1.5 text-xs text-danger flex items-center gap-1">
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

      {isApiKeyModalOpen && (
        <Modal
          onClose={handleCloseApiKeyModal}
          title={t("settings.apiKeyModalTitle")}
        >
          <div className="flex flex-col gap-4">
            <div className="flex items-start gap-2.5 p-3 rounded-sm border border-[#f59e0b]/40 bg-[#f59e0b]/10 text-text text-xs leading-relaxed">
              <AlertCircle size={16} className="text-[#f59e0b] shrink-0 mt-0.5" />
              <span>{t("settings.apiKeyOneTimeWarning")}</span>
            </div>

            <div className="flex items-center gap-2">
              <code className="flex-1 font-mono text-xs sm:text-sm px-3 py-2 bg-bg border border-border rounded-sm break-all select-all">
                {oneTimeApiKey}
              </code>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleCopyApiKey}
                title={t("common.copy")}
              >
                {apiKeyCopied ? <Check size={14} className="text-[#10b981]" /> : <Copy size={14} />}
                <span>{apiKeyCopied ? t("common.copied") : t("common.copy")}</span>
              </Button>
            </div>

            <div className="flex justify-end pt-2">
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={handleCloseApiKeyModal}
              >
                {t("common.close")}
              </Button>
            </div>
          </div>
        </Modal>
      )}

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
