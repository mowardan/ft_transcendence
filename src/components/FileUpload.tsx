type FileUploadProps = {
  onFileSelect: (file: File) => void;
};

function FileUpload({
  onFileSelect,
}: FileUploadProps) {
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
        Choose a file
      </label>

      <input
        id="file-upload"
        type="file"
        onChange={handleChange}
        aria-describedby="file-help"
      />

      <p id="file-help">
        Select a file from your device.
      </p>
    </div>
  );
}

export default FileUpload;