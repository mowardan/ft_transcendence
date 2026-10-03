import { useState } from "react";
import { Link } from "react-router-dom";
import Card from "../components/Card";
import Button from "../components/Button";

const getResponse = async () => {
  const res = await fetch("/api/auth/dashboard", {
	method: 'GET',
	headers: {
		'Content-Type': 'application/json'
	},
  })
}

function Dashboard() {
  const [userName] = useState(() => localStorage.getItem("user_name") || "User");
  return (
    <>
      <h1>Dashboard</h1>

      <Card>
        <h2>Welcome, {userName}!</h2>
        <p>Manage your secure files, shares, and account settings.</p>
      </Card>

      <br />

      <Card>
        <h2>Quick Actions</h2>
        <p>Upload and inspect real files directly in your workspace.</p>
        <Link to="/files">
          <Button type="button">Go to My Files</Button>
        </Link>
      </Card>
    </>
  );
}

export default Dashboard;