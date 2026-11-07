const { validationResult } = require("express-validator");
const crypto = require('crypto');
const jwt = require("jsonwebtoken");
const { User, Email_verification_token, File, sequelize } = require('../models');
const bcrypt = require("bcryptjs");
const { sendVerificationEmail } = require('../services/sendVerificationEmail');
const sendNotification = require("../services/notificationService");

require("dotenv").config({
    quiet: true,
});


exports.register = async (req, res) => {
	const errors = validationResult(req);

	if (!errors.isEmpty())
	{
		return res.status(400).json({
			status: 'error',
			msg: 'validation error',
			errors: errors.array()
		});
    }
	
	try {
		const { fullName, email, password } = req.body;

        const existingEmail = await User.findOne({ where: { email } });
        if (existingEmail)
        {
			return res.status(409).json({
                status: 'error',
                msg: 'this email has already been used.',
            });
        }
        const hashedPassword = await bcrypt.hash(password, 12);
        
        const { newUser, token} = await sequelize.transaction(async (transaction) => {
            const newUser = await User.create({
                username: fullName,
                email,
                password: hashedPassword,
                email_verified: false,
            }, {
                fields: ['username', 'email', 'password', 'email_verified'],
                transaction
            }
            );
            const token = crypto.randomBytes(32).toString('hex');
            
            const hashedToken = crypto
                    .createHash('sha256')
                    .update(token)
                    .digest('hex');
            await Email_verification_token.create({
                    user_id: newUser.id,
                    token_hash: hashedToken,
                    expires_at: new Date(Date.now() + 15 * 60 * 1000),
                }, {
                    fields: ['user_id', 'token_hash', 'expires_at'],
                    transaction
            });
            return { newUser, token };
        });
        try {
            await sendVerificationEmail(email, newUser.id, token, fullName);
        } catch (err) {
            console.error(err);
            return res.status(201).json({
                status: 'success',
                msg: 'Account created, but the verification email could not be sent, Please request another verification email.'
            });
        }
        return res.status(201).json({
            status: 'success',
            msg: 'Registration successful. Check your email to verify your account.',
        });
    } catch (error) {
        if (error.name === 'SequelizeUniqueConstraintError') {
            return res.status(409).json({
                status: 'error',
                msg: 'This email has already been used.'
            });
        }
        console.log(error);
        return res.status(500).json({
            status: 'error',
            msg: 'Internal server error.',
        });
    }
}

exports.login = async (req, res) => {
    const errors = validationResult(req);
    
    if (!errors.isEmpty()) {
        return res.status(400).json({
            status: 'error',
            msg: 'Validation error',
            errors: errors.array()
        });
    }

    try
    {
        const { email, password } = req.body;
        
        
        const user = await User.findOne({ where: { email } });
        if (!user || !(await bcrypt.compare(password, user.password)))
        {
                return res.status(401).json({
                    status: 'error',
                    msg: 'Invalid credentials',
                    errors: [{ msg: "Invalid credentials" }]
                });
        }
        if (!user.email_verified) {
            return res.status(403).json({
                status: 'error',
                code: 'EMAIL_NOT_VERIFIED',
                msg: 'Please verify your email address before signing in.'
            });
        }
        if (user.totp_enabled === true) {
            const jti = crypto.randomUUID();
            const challenge = jwt.sign(
                { sub: user.id, purpose: 'mfa-challenge', jti },
                process.env.MFA_CHALLENGE_SECRET,
                {
                    expiresIn: '5min'
                }
            );
            await user.update({ mfa_challenge_jti: jti });
            return res.status(403).json({
                code: 'TOTP_ENABLED',
                msg: 'Please enter your six-digit authenticator code.',
                challenge
            });
        }
        const token = jwt.sign(
            { id: user.id },
            process.env.JWT_SECRET_KEY,
            {
                expiresIn: process.env.JWT_EXPIRATION_TIME,
            }
        );
        res.cookie('token', token, { httpOnly: true, secure: false, sameSite: 'strict', path: '/api/auth' });
        return res.status(200).json({
            status: 'Success',
            msg: 'Logged in successfully',
            user: {
                user: user.username,
                email,
            }
        });
    }
    catch (error) {
        return res.status(500).json({
            status: 'error',
            error: error.message,
            msg: 'Internal server error'
        });
    }
}

