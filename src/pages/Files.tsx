import { useState, useEffect, useCallback } from "react";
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
  Key,
} from "lucide-react";

import FileCard from "../components/FileCard";
import FileUpload from "../components/FileUpload";
import Modal from "../components/Modal";
import Input from "../components/Input";
import { Button } from "../components/Button";
import { formatFileSize } from "../utils/fileSize";
import type { FileCategory, SortField } from "../types/files";
import type { ApiFile } from "../types/files";
import {
  getStoredApiKey,
  clearStoredApiKey,
  listPublicFiles,
  getPublicFile,
  uploadPublicFile,
  updatePublicFilename,
  deletePublicFile,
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

  // API Key state
  const [apiKey, setApiKey] = useState<string>(() => getStoredApiKey());

  // File data state
  const [files, setFiles] = useState<ApiFile[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Filter, sort, view mode
  const [searchQuery, setSearchQuery] = useState("");
  const [category, setCategory] = useState<FileCategory>("all");
  const [sortField, setSortField] = useState<SortField>("date");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  // Pagination state
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  // Modals state
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showRenameModal, setShowRenameModal] = useState(false);
  const [showInfoModal, setShowInfoModal] = useState(false);

  const [targetFile, setTargetFile] = useState<ApiFile | null>(null);
  const [selectedFileMeta, setSelectedFileMeta] = useState<ApiFile | null>(null);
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
          clearStoredApiKey();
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
          setApiKey(getStoredApiKey());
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
    if (!apiKey) return;

    setIsLoading(true);
    setError(null);

    try {
      const res = await listPublicFiles(apiKey, {
        page,
        limit: 12,
        search: searchQuery.trim() || undefined,
        sort: backendSortField,
        order: sortDirection,
      });

      setFiles(res.userFiles || []);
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
  }, [apiKey, page, searchQuery, backendSortField, sortDirection]);

  useEffect(() => {
    let ignore = false;
    if (!apiKey) return;

    listPublicFiles(apiKey, {
      page,
      limit: 12,
      search: searchQuery.trim() || undefined,
      sort: backendSortField,
      order: sortDirection,
    })
      .then((res) => {
        if (!ignore) {
          setFiles(res.userFiles || []);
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
  }, [apiKey, page, searchQuery, backendSortField, sortDirection]);

  // Upload file via POST /api/v1/files
  async function handleUpload(file: File) {
    if (!apiKey) {
      return {
        success: false,
        error: "No active API Key. Please generate or provide an API Key first.",
      };
    }

    try {
      await uploadPublicFile(apiKey, file);
      fetchFiles();
      return { success: true };
    } catch (err) {
      return {
        success: false,
        error: err instanceof Error ? err.message : "Upload failed.",
      };
    }
  }

  function handleUploadSuccess() {
    setTimeout(() => {
      setShowUploadModal(false);
    }, 1500);
  }

  // Get single file metadata via GET /api/v1/files/:id
  async function handleViewInfo(file: ApiFile) {
    setTargetFile(file);
    setSelectedFileMeta(file);
    setShowInfoModal(true);

    if (apiKey) {
      try {
        const fresh = await getPublicFile(apiKey, file.id);
        setSelectedFileMeta(fresh);
      } catch (err) {
        console.warn("Could not fetch fresh metadata:", err);
      }
    }
  }

  // Rename file via PUT /api/v1/files/:id
  function openRenameModal(file: ApiFile) {
    setTargetFile(file);
    setRenameInput(file.filename);
    setRenameError("");
    setShowRenameModal(true);
  }

  async function handleRenameConfirm(e: React.FormEvent) {
    e.preventDefault();
    if (!targetFile || !apiKey) return;

    const trimmed = renameInput.trim();
    if (!trimmed) {
      setRenameError("Filename cannot be empty.");
      return;
    }

    setIsRenaming(true);
    setRenameError("");

    try {
      await updatePublicFilename(apiKey, targetFile.id, trimmed);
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

  // Delete file via DELETE /api/v1/files/:id
  function openDeleteModal(file: ApiFile) {
    setTargetFile(file);
    setShowDeleteModal(true);
  }

  async function handleDeleteConfirm() {
    if (!targetFile || !apiKey) return;

    setIsDeleting(true);
    try {
      await deletePublicFile(apiKey, targetFile.id);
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
            {t("files.subtitle", "Manage and organize your files via the Public API.")}
          </p>
        </div>
        <Button
          variant="primary"
          size="md"
          onClick={() => {
            if (!apiKey) {
              navigate("/settings");
            } else {
              setShowUploadModal(true);
            }
          }}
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

        {/* Categories */}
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
            title={sortDirection === "asc" ? "Ascending" : "Descending"}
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
              aria-label="Grid view"
            >
              <LayoutGrid size={16} />
            </button>
            <button
              type="button"
              className={`files-view-btn ${viewMode === "list" ? "active" : ""}`}
              onClick={() => setViewMode("list")}
              aria-label="List view"
            >
              <List size={16} />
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
            Retry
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
          {!apiKey ? (
            /* Prompt to create API Key */
            <div className="files-empty-state">
              <div className="files-empty-icon">
                <Key size={44} />
              </div>
              <h3 className="files-empty-title">API Key Required</h3>
              <p className="files-empty-desc">
                You need an API key to view and upload files. Generate one in Settings to get started.
              </p>
              <Button
                variant="primary"
                size="md"
                onClick={() => navigate("/settings")}
              >
                <Key size={16} />
                <span>Generate API Key</span>
              </Button>
            </div>
          ) : filteredFiles.length === 0 ? (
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
                  : t("files.emptyDesc", "Upload your first file via the public API to get started.")}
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
          ) : viewMode === "grid" ? (
            /* Grid view */
            <div className="files-grid">
              {filteredFiles.map((file) => (
                <FileCard
                  key={file.id}
                  apiFile={file}
                  variant="grid"
                  onInfo={() => handleViewInfo(file)}
                  onRename={() => openRenameModal(file)}
                  onDelete={() => openDeleteModal(file)}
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
                    <th>{t("files.colModified", "Uploaded")}</th>
                    <th>{t("common.actions", "Actions")}</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredFiles.map((file) => (
                    <FileCard
                      key={file.id}
                      apiFile={file}
                      variant="list"
                      onInfo={() => handleViewInfo(file)}
                      onRename={() => openRenameModal(file)}
                      onDelete={() => openDeleteModal(file)}
                    />
                  ))}
                </tbody>
              </table>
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
                Previous
              </Button>
              <span className="files-page-indicator">
                Page {page} of {totalPages} ({totalItems} files)
              </span>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages || isLoading}
              >
                Next
              </Button>
            </div>
          )}
        </>
      )}

      {/* Upload Modal (POST /api/v1/files) */}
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

      {/* File Details Modal (GET /api/v1/files/:id) */}
      {showInfoModal && selectedFileMeta && (
        <Modal
          title="File Metadata (GET /api/v1/files/:id)"
          onClose={() => {
            setShowInfoModal(false);
            setSelectedFileMeta(null);
          }}
        >
          <div className="file-details-list">
            <div className="file-detail-item">
              <span className="file-detail-label">File ID:</span>
              <span className="file-detail-value">#{selectedFileMeta.id}</span>
            </div>
            <div className="file-detail-item">
              <span className="file-detail-label">Filename:</span>
              <span className="file-detail-value">{selectedFileMeta.filename}</span>
            </div>
            <div className="file-detail-item">
              <span className="file-detail-label">MIME Type:</span>
              <span className="file-detail-value">{selectedFileMeta.mime_type}</span>
            </div>
            <div className="file-detail-item">
              <span className="file-detail-label">Size:</span>
              <span className="file-detail-value">
                {formatFileSize(selectedFileMeta.size_bytes)} ({selectedFileMeta.size_bytes} bytes)
              </span>
            </div>
            <div className="file-detail-item">
              <span className="file-detail-label">Created At:</span>
              <span className="file-detail-value">
                {new Date(selectedFileMeta.created_at).toLocaleString()}
              </span>
            </div>
          </div>
          <div className="modal-actions">
            <button
              type="button"
              className="modal-btn-cancel"
              onClick={() => {
                setShowInfoModal(false);
                setSelectedFileMeta(null);
              }}
            >
              Close
            </button>
          </div>
        </Modal>
      )}

      {/* Rename Modal (PUT /api/v1/files/:id) */}
      {showRenameModal && targetFile && (
        <Modal
          title="Rename File (PUT /api/v1/files/:id)"
          onClose={() => {
            setShowRenameModal(false);
            setTargetFile(null);
          }}
        >
          <form onSubmit={handleRenameConfirm}>
            <Input
              label="New Filename"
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
                {isRenaming ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Delete Confirmation Modal (DELETE /api/v1/files/:id) */}
      {showDeleteModal && targetFile && (
        <Modal
          title={t("files.deleteTitle", "Delete File")}
          onClose={() => {
            setShowDeleteModal(false);
            setTargetFile(null);
          }}
        >
          <p className="modal-message">
            Are you sure you want to delete <strong>"{targetFile.filename}"</strong>? This will permanently remove the file from disk and database.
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
              {isDeleting ? "Deleting..." : t("common.delete", "Delete")}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

export default Files;
