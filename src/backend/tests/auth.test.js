let mockVerificationToken;

jest.mock('../services/sendVerificationEmail', () => ({
    sendVerificationEmail: jest.fn(async (_email, _userId, token) => {
        mockVerificationToken = token;
    })
}));

const request = require("supertest");
const passport = require("passport");
const jwt = require("jsonwebtoken");
const crypto = require("node:crypto");
require('dotenv').config({
    path: require('node:path').resolve(__dirname, '../../../../.env'),
    quiet: true
});
const app = require("../app");
const { User } = require("../models");
const db = require('../models');

const { runMigrations, sequelize: migrationSequelize } = require('../utils/umzug');

const loginPath = "/api/auth/login";
const protectedPath = "/api/auth/me";
const secret = process.env.JWT_SECRET_KEY;

let validToken;
let validCookie;
let userId;
let testEmail;
let testPassword;

beforeAll(async () => {
    if (!secret) {
        throw new Error("JWT_SECRET_KEY must be configured for tests");
    }
    const testId = crypto.randomBytes(2).toString('hex');
    const username = `test${testId}`;
    testEmail = `auth-${testId}@example.com`;
    testPassword = `Test-${testId}-Password!`;

    await runMigrations();
    const registerResponse = await request(app)
        .post("/api/auth/register")
        .send({
            fullName: username,
            email: testEmail,
            password: testPassword
        });
    expect(registerResponse.statusCode).toBe(201);

    const registeredUser = await User.findOne({ where: { email: testEmail } });
    expect(registeredUser).not.toBeNull();
    userId = registeredUser.id;

    expect(mockVerificationToken).toEqual(expect.any(String));
    const verificationResponse = await request(app)
        .post("/api/verify-email")
        .send({ token: mockVerificationToken });
    expect(verificationResponse.statusCode).toBe(200);

    const response = await request(app)
        .post(loginPath)
        .send({
            email: testEmail,
            password: testPassword
        });

    if (response.statusCode !== 200) {
        throw new Error(
            `Login setup failed: HTTP ${response.statusCode}; ` +
            `response=${JSON.stringify(response.body)}`
        );
    }
    const setCookies = response.headers["set-cookie"] || [];
    const tokenCookie = setCookies.find((cookie) => cookie.startsWith("token="));
    validCookie = tokenCookie?.split(";")[0];
    validToken = validCookie?.slice("token=".length);
    if (typeof validToken !== "string") {
        throw new Error("Login response did not set the JWT cookie");
    }

    const payload = jwt.verify(validToken, secret);

    if (payload.id === undefined) {
        throw new Error("JWT must contain an id claim");
    }
    expect(payload.id).toBe(userId);
});

describe("JWT authentication", () => {
    test("accepts a valid JWT", async () => {
        await request(app)
            .get(protectedPath)
            .set("Cookie", validCookie)
            .expect(200);
    });

    test("rejects a missing JWT", async () => {
        await request(app)
            .get(protectedPath)
            .expect(401);
    });

    test("rejects a malformed JWT", async () => {
        await request(app)
            .get(protectedPath)
            .set("Cookie", "token=abc.def.xyz")
            .expect(401);
    });

    test("rejects a token signed with the wrong secret", async () => {
        const forgedToken = jwt.sign(
            { id: userId },
            "a-different-test-secret",
            { expiresIn: "5m" }
        );

        await request(app)
            .get(protectedPath)
            .set("Cookie", `token=${forgedToken}`)
            .expect(401);
    });

    test("rejects an expired JWT", async () => {
        const expiredToken = jwt.sign(
            {
                id: userId,
                exp: Math.floor(Date.now() / 1000) - 60
            },
            secret
        );

        await request(app)
            .get(protectedPath)
            .set("Cookie", `token=${expiredToken}`)
            .expect(401);
    });

    test("rejects an incorrect password", async () => {
        const response = await request(app)
            .post(loginPath)
            .send({
                email: testEmail,
                password: "hellw1234",
            });

        expect(response.statusCode).toBe(401);
        expect(response.headers["set-cookie"]).toBeUndefined();
    });
});

describe("Google OAuth", () => {
    test("redirects to Google's authorization page", async () => {
        const response = await request(app)
            .get("/api/auth/google");

        expect(response.statusCode).toBe(302);
        expect(response.headers.location)
            .toContain("accounts.google.com");
    });
});


describe("Google OAuth callback", () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    test("sets the JWT cookie and redirects after success", async () => {
        const initiationResponse = await request(app)
            .get("/api/auth/google");
        const state = new URL(initiationResponse.headers.location)
            .searchParams.get("state");
        const oauthStateCookie = (initiationResponse.headers["set-cookie"] || [])
            .find((cookie) => cookie.startsWith("oauth_state="))
            ?.split(";")[0];

        expect(state).toEqual(expect.any(String));
        expect(oauthStateCookie).toEqual(expect.any(String));

        const fakePayload = {
            user: {
                id: 42,
                username: "test-user",
                email: "test@example.com"
            },
            token: "test.jwt.token"
        };

        const originalAuthenticate =
            passport.authenticate.bind(passport);

        jest.spyOn(passport, "authenticate")
            .mockImplementation((strategy, options, callback) => {
                if (strategy === "google" &&
                    typeof callback === "function") {
                    return (req, res, next) => {
                        callback(null, fakePayload);
                    };
                }

                return originalAuthenticate(
                    strategy,
                    options,
                    callback
                );
            });

        const response = await request(app)
            .get(`/api/auth/google/redirect?state=${encodeURIComponent(state)}`)
            .set("Cookie", oauthStateCookie);

        expect(response.statusCode).toBe(302);
        expect(response.headers.location)
            .toBe(`${process.env.APP_BASE_URL}/dashboard`);

        const cookies = response.headers["set-cookie"] || [];

        expect(cookies.some(
            cookie => cookie.startsWith("token=")
        )).toBe(true);

        expect(cookies.some(
            cookie => /httponly/i.test(cookie)
        )).toBe(true);
    });
});

afterAll(async () => {
    try {
        if (userId !== undefined) {
            await User.destroy({ where: { id: userId } });
        }
    } finally {
        await Promise.all([
            db.sequelize.close(),
            migrationSequelize.close()
        ]);
    }
})
