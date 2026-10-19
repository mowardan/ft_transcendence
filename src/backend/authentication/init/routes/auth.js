const { Router } = require("express");
const { body, validationResult } = require('express-validator');
const { login, register, dashboard } = require("../controllers/auth");
const authenticateJWT = require("../authenticateJWT");
const { validateRegister, validateLogin } = require('../utils/validations');
const passport = require('passport');
const router = Router();
const { account } = require('../strategies/google-auth');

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

router.get('/google', passport.authenticate("google", {
  prompt: "consent",
}));

router.get('/google/redirect', passport.authenticate("google", {
    session: false
  }),
  (req, res) => {
    res.redirect("http://localhost:5173/dashboard");
});

router.get('/dashboard',
  authenticateJWT,
  dashboard);

module.exports = router;