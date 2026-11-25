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
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-5">
          <div className="flex gap-3 items-start">
            <div className="flex items-center justify-center w-7 h-7 rounded-full bg-button-bg text-button-text text-sm font-bold shrink-0">1</div>
            <div className="flex flex-col gap-2 flex-1">
              <h4 className="m-0 text-sm font-semibold text-text flex items-center gap-2">
                <QrCode size={18} className="inline" />
                <span>{t("twoFactor.scanQrTitle") || "Scan QR Code"}</span>
              </h4>
              <p className="m-0 text-xs text-text-muted">
                {t("twoFactor.scanQrDesc") || "Scan with Google Authenticator, Microsoft Authenticator, Authy, or 1Password."}
              </p>

              <div className="flex items-center justify-center py-3">
                {isLoading ? (
                  <div className="flex flex-col items-center gap-2 py-4 text-text-muted">
                    <Loader2 size={32} className="animate-spin" />
                    <span className="text-xs">{t("twoFactor.loadingQr") || "Loading QR Code..."}</span>
                  </div>
                ) : (
                  <div className="p-2 bg-white rounded-lg border border-border">
                    <img
                      src={qrCodeUrl}
                      alt="2FA QR Code"
                      className="w-[180px] h-[180px] block"
                      onLoad={() => setIsLoading(false)}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          {secret && (
            <div className="bg-bg rounded-sm border border-border p-3">
              <span className="flex items-center gap-1 text-xs text-text-muted font-medium mb-2">
                <Key size={13} className="inline" />
                {t("twoFactor.manualEntry") || "Or enter key manually:"}
              </span>
              <div className="flex items-center gap-2 flex-wrap">
                <code className="px-2 py-1 bg-surface rounded text-sm font-mono tracking-wider text-text break-all select-all">{secret}</code>
                <button
                  type="button"
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-sm bg-transparent border border-border text-xs text-text-muted cursor-pointer transition-colors duration-150 hover:bg-surface hover:text-text"
                  onClick={handleCopySecret}
                  aria-label={t("twoFactor.copySecretKey") || "Copy secret key"}
                >
                  {copied ? <Check size={14} className="text-[#10b981]" /> : <Copy size={14} />}
                  <span>{copied ? t("common.copied") : t("common.copy")}</span>
                </button>
              </div>
            </div>
          )}

          <div className="flex gap-3 items-start">
            <div className="flex items-center justify-center w-7 h-7 rounded-full bg-button-bg text-button-text text-sm font-bold shrink-0">2</div>
            <div className="flex flex-col gap-2 flex-1">
              <h4 className="m-0 text-sm font-semibold text-text flex items-center gap-2">
                <ShieldCheck size={18} className="inline" />
                <span>{t("twoFactor.enterCodeTitle") || "Enter 6-Digit Code"}</span>
              </h4>
              <p className="m-0 text-xs text-text-muted">
                {t("twoFactor.enterCodeDesc") || "Type the 6-digit confirmation code from your phone to verify."}
              </p>

              <form onSubmit={handleVerify} className="flex flex-col gap-3 mt-1">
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
                  className="w-full text-center text-2xl font-bold font-mono tracking-[0.35em] py-2.5 px-3 bg-surface border border-border rounded-sm"
                  autoFocus
                />

                {error && (
                  <div className="flex items-center gap-2 px-3 py-2 rounded-sm bg-[#fef2f2] text-danger text-sm border border-[#fecaca]">
                    <AlertCircle size={16} />
                    <span>{error}</span>
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-2">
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
