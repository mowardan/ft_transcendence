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

      <div className="flex min-h-[calc(100vh-var(--header-height))] bg-bg max-md:flex-col max-md:min-h-[calc(100vh-52px)] max-md:max-w-[100vw]">
        <Sidebar />

        <main className="flex-1 min-w-0 p-[clamp(0.75rem,2vw,1.25rem)] px-[clamp(0.75rem,2.5vw,var(--space-xl))] flex flex-col max-md:p-3 max-md:pb-20 max-md:w-full max-md:max-w-[100vw] max-md:box-border">
          <Outlet />
        </main>
      </div>
    </>
  );
}

export default Layout;
