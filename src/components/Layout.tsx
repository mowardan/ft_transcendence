import { Outlet } from "react-router-dom";
import { useTranslation } from "react-i18next";

import Header from "./Header";
import Sidebar from "./Sidebar";

function Layout() {
  const { t } = useTranslation();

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