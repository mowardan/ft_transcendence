import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { useEffect } from "react";

import Header from "./Header";
import Sidebar from "./Sidebar";

function Layout() {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch("/api/auth/me", {
          method: "GET",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
        });

        if (res.status === 401) {
          localStorage.removeItem("auth_token");
          localStorage.removeItem("settings_2fa");
          localStorage.removeItem("is_authenticated");
          navigate("/login");
        }
      } catch (error) {
        console.error("Failed to check auth status:", error);
      }
    };

    checkAuth();
  }, [location.pathname, navigate]);

  return (
    <>
      <Header />

      <div className="app-layout">
        <Sidebar />

        <main className="app-main">
          <Outlet />
        </main>
      </div>
    </>
  );
}

export default Layout;