const crypto = require('crypto');
const { buffer } = require('stream/consumers');

function getKey() {
    const key = Buffer.from(
        process.env.TOTP_ENCRYPTION_KEY || '',
        'base64'
    );

    if (key.length !== 32) {
        throw new Error('Invalid ')
    }
    return key;
}

function encryptTotpSecret(secret) {
    try {
        const iv = crypto.randomBytes(12);
    
        const cipher = crypto.createCipheriv(
            'aes-256-gcm',
            getKey(),
            iv
        );
        
        const encrypted = Buffer.concat([
            cipher.update(secret, 'utf-8'),
            cipher.final()
        ]);
    
        return Buffer.concat([
            iv,
            cipher.getAuthTag(),
            encrypted
        ]).toString('base64');
    } catch (err) {
        console.log('Cipher creation failed: ', err);
        throw err;
    }
}

function decryptTotpSecret(value) {
    const data = Buffer.from(value, 'base64');
    if (data.length < 29) {
        throw new Error('Invalid encrypted TOTP secret.');
    }
    const iv = data.subarray(0, 12);
    const authTag = data.subarray(12, 28);
    const encrypted = data.subarray(28);

    const decipher = crypto.createDecipheriv(
        'aes-256-gcm',
        getKey(),
        iv
    );
    decipher.setAuthTag(authTag);

    return Buffer.concat([
        decipher.update(encrypted),
        decipher.final()
    ]).toString('utf-8');
}

module.exports = { encryptTotpSecret, decryptTotpSecret }