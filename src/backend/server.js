require('dotenv').config({
	quiet: true
});

const telemetrySdk = process.env.OTEL_ENABLED === 'true'
	? require('./instrumentation')
	: null;


const https = require('https');
const fs = require('node:fs');
const { getSecret, loginToVault} = require('./services/vaultClient');

const port = process.env.BACKEND_PORT || 8081;
const CLEANUP_INTERVAL_MS = 60 * 60 * 1000; // 1 hour

async function startServer() {
	try {
		const token = await loginToVault();
		const [
			databaseSecrets,
			googleSecrets,
			jwtSecret,
			mfaSecret,
			passwwordResetSecret,
			smtpAppPassword,
		] = await Promise.all([
			getSecret('database', token),
			getSecret('google-oauth', token),
			getSecret('jwt', token),
			getSecret('mfa', token),
			getSecret('password-reset', token),
			getSecret('smtp', token)
		]);
		process.env.POSTGRES_PASSWORD = databaseSecrets.POSTGRES_PASSWORD.trim();
		process.env.GOOGLE_CLIENT_SECRET = googleSecrets.client_secret.trim();
		process.env.JWT_SECRET_KEY = jwtSecret.JWT_SECRET_KEY;
		process.env.MFA_CHALLENGE_SECRET = mfaSecret.MFA_CHALLENGE_SECRET;
		process.env.TOTP_ENCRYPTION_KEY = mfaSecret.TOTP_ENCRYPTION_KEY;
		process.env.PASSWORD_RESET_KEY = passwwordResetSecret.PASSWORD_RESET_KEY;
		process.env.SMTP_APP_PASSWORD = smtpAppPassword.SMTP_APP_PASSWORD;

		const { runMigrations, ConnectToDB } = require('./utils/umzug');
		
		await ConnectToDB();
		await runMigrations();
		
		const { runExpiredFileCleanup } = require('./services/fileCleanupService');
		const app = require('./app');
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

		// Flush pending spans when the container or process is stopped.
		if (telemetrySdk) {
			let isShuttingDown = false;

			const shutdown = (signal) => {
				if (isShuttingDown) {
					return;
				}
				isShuttingDown = true;
				console.log(`${signal} received; shutting down gracefully.`);
				clearInterval(cleanupInterval);

				const forceCloseTimer = setTimeout(() => {
					console.error('Graceful shutdown timed out; closing active connections.');
					if (typeof server.closeAllConnections === 'function') {
						server.closeAllConnections();
					}
				}, 25000);
				forceCloseTimer.unref();

				server.close(async (serverError) => {
					clearTimeout(forceCloseTimer);
					if (serverError) {
						console.error('HTTP server shutdown failed:', serverError);
					}
					try {
						await telemetrySdk.shutdown();
					} catch (shutdownError) {
						console.error('OpenTelemetry shutdown failed:', shutdownError);
					}
					process.exit(serverError ? 1 : 0);
				});
			};

			process.once('SIGTERM', () => shutdown('SIGTERM'));
			process.once('SIGINT', () => shutdown('SIGINT'));
		}
	} catch (error) {
		console.error('Backend startup failed:', error);
		process.exit(1);
	}
}

startServer();
