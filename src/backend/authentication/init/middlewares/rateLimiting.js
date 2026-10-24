const ratelimit = require("express-rate-limit");

const  limiter = ratelimit({
    windowMs: 60 * 1000 * 15,
    max: 5,
    message: "the api has many request pls try again    "
});


module.exports = limiter;