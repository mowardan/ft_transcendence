import { useEffect, useState } from "react";
import Card from "../components/Card";
import FileUpload from "../components/FileUpload";
import FileCard from "../components/FileCard";
import Modal from "../components/Modal";
import { formatFileSize } from "../utils/fileSize";
import { useNavigate } from "react-router-dom";

function SharedFiles() {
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
      alert(`Copied details for "${sharedFile.name}" to clipboard!`);
    }
  }
  const token = localStorage.getItem("token");
	const navigate = useNavigate();
	useEffect(() => {
		const getResponse = async () => {
			const res = await fetch("/api/auth/dashboard", {
				method: 'GET',
				headers: {
					'Content-Type': 'application/json',
					'Authorization': `Bearer ${token}`,
				},
			});
			if (res.status === 401)
			{
				localStorage.setItem("is_authenticated", "false");
				navigate("/login");
			}
		}
		getResponse();
	}, []);
  return (
    <>
      <h1>Shared With Me</h1>

      <Card>
        <h2>Share a new file</h2>
        <FileUpload onFileSelect={handleFileSelect} />
      </Card>

      <section aria-labelledby="shared-heading">
        <h2 id="shared-heading">Active Shared File</h2>
        {sharedFile ? (
          <FileCard
            file={sharedFile}
            onDownload={handleDownload}
            onShare={handleShare}
            onDelete={() => setShowDeleteModal(true)}
          />
        ) : (
          <p>No shared files yet. Upload a file to test sharing.</p>
        )}
      </section>

      {showDeleteModal && (
        <Modal
          title="Remove shared file"
          onClose={() => setShowDeleteModal(false)}
        >
          <p>
            Are you sure you want to remove{" "}
            {sharedFile ? <strong>{sharedFile.name}</strong> : "this file"} from shared files?
          </p>

          <button type="button" onClick={handleDelete}>
            Remove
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

export default SharedFiles;
