import { useState } from "react";
import { useTranslation } from "react-i18next";
import Card from "../components/Card";
import Button from "../components/Button";
import ChangePasswordForm from "../components/ChangePasswordForm";


function Settings() {
  const { t } = useTranslation();

  const [notifications, setNotifications] = useState(() => {
    const saved = localStorage.getItem("settings_notifications");
    return saved !== null ? saved === "true" : true;
  });

  const [twoFactor, setTwoFactor] = useState(() => {
    const saved = localStorage.getItem("settings_2fa");
    return saved !== null ? saved === "true" : false;
  });

  const [saved, setSaved] = useState(false);

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    localStorage.setItem("settings_notifications", String(notifications));
    localStorage.setItem("settings_2fa", String(twoFactor));
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  }

  return (
    <>
      <h1>{t("settings.title")}</h1>

      <Card>
        <form onSubmit={handleSave}>
          <div>
            <label>
              <input
                type="checkbox"
                checked={notifications}
                onChange={(e) => setNotifications(e.target.checked)}
              />
              {" "}{t("settings.notifications")}
            </label>
          </div>

          <br />

          <div>
            <label>
              <input
                type="checkbox"
                checked={twoFactor}
                onChange={(e) => setTwoFactor(e.target.checked)}
              />
              {" "}{t("settings.twoFactor")}
            </label>
          </div>

          <br />

          {saved && <p role="status">{t("settings.savedMessage")}</p>}

          <Button type="submit">{t("settings.saveSettings")}</Button>
        </form>
      </Card>
      <ChangePasswordForm />
    </>
  );
}

export default Settings;
