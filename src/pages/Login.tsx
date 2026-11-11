import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Loader2 } from "lucide-react";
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
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (res.status === 200) {
        // Success
        if (data.user.token) {
          localStorage.setItem("auth_token", data.user.token);
        }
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
        // Validation error from backend
        const firstError = data.errors?.[0]?.msg ?? data.msg ?? t("auth.fillAllFields");
        setError(firstError);
        return;
      }
      if (res.status === 401) {
        // Wrong email or password
        setError(t("auth.invalidCredentials") ?? "Invalid email or password.");
        return;
      }
      if (res.status === 403) {
        if (data.code === "TOTP_ENABLED" && data.challenge) {
          navigate("/2fa-verify", {
            state: {
              challenge: data.challenge,
              email: email.trim(),
            },
          });
          return;
        }

        // Unverified email check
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

        setError(data.msg ?? "Access forbidden.");
        return;
      }
      if (res.status === 500) {
        // Server-side error
        setError(t("auth.serverError") ?? "Server error. Please try again later.");
        return;
      }
      // Unexpected status
      setError(data.msg ?? t("auth.loginNotConnected"));
    } catch {
      // Network failure / backend unreachable
      setError(t("auth.serverError") ?? "Unable to reach the server. Check your connection.");
    } finally {
      setIsLoading(false);
    }
  }

  function handleGoogleLogin() {
    window.location.href =
      "http://localhost:5400/api/auth/google"
    // Connect this button to the agreed Google OAuth flow.
    // Do not claim authentication succeeded before OAuth completes.
  }

  return (
    <main className="login-page">
      <div className="login-language-picker">
        <LanguageSwitcher compact />
      </div>
      <section className="login-card" aria-labelledby="login-title">
        <Link
          to="/login"
          className="login-brand"
          aria-label={t("app.name")}
        >
          <span>{t("app.name")}</span>
        </Link>


        <header className="login-heading">
          <h1 id="login-title">{t("auth.welcomeBack")}</h1>
          <p>{t("auth.loginDescription")}</p>
        </header>

        <form onSubmit={handleSubmit} noValidate>
          <div className="login-field">
            <label htmlFor="login-email">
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

          <div className="login-field">
            <div className="login-password-heading">
              <label htmlFor="login-password">
                {t("auth.password")}
              </label>
              <Link to="/forgot-password" className="login-text-link">
                {t("auth.forgotPassword")}
              </Link>
            </div>

            <div className="login-password-input">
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
                className="login-show-password"
                onClick={() => setShowPassword((current) => !current)}
                aria-label={
                  showPassword
                    ? t("auth.hidePassword")
                    : t("auth.showPassword")
                }
              >
                {showPassword
                  ? t("auth.hidePassword")
                  : t("auth.showPassword")}
              </button>
            </div>
          </div>

          {error && (
            <div className="login-error" role="alert">
              <div>{error}</div>
              {isUnverified && (
                <div className="login-resend-wrapper">
                  <button
                    type="button"
                    className="login-resend-btn"
                    onClick={handleResendVerification}
                    disabled={isResending}
                  >
                    {isResending ? (
                      <>
                        <Loader2 className="verify-spinner-icon" size={14} />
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
            <div className="login-error" role="alert">
              <div>{resendError}</div>
            </div>
          )}

          <button
            type="submit"
            className="login-submit"
            disabled={isLoading}
          >
            {isLoading ? t("auth.signingIn") : t("auth.signIn")}
          </button>
        </form>

        <div className="login-divider" aria-hidden="true">
          <span />
          <span>{t("auth.or")}</span>
          <span />
        </div>

        <button
          type="button"
          className="login-google"
          onClick={handleGoogleLogin}
        >
          <svg
            className="login-google-icon"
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

        <p className="login-signup">
          {t("auth.noAccount")}{" "}
          <Link to="/register" className="login-text-link">
            {t("auth.signUp")}
          </Link>
        </p>

        <footer className="login-legal-links">
          <Link to="/terms" target="_blank" rel="noopener noreferrer">
            {t("auth.termsOfService")}
          </Link>
          <span aria-hidden="true">•</span>
          <Link to="/privacy" target="_blank" rel="noopener noreferrer">
            {t("auth.privacyPolicy")}
          </Link>
        </footer>
      </section>
    </main>
  );
}

export default Login;