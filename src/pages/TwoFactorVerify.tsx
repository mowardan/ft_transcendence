import { useState, useEffect, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ShieldCheck, Loader2, AlertCircle } from "lucide-react";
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
    <main className="min-h-screen flex items-center justify-center bg-bg p-4 relative">
      <div className="absolute top-4 right-4 rtl:right-auto rtl:left-4 z-10">
        <LanguageSwitcher compact />
      </div>
      <section className="w-full max-w-[420px] bg-surface border border-border rounded-lg shadow-md p-[clamp(1.5rem,4vw,2.5rem)] animate-[fadeIn_300ms_ease-out]" aria-labelledby="two-factor-title">
        <Link to="/login" className="block text-center text-xl font-bold tracking-[-0.02em] text-text mb-6 no-underline" aria-label={t("app.name")}>
          <span>{t("app.name")}</span>
        </Link>

        <div className="flex items-center justify-center w-16 h-16 rounded-full bg-bg border border-border text-text-muted mx-auto mb-5">
          <ShieldCheck size={38} />
        </div>

        <header className="text-center mb-5">
          <h1 id="two-factor-title" className="m-0 text-[1.5rem] font-bold text-text">{t("auth.twoFactorTitle") || "Two-Factor Authentication"}</h1>
          <p className="mt-1.5 text-sm text-text-muted">
            {t("auth.twoFactorSubtitle") ||
              "Enter the 6-digit code from your authenticator app to complete sign in."}
          </p>
        </header>

        {email && (
          <div className="flex items-center justify-center mb-5">
            <span className="inline-block bg-bg border border-border rounded-full px-3 py-1 text-sm text-text-muted">{email}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="mb-4">
            <label htmlFor="totp-code" className="block text-sm font-medium text-text mb-1.5 text-center">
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
            <div className="flex items-center gap-2 text-danger px-3 py-1 text-sm mb-4 animate-[fadeIn_200ms_ease-out]" role="alert">
              <AlertCircle size={18} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            className="w-full bg-button-bg text-button-text border border-button-bg rounded-sm py-2.5 px-4 text-sm font-semibold cursor-pointer transition-colors duration-150 hover:bg-button-hover hover:border-button-hover disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            disabled={isVerifying || code.length !== 6}
          >
            {isVerifying ? (
              <>
                <Loader2 className="animate-spin" size={18} />
                <span>{t("auth.twoFactorVerifying") || "Verifying..."}</span>
              </>
            ) : (
              <span>{t("auth.twoFactorVerifyButton") || "Verify & Sign In"}</span>
            )}
          </button>

          <p className="text-center text-sm text-text-muted mt-5">
            <Link to="/login" className="text-text font-medium hover:underline no-underline">
              ← {t("auth.backToLogin") || "Back to Login"}
            </Link>
          </p>
        </form>
      </section>
    </main>
  );
}

export default TwoFactorVerify;
