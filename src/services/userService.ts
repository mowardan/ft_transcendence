import { apiRequest } from "./api";
import type {
  ChangePasswordRequest,
  UpdateProfileRequest,
  UserProfile,
} from "../types/user";

export function getProfile(token: string) {
  return apiRequest<UserProfile>("/api/auth/me", {
    method: "GET",
    token,
  });
}

export function updateProfile(
  token: string,
  data: UpdateProfileRequest
) {
  return apiRequest<UserProfile>("/api/users/me", {
    method: "PATCH",
    token,
    body: JSON.stringify(data),
  });
}

export function changePassword(
  token: string,
  data: ChangePasswordRequest
) {
  return apiRequest<{ message: string }>(
    "/api/auth/update-password",
    {
      method: "PATCH",
      token,
      body: JSON.stringify(data),
    }
  );
}

export function updateAvatar(token: string, avatarUrl: string) {
  return apiRequest<{ message?: string; status?: string; avatarUrl?: string }>(
    "/api/auth/avatar",
    {
      method: "PATCH",
      token,
      body: JSON.stringify({ avatarUrl }),
    }
  );
}

