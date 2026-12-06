import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {Eye, EyeClosed, AlertCircle } from "lucide-react";
import LanguageSwitcher from "../components/LanguageSwitcher";

function Register() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!fullName.trim() || !email.trim() || !password || !confirmPassword) {
      setError(t("auth.requiredFields"));
      return;
    }

    if (password.length < 8 || password.length > 32) {
      setError(t("auth.passwordTooShort"));
      return;
    }

    if (password !== confirmPassword) {
      setError(t("auth.passwordMismatch"));
      return;
    }

    if (!agreeTerms) {
      setError(t("auth.termsRequired"));
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch("/api/auth/register", {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          fullName,
          email,
          password
        })
      });

      const data = await response.json().catch(() => null);

      if (response.status === 201) {
        localStorage.setItem("settings_2fa", "false");
        navigate("/verify-email", { state: { email: email.trim(), fromRegister: true } });
        return;
      }

      if (response.status === 400) {
        const firstError = data?.errors?.[0]?.msg ?? data?.msg ?? t("auth.fillAllFields");
        setError(firstError);
        return;
      }

      if (response.status === 409) {
        setError(t("auth.userAlreadyExists"));
        return;
      }

      if (response.status === 500) {
        setError(t("auth.serverError"));
        return;
      }

      setError(data?.msg ?? t("auth.serverError"));
    } catch {
      setError(t("auth.serverError"));
    } finally {
      setIsLoading(false);
    }
  }

  function handleGoogleRegister() {
    window.location.href = "/api/auth/google";
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-bg p-4 relative">
      <div className="absolute top-4 right-4 rtl:right-auto rtl:left-4 z-10">
        <LanguageSwitcher compact />
      </div>
      <section className="w-full max-w-[420px] bg-surface border border-border rounded-lg shadow-md p-[clamp(1.5rem,4vw,2.5rem)] animate-[fadeIn_300ms_ease-out]" aria-labelledby="register-title">
        <Link to="/login" className="block text-center text-xl font-bold tracking-[-0.02em] text-text mb-6 no-underline" aria-label={t("app.name")}>
          <span>{t("app.name")}</span>
        </Link>

        <header className="text-center mb-6">
          <h1 id="register-title" className="m-0 text-[1.5rem] font-bold text-text">{t("auth.createAccount")}</h1>
          <p className="mt-1.5 text-sm text-text-muted">{t("auth.registerDescription")}</p>
        </header>

        <form onSubmit={handleSubmit} noValidate>
          <div className="mb-4">
            <label htmlFor="register-name" className="block text-sm font-medium text-text mb-1.5">{t("auth.fullName")}</label>
            <input
              id="register-name"
              name="name"
              type="text"
              autoComplete="name"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              required
            />
          </div>

          <div className="mb-4">
            <label htmlFor="register-email" className="block text-sm font-medium text-text mb-1.5">{t("auth.email")}</label>
            <input
              id="register-email"
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>

          <div className="mb-4">
            <label htmlFor="register-password" className="block text-sm font-medium text-text mb-1.5">{t("auth.password")}</label>
            <input
              id="register-password"
              name="new-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              aria-describedby="register-password-help"
              required
            />
            <p id="register-password-help" className="mt-1 text-xs text-text-muted">
              {t("auth.passwordHint")}
            </p>
          </div>

          <div className="mb-4">
            <label htmlFor="register-confirm-password" className="block text-sm font-medium text-text mb-1.5">
              {t("auth.confirmPassword")}
            </label>
            <input
              id="register-confirm-password"
              name="confirm-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              required
            />
           <button
              type="button"
              className="mt-1 bg-transparent border-none text-xs text-text-muted cursor-pointer hover:text-text transition-colors duration-150 p-0 inline-flex items-center gap-1"
              onClick={() => setShowPassword((current) => !current)}
            >
              {showPassword ? (
                <>
                  <EyeClosed size={18} />
                  {t("auth.hidePassword")}
                </>
              ) : (
                <>
                  <Eye size={18} />
                  {t("auth.showPassword")}
                </>
              )}
          </button>
          </div>

          <div className="flex items-start gap-2 mb-4">
            <input
              id="register-terms"
              name="terms"
              type="checkbox"
              checked={agreeTerms}
              onChange={(event) => setAgreeTerms(event.target.checked)}
              required
              className="mt-0.5 w-4 h-4 shrink-0"
            />
            <label htmlFor="register-terms" className="text-sm text-text-muted leading-snug">
              <span>{t("auth.agreeTermsPrefix")}</span>{" "}
              <Link
                to="/terms"
                target="_blank"
                rel="noopener noreferrer"
                className="text-text font-medium hover:underline no-underline"
              >
                {t("auth.termsOfService")}
              </Link>{" "}
              <span>{t("auth.agreeTermsAnd")}</span>{" "}
              <Link
                to="/privacy"
                target="_blank"
                rel="noopener noreferrer"
                className="text-text font-medium hover:underline no-underline"
              >
                {t("auth.privacyPolicy")}
              </Link>
            </label>
          </div>

          {error && (
            <div className="flex items-center gap-2 text-danger px-3 py-1 text-sm mb-4 animate-[fadeIn_200ms_ease-out]" role="alert">
              <AlertCircle size={18} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-button-bg text-button-text border border-button-bg rounded-sm py-2.5 px-4 text-sm font-semibold cursor-pointer transition-colors duration-150 hover:bg-button-hover hover:border-button-hover disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isLoading ? t("common.loading") : t("auth.createAccount")}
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
          onClick={handleGoogleRegister}
        >
          <svg
            className="w-[18px] h-[18px] shrink-0"
            viewBox="0 0 48 48"
            aria-hidden="true"
          >
            <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z" />
            <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.73 7.18l7.62 5.91c4.45-4.11 7.15-10.16 7.15-17.56Z" />
            <path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.52 2.56 10.78l7.97-6.19Z" />
            <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.89l-7.62-5.91c-2.12 1.42-4.83 2.26-8.28 2.26-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z" />
          </svg>
          <span>{t("auth.registerWithGoogle")}</span>
        </button>

        <p className="text-center text-sm text-text-muted mt-5">
          {t("auth.haveAccount")}{" "}
          <Link to="/login" className="text-text font-medium hover:underline no-underline">
            {t("auth.signIn")}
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

export default Register;
