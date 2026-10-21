const { Router } = require("express");
const { validationResult } = require('express-validator');
const {
  login,
  register,
  dashboard,
  profile
} = require("../controllers/auth");
const authenticateJWT = require("../authenticateJWT");
const { validateRegister, validateLogin } = require('../utils/validations');
const passport = require('passport');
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

router.get('/google', passport.authenticate("google", {
  prompt: "consent",
}));

router.get('/google/redirect', (req, res, next) => {
  passport.authenticate("google", { session: false}, (err, payload) => {
    if (err) return next(err);
    if (!payload) return res.sendStatus(500);
    const coreUser = payload.user;
    const token = payload.token;

    req.customAuthPayload = {
      user: coreUser,
      token: token
    }
    res.cookie('token', token, { httpOnly: true, secure: false });
    next();
  })(req, res, next);
}, (req, res) => {
  return res.redirect("http://localhost:5400/dashboard");
});

router.get('/dashboard',
  authenticateJWT,
  dashboard);

router.get('/me', authenticateJWT, profile);

module.exports = router;