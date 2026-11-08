import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Clock3, Database, ServerCrash, Wifi, WifiOff } from "lucide-react";

type BackendStatus = "Online" | "Offline";
type DatabaseStatus = "Connected" | "Disconnected" | "Unknown";

export default function SystemStatusSection() {
  const { t } = useTranslation();
  const [backendStatus, setBackendStatus] = useState<BackendStatus>("Offline");
  const [databaseStatus, setDatabaseStatus] = useState<DatabaseStatus>("Unknown");
  const [lastSuccessfulHealthCheck, setLastSuccessfulHealthCheck] = useState<string | null>(null);
  const isCheckingRef = useRef(false);

  const formatTimestamp = (date: Date) =>
    date.toLocaleString([], {
      dateStyle: "medium",
      timeStyle: "medium",
    });

  const checkHealth = async () => {
    if (isCheckingRef.current) {
      return;
    }

    isCheckingRef.current = true;

    try {
      const liveResponse = await fetch("/health/live", {
        method: "GET",
        headers: {
          Accept: "application/json",
        },
      });

      if (!liveResponse.ok) {
        setBackendStatus("Offline");
        setDatabaseStatus("Unknown");
        return;
      }

      const now = new Date();
      setBackendStatus("Online");
      setLastSuccessfulHealthCheck(formatTimestamp(now));

      const readyResponse = await fetch("/health/ready", {
        method: "GET",
        headers: {
          Accept: "application/json",
        },
      });

      if (readyResponse.ok) {
        setDatabaseStatus("Connected");
      } else if (readyResponse.status === 503) {
        setDatabaseStatus("Disconnected");
      } else {
        setDatabaseStatus("Unknown");
      }
    } catch (error) {
      console.error("Health check failed:", error);
      setBackendStatus("Offline");
      setDatabaseStatus("Unknown");
    } finally {
      isCheckingRef.current = false;
    }
  };

  useEffect(() => {
    void checkHealth();

    const intervalId = window.setInterval(() => {
      void checkHealth();
    }, 5000);

    return () => window.clearInterval(intervalId);
  }, []);

  const backendStatusLabel =
    backendStatus === "Online" ? t("status.online") : t("status.offline");

  const databaseStatusLabel =
    databaseStatus === "Connected"
      ? t("status.connected")
      : databaseStatus === "Disconnected"
        ? t("status.disconnected")
        : t("status.unknown");

  return (
    <section className="status-page" aria-label={t("status.title")}>
      <header className="dashboard-header">
        <h2 style={{ margin: "0 0 2px", fontSize: "1.25rem", fontWeight: 700, color: "var(--text)" }}>
          {t("status.title")}
        </h2>
        <p className="dashboard-subtitle">{t("status.subtitle")}</p>
      </header>

      <div className="stats-grid">
        <div className="stat-card">
          <div className={`stat-icon-wrapper ${backendStatus === "Online" ? "bg-emerald-light" : "bg-red-light"}`}>
            {backendStatus === "Online" ? <Wifi size={24} /> : <WifiOff size={24} />}
          </div>
          <div className="stat-content">
            <span className="stat-title">{t("status.backend")}</span>
            <p className="stat-value">{backendStatusLabel}</p>
          </div>
        </div>

        <div className="stat-card">
          <div className={`stat-icon-wrapper ${databaseStatus === "Connected" ? "bg-emerald-light" : databaseStatus === "Disconnected" ? "bg-red-light" : "bg-blue-light"}`}>
            {databaseStatus === "Connected" ? <Database size={24} /> : <ServerCrash size={24} />}
          </div>
          <div className="stat-content">
            <span className="stat-title">{t("status.database")}</span>
            <p className="stat-value">{databaseStatusLabel}</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper bg-purple-light">
            <Clock3 size={24} />
          </div>
          <div className="stat-content">
            <span className="stat-title">{t("status.lastCheck")}</span>
            <p className="stat-value">{lastSuccessfulHealthCheck ?? t("status.pending")}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
