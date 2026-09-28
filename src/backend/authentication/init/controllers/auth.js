const { validationResult } = require("express-validator");
const db = require('../models');
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const { where } = require("sequelize");


require("dotenv").config();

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
        const { name, email, password } = req.body;

        const existingUser = await User.findOne({ where: { email: req.body.email } });
        if (existingUser) {
            return res.status(409).json({
                status: 'error',
                msg: 'User with this email already exists',
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);
        email = req.body.email.trim().toLowerCase();
        const user = await User.create({
            name,
            email,
            password: hashedPassword,
        });

        const token = jwt.sign(
            { id: user.id },
            process.env.JWT_SECRET_KEY,
            {
                expiresIn: process.env.JWT_EXPIRATION_TIME,
            }
        );

        return res.status(201).json({
            status: 'Success',
            msg: 'User created successfully.',
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                token,
            },
        });
    } catch (error) {
        console.log(error);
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
        console.log(errors);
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
                expiresIn: process.env.JWT_EXPIRATION_TIME
            }
        );

        return res.status(200).json({
            status: 'Success',
            msg: 'Logged in successfully',
            user: {
                name: user.name,
                email: user.email,
                token
            }
        });
    }
    catch (error) {
        console.log(error);
        return res.status(500).json({
            status: 'error',
            error: error.message,
            msg: 'Internal server error'
        });
    }
}

exports.dashboard = async (req, res) => {
    console.log(req.body);
    return res.status(200).json({
        msg: "this is the Dashboard Page."
    });
}