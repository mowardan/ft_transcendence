const passport = require('passport');
const { User } = require('../models');
const { Strategy: CustomStrategy } = require('passport-custom');
const jwt = require('jsonwebtoken');
const { getResetKey } = require('../services/mailSend');
const { now } = require('sequelize/lib/utils');


passport.use('password-reset', new CustomStrategy(async (req, done) => {
    try {
        const { token } = req.body;

        const decoded = jwt.decode(token);
        if (!decoded) {
            return done(null, false, {
                msg: 'No reset token'
            })
        }
        if (!decoded.id || decoded.purpose !== 'reset-password') {
            throw new Error("Invalid reset token");
        }
        const nowInSeconds = Math.floor(Date.now() / 1000);
        if (nowInSeconds > decoded.exp) {

            return done(null, null, {
                msg: 'Reset token expired'
            })
        }
        const user = await User.findByPk(decoded.id);
        if (!user) {
            throw new Error("Invalid reset token");
        }
        const dynamicSecret = getResetKey(user.password);
        jwt.verify(token, dynamicSecret, (err) => {
            throw new Error("Invalid token signature, Please send a new reset link");
        });
        done(null, user);

    } catch (err) {
        done(err, null);
    }
}));