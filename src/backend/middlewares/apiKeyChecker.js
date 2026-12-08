const crypto = require('crypto');
const { Api_key } = require('../models');

exports.apiKeyValidate = async (req, res, next) => {
    const apiKey = req.headers["x-api-key"];
    if (!apiKey) {
        return res.status(401).json({
            msg: 'Invalid input'
        });
    }
    const hashedApiKey = crypto.createHash("sha256").update(apiKey).digest('hex');
    try {
        const apiKeyUser = await Api_key.findOne({ where: { key_hash: hashedApiKey } });
        if (!apiKeyUser) {
            return res.status(401).json({
                msg: 'Invalid input.'
            });
        }
        if (apiKeyUser.revoked_at) {
            return res.status(401).json({
                msg: 'Unauthorized access'
            });
        }
        await apiKeyUser.update(
            { last_used_at: new Date() }
        );
        req.apiUserId = apiKeyUser.user_id;
        next();
    } catch (err) {
        return next(err);
    }
}