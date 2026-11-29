const QRCode = require('qrcode');
const { generateSecret, verify, generateURI } = require('otplib');

async function verifyTotp(secret, code) {

    const result = await verify({
        secret,
        token: code
    });
    return result.valid;
}

async function generalEnrollement(email) {
    const secret = generateSecret();
    const uri = generateURI({
        issuer: 'Secure File Sharing',
        label: email,
        secret,
    });
    const qrCode = await QRCode.toDataURL(uri);
    return { secret, qrCode };
}

module.exports = { generalEnrollement, verifyTotp }