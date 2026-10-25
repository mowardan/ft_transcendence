const ratelimit = require("express-rate-limit");
const oneMinute = 60 * 1000;

const  limiter = (windowMs_var, max_var, msg_var) =>
{   
    return ratelimit({ //  here i return the ratelimit funciton
    windowMs: WindowMs_var , 
    max: max_var, 
    message: msg_var
    });
}

const limiterLogin = limiter(oneMinute * 15, 5 , "Too many login attempts from this IP, please try again after 15 minutes");
const limiterRegister = limiter(oneMinute * 15, 5 , "Too many register attempts from this IP, please try again after 15 minutes");
const limiterForgotPassword = limiter(oneMinute * 15, 5 , "Too many forgot password attempts from this IP, please try again after 15 minutes");
module.exports = {
    limiterLogin,
    limiterRegister,
    limiterForgotPassword
};