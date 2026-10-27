const crypto = require('crypto');
const { Op } = require('sequelize');
const {
    sequelize,
    User,
    Email_verification_token
} = require('../models');

const emailVerification = async (req, res) => {
    const token = req?.body.token || req.query.token;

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
                    transaction,
                    lock: transaction.LOCK.UPDATE
                });

            if (!verificationToken) {
                console.log('it ends here');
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

module.exports = { emailVerification };