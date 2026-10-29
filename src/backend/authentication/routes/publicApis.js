const { Router } = require('express');

const { apiKeyValidate } = require('../middlewares/apiKeyChecker');
const { validateResult } = require('../utils/validations');
const {
    fileList,
    fileUpload,
    fileUploadMiddleware,
} = require('../controllers/fileController');

const router = Router();



router.get('/files', validateResult, apiKeyValidate, fileList);

router.post('/files', validateResult, apiKeyValidate, fileUploadMiddleware, fileUpload);

module.exports = router;
