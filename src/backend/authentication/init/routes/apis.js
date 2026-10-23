const { Router } = require("express");
const { sendMail } = require('../services/mailSend');
const { LinkVerification } = require('../middlewares/reset-passwordLinkVerify');
const { validateResult } = require('../utils/validations');
const resetPassword = require('../middlewares/reset-password');

const router = Router();

router.post('/forget-password', sendMail);

router.get('/page/reset-password', validateResult, LinkVerification, (req, res) => {
});

router.patch('/reset-password', validateResult, LinkVerification, resetPassword);

module.exports = router;