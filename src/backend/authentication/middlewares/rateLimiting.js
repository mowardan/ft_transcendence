const ratelimit = require("express-rate-limit");
const oneMinute = 60 * 1000;

const  limiter = (windowMs_var, max_var, msg_var) =>
{   
    return ratelimit({
    windowMs: windowMs_var ,
    max: max_var, 
    message: msg_var,
    standardHeaders: true, // here it will return rate limit info with a standardized format
    legacyHeaders: false, // here it will not return rate limit info with the old format
    });
}

const limiterLogin = limiter(oneMinute * 15, 5 , "Too many login attempts from this IP, please try again after 15 minutes");
const limiterRegister = limiter(oneMinute * 15, 10 , "Too many register attempts from this IP, please try again after 15 minutes");
const limiterForgotPassword = limiter(oneMinute * 15, 5 , "Too many forgot password attempts from this IP, please try again after 15 minutes");
const limiterPublicApi = limiter(oneMinute * 15, 100, "too many API request, please try again later");
const limiterResendVerification = limiter(oneMinute * 15, 5, "too many resend verification please try again later");
const limiterEmailVerification = limiter(oneMinute * 15, 10, "too many email verification please try again later");
const limiterPasswordUpdate = limiter(oneMinute * 15, 10, "too many password update please try again later");
const limiterFileUpload = limiter(oneMinute * 15, 20, "too many file upload please try again later");
const limiterTwoFactor = limiter(oneMinute * 15, 5, "too many requests");
const limiterResetPassword = limiter(oneMinute * 15, 6, "too many requests");

module.exports = {
    limiterLogin,
    limiterRegister,
    limiterForgotPassword,
    limiterPublicApi,
    limiterResendVerification,
    limiterEmailVerification,
    limiterPasswordUpdate,
    limiterFileUpload,
    limiterTwoFactor,
    limiterResetPassword
};