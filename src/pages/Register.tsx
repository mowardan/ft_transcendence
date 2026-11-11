import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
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
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!fullName.trim() || !email.trim() || !password || !confirmPassword) {
      setError(t("auth.requiredFields"));
      return;
    }

    if (password.length < 8) {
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

    try {
      const response = await fetch("/api/auth/register", {
        method: 'POST',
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

      if (response.status == 201) {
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
    }

    // Connect to the agreed authentication service here.
    // Do not simulate a successful registration.
    // setError(t("auth.registerNotConnected"));
  }

  function handleGoogleRegister() {
    // Connect to the agreed Google OAuth flow when available.
    window.location.href =
      "http://localhost:5400/api/auth/google";
    // setError(t("auth.googleNotConnected"));
  }

  return (
    <main className="login-page">
      <div className="login-language-picker">
        <LanguageSwitcher compact />
      </div>
      <section className="login-card" aria-labelledby="register-title">
        <Link to="/login" className="login-brand" aria-label={t("app.name")}>
          <span>{t("app.name")}</span>
        </Link>

        <header className="login-heading">
          <h1 id="register-title">{t("auth.createAccount")}</h1>
          <p>{t("auth.registerDescription")}</p>
        </header>

        <form onSubmit={handleSubmit} noValidate>
          <div className="login-field">
            <label htmlFor="register-name">{t("auth.fullName")}</label>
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

          <div className="login-field">
            <label htmlFor="register-email">{t("auth.email")}</label>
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

          <div className="login-field">
            <label htmlFor="register-password">{t("auth.password")}</label>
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
            <p id="register-password-help" className="register-help">
              {t("auth.passwordHint")}
            </p>
          </div>

          <div className="login-field">
            <label htmlFor="register-confirm-password">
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
              className="login-show-password"
              onClick={() => setShowPassword((current) => !current)}
            >
              {showPassword ? t("auth.hidePassword") : t("auth.showPassword")}
            </button>
          </div>

          <div className="login-checkbox-field">
            <input
              id="register-terms"
              name="terms"
              type="checkbox"
              checked={agreeTerms}
              onChange={(event) => setAgreeTerms(event.target.checked)}
              required
            />
            <label htmlFor="register-terms">
              <span>{t("auth.agreeTermsPrefix")}</span>{" "}
              <Link
                to="/terms"
                target="_blank"
                rel="noopener noreferrer"
                className="login-text-link"
              >
                {t("auth.termsOfService")}
              </Link>{" "}
              <span>{t("auth.agreeTermsAnd")}</span>{" "}
              <Link
                to="/privacy"
                target="_blank"
                rel="noopener noreferrer"
                className="login-text-link"
              >
                {t("auth.privacyPolicy")}
              </Link>
            </label>
          </div>

          {error && (
            <p className="login-error" role="alert">
              {error}
            </p>
          )}

          <button type="submit" className="login-submit">
            {t("auth.createAccount")}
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
          onClick={handleGoogleRegister}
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
          <span>{t("auth.registerWithGoogle")}</span>
        </button>

        <p className="login-signup">
          {t("auth.haveAccount")}{" "}
          <Link to="/login" className="login-text-link">
            {t("auth.signIn")}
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

export default Register;
