const { Router } = require("express");
const 
  {
    limiterLogin,
    limiterRegister
  }  = require("../middlewares/rateLimiting");
const {
  login,
  register,
  dashboard,
  profile
} = require("../controllers/auth");

const updateAvatar = require('../middlewares/updateAvatar');

const authenticateJWT = require("../authenticateJWT");
const { validateRegister, validateLogin, validateResult } = require('../utils/validations');
const passport = require('passport');
const router = Router();




router.post('/register', limiterRegister, validateResult, validateRegister, register);

router.post('/login',
    limiterLogin,
	  validateResult,
    validateLogin,
    login,
  );

router.get('/google', passport.authenticate("google", {
  prompt: "consent",
}));

router.get('/google/redirect', (req, res, next) => {
  passport.authenticate("google", { session: false}, (err, payload) => {
    if (err) return next(err);
    if (!payload) return res.sendStatus(500);
    const token = payload.token;

    res.cookie('token', token, { httpOnly: true, secure: false, sameSite: 'lax' });
    next();
  })(req, res, next);
}, (req, res) => {
  return res.redirect("http://localhost:5400/dashboard");
});

router.patch('/avatar', validateResult, authenticateJWT, updateAvatar);

router.get('/me', authenticateJWT, profile);


module.exports = router;