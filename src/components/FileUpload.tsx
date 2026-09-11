type FileUploadProps = {
  onFileSelect?: (file: File) => void;
};

function FileUpload({ onFileSelect }: FileUploadProps) {
  function handleChange(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];

    if (file && onFileSelect) {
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
      />
    </div>
  );
}

export default FileUpload;