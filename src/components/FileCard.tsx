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
} from "lucide-react";
import { formatFileSize } from "../utils/fileSize";
import type { StoredFile } from "../types/files";

type FileCardProps = {
  storedFile?: StoredFile;
  file?: File;
  onDelete?: () => void;
  onDownload?: () => void;
  onShare?: () => void;
  onPreview?: () => void;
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

function formatRelativeDate(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: date.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
  });
}

function FileCard({
  storedFile,
  file: legacyFile,
  onDelete,
  onDownload,
  onShare,
  onPreview,
  variant = "grid",
}: FileCardProps) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const file = storedFile?.file ?? (legacyFile as File);
  const fileId = storedFile?.id ?? (file?.name ? `file-${file.name}` : "file");
  const owner = storedFile?.owner ?? t("common.me", "Me");
  const uploadedAt = storedFile?.uploadedAt ?? (file?.lastModified ? new Date(file.lastModified) : new Date());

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

  const hasActions = Boolean(onDownload || onShare || onDelete || onPreview);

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
              <span>{t("common.download")}</span>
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
              <span>{t("common.share")}</span>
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
              <span>{t("common.delete")}</span>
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
          <div className={`file-icon-badge ${getFileIconClass(file.type)}`}>
            {getFileIcon(file.type)}
          </div>
          <span className="file-list-name" title={file.name}>
            {file.name}
          </span>
        </td>
        <td className="file-list-cell file-list-owner">
          {owner}
        </td>
        <td className="file-list-cell file-list-size">
          {formatFileSize(file.size)}
        </td>
        <td className="file-list-cell file-list-date">
          {formatRelativeDate(uploadedAt)}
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
        <div className={`file-icon-badge file-icon-badge-lg ${getFileIconClass(file.type)}`}>
          {getFileIcon(file.type)}
        </div>
        {actionsMenu}
      </div>

      <h3 id={`file-${fileId}`} className="file-card-title" title={file.name}>
        {file.name}
      </h3>

      <div className="file-card-meta-row">
        <span className="file-card-meta">{formatFileSize(file.size)}</span>
        <span className="file-card-meta-dot">·</span>
        <span className="file-card-meta">
          {formatRelativeDate(uploadedAt)}
        </span>
      </div>
    </article>
  );
}

export default FileCard;