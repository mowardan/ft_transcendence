const bcrypt = require('bcryptjs');
const { User } = require('../models');
const jwt = require('jsonwebtoken');
const { decode } = require('node:punycode');
const { where } = require('sequelize');

const resetPassword = async (req, res) => {
    try {
        const { token, newPassword } = req.body;
        const decoded = jwt.decode(token);
        if (!decoded || !decoded.id || decoded.purpose !== 'reset-password') {
            throw new Error("Invalid token");
        }
        console.log("about to search for the user from the id");
        const findUser = await User.findByPk(decoded.id);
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
        return res.status(200).json({
            msg: 'Password updated successfully!'
        })
    } catch (err) {
        console.log(err);
        return res.status(500).json({
            msg: 'Internal server error'
        })
    }
}

module.exports = resetPassword;