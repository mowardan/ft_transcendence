const nodemailer = require('nodemailer');

const { getSecret } = require('../services/vaultClient');

require('dotenv').config({
    quiet: true,
});

async function getSmtpPass(params) {
    const smtpPass = await getSecret("smtp");
    return smtpPass.SMTP_APP_PASSWORD;
}

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.SMTP_USER,
        pass: getSmtpPass()
    }
});

module.exports = transporter;