import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Search,
  Upload,
  LayoutGrid,
  List,
  ArrowUpDown,
  FolderOpen,
  AlertCircle,
} from "lucide-react";

import FileCard from "../components/FileCard";
import FileUpload from "../components/FileUpload";
import Modal from "../components/Modal";
import { Button } from "../components/Button";
import { useFiles } from "../hooks/useFiles";
import { formatFileSize } from "../utils/fileSize";
import type { FileCategory, SortField, SharePermission } from "../types/files";

const CATEGORIES: { key: FileCategory; labelKey: string }[] = [
  { key: "all", labelKey: "files.categoryAll" },
  { key: "documents", labelKey: "files.categoryDocuments" },
  { key: "images", labelKey: "files.categoryImages" },
  { key: "videos", labelKey: "files.categoryVideos" },
];

const SORT_OPTIONS: { key: SortField; labelKey: string }[] = [
  { key: "date", labelKey: "files.sortDate" },
  { key: "name", labelKey: "files.sortName" },
  { key: "size", labelKey: "files.sortSize" },
];

function Files() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch("/api/auth/me", {
          method: "GET",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
        });
        if (res.status === 401) {
          localStorage.removeItem("auth_token");
          localStorage.removeItem("is_authenticated");
          navigate("/login");
        }
      } catch (err) {
        console.error("Auth check error in Files:", err);
      }
    };
    checkAuth();
  }, [navigate]);
  const {
    files,
    allFiles,
    searchQuery,
    setSearchQuery,
    category,
    setCategory,
    sortField,
    setSortField,
    sortDirection,
    toggleSortDirection,
    viewMode,
    setViewMode,
    isLoading,
    error,
    addFile,
    removeFile,
  } = useFiles();

  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [targetFileId, setTargetFileId] = useState<string | null>(null);
  const [shareEmail, setShareEmail] = useState("");
  const [sharePermission, setSharePermission] = useState<SharePermission>("view");
  const [shareError, setShareError] = useState<string | null>(null);
  const [shareSuccess, setShareSuccess] = useState(false);

  const targetFile = targetFileId
    ? files.find((f) => f.id === targetFileId) ?? allFiles.find((f) => f.id === targetFileId)
    : null;

  async function handleUpload(file: File) {
    addFile(file);
    return { success: true };
  }

  function handleUploadSuccess() {
    setTimeout(() => {
      setShowUploadModal(false);
    }, 2000);
  }

  function handleDownload(id: string) {
    const stored = allFiles.find((f) => f.id === id);
    if (!stored) return;
    const url = URL.createObjectURL(stored.file);
    const a = document.createElement("a");
    a.href = url;
    a.download = stored.file.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function handlePreview(id: string) {
    const stored = allFiles.find((f) => f.id === id);
    if (!stored) return;
    const url = URL.createObjectURL(stored.file);
    window.open(url, "_blank");
  }

  function handleDeleteConfirm() {
    if (targetFileId) {
      removeFile(targetFileId);
    }
    setShowDeleteModal(false);
    setTargetFileId(null);
  }

  function handleShareSubmit() {
    setShareError(null);
    if (!shareEmail.trim()) {
      setShareError(t("files.shareEmailRequired", "Please enter an email address."));
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(shareEmail.trim())) {
      setShareError(t("files.shareEmailInvalid", "Please enter a valid email address."));
      return;
    }
    // In a real app this would call an API
    setShareSuccess(true);
    setTimeout(() => {
      setShowShareModal(false);
      setShareEmail("");
      setSharePermission("view");
      setShareSuccess(false);
      setTargetFileId(null);
    }, 2000);
  }

  const hasSearchOrFilter = searchQuery.trim() !== "" || category !== "all";

  return (
    <div className="files-page">
      {/* Header */}
      <header className="files-page-header">
        <div className="files-page-header-text">
          <h1 className="files-page-title">{t("files.title")}</h1>
          <p className="files-page-subtitle">
            {t("files.subtitle", "Manage and organize your files in one place.")}
          </p>
        </div>
        <Button
          variant="primary"
          size="md"
          onClick={() => setShowUploadModal(true)}
          className="files-upload-btn"
        >
          <Upload size={16} />
          <span>{t("files.uploadFile", "Upload File")}</span>
        </Button>
      </header>

      {/* Toolbar */}
      <div className="files-toolbar">
        {/* Search */}
        <div className="files-search-wrapper">
          <Search size={16} className="files-search-icon" />
          <input
            type="text"
            className="files-search-input"
            placeholder={t("files.searchPlaceholder", "Search files...")}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label={t("files.searchPlaceholder", "Search files...")}
          />
        </div>

        {/* Categories */}
        <div className="files-categories">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.key}
              type="button"
              className={`files-category-btn ${category === cat.key ? "active" : ""}`}
              onClick={() => setCategory(cat.key)}
            >
              {t(cat.labelKey)}
            </button>
          ))}
        </div>

        {/* Right side controls */}
        <div className="files-toolbar-right">
          {/* Sort */}
          <select
            className="files-sort-select"
            value={sortField}
            onChange={(e) => setSortField(e.target.value as SortField)}
            aria-label={t("files.sortBy", "Sort by")}
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.key} value={opt.key}>
                {t(opt.labelKey)}
              </option>
            ))}
          </select>

          <button
            type="button"
            className="files-sort-dir-btn"
            onClick={toggleSortDirection}
            aria-label={
              sortDirection === "asc"
                ? t("files.sortAsc", "Ascending")
                : t("files.sortDesc", "Descending")
            }
            title={
              sortDirection === "asc"
                ? t("files.sortAsc", "Ascending")
                : t("files.sortDesc", "Descending")
            }
          >
            <ArrowUpDown size={16} />
            <span className="files-sort-dir-label">
              {sortDirection === "asc" ? "↑" : "↓"}
            </span>
          </button>

          {/* View toggle */}
          <div className="files-view-toggle">
            <button
              type="button"
              className={`files-view-btn ${viewMode === "grid" ? "active" : ""}`}
              onClick={() => setViewMode("grid")}
              aria-label={t("files.gridView", "Grid view")}
            >
              <LayoutGrid size={16} />
            </button>
            <button
              type="button"
              className={`files-view-btn ${viewMode === "list" ? "active" : ""}`}
              onClick={() => setViewMode("list")}
              aria-label={t("files.listView", "List view")}
            >
              <List size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="files-error-banner">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* Loading */}
      {isLoading && (
        <div className="files-loading" role="status" aria-live="polite">
          <div className="files-loading-spinner" />
          <span>{t("common.loading")}</span>
        </div>
      )}

      {/* Content */}
      {!isLoading && !error && (
        <>
          {allFiles.length === 0 ? (
            /* Empty state — no files at all */
            <div className="files-empty-state">
              <div className="files-empty-icon">
                <FolderOpen size={48} />
              </div>
              <h3 className="files-empty-title">
                {t("files.emptyTitle", "No files yet")}
              </h3>
              <p className="files-empty-desc">
                {t("files.emptyDesc", "Upload your first file to get started.")}
              </p>
              <Button
                variant="primary"
                size="md"
                onClick={() => setShowUploadModal(true)}
              >
                <Upload size={16} />
                <span>{t("files.uploadFile", "Upload File")}</span>
              </Button>
            </div>
          ) : files.length === 0 && hasSearchOrFilter ? (
            /* No results state */
            <div className="files-empty-state">
              <div className="files-empty-icon">
                <Search size={48} />
              </div>
              <h3 className="files-empty-title">
                {t("files.noResults", "No files found")}
              </h3>
              <p className="files-empty-desc">
                {t("files.noResultsDesc", "Try adjusting your search or filters.")}
              </p>
            </div>
          ) : viewMode === "grid" ? (
            /* Grid view */
            <div className="files-grid">
              {files.map((storedFile) => (
                <FileCard
                  key={storedFile.id}
                  storedFile={storedFile}
                  variant="grid"
                  onPreview={() => handlePreview(storedFile.id)}
                  onDownload={() => handleDownload(storedFile.id)}
                  onShare={() => {
                    setTargetFileId(storedFile.id);
                    setShareEmail("");
                    setSharePermission("view");
                    setShareError(null);
                    setShareSuccess(false);
                    setShowShareModal(true);
                  }}
                  onDelete={() => {
                    setTargetFileId(storedFile.id);
                    setShowDeleteModal(true);
                  }}
                />
              ))}
            </div>
          ) : (
            /* List view */
            <div className="files-list-wrapper">
              <table className="files-list-table">
                <thead>
                  <tr>
                    <th>{t("files.colName", "Name")}</th>
                    <th>{t("files.colOwner", "Owner")}</th>
                    <th>{t("files.colSize", "Size")}</th>
                    <th>{t("files.colModified", "Modified")}</th>
                    <th>{t("common.actions")}</th>
                  </tr>
                </thead>
                <tbody>
                  {files.map((storedFile) => (
                    <FileCard
                      key={storedFile.id}
                      storedFile={storedFile}
                      variant="list"
                      onPreview={() => handlePreview(storedFile.id)}
                      onDownload={() => handleDownload(storedFile.id)}
                      onShare={() => {
                        setTargetFileId(storedFile.id);
                        setShareEmail("");
                        setSharePermission("view");
                        setShareError(null);
                        setShareSuccess(false);
                        setShowShareModal(true);
                      }}
                      onDelete={() => {
                        setTargetFileId(storedFile.id);
                        setShowDeleteModal(true);
                      }}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* File count */}
          {allFiles.length > 0 && (
            <p className="files-count">
              {t("files.showingCount", "{{count}} file(s)", {
                count: files.length,
              })}
              {hasSearchOrFilter && files.length !== allFiles.length && (
                <span className="files-count-total">
                  {" "}
                  {t("files.ofTotal", "of {{total}}", {
                    total: allFiles.length,
                  })}
                </span>
              )}
              {" · "}
              {formatFileSize(
                files.reduce((sum, f) => sum + f.file.size, 0)
              )}
            </p>
          )}
        </>
      )}

      {/* Upload Modal */}
      {showUploadModal && (
        <Modal
          title={t("files.uploadTitle")}
          onClose={() => setShowUploadModal(false)}
        >
          <FileUpload
            onUpload={async (file) => {
              const result = await handleUpload(file);
              if (result.success) {
                handleUploadSuccess();
              }
              return result;
            }}
          />
        </Modal>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <Modal
          title={t("files.deleteTitle")}
          onClose={() => {
            setShowDeleteModal(false);
            setTargetFileId(null);
          }}
        >
          <p className="modal-message">
            {targetFile
              ? t("files.deleteMessage", { name: targetFile.file.name })
              : t("files.deleteMessageGeneric")}
          </p>
          <div className="modal-actions">
            <button
              type="button"
              className="modal-btn-cancel"
              onClick={() => {
                setShowDeleteModal(false);
                setTargetFileId(null);
              }}
            >
              {t("common.cancel")}
            </button>
            <button
              type="button"
              className="modal-btn-danger"
              onClick={handleDeleteConfirm}
            >
              {t("common.delete")}
            </button>
          </div>
        </Modal>
      )}

      {/* Share Modal */}
      {showShareModal && (
        <Modal
          title={t("files.shareTitle", "Share File")}
          onClose={() => {
            setShowShareModal(false);
            setTargetFileId(null);
          }}
        >
          {shareSuccess ? (
            <div className="share-success-msg">
              <p>{t("files.shareSuccess", "File shared successfully!")}</p>
            </div>
          ) : (
            <>
              {targetFile && (
                <p className="share-file-name">
                  {targetFile.file.name}
                </p>
              )}
              <div className="share-form">
                <div className="share-field">
                  <label htmlFor="share-email">{t("auth.email", "Email")}</label>
                  <input
                    id="share-email"
                    type="email"
                    value={shareEmail}
                    onChange={(e) => setShareEmail(e.target.value)}
                    placeholder={t("files.shareEmailPlaceholder", "Enter email address")}
                    className="share-input"
                  />
                </div>
                <div className="share-field">
                  <label htmlFor="share-permission">
                    {t("files.sharePermission", "Permission")}
                  </label>
                  <select
                    id="share-permission"
                    value={sharePermission}
                    onChange={(e) =>
                      setSharePermission(e.target.value as SharePermission)
                    }
                    className="share-select"
                  >
                    <option value="view">{t("files.permissionView", "Can view")}</option>
                    <option value="edit">{t("files.permissionEdit", "Can edit")}</option>
                  </select>
                </div>
                {shareError && (
                  <p className="share-error">
                    <AlertCircle size={14} />
                    <span>{shareError}</span>
                  </p>
                )}
                <div className="modal-actions">
                  <button
                    type="button"
                    className="modal-btn-cancel"
                    onClick={() => {
                      setShowShareModal(false);
                      setTargetFileId(null);
                    }}
                  >
                    {t("common.cancel")}
                  </button>
                  <Button
                    variant="primary"
                    size="md"
                    onClick={handleShareSubmit}
                  >
                    {t("common.share")}
                  </Button>
                </div>
              </div>
            </>
          )}
        </Modal>
      )}
    </div>
  );
}

export default Files;
