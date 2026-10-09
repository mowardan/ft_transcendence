import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Card from "../components/Card";
import Button from "../components/Button";

function Settings() {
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
  const token = localStorage.getItem("token");
	const navigate = useNavigate();
	useEffect(() => {
		const getResponse = async () => {
			const res = await fetch("/api/auth/dashboard", {
				method: 'GET',
				headers: {
					'Content-Type': 'application/json',
					'Authorization': `Bearer ${token}`,
				},
			});
			if (res.status === 401)
			{
				localStorage.setItem("is_authenticated", "false");
				navigate("/login");
			}
		}
		getResponse();
	}, []);
  return (
    <>
      <h1>Settings</h1>

      <Card>
        <form onSubmit={handleSave}>
          <div>
            <label>
              <input
                type="checkbox"
                checked={notifications}
                onChange={(e) => setNotifications(e.target.checked)}
              />
              {" "}Enable Email Notifications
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
              {" "}Enable Two-Factor Authentication
            </label>
          </div>

          <br />

          {saved && <p role="status">Settings saved successfully!</p>}

          <Button type="submit">Save Settings</Button>
        </form>
      </Card>
    </>
  );
}

export default Settings;
