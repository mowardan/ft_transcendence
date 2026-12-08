export type UpdateProfileRequest = {
    fullName: string;
};

export type ChangePasswordRequest = {
    currentPassword: string;
    newPassword: string;
};