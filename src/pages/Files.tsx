import { useState } from "react";

import Card from "../components/Card";
import FileCard from "../components/FileCard";
import FileUpload from "../components/FileUpload";
import Modal from "../components/Modal";

function Files() {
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
      alert(`Copied "${file.name}" to clipboard!`);
    }
  }

  return (
    <>
      <h1>My Files</h1>

      <Card>
        <h2>Upload a file</h2>
        <FileUpload onFileSelect={handleFileSelect} />
      </Card>

      <section aria-labelledby="files-heading">
        <h2 id="files-heading">Selected file</h2>

        {file ? (
          <FileCard
            file={file}
            onDownload={handleDownload}
            onShare={handleShare}
            onDelete={() => setShowDeleteModal(true)}
          />
        ) : (
          <p>No file selected.</p>
        )}
      </section>

      {showDeleteModal && (
        <Modal
          title="Delete file"
          onClose={() => setShowDeleteModal(false)}
        >
          <p>
            Are you sure you want to remove{" "}
            {file ? <strong>{file.name}</strong> : "this file"}?
          </p>

          <button type="button" onClick={handleDelete}>
            Delete
          </button>

          <button
            type="button"
            onClick={() => setShowDeleteModal(false)}
          >
            Cancel
          </button>
        </Modal>
      )}
    </>
  );
}

export default Files;
