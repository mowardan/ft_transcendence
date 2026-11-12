import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Shield, ArrowLeft, Lock, Database, Eye, FileText, CheckCircle2 } from "lucide-react";
import LanguageSwitcher from "../components/LanguageSwitcher";

const PrivacyPolicy: React.FC = () => {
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
          <Link to="/terms" className="legal-nav-link">
            <FileText size={16} />
            <span>{t("privacy.viewTermsOfService")}</span>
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
              <span>{t("privacy.backToRegister")}</span>
            </button>
          </div>

          <header className="legal-title-section">
            <div className="legal-badge">
              <Shield size={14} />
              <span>{t("privacy.badge")}</span>
            </div>
            <h1>{t("privacy.title")}</h1>
            <p className="legal-subtitle">{t("privacy.subtitle")}</p>
            <div className="legal-meta">
              <span>{t("privacy.effectiveDate")}</span>
            </div>
          </header>

          <section className="legal-section">
            <h2>
              <Database size={18} />
              {t("privacy.section1Title")}
            </h2>
            <p>{t("privacy.section1Text")}</p>
            <ul>
              <li>{t("privacy.section1Item1")}</li>
              <li>{t("privacy.section1Item2")}</li>
              <li>{t("privacy.section1Item3")}</li>
              <li>{t("privacy.section1Item4")}</li>
            </ul>
          </section>

          <section className="legal-section">
            <h2>
              <Eye size={18} />
              {t("privacy.section2Title")}
            </h2>
            <p>{t("privacy.section2Text")}</p>
            <ul>
              <li>{t("privacy.section2Item1")}</li>
              <li>{t("privacy.section2Item2")}</li>
              <li>{t("privacy.section2Item3")}</li>
              <li>{t("privacy.section2Item4")}</li>
              <li>{t("privacy.section2Item5")}</li>
            </ul>
          </section>

          <section className="legal-section">
            <h2>
              <Lock size={18} />
              {t("privacy.section3Title")}
            </h2>
            <p>{t("privacy.section3Text")}</p>
            <ul>
              <li>{t("privacy.section3Item1")}</li>
              <li>{t("privacy.section3Item2")}</li>
              <li>{t("privacy.section3Item3")}</li>
              <li>{t("privacy.section3Item4")}</li>
              <li>{t("privacy.section3Item5")}</li>
            </ul>
          </section>

          <section className="legal-section">
            <h2>{t("privacy.section4Title")}</h2>
            <p>{t("privacy.section4Text")}</p>
          </section>

          <section className="legal-section">
            <h2>
              <CheckCircle2 size={18} />
              {t("privacy.section5Title")}
            </h2>
            <p>{t("privacy.section5Text")}</p>
            <ul>
              <li>{t("privacy.section5Item1")}</li>
              <li>{t("privacy.section5Item2")}</li>
              <li>{t("privacy.section5Item3")}</li>
              <li>{t("privacy.section5Item4")}</li>
            </ul>
          </section>

          <section className="legal-section">
            <h2>{t("privacy.section6Title")}</h2>
            <p>{t("privacy.section6Text")}</p>
          </section>

          <section className="legal-section">
            <h2>{t("privacy.section7Title")}</h2>
            <p>{t("privacy.section7Text")}</p>
          </section>

          <section className="legal-section">
            <h2>{t("privacy.section8Title")}</h2>
            <p>{t("privacy.section8Text")}</p>
          </section>

          <section className="legal-section">
            <h2>{t("privacy.section9Title")}</h2>
            <p>{t("privacy.section9Text")}</p>
          </section>

          <footer className="legal-footer-nav">
            <Link to="/register" className="login-submit" style={{ textDecoration: "none", width: "auto" }}>
              {t("privacy.backToRegister")}
            </Link>

            <Link to="/terms" className="login-text-link">
              {t("privacy.viewTermsOfService")} &rarr;
            </Link>
          </footer>
        </div>
      </main>
    </div>
  );
};

export default PrivacyPolicy;

