import { useState } from "react";
import { useTranslation } from "react-i18next";
import Card from "../components/Card";
import Input from "../components/Input";
import Button from "../components/Button";

function Profile() {
  const { t } = useTranslation();
  const [name, setName] = useState(() => localStorage.getItem("user_name") || "user name");
  const [email, setEmail] = useState(() => localStorage.getItem("user_email") || "user@example.com");
  const [savedMessage, setSavedMessage] = useState("");

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    localStorage.setItem("user_name", name);
    localStorage.setItem("user_email", email);
    setSavedMessage(t("profile.savedMessage"));
    setTimeout(() => setSavedMessage(""), 3000);
  }

  return (
    <>
      <h1>{t("profile.title")}</h1>

      <Card>
        <form onSubmit={handleSubmit}>
          <Input
            id="name"
            label={t("auth.fullName")}
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />

          <Input
            id="email"
            label={t("auth.email")}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          {savedMessage && <p role="status">{savedMessage}</p>}

          <Button type="submit">
            {t("profile.saveChanges")}
          </Button>
        </form>
      </Card>
    </>
  );
}

export default Profile;
