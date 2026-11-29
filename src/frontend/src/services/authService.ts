import { apiRequest } from "./api";

export function resendVerification(email: string) {
  return apiRequest<{ status?: string; msg?: string; message?: string }>(
    "/api/resend-verification",
    {
      method: "POST",
      body: JSON.stringify({ email }),
    }
  );
}

export function logout() {
  return apiRequest<void>("/api/auth/logout", {
    method: "POST",
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json'
    }
  });
}
