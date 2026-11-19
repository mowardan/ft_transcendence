import { useState, useEffect, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";
import {
  FolderOpen,
  HardDrive,
  Users,
  Share2,
  ArrowRight,
} from "lucide-react";

import Card from "../components/Card";
import FileUpload from "../components/FileUpload";
import { formatFileSize } from "../utils/fileSize";
import { useFiles } from "../hooks/useFiles";
import { listPublicFiles, uploadPublicFile } from "../services/fileService";
import type { ApiFile } from "../types/files";


// 500 MB quota
const STORAGE_QUOTA = 0.5 * 1024 * 1024 * 1024;

function Dashboard() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { addFile } = useFiles();
  const [userName, setUserName] = useState(() => localStorage.getItem("user_name") || "User");
  const [files, setFiles] = useState<ApiFile[]>([]);
  const [totalFilesCount, setTotalFilesCount] = useState<number>(0);
  const [sharedWithMeCount, setSharedWithMeCount] = useState<number>(0);

  const fetchDashboardFiles = useCallback(async () => {
    try {
      const res = await listPublicFiles({ limit: 100 });
      const fetchedFiles = res.files || [];
      setFiles(fetchedFiles);
      const count =
        typeof res.pagination?.total_items === "number"
          ? res.pagination.total_items
          : typeof res.pagination?.totalItems === "number"
          ? res.pagination.totalItems
          : fetchedFiles.length;
      setTotalFilesCount(count);
    } catch (err) {
      console.warn("Could not load files for dashboard:", err);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    const loadDashboardFiles = async () => {
      try {
        const res = await listPublicFiles({ limit: 100 });
        if (!isMounted) return;
        const fetchedFiles = res.files || [];
        setFiles(fetchedFiles);
        const count =
          typeof res.pagination?.total_items === "number"
            ? res.pagination.total_items
            : typeof res.pagination?.totalItems === "number"
            ? res.pagination.totalItems
            : fetchedFiles.length;
        setTotalFilesCount(count);
      } catch (err) {
        console.warn("Could not load files for dashboard:", err);
      }
    };

    loadDashboardFiles();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    const getResponse = async () => {
      try {
        const headers: Record<string, string> = {
          "Content-Type": "application/json",
        };

        const res = await fetch("/api/auth/me", {
          method: "GET",
          credentials: 'include',
          headers,
        });

        if (res.status === 401) {
          navigate("/login");
          return;
        }

        if (!res.ok) {
          throw new Error(`Failed to fetch user data: ${res.status}`);
        }

        const data = await res.json();
        const user = data.user || data;
        const name =
          (typeof user === "string" ? user : null) ||
          user?.fullName ||
          user?.user ||
          user?.username ||
          user?.name ||
          data.username;
        const email = user?.email;
        const sharedCount =
          typeof user?.shared_with_me === "number"
            ? user.shared_with_me
            : 0;

        if (name) {
          setUserName(name);
          localStorage.setItem("user_name", name);
        }
        if (email) {
          localStorage.setItem("user_email", email);
        }
        setSharedWithMeCount(sharedCount);
      } catch (err) {
        console.error(err);
      }
    };
    getResponse();
  }, [navigate]);

  const storageUsed = files.reduce((acc, file) => acc + (file.size_bytes || 0), 0);
  const usedPercentage = Math.min(
    Math.round((storageUsed / STORAGE_QUOTA) * 100),
    100,
  );

  async function handleUpload(file: File) {
    try {
      await uploadPublicFile(file);
      addFile(file);
      await fetchDashboardFiles();
      return { success: true };
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : t("files.uploadError", "Upload failed");
      return { success: false, error: message };
    }
  }

  const stats = [
    {
      title: t("dashboard.myFiles") || "Total Files",
      value: totalFilesCount,
      icon: <FolderOpen size={24} />,
      bg: "bg-blue-light",
    },
    {
      title: t("dashboard.storage") || "Storage Used",
      value: formatFileSize(storageUsed),
      icon: <HardDrive size={24} />,
      bg: "bg-purple-light",
    },
    {
      title: t("dashboard.sharedWithMe") || "Shared Items",
      value: sharedWithMeCount,
      icon: <Users size={24} />,
      bg: "bg-emerald-light",
    },
  ];

  return (
    <div className="dashboard-page">
      <header className="dashboard-header">
        <h1>{t("dashboard.welcome", { name: userName })}</h1>
        <p className="dashboard-subtitle">{t("dashboard.description")}</p>
      </header>

      {/* Overview Stat Cards */}
      <div className="stats-grid">
        {stats.map((stat, i) => (
          <div key={i} className="stat-card">
            <div className={`stat-icon-wrapper ${stat.bg}`}>{stat.icon}</div>
            <div className="stat-content">
              <span className="stat-title">{stat.title}</span>
              <h3 className="stat-value">{stat.value}</h3>
            </div>
          </div>
        ))}
      </div>

      {/* Main Grid: Upload & Right Col */}
      <div className="dashboard-main-grid">
        {/* Left Col: Upload */}
        <div className="dashboard-left-col">
          <Card>
            <h2>{t("files.uploadTitle")}</h2>
            <FileUpload onUpload={handleUpload} />
          </Card>
        </div>

        {/* Right Col: Quick Actions + Storage Overview */}
        <div className="dashboard-right-col">
          {/* Quick Actions */}
          <div className="quick-actions-card">
            <div className="quick-actions-header">
              <h3 className="quick-actions-title">
                {t("dashboard.quickActions")}
              </h3>
              <p className="quick-actions-desc">
                {t("dashboard.quickActionsDescription")}
              </p>
            </div>

            <div className="quick-actions-list">
              <Link to="/files" className="quick-action-item">
                <div className="quick-action-icon-wrap bg-blue-light">
                  <FolderOpen size={18} className="text-blue" />
                </div>
                <div className="quick-action-text">
                  <span className="quick-action-name">
                    {t("dashboard.myFiles") || "My Files"}
                  </span>
                  <span className="quick-action-sub">
                    {t("dashboard.manageFilesDesc") || "Browse and manage your uploads"}
                  </span>
                </div>
                <ArrowRight size={16} className="quick-action-arrow" />
              </Link>

              <Link to="/shared" className="quick-action-item">
                <div className="quick-action-icon-wrap bg-emerald-light">
                  <Share2 size={18} className="text-emerald" />
                </div>
                <div className="quick-action-text">
                  <span className="quick-action-name">
                    {t("dashboard.sharedWithMe") || "Shared With Me"}
                  </span>
                  <span className="quick-action-sub">
                    {t("dashboard.sharedDesc") || "Inspect active team shares"}
                  </span>
                </div>
                <ArrowRight size={16} className="quick-action-arrow" />
              </Link>
            </div>
          </div>

          {/* Storage Overview */}
          <div className="storage-overview-card">
            <h3 className="storage-overview-title">
              {t("dashboard.storageOverview")}
            </h3>

            {/* Ring */}
            <div className="storage-ring-wrapper">
              <svg className="storage-ring-svg" viewBox="0 0 120 120">
                {/* Background track */}
                <circle
                  cx="60"
                  cy="60"
                  r="46"
                  fill="none"
                  stroke="var(--border)"
                  strokeWidth="9"
                />
                {/* Used arc */}
                <circle
                  cx="60"
                  cy="60"
                  r="46"
                  fill="none"
                  stroke="url(#storageGrad)"
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray={`${2 * Math.PI * 46}`}
                  strokeDashoffset={`${2 * Math.PI * 46 * (1 - usedPercentage / 100)}`}
                  transform="rotate(-90 60 60)"
                  className="storage-ring-arc"
                />
                <defs>
                  <linearGradient id="storageGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#6366f1" />
                    <stop offset="100%" stopColor="#a855f7" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="storage-ring-center">
                <span className="storage-big-num">{usedPercentage}%</span>
                <span className="storage-sub-text">{t("dashboard.used") || "Used"}</span>
              </div>
            </div>

            <p className="storage-details-text">
              {formatFileSize(storageUsed)}{" "}
              <span className="storage-details-muted">
                / {formatFileSize(STORAGE_QUOTA)}
              </span>
            </p>


          </div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;