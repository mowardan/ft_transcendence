import { useState, type FormEvent, type ChangeEvent } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { CheckCircle2, AlertCircle } from "lucide-react";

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
        setSuccessMessage(t("auth.resetEmailSent"));
        return ;
      }

      const data = await res.json().catch(() => ({}));
      if (res.status === 400) {
        const msg = data?.errors?.[0]?.msg || data?.msg || t("auth.fillAllFields");
        setError(msg);
        return;
      }

      if (res.status === 500) {
        setError(t("auth.serverError"));
        return;
      }

      setSuccessMessage(t("auth.resetEmailSent"));
    } catch {
      setError(t("auth.serverError"));
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-bg p-4">
      <section className="w-full max-w-[420px] bg-surface border border-border rounded-lg shadow-md p-[clamp(1.5rem,4vw,2.5rem)] animate-[fadeIn_300ms_ease-out]" aria-labelledby="forgot-password-title">
        <Link
          to="/login"
          className="block text-center text-xl font-bold tracking-[-0.02em] text-text mb-6 no-underline"
          aria-label={t("app.name")}
        >
          <span>{t("app.name")}</span>
        </Link>

        <header className="text-center mb-6">
          <h1 id="forgot-password-title" className="m-0 text-[1.5rem] font-bold text-text">{t("auth.forgotPasswordTitle")}</h1>
          <p className="mt-1.5 text-sm text-text-muted">{t("auth.forgotPasswordDescription")}</p>
        </header>

        {successMessage ? (
          <div>
            <div className="flex items-center gap-2 text-[#16a34a] px-3 py-1 text-sm mb-4 animate-[fadeIn_200ms_ease-out]" role="status">
              <CheckCircle2 size={18} className="shrink-0" />
              <span>{successMessage}</span>
            </div>
            <p className="text-center text-sm text-text-muted mt-5">
              <Link to="/login" className="text-text font-medium hover:underline no-underline">
                ← {t("auth.backToLogin")}
              </Link>
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate>
            <div className="mb-4">
              <label htmlFor="reset-email" className="block text-sm font-medium text-text mb-1.5">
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
              <div className="flex items-center gap-2 text-danger px-3 py-1 text-sm mb-4 animate-[fadeIn_200ms_ease-out]" role="alert">
                <AlertCircle size={18} className="shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full bg-button-bg text-button-text border border-button-bg rounded-sm py-2.5 px-4 text-sm font-semibold cursor-pointer transition-colors duration-150 hover:bg-button-hover hover:border-button-hover disabled:opacity-60 disabled:cursor-not-allowed"
              disabled={isLoading}
            >
              {isLoading ? t("auth.sendingResetLink") : t("auth.sendResetLink")}
            </button>

            <p className="text-center text-sm text-text-muted mt-5">
              <Link to="/login" className="text-text font-medium hover:underline no-underline">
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
