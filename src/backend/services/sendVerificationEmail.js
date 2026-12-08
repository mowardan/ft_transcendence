const transporter = require('../configs/mailer');

/**
 * Send a verification message. The caller should pass the raw token here and
 * store only its hash in the database.
 */
async function sendVerificationEmail(email, id, token, username) {
    if (!token || !email) {
        throw new Error('Email and verification token are required.');
    }
    if (!process.env.APP_BASE_URL) {
        throw new Error('APP_BASE_URL must be configured to send verification email.');
    }

    const verificationUrl = new URL('/verify-email', process.env.APP_BASE_URL);
    verificationUrl.searchParams.append('token', token);
    verificationUrl.searchParams.append('id', id);
    const greeting = username ? `Hello ${username},` : 'Hello,';
    const verifyLink = verificationUrl.toString();
    return transporter.sendMail({
        from: process.env.SMTP_USER,
        to: `${email}`,
        subject: 'Verify your email - Secure File Sharing',
        text: `${greeting}\n\nVerify your email address using this link (valid for 15 minutes):\n${verifyLink}\n\nIf you did not create this account, you can ignore this email.`,
        html: `
            <div style="margin:0; padding:40px 12px; background-color:#f3f6fb; font-family:Arial,Helvetica,sans-serif; color:#243047;">
                <table role="presentation" cellpadding="0" cellspacing="0" border="0"
                    style="width:100%; max-width:560px; margin:0 auto; background-color:#ffffff; border:1px solid #e4e9f2; border-radius:12px; overflow:hidden;">

                    <tr>
                        <td style="padding:28px 32px; background-color:#174ea6; text-align:center;">
                            <h1 style="margin:0; font-size:22px; line-height:1.4; color:#ffffff; font-weight:700;">
                                Secure File Sharing
                            </h1>
                            <p style="margin:6px 0 0; font-size:13px; color:#dbeafe;">
                                Account verification
                            </p>
                        </td>
                    </tr>

                    <tr>
                        <td style="padding:36px 32px 24px;">
                            <h2 style="margin:0 0 20px; font-size:23px; line-height:1.4; color:#172b4d;">
                                Verify your email address
                            </h2>

                            <p style="margin:0 0 16px; font-size:15px; line-height:1.8; color:#475569;">
                                ${greeting}
                            </p>

                            <p style="margin:0 0 24px; font-size:15px; line-height:1.8; color:#475569;">
                                Thanks for creating an account. Please verify your email address
                                to complete your registration and get started.
                            </p>

                            <table role="presentation" cellpadding="0" cellspacing="0" border="0"
                                style="margin:0 auto 26px;">
                                <tr>
                                    <td style="background-color:#2563eb; border-radius:6px; text-align:center;">
                                        <a href="${verifyLink}"
                                            style="display:inline-block; padding:14px 30px; color:#ffffff; font-size:15px; font-weight:bold; text-decoration:none; border-radius:6px;">
                                            Verify email address
                                        </a>
                                    </td>
                                </tr>
                            </table>

                            <p style="margin:0 0 10px; font-size:13px; line-height:1.7; color:#64748b;">
                                For your security, this verification link expires in
                                <strong style="color:#334155;">15 minutes</strong>.
                            </p>

                            <p style="margin:24px 0 8px; font-size:13px; line-height:1.7; color:#64748b;">
                                If the button doesn't work, copy and paste this URL into your browser:
                            </p>

                            <p style="margin:0; padding:12px; background-color:#f8fafc; border:1px solid #e2e8f0; border-radius:6px; font-size:12px; line-height:1.7; overflow-wrap:anywhere; word-break:break-all;">
                                <a href="${verifyLink}"
                                    style="color:#1d4ed8; text-decoration:underline;">
                                    ${verifyLink}
                                </a>
                            </p>

                            <p style="margin:24px 0 0; font-size:13px; line-height:1.7; color:#64748b;">
                                If you didn't create this account, you can safely ignore this email.
                                No action is required.
                            </p>
                        </td>
                    </tr>

                    <tr>
                        <td style="padding:20px 32px; background-color:#f8fafc; border-top:1px solid #e9eef5; text-align:center;">
                            <p style="margin:0; font-size:12px; line-height:1.7; color:#94a3b8;">
                                This is an automated message from Secure File Sharing.
                                Please do not reply to this email.
                            </p>
                        </td>
                    </tr>
                </table>
            </div>
        `,
    });
}

module.exports = { sendVerificationEmail };

