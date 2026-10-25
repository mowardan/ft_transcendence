const ratelimit = require("express-rate-limit");

const  limiter = ratelimit({
    windowMs: 60 * 1000 , // here just for testing we put 1 min 
    max: 5,
    message: "the api has many request pls try again"
});


module.exports = limiter;