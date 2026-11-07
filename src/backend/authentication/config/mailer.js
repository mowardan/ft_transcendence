const nodemailer = require('nodemailer');
require('dotenv').config();

const port = Number(process.env.SMTP_PORT || 465);

const transporter = nodemailer.createTransport({
    service: 'gmail',
    jsonTransport: true,
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_APP_PASSWORD
    }
});

module.exports = transporter;