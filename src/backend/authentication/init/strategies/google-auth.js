
const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const db = require('../models');
const { where } = require('sequelize');

require('dotenv').config({
    quiet: true
});

const oauthUser = db.oauth_accounts;
const User = db.User;

const scopeAliases = {
  "https://www.googleapis.com/auth/userinfo.email": "email",
  "https://www.googleapis.com/auth/userinfo.profile": "profile",
};


passport.use(new GoogleStrategy({
	clientID: process.env.GOOGLE_CLIENT_ID,
	clientSecret: process.env.GOOGLE_CLIENT_SECRET,
	callbackURL: process.env.GOOGLE_REDIRECT_URL,
	scope: ['email', 'profile']
}, async (accessToken, refreshToken, profile, done) => {
    try {
        const response = await fetch(
            "https://oauth2.googleapis.com/tokeninfo?access_token=" +
            encodeURIComponent(accessToken)
        );
        console.log(profile);
        const tokenInfo = await response.json();
        const findAuthenticatedUser = await oauthUser.findOne({ where: { provider: profile.provider, provider_user_id: profile._json.sub}});
        if (!findAuthenticatedUser) {
            const user = await User.create({
                username: profile._json.name,
                email: profile._json.email,
            }, {
                fields: ['username', 'email']
            });
            const scopes = [
                ...new Set(
                    tokenInfo.scope
                    .split(" ")
                    .map(scope => scopeAliases[scope] || scope)
                ),
            ];
            console.log(user.id);
            const AuthenticatedUser = await oauthUser.create({
                user_id: user.id,
                provider: profile.provider,
                provider_user_id: profile._json.sub,
                granted_scopes: scopes,
            }, {
                fields: ['user_id', 'provider', 'provider_user_id', 'granted_scopes']
            })
            return done(null, AuthenticatedUser);
        };
        done(null, findAuthenticatedUser);

    } catch (err) {
        console.log(err);
        done(err, null);
    }
}));