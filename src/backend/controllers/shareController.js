const { File, shared, User } = require('../models');

const transporter = require('../configs/mailer');

const isPositiveInteger = (value) => {
    return Number.isInteger(value) && value > 0;
}

async function sendShareEmail(recipientEmail, filename, expiresAt) {
    const expiresAtText = new Date(expiresAt).toLocaleString();
    const safeFilename = String(filename)
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#39;');

    await transporter.sendMail({
        from: process.env.SMTP_USER,
        to: recipientEmail,
        subject: 'New file shared with you',
        text: `Hello,

You have received access to "${filename}".

Permission: Read-only
Access expires: ${expiresAtText}

This is an automated message from Secure File Sharing.`,
        html: `<p>Hello,</p>
<p>You have received access to <strong>${safeFilename}</strong>.</p>
<p><strong>Permission:</strong> Read-only<br>
<strong>Access expires:</strong> ${expiresAtText}</p>
<p>This is an automated message from Secure File Sharing</p>`
    });
}

async function createShare(req, res, next) {
    const fileId = Number(req.params.id);
    const ownerId = Number(req.user.id);
    const recipientUserEmail = req.body.recipient_email;
    const expiresAt = new Date(req.body.expires_at);
    if (!isPositiveInteger(fileId)) {
        return res.status(400).json({ msg: 'Invalid file ID' });
    }
    if (!isPositiveInteger(ownerId)) {
        return res.status(401).json({ msg: 'Invalid authenticated user' });
    }
    if (!req.body.expires_at || Number.isNaN(expiresAt.getTime()) || expiresAt <= new Date()) {
        return res.status(400).json({ msg: 'Expiration date must be a valid future date' });
    }

    try {
        const file = await File.findOne({
            where: {
                id: fileId,
                owner_id: ownerId
            }
        });
        if (!file) {
            return res.status(400).json({ msg: 'file not found' });
        }
        const recipient = await User.findOne({
            where: {
                email: recipientUserEmail
            },
            attributes: ['id', 'email', 'email_verified']
        });
        if (!recipient) {
            return res.status(400).json({ msg: 'Recipient user not found' });
        }
        if (recipient.email_verified === false) {
            return res.status(409).json({
                code: 'RECIPIENT_EMAIL_NOT_VERIFIED',
                msg: 'The recipient must verify their email before receiving shared files.'
            });
        }
        if (recipient.id === ownerId) {
            return res.status(400).json({ msg: 'Cannot share a file with yourself' });
        }
        const existingShare = await shared.findOne({
            where: {
                file_id: file.id,
                recipient_user_id: recipient.id
            },
            order: [['expires_at', 'DESC'], ['id', 'DESC']]
        });
        const share = existingShare
            ? await existingShare.update({
                permission: 'read',
                expires_at: expiresAt
            })
            : await shared.create({
                file_id: file.id,
                recipient_user_id: recipient.id,
                permission: 'read',
                createdAt: new Date(),
                expires_at: expiresAt
            });
        try {
            await sendShareEmail(recipient.email, file.filename, share.expires_at);
        } catch (emailError) {
            console.error("Failed to send share email notification:", emailError);
        }
        return res.status(existingShare ? 200 : 201).json({
            share: {
                id: share.id,
                file_id: share.file_id,
                recipient_user_id: share.recipient_user_id,
                permission: share.permission,
                created_at: share.createdAt || share.created_at,
                expires_at: share.expires_at
            }
        });
    }
    catch (error) {
        return next(error);
    }
}
module.exports = { createShare };