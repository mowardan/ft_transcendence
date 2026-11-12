import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Search,
  Upload,
  ArrowUpDown,
  FolderOpen,
  AlertCircle,
} from "lucide-react";

import FileCard from "../components/FileCard";
import FileUpload from "../components/FileUpload";
import Modal from "../components/Modal";
import FilePreviewModal from "../components/FilePreviewModal";
import Input from "../components/Input";
import { Button } from "../components/Button";
import { useFiles } from "../hooks/useFiles";
import { formatFileSize } from "../utils/fileSize";
import type { FileCategory, SortField } from "../types/files";
import type { ApiFile } from "../types/files";
import {
  listPublicFiles,
  uploadPublicFile,
  updatePublicFilename,
  deletePublicFile,
  downloadPublicFile,
} from "../services/fileService";

const CATEGORIES: { key: FileCategory; labelKey: string }[] = [
  { key: "all", labelKey: "files.categoryAll" },
  { key: "documents", labelKey: "files.categoryDocuments" },
  { key: "images", labelKey: "files.categoryImages" },
  { key: "videos", labelKey: "files.categoryVideos" },
];

const SORT_OPTIONS: { key: SortField; backendKey: "created_at" | "filename" | "size_bytes"; labelKey: string }[] = [
  { key: "date", backendKey: "created_at", labelKey: "files.sortDate" },
  { key: "name", backendKey: "filename", labelKey: "files.sortName" },
  { key: "size", backendKey: "size_bytes", labelKey: "files.sortSize" },
];

