import { useTranslation } from "react-i18next";

type FileUploadProps = {
  onFileSelect: (file: File) => void;
};

function FileUpload({
  onFileSelect,
}: FileUploadProps) {
  const { t } = useTranslation();

  function handleChange(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];

    if (file) {
      onFileSelect(file);
    }
  }

  return (
    <div>
      <label htmlFor="file-upload">
        {t("files.chooseFile")}
      </label>

      <input
        id="file-upload"
        type="file"
        onChange={handleChange}
        aria-describedby="file-help"
      />

      <p id="file-help">
        {t("files.fileHelp")}
      </p>
    </div>
  );
}

export default FileUpload;