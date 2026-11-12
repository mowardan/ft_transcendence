import { useState, useEffect, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ShieldCheck, Loader2 } from "lucide-react";
import LanguageSwitcher from "../components/LanguageSwitcher";

function TwoFactorVerify() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();

  const challenge = (location.state as { challenge?: string; email?: string })?.challenge;
  const email = (location.state as { challenge?: string; email?: string })?.email;

  const [code, setCode] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState("");
  const isGoogleFlow = new URLSearchParams(location.search).get("source") === "google";

  useEffect(() => {
    if (!challenge && !isGoogleFlow) {
      navigate("/login", { replace: true });
    }
  }, [challenge, navigate, isGoogleFlow]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const uCode = code.replace(/\D/g, "").trim();

    if (uCode.length !== 6) {
      setError(t("auth.enterValidCode") || "Please enter a valid 6-digit code.");
      return;
    }

    setIsVerifying(true);
    setError("");
    try {
      const res = await fetch("/api/auth/2fa/verify-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          challenge: (isGoogleFlow === false) ? challenge : undefined,
          code: uCode,
        }),
      });

      const data = await res.json().catch(() => null);
      if (res.ok) {
        localStorage.setItem("is_authenticated", "true");
        localStorage.setItem("settings_2fa", "true");
        if (email) {
          localStorage.setItem("user_email", email);
        }
        navigate("/dashboard");
        return;
      }

      const message =
        data?.msg ||
        data?.message ||
        t("auth.invalidTwoFactorCode") ||
        "Invalid authenticator code. Please try again.";
      setError(message);
    } catch {
      setError(t("auth.serverError") || "Unable to reach server. Please try again.");
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <main className="login-page">
      <div className="login-language-picker">
        <LanguageSwitcher compact />
      </div>
      <section className="login-card" aria-labelledby="two-factor-title">
        <Link to="/login" className="login-brand" aria-label={t("app.name")}>
          <span>{t("app.name")}</span>
        </Link>

        <div className="verify-icon-wrapper verify-icon-pending" style={{ margin: "0 auto 1.25rem" }}>
          <ShieldCheck size={38} />
        </div>

        <header className="login-heading" style={{ textAlign: "center" }}>
          <h1 id="two-factor-title">{t("auth.twoFactorTitle") || "Two-Factor Authentication"}</h1>
          <p>
            {t("auth.twoFactorSubtitle") ||
              "Enter the 6-digit code from your authenticator app to complete sign in."}
          </p>
        </header>

        {email && (
          <div className="verify-email-badge" style={{ marginBottom: "1.25rem" }}>
            <span>{email}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="login-field">
            <label htmlFor="totp-code" style={{ textAlign: "center", display: "block" }}>
              {t("auth.twoFactorCode") || "6-Digit Code"}
            </label>
            <input
              id="totp-code"
              name="code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="000000"
              value={code}
              onChange={(e) => {
                setCode(e.target.value.replace(/\D/g, "").slice(0, 6));
                if (error) setError("");
              }}
              required
              autoFocus
              aria-invalid={Boolean(error)}
              style={{
                textAlign: "center",
                letterSpacing: "0.35em",
                fontSize: "1.5rem",
                fontWeight: 700,
                fontFamily: "monospace",
              }}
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
            disabled={isVerifying || code.length !== 6}
          >
            {isVerifying ? (
              <>
                <Loader2 className="verify-spinner-icon" size={18} />
                <span>{t("auth.twoFactorVerifying") || "Verifying..."}</span>
              </>
            ) : (
              <span>{t("auth.twoFactorVerifyButton") || "Verify & Sign In"}</span>
            )}
          </button>

          <p className="login-signup">
            <Link to="/login" className="login-text-link">
              ← {t("auth.backToLogin") || "Back to Login"}
            </Link>
          </p>
        </form>
      </section>
    </main>
  );
}

export default TwoFactorVerify;
