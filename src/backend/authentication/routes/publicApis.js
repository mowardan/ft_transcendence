const { Router } = require('express');
const { apiKeyValidate } = require('../middlewares/apiKeyChecker');
const { limiterFileUpload, limiterPublicApi } = require('../middlewares/rateLimiting');
const { validateResult, validateFilenamePatch, validateIdParameter } = require('../utils/validations');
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

router.get('/files/:id', validateIdParameter, validateResult, apiKeyValidate, getFilebyId);

router.post('/files',limiterFileUpload ,validateResult, apiKeyValidate, fileUploadMiddleware, fileUpload);

router.patch('/files/:id', validateFilenamePatch, validateResult, apiKeyValidate, updateFilename);

router.delete('/files/:id', validateIdParameter, validateResult, apiKeyValidate, deleteFile);

module.exports = router;
