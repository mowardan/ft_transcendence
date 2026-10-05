const passport = require('passport');

const authenticateJWT = (req, res, next) => {
    passport.authenticate('jwt', { session: false }, (err, user, info) => {
        if (err) {
            return res.status(500).json({ message: 'Internal server error' });
        }
        if (!user)
            {
            if (info?.name === 'TokenExpiredError')
            {
                console.log("heeeeeeere");
                return res.status(401).json({
                    message: 'Token expired, Please log in again.'
                });
            }

            if (info?.message === 'No auth token')
            {
                console.log("heeeeeeeeere1");
                return res.status(401).json({
                    message: 'No token provided'
                });
            }
            return res.status(401).json({
                message: 'Invalid token'
            });
        }
        req.user = user;
        next();
    })(req, res, next);
};

module.exports = authenticateJWT;