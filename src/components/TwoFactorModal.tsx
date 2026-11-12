import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { QrCode, Key, Copy, Check, ShieldCheck, AlertCircle, Loader2 } from "lucide-react";
import Modal from "./Modal";
import Button from "./Button";

interface TwoFactorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  userEmail?: string;
}

function generateSecretKey(length = 16): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let result = "";
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

function TwoFactorModal({ isOpen, onClose, onSuccess, userEmail }: TwoFactorModalProps) {
  const { t } = useTranslation();
  const [qrCodeUrl, setQrCodeUrl] = useState<string>("");
  const [secret, setSecret] = useState<string>("");
  const [code, setCode] = useState<string>("");
  const [copied, setCopied] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState<string>("");

  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;

    async function loadQRCode() {
      const email = userEmail || localStorage.getItem("user_email") || "user@secureshare.local";

      try {
        const res = await fetch("/api/auth/2fa/enroll", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ email }),
        });

        if (res.ok) {
          const data = await res.json();
          if (isMounted) {
            const qr = data.qrCode || data.qr_code || data.qrcode || data.qrCodeUrl;
            if (qr) {
              setQrCodeUrl(qr);
            } else if (data.uri || data.otpauth_url) {
              const uri = data.uri || data.otpauth_url;
              setQrCodeUrl(`https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(uri)}`);
            }
            setSecret(data.secret || data.secretKey || "");
            setIsLoading(false);
            return;
          }
        }
      } catch {
        // Fallback to local setup
      }

      const savedSecret = localStorage.getItem("totp_active_secret") || generateSecretKey();
      localStorage.setItem("totp_active_secret", savedSecret);

      const otpUri = `otpauth://totp/Secure%20File%20Sharing:${encodeURIComponent(email)}?secret=${savedSecret}&issuer=Secure%20File%20Sharing`;
      const fallbackUrl = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=10&data=${encodeURIComponent(otpUri)}`;

      if (isMounted) {
        setQrCodeUrl(fallbackUrl);
        setSecret(savedSecret);
        setIsLoading(false);
      }
    }

    loadQRCode();

    return () => {
      isMounted = false;
    };
  }, [isOpen, userEmail]);

  const handleCopySecret = async () => {
    if (!secret) return;
    try {
      await navigator.clipboard.writeText(secret);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    const uCode = code.replace(/\s+/g, "").trim();

    if (uCode.length !== 6 || !/^\d{6}$/.test(uCode)) {
      setError(t("twoFactor.enterValidCode") || "Please enter a valid 6-digit code.");
      return;
    }

    setIsVerifying(true);
    setError("");

    try {
      const res = await fetch("/api/auth/2fa/enable", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ code: uCode }),
      });

      if (res.ok) {
        onSuccess();
        onClose();
        return;
      }

      const data = await res.json().catch(() => null);
      if (res.status === 400 || res.status === 401) {
        setError(data?.message || data?.msg || t("twoFactor.invalidCode") || "Invalid code. Please try again.");
      } else {
        setError(data?.message || data?.msg || t("auth.serverError") || "Internal server error");
      }
      return;
    } catch {
      setError(t("twoFactor.enableFailed") || "We couldn't enable two-factor authentication. Check your connection again.");
      return;
    } finally {
      setIsVerifying(false);
    }
  };

  const handleModalClose = () => {
    setCode("");
    setError("");
    setIsLoading(true);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <Modal title={t("twoFactor.modalTitle") || "Two-Factor Authentication (2FA)"} onClose={handleModalClose}>
      <div className="two-factor-modal-content">
        <div className="two-factor-steps">
          <div className="two-factor-step">
            <div className="step-badge">1</div>
            <div className="step-details">
              <h4 className="step-title">
                <QrCode size={18} className="inline mr-2" />
                <span>{t("twoFactor.scanQrTitle") || "Scan QR Code"}</span>
              </h4>
              <p className="step-description">
                {t("twoFactor.scanQrDesc") || "Scan with Google Authenticator, Microsoft Authenticator, Authy, or 1Password."}
              </p>

              <div className="qr-code-wrapper">
                {isLoading ? (
                  <div className="qr-loading">
                    <Loader2 size={32} className="verify-spinner-icon" />
                    <span>{t("twoFactor.loadingQr") || "Loading QR Code..."}</span>
                  </div>
                ) : (
                  <div className="qr-image-container">
                    <img
                      src={qrCodeUrl}
                      alt="2FA QR Code"
                      className="qr-image"
                      onLoad={() => setIsLoading(false)}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          {secret && (
            <div className="manual-entry-box">
              <span className="manual-entry-label">
                <Key size={13} className="inline mr-1" />
                {t("twoFactor.manualEntry") || "Or enter key manually:"}
              </span>
              <div className="secret-code-row">
                <code className="secret-code">{secret}</code>
                <button
                  type="button"
                  className="copy-secret-btn"
                  onClick={handleCopySecret}
                  aria-label={t("twoFactor.copySecretKey") || "Copy secret key"}
                >
                  {copied ? <Check size={14} className="text-emerald" /> : <Copy size={14} />}
                  <span>{copied ? t("common.copied") : t("common.copy")}</span>
                </button>
              </div>
            </div>
          )}

          <div className="two-factor-step">
            <div className="step-badge">2</div>
            <div className="step-details">
              <h4 className="step-title">
                <ShieldCheck size={18} className="inline mr-2" />
                <span>{t("twoFactor.enterCodeTitle") || "Enter 6-Digit Code"}</span>
              </h4>
              <p className="step-description">
                {t("twoFactor.enterCodeDesc") || "Type the 6-digit confirmation code from your phone to verify."}
              </p>

              <form onSubmit={handleVerify} className="verify-code-form">
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={6}
                  placeholder={t("twoFactor.codePlaceholder") || "000000"}
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value.replace(/\D/g, "").slice(0, 6));
                    if (error) setError("");
                  }}
                  className="totp-code-input"
                  autoFocus
                />

                {error && (
                  <div className="feedback-alert error">
                    <AlertCircle size={16} />
                    <span>{error}</span>
                  </div>
                )}

                <div className="modal-actions">
                  <Button type="button" variant="secondary" onClick={handleModalClose} disabled={isVerifying}>
                    {t("common.cancel") || "Cancel"}
                  </Button>
                  <Button type="submit" variant="primary" disabled={code.length !== 6 || isVerifying}>
                    {isVerifying
                      ? t("twoFactor.verifying") || "Verifying..."
                      : t("twoFactor.enableButton") || "Enable 2FA"}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}

export default TwoFactorModal;
