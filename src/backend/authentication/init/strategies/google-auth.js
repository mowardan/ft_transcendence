
const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const db = require('../models');

require('dotenv').config({
    quiet: true
});

const oauthUser = db.oauth_accounts;

passport.use(new GoogleStrategy({
	clientID: process.env.GOOGLE_CLIENT_ID,
	clientSecret: process.env.GOOGLE_CLIENT_SECRET,
	callbackURL: process.env.GOOGLE_REDIRECT_URL,
	scope: ['email', 'profile']
}, async (accessToken, refreshToken, profile, done) => {
    console.log(accessToken);
    // console.log(refreshToken);
    console.log(profile);
    // const findOauthUser = await OauthUser.findOne({ where: { provider, provider_user_id } });
}));