const bcrypt = require('bcryptjs');
const { User } = require('../models');
const jwt = require('jsonwebtoken');

const sendNotification = require('../services/notificationService');

const resetPassword = async (req, res) => {
    try {
        const { token, newPassword } = req.body;
        const decoded = jwt.decode(token);
        if (!decoded || !decoded.id || decoded.purpose !== 'reset-password') {
            throw new Error("Invalid token");
        }
        const findUser = await User.findByPk(decoded.id);
        if (!findUser) {
            return res.status(404).json({
                msg: 'User not found.'
            })
        }
        const oldHashedPassword = findUser.password;
        if (await bcrypt.compare(newPassword, findUser.password) === true) {
            return res.status(422).json({
                msg: "New password resembles the old password."
            });
        }
        const newHashedPassword = await bcrypt.hash(newPassword, 12);
        const [affectedRows] = await User.update(
            {
                password: newHashedPassword
            },
            {
                where: { id: findUser.id, password: oldHashedPassword}
            });
        if (affectedRows !== 1) {
            return res.status(400).json({
                code: 'RESET_TOKEN_INVALID',
                msg: 'Reset link is invalid, expired or already used.'
            })
        }
        if (findUser.email_notification === true) {
            try {
                await sendNotification(findUser, {
                    event: "password_reset"
                })
            } catch (err) {
                console.error(err);
                return res.status(200).json({
                    msg: 'Password updated successfully!'
                });
            }
        }
        return res.status(200).json({
            msg: 'Password updated successfully!'
        });
    } catch (err) {
        console.log(err);
        return res.status(500).json({
            msg: 'Internal server error'
        })
    }
}

module.exports = resetPassword;