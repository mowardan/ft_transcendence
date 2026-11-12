const QRCode = require('qrcode');
const otplibPromise = import('otplib');

async function  verifyTotp(secret, code) {
    const { verify } = await otplibPromise;

    const result = await verify({
        secret,
        token: code
    });
    return result.valid;
}

async function generalEnrollement(email) {
    const { generateURI, generateSecret } = await import('otplib');
    const secret = generateSecret();
    const uri = generateURI({
        issuer: 'Secure File Sharing',
        label: email,
        secret
    });
    const qrCode = await QRCode.toDataURL(uri);
    return { secret, qrCode }
}

module.exports = { generalEnrollement, verifyTotp }