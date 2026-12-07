import { apiRequest } from "./api";
import type { ApiFile, ApiFileListResponse, ApiShare, SharedWithMeFile, SharedByMeFile } from "../types/files";

// generate new key from backend using session cookie
export async function generateApiKey(
  name?: string
): Promise<{ randomKey: string; apiId: number }> {
  return apiRequest<{ randomKey: string; apiId: number }>(
    "/api/auth/api-key/generate",
    {
      method: "POST",
      credentials: "include",
      body: JSON.stringify(name ? { name } : {}),
    }
  );
}

// revoke key
export async function revokeApiKey(
  apiId: number | string
): Promise<{ msg: string }> {
  return apiRequest<{ msg: string }>(
    `/api/auth/api-key/revoke/${apiId}`,
    {
      method: "DELETE",
      credentials: "include",
    }
  );
}

export interface ListFilesParams {
  limit?: number;
}

// GET /api/auth/files - fetch files
export async function listPublicFiles(): Promise<ApiFileListResponse> {

  const endpoint = `/api/auth/files`;

  return apiRequest<ApiFileListResponse>(endpoint, {
    method: "GET",
  });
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
