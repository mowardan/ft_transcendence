const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const multer = require('multer');
const { File } = require('../models');
const { file } = require('googleapis/build/src/apis/file');
const { type } = require('node:os');

const uploadDirectory = path.resolve(
    process.env.FILE_UPLOAD_DIR || path.join(__dirname, '..', 'uploads')
);

const maxFileSize = 100 * 1024 * 1024; // 100 MB

const allowedMimeTypes = new Set([
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp',
    'application/pdf',
    'text/plain',
    'text/csv',
    'video/mp4',
    'video/webm'
]);

fs.mkdirSync(uploadDirectory, { recursive: true });

const upload = multer({
    storage: multer.diskStorage({
        destination: uploadDirectory,
        filename: (_req, _file, callback) => callback(null, crypto.randomUUID()),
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
            return res.status(413).json({ message: 'File must be 100 MB or smaller.' });
        }
        if (err.code === 'UNSUPPORTED_FILE_TYPE') {
            return res.status(415).json({ message: err.message });
        }
        return res.status(400).json({ message: 'Could not read the uploaded file.' });
    });
};


exports.fileList = async (req, res, next) => {
    const apiUserId = req.apiUserId;
    try {
        const userFiles = await File.findAll({
            where: { owner_id: apiUserId },
            attributes: ["id", "filename", "mime_type", "size_bytes", "created_at"]
        });
        return res.status(200).json({ userFiles });
    } catch (err) {
        next(err);
    }
}

exports.getFilebyId = async (req, res, next) => {
    const fileId = req.params?.id;
    if (!fileId) {
        return res.status(400).json({ msg: 'File id is required.'})
    }
    try {
        const ownerId = req.user?.id || req.apiUserId;
        const file = await File.findOne({
            where: { id: fileId, owner_id: ownerId },
            attributes: ["id", "filename", "mime_type", "size_bytes", "created_at"]
        });
        if (!file) {
            return res.status(404).json({
                msg: 'File not found'
            });
        }
        return res.status(200).json({
            file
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
        const ownerId = req?.apiUserId || req.user?.id;
        if (!ownerId) {
            await fs.promises.unlink(req.file.path).catch(() => {});
            return res.status(401).json({ message: 'Authentication is required.' });
        }

        const filename = path.basename(req.file.originalname.replace(/\\/g, '/')).slice(0, 255);
        const savedFile = await File.create({
            owner_id: ownerId,
            filename,
            mime_type: req.file.mimetype,
            storage_path: req.file.path,
            size_bytes: req.file.size,
            created_at: new Date(),
        });

        return res.status(201).json({
            file: {
                id: savedFile.id,
                filename: savedFile.filename,
                mime_type: savedFile.mime_type,
                size_bytes: savedFile.size_bytes,
                created_at: savedFile.created_at,
            },
        });
    } catch (err) {
        await fs.promises.unlink(req.file.path).catch(() => {});
        return next(err);
    }
};


exports.deleteFile = async (req, res, next) => {
    if (!req.params.id) {
        return res.status(400).json({ msg: 'file Id is required.' })
    }

    try {
        const ownerId = req?.apiUserId || req.user?.id;
        if (!ownerId) {
            return res.status(400).json({
                msg: 'Authentication is required'
            });
        }

        const file = await File.findOne({ where: { id: req.params.id, owner_id: ownerId } });
        if (!file) {
            return res.status(404).json({
                msg: 'File not found'
            });
        }
        try {
            await fs.promises.unlink(file.storage_path);
        } catch (error) {
            if (error.code !== 'ENOENT') throw error;
        }
        await file.destroy();
        return res.sendStatus(204);
    } catch (err) {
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
        const ownerId = req.user?.id || req?.apiUserId;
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
        await file.update({ filename: trimmedFilename });
        return res.status(200).json({
            msg: 'file changed successfully'
        })

    } catch (err) {
        return next(err);
    }
}