import Button from "../components/Button";
import Input from "../components/Input";

function Login() {
  return (
    <>
      <h2>Login</h2>

      <form>
        <Input
          id="email"
          label="Email"
          type="email"
          required
        />

        <Input
          id="password"
          label="Password"
          type="password"
          required
        />

        <Button type="submit">
          Login
        </Button>
      </form>
    </>
  );
}

export default Login;