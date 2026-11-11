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

function getFileIconClass(type: string): string {
  if (type.startsWith("image/")) return "file-icon-image";
  if (type.startsWith("video/")) return "file-icon-video";
  if (
    type.startsWith("application/pdf") ||
    type.startsWith("application/msword") ||
    type.startsWith("application/vnd.") ||
    type.startsWith("text/")
  )
    return "file-icon-doc";
  return "file-icon-other";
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
  const uploadedAt = apiFile?.created_at
    ? new Date(apiFile.created_at)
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
    <div className="file-card-menu-wrapper" ref={menuRef}>
      <button
        type="button"
        className="file-card-menu-trigger"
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
        <div className="file-card-dropdown" role="menu">
          {onInfo && (
            <button
              type="button"
              className="file-card-dropdown-item"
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
              className="file-card-dropdown-item"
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
              className="file-card-dropdown-item"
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
              className="file-card-dropdown-item"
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
              className="file-card-dropdown-item"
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
              className="file-card-dropdown-item file-card-dropdown-delete"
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
      <tr className="file-list-row">
        <td className="file-list-cell file-list-name-cell">
          <div className={`file-icon-badge ${getFileIconClass(fileType)}`}>
            {getFileIcon(fileType)}
          </div>
          <span className="file-list-name" title={fileName}>
            {fileName}
          </span>
        </td>
        <td className="file-list-cell file-list-owner">
          {owner}
        </td>
        <td className="file-list-cell file-list-size">
          {formatFileSize(fileSize)}
        </td>
        <td className="file-list-cell file-list-date">
          {formatRelativeDate(uploadedAt, t)}
        </td>
        <td className="file-list-cell file-list-actions">
          {actionsMenu}
        </td>
      </tr>
    );
  }

  return (
    <article
      className="file-card"
      aria-labelledby={`file-${fileId}`}
    >
      <div className="file-card-header">
        <div className={`file-icon-badge file-icon-badge-lg ${getFileIconClass(fileType)}`}>
          {getFileIcon(fileType)}
        </div>
        {actionsMenu}
      </div>

      <h3 id={`file-${fileId}`} className="file-card-title" title={fileName}>
        {fileName}
      </h3>

      <div className="file-card-meta-row">
        <span className="file-card-meta">{formatFileSize(fileSize)}</span>
        <span className="file-card-meta-dot">·</span>
        <span className="file-card-meta">
          {formatRelativeDate(uploadedAt, t)}
        </span>
      </div>
    </article>
  );
}

export default FileCard;