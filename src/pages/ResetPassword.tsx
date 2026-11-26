import { useState, useEffect, type FormEvent, type ChangeEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { CheckCircle2, AlertCircle } from "lucide-react";

function ResetPassword() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();

  const token = searchParams.get("token");
  const userId = searchParams.get("id");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isVerifying, setIsVerifying] = useState(() => Boolean(token && userId));
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const isLinkInvalid = !token || !userId;
  useEffect(() => {
    if (!token || !userId) {
      return;
    }
    const checkToken = async () => {
      try {
        const res = await fetch(
          `/api/reset-password?token=${encodeURIComponent(token)}&id=${encodeURIComponent(userId)}`,
          { method: "GET" }
        );

        if (res.status === 400 || res.status === 401) {
          window.location.href = "/api/reset-password/failed";
          return;
        }
      } catch (err) {
        console.error("Token verification error:", err);
      } finally {
        setIsVerifying(false);
      }
    };
    checkToken();
  }, [token, userId]);

  const handlePasswordChange = (e: ChangeEvent<HTMLInputElement>) => {
    setPassword(e.target.value);
    if (error) setError("");
  };

  const handleConfirmPasswordChange = (e: ChangeEvent<HTMLInputElement>) => {
    setConfirmPassword(e.target.value);
    if (error) setError("");
  };

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccessMessage("");

    if (!password || !confirmPassword) {
      setError(t("auth.fillAllFields"));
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

    setIsLoading(true);
    try {
      const res = await fetch("/api/reset-password", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: userId,
          token: token,
          newPassword: password,
        }),
      });

      if (res.ok) {
        await res.json().catch(() => null);
        setSuccessMessage(t("auth.resetPasswordSuccess"));
        return;
      }

      const data = await res.json().catch(() => null);
      console.log(data);

      if (res.status === 400 || res.status === 401) {
        window.location.href = "/api/reset-password/failed";
        const msg = data?.message || data?.msg || t("auth.invalidResetLink");
        setError(msg);
        return;
      }

      if (res.status === 500) {
        setError(t("auth.serverError"));
        return;
      }

      setError(data?.message || data?.msg || t("auth.invalidResetLink"));
    } catch {
      setError(t("auth.serverError"));
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-bg p-4">
      <section className="w-full max-w-[420px] bg-surface border border-border rounded-lg shadow-md p-[clamp(1.5rem,4vw,2.5rem)] animate-[fadeIn_300ms_ease-out]" aria-labelledby="reset-password-title">
        <Link to="/login" className="block text-center text-xl font-bold tracking-[-0.02em] text-text mb-6 no-underline" aria-label={t("app.name")}>
          <span>{t("app.name")}</span>
        </Link>

        <header className="text-center mb-6">
          <h1 id="reset-password-title" className="m-0 text-[1.5rem] font-bold text-text">{t("auth.resetPasswordTitle")}</h1>
          <p className="mt-1.5 text-sm text-text-muted">{t("auth.resetPasswordDescription")}</p>
        </header>

        {isVerifying ? (
          <p className="text-center text-text-muted py-4">
            {t("common.loading") || "Verifying reset link..."}
          </p>
        ) : isLinkInvalid ? (
          <div>
            <div className="flex items-center gap-2 text-danger px-3 py-1 text-sm mb-6 animate-[fadeIn_200ms_ease-out]" role="alert">
              <AlertCircle size={18} className="shrink-0" />
              <span>{t("auth.invalidResetLink")}</span>
            </div>
            <p className="text-center text-sm text-text-muted mt-5">
              <Link to="/forgot-password" className="text-text font-medium hover:underline no-underline">
                ← {t("auth.forgotPasswordTitle")}
              </Link>
            </p>
          </div>
        ) : successMessage ? (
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
              <label htmlFor="new-password" className="block text-sm font-medium text-text mb-1.5">{t("auth.newPassword")}</label>
              <div className="relative">
                <input
                  id="new-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={password}
                  onChange={handlePasswordChange}
                  required
                  disabled={isLoading}
                  aria-invalid={Boolean(error)}
                />
                <button
                  type="button"
                  className="absolute right-2 rtl:right-auto rtl:left-2 top-1/2 -translate-y-1/2 bg-transparent border-none text-xs text-text-muted cursor-pointer hover:text-text transition-colors duration-150 py-1 px-1.5"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword ? t("auth.hidePassword") : t("auth.showPassword")
                  }
                >
                  {showPassword ? t("auth.hidePassword") : t("auth.showPassword")}
                </button>
              </div>
              <span className="block mt-1 text-xs text-text-muted">{t("auth.passwordHint")}</span>
            </div>

            <div className="mb-4">
              <label htmlFor="confirm-password" className="block text-sm font-medium text-text mb-1.5">{t("auth.confirmPassword")}</label>
              <input
                id="confirm-password"
                name="confirmPassword"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={handleConfirmPasswordChange}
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

            <button type="submit" className="w-full bg-button-bg text-button-text border border-button-bg rounded-sm py-2.5 px-4 text-sm font-semibold cursor-pointer transition-colors duration-150 hover:bg-button-hover hover:border-button-hover disabled:opacity-60 disabled:cursor-not-allowed" disabled={isLoading}>
              {isLoading ? t("auth.resettingPassword") : t("auth.resetPasswordButton")}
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

export default ResetPassword;
