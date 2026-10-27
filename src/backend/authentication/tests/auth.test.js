const request = require("supertest");
const passport = require("passport");
const jwt = require("jsonwebtoken");
const app = require("../app");
const { User } = require("../models");
const db = require('../models');

const { runMigrations } = require('../utils/umzug');
const { use } = require("passport");

const loginPath = "/api/auth/login";
const protectedPath = "/api/auth/dashboard";
const secret = process.env.JWT_SECRET_KEY;


let validToken;
let userId;

beforeAll(async () => {
    if (!secret) {
        throw new Error("JWT_SECRET_KEY must be configured for tests");
    }
    const username = process.env.TEST_USERNAME;
    const email = process.env.TEST_EMAIL;
    const password = process.env.TEST_PASSWORD;
    
    if (!username || !password) {
        throw new Error(
            "TEST_NAME and TEST_PASSWORD must be configured locally"
        );
    }
    runMigrations();
    const registerResponse = await request(app)
        .post("/api/auth/register")
        .send({
            fullName: username,
            email,
            password
        });
    expect(registerResponse.statusCode).toBe(201);

    const response = await request(app)
        .post(loginPath)
        .send({
            email: email,
            password: password
        });

    if (response.statusCode !== 200) {
        throw new Error(
            `Login setup failed: HTTP ${response.statusCode}; ` +
            `response=${JSON.stringify(response.body)}`
        );
    }
    validToken = response.body.user.token;
    console.log(response);
    if (typeof validToken !== "string") {
        throw new Error("Login response did not contain a JWT in body.token");
    }

    const payload = jwt.decode(validToken);

    if (!payload || payload.id === undefined) {
        throw new Error("JWT must contain an id claim");
    }

    userId = payload.id;
});

describe("JWT authentication", () => {
    test("accepts a valid JWT", async () => {
        await request(app)
            .get(protectedPath)
            .set("Authorization", `Bearer ${validToken}`)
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
            .set("Authorization", "Bearer abc.def.xyz")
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
            .set("Authorization", `Bearer ${forgedToken}`)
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
            .set("Authorization", `Bearer ${expiredToken}`)
            .expect(401);
    });

    test("rejects an incorrect password", async () => {
        const response = await request(app)
            .post(loginPath)
            .send({
                email: process.env.TEST_EMAIL,
                password: "hellw1234",
            });

        expect(response.statusCode).toBe(401);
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
            .get("/api/auth/google/redirect");

        expect(response.statusCode).toBe(302);
        expect(response.headers.location)
            .toBe("http://localhost:5400/dashboard");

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
    const email = process.env.TEST_EMAIL;
    await User.destroy({
        where: { email }
    });
    await db.sequelize.close();
})