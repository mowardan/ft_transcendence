const { Router } = require("express");
const { sendPasswordResetEmail } = require('../services/sendResetPasswordEmail');
const { LinkVerification } = require('../middlewares/reset-passwordLinkVerify');
const { validateResult } = require('../utils/validations');
const resetPassword = require('../middlewares/reset-password');
const {limiterForgotPassword} = require("../middlewares/rateLimiting");
const path = require('path');
const { emailVerification } = require('../controllers/emailVerificationController');
    
const router = Router();

router.post('/forget-password', validateResult, sendPasswordResetEmail);

router.get('/reset-password', validateResult, LinkVerification, (req, res) => {
    res.sendStatus(200);
});

router.patch('/reset-password', validateResult, LinkVerification, resetPassword);

router.get('/reset-password/failed', (req, res) => {
    return res.sendFile(
        path.resolve(
            __dirname,
            '../public/reset-token-invalid.html'
        )
    );
});

router.post('/verify-email', validateResult, emailVerification);

module.exports = router;
