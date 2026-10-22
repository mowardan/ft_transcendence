const { google } = require('googleapis');
const nodEmailer = require('nodemailer');
const { User } = require('../models');

// const oAuth2Client = new google.auth.OAuth2(process.env.GOOGLE_CLIENT_ID, process.env.GOOGLE_CLIENT_SECRET, process.env.GOOGLE_REDIRECT_URL);
// oAuth2Client.setCredentials({ refresh_token: process.env.GOOGLE_REFRESH_TOKEN });

const sendMail = async (req, res) => {
    try {
        const { email } = req.body;
        console.log(email);

        const findUser = await User.findOne({
            where: { email }
        });

        if (!findUser) {
            return res.status(404).json({
                msg: "User with this email was not found.",
            });
        }

        const transport = nodEmailer.createTransport({
            service: 'gmail',
            auth: {
                type: "OAuth2",
                user: "houssamounejar@gmail.com",
                clientId: process.env.GOOGLE_CLIENT_ID,
                clientSecret: process.env.GOOGLE_CLIENT_SECRET,
                refreshToken: process.env.GOOGLE_REFRESH_TOKEN,
                accessToken: process.env.GOOGLE_ACCESS_TOKEN,
            },
        });

        transport.verify((error, success) => {
            if (error) {
                console.error("Connection failed: ", error);
            } else {
                console.log("Transporter is authenticated and ready to go!");
            }
        });
        
        
        const mailOptions = {
            from: `<Secure_file_sharing@outlook.com>`,
            to: `${email}`,
            subject: `Request to reset password from Secure_file_sharing@outlook.com`,
            html: `
            <p><strong>Email:</strong> ${email}</p>
            <p><strong>Submitted from:</strong> <a href="http://localhost:5400/"></p>
            `,
        };
        
        const result = await transport.sendMail(mailOptions);
        return res.json({
            msg: "Email send successfully!",
            status: 200,
            headers: { "Content-Type" : "application/json" },
        });
    } catch (error) {
        return res.json({
            msg: "Email failed to send.",
            status: 500,
            headers: { "Content-Type": "application/json" },
        });
    }
}

module.exports = sendMail;