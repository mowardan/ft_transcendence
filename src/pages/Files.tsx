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

  const [files, setFiles] = useState<ApiFile[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [category, setCategory] = useState<FileCategory>("all");
  const [sortField, setSortField] = useState<SortField>("date");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showRenameModal, setShowRenameModal] = useState(false);
  const [previewTargetFile, setPreviewTargetFile] = useState<ApiFile | null>(null);

  const [targetFile, setTargetFile] = useState<ApiFile | null>(null);
  const [renameInput, setRenameInput] = useState("");
  const [isRenaming, setIsRenaming] = useState(false);
  const [renameError, setRenameError] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch("/api/auth/me", {
          method: "GET",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
        });
        if (res.status === 401) {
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

  const backendSortField =
    SORT_OPTIONS.find((opt) => opt.key === sortField)?.backendKey || "created_at";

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
    <div className="animate-[fadeIn_300ms_ease-out]">
      {/* Header */}
      <header className="flex items-center justify-between gap-4 mb-5 flex-wrap">
        <div>
          <h1 className="m-0 text-[var(--font-size-xl)] font-bold text-text">{t("files.title", "My Files")}</h1>
          <p className="mt-1 text-sm text-text-muted">
            {t("files.subtitle", "Manage and organize your files.")}
          </p>
        </div>
        <Button
          variant="primary"
          size="md"
          onClick={() => setShowUploadModal(true)}
          className="flex items-center gap-1.5"
        >
          <Upload size={16} />
          <span>{t("files.uploadFile", "Upload File")}</span>
        </Button>
      </header>

      {/* Toolbar */}
      <div className="flex flex-col gap-3 mb-5">
        {/* Search */}
        <div className="relative">
          <Search size={16} className="absolute left-3 rtl:left-auto rtl:right-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none z-10" />
          <input
            type="text"
            className="w-full h-10 !pl-10 rtl:!pl-3 rtl:!pr-10 pr-3 bg-surface border border-border rounded-sm text-sm text-text"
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
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="files-categories flex items-center gap-1.5 overflow-x-auto max-md:pb-1">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.key}
                type="button"
                className={`whitespace-nowrap h-8 px-3.5 rounded-full text-xs font-medium border cursor-pointer transition-colors duration-150 ${category === cat.key ? 'bg-button-bg text-button-text border-button-bg' : 'bg-transparent text-text-muted border-border hover:bg-bg hover:text-text'}`}
                onClick={() => {
                  setCategory(cat.key);
                  setPage(1);
                }}
              >
                {t(cat.labelKey)}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <select
              className="h-8 bg-surface border border-border rounded-sm px-2 text-xs text-text cursor-pointer"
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
              className="inline-flex items-center justify-center gap-1 h-8 px-2.5 bg-surface border border-border rounded-sm text-xs text-text-muted cursor-pointer transition-colors duration-150 hover:bg-bg hover:text-text"
              onClick={toggleSortDirection}
              title={sortDirection === "asc" ? "Ascending" : "Descending"}
            >
              <ArrowUpDown size={14} />
              <span className="font-medium">
                {sortDirection === "asc" ? "↑" : "↓"}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="flex items-center gap-2 px-3 py-2.5 rounded-sm bg-[#fef2f2] text-danger text-sm border border-[#fecaca] mb-4 animate-[fadeIn_200ms_ease-out]">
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
        <div className="flex flex-col items-center justify-center gap-3 py-12" role="status" aria-live="polite">
          <div className="w-8 h-8 border-[3px] border-border border-t-button-bg rounded-full animate-spin" />
          <span className="text-sm text-text-muted">{t("common.loading", "Loading files...")}</span>
        </div>
      )}

      {/* Content */}
      {!isLoading && (
        <>
          {filteredFiles.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-12 text-center">
              <div className="text-text-muted">
                {hasSearchOrFilter ? <Search size={44} /> : <FolderOpen size={44} />}
              </div>
              <h3 className="m-0 text-base font-semibold text-text">
                {hasSearchOrFilter
                  ? t("files.noResults", "No files found")
                  : t("files.emptyTitle", "No files uploaded yet")}
              </h3>
              <p className="m-0 text-sm text-text-muted">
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
                </Button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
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
            <div className="flex items-center justify-center gap-3 mt-6">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1 || isLoading}
              >
                {t("common.previous") || "Previous"}
              </Button>
              <span className="text-sm text-text-muted">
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

      {/* Upload Modal */}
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

      {/* Rename Modal */}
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
            <div className="flex justify-end gap-2 mt-4">
              <button
                type="button"
                className="bg-surface text-text border border-border rounded-sm py-2.5 px-4 font-medium cursor-pointer transition-colors duration-150 hover:bg-bg hover:border-text"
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

      {/* Delete Confirmation Modal */}
      {showDeleteModal && targetFile && (
        <Modal
          title={t("files.deleteTitle", "Delete File")}
          onClose={() => {
            setShowDeleteModal(false);
            setTargetFile(null);
          }}
        >
          <p className="text-sm text-text-muted leading-relaxed mb-4">
            {t("files.deleteConfirmMessage", { name: targetFile.filename }) || (
              <>Are you sure you want to delete <strong>"{targetFile.filename}"</strong>? This will permanently remove the file from disk and database.</>
            )}
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              className="bg-surface text-text border border-border rounded-sm py-2.5 px-4 font-medium cursor-pointer transition-colors duration-150 hover:bg-bg hover:border-text"
              onClick={() => {
                setShowDeleteModal(false);
                setTargetFile(null);
              }}
            >
              {t("common.cancel", "Cancel")}
            </button>
            <button
              type="button"
              className="bg-danger text-white border border-danger rounded-sm py-2.5 px-4 transition-colors duration-150 hover:bg-danger-hover hover:border-danger-hover disabled:opacity-60 disabled:cursor-not-allowed"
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
