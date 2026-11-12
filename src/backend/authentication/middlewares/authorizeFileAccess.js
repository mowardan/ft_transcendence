const { File } = require('../models');

const authorizeFileAccess = async (req, res, next) => {
    try {
        const fileId = Number(req.params.id);

        if (!Number.isSafeInteger(fileId) || fileId <= 0) {
            return res.status(400).json({
                message: 'Invalid file ID'
            });
        }
        next();
    }
    catch (error)
    {
        next(error);
    }
};

module.exports = authorizeFileAccess;