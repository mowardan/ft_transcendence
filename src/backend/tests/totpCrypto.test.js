const {
    decryptTotpSecret,
    encryptTotpSecret
} = require('../utils/totpCrypto');

const originalEncryptionKey = process.env.TOTP_ENCRYPTION_KEY;

const path = require('path');

require('dotenv').config({
    path: path.resolve(__dirname, '../../../../.env'),
    quiet: true
});

beforeEach(() => {
    process.env.TOTP_ENCRYPTION_KEY = Buffer.alloc(32, 7).toString('base64');
});

afterAll(() => {
    if (originalEncryptionKey === undefined) {
        delete process.env.TOTP_ENCRYPTION_KEY;
    } else {
        process.env.TOTP_ENCRYPTION_KEY = originalEncryptionKey;
    }
});

describe('TOTP secret encryption', () => {
    test('encrypts and decrypts a secret using AES-256-GCM', () => {
        const secret = '1a33e468b272393fbb24c705d6cc8678a128f73afd8a';
        const encrypted = encryptTotpSecret(secret);

        expect(encrypted).not.toContain(secret);
        expect(decryptTotpSecret(encrypted)).toBe(secret);
    });

    test('rejects ciphertext whose authentication tag no longer matches', () => {
        const encrypted = encryptTotpSecret('JBSWY3DPEHPK3PXP');
        const bytes = Buffer.from(encrypted, 'base64');
        bytes[bytes.length - 1] ^= 1;

        expect(() => decryptTotpSecret(bytes.toString('base64'))).toThrow();
    });

    test('rejects an encryption key that is not 32 bytes', () => {
        process.env.TOTP_ENCRYPTION_KEY = Buffer.alloc(16, 7).toString('base64');

        expect(() => encryptTotpSecret('JBSWY3DPEHPK3PXP')).toThrow('Invalid key');
    });
});
