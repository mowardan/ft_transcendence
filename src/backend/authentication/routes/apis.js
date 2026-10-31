const { Router } = require("express");
const { sendPasswordResetEmail } = require('../services/sendResetPasswordEmail');
const { LinkVerification } = require('../middlewares/reset-passwordLinkVerify');
const { validateResult } = require('../utils/validations');
const resetPassword = require('../middlewares/reset-password');
const path = require('path');
const { sendVerificationEmail } = require('../services/sendVerificationEmail');
const { emailVerification } = require('../controllers/emailVerificationController');
const authenticateJWT = require('../authenticateJWT');
    
const router = Router();

router.patch('/users/me', validateResult, authenticateJWT, (req, res, next) => {
    const { username } = req.body;
    const user = req.user;
    try {
        
    }
});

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
