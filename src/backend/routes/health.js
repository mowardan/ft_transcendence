const { Router } = require('express');
const { ConnectToDB } = require('../utils/umzug');

const router = Router();

router.get('/live', (_req, res) => {
    return res.status(200).json({ status: 'ok' });
});

router.get('/ready', async (_req, res) => {
    try {
        await ConnectToDB();
        return res.status(200).json({ status: 'ok' });
    } catch (_error) {
        return res.status(503).json({ status: 'error' });
    }
});

module.exports = router;
