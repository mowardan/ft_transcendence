import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Upload,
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
import { formatFileSize, STORAGE_QUOTA, calculateStorageUsed } from "../utils/fileSize";
import type { ApiFile } from "../types/files";
import {
  listPublicFiles,
  uploadPublicFile,
  updatePublicFilename,
  deletePublicFile,
  downloadPublicFile,
} from "../services/fileService";

function Files() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { allFiles, addFile } = useFiles();

  const [files, setFiles] = useState<ApiFile[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  const fetchFiles = useCallback(async () => {

    setIsLoading(true);
    setError(null);

    try {
      const res = await listPublicFiles();
      setFiles(res.files || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load files from public API."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let ignore = false;

    listPublicFiles()
      .then((res) => {
        if (!ignore) {
          setFiles(res.files || []);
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
  }, []);

  const storageUsed = calculateStorageUsed(files);

  async function handleUpload(file: File) {
    try {
      if(storageUsed + file.size > STORAGE_QUOTA)
      {
        return { success: false, error: t("files.storageFull") };
      }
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
      setRenameError(t("files.filenameEmpty", "Filename cannot be empty."));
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

      {/* Error Banner */}
      {error && (
        <div className="flex items-center gap-2 px-3 py-1 rounded-sm text-danger text-sm mb-4 animate-[fadeIn_200ms_ease-out]">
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
          {files.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-12 text-center">
              <div className="text-text-muted">
                <FolderOpen size={44} />
              </div>
              <h3 className="m-0 text-base font-semibold text-text">
                {t("files.emptyTitle", "No files uploaded yet")}
              </h3>
              <p className="m-0 text-sm text-text-muted">
                {t("files.emptyDesc", "Upload your first file to get started.")}
              </p>
              <Button
                variant="primary"
                size="md"
                onClick={() => setShowUploadModal(true)}
              >
                <Upload size={16} />
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {files.map((file) => (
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
