import { useState, useRef, useEffect } from "react";
import { useTranslation } from "react-i18next";
import {
  FileText,
  Image,
  Video,
  File as FileIcon,
  MoreVertical,
  Download,
  Share2,
  Trash2,
  Eye,
  Edit2,
  Info,
} from "lucide-react";
import { formatFileSize } from "../utils/fileSize";
import type { StoredFile, ApiFile } from "../types/files";

type FileCardProps = {
  apiFile?: ApiFile;
  storedFile?: StoredFile;
  file?: File;
  onDelete?: () => void;
  onDownload?: () => void;
  onShare?: () => void;
  onPreview?: () => void;
  onRename?: () => void;
  onInfo?: () => void;
  variant?: "grid" | "list";
};

function getFileIcon(type: string) {
  if (type.startsWith("image/")) return <Image size={24} />;
  if (type.startsWith("video/")) return <Video size={24} />;
  if (
    type.startsWith("application/pdf") ||
    type.startsWith("application/msword") ||
    type.startsWith("application/vnd.") ||
    type.startsWith("text/")
  )
    return <FileText size={24} />;
  return <FileIcon size={24} />;
}

function getFileIconBg(type: string): string {
  if (type.startsWith("image/")) return "bg-[rgba(59,130,246,0.1)] text-[#3b82f6]";
  if (type.startsWith("video/")) return "bg-[rgba(168,85,247,0.1)] text-[#a855f7]";
  if (
    type.startsWith("application/pdf") ||
    type.startsWith("application/msword") ||
    type.startsWith("application/vnd.") ||
    type.startsWith("text/")
  )
    return "bg-[rgba(249,115,22,0.1)] text-[#f97316]";
  return "bg-[rgba(107,114,128,0.1)] text-[#6b7280]";
}

function formatRelativeDate(date: Date, t?: (key: string, options?: Record<string, unknown>) => string): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return t ? t("time.justNow") : "Just now";
  if (diffMins < 60) return t ? t("time.minutesAgo", { count: diffMins }) : `${diffMins}m ago`;
  if (diffHours < 24) return t ? t("time.hoursAgo", { count: diffHours }) : `${diffHours}h ago`;
  if (diffDays < 7) return t ? t("time.daysAgo", { count: diffDays }) : `${diffDays}d ago`;
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: date.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
  });
}

