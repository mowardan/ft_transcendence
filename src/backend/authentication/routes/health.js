const { Router } = require('express');
const db = require('../models');

const router = Router();

router.get('/live', (_req, res) => {
    return res.status(200).json({ status: 'ok' });
});

router.get('/ready', async (_req, res) => {
    try {
        await db.sequelize.authenticate();
        return res.status(200).json({ status: 'ok' });
    } catch (_error) {
        return res.status(503).json({ status: 'error' });
    }
});

module.exports = router;
