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
  const [resendError, setResendError] = useState("");

  const handleResend = async () => {
    if (!email.trim() || isResending) return;
    setIsResending(true);
    setResendSuccess(false);
    setResendError("");
    try {
      await resendVerification(email.trim());
      setResendSuccess(true);
    } catch (err: unknown) {
      const fallbackMsg =
        t("auth.resendVerificationFailed") ||
        "Failed to resend verification email. Please try again.";
      const errMsg =
        err instanceof Error && err.message && err.message !== "Request failed."
          ? err.message
          : fallbackMsg;
      setResendError(errMsg);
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
    <main className="min-h-screen flex items-center justify-center bg-bg p-4">
      <section className="w-full max-w-[420px] bg-surface border border-border rounded-lg shadow-md p-[clamp(1.5rem,4vw,2.5rem)] animate-[fadeIn_300ms_ease-out]" aria-labelledby="verify-card-title">
        <Link to="/login" className="block text-center text-xl font-bold tracking-[-0.02em] text-text mb-6 no-underline" aria-label={t("app.name")}>
          <span>{t("app.name")}</span>
        </Link>

        {verificationState === "ready" && (
          <div className="flex flex-col items-center">
            <div className="flex items-center justify-center w-16 h-16 rounded-full bg-bg border border-border text-text-muted mb-5">
              <MailCheck size={38} />
            </div>

            <header className="text-center mb-5">
              <h1 id="verify-card-title" className="m-0 text-[1.5rem] font-bold text-text">{t("auth.verifyEmailTitle")}</h1>
              <p className="mt-1.5 text-sm text-text-muted">{t("auth.confirmVerificationPrompt")}</p>
            </header>

            <div className="w-full flex flex-col items-center gap-3">
              <button
                type="button"
                className="w-full bg-button-bg text-button-text border border-button-bg rounded-sm py-2.5 px-4 text-sm font-semibold cursor-pointer transition-colors duration-150 hover:bg-button-hover hover:border-button-hover disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                onClick={handleVerifyEmail}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="animate-spin" size={18} />
                    <span>{t("auth.verifyingEmail")}</span>
                  </>
                ) : (
                  <span>{t("auth.verifyEmailButton")}</span>
                )}
              </button>

              <p className="text-center text-sm text-text-muted mt-3">
                <Link to="/login" className="text-text font-medium hover:underline no-underline">
                  ← {t("auth.backToLogin")}
                </Link>
              </p>
            </div>
          </div>
        )}

        {verificationState === "success" && (
          <div className="flex flex-col items-center" role="status">
            <div className="flex items-center justify-center w-16 h-16 rounded-full bg-[#f0fdf4] border border-[#bbf7d0] text-[#16a34a] mb-5">
              <CheckCircle2 size={40} />
            </div>

            <header className="text-center mb-5">
              <h1 id="verify-card-title" className="m-0 text-[1.5rem] font-bold text-text">{t("auth.emailVerifiedSuccess")}</h1>
              <p className="mt-1.5 text-sm text-text-muted">{t("auth.emailVerifiedMessage")}</p>
            </header>

            <p className="text-center text-sm text-text-muted">
              <Link to="/login" className="text-text font-medium hover:underline no-underline">
                ← {t("auth.backToLogin")}
              </Link>
            </p>
          </div>
        )}

        {verificationState === "error" && (
          <div className="flex flex-col items-center" role="alert">
            <div className="flex items-center justify-center w-16 h-16 rounded-full bg-[#fef2f2] border border-[#fecaca] text-danger mb-5">
              <AlertCircle size={40} />
            </div>

            <header className="text-center mb-5">
              <h1 id="verify-card-title" className="m-0 text-[1.5rem] font-bold text-text">{t("auth.verificationFailed")}</h1>
              <p className="mt-1.5 text-sm text-text-muted">{errorMessage || t("auth.invalidVerificationLink")}</p>
            </header>

            {email && (
              <div className="w-full flex flex-col items-center gap-3 mb-4">
                <button
                  type="button"
                  className="w-full bg-button-bg text-button-text border border-button-bg rounded-sm py-2.5 px-4 text-sm font-semibold cursor-pointer transition-colors duration-150 hover:bg-button-hover hover:border-button-hover disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  onClick={handleResend}
                  disabled={isResending}
                >
                  {isResending ? (
                    <>
                      <Loader2 className="animate-spin" size={18} />
                      <span>{t("auth.resendingVerification") || "Sending..."}</span>
                    </>
                  ) : (
                    <span>{t("auth.resendVerification") || "Resend verification email"}</span>
                  )}
                </button>
                {resendSuccess && (
                  <div className="flex items-center justify-center gap-2 text-[#16a34a] px-3 py-1 text-sm w-full animate-[fadeIn_200ms_ease-out]" role="status">
                    <CheckCircle2 size={18} className="shrink-0" />
                    <span>{t("auth.verificationEmailSent") || "If your account requires verification, a new verification email will be sent."}</span>
                  </div>
                )}
                {resendError && (
                  <div className="flex items-center justify-center gap-2 text-danger px-3 py-1 text-sm w-full animate-[fadeIn_200ms_ease-out]" role="alert">
                    <AlertCircle size={18} className="shrink-0" />
                    <span>{resendError}</span>
                  </div>
                )}
              </div>
            )}

            <p className="text-center text-sm text-text-muted">
              <Link to="/login" className="text-text font-medium hover:underline no-underline">
                ← {t("auth.backToLogin") || "Back to login"}
              </Link>
            </p>
          </div>
        )}

        {verificationState === "pending" && (
          <div className="flex flex-col items-center">
            <header className="text-center mb-5">
              <h1 id="verify-card-title" className="m-0 text-[1.5rem] font-bold text-text">{t("auth.checkYourEmail")}</h1>
              <p className="mt-1.5 text-sm text-text-muted">{t("auth.verificationSentDescription")}</p>
            </header>

            {email && (
              <div className="flex items-center justify-center mb-5">
                <span className="inline-block bg-bg border border-border rounded-full px-3 py-1 text-sm text-text-muted">{email}</span>
              </div>
            )}

            <div className="w-full bg-bg border border-border rounded-sm p-3 mb-4">
              <p className="m-0 text-sm text-text-muted text-center">{t("auth.verificationInstructions")}</p>
            </div>

            <p className="text-xs text-text-muted text-center mb-4">{t("auth.spamNotice")}</p>

            <div className="flex justify-center mb-4">
              <a
                href="https://mail.google.com"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-bg border border-border transition-colors duration-150 hover:bg-surface hover:border-text-muted"
                title={t("auth.openGmail")}
                aria-label={t("auth.openGmail")}
              >
                <GmailIcon size={34} />
              </a>
            </div>

            <p className="text-center text-sm text-text-muted">
              <Link to="/login" className="text-text font-medium hover:underline no-underline">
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
