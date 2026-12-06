require('dotenv').config({
	quiet: true
});

const app = require('./app');
const https = require('https');
const fs = require('node:fs');
const { runMigrations, ConnectToDB } = require('./utils/umzug');

const port = process.env.BACKEND_PORT || 8081;


async function startServer() {
	try {
		await ConnectToDB();
		await runMigrations();
		const server = https.createServer({
			key: fs.readFileSync('/run/certs/backend.key'),
			cert: fs.readFileSync('/run/certs/backend.crt')
		}, app);
		server.listen(port, () => console.log(`Server listening on port ${port}`));
	} catch (error) {
		console.error('Backend startup failed:', error);
		process.exit(1);
	}
}

startServer();
