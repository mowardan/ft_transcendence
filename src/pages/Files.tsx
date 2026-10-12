import { useState } from "react";
import { useTranslation } from "react-i18next";

import Card from "../components/Card";
import FileCard from "../components/FileCard";
import FileUpload from "../components/FileUpload";
import Modal from "../components/Modal";

function Files() {
  const { t } = useTranslation();
  const [file, setFile] = useState<File | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  function handleFileSelect(selectedFile: File) {
    setFile(selectedFile);
  }

  function handleDelete() {
    setFile(null);
    setShowDeleteModal(false);
  }

  function handleDownload() {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function handleShare() {
    if (!file) return;
    if (navigator.share) {
      navigator
        .share({
          title: file.name,
          text: `Shared file: ${file.name}`,
        })
        .catch(() => {});
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(`File: ${file.name}`);
    }
  }

  return (
    <>
      <h1>{t("files.title")}</h1>

      <Card>
        <h2>{t("files.uploadTitle")}</h2>
        <FileUpload onFileSelect={handleFileSelect} />
      </Card>

      <section aria-labelledby="files-heading">
        <h2 id="files-heading">{t("files.selectedFile")}</h2>

        {file ? (
          <FileCard
            file={file}
            onDownload={handleDownload}
            onShare={handleShare}
            onDelete={() => setShowDeleteModal(true)}
          />
        ) : (
          <p>{t("files.noFile")}</p>
        )}
      </section>

      {showDeleteModal && (
        <Modal
          title={t("files.deleteTitle")}
          onClose={() => setShowDeleteModal(false)}
        >
          <p className="modal-message">
            {file
              ? t("files.deleteMessage", { name: file.name })
              : t("files.deleteMessageGeneric")}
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
              {t("common.delete")}
            </button>
          </div>
        </Modal>
      )}

    </>
  );
}

export default Files;