exports.profile = async (req, res) => {
    const { id } = req.user;
    let necessaryUserInfo;
    try {
        const findUser = await User.findByPk(id);
        if (!findUser) {
            return res.status(404).json({
                msg: "User not found"
            });
        }
        const count = await File.findAndCountAll({
            where: { owner_id: findUser.id },
            attributes: ['filename']
        });
        console.log(count);
        necessaryUserInfo = {
            username: findUser.username,
            email: findUser.email,
            photo: findUser.picture_url,
            file_count: count,
            totp_status: findUser.totp_enabled,
            email_notification: findUser.email_notification
        };
    } catch (err) {
        return res.status(500).json({
            msg: 'Internal Server Error'
        });
    }
    return res.status(200).json({
        msg: "this is the profile page.",
        user: necessaryUserInfo,
    })
}

exports.resendVerification = async (req, res) => {
    try {
        const { email } = req.body;
        const findUser = await User.findOne({
            where: { email }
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
        const [updateCount] = await Email_verification_token.update(
            {
                token_hash: newHashedToken,
                expires_at: new Date(Date.now() + 15 * 60 * 1000)
            },
            {
                where: { user_id: findUser.id }
            }
        );
        if (updateCount === 0) {
            return res.status(500).json({
                msg: 'Unable to generate a new verification link.'
            });
        }
        await sendVerificationEmail(email, findUser.id, newToken, findUser.username);
    } catch (err) {
        console.log(err);
        return res.status(500).json({
            msg: 'Internal Server Error'
        });
    }
    return res.status(200).json({
        msg: 'If an unverified account exists for this email, a verification email will be sent.'
    });
}


exports.LogoutHandler = async (req, res) => {
    res.clearCookie('token', {
        httpOnly: true,
        secure: false,
        sameSite: 'strict',
        path: '/api/auth'
    });
    return res.status(200).json({
        msg: 'Logged out successfully!'
    });
}

exports.updatePassword = async (req, res, next) => {
    const user = req.user;
    const { currentPassword, newPassword } = req.body;
    try {
        const findUser = await User.findOne({ where: { id: user.id } });
        if (!findUser) {
            return res.status(404).json({
                msg: 'User not found.'
            })
        }
        if (!(await bcrypt.compare(currentPassword, findUser.password))) {
            return res.status(400).json({
                msg: 'The current password you entered is incorrect.'
            });
        }
        const newPasswordHashed = await bcrypt.hash(newPassword, 12);
        await user.update({ password: newPasswordHashed });
        if (user.email_notification === true) {
            try {
                await sendNotification(findUser, {
                    event: "password_changed"
                });
            } catch (err) {
                console.error(err);
                return res.status(200).json({
                    msg: 'Password was updated successfully.'
                });
            }
        }
        return res.status(200).json({
            msg: 'Password was updated successfully.'
        });
    } catch (err) {
        return next(err);
    }
}


exports.updateUserInfo = async (req, res, next) => {
    const { fullName } = req.body;
    const user = req.user;
    try {
      const findUser = await User.findOne({ where: { id: user.id } });
      if (!findUser) {
        return res.status(404).json({
          msg: 'User not found.'
        });
      }
      if (findUser.username === fullName) {
        return res.status(400).json({
            msg: 'This username is identical to the current username.'
        });
      }
      await findUser.update({ username: fullName });
      if (findUser.email_notification === true) {
        try {
            await sendNotification(findUser, {
                event: "profile_name_updated",
                details: { new_username: fullName }
            });
        } catch (err) {
            console.error(err);
        }

      }
      return res.status(200).json({
        msg: 'Data updated successfully.'
      });
      
    } catch (err) {
      return next(err);
    }
}

