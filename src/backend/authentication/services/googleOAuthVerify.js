
const jwt = require('jsonwebtoken');

const crypto = require('crypto');

const { User, Oauth_account } = require('../models');
const sendNotification = require('./notificationService');

const oauthUser = Oauth_account;


const scopes = [
    "email",
    "profile",
];

const verifyState = (req, res, next) => {
    const { state } = req.query;
    const OAuthState = req.cookies.oauth_state;
    res.clearCookie("oauth_state", {
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
        path: '/api/auth/google'
    });
    if (typeof state !== 'string' ||
        typeof OAuthState !== 'string' || OAuthState !== state) {
            return res.status(403).json({
                code: 'INVALID_OAUTH_STATE',
                msg: "We couldn't verify your authentication request. Please restart the Google sign-in process and try again."
            })
    }
    return next();
}

async function verifyGoogleOAuth (
    accessToken,
    refreshToken,
    profile,
    done
) {
    try {
        const provider = profile.provider;
        const providerUserId = profile._json.sub;
        const email_verified = profile._json.email_verified;
        const email = profile._json.email;
        const photo = profile._json.picture;
        
        
        if (!email || !providerUserId || email_verified !== true) {
            throw new Error("Google profile is missing required identity fields");
        }
        const findAuthenticatedUser = await oauthUser.findOne({ where: { provider, provider_user_id: providerUserId }});

        let user;
        let AuthenticatedUser = findAuthenticatedUser;
        if (findAuthenticatedUser) {
            user = await User.findByPk(findAuthenticatedUser.user_id);

            if (!user) {
                throw new Error(
                    "OAuth account references nonexistent local user"
                );
            }
            if (user.totp_enabled === true) {
                const jti = crypto.randomUUID();
                const challenge = jwt.sign(
                    { sub: user.id, purpose: 'mfa-challenge', jti },
                    process.env.MFA_CHALLENGE_SECRET,
                    {
                        expiresIn: '5m'
                    }
                );
                await user.update({ mfa_challenge_jti: jti });
                return done(null, false, {
                    challenge: challenge,
                    code: 'TOTP_ENABLED'
                })
            }
        }
        else {
            const findUser = await User.findOne({
                where: { email: profile._json.email },
                attributes: ['email']
            });
            if (findUser) {
                return done(null, false, {
                    code: 'GOOGLE_ACCOUNT_LINK_REQUIRED'
                });
            }
            const result = await User.sequelize.transaction(async (transaction) => {
                const newUser = await User.create({
                    username: profile._json.name,
                    email,
                    picture_url: photo,
                    email_verified,
                    createdAt: new Date(),
                }, {
                    fields: ["username", "email", "password", "picture_url", "email_verified", "createdAt"],
                    transaction
                });
                const newOauthAccount = await oauthUser.create({
                    user_id: newUser.id,
                    provider,
                    provider_user_id: providerUserId,
                    granted_scopes: scopes,
                    createdAt: new Date(),
                }, {
                    fields: ["user_id", "provider", "provider_user_id", "granted_scopes", "createdAt"],
                    transaction
                });

                return {
                    newUser,
                    oauthAccount: newOauthAccount
                };
            });
            user = result.newUser;
            AuthenticatedUser = result.newOauthAccount;
            try {
                await sendNotification(user, {
                    event: "google_account_created",
                });
            } catch (err) {
                console.error(err);
            }
        }

        const token = jwt.sign(
            { id: user.id },
            process.env.JWT_SECRET_KEY,
            {
                expiresIn: process.env.JWT_EXPIRATION_TIME,
            }
        );
        const payload = {
            user,
            AuthenticatedUser,
            token: token,
        }
        done(null, payload);

    } catch (err) {
        console.log(err);
        done(err, null);
    }
}

module.exports = { verifyGoogleOAuth, verifyState };
