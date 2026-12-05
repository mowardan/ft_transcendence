const crypto = require('node:crypto');
const { loadEsm } = require('load-esm');
const isUtf8TextFile = require('../utils/fileUploadUtils');
const fs = require('node:fs');
const path = require('node:path');
const multer = require('multer');
const { File, User } = require('../models');
const sendNotification = require('../services/notificationService');
const { getReadableFile } = require('../services/fileAccessService');
const uploadDirectory = path.resolve(
    path.join(__dirname, '/..', '/uploads')
);

const maxFileSize = 512 * 1024 * 1024;

const allowedMimeTypes = new Set([
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp',
    'application/pdf',
    'video/mp4',
    'video/webm',
    'text/plain',
    'text/markdown',
    'application/zip'
]);

fs.mkdirSync(uploadDirectory, { recursive: true });

const upload = multer({
    storage: multer.diskStorage({
        destination: (_req, _file, callback) => {
            callback(null, uploadDirectory)
        },
        filename: (_req, file, callback) => {
            const fileName = path.join(crypto.randomUUID() + '-' + file.originalname);
            console.log(fileName);
            callback(null, fileName);
        }
    }),
    limits: { fileSize: maxFileSize, files: 1 },
    fileFilter: (_req, file, callback) => {
        if (!allowedMimeTypes.has(file.mimetype)) {
            const error = new Error('This file type is not allowed.');
            error.code = 'UNSUPPORTED_FILE_TYPE';
            return callback(error);
        }
        callback(null, true);
    },
});

exports.fileUploadMiddleware = (req, res, next) => {
    upload.single('file')(req, res, (err) => {
        if (!err) return next();
        if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
            return res.status(413).json({ message: 'File must be 512 MB or smaller.' });
        }
        if (err.code === 'UNSUPPORTED_FILE_TYPE') {
            return res.status(415).json({ message: err.message });
        }
        console.error(err);
        return res.status(400).json({ message: 'Could not read the uploaded file.' });
    });
};


exports.fileList = async (req, res, next) => {
    const apiUserId = req?.apiUserId || req?.user?.id;
    const where = { owner_id: apiUserId };
    try {
        const { count, rows } = await File.findAndCountAll({
            where,
            attributes: ["id", "filename", "mime_type", "size_bytes", "createdAt"],
        });
        return res.status(200).json({
            message: 'Files retrieved successfully.',
            files: rows,
            total_items: count,
        });
    } catch (err) {
        console.log(err);
        next(err);
    }
}

exports.getFilebyId = async (req, res, next) => {
    const fileId = req.params?.id;
    if (!fileId) {
        return res.status(400).json({ msg: 'File id is required.'})
    }
    try {
        const ownerId = req?.user?.id || req?.apiUserId;
        const file = await File.findOne({
            where: { id: fileId, owner_id: ownerId },
            attributes: ['id', 'filename', 'mime_type', 'size_bytes', 'createdAt']
        });
        if (!file) {
            return res.status(404).json({
                msg: 'File not found'
            });
        }
        return res.status(200).json({
            files: {
                id: file.id,
                filename: file.filename,
                mime_type: file.mime_type,
                size_bytes: file.size_bytes,
                created_at: file.createdAt
            }
        })
    } catch (err) {
        return next(err);
    }
}

