const crypto = require('crypto');
const { Api_key } = require('../models');
const sendNotification = require('../services/notificationService');


exports.generateApiKey = async (req, res, next) => {
    const user = req.user;
    const name = req.body?.name ||  req.user.username;
    const randomKey = crypto.randomBytes(32).toString('hex');

    const hashedApiKey = crypto.createHash('sha256').update(randomKey).digest('hex');
    
    try {
        const apiKey = await Api_key.create({
            user_id: user.id,
            key_hash: hashedApiKey,
            name
        }, {
            fields: ['user_id', 'key_hash', 'name']
        });
        if (user.email_notification === true) {
            await sendNotification(user, {
                event: "api_key_created",
                details: { name: "My Api key" }
            });
        }
        return res.status(201).json({
            randomKey,
            apiId: apiKey.id
        })
    } catch (err) {
        return next(err);
    }
}

exports.revokeApiKey = async (req, res, next) => {
    const user = req.user;
    const apiId = req.params.id;
    
    try {
        const apiUser = await Api_key.findOne({
            where: { id: apiId, user_id: user.id }
        });
        if (!apiUser) {
            return res.status(400).json({
                msg: 'Key not found.'
            });
        }
        await apiUser.update({ revoked_at: new Date() });
        if (user.email_notification === true) {
            await sendNotification(user, {
                event: "api_key_revoked",
                details: { name: "My Api key" }
            })
        }
        return res.status(200).json({
            msg: 'Api key was revoked.'
        });
    } catch (err) {
        return next(err);
    }
}