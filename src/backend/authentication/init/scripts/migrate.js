const { runMigrations, ConnectToDB, sequelize } = require('../utils/umzug');


async function main() {
    try {
        await ConnectToDB();
        await runMigrations();
        console.log('Database migrations completed successfully');
        sequelize.close();
    } catch (error) {
        console.error('Database migrations failed:', error);
        process.exitCode = 1;
    }
}

main();