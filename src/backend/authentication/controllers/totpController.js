const jwt = require('jsonwebtoken');
const { generalEnrollement, verifyTotp } = require('../services/totpService');
const { encryptTotpSecret, decryptTotpSecret } = require('../utils/totpCrypto');
const { User } = require('../models');
const sendNotification = require('../services/notificationService');


exports.totpController = async (req, res) => {
    const user = req?.user;
    if (!user) {
        return res.status(401).json({ msg: 'Authentication required.' });
    }
    if (user.totp_enabled) {
        return res.status(409).json({
            msg: 'Two-factor authentication is already enabled.'
        });
    }

    try {
        const { secret, qrCode } = await generalEnrollement(user.email);
        const encryptedSecret = encryptTotpSecret(secret);
        await user.update({ totp_secret_encrypted: encryptedSecret });
        return res.status(200).json({
            qrCode: qrCode
        });
    } catch (err) {
        console.log(err);
        return res.status(500).json({
            msg: 'Internal server error',
        });
    }
}

exports.confirmTotpEnrollement = async (req, res, next) => {
    const { code } = req.body;

    if (typeof code !== 'string' || !/^\d{6}$/.test(code)) {
        return res.status(400).json({
            msg: 'Please enter a valid six-digit code.'
        });
    }
    try {
        const user = req.user;
        if (!user) {
            return res.status(401).json({
                msg: 'Authentication required.'
            })
        }
        
        if (user.totp_enabled) {
            return res.status(409).json({
                msg: 'Two-factor authentication is already enabled.'
            })
        }
        
        if (!user.totp_secret_encrypted) {
            return res.status(400).json({
                msg: 'Please start 2FA enrollement first.'
            });
        }
        const secret = decryptTotpSecret(user.totp_secret_encrypted);
        const isValid = await verifyTotp(secret, code);
        if (!isValid) {
            return res.status(400).json({
                msg: 'Invalid authenticator code. Please try again.'
            })
        }
        await user.update({
            totp_enabled: true
        });
        if (user.email_notification === true) {
            try {
                await sendNotification(user, {
                    event: "totp_enabled",
                });
            } catch (err) {
                console.error(err);
                return res.status(200).json({
                    msg: 'Two-factor authentication enabled successfully.'
                });        
            }
        }
        return res.status(200).json({
            msg: 'Two-factor authentication enabled successfully.'
        });
        
    } catch (err) {
        return next(err);
    }
}

exports.disableTotp = async (req, res, next) => {
    const { code } = req?.body || {};
    const user = req?.user;

    if (!user) {
        return res.status(401).json({ msg: 'Authentication required.' });
    }
    if (typeof code !== 'string' || !/^\d{6}$/.test(code)) {
        return res.status(400).json({
            msg: 'Please enter a valid six-digit authenticator code.'
        });
    }
    if (!user.totp_enabled || !user.totp_secret_encrypted) {
        return res.status(400).json({
            msg: 'Two-factor authentication is not enabled.'
        });
    }

    try {
        const secret = decryptTotpSecret(user.totp_secret_encrypted);
        const isValid = await verifyTotp(secret, code);
        if (!isValid) {
            return res.status(401).json({ msg: 'Invalid authenticator code.' });
        }

        await user.update({
            totp_enabled: false,
            totp_secret_encrypted: null
        });
        if (user.email_notification === true) {
            try {
                await sendNotification(user, {
                    event: "totp_disabled"
                });
            } catch (err) {
                console.error(err);
                return res.status(200).json({
                    msg: 'Two-factor authentication disabled.'
                });
            }
        }
        return res.status(200).json({
            msg: 'Two-factor authentication disabled.'
        });
    } catch (error) {
        return next(error);
    }
};

exports.verifyTotpLogin = async (req, res, next) => {
    const { code } = req.body;
    const challenge = req.body?.challenge || req.cookies?.mfa_challenge;

    if (
        typeof challenge !== 'string' ||
        typeof code !== 'string' ||
        !/^\d{6}$/.test(code)
    ) {
        return res.status(400).json({
            msg: 'A valid challenge and six-digit code are required.'
        });
    }

    try {
        const payload = jwt.verify(
            challenge,
            process.env.MFA_CHALLENGE_SECRET
        );

        if (
            payload.purpose !== 'mfa-challenge' ||
            !payload.sub || !payload.jti
        ) {
            return res.status(401).json({
                msg: 'Invalid or expired login challenge.'
            });
        }

        const user = await User.findByPk(payload.sub);
        if (!user || !user.totp_enabled || !user.totp_secret_encrypted) {
            return res.status(401).json({
                msg: 'Unable to complete authentication.'
            });
        }
        const secret = decryptTotpSecret(
            user.totp_secret_encrypted
        );

        const isValid = await verifyTotp(secret, code);

        if (!isValid) {
            return res.status(401).json({
                msg: 'Invalid authenticator code.'
            });
        }
        const [consumed] = await User.update(
            { mfa_challenge_jti: null },
            {
                where: {
                    id: user.id,
                    mfa_challenge_jti: payload.jti,
                    totp_enabled: true
                },
            }
        );

        if (consumed !== 1) {
            return res.status(401).json({ msg: 'Challenge is invalid or already used.' });
        }

        res.clearCookie('mfa_challenge', {
            httpOnly: true,
            secure: false,
            sameSite: 'strict',
            path: '/api/auth'
        });

        const token = jwt.sign(
            { id: user.id },
            process.env.JWT_SECRET_KEY,
            { expiresIn: process.env.JWT_EXPIRATION_TIME || '2h' }
        );

        res.cookie('token', token, {
            httpOnly: true,
            secure: true,
            maxAge: 5 * 60 * 60 * 1000,
            sameSite: 'strict',
            path: '/api/auth'
        });

        return res.status(200).json({
            msg: 'Login successful.'
        });

    } catch (error) {
        if (
            error.name === 'TokenExpiredError' ||
            error.name === 'JsonWebTokenError' ||
            error.name === 'NotBeforeError'
        ) {
            return res.status(401).json({
                msg: 'Invalid or expired login challenge.'
            });
        }

        return next(error);
    }
};
