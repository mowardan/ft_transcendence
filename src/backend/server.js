require('dotenv').config({
	quiet: true
});

const app = require('./app');
const https = require('https');
const fs = require('node:fs');
const { runMigrations, ConnectToDB } = require('./utils/umzug');
const { runExpiredFileCleanup } = require('./services/fileCleanupService');

const port = process.env.BACKEND_PORT || 8081;
const CLEANUP_INTERVAL_MS = 60 * 60 * 1000; // 1 hour


async function startServer() {
	try {
		await ConnectToDB();
		await runMigrations();

		// Initial cleanup pass after migrations are up to date.
		// Failures here must not prevent the server from starting.
		try {
			const cleanupResult = await runExpiredFileCleanup();
			console.log('Expired file cleanup (initial):', JSON.stringify(cleanupResult));
		} catch (cleanupError) {
			console.error('Expired file cleanup (initial) failed:', cleanupError.message);
		}

		const server = https.createServer({
			key: fs.readFileSync('/run/certs/backend.key'),
			cert: fs.readFileSync('/run/certs/backend.crt')
		}, app);
		server.listen(port, () => console.log(`Server listening on port ${port}`));

		// Schedule recurring cleanup every hour.
		const cleanupInterval = setInterval(async () => {
			try {
				const cleanupResult = await runExpiredFileCleanup();
				console.log('Expired file cleanup (scheduled):', JSON.stringify(cleanupResult));
			} catch (cleanupError) {
				console.error('Expired file cleanup (scheduled) failed:', cleanupError.message);
			}
		}, CLEANUP_INTERVAL_MS);

		// Allow the process to exit even if the interval is still pending.
		if (typeof cleanupInterval.unref === 'function') {
			cleanupInterval.unref();
		}
	} catch (error) {
		console.error('Backend startup failed:', error);
		process.exit(1);
	}
}

startServer();
