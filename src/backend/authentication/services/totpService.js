const { generateURI, generateSecret } = await import('otplib');
const QRCode = require('qrcode');
const user = require('../models/user');

const secret = generateSecret();

const uri = generateURI({
    issuer: 'Secure file sharing',
    label: user.email,
    secret
});

const qrCode = await QRCode.toDataURL(uri);