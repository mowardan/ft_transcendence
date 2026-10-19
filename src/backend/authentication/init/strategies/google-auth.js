
const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const db = require('../models');
const { where } = require('sequelize');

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
    try {
        console.log(accessToken);
        // console.log(refreshToken);
        console.log(profile);
        const findUser = await oauthUser.findOne({ where: { provider: profile.provider, provider_user_id: profile._json.sub}});
        if (!findUser) {
            const user = await oauthUser.create({
                provider: profile.provider,
                provider_user_id: profile._json.sub,
            }, {
                fields: ['provider', 'provider_user_id']
            })
            return done(null, user);
        };
        done(null, findUser);

    } catch (err) {
        console.log(err);
        done(err, null);
    }
}));