function FileCard({
  apiFile,
  storedFile,
  file: legacyFile,
  onDelete,
  onDownload,
  onShare,
  onPreview,
  onRename,
  onInfo,
  variant = "grid",
}: FileCardProps) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const file = storedFile?.file ?? (legacyFile as File | undefined);
  const fileName = apiFile?.filename ?? file?.name ?? "file";
  const fileType = apiFile?.mime_type ?? file?.type ?? "";
  const fileSize = apiFile?.size_bytes ?? file?.size ?? 0;
  const fileId = String(apiFile?.id ?? storedFile?.id ?? fileName);
  const owner = storedFile?.owner ?? t("common.me", "Me");
  const createdRaw = apiFile?.created_at || apiFile?.createdAt;
  const uploadedAt = createdRaw
    ? new Date(createdRaw)
    : storedFile?.uploadedAt ?? (file?.lastModified ? new Date(file.lastModified) : new Date());

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleKeyDown);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const hasActions = Boolean(onInfo || onRename || onDownload || onShare || onDelete || onPreview);

  const actionsMenu = hasActions ? (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        className="inline-flex items-center justify-center w-7 h-7 rounded-sm bg-transparent border-none text-text-muted cursor-pointer transition-colors duration-150 hover:bg-bg hover:text-text"
        onClick={(e) => {
          e.stopPropagation();
          setIsOpen((prev) => !prev);
        }}
        aria-label={t("common.actions", "Actions")}
        aria-haspopup="true"
        aria-expanded={isOpen}
      >
        <MoreVertical size={16} />
      </button>

      {isOpen && (
        <div className="absolute right-0 rtl:right-auto rtl:left-0 top-full mt-1 min-w-[160px] bg-surface border border-border rounded-sm shadow-md z-50 py-1 animate-[dropdownFadeIn_120ms_ease-out]" role="menu">
          {onInfo && (
            <button
              type="button"
              className="flex items-center gap-2.5 w-full px-3 py-2 text-sm text-text bg-transparent border-none cursor-pointer transition-colors duration-150 hover:bg-bg"
              role="menuitem"
              onClick={() => {
                setIsOpen(false);
                onInfo();
              }}
            >
              <Info size={14} />
              <span>{t("common.info", "Details")}</span>
            </button>
          )}

          {onRename && (
            <button
              type="button"
              className="flex items-center gap-2.5 w-full px-3 py-2 text-sm text-text bg-transparent border-none cursor-pointer transition-colors duration-150 hover:bg-bg"
              role="menuitem"
              onClick={() => {
                setIsOpen(false);
                onRename();
              }}
            >
              <Edit2 size={14} />
              <span>{t("common.rename", "Rename")}</span>
            </button>
          )}

          {onPreview && (
            <button
              type="button"
              className="flex items-center gap-2.5 w-full px-3 py-2 text-sm text-text bg-transparent border-none cursor-pointer transition-colors duration-150 hover:bg-bg"
              role="menuitem"
              onClick={() => {
                setIsOpen(false);
                onPreview();
              }}
            >
              <Eye size={14} />
              <span>{t("files.preview", "Preview")}</span>
            </button>
          )}

          {onDownload && (
            <button
              type="button"
              className="flex items-center gap-2.5 w-full px-3 py-2 text-sm text-text bg-transparent border-none cursor-pointer transition-colors duration-150 hover:bg-bg"
              role="menuitem"
              onClick={() => {
                setIsOpen(false);
                onDownload();
              }}
            >
              <Download size={14} />
              <span>{t("common.download", "Download")}</span>
            </button>
          )}

          {onShare && (
            <button
              type="button"
              className="flex items-center gap-2.5 w-full px-3 py-2 text-sm text-text bg-transparent border-none cursor-pointer transition-colors duration-150 hover:bg-bg"
              role="menuitem"
              onClick={() => {
                setIsOpen(false);
                onShare();
              }}
            >
              <Share2 size={14} />
              <span>{t("common.share", "Share")}</span>
            </button>
          )}

          {onDelete && (
            <button
              type="button"
              className="flex items-center gap-2.5 w-full px-3 py-2 text-sm text-danger bg-transparent border-none cursor-pointer transition-colors duration-150 hover:bg-[rgba(185,28,28,0.06)]"
              role="menuitem"
              onClick={() => {
                setIsOpen(false);
                onDelete();
              }}
            >
              <Trash2 size={14} />
              <span>{t("common.delete", "Delete")}</span>
            </button>
          )}
        </div>
      )}
    </div>
  ) : null;

  if (variant === "list") {
    return (
      <tr className="border-b border-border transition-colors duration-150 hover:bg-bg/60">
        <td className="px-3 py-2.5 flex items-center gap-3">
          <div className={`flex items-center justify-center w-8 h-8 rounded-md shrink-0 ${getFileIconBg(fileType)}`}>
            {getFileIcon(fileType)}
          </div>
          <span className="text-sm font-medium text-text truncate max-w-[200px]" title={fileName}>
            {fileName}
          </span>
        </td>
        <td className="px-3 py-2.5 text-sm text-text-muted">
          {owner}
        </td>
        <td className="px-3 py-2.5 text-sm text-text-muted">
          {formatFileSize(fileSize)}
        </td>
        <td className="px-3 py-2.5 text-sm text-text-muted">
          {formatRelativeDate(uploadedAt, t)}
        </td>
        <td className="px-3 py-2.5 text-right">
          {actionsMenu}
        </td>
      </tr>
    );
  }

  return (
    <article
      className="bg-surface border border-border rounded-lg p-4 transition-all duration-200 hover:shadow-md hover:border-text-muted/30"
      aria-labelledby={`file-${fileId}`}
    >
      <div className="flex items-start justify-between mb-3">
        <div className={`flex items-center justify-center w-10 h-10 rounded-lg shrink-0 ${getFileIconBg(fileType)}`}>
          {getFileIcon(fileType)}
        </div>
        {actionsMenu}
      </div>

      <h3 id={`file-${fileId}`} className="m-0 mb-1.5 text-sm font-semibold text-text truncate" title={fileName}>
        {fileName}
      </h3>

      <div className="flex items-center gap-1.5 text-xs text-text-muted">
        <span>{formatFileSize(fileSize)}</span>
        <span>·</span>
        <span>
          {formatRelativeDate(uploadedAt, t)}
        </span>
      </div>
    </article>
  );
}

export default FileCard;
