
const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const db = require('../models');
const jwt = require("jsonwebtoken");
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
        let user;
        let AuthenticatedUser;
        const tokenInfo = await response.json();
        const findAuthenticatedUser = await oauthUser.findOne({ where: { provider: profile.provider, provider_user_id: profile._json.sub}});
        const findUser = await User.findOne({ where: { email: profile._json.email } });
        if (!findUser) {
            user = await User.create({
                username: profile._json.name,
                email: profile._json.email,
            }, {
                fields: ['username', 'email']
            });
        }
        if (!findAuthenticatedUser) {
            const scopes = [
                ...new Set(
                    tokenInfo.scope
                    .split(" ")
                    .map(scope => scopeAliases[scope] || scope)
                ),
            ];
            AuthenticatedUser = await oauthUser.create({
                user_id: user.id,
                provider: profile.provider,
                provider_user_id: profile._json.sub,
                granted_scopes: scopes,
            }, {
                fields: ['user_id', 'provider', 'provider_user_id', 'granted_scopes']
            })
        }
        const token = jwt.sign(
            (user) ? { id: user.id } : { id: findUser.id },
            process.env.JWT_SECRET_KEY,
            {
                expiresIn: process.env.JWT_EXPIRATION_TIME,
            }
        );
        console.log(`token: ${token}`);
        const payload = {
            user: user,
            AuthenticatedUser: AuthenticatedUser,
            token: token
        }
        done(null, payload);

    } catch (err) {
        console.log(err);
        done(err, null);
    }
}));