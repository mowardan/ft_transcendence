const passport = require('passport');

exports.LinkVerification = async (req, res, next) => {
    passport.authenticate('password-reset', { session: false }, (err, user, info) => {
        if (err) {
            if (err?.message === 'Invalid token signature, Please send a new reset link') {
                return res.status(400).json({
                    msg: 'Reset link is invalid or has already been used'
                });
            }
            console.log(err);
            return res.status(500).json({ msg: 'Internal server error' });
        }
        
        if (!user) {
            if (info?.msg === 'Reset token expired') {
                return res.status(401).json({
                    msg: 'Reset token expired, Resource inaccessible.'
                });
            }

            if (info?.msg === 'No reset token') {
                return res.status(401).json({
                    msg: 'No reset token'
                });
            }
            return res.status(401).json({
                msg: 'Invalid reset token'
            });
        }
        req.user = user;
        next();
    })(req, res, next);
}