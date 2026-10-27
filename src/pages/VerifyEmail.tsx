import { useEffect, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { CheckCircle2, AlertCircle, Mail, Loader2, ArrowLeft } from "lucide-react";

type VerificationState = "pending" | "loading" | "success" | "error";

function VerifyEmail() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const location = useLocation();

  const token = searchParams.get("token");
  const userId = searchParams.get("id");
  const queryEmail = searchParams.get("email");
  const queryStatus = searchParams.get("status");
  const queryVerified = searchParams.get("verified");

  const stateEmail = (location.state as { email?: string; fromRegister?: boolean })?.email;
  const email = stateEmail || queryEmail || "";

  const [verificationState, setVerificationState] = useState<VerificationState>(() => {
    if (queryStatus === "success" || queryVerified === "true") {
      return "success";
    }
    if (queryStatus === "error" || queryStatus === "failed" || queryVerified === "false") {
      return "error";
    }
    if (token) {
      return "loading";
    }
    return "pending";
  });

  const [errorMessage, setErrorMessage] = useState<string>("");

  useEffect(() => {
    // If backend redirected with explicit status, state is already initialized
    if (queryStatus === "success" || queryVerified === "true") {
      setVerificationState("success");
      return;
    }
    if (queryStatus === "error" || queryStatus === "failed" || queryVerified === "false") {
      setVerificationState("error");
      setErrorMessage(t("auth.invalidVerificationLink"));
      return;
    }

    // If no token in URL, stay on pending (check inbox) screen
    if (!token) {
      setVerificationState("pending");
      return;
    }

    let isMounted = true;

    async function verifyToken() {
      setVerificationState("loading");
      setErrorMessage("");

      const queryArgs = new URLSearchParams();
      queryArgs.set("token", token as string);
      if (userId) queryArgs.set("id", userId);
      if (queryEmail) queryArgs.set("email", queryEmail);

      try {
        // Attempt 1: GET /api/verify-email
        let res = await fetch(`/api/verify-email?${queryArgs.toString()}`, {
          method: "GET",
          headers: { "Content-Type": "application/json" },
        });

        // Attempt 2: If 404, fallback to /api/auth/verify-email
        if (res.status === 404) {
          res = await fetch(`/api/auth/verify-email?${queryArgs.toString()}`, {
            method: "GET",
            headers: { "Content-Type": "application/json" },
          });
        }

        // Attempt 3: If 404/405, fallback to POST /api/auth/verify-email
        if (res.status === 404 || res.status === 405) {
          res = await fetch("/api/auth/verify-email", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ token, id: userId, email: queryEmail }),
          });
        }

        if (!isMounted) return;

        if (res.ok) {
          setVerificationState("success");
          return;
        }

        const data = await res.json().catch(() => null);
        const serverError =
          data?.message || data?.msg || data?.error || t("auth.invalidVerificationLink");

        setErrorMessage(serverError);
        setVerificationState("error");
      } catch (err) {
        if (!isMounted) return;
        console.error("Email verification error:", err);
        setErrorMessage(t("auth.invalidVerificationLink"));
        setVerificationState("error");
      }
    }

    verifyToken();

    return () => {
      isMounted = false;
    };
  }, [token, userId, queryEmail, queryStatus, queryVerified, t]);

  return (
    <main className="login-page">
      <section className="login-card verify-card" aria-labelledby="verify-card-title">
        <Link to="/login" className="login-brand" aria-label={t("app.name")}>
          <span>{t("app.name")}</span>
        </Link>

        {verificationState === "loading" && (
          <div className="verify-content" role="status">
            <div className="verify-icon-wrapper verify-icon-loading">
              <Loader2 className="verify-spinner-icon" size={36} />
            </div>

            <header className="login-heading">
              <h1 id="verify-card-title">{t("auth.verifyingEmail")}</h1>
              <p>{t("auth.verifyingSubtitle")}</p>
            </header>

            <div className="verify-actions">
              <Link to="/login" className="login-text-link verify-back-link">
                <ArrowLeft size={16} /> {t("auth.backToLogin")}
              </Link>
            </div>
          </div>
        )}

        {verificationState === "success" && (
          <div className="verify-content" role="status">
            <div className="verify-icon-wrapper verify-icon-success">
              <CheckCircle2 size={40} />
            </div>

            <header className="login-heading">
              <h1 id="verify-card-title">{t("auth.emailVerifiedSuccess")}</h1>
              <p>{t("auth.emailVerifiedMessage")}</p>
            </header>

            <div className="verify-actions">
              <Link to="/login" className="login-submit verify-submit-btn">
                {t("auth.goToLogin")}
              </Link>
            </div>
          </div>
        )}

        {verificationState === "error" && (
          <div className="verify-content" role="alert">
            <div className="verify-icon-wrapper verify-icon-error">
              <AlertCircle size={40} />
            </div>

            <header className="login-heading">
              <h1 id="verify-card-title">{t("auth.verificationFailed")}</h1>
              <p>{errorMessage || t("auth.invalidVerificationLink")}</p>
            </header>

            <div className="verify-actions">
              <Link to="/login" className="login-submit verify-submit-btn">
                {t("auth.backToLogin")}
              </Link>
              <p className="login-signup">
                <Link to="/register" className="login-text-link">
                  {t("auth.backToRegister")}
                </Link>
              </p>
            </div>
          </div>
        )}

        {verificationState === "pending" && (
          <div className="verify-content">
            <div className="verify-icon-wrapper verify-icon-pending">
              <Mail size={38} />
            </div>

            <header className="login-heading">
              <h1 id="verify-card-title">{t("auth.checkYourEmail")}</h1>
              <p>{t("auth.verificationSentDescription")}</p>
            </header>

            {email && (
              <div className="verify-email-badge">
                <span>{email}</span>
              </div>
            )}

            <div className="verify-instruction-box">
              <p>{t("auth.verificationInstructions")}</p>
            </div>

            <p className="verify-spam-note">{t("auth.spamNotice")}</p>

            <div className="verify-actions">
              <Link to="/login" className="login-submit verify-submit-btn">
                {t("auth.backToLogin")}
              </Link>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}

export default VerifyEmail;
