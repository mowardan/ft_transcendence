import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { FileText, ArrowLeft, Shield, Lock, Scale, AlertCircle } from "lucide-react";
import LanguageSwitcher from "../components/LanguageSwitcher";

const TermsOfService: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <div className="legal-page">
      <header className="legal-header">
        <div className="legal-header-brand">
          <Link to="/login" className="login-brand" style={{ marginBottom: 0 }}>
            <span>{t("app.name")}</span>
          </Link>
        </div>

        <div className="legal-header-actions">
          <Link to="/privacy" className="legal-nav-link">
            <Shield size={16} />
            <span>{t("terms.viewPrivacyPolicy")}</span>
          </Link>
          <LanguageSwitcher compact />
        </div>
      </header>

      <main className="legal-container">
        <div className="legal-card">
          <div className="legal-top-nav">
            <button
              type="button"
              onClick={() => navigate("/register")}
              className="legal-back-button"
            >
              <ArrowLeft size={16} />
              <span>{t("terms.backToRegister")}</span>
            </button>
          </div>

          <header className="legal-title-section">
            <div className="legal-badge">
              <Scale size={14} />
              <span>{t("terms.badge")}</span>
            </div>
            <h1>{t("terms.title")}</h1>
            <p className="legal-subtitle">{t("terms.subtitle")}</p>
            <div className="legal-meta">
              <span>{t("terms.effectiveDate")}</span>
            </div>
          </header>

          <section className="legal-section">
            <h2>
              <FileText size={18} />
              {t("terms.section1Title")}
            </h2>
            <p>{t("terms.section1Text")}</p>
          </section>

          <section className="legal-section">
            <h2>
              <Lock size={18} />
              {t("terms.section2Title")}
            </h2>
            <p>{t("terms.section2Text")}</p>
          </section>

          <section className="legal-section">
            <h2>
              <AlertCircle size={18} />
              {t("terms.section3Title")}
            </h2>
            <p>{t("terms.section3Text")}</p>
            <ul>
              <li>{t("terms.section3Item1")}</li>
              <li>{t("terms.section3Item2")}</li>
              <li>{t("terms.section3Item3")}</li>
              <li>{t("terms.section3Item4")}</li>
              <li>{t("terms.section3Item5")}</li>
            </ul>
          </section>

          <section className="legal-section">
            <h2>
              <Shield size={18} />
              {t("terms.section4Title")}
            </h2>
            <p>{t("terms.section4Text")}</p>
          </section>

          <section className="legal-section">
            <h2>{t("terms.section5Title")}</h2>
            <p>{t("terms.section5Text")}</p>
          </section>

          <section className="legal-section">
            <h2>{t("terms.section6Title")}</h2>
            <p>{t("terms.section6Text")}</p>
          </section>

          <section className="legal-section">
            <h2>{t("terms.section7Title")}</h2>
            <p>{t("terms.section7Text")}</p>
          </section>

          <section className="legal-section">
            <h2>{t("terms.section8Title")}</h2>
            <p>{t("terms.section8Text")}</p>
          </section>

          <section className="legal-section">
            <h2>{t("terms.section9Title")}</h2>
            <p>{t("terms.section9Text")}</p>
          </section>

          <footer className="legal-footer-nav">
            <Link to="/register" className="login-submit" style={{ textDecoration: "none", width: "auto" }}>
              {t("terms.backToRegister")}
            </Link>

            <Link to="/privacy" className="login-text-link">
              {t("terms.viewPrivacyPolicy")} &rarr;
            </Link>
          </footer>
        </div>
      </main>
    </div>
  );
};

export default TermsOfService;

