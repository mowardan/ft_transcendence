const multer = require("multer");

const upload = multer(
    {
        storage: multer.memoryStorage(),
        limits:{
            fileSize: 100 * 1024 * 1024,
            files: 1
        },
        fileFilter: (_req, file, callback) => {
            const allowedMimeTypes = new Set([
                'image/jpeg',
                'image/png',
                'image/gif',
                'image/webp',
                'application/pdf',
                'video/mp4',
                'video/webm'
            ]);

            if (!allowedMimeTypes.has(file.mimetype)) {
                const error = new Error('This file type is not allowed.');
                error.code = 'UNSUPPORTED_FILE_TYPE';
                return callback(error);
            }
            callback(null, true);
        }
    }
);

module.exports = upload;