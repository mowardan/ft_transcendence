import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import Button from "../components/Button";
import Input from "../components/Input";
import ErrorMessage from "../components/ErrorMessage";
// import { jwtDecode } from "jwt-decode";
// import { Temporal } from '@js-temporal/polyfill';

interface JwtPayload {
  id: number,
  iat: number,
  exp: number
}

function Login() {
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [error, setError] = useState("");
	const navigate = useNavigate();
	
	async function handleSubmit(event: React.FormEvent) {
		event.preventDefault();
		if (!email || !password) {
			setError("Please fill in all fields.");
			return;
		}
		localStorage.setItem("user_email", email);
		localStorage.setItem("is_authenticated", "true");
		const response = await fetch("/api/auth/login", {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json'

			},
			body: JSON.stringify({
				email: email,
				password: password
			})
		});
		if (!response.ok)
		{
			setError("Invalid credentials");
			return ;
		}
		const data = await response.json();
		localStorage.setItem("token", data.token);
		localStorage.setItem("is_authenticated", "true");
		navigate("/dashboard");
  }
  return (
    <>
      <h1>Login</h1>

      {error && <ErrorMessage message={error} />}

      <form onSubmit={handleSubmit}>
        <Input
          id="email"
          label="Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <Input
          id="password"
          label="Password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        <Button type="submit">
          Login
        </Button>
      </form>

      <p>
        Don't have an account? <Link to="/register">Register</Link>
      </p>
    </>
  );
}

export default Login;