import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {Eye, EyeClosed, Loader2, AlertCircle } from "lucide-react";
import { resendVerification } from "../services/authService";
import LanguageSwitcher from "../components/LanguageSwitcher";

function Login() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [isUnverified, setIsUnverified] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [resendError, setResendError] = useState("");

  async function handleResendVerification() {
    if (!email.trim() || isResending) return;
    setIsResending(true);
    setResendError("");
    try {
      await resendVerification(email.trim());
      navigate("/verify-email", { state: { email: email.trim() } });
    } catch (err: unknown) {
      const fallbackMsg =
        t("auth.resendVerificationFailed") ||
        "Failed to resend verification email. Please try again.";
      const errMsg =
        err instanceof Error && err.message && err.message !== "Request failed."
          ? err.message
          : fallbackMsg;
      setResendError(errMsg);
      setIsResending(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setResendError("");
    setIsUnverified(false);
    if (!email.trim() || !password) {
      setError(t("auth.requiredFields"));
      return;
    }
    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 200) {
        localStorage.setItem("is_authenticated", "true");
        localStorage.setItem("settings_2fa", "false");
        const name =
          (typeof data.user === "string" ? data.user : null) ||
          data.user?.user ||
          data.user?.username ||
          data.user?.name ||
          data.username ||
          email;
        if (name) {
          localStorage.setItem("user_name", name);
        }
        const userEmail =
          (typeof data.email === "string" ? data.email : null) ||
          data.user?.email ||
          email;
        if (userEmail) {
          localStorage.setItem("user_email", userEmail);
        }
        const userId = data.id || data.user?.id;
        if (userId) {
          localStorage.setItem("user_id", String(userId));
        }
        navigate("/dashboard");
        return;
      }
      if (res.status === 400) {
        const firstError = data.errors?.[0]?.msg ?? data.msg ?? t("auth.fillAllFields");
        setError(firstError);
        return;
      }
      if (res.status === 401) {
        setError(t("auth.invalidCredentials") ?? "Invalid email or password.");
        return;
      }
      if (res.status === 403) {
        if (data.code === "TOTP_ENABLED" && typeof data.challenge === 'string' && data.challenge) {
          navigate("/2fa-verify", {
            state: {
              challenge: data.challenge,
              email: email.trim(),
            },
          });
          return;
        }

        const isEmailNotVerified =
          data.code === "EMAIL_NOT_VERIFIED" ||
          (typeof data.msg === "string" && data.msg.toLowerCase().includes("verify"));

        if (isEmailNotVerified === true) {
          setIsUnverified(true);
          setError(
            data.msg ??
              t("auth.emailNotVerified") ??
              "Please verify your email address before signing in."
          );
          return;
        }

        setError(data.msg ?? t("auth.accessForbidden", "Access forbidden."));
        return;
      }
      if (res.status === 500) {
        setError(t("auth.serverError") ?? "Server error. Please try again later.");
        return;
      }
      setError(data.msg ?? t("auth.loginNotConnected"));
    } catch {
      setError(t("auth.serverError") ?? "Unable to reach the server. Check your connection.");
    } finally {
      setIsLoading(false);
    }
  }

  function handleGoogleLogin() {
    window.location.href = "/api/auth/google";
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-bg p-4 relative">
      <div className="absolute top-4 right-4 rtl:right-auto rtl:left-4 z-10">
        <LanguageSwitcher compact />
      </div>
      <section className="w-full max-w-[420px] bg-surface border border-border rounded-lg shadow-md p-[clamp(1.5rem,4vw,2.5rem)] animate-[fadeIn_300ms_ease-out]" aria-labelledby="login-title">
        <Link
          to="/login"
          className="block text-center text-xl font-bold tracking-[-0.02em] text-text mb-6 no-underline"
          aria-label={t("app.name")}
        >
          <span>{t("app.name")}</span>
        </Link>


        <header className="text-center mb-6">
          <h1 id="login-title" className="m-0 text-[1.5rem] font-bold text-text">{t("auth.welcomeBack")}</h1>
          <p className="mt-1.5 text-sm text-text-muted">{t("auth.loginDescription")}</p>
        </header>

        <form onSubmit={handleSubmit} noValidate>
          <div className="mb-4">
            <label htmlFor="login-email" className="block text-sm font-medium text-text mb-1.5">
              {t("auth.email")}
            </label>
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              aria-invalid={Boolean(error)}
            />
          </div>

          <div className="mb-4">
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="login-password" className="text-sm font-medium text-text">
                {t("auth.password")}
              </label>
              <Link to="/forgot-password" className="text-xs text-text-muted hover:text-text transition-colors duration-150 no-underline">
                {t("auth.forgotPassword")}
              </Link>
            </div>

            <div className="relative">
              <input
                id="login-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                aria-invalid={Boolean(error)}
              />
              <button
                type="button"
                className="absolute right-2 rtl:right-auto rtl:left-2 top-1/2 -translate-y-1/2 bg-transparent border-none text-xs text-text-muted cursor-pointer hover:text-text transition-colors duration-150 py-1 px-1.5 inline-flex items-center justify-center"
                onClick={() => setShowPassword((current) => !current)}
                aria-label={
                  showPassword
                    ? t("auth.hidePassword")
                    : t("auth.showPassword")
                }
              >
                {showPassword ? <EyeClosed size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {error && (
            <div className="text-danger px-3 py-1 text-sm mb-4 animate-[fadeIn_200ms_ease-out]" role="alert">
              <div className="flex items-center gap-2">
                <AlertCircle size={18} className="shrink-0" />
                <span>{error}</span>
              </div>
              {isUnverified && (
                <div className="mt-2">
                  <button
                    type="button"
                    className="inline-flex items-center gap-1.5 bg-transparent border-none text-danger underline text-sm cursor-pointer p-0 hover:text-danger-hover"
                    onClick={handleResendVerification}
                    disabled={isResending}
                  >
                    {isResending ? (
                      <>
                        <Loader2 className="animate-spin" size={14} />
                        <span>{t("auth.resendingVerification") || "Sending..."}</span>
                      </>
                    ) : (
                      <span>{t("auth.resendVerification") || "Resend verification email"}</span>
                    )}
                  </button>
                </div>
              )}
            </div>
          )}

          {resendError && (
            <div className="flex items-center gap-2 text-danger px-3 py-1 text-sm mb-4 animate-[fadeIn_200ms_ease-out]" role="alert">
              <AlertCircle size={18} className="shrink-0" />
              <span>{resendError}</span>
            </div>
          )}

          <button
            type="submit"
            className="w-full bg-button-bg text-button-text border border-button-bg rounded-sm py-2.5 px-4 text-sm font-semibold cursor-pointer transition-colors duration-150 hover:bg-button-hover hover:border-button-hover disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            disabled={isLoading}
          >
            {isLoading ? t("auth.signingIn") : t("auth.signIn")}
          </button>
        </form>

        <div className="flex items-center gap-3 my-5" aria-hidden="true">
          <span className="flex-1 h-px bg-border" />
          <span className="text-xs text-text-muted uppercase tracking-wider">{t("auth.or")}</span>
          <span className="flex-1 h-px bg-border" />
        </div>

        <button
          type="button"
          className="w-full flex items-center justify-center gap-2.5 bg-surface border border-border rounded-sm py-2.5 px-4 text-sm font-medium text-text cursor-pointer transition-colors duration-150 hover:bg-bg hover:border-text-muted"
          onClick={handleGoogleLogin}
        >
          <svg
            className="w-[18px] h-[18px] shrink-0"
            viewBox="0 0 48 48"
            aria-hidden="true"
          >
            <path
              fill="#EA4335"
              d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"
            />
            <path
              fill="#4285F4"
              d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.73 7.18l7.62 5.91c4.45-4.11 7.15-10.16 7.15-17.56Z"
            />
            <path
              fill="#FBBC05"
              d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.52 2.56 10.78l7.97-6.19Z"
            />
            <path
              fill="#34A853"
              d="M24 48c6.48 0 11.93-2.13 15.9-5.89l-7.62-5.91c-2.12 1.42-4.83 2.26-8.28 2.26-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"
            />
          </svg>
          <span>{t("auth.continueWithGoogle")}</span>
        </button>

        <p className="text-center text-sm text-text-muted mt-5">
          {t("auth.noAccount")}{" "}
          <Link to="/register" className="text-text font-medium hover:underline no-underline">
            {t("auth.signUp")}
          </Link>
        </p>

        <footer className="flex items-center justify-center gap-2 text-xs text-text-muted mt-4 pt-4 border-t border-border">
          <Link to="/terms" target="_blank" rel="noopener noreferrer" className="hover:text-text transition-colors duration-150 no-underline">
            {t("auth.termsOfService")}
          </Link>
          <span aria-hidden="true">•</span>
          <Link to="/privacy" target="_blank" rel="noopener noreferrer" className="hover:text-text transition-colors duration-150 no-underline">
            {t("auth.privacyPolicy")}
          </Link>
        </footer>
      </section>
    </main>
  );
}

export default Login;
