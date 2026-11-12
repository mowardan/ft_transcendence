jest.mock('../models', () => ({
    User: {
        findByPk: jest.fn(),
        update: jest.fn()
    }
}));

jest.mock('../services/totpService', () => ({
    generalEnrollement: jest.fn(),
    verifyTotp: jest.fn()
}));

jest.mock('../utils/totpCrypto', () => ({
    encryptTotpSecret: jest.fn(),
    decryptTotpSecret: jest.fn()
}));

const jwt = require('jsonwebtoken');
const { User } = require('../models');
const { generalEnrollement, verifyTotp } = require('../services/totpService');
const { decryptTotpSecret, encryptTotpSecret } = require('../utils/totpCrypto');
const {
    disableTotp,
    totpController,
    verifyTotpLogin
} = require('../controllers/totpController');

const response = () => ({
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
    cookie: jest.fn().mockReturnThis(),
    clearCookie: jest.fn().mockReturnThis()
});

describe('TOTP authentication', () => {
    let user;

    beforeEach(() => {
        process.env.MFA_CHALLENGE_SECRET = 'test-challenge-secret';
        process.env.JWT_SECRET_KEY = 'test-app-secret';
        process.env.JWT_EXPIRATION_TIME = '2h';

        user = {
            id: 7,
            email: 'user@example.com',
            totp_enabled: true,
            totp_secret_encrypted: 'encrypted-secret',
            mfa_challenge_jti: 'test-jti',
            update: jest.fn().mockResolvedValue(undefined)
        };
        User.findByPk.mockResolvedValue(user);
        User.update.mockResolvedValue([1]);
        verifyTotp.mockResolvedValue(true);
        decryptTotpSecret.mockReturnValue('test-totp-secret');
        encryptTotpSecret.mockReturnValue('encrypted-secret');
    });

    test('uses the application JWT secret after a successful 2FA login', async () => {
        const challenge = jwt.sign(
            { sub: user.id, purpose: 'mfa-challenge', jti: user.mfa_challenge_jti },
            process.env.MFA_CHALLENGE_SECRET,
            { expiresIn: '5m' }
        );
        const res = response();

        await verifyTotpLogin({ body: { challenge, code: '123456' } }, res, (err) => {
            throw err;
        });

        expect(res.status).toHaveBeenCalledWith(200);
        expect(User.update).toHaveBeenCalledWith(
            { mfa_challenge_jti: null },
            {
                where: {
                    id: user.id,
                    mfa_challenge_jti: user.mfa_challenge_jti,
                    totp_enabled: true
                }
            }
        );
        const token = res.cookie.mock.calls[0][1];
        expect(jwt.verify(token, process.env.JWT_SECRET_KEY).id).toBe(user.id);
    });

    test('rejects an MFA challenge that another request already consumed', async () => {
        const challenge = jwt.sign(
            { sub: user.id, purpose: 'mfa-challenge', jti: user.mfa_challenge_jti },
            process.env.MFA_CHALLENGE_SECRET,
            { expiresIn: '5m' }
        );
        User.update.mockResolvedValue([0]);
        const res = response();

        await verifyTotpLogin({ body: { challenge, code: '123456' } }, res, (err) => {
            throw err;
        });

        expect(User.update).toHaveBeenCalledWith(
            { mfa_challenge_jti: null },
            {
                where: {
                    id: user.id,
                    mfa_challenge_jti: user.mfa_challenge_jti,
                    totp_enabled: true
                }
            }
        );
        expect(res.status).toHaveBeenCalledWith(401);
        expect(res.cookie).not.toHaveBeenCalled();
    });

    test('does not replace an enabled authenticator during enrollment', async () => {
        const res = response();

        await totpController({ user, body: {} }, res);

        expect(res.status).toHaveBeenCalledWith(409);
        expect(generalEnrollement).not.toHaveBeenCalled();
        expect(user.update).not.toHaveBeenCalled();
    });

    test('disables 2FA only after the current code is verified', async () => {
        const res = response();

        await disableTotp({ user, body: { code: '123456' } }, res, (err) => {
            throw err;
        });

        expect(user.update).toHaveBeenCalledWith({
            totp_enabled: false,
            totp_secret_encrypted: null
        });
        expect(res.status).toHaveBeenCalledWith(200);
    });

    test('keeps 2FA enabled when the disable code is wrong', async () => {
        verifyTotp.mockResolvedValue(false);
        const res = response();

        await disableTotp({ user, body: { code: '123456' } }, res, (err) => {
            throw err;
        });

        expect(user.update).not.toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(401);
    });
});
