const { Router } = require("express");
const path = require('path');
const limiter  = require("../middlewares/rateLimiting");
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

const { confirmTotpEnrollement, disableTotp, verifyTotpLogin, totpController } = require('../controllers/totpController');
const { fileUpload, fileUploadMiddleware } = require('../controllers/fileController');
const { validateRegister, validateLogin, validateResult } = require('../utils/validations');
const passport = require('passport');
const router = Router();



router.post('/register', validateResult, validateRegister, register);

router.post('/login',
    limiter,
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
    res.cookie('token', token, { httpOnly: true, secure: false });
    next();
  })(req, res, next);
}, (req, res) => {
  return res.redirect("http://localhost:5400/dashboard");
});

router.patch('/avatar', validateResult, authenticateJWT, updateAvatar);

router.post('/files', authenticateJWT, fileUploadMiddleware, fileUpload);

router.get('/me', authenticateJWT, profile);

router.post('/resend-verification', validateResult, resendVerification);

router.post('/2fa/enroll', validateResult, authenticateJWT, totpController);

router.post('/2fa/enable', validateResult, authenticateJWT, confirmTotpEnrollement);

router.post('/2fa/verify-login', limiter, validateResult, verifyTotpLogin);

router.post('/2fa/disable', validateResult, authenticateJWT, disableTotp);

router.post('/logout', validateResult, LogoutHandler);

module.exports = router;
