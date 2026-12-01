export type LoginRequest = {
    email: string;
    password: string;
};

export type RegisterRequest = {
    fullName: string;
    email: string;
    password: string;
};

export type AuthResponse = {
    token?: string;
    user?: User;
};

export type User = {
    id: string;
    fullName: string;
    email: string;
};