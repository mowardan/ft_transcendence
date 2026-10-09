const request = require("supertest");
const jwt = require("jsonwebtoken");
const app = require("../app");

const loginPath = "/api/auth/login";
const protectedPath = "/api/auth/dashboard";
const secret = process.env.JWT_SECRET_KEY;

let validToken;
let userId;

beforeAll(async () => {
    if (!secret) {
        throw new Error("JWT_SECRET must be configured for tests");
    }

    const response = await request(app)
        .post(loginPath)
        .send({
            username: process.env.TEST_USERNAME,
            password: process.env.TEST_PASSWORD
        });

    expect(response.statusCode).toBe(200);
    expect(response.body.token).toEqual(expect.any(String));

    validToken = response.body.token;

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
                username: process.env.TEST_USERNAME,
                password: "DefinitelyWrongPassword!"
            });

        expect(response.statusCode).toBe(401);
    });
});