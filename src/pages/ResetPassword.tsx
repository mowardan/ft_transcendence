import { useState, useEffect, type FormEvent, type ChangeEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";

function ResetPassword() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();

  const token = searchParams.get("token");
  const userId = searchParams.get("id");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isVerifying, setIsVerifying] = useState(true);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const isLinkInvalid = !token || !userId;
  useEffect(() => {
    if (!token || !userId) {
      setIsVerifying(false);
      return;
    }
    const checkToken = async () => {
      try {
        const res = await fetch(
          `/api/page/reset-password?token=${encodeURIComponent(token)}&id=${encodeURIComponent(userId)}`,
          { method: "GET" }
        );

        if (res.status === 400 || res.status === 401) {
          window.location.href = "http://localhost:5400/api/reset-password/failed";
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
        const data = await res.json();
        setSuccessMessage(t("auth.resetPasswordSuccess"));
        return;
      }

      const data = await res.json().catch(() => null);
      console.log(data);

      if (res.status === 400 || res.status === 401) {
        window.location.href =
          "http://localhost:5400/api/reset-password/failed";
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
    <main className="login-page">
      <section className="login-card" aria-labelledby="reset-password-title">
        <Link to="/login" className="login-brand" aria-label={t("app.name")}>
          <span>{t("app.name")}</span>
        </Link>

        <header className="login-heading">
          <h1 id="reset-password-title">{t("auth.resetPasswordTitle")}</h1>
          <p>{t("auth.resetPasswordDescription")}</p>
        </header>

        {isVerifying ? (
          <p style={{ textAlign: "center", color: "var(--text-secondary, #666)", padding: "1rem" }}>
            {t("common.loading") || "Verifying reset link..."}
          </p>
        ) : isLinkInvalid ? (
          <div>
            <p className="login-error" role="alert" style={{ marginBottom: "1.5rem" }}>
              {t("auth.invalidResetLink")}
            </p>
            <p className="login-signup">
              <Link to="/forgot-password" className="login-text-link">
                ← {t("auth.forgotPasswordTitle")}
              </Link>
            </p>
          </div>
        ) : successMessage ? (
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
              <label htmlFor="new-password">{t("auth.newPassword")}</label>
              <div className="login-password-wrapper">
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
                  className="login-show-password"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword ? t("auth.hidePassword") : t("auth.showPassword")
                  }
                >
                  {showPassword ? t("auth.hidePassword") : t("auth.showPassword")}
                </button>
              </div>
              <span className="login-hint">{t("auth.passwordHint")}</span>
            </div>

            <div className="login-field">
              <label htmlFor="confirm-password">{t("auth.confirmPassword")}</label>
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
              <p className="login-error" role="alert">
                {error}
              </p>
            )}

            <button type="submit" className="login-submit" disabled={isLoading}>
              {isLoading ? t("auth.resettingPassword") : t("auth.resetPasswordButton")}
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

export default ResetPassword;
