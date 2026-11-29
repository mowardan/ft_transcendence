export type UpdateProfileRequest = {
    fullName: string;
    email: string;
};

export type ChangePasswordRequest = {
    currentPassword: string;
    newPassword: string;
};

export type UserProfile = {
    id: string;
    fullName: string;
    email: string;
};