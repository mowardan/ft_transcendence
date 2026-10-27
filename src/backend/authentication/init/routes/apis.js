const { Router } = require("express");
const { sendMail } = require('../services/mailSend');
const { LinkVerification } = require('../middlewares/reset-passwordLinkVerify');
const { validateResult } = require('../utils/validations');
const resetPassword = require('../middlewares/reset-password');
const {limiterForgotPassword} = require("../middlewares/rateLimiting");
const path = require('path');

const router = Router();

router.patch('/users/me', validateResult, (req, res) => {
    console.log(req.body);
    res.sendStatus(200);
});

router.post('/forget-password', limiterForgotPassword, validateResult, sendMail);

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

module.exports = router;