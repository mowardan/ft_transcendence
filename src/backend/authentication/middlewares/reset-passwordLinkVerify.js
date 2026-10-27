const passport = require('passport');
const path = require('path');

exports.LinkVerification = async (req, res, next) => {
    passport.authenticate('password-reset', { session: false }, (err, user, info) => {
        if (err) {
            return next(err);
        }
        
        if (!user) {
            return res.status(400).json({
                code: 'RESET_TOKEN_INVALID',
                message: 'this link is invalid, expired, or already used.'
            });
        }
        req.user = user;
        return next();
    }
    )(req, res, next);
}