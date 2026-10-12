import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Button from "../components/Button";
import Input from "../components/Input";
import ErrorMessage from "../components/ErrorMessage";

function Register() {
  const { t } = useTranslation();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!name || !email || !password) {
      setError(t("auth.fillAllFields"));
      return;
    }
    const response = await fetch("/api/auth/register", {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        name,
        email,
        password
      })
    })
    if (!response.ok)
    {
      setError("Registration unsuccessfull");
      return ;
    }
    localStorage.setItem("user_name", name);
    localStorage.setItem("user_email", email);
    navigate("/login");
  }

  return (
    <>
      <h1>{t("auth.registerTitle")}</h1>

      {error && <ErrorMessage message={error} />}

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

        <Input
          id="password"
          label={t("auth.password")}
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        <Button type="submit">
          {t("auth.registerButton")}
        </Button>
      </form>

      <p>
        {t("auth.hasAccount")} <Link to="/login">{t("auth.loginButton")}</Link>
      </p>
    </>
  );
}

export default Register;
