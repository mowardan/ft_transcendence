const { OAuth2Client } = require("google-auth-library");
const { Router } = require("express");
const { body, validationResult } = require('express-validator');
const { login, register, dashboard } = require("../controllers/auth");
const authenticateJWT = require("../authenticateJWT");
const passport = require('../config/passport');
const router = Router();

const validateResult = (req, res, next) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.status(400).json({
      errors: errors.array()
    });
  }
  next();
};

const validateRegister = [
  body('fullName').isLength({ min: 4 }).notEmpty().withMessage('oops: Name is required.').trim().escape(),
  body('email').isEmail().notEmpty().withMessage('oops: Email is required.').trim().escape(),
  body('password').isLength({ min: 8 }).withMessage('oops: Passowrd must be at least 8 characters long.').trim().escape(),
];

const validateLogin = [
  body('email').isEmail().notEmpty().withMessage('Oops: Email is required.').trim().escape(),
  body('password').notEmpty().withMessage('Oops: Password is required.').trim().escape(),
]


router.post('/register', validateRegister, validateResult, register);

router.post('/login',
    validateLogin,
	validateResult,
    login);

// router.get('/login/google-sign-in', passport.authenticate('google'))

router.get('/dashboard',
  authenticateJWT,
  dashboard);

module.exports = router;