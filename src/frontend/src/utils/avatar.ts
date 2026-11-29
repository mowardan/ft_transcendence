/**
 * Sanitizes and validates an avatar URL.
 * Returns the URL if it is a valid http(s), relative, or data URI.
 * Rejects 'null', 'undefined', empty strings, and non-string inputs.
 */
export function sanitizeAvatarUrl(url: unknown): string {
  if (!url || typeof url !== "string") return "";
  const trimmed = url.trim();
  if (
    trimmed === "null" ||
    trimmed === "undefined" ||
    trimmed === "" ||
    trimmed === "[object Object]"
  ) {
    return "";
  }
  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("/") ||
    trimmed.startsWith("data:image/")
  ) {
    return trimmed;
  }
  return "";
}
