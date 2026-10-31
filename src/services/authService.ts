import { apiRequest } from "./api";
import type {
  LoginRequest,
  RegisterRequest,
  AuthResponse,
} from "../types/auth";



export function login(data: LoginRequest) {
  return apiRequest<AuthResponse>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function register(data: RegisterRequest) {
  return apiRequest<AuthResponse>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function resendVerification(email: string) {
  return apiRequest<{ status?: string; msg?: string; message?: string }>(
    "/api/auth/resend-verification",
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
