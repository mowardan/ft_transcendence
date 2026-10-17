const { OAuth2Client } = require("google-auth-library");
const { Router } = require("express");
const { body, validationResult } = require('express-validator');
const { login, register, dashboard } = require("../controllers/auth");
const authenticateJWT = require("../authenticateJWT");
const { validateRegister, validateLogin } = require('../utils/validations');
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