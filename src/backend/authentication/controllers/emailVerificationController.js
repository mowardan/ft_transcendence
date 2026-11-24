const crypto = require('crypto');
const { Op } = require('sequelize');
const { sendVerificationEmail } = require('../services/sendVerificationEmail');

const {
    sequelize,
    User,
    Email_verification_token
} = require('../models');

const emailVerification = async (req, res) => {
    const token = req.body?.token || req.query?.token;

    if (typeof token !== 'string' || !token) {
        return res.status(400).json({
            msg: 'Verification token is required.'
        });
    }

    try {
        const tokenHash = crypto
            .createHash('sha256')
            .update(token)
            .digest('hex');

        const verified = await sequelize.transaction(async (transaction) => {
            const verificationToken =
                await Email_verification_token.findOne({
                    where: {
                        token_hash: tokenHash,
                        expires_at: {
                            [Op.gt]: new Date()
                        }
                    },
                    attributes: ['user_id'],
                    transaction,
                    lock: transaction.LOCK.UPDATE
                });

            if (!verificationToken) {
                return false;
            }
            const user = await User.findByPk(
                verificationToken.user_id,
                { transaction }
            );

            if (!user) {
                await verificationToken.destroy({ transaction });
                return false;
            }

            await user.update(
                { email_verified: true },
                { transaction }
            );

            await verificationToken.destroy({ transaction });

            return true;
        });

        if (!verified) {
            return res.status(400).json({
                msg: 'Verification link is invalid, expired, or already used.'
            });
        }

        return res.status(200).json({
            msg: 'Email verified successfully.'
        });

    } catch (error) {
        console.error('Email verification failed:', error);

        return res.status(500).json({
            msg: 'Unable to verify email.'
        });
    }
};

const resendVerification = async (req, res) => {
    try {
        const { email } = req.body;
        const findUser = await User.findOne({
            where: { email },
            attributes: ['id', 'username', 'email_verified']
        });
        if (!findUser || findUser.email_verified === true) {
            return res.status(200).json({
                msg: 'If an unverified account exists for this email, a verification email will be sent.'
            });
        }
        const newToken = crypto.randomBytes(32).toString('hex');
    
        const newHashedToken = crypto
            .createHash('sha256')
            .update(newToken)
            .digest('hex');
        const [updateCount] = await Email_verification_token.update({
                token_hash: newHashedToken,
                expires_at: new Date(Date.now() + 15 * 60 * 1000)
            }, {
                where: { user_id: findUser.id }
            }
        );
        if (updateCount === 0) {
            return res.status(500).json({
                msg: 'Unable to generate a new verification link.'
            });
        }
        try {
            await sendVerificationEmail(email, findUser.id, newToken, findUser.username);
        } catch (err) {
            console.warn(err);
        }
        return res.status(200).json({
            msg: 'If an unverified account exists for this email, a verification email will be sent.'
        });
    } catch (err) {
        console.log(err);
        return res.status(500).json({
            msg: 'Internal Server Error'
        });
    }
}

module.exports = { emailVerification, resendVerification };