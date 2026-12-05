
const { User } = require('../models');

exports.updateNotifStatus = async (req, res, next) => {
    const user = req.user;
    const emailNotifStatus = req.body?.email_notification;
    if (emailNotifStatus === undefined
        || typeof emailNotifStatus !== "boolean") {
            return res.status(400).json({
                msg: 'Invalid input.'
            })
    }

    try {
        const findUser = await User.findOne({
            where: { id: user.id },
            attributes: ['id', 'email', 'email_notification']
        });
        if (!findUser) {
            return res.status(404).json({
                msg: 'User not found.'
            });
        }
        await findUser.update({ email_notification: emailNotifStatus });
        return res.status(200).json({
            status: 'success'
        });
    } catch (err) {
        console.warn(err);
        return next(err);
    }
}