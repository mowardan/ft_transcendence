
const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const crypto = require('crypto');
const { verifyGoogleOAuth } = require('../services/googleOAuthVerify');


require('dotenv').config({
	quiet: true
});

passport.use(new GoogleStrategy({
	clientID: process.env.GOOGLE_CLIENT_ID,
	clientSecret: process.env.GOOGLE_CLIENT_SECRET,
	callbackURL: process.env.GOOGLE_REDIRECT_URL,
}, verifyGoogleOAuth));

