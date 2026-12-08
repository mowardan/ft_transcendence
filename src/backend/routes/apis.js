const { Router } = require("express");
const { sendPasswordResetEmail } = require('../services/sendResetPasswordEmail');
const { LinkVerification } = require('../middlewares/reset-passwordLinkVerify');
const { validateResult, validateEmail, passwordValidator } = require('../utils/validations');
const resetPassword = require('../middlewares/reset-password');
const {
        limiterForgotPassword, 
        limiterEmailVerification, 
        limiterResetPassword
        } = require("../middlewares/rateLimiting");
const path = require('path');
const { emailVerification, resendVerification } = require('../controllers/emailVerificationController');

    
const router = Router();

router.post('/resend-verification', limiterEmailVerification, resendVerification);

router.post('/forget-password', limiterForgotPassword, validateEmail, validateResult, sendPasswordResetEmail);

router.get('/reset-password', LinkVerification, (_req, res) => {
    res.status(200).json({
        msg: 'this is the reset-password page.'
    });
});

router.patch('/reset-password', limiterResetPassword ,passwordValidator, validateResult, LinkVerification, resetPassword);

router.get('/reset-password/failed', (req, res) => {
    return res.sendFile(
        path.resolve(
            __dirname,
            '../public/reset-token-invalid.html'
        )
    );
});

router.post('/verify-email', limiterEmailVerification, emailVerification);

module.exports = router;
