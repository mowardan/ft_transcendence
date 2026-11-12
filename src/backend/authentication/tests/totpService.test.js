const { generate, generateSecret } = require('otplib');
const { verifyTotp } = require('../services/totpService');

describe('TOTP verification', () => {
    test('accepts a code generated from the same secret', async () => {
        const secret = generateSecret();
        const code = await generate({ secret });

        await expect(verifyTotp(secret, code)).resolves.toBe(true);
    });

    test('rejects a different six-digit code', async () => {
        const secret = generateSecret();
        const validCode = await generate({ secret });
        const wrongCode = String((Number(validCode) + 1) % 1_000_000).padStart(6, '0');

        await expect(verifyTotp(secret, wrongCode)).resolves.toBe(false);
    });
});
