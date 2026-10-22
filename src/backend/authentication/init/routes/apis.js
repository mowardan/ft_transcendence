const { Router } = require("express");
const sendMail = require('../services/mailSend');

const router = Router();

router.post('/forget-password', sendMail);

router.patch('/reset-password');

module.exports = router;