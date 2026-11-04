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
  _token: string,
  data: UpdateProfileRequest
) {
  return apiRequest<{ msg?: string; message?: string }>("/api/auth/users/me", {
    method: "PATCH",
    credentials: "include",
    body: JSON.stringify({
      fullName: data.fullName,
    }),
  });
}

export function changePassword(
  token: string,
  data: ChangePasswordRequest
) {
  return apiRequest<{ msg?: string; message?: string }>(
    "/api/auth/update-password",
    {
      method: "PATCH",
      token,
      credentials: "include",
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

export function updateEmailNotification(
  token: string,
  email_notification: boolean
) {
  return apiRequest<{ msg?: string; message?: string; email_notification?: boolean }>(
    "/api/auth/email-notif",
    {
      method: "PATCH",
      token,
      credentials: "include",
      body: JSON.stringify({
        email_notification,
        emailNotifStatus: email_notification,
      }),
    }
  );
}

