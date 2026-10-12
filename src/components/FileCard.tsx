import { useState, useRef, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { formatFileSize } from "../utils/fileSize";

type FileCardProps = {
  file: File;
  onDelete?: () => void;
  onDownload?: () => void;
  onShare?: () => void;
};

function FileCard({
  file,
  onDelete,
  onDownload,
  onShare,
}: FileCardProps) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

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

  const hasActions = Boolean(onDownload || onShare || onDelete);

  return (
    <article className="file-card" aria-labelledby={`file-${file.name}`}>
      <div className="file-card-header">
        <h3 id={`file-${file.name}`} className="file-card-title">
          {file.name}
        </h3>

        {hasActions && (
          <div className="file-card-menu-wrapper" ref={menuRef}>
            <button
              type="button"
              className="file-card-menu-trigger"
              onClick={() => setIsOpen((prev) => !prev)}
              aria-label={t("common.actions", "Actions")}
              aria-haspopup="true"
              aria-expanded={isOpen}
            >
              ⋯
            </button>

            {isOpen && (
              <div className="file-card-dropdown" role="menu">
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
                    {t("common.download")}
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
                    {t("common.share")}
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
                    {t("common.delete")}
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      <p className="file-card-meta">
        {t("files.fileSize", {
          size: formatFileSize(file.size),
        })}
      </p>

      <p className="file-card-meta">
        {t("files.fileType", {
          type: file.type || t("files.unknownType"),
        })}
      </p>
    </article>
  );
}

export default FileCard;