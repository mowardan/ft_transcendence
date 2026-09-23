import { useTranslation } from "react-i18next";

function Loading() {
  const { t } = useTranslation();

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={t("common.loading")}
    >
      {t("common.loading")}
    </div>
  );
}

export default Loading;