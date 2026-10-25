
const jwt = require('jsonwebtoken');

const { User, oauth_accounts } = require('../models');

const oauthUser = oauth_accounts;


const scopeAliases = {
  "https://www.googleapis.com/auth/userinfo.email": "email",
  "https://www.googleapis.com/auth/userinfo.profile": "profile",
};

async function verifyGoogleOAuth (
    accessToken,
    refreshToken,
    profile,
    done
) {
    try {
        const response = await fetch(
            "https://oauth2.googleapis.com/tokeninfo?access_token=" +
            encodeURIComponent(accessToken)
        );
        if (!response.ok) {
            throw new Error(
                `Google token-info request failed: HTTP ${response.status}`
            );
        }
        const tokenInfo = await response.json();
        if (!tokenInfo.scope) {
            throw new Error("Google response did not contain granted scopes.")
        }
        const scopes = [
            ...new Set(
                tokenInfo.scope
                .split(" ")
                .map(scope => scopeAliases[scope] || scope)
            ),
        ];
        const provider = profile.provider;
        const providerUserId = profile._json.sub;
        const email = profile._json.email;
        const photo = profile._json.picture;
        
        if (!email || !providerUserId) {
            throw new Error("Google profile is missing required identity fields");
        }
        const findAuthenticatedUser = await oauthUser.findOne({ where: { provider, provider_user_id: providerUserId}});

        let user;
        let AuthenticatedUser = findAuthenticatedUser;
        if (findAuthenticatedUser) {
            user = await User.findByPk(findAuthenticatedUser.user_id);

            if (!user) {
                throw new Error(
                    "OAuth account references nonexistent local user"
                );
            }
        }
        else {
            const findUser = await User.findOne({
                where: { email: profile._json.email }
            });
            if (findUser) {
                throw new Error(
                    "An account with this email already exists. " +
                    "Authenticate to that account before linking Google."
                );
            }
            const result = await User.sequelize.transaction(async (transaction) => {
                const newUser = await User.create({
                    username: profile._json.name,
                    email,
                    picture_path: photo
                }, {
                    fields: ["username", "email", "picture_path"],
                    transaction
                });
                const newOauthAccount = await oauthUser.create({
                    user_id: newUser.id,
                    provider,
                    provider_user_id: providerUserId,
                    granted_scopes: scopes
                }, {
                    fields: ["user_id", "provider", "provider_user_id", "granted_scopes"],
                    transaction
                });
    
                return {
                    newUser,
                    oauthAccount: newOauthAccount
                };
            });
            user = result.newUser;
            AuthenticatedUser = result.newOauthAccount;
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

module.exports = { verifyGoogleOAuth };