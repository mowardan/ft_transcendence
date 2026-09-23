import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import Card from "../components/Card";
import Button from "../components/Button";

function Dashboard() {
  const { t } = useTranslation();
  const [userName] = useState(() => localStorage.getItem("user_name") || "User");

  return (
    <>
      <h1>{t("dashboard.title")}</h1>

      <Card>
        <h2>{t("dashboard.welcome", { name: userName })}</h2>
        <p>{t("dashboard.description")}</p>
      </Card>

      <br />

      <Card>
        <h2>{t("dashboard.quickActions")}</h2>
        <p>{t("dashboard.quickActionsDescription")}</p>
        <Link to="/files">
          <Button type="button">{t("dashboard.goToFiles")}</Button>
        </Link>
      </Card>
    </>
  );
}

export default Dashboard;