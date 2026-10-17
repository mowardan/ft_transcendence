import { useState } from "react";
import { useTranslation } from "react-i18next";
import Card from "../components/Card";
import FileUpload from "../components/FileUpload";
import FileCard from "../components/FileCard";
import Modal from "../components/Modal";
import { formatFileSize } from "../utils/fileSize";

function SharedFiles() {
  const { t } = useTranslation();
  const [sharedFile, setSharedFile] = useState<File | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  function handleFileSelect(file: File) {
    setSharedFile(file);
  }

  function handleDelete() {
    setSharedFile(null);
    setShowDeleteModal(false);
  }

  function handleDownload() {
    if (!sharedFile) return;
    const url = URL.createObjectURL(sharedFile);
    const a = document.createElement("a");
    a.href = url;
    a.download = sharedFile.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function handleShare() {
    if (!sharedFile) return;
    if (navigator.share) {
      navigator
        .share({
          title: sharedFile.name,
          text: `Shared file: ${sharedFile.name} (${formatFileSize(sharedFile.size)})`,
        })
        .catch(() => {});
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(`Shared File: ${sharedFile.name}`);
    }
  }

  return (
    <>
      <h1>{t("shared.title")}</h1>

      <Card>
        <h2>{t("shared.shareNew")}</h2>
        <FileUpload onFileSelect={handleFileSelect} />
      </Card>

      <section aria-labelledby="shared-heading">
        <h2 id="shared-heading">{t("shared.activeShared")}</h2>
        {sharedFile ? (
          <FileCard
            file={sharedFile}
            onDownload={handleDownload}
            onShare={handleShare}
            onDelete={() => setShowDeleteModal(true)}
          />
        ) : (
          <p>{t("shared.noFiles")}</p>
        )}
      </section>

      {showDeleteModal && (
        <Modal
          title={t("shared.removeTitle")}
          onClose={() => setShowDeleteModal(false)}
        >
          <p className="modal-message">
            {sharedFile
              ? t("shared.removeMessage", { name: sharedFile.name })
              : t("shared.removeMessageGeneric")}
          </p>

          <div className="modal-actions">
            <button
              type="button"
              className="modal-btn-cancel"
              onClick={() => setShowDeleteModal(false)}
            >
              {t("common.cancel")}
            </button>
            <button
              type="button"
              className="modal-btn-danger"
              onClick={handleDelete}
            >
              {t("common.remove")}
            </button>
          </div>
        </Modal>
      )}

    </>
  );
}

export default SharedFiles;
