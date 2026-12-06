jest.mock('../strategies/JWTStrategy', () => ({}));
jest.mock('../strategies/google-auth', () => ({}));
jest.mock('../strategies/passwordReset', () => ({}));
jest.mock('../utils/umzug', () => ({
    ConnectToDB: jest.fn()
}));

jest.mock('../models', () => ({
    sequelize: {
        authenticate: jest.fn()
    }
}));



const request = require('supertest');

require('dotenv').config({ path: require('path').resolve(__dirname, '../.env'), quiet: true });
const app = require('../app');
const { ConnectToDB } = require('../utils/umzug');

describe('Health endpoints', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        ConnectToDB.mockReset();
    });

    test('GET /health/live returns 200 even when the database authentication fails', async () => {
        ConnectToDB.mockRejectedValue(new Error('database unavailable'));

        const response = await request(app)
            .get('/health/live');

        expect(response.statusCode).toBe(200);
        expect(response.body).toEqual({ status: 'ok' });
        expect(ConnectToDB).not.toHaveBeenCalled();
    });

    test('GET /health/ready returns 503 when the database connection fails', async () => {
        ConnectToDB.mockRejectedValue(new Error('database unavailable'));

        const response = await request(app)
            .get('/health/ready');

        expect(response.statusCode).toBe(503);
        expect(response.body).toEqual({ status: 'error' });
        expect(ConnectToDB).toHaveBeenCalledTimes(1);
    });

    test('GET /health/ready returns 200 when the database connection succeeds', async () => {
        ConnectToDB.mockResolvedValue();

        const response = await request(app)
            .get('/health/ready');

        expect(response.statusCode).toBe(200);
        expect(response.body).toEqual({ status: 'ok' });
        expect(ConnectToDB).toHaveBeenCalledTimes(1);
    });
});
