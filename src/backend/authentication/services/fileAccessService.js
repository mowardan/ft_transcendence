const { File, shared } = require('../models');
const { Op } = require('sequelize');

async function getReadableFile(fileId, userId) {
    const file = await File.findOne({
        where: {
            id: fileId
        },
        attributes: ['id', 'owner_id', 'filename', 'storage_path', 'size_bytes']
    });

    if (!file) {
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
<<<<<<< HEAD
    console.log(share);
=======
>>>>>>> 1f512d12179a9f4709c097a0eab54946f3e6c3d5
    return share ? file : null;
}

module.exports = { getReadableFile };
