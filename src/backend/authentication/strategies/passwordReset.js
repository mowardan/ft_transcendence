const passport = require('passport');
const { User } = require('../models');
const { Strategy: CustomStrategy } = require('passport-custom');
const jwt = require('jsonwebtoken');
const { getResetKey } = require('../services/sendResetPasswordEmail');
const { now } = require('sequelize/lib/utils');
const { type } = require('node:os');
const { decode } = require('node:punycode');


passport.use('password-reset', new CustomStrategy(async (req, done) => {
    const token = req.body?.token || req.query.token;
    const decoded = jwt.decode(token);
    if (!decoded || typeof decoded !== 'object' ||
        !decoded.id || !Number.isFinite(decoded.exp)
    ) {
        return done(null, false, {
            msg: 'Reset token is invalid or expired'
        });
    }
    try {
        const user = await User.findByPk(decoded.id);
        if (!user) {
            return done(null, false, {
                msg: 'Reset token is invalid or expired'
            });
        }
        let verified;

        try {
            verified = jwt.verify(token, getResetKey(user.password));
        } catch (err) {
            if ([
                'JsonWebTokenError',
                'TokenExpiredError',
                'NotBeforeError'
            ].includes(err.name)) {
                return done(null, false, {
                    message: 'Reset link is invalid, expired, or already used'
                });
            }
            return done(err, null);
        }
        if (verified.id !== user.id ||
            verified.purpose !== 'reset-password'
        ) {
            return done(null, false, {
                msg: 'Reset token invalid or expired'
            })
        }
        return done(null, user)

    } catch (err) {
        return done(err, null);
    }
}));