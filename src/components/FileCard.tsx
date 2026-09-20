import { formatFileSize } from "../utils/fileSize";

type FileCardProps = {
  file: File;
  onDelete?: () => void;
  onDownload?: () => void;
  onShare?: () => void;
};

function FileCard({
  file,
  onDelete,
  onDownload,
  onShare,
}: FileCardProps) {
  return (
    <article aria-labelledby={`file-${file.name}`}>
      <h3 id={`file-${file.name}`}>
        {file.name}
      </h3>

      <p>
        File size: {formatFileSize(file.size)}
      </p>

      <p>
        File type:{" "}
        {file.type || "Unknown file type"}
      </p>

      <div>
        {onDownload && (
          <button
            type="button"
            onClick={onDownload}
          >
            Download
          </button>
        )}

        {onShare && (
          <button
            type="button"
            onClick={onShare}
          >
            Share
          </button>
        )}

        {onDelete && (
          <button
            type="button"
            onClick={onDelete}
          >
            Delete
          </button>
        )}
      </div>
    </article>
  );
}

export default FileCard;