<<<<<<< HEAD
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Link } from "react-router-dom";
import documentation from "../../docs/privacy-policy.md?raw";

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-bg text-text py-8 px-4">
      <div className="max-w-4xl mx-auto bg-surface border border-border rounded-lg p-6 sm:p-8 shadow-sm">
        <div className="mb-6">
          <Link
            to="/register"
            className="text-sm font-medium text-text-muted hover:text-text transition-colors"
          >
            ← Back to register
          </Link>
        </div>

        <article className="text-sm sm:text-base leading-relaxed text-text [&_h1]:text-2xl [&_h1]:font-bold [&_h1]:mb-4 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:mt-8 [&_h2]:mb-3 [&_h2]:pb-2 [&_h2]:border-b [&_h2]:border-border [&_h3]:text-base [&_h3]:font-semibold [&_h3]:mt-6 [&_h3]:mb-2 [&_p]:mb-3 [&_p]:text-text-muted [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:mb-3 [&_li]:mb-1 [&_li]:text-text-muted [&_pre]:bg-bg [&_pre]:border [&_pre]:border-border [&_pre]:rounded-md [&_pre]:p-4 [&_pre]:overflow-x-auto [&_pre]:mb-4 [&_pre]:text-xs [&_code]:font-mono [&_code]:bg-bg [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded-sm [&_code]:text-text [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_table]:w-full [&_table]:border-collapse [&_table]:mb-4 [&_table]:text-sm [&_th]:text-left [&_th]:font-semibold [&_th]:p-2.5 [&_th]:border [&_th]:border-border [&_th]:bg-bg [&_td]:p-2.5 [&_td]:border [&_td]:border-border [&_td]:text-text-muted">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>
            {documentation}
          </ReactMarkdown>
        </article>
       <div className="flex justify-end w-full">
          <Link
            to="/terms"
            className="text-sm text-text-muted hover:text-text transition-colors duration-150 no-underline"
          >
            Go to Terms and Conditions →
          </Link>
        </div>
      </div>
    </div>
  );
}
=======
import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import LanguageSwitcher from "../components/LanguageSwitcher";

const PrivacyPolicy: React.FC = () => {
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
          <Link to="/terms" className="text-sm text-text-muted hover:text-text transition-colors duration-150 no-underline">
            <span>{t("privacy.viewTermsOfService")}</span>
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
              className="bg-transparent border-none text-sm text-text-muted cursor-pointer p-0 hover:text-text transition-colors duration-150"
            >
              <span>&larr; {t("privacy.backToRegister")}</span>
            </button>
          </div>

          <header className="mb-8">
            <div className="inline-block bg-bg border border-border rounded-full px-2.5 py-1 text-xs font-medium text-text-muted mb-3">
              <span>{t("privacy.badge")}</span>
            </div>
            <h1 className="m-0 text-2xl font-bold text-text">{t("privacy.title")}</h1>
            <p className="mt-1.5 text-sm text-text-muted">{t("privacy.subtitle")}</p>
            <div className="mt-2 text-xs text-text-muted">
              <span>{t("privacy.effectiveDate")}</span>
            </div>
          </header>

          <section className="mb-6">
            <h2 className="text-lg font-semibold text-text mb-2">
              {t("privacy.section1Title")}
            </h2>
            <p className="text-sm text-text-muted leading-relaxed">{t("privacy.section1Text")}</p>
            <ul className="mt-2 pl-5 text-sm text-text-muted leading-relaxed list-disc">
              <li>{t("privacy.section1Item1")}</li>
              <li>{t("privacy.section1Item2")}</li>
              <li>{t("privacy.section1Item3")}</li>
              <li>{t("privacy.section1Item4")}</li>
            </ul>
          </section>

          <section className="mb-6">
            <h2 className="text-lg font-semibold text-text mb-2">
              {t("privacy.section2Title")}
            </h2>
            <p className="text-sm text-text-muted leading-relaxed">{t("privacy.section2Text")}</p>
            <ul className="mt-2 pl-5 text-sm text-text-muted leading-relaxed list-disc">
              <li>{t("privacy.section2Item1")}</li>
              <li>{t("privacy.section2Item2")}</li>
              <li>{t("privacy.section2Item3")}</li>
              <li>{t("privacy.section2Item4")}</li>
              <li>{t("privacy.section2Item5")}</li>
            </ul>
          </section>

          <section className="mb-6">
            <h2 className="text-lg font-semibold text-text mb-2">
              {t("privacy.section3Title")}
            </h2>
            <p className="text-sm text-text-muted leading-relaxed">{t("privacy.section3Text")}</p>
            <ul className="mt-2 pl-5 text-sm text-text-muted leading-relaxed list-disc">
              <li>{t("privacy.section3Item1")}</li>
              <li>{t("privacy.section3Item2")}</li>
              <li>{t("privacy.section3Item3")}</li>
              <li>{t("privacy.section3Item4")}</li>
              <li>{t("privacy.section3Item5")}</li>
            </ul>
          </section>

          <section className="mb-6">
            <h2 className="text-lg font-semibold text-text mb-2">{t("privacy.section4Title")}</h2>
            <p className="text-sm text-text-muted leading-relaxed">{t("privacy.section4Text")}</p>
          </section>

          <section className="mb-6">
            <h2 className="text-lg font-semibold text-text mb-2">
              {t("privacy.section5Title")}
            </h2>
            <p className="text-sm text-text-muted leading-relaxed">{t("privacy.section5Text")}</p>
            <ul className="mt-2 pl-5 text-sm text-text-muted leading-relaxed list-disc">
              <li>{t("privacy.section5Item1")}</li>
              <li>{t("privacy.section5Item2")}</li>
              <li>{t("privacy.section5Item3")}</li>
              <li>{t("privacy.section5Item4")}</li>
            </ul>
          </section>

          <section className="mb-6">
            <h2 className="text-lg font-semibold text-text mb-2">{t("privacy.section6Title")}</h2>
            <p className="text-sm text-text-muted leading-relaxed">{t("privacy.section6Text")}</p>
          </section>

          <section className="mb-6">
            <h2 className="text-lg font-semibold text-text mb-2">{t("privacy.section7Title")}</h2>
            <p className="text-sm text-text-muted leading-relaxed">{t("privacy.section7Text")}</p>
          </section>

          <section className="mb-6">
            <h2 className="text-lg font-semibold text-text mb-2">{t("privacy.section8Title")}</h2>
            <p className="text-sm text-text-muted leading-relaxed">{t("privacy.section8Text")}</p>
          </section>

          <section className="mb-8">
            <h2 className="text-lg font-semibold text-text mb-2">{t("privacy.section9Title")}</h2>
            <p className="text-sm text-text-muted leading-relaxed">{t("privacy.section9Text")}</p>
          </section>

          <footer className="flex items-center justify-between gap-4 pt-6 border-t border-border flex-wrap">
            <Link to="/register" className="inline-flex items-center justify-center bg-button-bg text-button-text border border-button-bg rounded-sm py-2.5 px-4 text-sm font-semibold no-underline transition-colors duration-150 hover:bg-button-hover hover:border-button-hover">
              {t("privacy.backToRegister")}
            </Link>

            <Link to="/terms" className="text-sm text-text-muted hover:text-text transition-colors duration-150 no-underline">
              {t("privacy.viewTermsOfService")} &rarr;
            </Link>
          </footer>
        </div>
      </main>
    </div>
  );
};

export default PrivacyPolicy;
>>>>>>> d7737e615a51ebca3d9cbd755884376187bf5db5