function Files() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { allFiles, addFile } = useFiles();

  // File data state
  const [files, setFiles] = useState<ApiFile[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Filter, sort
  const [searchQuery, setSearchQuery] = useState("");
  const [category, setCategory] = useState<FileCategory>("all");
  const [sortField, setSortField] = useState<SortField>("date");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");

  // Pagination state
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  // Modals state
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showRenameModal, setShowRenameModal] = useState(false);
  const [previewTargetFile, setPreviewTargetFile] = useState<ApiFile | null>(null);

  const [targetFile, setTargetFile] = useState<ApiFile | null>(null);
  const [renameInput, setRenameInput] = useState("");
  const [isRenaming, setIsRenaming] = useState(false);
  const [renameError, setRenameError] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  // Auth check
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
        } else if (res.ok) {
          const data = await res.json().catch(() => null);
          const email = data?.user?.email || data?.email;
          if (email) {
            localStorage.setItem("user_email", email);
          }
          const id = data?.user?.id || data?.id;
          if (id) {
            localStorage.setItem("user_id", String(id));
          }
        }
      } catch (err) {
        console.error("Auth check error in Files:", err);
      }
    };
    checkAuth();
  }, [navigate]);

  // Map sort field to backend sort column
  const backendSortField =
    SORT_OPTIONS.find((opt) => opt.key === sortField)?.backendKey || "created_at";

  // reload file list
  const fetchFiles = useCallback(async () => {

    setIsLoading(true);
    setError(null);

    try {
      const res = await listPublicFiles({
        page,
        limit: 12,
        search: searchQuery.trim() || undefined,
        sort: backendSortField,
        order: sortDirection,
      });
      setFiles(res.files || []);
      if (res.pagination) {
        setTotalPages(res.pagination.totalPages || 1);
        setTotalItems(res.pagination.totalItems || 0);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load files from public API."
      );
    } finally {
      setIsLoading(false);
    }
  }, [page, searchQuery, backendSortField, sortDirection]);

  useEffect(() => {
    let ignore = false;

    listPublicFiles({
      page,
      limit: 12,
      search: searchQuery.trim() || undefined,
      sort: backendSortField,
      order: sortDirection,
    })
      .then((res) => {
        if (!ignore) {
          setFiles(res.files || []);
          if (res.pagination) {
            setTotalPages(res.pagination.totalPages || 1);
            setTotalItems(res.pagination.totalItems || 0);
          }
          setError(null);
        }
      })
      .catch((err) => {
        if (!ignore) {
          setError(
            err instanceof Error ? err.message : "Failed to load files from public API."
          );
        }
      });

    return () => {
      ignore = true;
    };
  }, [page, searchQuery, backendSortField, sortDirection]);

  // Upload file via POST /api/auth/files
  async function handleUpload(file: File) {
    try {
      await uploadPublicFile(file);
      addFile(file);
      fetchFiles();
      return { success: true };
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : t("files.uploadError", "Upload failed");
      return { success: false, error: message };
    }
  }

  function handleUploadSuccess() {
    setTimeout(() => {
      setShowUploadModal(false);
    }, 1500);
  }

  async function getFileBlobUrl(file: ApiFile): Promise<{ url: string; revoke: () => void }> {
    try {
      const blob = await downloadPublicFile(file.id);
      const typedBlob = new Blob([blob], { type: file.mime_type || "application/octet-stream" });
      const url = URL.createObjectURL(typedBlob);
      return { url, revoke: () => URL.revokeObjectURL(url) };
    } catch {
      const stored = allFiles.find((f) => f.file.name === file.filename);
      if (stored) {
        const url = URL.createObjectURL(stored.file);
        return { url, revoke: () => URL.revokeObjectURL(url) };
      }
      const fallback = new Blob(
        [`File: ${file.filename}\nType: ${file.mime_type}\nSize: ${formatFileSize(file.size_bytes)}`],
        { type: file.mime_type || "text/plain" }
      );
      const url = URL.createObjectURL(fallback);
      return { url, revoke: () => URL.revokeObjectURL(url) };
    }
  }

  function handlePreview(file: ApiFile) {
    setPreviewTargetFile(file);
  }

  async function handleDownload(file: ApiFile) {
    const { url, revoke } = await getFileBlobUrl(file);
    const a = document.createElement("a");
    a.href = url;
    a.download = file.filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(revoke, 1000);
  }

  // Rename file via PATCH /api/auth/files/:id
  function openRenameModal(file: ApiFile) {
    setTargetFile(file);
    setRenameInput(file.filename);
    setRenameError("");
    setShowRenameModal(true);
  }

  async function handleRenameConfirm(e: React.FormEvent) {
    e.preventDefault();
    if (!targetFile) return;

    const trimmed = renameInput.trim();
    if (!trimmed) {
      setRenameError("Filename cannot be empty.");
      return;
    }

    setIsRenaming(true);
    setRenameError("");

    try {
      await updatePublicFilename(targetFile.id, trimmed);
      setShowRenameModal(false);
      setTargetFile(null);
      fetchFiles();
    } catch (err) {
      setRenameError(
        err instanceof Error ? err.message : "Failed to rename file."
      );
    } finally {
      setIsRenaming(false);
    }
  }

  // Delete file via DELETE /api/auth/files/:id
  function openDeleteModal(file: ApiFile) {
    setTargetFile(file);
    setShowDeleteModal(true);
  }

  async function handleDeleteConfirm() {
    if (!targetFile) return;

    setIsDeleting(true);
    try {
      await deletePublicFile(targetFile.id);
      setShowDeleteModal(false);
      setTargetFile(null);
      fetchFiles();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete file."
      );
    } finally {
      setIsDeleting(false);
    }
  }

  // Filter files by category
  const filteredFiles = files.filter((f) => {
    if (category === "all") return true;
    const mime = f.mime_type.toLowerCase();
    if (category === "documents") {
      return (
        mime.includes("pdf") ||
        mime.includes("document") ||
        mime.includes("text")
      );
    }
    if (category === "images") {
      return mime.startsWith("image/");
    }
    if (category === "videos") {
      return mime.startsWith("video/");
    }
    return true;
  });

  const toggleSortDirection = () => {
    setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
  };

  const hasSearchOrFilter = searchQuery.trim() !== "" || category !== "all";

  return (
    <div className="files-page animate-fade-in">
      {/* Header */}
      <header className="files-page-header">
        <div className="files-page-header-text">
          <h1 className="files-page-title">{t("files.title", "My Files")}</h1>
          <p className="files-page-subtitle">
            {t("files.subtitle", "Manage and organize your files.")}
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
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            aria-label={t("files.searchPlaceholder", "Search files...")}
          />
        </div>

        {/* Bottom toolbar row: Categories on left, Sort on right */}
        <div className="files-toolbar-bottom">
          <div className="files-categories">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.key}
                type="button"
                className={`files-category-btn ${category === cat.key ? "active" : ""}`}
                onClick={() => {
                  setCategory(cat.key);
                  setPage(1);
                }}
              >
                {t(cat.labelKey)}
              </button>
            ))}
          </div>

          <div className="files-toolbar-right">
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
              title={sortDirection === "asc" ? "Ascending" : "Descending"}
            >
              <ArrowUpDown size={16} />
              <span className="files-sort-dir-label">
                {sortDirection === "asc" ? "↑" : "↓"}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="files-error-banner animate-fade-in">
          <AlertCircle size={18} />
          <span>{error}</span>
          <button
            type="button"
            className="ml-auto underline text-xs cursor-pointer"
            onClick={fetchFiles}
          >
            {t("common.retry") || "Retry"}
          </button>
        </div>
      )}

      {/* Loading State */}
      {isLoading && (
        <div className="files-loading" role="status" aria-live="polite">
          <div className="files-loading-spinner" />
          <span>{t("common.loading", "Loading files...")}</span>
        </div>
      )}

      {/* Content */}
      {!isLoading && (
        <>
          {filteredFiles.length === 0 ? (
            /* Empty state */
            <div className="files-empty-state">
              <div className="files-empty-icon">
                {hasSearchOrFilter ? <Search size={44} /> : <FolderOpen size={44} />}
              </div>
              <h3 className="files-empty-title">
                {hasSearchOrFilter
                  ? t("files.noResults", "No files found")
                  : t("files.emptyTitle", "No files uploaded yet")}
              </h3>
              <p className="files-empty-desc">
                {hasSearchOrFilter
                  ? t("files.noResultsDesc", "Try adjusting your search or category filter.")
                  : t("files.emptyDesc", "Upload your first file to get started.")}
              </p>
              {!hasSearchOrFilter && (
                <Button
                  variant="primary"
                  size="md"
                  onClick={() => setShowUploadModal(true)}
                >
                  <Upload size={16} />
                  <span>{t("files.uploadFile", "Upload File")}</span>
                </Button>
              )}
            </div>
          ) : (
            <div className="files-grid">
              {filteredFiles.map((file) => (
                <FileCard
                  key={file.id}
                  apiFile={file}
                  variant="grid"
                  onPreview={() => handlePreview(file)}
                  onDownload={() => handleDownload(file)}
                  onRename={() => openRenameModal(file)}
                  onDelete={() => openDeleteModal(file)}
                />
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="files-pagination">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1 || isLoading}
              >
                {t("common.previous") || "Previous"}
              </Button>
              <span className="files-page-indicator">
                {t("files.pageIndicator", { page, totalPages, totalItems }) || `Page ${page} of ${totalPages} (${totalItems} files)`}
              </span>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages || isLoading}
              >
                {t("common.next") || "Next"}
              </Button>
            </div>
          )}
        </>
      )}

      {/* Upload Modal (POST /api/auth/files) */}
      {showUploadModal && (
        <Modal
          title={t("files.uploadTitle", "Upload File")}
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

      {/* Rename Modal (PUT /api/auth/files/:id) */}
      {showRenameModal && targetFile && (
        <Modal
          title={t("files.renameTitle") || "Rename File"}
          onClose={() => {
            setShowRenameModal(false);
            setTargetFile(null);
          }}
        >
          <form onSubmit={handleRenameConfirm}>
            <Input
              label={t("files.newFilename") || "New Filename"}
              value={renameInput}
              onChange={(e) => setRenameInput(e.target.value)}
              placeholder="e.g. document.pdf"
              required
              error={renameError}
            />
            <div className="modal-actions mt-4">
              <button
                type="button"
                className="modal-btn-cancel"
                onClick={() => {
                  setShowRenameModal(false);
                  setTargetFile(null);
                }}
              >
                {t("common.cancel", "Cancel")}
              </button>
              <Button
                type="submit"
                variant="primary"
                size="md"
                disabled={isRenaming || !renameInput.trim()}
              >
                {isRenaming ? (t("common.saving") || "Saving...") : (t("common.saveChanges") || "Save Changes")}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Delete Confirmation Modal (DELETE /api/auth/files/:id) */}
      {showDeleteModal && targetFile && (
        <Modal
          title={t("files.deleteTitle", "Delete File")}
          onClose={() => {
            setShowDeleteModal(false);
            setTargetFile(null);
          }}
        >
          <p className="modal-message">
            {t("files.deleteConfirmMessage", { name: targetFile.filename }) || (
              <>Are you sure you want to delete <strong>"{targetFile.filename}"</strong>? This will permanently remove the file from disk and database.</>
            )}
          </p>
          <div className="modal-actions">
            <button
              type="button"
              className="modal-btn-cancel"
              onClick={() => {
                setShowDeleteModal(false);
                setTargetFile(null);
              }}
            >
              {t("common.cancel", "Cancel")}
            </button>
            <button
              type="button"
              className="modal-btn-danger"
              onClick={handleDeleteConfirm}
              disabled={isDeleting}
            >
              {isDeleting ? (t("files.deleting") || "Deleting...") : t("common.delete", "Delete")}
            </button>
          </div>
        </Modal>
      )}

      {/* File Preview Modal */}
      <FilePreviewModal
        file={previewTargetFile}
        onClose={() => setPreviewTargetFile(null)}
        onDownload={handleDownload}
      />
    </div>
  );
}

export default Files;
