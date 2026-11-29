
process.env.JWT_SECRET_KEY = "test-only-jwt-secret";
process.env.JWT_EXPIRATION_TIME = "2h";

// Mock the models before importing the service under test.
jest.mock("../models", () => ({
    User: {
        findOne: jest.fn(),
        findByPk: jest.fn(),
        create: jest.fn(),
        sequelize: {
            transaction: jest.fn(async (callback) => callback({}))
        }
    },
    Oauth_account: {
        findOne: jest.fn(),
        create: jest.fn()
    }
}));

jest.mock("../services/notificationService", () => jest.fn().mockResolvedValue());

const jwt = require("jsonwebtoken");

const { User, Oauth_account: oauthUser } = require("../models");
const sendNotification = require("../services/notificationService");

const {
    verifyGoogleOAuth
} = require("../services/googleOAuthVerify");

const profile = {
    provider: "google",
    _json: {
        sub: "google-sub-123",
        name: "Test User",
        email: "test@example.com",
        email_verified: true,
        picture: "https://example.com/avatar.png"
    }
};

const existingUser = {
    id: 42,
    username: "Test User",
    email: "test@example.com"
};

async function runSuccessfulVerification() {
    const done = jest.fn();

    await verifyGoogleOAuth(
        "mock-access-token",
        null,
        profile,
        done
    );

    expect(done).toHaveBeenCalledTimes(1);

    const [error, payload] = done.mock.calls[0];

    if (error) {
        throw error;
    }

    expect(payload).toBeDefined();

    return payload;
}

function configureNewUser(newUser) {
    oauthUser.findOne.mockResolvedValue(null);
    User.findOne.mockResolvedValue(null);
    User.create.mockResolvedValue(newUser);

    oauthUser.create.mockResolvedValue({
        id: 7,
        user_id: newUser.id,
        provider: "google",
        provider_user_id: profile._json.sub,
        granted_scopes: ["openid", "email", "profile"]
    });
}

