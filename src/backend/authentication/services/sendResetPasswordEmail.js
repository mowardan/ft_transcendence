const { User } = require('../models');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const transporter = require('../config/mailer');

const getResetKey = (hashedPassword) => {
    return crypto
            .createHmac('sha256', process.env.PASSWORD_RESET_KEY)
            .update(hashedPassword)
            .digest()
}

const sendPasswordResetEmail = async (req, res) => {
    try {
        const { email } = req.body;
        console.log(email);

        const findUser = await User.findOne({
            where: { email }
        });

        if (!findUser || !findUser.password) {
            return res.status(200).json({
                msg: "If an eligible account exists, instructions will be sent.",
            });
        }
        if (findUser && findUser.password) {
            const dynamicSecret = getResetKey(findUser.password);
    
            const token = jwt.sign(
                { id: findUser.id, purpose: 'reset-password' },
                dynamicSecret,
                {
                    expiresIn: '30m',
                }
            )
    
            const resetLinkUrl = new URL(
                '/reset-password',
                process.env.APP_BASE_URL
            );
            resetLinkUrl.searchParams.append('token', token);
            resetLinkUrl.searchParams.append('id', findUser.id);
    
            const resetLink = resetLinkUrl.toString();
            const mailOptions = {
                from: process.env.SMTP_USER,
                to: `${email}`,
                subject: `Reset Your Password - Secure File Sharing`,
                html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 8px;">
                    <h2 style="color: #333333; border-bottom: 2px solid #0056b3; padding-bottom: 10px;">Password Reset Request</h2>
                    
                    <p style="color: #555555; font-size: 16px; line-height: 1.5;">
                        We received a request to reset the password associated with your account (<strong>${email}</strong>).
                    </p>

                    
                    <p style="color: #555555; font-size: 16px; line-height: 1.5;">
                        Click the button below to choose a new password. This link is only valid for <strong>30 minutes</strong>.
                    </p>
                    
                    <div style="text-align: center; margin: 30px 0;">
                        <a href="${resetLink}" style="background-color: #0056b3; color: white; padding: 12px 24px; text-decoration: none; font-weight: bold; border-radius: 4px; display: inline-block;">
                            Reset Password
                        </a>
                    </div>
                    
                    <p style="color: #777777; font-size: 14px; line-height: 1.5;">
                        If the button doesn't work, copy and paste this link into your browser:<br>
                        <span style="color: #0056b3; word-break: break-all;">${resetLink}</span>
                    </p>
                    
                    <hr style="border: 0; border-top: 1px solid #e0e0e0; margin: 30px 0;">
                    
                    <p style="color: #999999; font-size: 12px; line-height: 1.5;">
                        <strong>Security Notice:</strong> If you did not request this change, please ignore this email. Your password will remain secure and unchanged. Do not forward this link to anyone.
                    </p>
                </div>
                `
            };
            
            const result = await transporter.sendMail(mailOptions);
            return res.status(200).json({
                msg: 'If an eligible account exists, instructions will be sent.',
            });
        }
        return res.status(200).json({
            msg: 'If an eligible account exists, instructions will be sent.'
        });
    } catch (error) {
        console.log('Password-reset email failed: ', error);
        return res.status(500).json({
            msg: "Unable to process the request.",
        });
    }
}

module.exports = {sendPasswordResetEmail, getResetKey};