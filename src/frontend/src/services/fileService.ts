import { apiRequest } from "./api";
import type { ApiFile, ApiFileListResponse, ApiShare, SharedWithMeFile, SharedByMeFile } from "../types/files";

const STORAGE_KEY_API_KEY = "app_public_api_key";
const STORAGE_KEY_API_ID = "app_public_api_id";

// get the current user identifier so keys don't leak between accounts
function getCurrentUserKey(): string {
  const email = localStorage.getItem("user_email");
  const id = localStorage.getItem("user_id");
  const username = localStorage.getItem("user_name");
  return (email || id || username || "").trim().toLowerCase();
}

// read stored key for the active user
export function getStoredApiKey(): string {
  const user = getCurrentUserKey();
  if (!user) return "";
  const key = localStorage.getItem(`app_public_api_key_${user}`);
  if (!key || key === "null" || key === "undefined" || key.trim() === "") {
    return "";
  }
  return key.trim();
}

// read stored api id for revoke requests
export function getStoredApiId(): string {
  const user = getCurrentUserKey();
  if (!user) return "";
  const id = localStorage.getItem(`app_public_api_id_${user}`);
  if (!id || id === "null" || id === "undefined" || id.trim() === "") {
    return "";
  }
  return id.trim();
}

// save key to localstorage scoped to this user
function setStoredApiKey(key: string, id?: number | string): void {
  const user = getCurrentUserKey();
  if (!user || !key || key === "null" || key === "undefined") return;

  localStorage.setItem(`app_public_api_key_${user}`, key.trim());
  if (id !== undefined && id !== null) {
    localStorage.setItem(`app_public_api_id_${user}`, String(id));
  }
  // cleanup legacy keys
  localStorage.removeItem(STORAGE_KEY_API_KEY);
  localStorage.removeItem(STORAGE_KEY_API_ID);
}

// remove key on logout or revoke
export function clearStoredApiKey(): void {
  const user = getCurrentUserKey();
  if (user) {
    localStorage.removeItem(`app_public_api_key_${user}`);
    localStorage.removeItem(`app_public_api_id_${user}`);
  }
  localStorage.removeItem(STORAGE_KEY_API_KEY);
  localStorage.removeItem(STORAGE_KEY_API_ID);
}

// generate new key from backend using session cookie
export async function generateApiKey(
  name?: string
): Promise<{ randomKey: string; apiId: number }> {
  const result = await apiRequest<{ randomKey: string; apiId: number }>(
    "/api/auth/api-key/generate",
    {
      method: "POST",
      credentials: "include",
      body: JSON.stringify(name ? { name } : {}),
    }
  );

  if (result?.randomKey) {
    setStoredApiKey(result.randomKey, result.apiId);
  }

  return result;
}

// revoke key
export async function revokeApiKey(
  apiId: number | string
): Promise<{ msg: string }> {
  const result = await apiRequest<{ msg: string }>(
    `/api/auth/api-key/revoke/${apiId}`,
    {
      method: "DELETE",
      credentials: "include",
    }
  );

  clearStoredApiKey();
  return result;
}

export interface ListFilesParams {
  limit?: number;
}

// GET /api/auth/files - fetch files
export async function listPublicFiles(
  params: ListFilesParams = {}
): Promise<ApiFileListResponse> {
  const queryString =
    params.limit && params.limit > 0 ? `?limit=${params.limit}` : "";
  const endpoint = `/api/auth/files${queryString}`;

<<<<<<< HEAD
  const res = await fetch(endpoint, {
=======
  return apiRequest<ApiFileListResponse>(endpoint, {
>>>>>>> d7737e615a51ebca3d9cbd755884376187bf5db5
    method: "GET",
  });
<<<<<<< HEAD

  if (!res.ok) {
    const errorData = await res.json().catch(() => null);
    throw new Error(
      errorData?.msg || errorData?.message || errorData?.errors?.[0]?.msg || `Failed to fetch files (${res.status})`
    );
  }

  return res.json();
=======
>>>>>>> d7737e615a51ebca3d9cbd755884376187bf5db5
}

// POST /api/auth/files - upload file via multipart
export async function uploadPublicFile(
  file: File
): Promise<ApiFile> {
  const formData = new FormData();
  formData.append("file", file);


  const res = await fetch("/api/auth/files", {
    method: "POST",
    credentials: "include",
    body: formData,
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => null);
    throw new Error(
      errorData?.msg ||
      errorData?.message ||
      errorData?.errors?.[0]?.msg ||
      `Upload failed with status ${res.status}`
    );
  }
  
  const data = await res.json();
  return data.file;
}

// PATCH /api/auth/files/:id - rename file
export async function updatePublicFilename(
  id: number | string,
  filename: string
): Promise<{ msg: string }> {
  return apiRequest<{ msg: string }>(`/api/auth/files/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ filename: filename.trim() }),
  });
}

// DELETE /api/auth/files/:id - remove file
export async function deletePublicFile(
  id: number | string
): Promise<void> {
  return apiRequest<void>(`/api/auth/files/${id}`, {
    method: "DELETE",
  });
}

// GET /api/auth/shared/with-me
export async function getSharedWithMe(): Promise<SharedWithMeFile[]> {
  const data = await apiRequest<{ files?: SharedWithMeFile[] }>(
    "/api/auth/shared/with-me",
    {
      method: "GET",
    }
  );
  return data.files || [];
}

// GET /api/auth/shared/by-me 
export async function getSharedByMe(): Promise<SharedByMeFile[]> {
  const data = await apiRequest<{ files?: SharedByMeFile[] }>(
    "/api/auth/shared/by-me",
    {
      method: "GET",
    }
  );
  return data.files || [];
}

// DELETE /api/auth/shared/:shared - remove shared file access
export async function deleteSharedFile(
  shareId: number | string
): Promise<void> {
  return apiRequest<void>(`/api/auth/shared/${shareId}`, {
    method: "DELETE",
  });
}

// POST /api/auth/files/:id/shares
export async function createFileShare(
  fileId: number | string,
  recipientEmail: string,
  expiresAt: string
): Promise<{ share: ApiShare }> {
  return apiRequest<{ share: ApiShare }>(`/api/auth/files/${fileId}/shares`, {
    method: "POST",
    body: JSON.stringify({
      recipient_email: recipientEmail.trim(),
      expires_at: expiresAt,
    }),
  });
}

// GET /api/auth/files/:id/download
export async function downloadPublicFile(
  id: number | string
): Promise<Blob> {


  const res = await fetch(`/api/auth/files/${id}/download`, {
    method: "GET",
    credentials: "include",
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => null);
    throw new Error(
      errorData?.msg ||
      errorData?.message ||
      `Failed to download file #${id} (${res.status})`
    );
  }

  return res.blob();
}
