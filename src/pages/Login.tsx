import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Button from "../components/Button";
import Input from "../components/Input";
import ErrorMessage from "../components/ErrorMessage";

function Login() {
  const { t } = useTranslation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!email || !password) {
      setError(t("auth.fillAllFields"));
      return;
    }
    localStorage.setItem("user_email", email);
    localStorage.setItem("is_authenticated", "true");
    navigate("/dashboard");
  }

  return (
    <>
      <h1>{t("auth.loginTitle")}</h1>

      {error && <ErrorMessage message={error} />}

      <form onSubmit={handleSubmit}>
        <Input
          id="email"
          label={t("auth.email")}
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <Input
          id="password"
          label={t("auth.password")}
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        <Button type="submit">
          {t("auth.loginButton")}
        </Button>
      </form>

      <p>
        {t("auth.noAccount")} <Link to="/register">{t("auth.registerButton")}</Link>
      </p>
    </>
  );
}

export default Login;