exports.fileUpload = async (req, res, next) => {
    if (!req.file) {
        return res.status(400).json({ msg: 'Attach one file using the "file" field.' });
    }


    try {
        // The same upload handler works for API-key users and logged-in app users.
        const { fileTypeFromFile } = await loadEsm('file-type');
        if (req.file.mimetype !== 'text/plain' && req.file.mimetype !== 'text/markdown') {
            
            const detected = await fileTypeFromFile(req.file.path);
            if (!detected) {
                await fs.promises.unlink(req.file.path);
                return res.status(415).json({
                    msg: 'Unsupported media type'
                })
            }
            if (detected.mime !== req.file.mimetype) {
                await fs.promises.unlink(req.file.path);
                return res.status(415).json({
                    msg: 'File content does not match its mime type.'
                })
            }
        }
        if ((req.file.mimetype === 'text/plain' || req.file.mimetype === 'text/markdown') && !await isUtf8TextFile(req.file.path)) {
            await fs.promises.unlink(req.file.path);
            return res.status(415).json({
                msg: 'File content does not match its mime type.'
            })
        }
        const ownerId = req?.apiUserId || req?.user?.id;
        if (!ownerId) {
            await fs.promises.unlink(req.file.path) ;
            return res.status(401).json({ message: 'Authentication is required.' });
        }

        // Parse and validate optional expires_at from multipart form-data
        const expiresAtRaw = req.body?.expires_at;
        let expiresAt = null;
        if (expiresAtRaw !== undefined && expiresAtRaw !== null && String(expiresAtRaw).trim() !== '') {
            const expiresAtStr = String(expiresAtRaw).trim();
            // ISO 8601 with explicit timezone (Z or ±HH:MM)
            const isoWithTzRegex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/;
            if (!isoWithTzRegex.test(expiresAtStr)) {
                await fs.promises.unlink(req.file.path);
                return res.status(400).json({ msg: 'expires_at must be a valid ISO 8601 date-time with explicit timezone (e.g., 2026-12-31T23:59:59Z).' });
            }
            const parsed = new Date(expiresAtStr);
            if (Number.isNaN(parsed.getTime())) {
                await fs.promises.unlink(req.file.path);
                return res.status(400).json({ msg: 'Invalid expires_at date.' });
            }
            if (parsed <= new Date()) {
                await fs.promises.unlink(req.file.path);
                return res.status(400).json({ msg: 'expires_at must be in the future.' });
            }
            expiresAt = parsed;
        }
///end of alll
        const currentStorage = await File.sum('size_bytes', {
            where: { owner_id: ownerId }
        })

        const usedBytes = currentStorage ?? 0;
        if (usedBytes + req.file.size > maxFileSize) {
            await fs.promises.unlink(req.file.path);
            return res.status(413).json({
                msg: 'Max storage has been reached.'
            })
        }
        const filename = path.basename(req.file.originalname.replace(/\\/g, '/')).slice(0, 255);
        const { count } = await File.findAndCountAll({
            where: { owner_id: ownerId, filename },
            attributes: ['filename']
        });
        if (count !== 0) {
            await fs.promises.unlink(req.file.path);
            return res.status(409).json({
                code: "FILENAME_ALREADY_EXISTS",
                msg: 'a file with this name already exists.'
            });
        }
        
        const savedFile = await File.create({
            owner_id: ownerId,
            filename,
            mime_type: req.file.mimetype,
            storage_path: req.file.path,
            size_bytes: req.file.size,
            createdAt: new Date(),
            expires_at: expiresAt,
        }, {
            fields: ['owner_id', 'filename', 'mime_type', 'storage_path', 'size_bytes', 'createdAt', 'expires_at']
        });

        const findUser = await User.findOne({
            where: { id: ownerId },
            attributes: ['id', 'email', 'email_notification']
        });
        if (!findUser) {
            return res.status(404).json({
                msg: 'User not found'
            });
        }
        if (findUser.email_notification === true) {
            try {
                await sendNotification(findUser, {
                    event: "file_uploaded",
                    details: { filename }
                });
            } catch (err) {
                console.error(err);
            }
        }

        return res.status(201).json({
            file: {
                id: savedFile.id,
                filename: savedFile.filename,
                mime_type: savedFile.mime_type,
                size_bytes: savedFile.size_bytes,
                created_at: savedFile.created_at,
                expires_at: savedFile.expires_at,
            },
        });
    } catch (err) {
        console.log(err);
        if (err.name === 'SequelizeUniqueConstraintError') {
            await fs.promises.unlink(req.file.path);
            return res.status(409).json({
                code: 'FILENAME_ALREADY_EXISTS',
                msg: 'a file with this name already exists'
            })
        }
        await fs.promises.unlink(req.file.path).catch(() => {});
        return next(err);
    }
};


