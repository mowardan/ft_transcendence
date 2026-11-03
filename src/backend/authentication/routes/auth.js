const { Router } = require("express");
const path = require('path');
const limiter  = require("../middlewares/rateLimiting");

const { generateApiKey, revokeApiKey } = require('../controllers/apiKeyController');

const {
  login,
  register,
  profile,
  resendVerification,
  LogoutHandler,
  updatePassword,
  updateUserInfo,
} = require("../controllers/authController");

const updateAvatar = require('../middlewares/updateAvatar');

const { body } = require('express-validator');

const authenticateJWT = require("../authenticateJWT");

const { confirmTotpEnrollement, disableTotp, verifyTotpLogin, totpController } = require('../controllers/totpController');
const {
  fileUpload,
  fileUploadMiddleware,
  deleteFile,
  fileList, 
  getFilebyId,
  updateFilename
} = require('../controllers/fileController');
const {
  validateRegister,
  validateLogin,
  validateResult,
  validateChangePassword,
  validateUserInfo,
  validateEmail
} = require('../utils/validations');
const passport = require('passport');
const router = Router();



router.post('/register', validateRegister, validateResult, register);

router.post('/login',
    limiter,
    validateLogin,
	  validateResult,
    login,
  );

router.get('/google', passport.authenticate("google", {
  prompt: "consent",
}));

router.get('/google/redirect', (req, res, next) => {
  passport.authenticate("google", { session: false }, (err, payload, info) => {
    if (err) return res.sendFile(
      path.resolve(
        __dirname,
        '../public/google-account-link-required.html'
      )
    );
    if (info?.code === 'TOTP_ENABLED') {
      res.cookie('mfa_challenge', info.challenge, {
        httpOnly: true,
        secure: false,
        maxAge: 5 * 60 * 1000,
        path: '/api/auth'
      });
      return res.redirect(`${process.env.APP_BASE_URL}/2fa-verify?source=google`);
    }
    if (!payload) {
      return res.status(500).json({
        msg: err
      });
    }
    const token = payload.token;
    res.cookie('token', token, { httpOnly: true, secure: false, path: '/api/auth', sameSite: 'strict' });
    next();
  })(req, res, next);
}, (req, res) => {
  return res.redirect("http://localhost:5400/dashboard");
});

router.patch('/users/me', validateUserInfo, validateResult, authenticateJWT, updateUserInfo);

router.patch('/avatar', validateResult, authenticateJWT, updateAvatar);

router.get('/files', validateResult, authenticateJWT, fileList);

router.get('/files/:id', validateResult, authenticateJWT, getFilebyId);

router.post('/files', validateResult, authenticateJWT, fileUploadMiddleware, fileUpload);

router.patch('/files/:id', validateResult, authenticateJWT, updateFilename);

router.get('/me', authenticateJWT, profile);

router.post('/resend-verification', validateEmail, validateResult, resendVerification);

router.post('/2fa/enroll', validateResult, authenticateJWT, totpController);

router.post('/2fa/enable', validateResult, authenticateJWT, confirmTotpEnrollement);

router.post('/2fa/verify-login', limiter, validateResult, verifyTotpLogin);

router.patch('/update-password',
  validateChangePassword,
  validateResult,
  authenticateJWT,
  updatePassword)

router.post('/2fa/disable', validateResult, authenticateJWT, disableTotp);

router.post('/api-key/generate', validateResult, authenticateJWT, generateApiKey);

router.post('/logout', validateResult, LogoutHandler);

router.delete('/api-key/revoke/:id', validateResult, authenticateJWT, revokeApiKey)

router.delete('/files/:id', validateResult, authenticateJWT, deleteFile);

module.exports = router;
