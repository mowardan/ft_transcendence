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
      bg: "bg-[rgba(59,130,246,0.1)]",
      color: "text-[#3b82f6]",
    },
    {
      title: t("dashboard.storage") || "Storage Used",
      value: <span dir="ltr">{formatFileSize(storageUsed)}</span>,
      icon: <HardDrive size={24} />,
      bg: "bg-[rgba(168,85,247,0.1)]",  
      color: "text-[#a855f7]",
    },
    {
      title: t("dashboard.sharedWithMe") || "Shared Items",
      value: sharedWithMeCount,
      icon: <Users size={24} />,
      bg: "bg-[rgba(16,185,129,0.1)]",
      color: "text-[#10b981]",
    },
  ];

  return (
    <div className="animate-[fadeIn_300ms_ease-out]">
      <header className="mb-6">
        <h1 className="m-0 text-[var(--font-size-xl)] font-bold text-text">{t("dashboard.welcome", { name: userName })}</h1>
        <p className="mt-1 text-sm text-text-muted">{t("dashboard.description")}</p>
      </header>

      {/* Overview Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        {stats.map((stat, i) => (
          <div key={i} className="flex items-center gap-3 bg-surface border border-border rounded-lg p-4">
            <div className={`flex items-center justify-center w-10 h-10 rounded-lg ${stat.bg} ${stat.color}`}>{stat.icon}</div>
            <div className="flex flex-col">
              <span className="text-xs text-text-muted">{stat.title}</span>
              <h3 className="m-0 text-lg font-bold text-text">{stat.value}</h3>
            </div>
          </div>
        ))}
      </div>

      {/* Main Grid: Upload & Right Col */}
      <div className="grid grid-cols-1 md:grid-cols-[1fr_1fr] gap-5 items-start">
        {/* Left Col: Upload */}
        <div className="dashboard-left-col">
          <Card>
            <h2 className="mt-0 mb-1 text-[1.05rem] font-bold text-text">{t("files.uploadTitle")}</h2>
            <FileUpload onUpload={handleUpload} />
          </Card>
        </div>

        {/* Right Col: Quick Actions + Storage Overview */}
        <div className="flex flex-col gap-5">
          {/* Quick Actions */}
          <div className="bg-surface border border-border rounded-lg p-4">
            <div className="mb-3">
              <h3 className="m-0 text-sm font-bold text-text">
                {t("dashboard.quickActions")}
              </h3>
              <p className="m-0 mt-0.5 text-xs text-text-muted">
                {t("dashboard.quickActionsDescription")}
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <Link to="/files" className="quick-action-item flex items-center gap-3 p-3 rounded-sm bg-bg/50 border border-transparent transition-all duration-200 hover:border-border hover:bg-bg no-underline">
                <div className="quick-action-icon-wrap flex items-center justify-center w-9 h-9 rounded-lg bg-[rgba(59,130,246,0.1)] transition-transform duration-200">
                  <FolderOpen size={18} className="text-[#3b82f6]" />
                </div>
                <div className="flex flex-col flex-1 min-w-0">
                  <span className="text-sm font-medium text-text">
                    {t("dashboard.myFiles") || "My Files"}
                  </span>
                  <span className="text-xs text-text-muted">
                    {t("dashboard.manageFilesDesc") || "Browse and manage your uploads"}
                  </span>
                </div>
                <ArrowRight size={16} className="quick-action-arrow text-text-muted transition-all duration-200 rtl:rotate-180" />
              </Link>

              <Link to="/shared" className="quick-action-item flex items-center gap-3 p-3 rounded-sm bg-bg/50 border border-transparent transition-all duration-200 hover:border-border hover:bg-bg no-underline">
                <div className="quick-action-icon-wrap flex items-center justify-center w-9 h-9 rounded-lg bg-[rgba(16,185,129,0.1)] transition-transform duration-200">
                  <Share2 size={18} className="text-[#10b981]" />
                </div>
                <div className="flex flex-col flex-1 min-w-0">
                  <span className="text-sm font-medium text-text">
                    {t("dashboard.sharedWithMe") || "Shared With Me"}
                  </span>
                  <span className="text-xs text-text-muted">
                    {t("dashboard.sharedDesc") || "Inspect active team shares"}
                  </span>
                </div>
                <ArrowRight size={16} className="quick-action-arrow text-text-muted transition-all duration-200 rtl:rotate-180" />
              </Link>
            </div>
          </div>

          {/* Storage Overview */}
          <div className="bg-surface border border-border rounded-lg p-4">
            <h3 className="m-0 text-sm font-bold text-text mb-4">
              {t("dashboard.storageOverview")}
            </h3>

            {/* Ring */}
            <div className="relative flex items-center justify-center mx-auto w-[120px] h-[120px] mb-3">
              <svg className="w-full h-full" viewBox="0 0 120 120">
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
                  className="transition-[stroke-dashoffset] duration-500 ease-out"
                />
                <defs>
                  <linearGradient id="storageGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#6366f1" />
                    <stop offset="100%" stopColor="#a855f7" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xl font-bold text-text">{usedPercentage}%</span>
                <span className="text-xs text-text-muted">{t("dashboard.used") || "Used"}</span>
              </div>
            </div>

            <p dir="ltr" className="text-center text-sm font-semibold text-text">
              {formatFileSize(storageUsed)}{" "}
              <span className="font-normal text-text-muted">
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
