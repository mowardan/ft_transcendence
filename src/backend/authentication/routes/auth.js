const { Router } = require("express");
const path = require('path');
const {
  limiterLogin,
  limiterRegister
} = require("../middlewares/rateLimiting");

const { generateApiKey, revokeApiKey } = require('../controllers/apiKeyController');

const {
  login,
  register,
  profile,
  resendVerification,
  LogoutHandler,
  updatePassword,
  updateUserInfo
} = require("../controllers/authController");

const updateAvatar = require('../middlewares/updateAvatar');

const { body } = require('express-validator');

const authenticateJWT = require("../authenticateJWT");

const { confirmTotpEnrollement, disableTotp, verifyTotpLogin, totpController } = require('../controllers/totpController');
const { fileUpload, fileUploadMiddleware, deleteFile, fileList } = require('../controllers/fileController');
const {
  validateRegister,
  validateLogin,
  validateResult,
  validateChangePassword,
  validateUserInfo
} = require('../utils/validations');
const passport = require('passport');
const {downloadFile} = require("../controllers/fileController");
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
    res.cookie('token', token, { httpOnly: true, secure: false });
    next();
  })(req, res, next);
}, (req, res) => {
  return res.redirect("http://localhost:5400/dashboard");
});

router.get('/files/:id/download',authenticateJWT, downloadFile);

router.patch('/users/me', validateUserInfo, validateResult, authenticateJWT, updateUserInfo);

router.patch('/avatar', validateResult, authenticateJWT, updateAvatar);

router.get('/files:id', validateResult, authenticateJWT, fileList);

router.post('/files', authenticateJWT, fileUploadMiddleware, fileUpload);

router.get('/me', authenticateJWT, profile);

router.post('/resend-verification', validateResult, resendVerification);

router.post('/2fa/enroll', validateResult, authenticateJWT, totpController);

router.post('/2fa/enable', validateResult, authenticateJWT, confirmTotpEnrollement);

router.post('/2fa/verify-login', limiterLogin, validateResult, verifyTotpLogin);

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
