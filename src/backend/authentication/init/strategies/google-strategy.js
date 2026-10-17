const { Strategy } = require('passport-google-oauth2');
const passport = require('passport');

passport.use(
    new Strategy({
        clientId: process.env.GOOGLE_CLIENT_ID,
		clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        callbackURL: 'http://localhost:8081/api/auth/google/redirect',
        scope: ['email']
    }, () => {})
);