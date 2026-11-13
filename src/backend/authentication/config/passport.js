const passport = require('passport');
const { ExtractJwt, Strategy: JwtStrategy,  } = require('passport-jwt');
const { User } = require('../models');
const { cookie } = require('express-validator');
const crypto = require('crypto');

require('dotenv').config({
	quiet: true
});


const cookieExtractor = (req) => {
	return req?.cookies?.token || null;
};

const secret = crypto.randomBytes(32).toString('hex');

let options = {
	jwtFromRequest: ExtractJwt.fromExtractors([
		cookieExtractor,
	]),
	secretOrKey: process.env.JWT_SECRET_KEY || secret,
};


passport.use(new JwtStrategy(options, async (jwt_payload, done) => {
	try
	{
		const user = await User.findByPk(jwt_payload.id);
		if (!user)
			return done(null, false);
		return done(null, user);
	}
	catch (error)
	{
		return done(error, false);
	}
}));