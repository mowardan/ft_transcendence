const { Router } = require("express");
const path = require('path');
const {
  limiterRegister,
  limiterLogin,
  limiterResendVerification,
  limiterTwoFactor,
  limiterFileUpload,
  limiterPasswordUpdate
}  = require("../middlewares/rateLimiting");

const { generateApiKey, revokeApiKey } = require('../controllers/apiKeyController');

const { updateNotifStatus } = require('../controllers/notificationController');

const {
  login,
  register,
  profile,
  LogoutHandler,
  updatePassword,
  updateUserInfo,
} = require("../controllers/authController");

const { resendVerification } = require('../controllers/emailVerificationController');

const updateAvatar = require('../middlewares/updateAvatar');

const crypto = require('crypto');

const { verifyState } = require('../services/googleOAuthVerify');
const { downloadFile } = require('../controllers/fileController');
const authenticateJWT = require("../authenticateJWT");
const { getSharedByMe, getSharedWithMe, deleteShare } = require("../controllers/sharedFilesController");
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
  validateEmail,
  validateShareEmail,
  validateAvatarUrl,
  validateFilenamePatch,
  validateIdParameter,
  validate2FACode,
  validateFileId
} = require('../utils/validations');
const passport = require('passport');
const { createShare } = require("../controllers/shareController");

const router = Router();



router.post('/register', limiterRegister,validateRegister, validateResult, register);

router.post('/login',
    limiterLogin,
    validateLogin,
	  validateResult,
    login,
  );

router.get('/google', (req, res, next) => {
  const state = crypto.randomBytes(32).toString('hex');
	
	res.cookie("oauth_state", state, {
		httpOnly: true,
		secure: true,
		sameSite: 'lax',
		path: '/api/auth/google',
		maxAge: 5 * 60 * 1000
	});
  passport.authenticate("google", {
    prompt: "consent",
    scope: ['email', 'profile'],
    session: false,
    state

  })(req, res, next);
});

router.get('/google/redirect', verifyState, (req, res, next) => {
  passport.authenticate("google", { session: false }, (err, payload, info) => {
    if (info?.code === 'OAUTH_ACCOUNT_NOT_LINKED') {
      return res.sendFile(
        path.resolve(
          __dirname,
          '../public/oauth-account-notLinked.html'
        ));
      }
      if (err) {
        console.error('Google OAuth failed:', err);
        return res.sendFile(
          path.resolve(
            __dirname,
            '../public/google-oauth-failed.html'
          )
        );
      }
      if (info?.code === 'TOTP_ENABLED') {
          res.cookie('mfa_challenge', info.challenge, {
            httpOnly: true,
            secure: true,
            maxAge: 5 * 60 * 1000,
            sameSite: 'strict',
            path: '/api/auth'
          });
          return res.redirect(`${process.env.APP_BASE_URL}/2fa-verify?source=google`);
      }
    if (typeof payload !== 'object' || !payload) {
      return res.sendFile(
        path.resolve(
          __dirname,
          '../public/google-oauth-failed.html'
        )
      )
    }
    const token = payload.token;
    res.cookie('token', token, { httpOnly: true, secure: true, path: '/api/auth', sameSite: 'strict' });
    next();
  })(req, res, next);
}, (_req, res) => {
  return res.redirect(`${process.env.APP_BASE_URL}/dashboard`);
});

router.patch('/users/me', authenticateJWT, validateUserInfo, validateResult, updateUserInfo);

router.patch('/avatar', authenticateJWT, validateAvatarUrl, validateResult, updateAvatar);

router.patch('/email-notif', authenticateJWT, updateNotifStatus);

router.get('/files', authenticateJWT, fileList);

router.get('/files/:id', authenticateJWT, validateIdParameter, validateResult, getFilebyId);

router.post('/files',limiterFileUpload ,authenticateJWT, fileUploadMiddleware, fileUpload);

router.patch('/files/:id', authenticateJWT, validateFilenamePatch, validateResult, updateFilename);

router.get('/me', authenticateJWT, profile);

router.post('/resend-verification', limiterResendVerification, validateEmail, validateResult, resendVerification);

router.get('/files/:id/download', authenticateJWT, validateIdParameter, validateResult, downloadFile);

router.get('/shared/with-me', authenticateJWT, getSharedWithMe);

router.get('/shared/by-me',authenticateJWT, getSharedByMe);

router.post('/files/:id/shares', authenticateJWT, validateShareEmail, validateFileId, validateResult, createShare);

router.post('/2fa/enroll', authenticateJWT, totpController);

router.post('/2fa/enable', authenticateJWT, confirmTotpEnrollement);

router.post('/2fa/verify-login',limiterTwoFactor ,validate2FACode, validateResult, verifyTotpLogin);

router.patch('/update-password',
  limiterPasswordUpdate,
  authenticateJWT,
  validateChangePassword,
  validateResult,
  updatePassword)

router.post('/2fa/disable', authenticateJWT, disableTotp);

router.post('/api-key/generate', authenticateJWT, generateApiKey);

router.post('/logout', LogoutHandler);

router.delete('/api-key/revoke/:id', authenticateJWT, validateIdParameter, validateResult, revokeApiKey);

router.delete('/shared/:shared', authenticateJWT, validateIdParameter, validateResult, deleteShare);

router.delete('/files/:id', authenticateJWT, validateIdParameter, validateResult, deleteFile);

module.exports = router;
