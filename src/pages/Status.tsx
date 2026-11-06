import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Activity, Clock3, Database, ServerCrash, Wifi, WifiOff } from "lucide-react";

import Card from "../components/Card";

type BackendStatus = "Online" | "Offline";
type DatabaseStatus = "Connected" | "Disconnected" | "Unknown";

function Status() {
  const { t } = useTranslation();
  const [backendStatus, setBackendStatus] = useState<BackendStatus>("Offline");
  const [databaseStatus, setDatabaseStatus] = useState<DatabaseStatus>("Unknown");
  const [lastSuccessfulHealthCheck, setLastSuccessfulHealthCheck] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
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
    setIsLoading(true);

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
      setIsLoading(false);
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

  const backendStatusClass =
    backendStatus === "Online" ? "status-badge success" : "status-badge danger";

  const databaseStatusClass =
    databaseStatus === "Connected"
      ? "status-badge success"
      : databaseStatus === "Disconnected"
        ? "status-badge warning"
        : "status-badge neutral";

  return (
    <div className="status-page">
      <header className="dashboard-header">
        <h1>{t("status.title")}</h1>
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

      <div className="dashboard-main-grid">
        <Card>
          <div className="status-panel">
            <div className="status-panel-header">
              <Activity size={18} />
              <h2>{t("status.systemOverview")}</h2>
            </div>

            <div className="status-row">
              <span>{t("status.backend")}</span>
              <span className={backendStatusClass}>{backendStatusLabel}</span>
            </div>

            <div className="status-row">
              <span>{t("status.database")}</span>
              <span className={databaseStatusClass}>{databaseStatusLabel}</span>
            </div>

            <div className="status-row">
              <span>{t("status.lastCheck")}</span>
              <span>{lastSuccessfulHealthCheck ?? t("status.pending")}</span>
            </div>
          </div>
        </Card>

        <Card>
          <div className="status-panel">
            <div className="status-panel-header">
              <Database size={18} />
              <h2>{t("status.details")}</h2>
            </div>

            <div className="status-detail-block">
              <p className="status-detail-label">{t("status.polling")}</p>
              <p className="status-detail-value">
                {isLoading ? t("status.checking") : t("status.pollingEveryFiveSeconds")}
              </p>
            </div>

            <div className="status-detail-block">
              <p className="status-detail-label">{t("status.backendMessage")}</p>
              <p className="status-detail-value">
                {backendStatus === "Online"
                  ? t("status.backendHealthy")
                  : t("status.backendOffline")}
              </p>
            </div>

            <div className="status-detail-block">
              <p className="status-detail-label">{t("status.databaseMessage")}</p>
              <p className="status-detail-value">
                {databaseStatus === "Connected"
                  ? t("status.databaseHealthy")
                  : databaseStatus === "Disconnected"
                    ? t("status.databaseUnavailable")
                    : t("status.databaseUnknown")}
              </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

export default Status;
