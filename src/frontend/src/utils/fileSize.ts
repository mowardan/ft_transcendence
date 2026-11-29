// 512 MB quota
export const STORAGE_QUOTA = 0.5 * 1024 * 1024 * 1024;

export function calculateStorageUsed(files: { size_bytes?: number }[]): number {
  return files.reduce((acc, file) => acc + (file.size_bytes || 0), 0);
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) {
    return "0 Bytes";
  }

  const units = [
    "Bytes",
    "KB",
    "MB",
    "GB",
    "TB",
  ];

  const index = Math.floor(
    Math.log(bytes) / Math.log(1024)
  );

  const size = bytes / Math.pow(1024, index);

  return `${size.toFixed(2)} ${units[index]}`;
}
