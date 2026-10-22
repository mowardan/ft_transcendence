const passport = require('passport');
const { User } = require('../models');
const { Strategy: CustomStrategy } = require('passport-custom');
const jwt = require('jwt');

passport.use('password-reset', new CustomStrategy(async (req, done) => {
    try {
        const { resetToken } = req.body;

        const decoded = jwt.decode(resetToken);
        if (!decoded || !decoded.id) {
            throw new Error("Invalid reset token");
        }
        const user = await User.findByPk(decoded.id);
        if (!user) {
            throw new Error("Invalid reset token");
        }
        done(null, user);

    } catch (err) {
        done(err, null);
    }
}));