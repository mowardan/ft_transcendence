import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Users,
  Share2,
  Plus,
  FolderOpen,
  Upload,
  Check,
  FileText,
  Image as ImageIcon,
  Video,
  File as FileIcon,
  Eye,
  AlertCircle,
} from "lucide-react";

import FileCard from "../components/FileCard";
import FileUpload from "../components/FileUpload";
import Modal from "../components/Modal";
import FilePreviewModal from "../components/FilePreviewModal";
import { Button } from "../components/Button";
import { useI18n } from "../i18n";
import { useFiles } from "../hooks/useFiles";
import {
  listPublicFiles,
  uploadPublicFile,
  createFileShare,
  getSharedWithMe,
  getSharedByMe,
  deleteSharedFile,
  downloadPublicFile,
} from "../services/fileService";
import type { SharePermission, ApiFile, SharedWithMeFile, SharedByMeFile } from "../types/files";
import { formatFileSize } from "../utils/fileSize";

type TabType = "with-me" | "by-me";

function getFileIcon(type: string) {
  if (type.startsWith("image/")) return <ImageIcon size={18} />;
  if (type.startsWith("video/")) return <Video size={18} />;
  if (
    type.startsWith("application/pdf") ||
    type.startsWith("application/msword") ||
    type.startsWith("application/vnd.") ||
    type.startsWith("text/")
  ) {
    return <FileText size={18} />;
  }
  return <FileIcon size={18} />;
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

function SharedFiles() {
  const { t } = useI18n();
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
          localStorage.removeItem("is_authenticated");
          navigate("/login");
        }
      } catch (err) {
        console.error("Auth check error in SharedFiles:", err);
      }
    };
    checkAuth();
  }, [navigate]);

  const { addFile } = useFiles();

  const [activeTab, setActiveTab] = useState<TabType>("with-me");
  const [sharedWithMe, setSharedWithMe] = useState<SharedWithMeFile[]>([]);
  const [sharedByMe, setSharedByMe] = useState<SharedByMeFile[]>([]);
  const [myFiles, setMyFiles] = useState<ApiFile[]>([]);
  const [listLoading, setListLoading] = useState(false);
  const [listError, setListError] = useState<string | null>(null);

  const [showShareModal, setShowShareModal] = useState(false);
  const [isUploadingInModal, setIsUploadingInModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [targetShareFile, setTargetShareFile] = useState<SharedWithMeFile | SharedByMeFile | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [previewTargetFile, setPreviewTargetFile] = useState<SharedWithMeFile | SharedByMeFile | null>(null);

  const [selectedFileId, setSelectedFileId] = useState<string | null>(null);
  const [recipientEmail, setRecipientEmail] = useState<string>("");
  const [expiresAt, setExpiresAt] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().slice(0, 16);
  });
  const permission: SharePermission = "view";
  void permission;
  const [shareNotice, setShareNotice] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isSharing, setIsSharing] = useState(false);

  const fetchMyFiles = useCallback(async () => {
    try {
      const res = await listPublicFiles({ limit: 100 });
      const files = res.files || [];
      setMyFiles(files);
      if (files.length > 0) {
        setSelectedFileId((prev) => prev ?? String(files[0].id));
      }
    } catch (err) {
      console.warn("Could not load user files for sharing:", err);
      setMyFiles([]);
    }
  }, []);

  const fetchSharedLists = useCallback(async () => {
    setListLoading(true);
    setListError(null);
    try {
      const [withMe, byMe] = await Promise.all([getSharedWithMe(), getSharedByMe()]);
      setSharedWithMe(withMe);
      setSharedByMe(byMe);
    } catch (err) {
      setListError(err instanceof Error ? err.message : "Failed to load shared files.");
    } finally {
      setListLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    const loadFiles = async () => {
      try {
        const res = await listPublicFiles({ limit: 100 });
        if (!isMounted) return;
        const files = res.files || [];
        setMyFiles(files);
        if (files.length > 0) {
          setSelectedFileId((prev) => prev ?? String(files[0].id));
        }
      } catch (err) {
        console.warn("Could not load user files for sharing:", err);
        if (isMounted) {
          setMyFiles([]);
        }
      }
    };

    loadFiles();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchSharedLists();
    return () => {
      isMounted = false;
    };
  }, [fetchSharedLists]);

  const currentFiles = activeTab === "with-me" ? sharedWithMe : sharedByMe;

  function handleDeleteClick(file: SharedWithMeFile | SharedByMeFile) {
    setTargetShareFile(file);
    setDeleteError(null);
    setShowDeleteModal(true);
  }

  async function handleDeleteConfirm() {
    if (!targetShareFile) return;

    const shareId = targetShareFile.share_id ?? targetShareFile.id;
    setIsDeleting(true);
    setDeleteError(null);

    try {
      await deleteSharedFile(shareId);
      if (activeTab === "with-me") {
        setSharedWithMe((prev) => prev.filter((f) => f.share_id !== shareId && f.id !== targetShareFile.id));
      } else {
        setSharedByMe((prev) => prev.filter((f) => f.share_id !== shareId && f.id !== targetShareFile.id));
      }
      setShowDeleteModal(false);
      setTargetShareFile(null);
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : "Failed to remove shared file.");
    } finally {
      setIsDeleting(false);
    }
  }

  async function getFileBlobUrl(file: ApiFile | SharedWithMeFile | SharedByMeFile): Promise<{ url: string; revoke: () => void }> {
    try {
      const blob = await downloadPublicFile(file.id);
      const typedBlob = new Blob([blob], { type: file.mime_type || "application/octet-stream" });
      const url = URL.createObjectURL(typedBlob);
      return { url, revoke: () => URL.revokeObjectURL(url) };
    } catch {
      const fallback = new Blob(
        [`File: ${file.filename}\nType: ${file.mime_type}\nSize: ${formatFileSize(file.size_bytes)}`],
        { type: file.mime_type || "text/plain" }
      );
      const url = URL.createObjectURL(fallback);
      return { url, revoke: () => URL.revokeObjectURL(url) };
    }
  }

  function handlePreview(file: SharedWithMeFile | SharedByMeFile) {
    setPreviewTargetFile(file);
  }

  async function handleDownload(file: ApiFile | SharedWithMeFile | SharedByMeFile) {
    const { url, revoke } = await getFileBlobUrl(file);
    const a = document.createElement("a");
    a.href = url;
    a.download = file.filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(revoke, 1000);
  }

  function handleDirectShare(file: SharedWithMeFile | SharedByMeFile) {
    if (navigator.share) {
      navigator
        .share({
          title: file.filename,
          text: `Shared file: ${file.filename} (${formatFileSize(file.size_bytes)})`,
        })
        .catch(() => { });
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(`Shared File: ${file.filename}`);
    }
  }
  void handleDirectShare;

  function handleOpenShareModal() {
    setIsUploadingInModal(false);
    setShareNotice(null);
    setValidationError(null);
    setRecipientEmail("");
    const d = new Date();
    d.setDate(d.getDate() + 7);
    setExpiresAt(d.toISOString().slice(0, 16));
    fetchMyFiles();
    if (myFiles.length > 0) setSelectedFileId(String(myFiles[0].id));
    else setSelectedFileId(null);
    setShowShareModal(true);
  }

  async function handleShareSubmit() {
    setValidationError(null);
    setShareNotice(null);

    if (!selectedFileId) {
      setValidationError(t("shared.selectFileToShare", "Select a file to share"));
      return;
    }

    if (!recipientEmail.trim()) {
      setValidationError(t("files.shareEmailRequired", "Please enter recipient email"));
      return;
    }

    if (!expiresAt) {
      setValidationError(t("shared.expirationRequired", "Please choose an expiration date."));
      return;
    }

    const expiresDate = new Date(expiresAt);
    if (Number.isNaN(expiresDate.getTime()) || expiresDate <= new Date()) {
      setValidationError(t("shared.expirationFuture", "Expiration date must be a valid future date."));
      return;
    }

    setIsSharing(true);
    try {
      await createFileShare(
        Number(selectedFileId),
        recipientEmail.trim(),
        expiresDate.toISOString()
      );
      setShareNotice(t("shared.shareSuccess", `File shared with ${recipientEmail} successfully!`));
      fetchSharedLists();
      setActiveTab("by-me");
      setTimeout(() => {
        setShowShareModal(false);
        setShareNotice(null);
      }, 1800);
    } catch (err) {
      setValidationError(
        err instanceof Error ? err.message : "Failed to share file."
      );
    } finally {
      setIsSharing(false);
    }
  }

  async function handleModalUpload(file: File) {
    try {
      const uploaded = await uploadPublicFile(file);
      addFile(file);
      const res = await listPublicFiles({ limit: 100 });
      const list = res.files || [];
      setMyFiles(list);
      setSelectedFileId(String(uploaded.id));
      setIsUploadingInModal(false);
      return { success: true };
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : t("files.uploadError", "Upload failed");
      return { success: false, error: message };
    }
  }

  return (
    <div className="animate-[fadeIn_300ms_ease-out]">
      {/* Page Header */}
      <header className="flex items-center justify-between gap-4 mb-5 flex-wrap">
        <div>
          <h1 className="m-0 text-[var(--font-size-xl)] font-bold text-text">{t("shared.title")}</h1>
          <p className="mt-1 text-sm text-text-muted">{t("shared.subtitle")}</p>
        </div>
        <Button
          variant="primary"
          size="md"
          className="flex items-center gap-1.5"
          onClick={handleOpenShareModal}
        >
          <Plus size={16} />
          <span>{t("shared.shareNew")}</span>
        </Button>
      </header>

      {/* Tabs */}
      <nav className="flex items-center gap-1 mb-5 border-b border-border" aria-label="Shared files views">
        <button
          type="button"
          className={`inline-flex items-center gap-1.5 px-3 py-2.5 text-sm font-medium border-b-2 cursor-pointer transition-colors duration-150 bg-transparent border-x-0 border-t-0 ${activeTab === "with-me" ? 'border-b-button-bg text-text' : 'border-b-transparent text-text-muted hover:text-text'}`}
          onClick={() => setActiveTab("with-me")}
        >
          <Users size={16} />
          <span>{t("shared.sharedWithMe")}</span>
          <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-bg text-xs font-semibold text-text-muted">{sharedWithMe.length}</span>
        </button>

        <button
          type="button"
          className={`inline-flex items-center gap-1.5 px-3 py-2.5 text-sm font-medium border-b-2 cursor-pointer transition-colors duration-150 bg-transparent border-x-0 border-t-0 ${activeTab === "by-me" ? 'border-b-button-bg text-text' : 'border-b-transparent text-text-muted hover:text-text'}`}
          onClick={() => setActiveTab("by-me")}
        >
          <Share2 size={16} />
          <span>{t("shared.sharedByMe")}</span>
          <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-bg text-xs font-semibold text-text-muted">{sharedByMe.length}</span>
        </button>
      </nav>

      {/* Error Banner */}
      {listError && (
        <div className="flex items-center gap-2 px-3 py-1 rounded-sm text-danger text-sm mb-4 animate-[fadeIn_200ms_ease-out]">
          <AlertCircle size={18} />
          <span>{listError}</span>
          <button
            type="button"
            className="ml-auto underline text-xs cursor-pointer"
            onClick={fetchSharedLists}
          >
            {t("common.retry") || "Retry"}
          </button>
        </div>
      )}

      {/* Loading State */}
      {listLoading && (
        <div className="flex flex-col items-center justify-center gap-3 py-12" role="status" aria-live="polite">
          <div className="w-8 h-8 border-[3px] border-border border-t-button-bg rounded-full animate-spin" />
          <span className="text-sm text-text-muted">{t("common.loading") || "Loading shared files..."}</span>
        </div>
      )}

      {/* Content Area */}
      {!listLoading && currentFiles.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-12 text-center">
          <div className="text-text-muted">
            <FolderOpen size={36} />
          </div>
          <h3 className="m-0 text-base font-semibold text-text">
            {activeTab === "with-me"
              ? t("shared.emptyWithMeTitle")
              : t("shared.emptyByMeTitle")}
          </h3>
          <p className="m-0 text-sm text-text-muted">
            {activeTab === "with-me"
              ? t("shared.emptyWithMeDesc")
              : t("shared.emptyByMeDesc")}
          </p>
        </div>
      ) : !listLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {currentFiles.map((file) => (
            <FileCard
              key={`${file.id}-${activeTab}`}
              apiFile={file}
              variant="grid"
              onDownload={() => handleDownload(file)}
              onPreview={() => handlePreview(file)}
              onDelete={() => handleDeleteClick(file)}
            />
          ))}
        </div>
      ) : null}

      {/* Share File Modal */}
      {showShareModal && (
        <Modal
          title={isUploadingInModal ? t("files.uploadTitle") : t("shared.shareNew")}
          onClose={() => {
            setShowShareModal(false);
            setIsUploadingInModal(false);
            setShareNotice(null);
            setValidationError(null);
          }}
        >
          {isUploadingInModal ? (
            <div>
              <FileUpload onUpload={handleModalUpload} />
              <div className="flex justify-end gap-2 mt-4">
                <button
                  type="button"
                  className="bg-surface text-text border border-border rounded-sm py-2.5 px-4 font-medium cursor-pointer transition-colors duration-150 hover:bg-bg hover:border-text"
                  onClick={() => setIsUploadingInModal(false)}
                >
                  {t("common.cancel")}
                </button>
              </div>
            </div>
          ) : myFiles.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-6 text-center">
              <FolderOpen size={40} className="text-text-muted" />
              <h3 className="m-0 text-base font-semibold text-text">
                {t("shared.noUploadedFiles")}
              </h3>
              <p className="m-0 text-sm text-text-muted">
                {t("shared.noUploadedFilesDesc")}
              </p>
              <Button
                variant="primary"
                size="md"
                onClick={() => setIsUploadingInModal(true)}
              >
                <Upload size={16} />
                <span>{t("files.uploadFile")}</span>
              </Button>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="text-sm font-medium text-text">
                    {t("shared.selectFileToShare")}
                  </label>
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 bg-transparent border-none text-xs text-text-muted cursor-pointer p-0 hover:text-text transition-colors duration-150"
                    onClick={() => setIsUploadingInModal(true)}
                  >
                    <Plus size={14} />
                    <span>{t("files.uploadFile", "Upload another file")}</span>
                  </button>
                </div>
                <div className="flex flex-col gap-1.5 max-h-[200px] overflow-y-auto border border-border rounded-sm p-1.5" role="radiogroup">
                  {myFiles.map((file) => {
                    const isSelected = selectedFileId === String(file.id);
                    return (
                      <button
                        key={file.id}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        className={`flex items-center gap-2.5 w-full p-2.5 rounded-sm border cursor-pointer transition-all duration-150 bg-transparent text-left ${isSelected ? 'border-button-bg bg-bg' : 'border-transparent hover:bg-bg/50'}`}
                        onClick={() => setSelectedFileId(String(file.id))}
                      >
                        <div className="text-text-muted shrink-0">
                          {getFileIcon(file.mime_type)}
                        </div>
                        <div className="flex flex-col flex-1 min-w-0">
                          <span className="text-sm font-medium text-text truncate" title={file.filename}>
                            {file.filename}
                          </span>
                          <span className="text-xs text-text-muted">
                            {formatFileSize(file.size_bytes)}
                            {(file.created_at || file.createdAt)
                              ? ` · ${formatRelativeDate(new Date((file.created_at || file.createdAt)!), t)}`
                              : ""}
                          </span>
                        </div>
                        {isSelected && <Check size={16} className="text-[#3b82f6]" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Recipient and Permission inputs */}
              <div className="flex flex-col gap-3">
                {/* Email field */}
                <div>
                  <label htmlFor="modal-recipient-input" className="block text-sm font-medium text-text mb-1.5">
                    {t("shared.recipient", "Recipient Email")}
                  </label>
                  <input
                    id="modal-recipient-input"
                    type="email"
                    value={recipientEmail}
                    onChange={(e) => setRecipientEmail(e.target.value)}
                    placeholder={t("shared.recipientPlaceholder", "colleague@example.com")}
                  />
                </div>

                {/* Expiry */}
                <div>
                  <label htmlFor="modal-expires-input" className="block text-sm font-medium text-text mb-1.5">
                    {t("shared.expiresAt", "Expires at")}
                  </label>
                  <input
                    id="modal-expires-input"
                    type="datetime-local"
                    value={expiresAt}
                    // eslint-disable-next-line react-hooks/purity
                    min={new Date(Date.now() + 60000).toISOString().slice(0, 16)}
                    onChange={(e) => setExpiresAt(e.target.value)}
                  />
                </div>

                <div className="flex items-center gap-1.5 text-xs text-text-muted">
                  <Eye size={14} className="shrink-0" />
                  <span>{t("shared.viewOnlyNotice", "Sharing permission is view-only.")}</span>
                </div>

                {validationError && (
                  <div className="flex items-center gap-2 px-3 py-1 rounded-sm text-danger text-sm animate-[fadeIn_200ms_ease-out]" role="alert">
                    <AlertCircle size={18} />
                    <span>{validationError}</span>
                  </div>
                )}

                {shareNotice && (
                  <div className="flex items-center gap-2 px-3 py-1 rounded-sm text-[#16a34a] text-sm animate-[fadeIn_200ms_ease-out]" role="status">
                    <Check size={18} />
                    <span>{shareNotice}</span>
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    className="bg-surface text-text border border-border rounded-sm py-2.5 px-4 font-medium cursor-pointer transition-colors duration-150 hover:bg-bg hover:border-text"
                    onClick={() => {
                      setShowShareModal(false);
                      setShareNotice(null);
                      setValidationError(null);
                    }}
                  >
                    {t("common.cancel")}
                  </button>
                  <Button
                    variant="primary"
                    size="md"
                    onClick={handleShareSubmit}
                    disabled={isSharing}
                  >
                    {isSharing ? (t("common.saving", "Sharing...")) : t("common.share")}
                  </Button>
                </div>
              </div>
            </div>
          )}
        </Modal>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <Modal
          title={t("shared.removeTitle")}
          onClose={() => {
            if (!isDeleting) {
              setShowDeleteModal(false);
              setTargetShareFile(null);
              setDeleteError(null);
            }
          }}
        >
          <p className="text-sm text-text-muted leading-relaxed mb-4">
            {targetShareFile
              ? t("shared.removeMessage", { name: targetShareFile.filename })
              : t("shared.removeMessageGeneric")}
          </p>

          {deleteError && (
            <div className="flex items-center gap-2 px-3 py-1 rounded-sm text-danger text-sm my-3 animate-[fadeIn_200ms_ease-out]">
              <AlertCircle size={18} />
              <span>{deleteError}</span>
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              className="bg-surface text-text border border-border rounded-sm py-2.5 px-4 font-medium cursor-pointer transition-colors duration-150 hover:bg-bg hover:border-text"
              disabled={isDeleting}
              onClick={() => {
                setShowDeleteModal(false);
                setTargetShareFile(null);
                setDeleteError(null);
              }}
            >
              {t("common.cancel")}
            </button>
            <button
              type="button"
              className="bg-danger text-white border border-danger rounded-sm py-2.5 px-4 transition-colors duration-150 hover:bg-danger-hover hover:border-danger-hover disabled:opacity-60 disabled:cursor-not-allowed"
              disabled={isDeleting}
              onClick={handleDeleteConfirm}
            >
              {isDeleting ? (t("common.saving", "Removing...")) : t("common.remove")}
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

export default SharedFiles;
