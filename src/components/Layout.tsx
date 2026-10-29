import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";

import Header from "./Header";
import Sidebar from "./Sidebar";

function Layout() {
  const { t } = useTranslation();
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
      <a className="skip-link" href="#main-content">
        {t("accessibility.skipToMain")}
      </a>

      <Header />

      <div className="app-layout">
        <Sidebar />

        <main id="main-content" className="app-main" tabIndex={-1}>
          <Outlet />
        </main>
      </div>
    </>
  );
}

export default Layout;