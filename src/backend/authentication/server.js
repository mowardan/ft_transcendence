require('dotenv').config({
	quiet: true
});

const app = require('./app');
const { ConnectToDB, runMigrations } = require('./utils/umzug');

const port = process.env.BACKEND_PORT || 8081;


async function startServer() {
	try {
		await ConnectToDB();
		await runMigrations();
		app.listen(port, () => console.log(`Server listening on port ${port}`));
	} catch (error) {
		console.error('Backend startup failed:', error);
		process.exit(1);
	}
}

startServer();
