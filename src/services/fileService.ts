import { apiRequest } from "./api";
import type { ApiFile, ApiFileListResponse } from "../types/files";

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
export function setStoredApiKey(key: string, id?: number | string): void {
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
  page?: number;
  limit?: number;
  search?: string;
  sort?: "created_at" | "filename" | "size_bytes" | string;
  order?: "asc" | "desc";
  mime_type?: string;
}

// GET /api/v1/files - fetch files with filters
export async function listPublicFiles(
  apiKey: string,
  params: ListFilesParams = {}
): Promise<ApiFileListResponse> {
  const query = new URLSearchParams();

  if (params.page && params.page > 0) {
    query.set("page", String(params.page));
  }
  if (params.limit && params.limit > 0) {
    query.set("limit", String(params.limit));
  }
  if (params.search && params.search.trim()) {
    query.set("search", params.search.trim().slice(0, 100));
  }
  if (params.sort) {
    query.set("sort", params.sort);
  }
  if (params.order) {
    query.set("order", params.order);
  }
  if (params.mime_type) {
    query.set("mime_type", params.mime_type);
  }

  const queryString = query.toString();
  const endpoint = `/api/v1/files${queryString ? `?${queryString}` : ""}`;

  const res = await fetch(endpoint, {
    method: "GET",
    headers: {
      "x-api-key": apiKey.trim(),
    },
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => null);
    throw new Error(
      errorData?.msg || errorData?.message || `Failed to fetch files (${res.status})`
    );
  }

  return res.json();
}

// GET /api/v1/files/:id - fetch single file metadata
export async function getPublicFile(
  apiKey: string,
  id: number | string
): Promise<ApiFile> {
  const res = await fetch(`/api/v1/files/${id}`, {
    method: "GET",
    headers: {
      "x-api-key": apiKey.trim(),
    },
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => null);
    throw new Error(
      errorData?.msg || errorData?.message || `Failed to fetch file #${id}`
    );
  }

  const data = await res.json();
  return data.file;
}

// POST /api/v1/files - upload file via multipart
export async function uploadPublicFile(
  apiKey: string,
  file: File
): Promise<ApiFile> {
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch("/api/v1/files", {
    method: "POST",
    headers: {
      "x-api-key": apiKey.trim(),
    },
    body: formData,
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => null);
    throw new Error(
      errorData?.msg ||
        errorData?.message ||
        `Upload failed with status ${res.status}`
    );
  }

  const data = await res.json();
  return data.file;
}

// PUT /api/v1/files/:id - rename file
export async function updatePublicFilename(
  apiKey: string,
  id: number | string,
  filename: string
): Promise<{ msg: string }> {
  const res = await fetch(`/api/v1/files/${id}`, {
    method: "PUT",
    headers: {
      "x-api-key": apiKey.trim(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ filename: filename.trim() }),
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => null);
    throw new Error(
      errorData?.msg || errorData?.message || `Failed to rename file #${id}`
    );
  }

  return res.json();
}

// DELETE /api/v1/files/:id - remove file
export async function deletePublicFile(
  apiKey: string,
  id: number | string
): Promise<void> {
  const res = await fetch(`/api/v1/files/${id}`, {
    method: "DELETE",
    headers: {
      "x-api-key": apiKey.trim(),
    },
  });

  if (!res.ok && res.status !== 204) {
    const errorData = await res.json().catch(() => null);
    throw new Error(
      errorData?.msg || errorData?.message || `Failed to delete file #${id}`
    );
  }
}
