import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Download, ExternalLink, AlertCircle, FileText } from "lucide-react";
import Modal from "./Modal";
import { Button } from "./Button";
import { formatFileSize } from "../utils/fileSize";
import { downloadPublicFile } from "../services/fileService";
import type { ApiFile, SharedWithMeFile, SharedByMeFile } from "../types/files";

type PreviewFile = ApiFile | SharedWithMeFile | SharedByMeFile;

interface FilePreviewModalProps {
  file: PreviewFile | null;
  onClose: () => void;
  onDownload?: (file: PreviewFile) => void | Promise<void>;
}

export function FilePreviewModal({
  file,
  onClose,
  onDownload,
}: FilePreviewModalProps) {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [textContent, setTextContent] = useState<string | null>(null);

  useEffect(() => {
    if (!file) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPreviewUrl(null);
      setTextContent(null);
      setError(null);
      return;
    }

    let isMounted = true;
    let createdUrl: string | null = null;
    setLoading(true);
    setError(null);

    downloadPublicFile(file.id)
      .then(async (blob) => {
        if (!isMounted) return;
        const mimeType = file.mime_type || blob.type || "application/octet-stream";
        const typedBlob = new Blob([blob], { type: mimeType });
        createdUrl = URL.createObjectURL(typedBlob);
        setPreviewUrl(createdUrl);

        if (mimeType.startsWith("text/") || mimeType.includes("json")) {
          try {
            const text = await typedBlob.text();
            if (isMounted) {
              setTextContent(text);
            }
          } catch {
            // Text parse fallback
          }
        }
      })
      .catch((err) => {
        if (isMounted) {
          setError(
            err instanceof Error ? err.message : "Failed to load preview."
          );
        }
      })
      .finally(() => {
        if (isMounted) {
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [file]);

  if (!file) return null;

  const mime = (file.mime_type || "").toLowerCase();
  const isImage = mime.startsWith("image/");
  const isPdf = mime === "application/pdf";
  const isVideo = mime.startsWith("video/");
  const isText = mime.startsWith("text/") || mime.includes("json");

  return (
    <Modal title={file.filename} onClose={onClose} size="lg">
      <div className="flex flex-col items-center">
        {loading && (
          <div className="flex flex-col items-center justify-center gap-3 py-8" role="status" aria-live="polite">
            <div className="w-8 h-8 border-[3px] border-border border-t-button-bg rounded-full animate-spin" />
            <span className="text-sm text-text-muted">{t("common.loading", "Loading preview...")}</span>
          </div>
        )}

        {error && !loading && (
          <div className="flex flex-col items-center gap-3 py-8 px-4 text-center">
            <div className="text-danger">
              <AlertCircle size={36} />
            </div>
            <h3 className="m-0 text-base font-semibold text-text">{t("files.previewError", "Could not load preview")}</h3>
            <p className="m-0 text-sm text-text-muted">{error}</p>
          </div>
        )}

        {!loading && !error && previewUrl && (
          <>
            {isImage && (
              <img
                src={previewUrl}
                alt={file.filename}
                className="max-w-full max-h-[65vh] object-contain rounded-sm"
              />
            )}

            {isPdf && (
              <iframe
                src={previewUrl}
                title={file.filename}
                className="w-full h-[65vh] border-none rounded-sm"
              />
            )}

            {isVideo && (
              <video
                src={previewUrl}
                controls
                className="max-w-full max-h-[65vh] rounded-sm"
              >
                <track kind="captions" />
                Your browser does not support video playback.
              </video>
            )}

            {isText && textContent !== null && (
              <pre className="w-full max-h-[65vh] overflow-auto p-4 bg-bg rounded-sm text-sm font-mono whitespace-pre-wrap break-words border border-border">{textContent}</pre>
            )}

            {!isImage && !isPdf && !isVideo && !isText && (
              <div className="flex flex-col items-center gap-3 py-8 px-4 text-center">
                <div className="text-text-muted">
                  <FileText size={36} />
                </div>
                <h3 className="m-0 text-base font-semibold text-text">
                  {t("files.noInlinePreview", "No inline preview available")}
                </h3>
                <p className="m-0 text-sm text-text-muted">
                  {t("files.downloadToView", "You can download this file to open it on your device.")}
                </p>
              </div>
            )}
          </>
        )}
      </div>

      <div className="flex items-center justify-between gap-3 mt-4 pt-3 border-t border-border">
        <div className="flex items-center gap-1 text-sm text-text-muted">
          <span>{formatFileSize(file.size_bytes)}</span>
          {file.mime_type && <span> · {file.mime_type}</span>}
        </div>

        <div className="flex gap-2 items-center">
          {previewUrl && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.open(previewUrl, "_blank")}
              title={t("files.openNewTab", "Open in new tab")}
            >
              <ExternalLink size={14} />
              <span className="ml-1">{t("files.openNewTab", "New tab")}</span>
            </Button>
          )}

          {onDownload && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => onDownload(file)}
            >
              <Download size={14} />
              <span className="ml-1">{t("common.download", "Download")}</span>
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}

export default FilePreviewModal;
