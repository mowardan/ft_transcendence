import { useTranslation } from "react-i18next";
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
  const { t } = useTranslation();

  return (
    <article aria-labelledby={`file-${file.name}`}>
      <h3 id={`file-${file.name}`}>
        {file.name}
      </h3>

      <p>
        {t("files.fileSize", {
          size: formatFileSize(file.size),
        })}
      </p>

      <p>
        {t("files.fileType", {
          type: file.type || t("files.unknownType"),
        })}
      </p>

      <div>
        {onDownload && (
          <button type="button" onClick={onDownload}>
            {t("common.download")}
          </button>
        )}

        {onShare && (
          <button type="button" onClick={onShare}>
            {t("common.share")}
          </button>
        )}

        {onDelete && (
          <button type="button" onClick={onDelete}>
            {t("common.delete")}
          </button>
        )}
      </div>
    </article>
  );
}

export default FileCard;