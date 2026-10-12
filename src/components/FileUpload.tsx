import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

type FileUploadProps = {
  onFileSelect: (file: File) => void;
};

function FileUpload({
  onFileSelect,
}: FileUploadProps) {
  const { t } = useTranslation();
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return clearTimer;
  }, [clearTimer]);

  function handleChange(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];

    if (!file) return;

    setIsUploading(true);
    setUploadProgress(0);

    clearTimer();

    timerRef.current = setInterval(() => {
      setUploadProgress((prev) => {
        const next = Math.min(prev + Math.floor(Math.random() * 15 + 5), 100);

        if (next >= 100) {
          clearTimer();
          setIsUploading(false);
          onFileSelect(file);
        }

        return next;
      });
    }, 200);
  }

  return (
    <div className="file-upload">
      <label htmlFor="file-upload">
        {t("files.chooseFile")}
      </label>

      <input
        id="file-upload"
        type="file"
        onChange={handleChange}
        disabled={isUploading}
        aria-describedby="file-help"
      />

      <p id="file-help">
        {t("files.fileHelp")}
      </p>

      {isUploading && (
        <div className="upload-progress" role="status">
          <progress
            value={uploadProgress}
            max="100"
            aria-label={t("files.uploadProgress", {
              progress: uploadProgress,
            })}
          />

          <span className="upload-progress-text">
            {uploadProgress}%
          </span>
        </div>
      )}
    </div>
  );
}

export default FileUpload;