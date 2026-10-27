const { Router } = require("express");
const 
  {
    limiterLogin,
    limiterRegister
  }  = require("../middlewares/rateLimiting");
const {
  login,
  register,
  profile,
  resendVerification,
  LogoutHandler
} = require("../controllers/authController");

const updateAvatar = require('../middlewares/updateAvatar');
const { emailVerification } = require('../controllers/emailVerificationController');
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
    if (err) return res.sendFile(
      path.resolve(
        __dirname,
        '../public/google-account-link-required.html'
      )
    );
    if (!payload) return res.status(500).json({
      msg: err.name
    });
    const token = payload.token;
    res.cookie('token', token, { httpOnly: true, secure: false, sameSite: 'lax' });
    next();
  })(req, res, next);
}, (req, res) => {
  return res.redirect("http://localhost:5400/dashboard");
});

router.patch('/avatar', validateResult, authenticateJWT, updateAvatar);

router.get('/me', authenticateJWT, profile);

router.post('/resend-verification', validateResult, resendVerification);

router.post('/2fa/enroll', validateResult);

router.post('/2fa/enable', validateResult);

router.post('/logout', validateResult, LogoutHandler);

module.exports = router;
