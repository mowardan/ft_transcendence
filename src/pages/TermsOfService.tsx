import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { FileText, ArrowLeft, Shield, Lock, Scale, AlertCircle } from "lucide-react";
import LanguageSwitcher from "../components/LanguageSwitcher";

const TermsOfService: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-bg">
      <header className="flex items-center justify-between px-6 py-4 border-b border-border bg-surface max-sm:flex-col max-sm:gap-3">
        <div>
          <Link to="/login" className="text-xl font-bold tracking-[-0.02em] text-text no-underline">
            <span>{t("app.name")}</span>
          </Link>
        </div>

        <div className="flex items-center gap-3">
          <Link to="/privacy" className="inline-flex items-center gap-1.5 text-sm text-text-muted hover:text-text transition-colors duration-150 no-underline">
            <Shield size={16} />
            <span>{t("terms.viewPrivacyPolicy")}</span>
          </Link>
          <LanguageSwitcher compact />
        </div>
      </header>

      <main className="max-w-[780px] mx-auto px-4 py-8">
        <div className="bg-surface border border-border rounded-lg shadow-sm p-[clamp(1.5rem,4vw,2.5rem)]">
          <div className="mb-6">
            <button
              type="button"
              onClick={() => navigate("/register")}
              className="inline-flex items-center gap-1.5 bg-transparent border-none text-sm text-text-muted cursor-pointer p-0 hover:text-text transition-colors duration-150"
            >
              <ArrowLeft size={16} />
              <span>{t("terms.backToRegister")}</span>
            </button>
          </div>

          <header className="mb-8">
            <div className="inline-flex items-center gap-1.5 bg-bg border border-border rounded-full px-2.5 py-1 text-xs font-medium text-text-muted mb-3">
              <Scale size={14} />
              <span>{t("terms.badge")}</span>
            </div>
            <h1 className="m-0 text-2xl font-bold text-text">{t("terms.title")}</h1>
            <p className="mt-1.5 text-sm text-text-muted">{t("terms.subtitle")}</p>
            <div className="mt-2 text-xs text-text-muted">
              <span>{t("terms.effectiveDate")}</span>
            </div>
          </header>

          <section className="mb-6">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-text mb-2">
              <FileText size={18} />
              {t("terms.section1Title")}
            </h2>
            <p className="text-sm text-text-muted leading-relaxed">{t("terms.section1Text")}</p>
          </section>

          <section className="mb-6">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-text mb-2">
              <Lock size={18} />
              {t("terms.section2Title")}
            </h2>
            <p className="text-sm text-text-muted leading-relaxed">{t("terms.section2Text")}</p>
          </section>

          <section className="mb-6">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-text mb-2">
              <AlertCircle size={18} />
              {t("terms.section3Title")}
            </h2>
            <p className="text-sm text-text-muted leading-relaxed">{t("terms.section3Text")}</p>
            <ul className="mt-2 pl-5 text-sm text-text-muted leading-relaxed list-disc">
              <li>{t("terms.section3Item1")}</li>
              <li>{t("terms.section3Item2")}</li>
              <li>{t("terms.section3Item3")}</li>
              <li>{t("terms.section3Item4")}</li>
              <li>{t("terms.section3Item5")}</li>
            </ul>
          </section>

          <section className="mb-6">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-text mb-2">
              <Shield size={18} />
              {t("terms.section4Title")}
            </h2>
            <p className="text-sm text-text-muted leading-relaxed">{t("terms.section4Text")}</p>
          </section>

          <section className="mb-6">
            <h2 className="text-lg font-semibold text-text mb-2">{t("terms.section5Title")}</h2>
            <p className="text-sm text-text-muted leading-relaxed">{t("terms.section5Text")}</p>
          </section>

          <section className="mb-6">
            <h2 className="text-lg font-semibold text-text mb-2">{t("terms.section6Title")}</h2>
            <p className="text-sm text-text-muted leading-relaxed">{t("terms.section6Text")}</p>
          </section>

          <section className="mb-6">
            <h2 className="text-lg font-semibold text-text mb-2">{t("terms.section7Title")}</h2>
            <p className="text-sm text-text-muted leading-relaxed">{t("terms.section7Text")}</p>
          </section>

          <section className="mb-6">
            <h2 className="text-lg font-semibold text-text mb-2">{t("terms.section8Title")}</h2>
            <p className="text-sm text-text-muted leading-relaxed">{t("terms.section8Text")}</p>
          </section>

          <section className="mb-8">
            <h2 className="text-lg font-semibold text-text mb-2">{t("terms.section9Title")}</h2>
            <p className="text-sm text-text-muted leading-relaxed">{t("terms.section9Text")}</p>
          </section>

          <footer className="flex items-center justify-between gap-4 pt-6 border-t border-border flex-wrap">
            <Link to="/register" className="inline-flex items-center justify-center bg-button-bg text-button-text border border-button-bg rounded-sm py-2.5 px-4 text-sm font-semibold no-underline transition-colors duration-150 hover:bg-button-hover hover:border-button-hover">
              {t("terms.backToRegister")}
            </Link>

            <Link to="/privacy" className="text-sm text-text-muted hover:text-text transition-colors duration-150 no-underline">
              {t("terms.viewPrivacyPolicy")} &rarr;
            </Link>
          </footer>
        </div>
      </main>
    </div>
  );
};

export default TermsOfService;