exports.deleteFile = async (req, res, next) => {
    if (!req.params.id) {
        return res.status(400).json({ msg: 'file Id is required.' })
    }

    try {
        const ownerId = req?.apiUserId || req?.user?.id;
        if (!ownerId) {
            return res.status(400).json({
                msg: 'Authentication is required'
            });
        }

        const file = await File.findOne({
            where: { id: req.params.id, owner_id: ownerId },
            attributes: ['id', 'owner_id', 'filename', 'storage_path']
        });
        if (!file) {
            return res.status(404).json({
                msg: 'File not found'
            });
        }
        const storagePath = file.storage_path;
        const filename = file.filename;
        const findUser = await User.findOne({
            where: { id: ownerId },
            attributes: ['email', 'email_notification']
        });
        if (!findUser) {
            return res.status(404).json({
                msg: 'User not found.'
            });
        }
        await file.destroy();
        try {
            await fs.promises.unlink(storagePath);
        } catch (error) {
            if (error.code !== 'ENOENT') {
                console.error("Could not remove uploaded file", error);
            }
        }
        if (findUser.email_notification === true) {
            try {
                await sendNotification(findUser, {
                    event: "file_deleted",
                    details: { filename }
                });
            } catch (err) {
                console.error(err);
            }
        }
        return res.sendStatus(204);
    } catch (err) {
        console.error(err);
        if (err.name === 'SequelizeUniqueConstraintError') {
            return res.status(409).json({
                msg: 'a file with this name already exists'
            });
        }
        return next(err);
    }
}

exports.updateFilename = async (req, res, next) => {
    const filename = req.body?.filename;
    if (typeof filename !== 'string' || !filename.trim()) {
        return res.status(400).json({
            msg: 'filename should not be empty'
        });
    }
    const trimmedFilename = filename.trim();
    const fileId = req.params.id;
    if (!fileId) {
        return res.status(400).json({ msg: 'File id is required.' });
    }
    try {
        const ownerId = req?.user?.id || req?.apiUserId;
        if (!ownerId) {
            return res.status(400).json({
                msg: 'Invalid input.'
            })
        }
        const file = await File.findOne({
            where: { id: fileId, owner_id: ownerId }
        });
        if (!file) {
            return res.status(404).json({
                msg: 'File not found'
            });
        }
        const oldFilename = file.filename;
        if (oldFilename === trimmedFilename) {
            return res.status(200).json({
                msg: 'Filename is unchanged.'
            });
        }
        const { count } = await File.findAndCountAll({
            where: { owner_id: ownerId, filename: trimmedFilename },
            attributes: ['filename'],
        });
        if (count > 1) {
            return res.status(409).json({
                code: "FILENAME_ALREADY_EXISTS",
                msg: 'a file with this name already exists.'
            })
        }
        await file.update({ filename: trimmedFilename });
        const findUser = await User.findOne({
            where: { id: ownerId },
            attributes: ['id', 'email', 'email_notification']
        });
        if (!findUser) {
            return res.status(404).json({
                msg: 'User not found.'
            });
        }
        if (findUser.email_notification === true) {
            try {
                await sendNotification(findUser, {
                    event: "file_renamed",
                    details: { oldName: oldFilename, newName: trimmedFilename }
                });
            } catch (err) {
                console.error(err);

            }
            return res.status(200).json({
                msg: 'file changed successfully'
            });
        }
        return res.status(200).json({
            msg: 'file changed successfully'
        });

    } catch (err) {
        console.log(err);
        if (err.name === 'SequelizeUniqueConstraintError') {
            return res.status(409).json({
                code: 'FILENAME_ALREADY_EXISTS',
                msg: 'a file with this name already exists.'
            })
        }
        return next(err);
    }
}

exports.downloadFile = async (req, res, next) =>
{
    const fileId =  req.params.id;
    if(!fileId)
    {
        return res.status(400).json(
            {
                msg: 'file id is require'
            }
        );
    }
    try{
            const userId = req.user?.id || req?.apiUserId;
            if (!userId)
            {
                return res.status(401).json({
                    msg: 'Authentication is required'
                });
            }
        const file = await getReadableFile(fileId, userId);
        if (file === null)
        {
            return res.status(404).json(
                {
                    msg: 'File not found'
                }
            );
        }
        return res.download(
            file.storage_path,
            file.filename,
            (error) =>
            {
                if (!error)
                {
                    return ;
                }
                return next(error);
            }
        );
        
    }
    catch(error){
        return next(error);
    }
}