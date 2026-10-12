import { useState } from "react";
import { useTranslation } from "react-i18next";

import Card from "./Card";
import Input from "./Input";
import Button from "./Button";
import ErrorMessage from "./ErrorMessage";

import { changePassword } from "../services/userService";

function ChangePasswordForm() {
  const { t } = useTranslation();

  const [currentPassword, setCurrentPassword] =
    useState("");

  const [newPassword, setNewPassword] =
    useState("");

  const [confirmPassword, setConfirmPassword] =
    useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (newPassword.length < 8) {
      setError(
        t("profile.passwordTooShort")
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setError(
        t("profile.passwordMismatch")
      );
      return;
    }

    setIsSaving(true);

    try {
      // Replace with your actual auth/session mechanism.
      const token = "";

      await changePassword(token, {
        currentPassword,
        newPassword,
      });

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");

      setSuccess(
        t("profile.passwordChanged")
      );
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : t("profile.passwordChangeError")
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Card>
      <h2>{t("profile.changePassword")}</h2>

      <form onSubmit={handleSubmit}>
        <Input
          id="current-password"
          label={t("profile.currentPassword")}
          type="password"
          value={currentPassword}
          onChange={(event) =>
            setCurrentPassword(event.target.value)
          }
          required
        />

        <Input
          id="new-password"
          label={t("profile.newPassword")}
          type="password"
          value={newPassword}
          onChange={(event) =>
            setNewPassword(event.target.value)
          }
          required
        />

        <Input
          id="confirm-password"
          label={t("profile.confirmPassword")}
          type="password"
          value={confirmPassword}
          onChange={(event) =>
            setConfirmPassword(event.target.value)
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
            : t("profile.changePasswordButton")}
        </Button>
      </form>
    </Card>
  );
}

export default ChangePasswordForm;
