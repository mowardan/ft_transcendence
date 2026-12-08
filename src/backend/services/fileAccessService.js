const { File, shared } = require('../models');
const { Op } = require('sequelize');

async function getReadableFile(fileId, userId) {
    const file = await File.findOne({
        where: {
            id: fileId
        },
        attributes: ['id', 'owner_id', 'filename', 'storage_path', 'size_bytes', 'expires_at']
    });

    if (!file) {
        return null;
    }

    if (file.expires_at && new Date(file.expires_at) <= new Date()) {
        return null;
    }
    if (file.owner_id === userId) {
        return file;
    }

    const share = await shared.findOne({
        where: {
            file_id: fileId,
            recipient_user_id: userId,
            permission: 'read',
            expires_at: {
                [Op.gt]: new Date()
            }
        },
        order: [['expires_at', 'DESC'], ['id', 'DESC']]
    });
    return share ? file : null;
}

module.exports = { getReadableFile };
