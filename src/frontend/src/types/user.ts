export type UpdateProfileRequest = {
    fullName: string;
    email: string;
};

export type ChangePasswordRequest = {
    currentPassword: string;
    newPassword: string;
};