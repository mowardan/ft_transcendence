const { validationResult } = require("express-validator");
const jwt = require("jsonwebtoken");
const db = require('../models');
const { jwtDecode } = require('jwt-decode');
const bcrypt = require("bcryptjs");
const { where } = require("sequelize");
const { use } = require("passport");

require("dotenv").config({
    quiet: true,
});

const User = db.User; 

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

        const existingUsername = await User.findOne({ where: { username: fullName } });
        if (existingUsername)
        {
            console.log(existingUsername);
            return res.status(409).json({
                status: 'error',
                msg: 'Username already exists.'
            });
        }
        const existingEmail = await User.findOne({ where: { email } });
        if (existingEmail)
        {
			return res.status(409).json({
                status: 'error',
                msg: 'this email has already been used.',
            });
        }
        const hashedPassword = await bcrypt.hash(password, 12);
        const user = await User.create({
            username: fullName,
            email,
            password: hashedPassword,
        }, {
            fields: ['username', 'email', 'password']
        }
        );
        
        return res.status(201).json({
            status: 'Success',
            msg: 'User created successfully.',
        });
    } catch (error) {
        return res.status(500).json({
            status: 'error',
            msg: 'Internal server error.',
            errors: error.message,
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
        
        const token = jwt.sign(
            { id: user.id },
            process.env.JWT_SECRET_KEY,
            {
                expiresIn: process.env.JWT_EXPIRATION_TIME,
            }
        );
        res.cookie('token', token, { httpOnly: true, secure: false });
        return res.status(200).json({
            status: 'Success',
            msg: 'Logged in successfully',
            user: {
                user: user.username,
                email,
                token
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

exports.dashboard = async (req, res) => {
    return res.status(200).json({
        msg: "this is the Dashboard Page.",
    });
}

<<<<<<< HEAD
=======
exports.profile = async (req, res) => {
    const token = req.cookies.token;
    let necessaryUserInfo;
    if (token)
    {
        const payload = jwtDecode(token);
        const findUser = await User.findByPk(payload.id);
        if (!findUser) {
            return res.json(404).json({
                msg: "User not found"
            });
        }
        necessaryUserInfo = {
            username: findUser.username,
            email: findUser.email
        }
    }
    return res.status(200).json({
        msg: "this is the profile page.",
        user: necessaryUserInfo,
    })
}
>>>>>>> origin/feature/authentication
