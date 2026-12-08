const nodemailer = require('nodemailer');

require('dotenv').config({
    quiet: true,
});

const transporter = nodemailer.createTransport({
    service: 'gmail',
    secure: true,
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_APP_PASSWORD
    }
});

module.exports = transporter;