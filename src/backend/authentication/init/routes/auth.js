const { Router } = require("express");
const { body } = require('express-validator');
const { register, dashboard } = require("../controllers/auth");
const { login } = require('../controllers/auth');
const authenticateJWT = require("../authenticateJWT");
const router = Router();

const validateRegister = [
    body('name').isLength({ min: 4 }).notEmpty().withMessage('oops: Name is required.').trim().escape(),
    body('email').isEmail().notEmpty().withMessage('oops: Email is required.').trim().escape(),
    body('password').isLength({ min: 8 }).withMessage('oops: Passowrd must be at least 8 characters long.').trim().escape(),
];

const validateLogin = [
    body('email').isEmail().notEmpty().withMessage('Oops: Email is required.').trim().escape(),
    body('password').notEmpty().withMessage('Oops: Password is required.').trim().escape(),
]

router.post('/register', validateRegister, register);
router.post('/login', validateLogin, login);
router.get('/dashboard', authenticateJWT, dashboard);

module.exports = router;