const request = require("supertest");
const app = require("../src/app");

describe("Authentication", () => {
    test("login with valid credentials returns a JWT", async () => {
        const response = await request(app)
            .post("/api/auth/login")
            .send({
                username: "alice",
                password: "AlicePassword123"
            });

        expect(response.statusCode).toBe(200);
        expect(response.body.token).toBeDefined();
    });
});