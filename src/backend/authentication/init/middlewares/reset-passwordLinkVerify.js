const { jwtDecode } = require('jwt-decode');
const passport = require('passport');

exports.LinkVerification = async (req, res) => {
    passport.authenticate('password-reset')
}