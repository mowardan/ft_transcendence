import { useEffect, useState } from "react";
import Card from "../components/Card";
import Input from "../components/Input";
import Button from "../components/Button";
import { useNavigate } from "react-router-dom";

function Profile() {
	const [name, setName] = useState(() => localStorage.getItem("user_name") || "John Doe");
	const [email, setEmail] = useState(() => localStorage.getItem("user_email") || "john.doe@example.com");
	const [savedMessage, setSavedMessage] = useState("");

	function handleSubmit(event: React.FormEvent) {
		event.preventDefault();
		localStorage.setItem("user_name", name);
		localStorage.setItem("user_email", email);
		setSavedMessage("Profile updated successfully!");
		setTimeout(() => setSavedMessage(""), 3000);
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
		<h1>Profile</h1>
		
		<Card>
			<form onSubmit={handleSubmit}>
				<Input
				id="name"
				label="Full name"
				type="text"
				value={name}
				onChange={(e) => setName(e.target.value)}
				required
				/>
				
				<Input
				id="email"
				label="Email"
				type="email"
				value={email}
				onChange={(e) => setEmail(e.target.value)}
				required
				/>
				
				{savedMessage && <p role="status">{savedMessage}</p>}
				
				<Button type="submit">
					Save changes
				</Button>
				</form>
				</Card>
		</>
	);
}

export default Profile;
