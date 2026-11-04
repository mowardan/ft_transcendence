const { jwtDecode } = require('jwt-decode');
const { User } = require('../models');
const sendNotification = require('../services/notificationService');

const updateAvatar = async (req, res, next) => {
    const { avatarUrl } = req.body;
    const { id } = req.user;
    try {
        const user = await User.findByPk(id);
        if (!user) {
            return res.status(404).json({
                msg: 'Not found'
            });
        }
    
        await User.update(
            {
                picture_url: avatarUrl
            },
            {
                where: { id: user.id }
            }
        );
        if (user.email_notification === true) {
            try {
                await sendNotification({ user, event: "avatar_updated", details: { }});
            } catch (err) {
                return res.status(500).json({
                    msg: 'The update message has failed to send.'
                })
            }
        }
        return res.status(200).json({
            msg: 'Avatar updated successfully!'
        });
    } catch (err) {
        console.error(err);
        next(err);
    }
}

module.exports = updateAvatar;