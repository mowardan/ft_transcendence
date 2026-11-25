import React, { useState, useRef, type DragEvent, type ChangeEvent } from 'react';
import { UploadCloud, CheckCircle2, AlertCircle } from 'lucide-react';
import { useI18n } from '../i18n';
import { Button } from './Button';

export interface FileUploadProps {
  onUpload?: (file: File) => Promise<{ success: boolean; error?: string }> | { success: boolean; error?: string };
  onFileSelect?: (file: File) => void;
  maxSizeBytes?: number; // default 100MB
  acceptedTypes?: string[];
}

export const FileUpload: React.FC<FileUploadProps> = ({
  onUpload,
  onFileSelect,
  maxSizeBytes = 500 * 1024 * 1024,
  acceptedTypes,
}) => {
  const { t } = useI18n();
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const processFile = async (file: File) => {
    setStatusMessage(null);

    if (file.size > maxSizeBytes) {
      setStatusMessage({
        type: 'error',
        text: t("files.fileTooLarge", { size: (maxSizeBytes / (1024 * 1024)).toFixed(0) }) || `File exceeds maximum allowed size (${(maxSizeBytes / (1024 * 1024)).toFixed(0)}MB)`,
      });
      return;
    }

    setIsUploading(true);
    setUploadProgress(20);

    const progressInterval = setInterval(() => {
      setUploadProgress((p) => (p < 85 ? p + 15 : p));
    }, 150);

    let res: { success: boolean; error?: string } = { success: true };

    try {
      if (onUpload) {
        res = await onUpload(file);
      } else if (onFileSelect) {
        onFileSelect(file);
        res = { success: true };
      }
    } catch (err) {
      res = {
        success: false,
        error: err instanceof Error ? err.message : t("files.uploadError") || 'Failed to upload file.',
      };
    }

    clearInterval(progressInterval);
    setUploadProgress(100);
    setIsUploading(false);

    if (res.success) {
      setStatusMessage({ type: 'success', text: t("files.uploadSuccess", { name: file.name }) || `"${file.name}" uploaded successfully!` });
      setTimeout(() => {
        setUploadProgress(0);
        setStatusMessage(null);
      }, 3500);
    } else {
      setStatusMessage({ type: 'error', text: res.error || t("files.uploadError") || 'Failed to upload file.' });
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFile(e.target.files[0]);
    }
  };

  return (
    <div className="file-upload-wrapper flex flex-col gap-3">
      <div
        className={`file-dropzone relative flex flex-col items-center justify-center gap-3 p-8 rounded-lg border-2 border-dashed border-border bg-bg/60 text-center cursor-pointer transition-all duration-200 ${isDragging ? 'is-dragging border-[#a5b4fc] bg-[rgba(99,102,241,0.04)]' : ''} ${isUploading ? 'pointer-events-none opacity-70' : ''}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => !isUploading && fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          onChange={handleFileChange}
          accept={acceptedTypes ? acceptedTypes.join(',') : undefined}
          style={{ display: 'none' }}
        />

        <div className="dropzone-icon-container flex items-center justify-center w-16 h-16 rounded-2xl bg-surface border border-border shadow-sm transition-all duration-300">
          <UploadCloud className="dropzone-icon text-text-muted transition-colors duration-200" size={48} />
        </div>

        <h4 className="m-0 text-base font-semibold text-text">{t('dashboard.quickUpload')}</h4>
        <p className="m-0 text-sm text-text-muted">{t('dashboard.dragDrop')}</p>

        <Button
          type="button"
          variant="outline"
          size="sm"
          className="mt-1"
          disabled={isUploading}
          onClick={(e) => {
            e.stopPropagation();
            fileInputRef.current?.click();
          }}
        >
          {t('common.upload')}
        </Button>
      </div>

      {isUploading && (
        <div className="animate-[fadeIn_200ms_ease-out] flex flex-col gap-2">
          <div className="h-2 bg-border rounded-full overflow-hidden">
            <div className="h-full bg-button-bg rounded-full transition-[width] duration-200 ease-out" style={{ width: `${uploadProgress}%` }} />
          </div>
          <div className="flex justify-between text-xs text-text-muted">
            <span>{t("files.uploading") || "Uploading..."}</span>
            <span>{uploadProgress}%</span>
          </div>
        </div>
      )}

      {statusMessage && (
        <div className={`flex items-center gap-2 px-3 py-2.5 rounded-sm text-sm animate-[fadeIn_200ms_ease-out] ${statusMessage.type === 'success' ? 'bg-[#f0fdf4] text-[#16a34a] border border-[#bbf7d0]' : 'bg-[#fef2f2] text-danger border border-[#fecaca]'}`}>
          {statusMessage.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span>{statusMessage.text}</span>
        </div>
      )}
    </div>
  );
};

export default FileUpload;
