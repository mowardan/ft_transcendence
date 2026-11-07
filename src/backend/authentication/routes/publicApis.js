const { Router } = require('express');
const {limiterPublicApi} = require ('../middlewares/rateLimiting');
const { apiKeyValidate } = require('../middlewares/apiKeyChecker');
const { validateResult } = require('../utils/validations');
const {
    fileList,
    fileUpload,
    fileUploadMiddleware,
    deleteFile,
    getFilebyId,
    updateFilename
} = require('../controllers/fileController');

const router = Router();


router.use(limiterPublicApi);

router.get('/files', validateResult, apiKeyValidate, fileList);

router.get('/files/:id', validateResult, apiKeyValidate, getFilebyId);

router.post('/files', validateResult, apiKeyValidate, fileUploadMiddleware, fileUpload);

router.put('/files/:id', validateResult, apiKeyValidate, updateFilename);

router.delete('/files/:id', validateResult, apiKeyValidate, deleteFile);

module.exports = router;
