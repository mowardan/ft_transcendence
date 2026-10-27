import { useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { CheckCircle2, AlertCircle, Loader2, MailCheck } from "lucide-react";
import { resendVerification } from "../services/authService";

function GmailIcon({ size = 40, className = "" }: { size?: number; className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      xmlSpace="preserve"
      viewBox="0 0 512 512"
      width={size}
      height={size}
      className={className}
      aria-hidden="true"
    >
      <path d="M34.9 448h81.5V250.2L0 163v250.2C0 432.5 15.7 448 34.9 448" fill="#4285f4" />
      <path d="M395.6 448h81.5c19.3 0 34.9-15.7 34.9-34.9V163l-116.4 87.3" fill="#34a853" />
      <path d="M395.6 99v151.3L512 163v-46.5c0-43.2-49.3-67.8-83.8-41.9" fill="#fbbc04" />
      <path d="M116.4 250.2V99L256 203.7 395.6 99v151.3L256 355" fill="#ea4335" />
      <path d="M0 116.4V163l116.4 87.3V99L83.8 74.5C49.2 48.6 0 73.2 0 116.4" fill="#c5221f" />
    </svg>
  );
}

type VerificationState = "pending" | "ready" | "success" | "error";

function VerifyEmail() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const location = useLocation();

  const token = searchParams.get("token");
  const userId = searchParams.get("id");
  const queryEmail = searchParams.get("email");
  const queryStatus = searchParams.get("status");

  const stateEmail = (location.state as { email?: string })?.email;
  const email = stateEmail || queryEmail || "";

  const [verificationState, setVerificationState] = useState<VerificationState>(() => {
    if (queryStatus === "success") return "success";
    if (queryStatus === "error" || queryStatus === "failed") return "error";
    if (token) return "ready";
    return "pending";
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isResending, setIsResending] = useState(false);
  const [resendSuccess, setResendSuccess] = useState(false);

  const handleResend = async () => {
    if (!email.trim() || isResending) return;
    setIsResending(true);
    try {
      await resendVerification(email.trim());
      setResendSuccess(true);
    } catch {
      // Allow retry
    } finally {
      setIsResending(false);
    }
  };

  const handleVerifyEmail = async () => {
    if (!token) return;

    setIsSubmitting(true);
    setErrorMessage("");

    try {
      let res = await fetch("/api/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
        }),
      });

      if (res.status === 404 || res.status === 405) {
        res = await fetch("/api/auth/verify-email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            token,
            id: userId,
            email: queryEmail,
          }),
        });
      }

      if (res.ok) {
        setVerificationState("success");
        return;
      }

      const data = await res.json().catch(() => null);
      const message =
        data?.message || data?.msg || data?.error || t("auth.invalidVerificationLink");
      setErrorMessage(message);
      setVerificationState("error");
    } catch {
      setErrorMessage(t("auth.invalidVerificationLink"));
      setVerificationState("error");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="login-page">
      <section className="login-card verify-card" aria-labelledby="verify-card-title">
        <Link to="/login" className="login-brand" aria-label={t("app.name")}>
          <span>{t("app.name")}</span>
        </Link>

        {verificationState === "ready" && (
          <div className="verify-content">
            <div className="verify-icon-wrapper verify-icon-pending">
              <MailCheck size={38} />
            </div>

            <header className="login-heading">
              <h1 id="verify-card-title">{t("auth.verifyEmailTitle")}</h1>
              <p>{t("auth.confirmVerificationPrompt")}</p>
            </header>

            <div className="verify-actions">
              <button
                type="button"
                className="login-submit verify-submit-btn"
                onClick={handleVerifyEmail}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="verify-spinner-icon" size={18} />
                    <span>{t("auth.verifyingEmail")}</span>
                  </>
                ) : (
                  <span>{t("auth.verifyEmailButton")}</span>
                )}
              </button>

              <p className="login-signup">
                <Link to="/login" className="login-text-link">
                  ← {t("auth.backToLogin")}
                </Link>
              </p>
            </div>
          </div>
        )}

        {verificationState === "success" && (
          <div className="verify-content" role="status">
            <div className="verify-icon-wrapper verify-icon-success">
              <CheckCircle2 size={40} />
            </div>

            <header className="login-heading">
              <h1 id="verify-card-title">{t("auth.emailVerifiedSuccess")}</h1>
              <p>{t("auth.emailVerifiedMessage")}</p>
            </header>

            <p className="login-signup">
              <Link to="/login" className="login-text-link">
                ← {t("auth.backToLogin")}
              </Link>
            </p>
          </div>
        )}

        {verificationState === "error" && (
          <div className="verify-content" role="alert">
            <div className="verify-icon-wrapper verify-icon-error">
              <AlertCircle size={40} />
            </div>

            <header className="login-heading">
              <h1 id="verify-card-title">{t("auth.verificationFailed")}</h1>
              <p>{errorMessage || t("auth.invalidVerificationLink")}</p>
            </header>

            {email && (
              <div className="verify-actions" style={{ marginBottom: "1rem" }}>
                <button
                  type="button"
                  className="login-submit verify-submit-btn"
                  onClick={handleResend}
                  disabled={isResending}
                >
                  {isResending ? (
                    <>
                      <Loader2 className="verify-spinner-icon" size={18} />
                      <span>{t("auth.resendingVerification") || "Sending..."}</span>
                    </>
                  ) : (
                    <span>{t("auth.resendVerification") || "Resend verification email"}</span>
                  )}
                </button>
                {resendSuccess && (
                  <p className="login-success" style={{ marginTop: "1rem" }} role="status">
                    {t("auth.verificationEmailSent") || "If your account requires verification, a new verification email will be sent."}
                  </p>
                )}
              </div>
            )}

            <p className="login-signup">
              <Link to="/login" className="login-text-link">
                ← {t("auth.backToLogin") || "Back to login"}
              </Link>
            </p>
          </div>
        )}

        {verificationState === "pending" && (
          <div className="verify-content">
            <header className="login-heading">
              <h1 id="verify-card-title">{t("auth.checkYourEmail")}</h1>
              <p>{t("auth.verificationSentDescription")}</p>
            </header>

            {email && (
              <div className="verify-email-badge">
                <span>{email}</span>
              </div>
            )}

            <div className="verify-instruction-box">
              <p>{t("auth.verificationInstructions")}</p>
            </div>

            <p className="verify-spam-note">{t("auth.spamNotice")}</p>

            <div className="verify-actions" style={{ display: "flex", justifyContent: "center" }}>
              <a
                href="https://mail.google.com"
                target="_blank"
                rel="noopener noreferrer"
                className="verify-gmail-btn"
                title="Open Gmail"
                aria-label="Open Gmail"
              >
                <GmailIcon size={34} />
              </a>
            </div>

            <p className="login-signup">
              <Link to="/login" className="login-text-link">
                ← {t("auth.backToLogin")}
              </Link>
            </p>
          </div>
        )}
      </section>
    </main>
  );
}

export default VerifyEmail;
