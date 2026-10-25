const rateLimit = require("express-rate-limit")

const limiter = rateLimit()=>
{
    {
        windowMs: 60 * 1000 * 15,
        max: 5,
        message:"too many API request try again after 15 min"
    }
}