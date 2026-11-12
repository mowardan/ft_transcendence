const { File, User, shared } = require('../models');

const isPositiveInteger = (value) => Number.isInteger(value) && value > 0;

exports.createShare = async (req, res, next) =>{
    const fileId = Number(req.params.id);
    const ownerId = Number(req.user?.id);
    const recipientUserId = Number(req.body?.recipient_user_id);
    const expiresAt = new Date(req.body?.expires_at);

    if (!isPositiveInteger(fileId) || !isPositiveInteger(ownerId)) {
        return res.status(400).json({ msg: 'Invalid file id' });
    }

    if (!isPositiveInteger(recipientUserId)) {
        return res.status(400).json({ msg: 'Invalid recipient user id' });
    }

    if (!req.body?.expires_at || Number.isNaN(expiresAt.getTime()) || expiresAt <= new Date()) {
        return res.status(400).json({ msg: 'Invalid expiration date' });
    }

    try {
        const file = await File.findOne({
            where: {
                id: fileId,
                owner_id: ownerId
            }
        });

        if (!file) {
            return res.status(404).json({ msg: 'File not found' });
        }

        if (recipientUserId === ownerId) {
            return res.status(400).json({ msg: 'Cannot share a file with yourself' });
        }

        const recipient = await User.findOne({
            where: { id: recipientUserId },
            attributes: ['id']
        });

        if (!recipient) {
            return res.status(404).json({ msg: 'Recipient user not found' });
        }

        const share = await shared.create({
            file_id: file.id,
            recipient_user_id: recipient.id,
            permission: 'read',
            created_at: new Date(),
            expires_at: expiresAt
        });

        return res.status(201).json({
            share: {
                id: share.id,
                file_id: share.file_id,
                recipient_user_id: share.recipient_user_id,
                permission: share.permission,
                created_at: share.created_at,
                expires_at: share.expires_at
            }
        });
    } catch (error) {
        return next(error);
    }
};