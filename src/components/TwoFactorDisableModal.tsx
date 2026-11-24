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
        <p className="text-sm text-text-muted leading-relaxed mb-4">
          {t("settings.disableTwoFactorDesc") ||
            "To turn off two-factor authentication, enter the current 6-digit code from your authenticator app."}
        </p>

        <div className="my-5 text-center">
          <label
            htmlFor="disable-2fa-code"
            className="block text-sm font-semibold text-text mb-2 text-center"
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
            className="w-full max-w-[200px] mx-auto text-center text-2xl font-bold font-mono tracking-[0.35em] py-2.5 px-3 bg-surface border border-border rounded-sm"
            autoFocus
            disabled={isDisabling}
            required
          />
        </div>

        {error && (
          <p
            role="alert"
            className="text-danger text-sm -mt-2 mb-5 text-center"
          >
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            className="bg-surface text-text border border-border rounded-sm py-2.5 px-4 font-medium cursor-pointer transition-colors duration-150 hover:bg-bg hover:border-text"
            onClick={handleClose}
            disabled={isDisabling}
          >
            {t("common.cancel") || "Cancel"}
          </button>
          <button
            type="submit"
            className="bg-danger text-white border border-danger rounded-sm py-2.5 px-4 transition-colors duration-150 hover:bg-danger-hover hover:border-danger-hover disabled:opacity-60 disabled:cursor-not-allowed"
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