describe("Google OAuth verification", () => {
    beforeEach(() => {
        jest.clearAllMocks();
        jest.spyOn(console, "log").mockImplementation(() => {});
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    test("finds an existing OAuth identity without creating duplicates", async () => {
        oauthUser.findOne.mockResolvedValue({
            id: 7,
            user_id: existingUser.id,
            provider: "google",
            provider_user_id: profile._json.sub
        });

        User.findByPk.mockResolvedValue(existingUser);

        const payload = await runSuccessfulVerification();

        expect(oauthUser.findOne).toHaveBeenCalledWith({
            where: {
                provider: "google",
                provider_user_id: profile._json.sub
            }
        });

        expect(User.findByPk).toHaveBeenCalledWith(existingUser.id);
        expect(User.findOne).not.toHaveBeenCalled();
        expect(User.create).not.toHaveBeenCalled();
        expect(oauthUser.create).not.toHaveBeenCalled();

        expect(payload.user).toMatchObject({
            id: existingUser.id,
            email: existingUser.email
        });

        const claims = jwt.verify(
            payload.token,
            process.env.JWT_SECRET_KEY
        );

        expect(claims.id).toBe(existingUser.id);
    });

    test("creates a new local user and OAuth account", async () => {
        const newUser = {
            id: 84,
            username: "Test User",
            email: "test@example.com"
        };

        configureNewUser(newUser);

        const payload = await runSuccessfulVerification();

        expect(oauthUser.findOne).toHaveBeenCalledWith({
            where: {
                provider: "google",
                provider_user_id: profile._json.sub
            }
        });

        expect(User.findOne).toHaveBeenCalledWith({
            where: { email: profile._json.email },
            attributes: ['email']
        });

        expect(User.create).toHaveBeenCalledWith(
            expect.objectContaining({
                username: profile._json.name,
                email: profile._json.email,
                picture_url: profile._json.picture,
                email_verified: true,
                createdAt: expect.any(Date)
            }),
            expect.objectContaining({
                fields: ["username", "email", "password", "picture_url", "email_verified", "createdAt"],
                transaction: expect.any(Object)
            })
        );

        expect(oauthUser.create).toHaveBeenCalledWith(
            expect.objectContaining({
                user_id: newUser.id,
                provider: "google",
                provider_user_id: profile._json.sub,
                granted_scopes: ["email", "profile"]
            }),
            expect.objectContaining({
                transaction: expect.any(Object)
            })
        );
        expect(sendNotification).toHaveBeenCalledWith(newUser, {
            event: "google_account_created"
        });

        expect(payload.user).toMatchObject({
            id: newUser.id,
            email: newUser.email
        });

        expect(payload.token).toEqual(expect.any(String));

        const claims = jwt.verify(
            payload.token,
            process.env.JWT_SECRET_KEY
        );

        expect(claims.id).toBe(newUser.id);
    });

    test("does not automatically link an existing email to a new Google identity", async () => {
        oauthUser.findOne.mockResolvedValue(null);
        User.findOne.mockResolvedValue(existingUser);

        const done = jest.fn();

        await verifyGoogleOAuth(
            "mock-access-token",
            null,
            profile,
            done
        );

        expect(done).toHaveBeenCalledTimes(1);

        const [error, payload, info] = done.mock.calls[0];

        expect(error).toBeNull();
        expect(payload).toBeFalsy();
        expect(info).toEqual({ code: 'OAUTH_ACCOUNT_NOT_LINKED' });

        expect(User.create).not.toHaveBeenCalled();
        expect(oauthUser.create).not.toHaveBeenCalled();
        expect(User.sequelize.transaction).not.toHaveBeenCalled();
    });

    test("rejects an unverified Google email", async () => {
        const done = jest.fn();
        const unverifiedProfile = {
            ...profile,
            _json: { ...profile._json, email_verified: false }
        };

        await verifyGoogleOAuth(
            "mock-access-token",
            null,
            unverifiedProfile,
            done
        );

        expect(done).toHaveBeenCalledTimes(1);
        const [error, payload] = done.mock.calls[0];
        expect(error).toBeInstanceOf(Error);
        expect(error.message).toMatch(/missing required identity fields/i);
        expect(payload).toBeNull();

        expect(oauthUser.findOne).not.toHaveBeenCalled();
        expect(User.findOne).not.toHaveBeenCalled();
        expect(User.findByPk).not.toHaveBeenCalled();
        expect(User.create).not.toHaveBeenCalled();
        expect(oauthUser.create).not.toHaveBeenCalled();
    });

    test("rejects a Google profile missing its email", async () => {
        const done = jest.fn();
        const incompleteProfile = {
            ...profile,
            _json: { ...profile._json, email: undefined }
        };

        await verifyGoogleOAuth(
            "mock-access-token",
            null,
            incompleteProfile,
            done
        );

        expect(done).toHaveBeenCalledTimes(1);
        const [error, payload] = done.mock.calls[0];
        expect(error).toBeInstanceOf(Error);
        expect(error.message).toMatch(/missing required identity fields/i);
        expect(payload).toBeNull();

        expect(oauthUser.findOne).not.toHaveBeenCalled();
        expect(User.findOne).not.toHaveBeenCalled();
        expect(User.findByPk).not.toHaveBeenCalled();
        expect(User.create).not.toHaveBeenCalled();
        expect(oauthUser.create).not.toHaveBeenCalled();
    });

    test("issues a JWT containing the local user's ID, not Google's sub", async () => {
        const newUser = {
            id: 123,
            username: "Test User",
            email: "test@example.com"
        };

        configureNewUser(newUser);

        const payload = await runSuccessfulVerification();

        expect(payload.token).toEqual(expect.any(String));

        const claims = jwt.verify(
            payload.token,
            process.env.JWT_SECRET_KEY
        );

        expect(claims.id).toBe(newUser.id);
        expect(claims.id).not.toBe(profile._json.sub);
    });

    test("rejects an OAuth record linked to a nonexistent local user", async () => {
        oauthUser.findOne.mockResolvedValue({
            id: 7,
            user_id: 999,
            provider: "google",
            provider_user_id: profile._json.sub
        });

        User.findByPk.mockResolvedValue(null);

        const done = jest.fn();

        await verifyGoogleOAuth(
            "mock-access-token",
            null,
            profile,
            done
        );

        expect(done).toHaveBeenCalledTimes(1);

        const [error, payload] = done.mock.calls[0];

        expect(error).toBeInstanceOf(Error);
        expect(error.message).toMatch(/nonexistent local user/i);
        expect(payload).toBeNull();

        expect(User.create).not.toHaveBeenCalled();
        expect(oauthUser.create).not.toHaveBeenCalled();
    });
});
