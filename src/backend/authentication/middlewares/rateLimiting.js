const ratelimit = require("express-rate-limit");

const  limiter = ratelimit({
    windowMs: 60 * 1000 ,
    max: 6,
    message: "the api has made too many requests, Please try again."
});


module.exports = limiter;