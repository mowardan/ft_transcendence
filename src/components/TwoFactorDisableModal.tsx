import { useState, useCallback } from "react";
import { useTranslation } from "react-i18next";
import Modal from "./Modal";

interface TwoFactorDisableModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

function TwoFactorDisableModal({
  isOpen,
  onClose,
  onSuccess,
}: TwoFactorDisableModalProps) {
  const { t } = useTranslation();
  const [code, setCode] = useState("");
  const [isDisabling, setIsDisabling] = useState(false);
  const [error, setError] = useState("");

  const handleClose = useCallback(() => {
    setCode("");
    setError("");
    onClose();
  }, [onClose]);

  if (!isOpen) return null;

  const handleDisable = async (e: React.FormEvent) => {
    e.preventDefault();
    const uCode = code.replace(/\D/g, "").trim();

    if (uCode.length !== 6 || !/^\d{6}$/.test(uCode)) {
      setError(t("auth.enterValidCode") || "Please enter a valid 6-digit code.");
      return;
    }

    setIsDisabling(true);
    setError("");

    try {
      const res = await fetch("/api/auth/2fa/disable", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ code: uCode }),
      });

      const data = await res.json().catch(() => null);

      if (res.ok) {
        onSuccess();
        handleClose();
        return;
      }

      setError(
        data?.msg ||
        data?.message ||
        t("settings.disable2faFailed") ||
        "Failed to disable 2FA. Please verify your code and try again."
      );
    } catch {
      setError(
        t("settings.networkError") ||
        "An unexpected network error occurred. Please try again."
      );
    } finally {
      setIsDisabling(false);
    }
  };

  return (
    <Modal
      title={t("settings.disableTwoFactorTitle") || "Disable Two-Factor Authentication"}
      onClose={handleClose}
    >
      <form onSubmit={handleDisable}>
        <p className="modal-message">
          {t("settings.disableTwoFactorDesc") ||
            "To turn off two-factor authentication, enter the current 6-digit code from your authenticator app."}
        </p>

        <div style={{ margin: "1.25rem 0 1.5rem", textAlign: "center" }}>
          <label
            htmlFor="disable-2fa-code"
            style={{
              display: "block",
              fontSize: "0.875rem",
              fontWeight: 600,
              color: "var(--text)",
              marginBottom: "0.5rem",
              textAlign: "center",
            }}
          >
            {t("auth.twoFactorCode") || "6-Digit Code"}
          </label>
          <input
            id="disable-2fa-code"
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={6}
            placeholder="••••••"
            value={code}
            onChange={(e) => {
              setCode(e.target.value.replace(/\D/g, "").slice(0, 6));
              if (error) setError("");
            }}
            className="disable-2fa-code-input"
            autoFocus
            disabled={isDisabling}
            required
          />
        </div>

        {error && (
          <p
            role="alert"
            style={{
              color: "var(--danger)",
              fontSize: "0.875rem",
              margin: "-0.5rem 0 1.25rem",
              textAlign: "center",
            }}
          >
            {error}
          </p>
        )}

        <div className="modal-actions">
          <button
            type="button"
            className="modal-btn-cancel"
            onClick={handleClose}
            disabled={isDisabling}
          >
            {t("common.cancel") || "Cancel"}
          </button>
          <button
            type="submit"
            className="modal-btn-danger"
            disabled={code.length !== 6 || isDisabling}
          >
            {isDisabling
              ? t("settings.disabling") || "Disabling..."
              : t("settings.disableTwoFactorButton") || "Disable 2FA"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default TwoFactorDisableModal;
