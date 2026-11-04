
const { User } = require('../models');

exports.updateNotifStatus = async (req, res, next) => {
    const user = req.user;
    const emailNotifStatus = req.body;

    try {
        const findUser = await User.findOne({ where: { id: user.id } });
        if (!findUser) {
            return res.status(404).json({
                msg: 'User not found.'
            });
        }
        const [affectedRows] = await user.update({ email_notification: emailNotifStatus });
        if (affectedRows !== 1) {
            return res.status(400).json({
                msg: 'the email notification has not been activated, Please try again.'
            });
        }
    } catch (err) {
        console.log(err);
        return next(err);
    }
}