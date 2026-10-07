import { useState } from "react";
import { useTranslation } from "react-i18next";

import Card from "../components/Card";
import Input from "../components/Input";
import Button from "../components/Button";
import ErrorMessage from "../components/ErrorMessage";
import ChangePasswordForm from "../components/ChangePasswordForm";

import { updateProfile } from "../services/userService";

function Profile() {
  const { t } = useTranslation();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setError("");
    setSuccess("");
    setIsSaving(true);

    try {
      // Replace this with your actual auth/session mechanism.
      const token = "";

      await updateProfile(token, {
        fullName,
        email,
      });

      setSuccess(
        t("profile.updateSuccess")
      );
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : t("profile.updateError")
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <>
      <h1>{t("profile.title")}</h1>

      <Card>
        <form onSubmit={handleSubmit}>
          <Input
            id="name"
            label={t("auth.fullName")}
            value={fullName}
            onChange={(event) =>
              setFullName(event.target.value)
            }
            required
          />

          <Input
            id="email"
            label={t("auth.email")}
            type="email"
            value={email}
            onChange={(event) =>
              setEmail(event.target.value)
            }
            required
          />

          {error && (
            <ErrorMessage message={error} />
          )}

          {success && (
            <div role="status">
              {success}
            </div>
          )}

          <Button
            type="submit"
            disabled={isSaving}
          >
            {isSaving
              ? t("common.loading")
              : t("common.save")}
          </Button>
        </form>
      </Card>

      <ChangePasswordForm />
    </>
  );
}

export default Profile;
