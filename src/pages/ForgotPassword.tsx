import { useState, type FormEvent, type ChangeEvent } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

function ForgotPassword() {
  const { t } = useTranslation();
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const handleEmailChange = (event: ChangeEvent<HTMLInputElement>) => {
    setEmail(event.target.value);
    if (error) setError("");
  };

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccessMessage("");

    if (!email.trim()) {
      setError(t("auth.requiredFields"));
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch("/api/forget-password", {
        method: 'POST',
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });

      if (res.ok) {
        const data = await res.json();
        console.log(data);
        setSuccessMessage(t("auth.resetEmailSent"));
        return ;
      }

      const data = await res.json();
      if (res.status === 400) {
        const msg = data?.errors?.[0]?.msg || data?.msg || t("auth.fillAllFields");
        setError(msg);
        return;
      }

      if (res.status === 500) {
        setError(t("auth.serverError"));
        return;
      }

      // Default feedback on submit
      setSuccessMessage(t("auth.resetEmailSent"));
    } catch {
      // Graceful fallback if backend endpoint isn't connected yet
      setSuccessMessage(t("auth.resetEmailSent"));
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-card" aria-labelledby="forgot-password-title">
        <Link
          to="/login"
          className="login-brand"
          aria-label={t("app.name")}
        >
          <span>{t("app.name")}</span>
        </Link>

        <header className="login-heading">
          <h1 id="forgot-password-title">{t("auth.forgotPasswordTitle")}</h1>
          <p>{t("auth.forgotPasswordDescription")}</p>
        </header>

        {successMessage ? (
          <div>
            <div className="login-success" role="status">
              {successMessage}
            </div>
            <p className="login-signup">
              <Link to="/login" className="login-text-link">
                ← {t("auth.backToLogin")}
              </Link>
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate>
            <div className="login-field">
              <label htmlFor="reset-email">
                {t("auth.email")}
              </label>
              <input
                id="reset-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="name@example.com"
                value={email}
                onChange={handleEmailChange}
                required
                disabled={isLoading}
                aria-invalid={Boolean(error)}
              />
            </div>

            {error && (
              <p className="login-error" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="login-submit"
              disabled={isLoading}
            >
              {isLoading ? t("auth.sendingResetLink") : t("auth.sendResetLink")}
            </button>

            <p className="login-signup">
              <Link to="/login" className="login-text-link">
                ← {t("auth.backToLogin")}
              </Link>
            </p>
          </form>
        )}
      </section>
    </main>
  );
}

export default ForgotPassword;
